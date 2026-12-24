"""Task management REST API implemented as a single-file WSGI application.

Only the Python standard library is used. All state is kept in process memory.
"""

import json
import threading
from datetime import datetime, timezone
from urllib.parse import parse_qs

__all__ = ["app"]

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

ALLOWED_STATUSES = ("todo", "doing", "done")
DEFAULT_STATUS = "todo"
DEFAULT_PRIORITY = 3

TITLE_MIN_LEN = 1
TITLE_MAX_LEN = 200

PRIORITY_MIN = 1
PRIORITY_MAX = 5

DEFAULT_LIMIT = 20
MAX_LIMIT = 100

COLLECTION_METHODS = ("GET", "POST")
ITEM_METHODS = ("GET", "PATCH", "DELETE")
COMPLETE_METHODS = ("POST",)

# ---------------------------------------------------------------------------
# In-memory store
# ---------------------------------------------------------------------------

_tasks = {}  # task_id -> task dict
_next_id = 1
_lock = threading.RLock()


def _iso_now():
    """Return the current UTC time as an ISO 8601 string."""
    return (
        datetime.now(timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def _copy_task(task):
    return {
        "id": task["id"],
        "title": task["title"],
        "status": task["status"],
        "tags": list(task["tags"]),
        "priority": task["priority"],
        "created_at": task["created_at"],
    }


# ---------------------------------------------------------------------------
# Response helpers
# ---------------------------------------------------------------------------


def _json_bytes(payload):
    return json.dumps(payload, ensure_ascii=False).encode("utf-8")


def _respond(start_response, status, payload, extra_headers=()):
    body = _json_bytes(payload)
    headers = [
        ("Content-Type", "application/json; charset=utf-8"),
        ("Content-Length", str(len(body))),
    ]
    headers.extend(extra_headers)
    start_response(status, headers)
    return [body]


def _error(start_response, status, code, message, extra_headers=()):
    payload = {"error": {"code": code, "message": message}}
    return _respond(start_response, status, payload, extra_headers)


def _not_found(start_response, message="resource not found"):
    return _error(start_response, "404 Not Found", "not_found", message)


def _method_not_allowed(start_response, allowed):
    return _error(
        start_response,
        "405 Method Not Allowed",
        "method_not_allowed",
        "method not allowed for this resource",
        [("Allow", ", ".join(allowed))],
    )


def _no_content(start_response):
    start_response("204 No Content", [])
    return [b""]


# ---------------------------------------------------------------------------
# Request parsing helpers
# ---------------------------------------------------------------------------


class _BodyError(Exception):
    """Raised when the request body cannot be interpreted as JSON."""


def _read_json_body(environ):
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except (TypeError, ValueError):
        length = 0

    raw = b""
    if length > 0:
        stream = environ.get("wsgi.input")
        if stream is not None:
            raw = stream.read(length)

    if not raw or not raw.strip():
        raise _BodyError("request body must be a non-empty JSON object")

    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        raise _BodyError("request body must be UTF-8 encoded JSON")

    try:
        data = json.loads(text)
    except ValueError as exc:
        raise _BodyError("request body is not valid JSON: %s" % exc)

    if not isinstance(data, dict):
        raise _BodyError("request body must be a JSON object")

    return data


def _first_value(qs, key):
    values = qs.get(key)
    if not values:
        return None
    return values[0]


def _parse_limit(raw):
    if raw is None or raw.strip() == "":
        return DEFAULT_LIMIT
    try:
        value = int(raw.strip())
    except ValueError:
        return DEFAULT_LIMIT
    if value < 0:
        return 0
    if value > MAX_LIMIT:
        return MAX_LIMIT
    return value


def _parse_offset(raw):
    if raw is None or raw.strip() == "":
        return 0
    try:
        value = int(raw.strip())
    except ValueError:
        return 0
    return max(value, 0)


def _parse_task_id(segment):
    if not segment.isascii() or not segment.isdigit():
        return None
    try:
        return int(segment)
    except ValueError:
        return None


# ---------------------------------------------------------------------------
# Field validation
# ---------------------------------------------------------------------------


def _validate_title(value):
    if not isinstance(value, str):
        return None, "title must be a string"
    title = value.strip()
    if len(title) < TITLE_MIN_LEN:
        return None, "title must not be empty"
    if len(title) > TITLE_MAX_LEN:
        return None, "title must be at most %d characters" % TITLE_MAX_LEN
    return title, None


def _validate_status(value):
    if not isinstance(value, str) or value not in ALLOWED_STATUSES:
        return None, "status must be one of: %s" % ", ".join(ALLOWED_STATUSES)
    return value, None


def _validate_priority(value):
    if isinstance(value, bool) or not isinstance(value, int):
        return None, "priority must be an integer between %d and %d" % (
            PRIORITY_MIN,
            PRIORITY_MAX,
        )
    if value < PRIORITY_MIN or value > PRIORITY_MAX:
        return None, "priority must be an integer between %d and %d" % (
            PRIORITY_MIN,
            PRIORITY_MAX,
        )
    return value, None


def _validate_tags(value):
    if not isinstance(value, list):
        return None, "tags must be a list of non-empty strings"
    result = []
    seen = set()
    for item in value:
        if not isinstance(item, str):
            return None, "tags must contain only strings"
        tag = item.strip()
        if not tag:
            return None, "tags must not contain empty strings"
        if tag not in seen:
            seen.add(tag)
            result.append(tag)
    return result, None


def _build_fields(data, partial):
    """Validate payload fields.

    Returns (fields, errors). ``fields`` only contains keys that were present
    in ``data`` (plus defaults when ``partial`` is False).
    """
    fields = {}
    errors = []

    if "title" in data:
        value, err = _validate_title(data["title"])
        if err:
            errors.append(err)
        else:
            fields["title"] = value
    elif not partial:
        errors.append("title is required")

    if "status" in data:
        value, err = _validate_status(data["status"])
        if err:
            errors.append(err)
        else:
            fields["status"] = value
    elif not partial:
        fields["status"] = DEFAULT_STATUS

    if "tags" in data:
        value, err = _validate_tags(data["tags"])
        if err:
            errors.append(err)
        else:
            fields["tags"] = value
    elif not partial:
        fields["tags"] = []

    if "priority" in data:
        value, err = _validate_priority(data["priority"])
        if err:
            errors.append(err)
        else:
            fields["priority"] = value
    elif not partial:
        fields["priority"] = DEFAULT_PRIORITY

    return fields, errors


# ---------------------------------------------------------------------------
# Route handlers
# ---------------------------------------------------------------------------


def _handle_list(environ, start_response):
    qs = parse_qs(environ.get("QUERY_STRING") or "", keep_blank_values=True)

    status_filter = _first_value(qs, "status")
    tag_filter = _first_value(qs, "tag")
    q = _first_value(qs, "q")
    limit = _parse_limit(_first_value(qs, "limit"))
    offset = _parse_offset(_first_value(qs, "offset"))

    needle = q.lower() if q else None

    with _lock:
        ordered = [_copy_task(task) for _, task in sorted(_tasks.items())]

    filtered = []
    for task in ordered:
        if status_filter and task["status"] != status_filter:
            continue
        if tag_filter and tag_filter not in task["tags"]:
            continue
        if needle is not None and needle not in task["title"].lower():
            continue
        filtered.append(task)

    total = len(filtered)
    page = filtered[offset:offset + limit] if limit > 0 else []

    return _respond(start_response, "200 OK", {"items": page, "total": total})


def _handle_create(environ, start_response):
    try:
        data = _read_json_body(environ)
    except _BodyError as exc:
        return _error(start_response, "400 Bad Request", "invalid_json", str(exc))

    fields, errors = _build_fields(data, partial=False)
    if errors:
        return _error(
            start_response,
            "422 Unprocessable Entity",
            "validation_error",
            "; ".join(errors),
        )

    global _next_id
    with _lock:
        task_id = _next_id
        _next_id += 1
        task = {
            "id": task_id,
            "title": fields["title"],
            "status": fields["status"],
            "tags": list(fields["tags"]),
            "priority": fields["priority"],
            "created_at": _iso_now(),
        }
        _tasks[task_id] = task
        snapshot = _copy_task(task)

    return _respond(
        start_response,
        "201 Created",
        snapshot,
        [("Location", "/tasks/%d" % task_id)],
    )


def _handle_get(task_id, start_response):
    with _lock:
        task = _tasks.get(task_id)
        snapshot = _copy_task(task) if task is not None else None

    if snapshot is None:
        return _not_found(start_response, "task %d not found" % task_id)
    return _respond(start_response, "200 OK", snapshot)


def _handle_patch(task_id, environ, start_response):
    with _lock:
        exists = task_id in _tasks
    if not exists:
        return _not_found(start_response, "task %d not found" % task_id)

    try:
        data = _read_json_body(environ)
    except _BodyError as exc:
        return _error(start_response, "400 Bad Request", "invalid_json", str(exc))

    fields, errors = _build_fields(data, partial=True)
    if errors:
        return _error(
            start_response,
            "422 Unprocessable Entity",
            "validation_error",
            "; ".join(errors),
        )

    with _lock:
        task = _tasks.get(task_id)
        if task is None:
            return _not_found(start_response, "task %d not found" % task_id)
        for key in ("title", "status", "tags", "priority"):
            if key in fields:
                if key == "tags":
                    task["tags"] = list(fields["tags"])
                else:
                    task[key] = fields[key]
        snapshot = _copy_task(task)

    return _respond(start_response, "200 OK", snapshot)


def _handle_delete(task_id, start_response):
    with _lock:
        task = _tasks.pop(task_id, None)
    if task is None:
        return _not_found(start_response, "task %d not found" % task_id)
    return _no_content(start_response)


def _handle_complete(task_id, start_response):
    with _lock:
        task = _tasks.get(task_id)
        if task is None:
            return _not_found(start_response, "task %d not found" % task_id)
        task["status"] = "done"
        snapshot = _copy_task(task)

    return _respond(start_response, "200 OK", snapshot)


# ---------------------------------------------------------------------------
# Dispatch
# ---------------------------------------------------------------------------


def _dispatch(environ, start_response):
    method = (environ.get("REQUEST_METHOD") or "GET").upper()
    path = environ.get("PATH_INFO") or "/"
    segments = [seg for seg in path.split("/") if seg != ""]

    if not segments or segments[0] != "tasks":
        return _not_found(start_response, "path not found")

    # /tasks
    if len(segments) == 1:
        if method == "GET":
            return _handle_list(environ, start_response)
        if method == "POST":
            return _handle_create(environ, start_response)
        return _method_not_allowed(start_response, COLLECTION_METHODS)

    # /tasks/{id}
    if len(segments) == 2:
        task_id = _parse_task_id(segments[1])
        if task_id is None:
            return _not_found(start_response, "path not found")
        if method == "GET":
            return _handle_get(task_id, start_response)
        if method == "PATCH":
            return _handle_patch(task_id, environ, start_response)
        if method == "DELETE":
            return _handle_delete(task_id, start_response)
        return _method_not_allowed(start_response, ITEM_METHODS)

    # /tasks/{id}/complete
    if len(segments) == 3 and segments[2] == "complete":
        task_id = _parse_task_id(segments[1])
        if task_id is None:
            return _not_found(start_response, "path not found")
        if method == "POST":
            return _handle_complete(task_id, start_response)
        return _method_not_allowed(start_response, COMPLETE_METHODS)

    return _not_found(start_response, "path not found")


# ---------------------------------------------------------------------------
# WSGI entry point
# ---------------------------------------------------------------------------


def app(environ, start_response):
    """PEP 3333 WSGI application callable."""
    try:
        return _dispatch(environ, start_response)
    except Exception:  # pragma: no cover - defensive fallback
        body = _json_bytes(
            {
                "error": {
                    "code": "internal_error",
                    "message": "internal server error",
                }
            }
        )
        start_response(
            "500 Internal Server Error",
            [
                ("Content-Type", "application/json; charset=utf-8"),
                ("Content-Length", str(len(body))),
            ],
        )
        return [body]
