import json
import threading
from datetime import datetime, timezone
from urllib.parse import parse_qs

__all__ = ["app"]

_VALID_STATUSES = frozenset(("todo", "doing", "done"))
_ALLOWED_FIELDS = frozenset(("title", "status", "tags", "priority"))
_STATUS_TEXT = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    404: "Not Found",
    405: "Method Not Allowed",
    422: "Unprocessable Entity",
}

_lock = threading.RLock()
_tasks = {}
_next_task_id = 1


class _APIError(Exception):
    def __init__(self, status_code, code, message, headers=None):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.headers = headers or []


def _error(status_code, code, message, headers=None):
    raise _APIError(status_code, code, message, headers)


def _validation_error(message):
    _error(422, "validation_error", message)


def _invalid_json():
    _error(400, "invalid_json", "Request body must be valid UTF-8 JSON")


def _not_found(message="Resource not found"):
    _error(404, "not_found", message)


def _method_not_allowed(allowed):
    _error(
        405,
        "method_not_allowed",
        "Method not allowed",
        headers=[("Allow", ", ".join(allowed))],
    )


def _json_response(start_response, status_code, payload=None, headers=None):
    response_headers = list(headers or [])

    if status_code == 204:
        if not any(name.lower() == "content-type" for name, _ in response_headers):
            response_headers.append(("Content-Type", "application/json; charset=utf-8"))
        start_response(f"{status_code} {_STATUS_TEXT[status_code]}", response_headers)
        return []

    body = json.dumps(payload, ensure_ascii=True, separators=(",", ":")).encode("utf-8")
    response_headers.append(("Content-Type", "application/json; charset=utf-8"))
    response_headers.append(("Content-Length", str(len(body))))
    start_response(f"{status_code} {_STATUS_TEXT[status_code]}", response_headers)
    return [body]


def _error_response(start_response, exc):
    return _json_response(
        start_response,
        exc.status_code,
        {"error": {"code": exc.code, "message": exc.message}},
        exc.headers,
    )


def _reject_json_constant(_value):
    raise ValueError("Invalid JSON constant")


def _read_json_body(environ):
    length_header = environ.get("CONTENT_LENGTH")

    try:
        if length_header is None or length_header == "":
            raw = b""
        else:
            length = int(length_header)
            if length < 0:
                raise ValueError("Negative content length")
            if length == 0:
                raw = b""
            else:
                stream = environ.get("wsgi.input")
                if stream is None:
                    raise ValueError("Missing wsgi.input")
                raw = stream.read(length)
                if len(raw) != length:
                    raise ValueError("Incomplete request body")

        return json.loads(raw.decode("utf-8"), parse_constant=_reject_json_constant)
    except (AttributeError, OSError, RecursionError, TypeError, UnicodeDecodeError, ValueError):
        _invalid_json()


def _is_ascii_digits(value):
    return bool(value) and all("0" <= ch <= "9" for ch in value)


def _parse_non_negative_int(raw, name):
    if not _is_ascii_digits(raw):
        _validation_error(f"{name} must be a non-negative integer")
    try:
        return int(raw)
    except ValueError:
        _validation_error(f"{name} must be a non-negative integer")


def _parse_query(environ):
    params = parse_qs(environ.get("QUERY_STRING") or "", keep_blank_values=True)

    def first(name):
        values = params.get(name)
        return values[0] if values else None

    limit = 20
    if "limit" in params:
        limit = _parse_non_negative_int(first("limit"), "limit")
        if limit > 100:
            limit = 100

    offset = 0
    if "offset" in params:
        offset = _parse_non_negative_int(first("offset"), "offset")

    return first("status"), first("tag"), first("q"), limit, offset


def _validate_payload(payload, partial):
    if not isinstance(payload, dict):
        _validation_error("Request body must be a JSON object")

    unknown = set(payload.keys()) - _ALLOWED_FIELDS
    if unknown:
        _validation_error("Unknown field(s): " + ", ".join(sorted(unknown)))

    if not partial and "title" not in payload:
        _validation_error("title is required")

    result = {}

    if "title" in payload or not partial:
        title = payload.get("title")
        if not isinstance(title, str):
            _validation_error("title must be a string")
        title = title.strip()
        if not 1 <= len(title) <= 200:
            _validation_error("title must be 1-200 characters after trimming")
        result["title"] = title

    if "status" in payload:
        status = payload["status"]
        if not isinstance(status, str) or status not in _VALID_STATUSES:
            _validation_error("status must be one of: todo, doing, done")
        result["status"] = status
    elif not partial:
        result["status"] = "todo"

    if "tags" in payload:
        tags = payload["tags"]
        if not isinstance(tags, list):
            _validation_error("tags must be a list of non-empty strings")
        normalized_tags = []
        seen = set()
        for tag in tags:
            if not isinstance(tag, str):
                _validation_error("tags must be a list of non-empty strings")
            tag = tag.strip()
            if not tag:
                _validation_error("tags must be a list of non-empty strings")
            if tag not in seen:
                seen.add(tag)
                normalized_tags.append(tag)
        result["tags"] = normalized_tags
    elif not partial:
        result["tags"] = []

    if "priority" in payload:
        priority = payload["priority"]
        if type(priority) is not int or not 1 <= priority <= 5:
            _validation_error("priority must be an integer between 1 and 5")
        result["priority"] = priority
    elif not partial:
        result["priority"] = 3

    return result


