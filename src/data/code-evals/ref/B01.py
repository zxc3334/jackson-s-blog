import json
import re
from datetime import datetime, timezone
from urllib.parse import parse_qs

_STATUSES = {"todo", "doing", "done"}
_REASONS = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    404: "Not Found",
    405: "Method Not Allowed",
    422: "Unprocessable Entity",
}

_tasks = {}
_next_id = 1


class ApiError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def _now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _respond(start_response, status, payload=None, empty=False):
    headers = []
    if empty:
        body = b""
        headers.append(("Content-Length", "0"))
    else:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers.append(("Content-Type", "application/json; charset=utf-8"))
        headers.append(("Content-Length", str(len(body))))
    start_response(f"{status} {_REASONS.get(status, 'OK')}", headers)
    return [body]


def _error(start_response, err):
    return _respond(start_response, err.status, {"error": {"code": err.code, "message": err.message}})


def _read_json(environ):
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except (TypeError, ValueError):
        length = 0
    raw = environ["wsgi.input"].read(length) if length > 0 else b""
    if not raw:
        return {}
    try:
        data = json.loads(raw.decode("utf-8"))
    except Exception:
        raise ApiError(400, "invalid_json", "request body is not valid JSON")
    if not isinstance(data, dict):
        raise ApiError(400, "invalid_json", "request body must be a JSON object")
    return data


def _validate_title(value):
    if not isinstance(value, str):
        raise ApiError(422, "validation_error", "title must be a string")
    title = value.strip()
    if not 1 <= len(title) <= 200:
        raise ApiError(422, "validation_error", "title must be 1-200 characters after trimming")
    return title


def _validate_status(value):
    if not isinstance(value, str) or value not in _STATUSES:
        raise ApiError(422, "validation_error", "status must be todo, doing or done")
    return value


def _validate_tags(value):
    if not isinstance(value, list):
        raise ApiError(422, "validation_error", "tags must be a list of strings")
    seen = set()
    out = []
    for tag in value:
        if not isinstance(tag, str) or not tag.strip():
            raise ApiError(422, "validation_error", "each tag must be a non-empty string")
        clean = tag.strip()
        if clean not in seen:
            seen.add(clean)
            out.append(clean)
    return out


def _validate_priority(value):
    if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= 5:
        raise ApiError(422, "validation_error", "priority must be an integer from 1 to 5")
    return value


def _public_task(task):
    return {
        "id": task["id"],
        "title": task["title"],
        "status": task["status"],
        "tags": list(task["tags"]),
        "priority": task["priority"],
        "created_at": task["created_at"],
    }


def _get_task(task_id):
    task = _tasks.get(task_id)
    if task is None:
        raise ApiError(404, "not_found", f"task {task_id} not found")
    return task


def _create_task(start_response, environ):
    global _next_id
    data = _read_json(environ)
    if "title" not in data:
        raise ApiError(422, "validation_error", "title is required")
    title = _validate_title(data["title"])
    status = _validate_status(data["status"]) if "status" in data else "todo"
    tags = _validate_tags(data["tags"]) if "tags" in data else []
    priority = _validate_priority(data["priority"]) if "priority" in data else 3
    task_id = _next_id
    _next_id += 1
    task = {
        "id": task_id,
        "title": title,
        "status": status,
        "tags": tags,
        "priority": priority,
        "created_at": _now_iso(),
    }
    _tasks[task_id] = task
    return _respond(start_response, 201, _public_task(task))


def _list_tasks(start_response, environ):
    params = parse_qs(environ.get("QUERY_STRING") or "", keep_blank_values=True)

    def first(name, default=None):
        values = params.get(name)
        return values[0] if values else default

    status = first("status")
    tag = first("tag")
    q = first("q")
    try:
        limit = int(first("limit", "20"))
    except ValueError:
        limit = 20
    try:
        offset = int(first("offset", "0"))
    except ValueError:
        offset = 0
    limit = max(0, min(limit, 100))
    offset = max(0, offset)

    items = sorted(_tasks.values(), key=lambda t: t["id"])
    if status is not None:
        items = [t for t in items if t["status"] == status]
    if tag is not None:
        items = [t for t in items if tag in t["tags"]]
    if q is not None:
        needle = q.lower()
        items = [t for t in items if needle in t["title"].lower()]

    total = len(items)
    page = items[offset: offset + limit]
    return _respond(start_response, 200, {"items": [_public_task(t) for t in page], "total": total})


def _update_task(start_response, task_id, environ):
    task = _get_task(task_id)
    data = _read_json(environ)
    updated = dict(task)
    if "title" in data:
        updated["title"] = _validate_title(data["title"])
    if "status" in data:
        updated["status"] = _validate_status(data["status"])
    if "tags" in data:
        updated["tags"] = _validate_tags(data["tags"])
    if "priority" in data:
        updated["priority"] = _validate_priority(data["priority"])
    _tasks[task_id] = updated
    return _respond(start_response, 200, _public_task(updated))


def _delete_task(start_response, task_id):
    _get_task(task_id)
    del _tasks[task_id]
    return _respond(start_response, 204, empty=True)


def _complete_task(start_response, task_id):
    task = _get_task(task_id)
    task["status"] = "done"
    return _respond(start_response, 200, _public_task(task))


def app(environ, start_response):
    method = (environ.get("REQUEST_METHOD") or "GET").upper()
    path = environ.get("PATH_INFO") or "/"
    try:
        if path == "/tasks":
            if method == "GET":
                return _list_tasks(start_response, environ)
            if method == "POST":
                return _create_task(start_response, environ)
            raise ApiError(405, "method_not_allowed", f"{method} is not allowed for /tasks")

        m = re.fullmatch(r"/tasks/([0-9]+)", path)
        if m:
            task_id = int(m.group(1))
            if method == "GET":
                return _respond(start_response, 200, _public_task(_get_task(task_id)))
            if method == "PATCH":
                return _update_task(start_response, task_id, environ)
            if method == "DELETE":
                return _delete_task(start_response, task_id)
            raise ApiError(405, "method_not_allowed", f"{method} is not allowed for /tasks/{{id}}")

        m = re.fullmatch(r"/tasks/([0-9]+)/complete", path)
        if m:
            task_id = int(m.group(1))
            if method == "POST":
                return _complete_task(start_response, task_id)
            raise ApiError(405, "method_not_allowed", f"{method} is not allowed for /tasks/{{id}}/complete")

        raise ApiError(404, "not_found", f"no route for {path}")
    except ApiError as err:
        return _error(start_response, err)
