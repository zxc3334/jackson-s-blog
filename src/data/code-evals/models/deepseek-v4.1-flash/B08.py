"""JSON Patch (RFC 6902) and JSON Pointer (RFC 6901) implementation.

Only the Python standard library is used.
"""

import copy

__all__ = ["apply_patch"]


def _decode_pointer_token(token):
    """Decode a single JSON Pointer token (RFC 6901)."""
    result = []
    i = 0
    n = len(token)

    while i < n:
        ch = token[i]
        if ch == "~":
            if i + 1 >= n:
                raise ValueError("invalid JSON Pointer escape: trailing '~'")
            nxt = token[i + 1]
            if nxt == "0":
                result.append("~")
            elif nxt == "1":
                result.append("/")
            else:
                raise ValueError("invalid JSON Pointer escape: '~" + nxt + "'")
            i += 2
        else:
            result.append(ch)
            i += 1

    return "".join(result)


def _parse_pointer(pointer):
    """Parse a JSON Pointer into a list of decoded tokens."""
    if not isinstance(pointer, str):
        raise ValueError("JSON Pointer must be a string")

    if pointer == "":
        return []

    if not pointer.startswith("/"):
        raise ValueError("non-empty JSON Pointer must start with '/'")

    return [_decode_pointer_token(raw) for raw in pointer.split("/")[1:]]


def _parse_array_index(token):
    """Parse a non-negative array index token without leading zeros."""
    if token == "0":
        return 0

    if not token:
        raise ValueError("empty array index")

    if token[0] not in "123456789":
        raise ValueError("invalid array index: " + repr(token))

    for ch in token[1:]:
        if ch not in "0123456789":
            raise ValueError("invalid array index: " + repr(token))

    return int(token)


def _get_child(container, token):
    """Resolve one existing child of an object or array."""
    if isinstance(container, dict):
        if token not in container:
            raise ValueError("object member does not exist: " + repr(token))
        return container[token]

    if isinstance(container, list):
        idx = _parse_array_index(token)
        if idx >= len(container):
            raise ValueError("array index out of range")
        return container[idx]

    raise ValueError("cannot traverse through a scalar value")


def _get_value(root, tokens):
    """Resolve an existing value at the given decoded pointer tokens."""
    current = root
    for token in tokens:
        current = _get_child(current, token)
    return current


def _resolve_parent(root, tokens):
    """Resolve the parent container for a non-empty token path."""
    current = root
    for token in tokens[:-1]:
        current = _get_child(current, token)
    return current


def _add(root, tokens, value):
    """Apply add semantics. Returns the possibly new root."""
    if not tokens:
        return value

    parent = _resolve_parent(root, tokens)
    token = tokens[-1]

    if isinstance(parent, dict):
        parent[token] = value
        return root

    if isinstance(parent, list):
        if token == "-":
            parent.append(value)
            return root

        idx = _parse_array_index(token)
        if idx > len(parent):
            raise ValueError("array index out of range for add")
        parent.insert(idx, value)
        return root

    raise ValueError("cannot add to a scalar parent")


def _remove(root, tokens):
    """Remove an existing value. Returns (new_root, removed_value)."""
    if not tokens:
        raise ValueError("cannot remove the root document")

    parent = _resolve_parent(root, tokens)
    token = tokens[-1]

    if isinstance(parent, dict):
        if token not in parent:
            raise ValueError("object member does not exist")
        return root, parent.pop(token)

    if isinstance(parent, list):
        idx = _parse_array_index(token)
        if idx >= len(parent):
            raise ValueError("array index out of range for remove")
        return root, parent.pop(idx)

    raise ValueError("cannot remove from a scalar parent")


def _replace(root, tokens, value):
    """Replace an existing value. Returns the possibly new root."""
    if not tokens:
        return value

    parent = _resolve_parent(root, tokens)
    token = tokens[-1]

    if isinstance(parent, dict):
        if token not in parent:
            raise ValueError("object member does not exist")
        parent[token] = value
        return root

    if isinstance(parent, list):
        idx = _parse_array_index(token)
        if idx >= len(parent):
            raise ValueError("array index out of range for replace")
        parent[idx] = value
        return root

    raise ValueError("cannot replace in a scalar parent")


def _is_strict_prefix(prefix, full):
    return len(prefix) < len(full) and full[: len(prefix)] == prefix


def _move(root, from_tokens, path_tokens):
    if from_tokens == path_tokens:
        _get_value(root, from_tokens)
        return root

    if _is_strict_prefix(from_tokens, path_tokens):
        raise ValueError("cannot move a value into one of its descendants")

    root, value = _remove(root, from_tokens)
    return _add(root, path_tokens, value)


def _copy(root, from_tokens, path_tokens):
    value = _get_value(root, from_tokens)
    value_copy = copy.deepcopy(value)
    return _add(root, path_tokens, value_copy)


def _json_equal(a, b):
    """Strict JSON equality as required by the test operation."""
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b

    if a is None or b is None:
        return a is None and b is None

    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b

    if isinstance(a, str) and isinstance(b, str):
        return a == b

    if isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            return False
        return all(_json_equal(x, y) for x, y in zip(a, b))

    if isinstance(a, dict) and isinstance(b, dict):
        if len(a) != len(b):
            return False
        for key, value in a.items():
            if key not in b:
                return False
            if not _json_equal(value, b[key]):
                return False
        return True

    return False


def _test(root, tokens, value):
    actual = _get_value(root, tokens)
    if not _json_equal(actual, value):
        raise ValueError("test operation failed")


def apply_patch(document, patch):
    """Apply a JSON Patch to a document and return a new document.

    The input document and patch are never modified.
    Any invalid patch or failed operation raises ValueError.
    """
    if not isinstance(patch, list):
        raise ValueError("patch must be a list")

    result = copy.deepcopy(document)

    for operation in patch:
        if not isinstance(operation, dict):
            raise ValueError("each patch operation must be an object")

        if "op" not in operation or "path" not in operation:
            raise ValueError("operation must contain 'op' and 'path'")

        op = operation["op"]
        path = operation["path"]

        if not isinstance(op, str):
            raise ValueError("'op' must be a string")

        if not isinstance(path, str):
            raise ValueError("'path' must be a string")

        path_tokens = _parse_pointer(path)

        if op == "add":
            if "value" not in operation:
                raise ValueError("add operation requires 'value'")
            value = copy.deepcopy(operation["value"])
            result = _add(result, path_tokens, value)

        elif op == "remove":
            result, _ = _remove(result, path_tokens)

        elif op == "replace":
            if "value" not in operation:
                raise ValueError("replace operation requires 'value'")
            value = copy.deepcopy(operation["value"])
            result = _replace(result, path_tokens, value)

        elif op == "move":
            if "from" not in operation:
                raise ValueError("move operation requires 'from'")
            from_pointer = operation["from"]
            if not isinstance(from_pointer, str):
                raise ValueError("'from' must be a string")
            from_tokens = _parse_pointer(from_pointer)
            result = _move(result, from_tokens, path_tokens)

        elif op == "copy":
            if "from" not in operation:
                raise ValueError("copy operation requires 'from'")
            from_pointer = operation["from"]
            if not isinstance(from_pointer, str):
                raise ValueError("'from' must be a string")
            from_tokens = _parse_pointer(from_pointer)
            result = _copy(result, from_tokens, path_tokens)

        elif op == "test":
            if "value" not in operation:
                raise ValueError("test operation requires 'value'")
            _test(result, path_tokens, operation["value"])

        else:
            raise ValueError("unknown patch operation: " + repr(op))

    return result