def _copy_task(task):
    return {
        "id": task["id"],
        "title": task["title"],
        "status": task["status"],
        "tags": list(task["tags"]),
        "priority": task["priority"],
        "created_at": task["created_at"],
    }


def _route(path):
    if path == "/tasks":
        return "tasks", None, ("GET", "POST")

    if path.startswith("/tasks/"):
        rest = path[len("/tasks/"):]
        parts = rest.split("/")

        if len(parts) == 1 and _is_ascii_digits(parts[0]):
            try:
                task_id = int(parts[0])
            except ValueError:
                return None
            return "task", task_id, ("GET", "PATCH", "DELETE")

        if len(parts) == 2 and _is_ascii_digits(parts[0]) and parts[1] == "complete":
            try:
                task_id = int(parts[0])
            except ValueError:
                return None
            return "complete", task_id, ("POST",)

    return None


def _list_tasks(environ, start_response):
    status_filter, tag_filter, q_filter, limit, offset = _parse_query(environ)

    with _lock:
        tasks = [_copy_task(task) for task in _tasks.values()]

    tasks.sort(key=lambda task: task["id"])

    if status_filter is not None:
        tasks = [task for task in tasks if task["status"] == status_filter]
    if tag_filter is not None:
        tasks = [task for task in tasks if tag_filter in task["tags"]]
    if q_filter is not None:
        needle = q_filter.casefold()
        tasks = [task for task in tasks if needle in task["title"].casefold()]

    total = len(tasks)
    start = min(offset, total)
    end = start + limit
    items = tasks[start:end]

    return _json_response(start_response, 200, {"items": items, "total": total})


def _create_task(environ, start_response):
    data = _validate_payload(_read_json_body(environ), partial=False)

    with _lock:
        global _next_task_id
        task_id = _next_task_id
        task = {
            "id": task_id,
            "title": data["title"],
            "status": data["status"],
            "tags": data["tags"],
            "priority": data["priority"],
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        _tasks[task_id] = task
        _next_task_id += 1
        result = _copy_task(task)

    return _json_response(start_response, 201, result)


def _get_task(task_id, start_response):
    with _lock:
        task = _tasks.get(task_id)
        if task is None:
            _not_found("Task not found")
        result = _copy_task(task)

    return _json_response(start_response, 200, result)


def _patch_task(task_id, environ, start_response):
    with _lock:
        if task_id not in _tasks:
            _not_found("Task not found")

    data = _validate_payload(_read_json_body(environ), partial=True)

    with _lock:
        task = _tasks.get(task_id)
        if task is None:
            _not_found("Task not found")
        for key, value in data.items():
            task[key] = value
        result = _copy_task(task)

    return _json_response(start_response, 200, result)


def _delete_task(task_id, start_response):
    with _lock:
        if task_id not in _tasks:
            _not_found("Task not found")
        del _tasks[task_id]

    return _json_response(start_response, 204)


def _complete_task(task_id, start_response):
    with _lock:
        task = _tasks.get(task_id)
        if task is None:
            _not_found("Task not found")
        task["status"] = "done"
        result = _copy_task(task)

    return _json_response(start_response, 200, result)


def _dispatch(environ, start_response):
    path = environ.get("PATH_INFO") or ""
    route = _route(path)
    if route is None:
        _not_found()

    kind, task_id, allowed = route
    method = (environ.get("REQUEST_METHOD") or "GET").upper()

    if method not in allowed:
        _method_not_allowed(allowed)

    if kind == "tasks":
        if method == "GET":
            return _list_tasks(environ, start_response)
        return _create_task(environ, start_response)

    if kind == "task":
        if method == "GET":
            return _get_task(task_id, start_response)
        if method == "PATCH":
            return _patch_task(task_id, environ, start_response)
        return _delete_task(task_id, start_response)

    return _complete_task(task_id, start_response)


def app(environ, start_response):
    try:
        return _dispatch(environ, start_response)
    except _APIError as exc:
        return _error_response(start_response, exc)
