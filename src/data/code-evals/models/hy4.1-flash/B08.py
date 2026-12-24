import copy

__all__ = ["apply_patch"]


def _clone(value):
    try:
        return copy.deepcopy(value)
    except Exception as exc:
        raise ValueError("value is not deep-copyable") from exc


def _decode_token(token):
    out = []
    i = 0
    n = len(token)
    while i < n:
        ch = token[i]
        if ch == "~":
            if i + 1 >= n:
                raise ValueError("invalid JSON Pointer escape")
            nxt = token[i + 1]
            if nxt == "0":
                out.append("~")
            elif nxt == "1":
                out.append("/")
            else:
                raise ValueError("invalid JSON Pointer escape")
            i += 2
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def _parse_pointer(pointer):
    if pointer == "":
        return []
    if not pointer.startswith("/"):
        raise ValueError("non-empty JSON Pointer must start with '/'")
    return [_decode_token(part) for part in pointer[1:].split("/")]


def _array_index(token, length, allow_end=False):
    if token == "-":
        if allow_end:
            return length
        raise ValueError("'-' is only valid for array add")

    if not token or (len(token) > 1 and token[0] == "0"):
        raise ValueError("invalid array index")

    for ch in token:
        if ch < "0" or ch > "9":
            raise ValueError("invalid array index")

    if len(token) > len(str(length)):
        raise ValueError("array index out of range")

    idx = int(token)
    if idx > length or (idx == length and not allow_end):
        raise ValueError("array index out of range")
    return idx


def _resolve_parent(doc, tokens):
    if not tokens:
        raise ValueError("root has no parent")

    current = doc
    for token in tokens[:-1]:
        if isinstance(current, dict):
            if token not in current:
                raise ValueError("JSON Pointer target does not exist")
            current = current[token]
        elif isinstance(current, list):
            idx = _array_index(token, len(current), allow_end=False)
            current = current[idx]
        else:
            raise ValueError("JSON Pointer traverses a scalar value")
    return current, tokens[-1]


def _get_existing_member(parent, token):
    if isinstance(parent, dict):
        if token not in parent:
            raise ValueError("JSON Pointer target does not exist")
        return parent[token]
    if isinstance(parent, list):
        idx = _array_index(token, len(parent), allow_end=False)
        return parent[idx]
    raise ValueError("JSON Pointer traverses a scalar value")


def _get_value(doc, tokens):
    if not tokens:
        return doc
    parent, token = _resolve_parent(doc, tokens)
    return _get_existing_member(parent, token)


def _remove_value(doc, tokens):
    if not tokens:
        raise ValueError("cannot remove root")

    parent, token = _resolve_parent(doc, tokens)
    if isinstance(parent, dict):
        if token not in parent:
            raise ValueError("remove target does not exist")
        return parent.pop(token)
    if isinstance(parent, list):
        idx = _array_index(token, len(parent), allow_end=False)
        return parent.pop(idx)
    raise ValueError("JSON Pointer traverses a scalar value")


def _replace_value(doc, tokens, value):
    if not tokens:
        return value

    parent, token = _resolve_parent(doc, tokens)
    if isinstance(parent, dict):
        if token not in parent:
            raise ValueError("replace target does not exist")
        parent[token] = value
        return doc
    if isinstance(parent, list):
        idx = _array_index(token, len(parent), allow_end=False)
        parent[idx] = value
        return doc
    raise ValueError("JSON Pointer traverses a scalar value")


def _add_value(doc, tokens, value):
    if not tokens:
        return value

    parent, token = _resolve_parent(doc, tokens)
    if isinstance(parent, dict):
        parent[token] = value
        return doc
    if isinstance(parent, list):
        idx = _array_index(token, len(parent), allow_end=True)
        parent.insert(idx, value)
        return doc
    raise ValueError("JSON Pointer traverses a scalar value")


def _is_descendant(path_tokens, from_tokens):
    return (
        len(path_tokens) > len(from_tokens)
        and path_tokens[: len(from_tokens)] == from_tokens
    )


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _json_equal(a, b):
    if a is None or b is None:
        return a is None and b is None

    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b

    if _is_number(a) and _is_number(b):
        return a == b

    if isinstance(a, str) and isinstance(b, str):
        return a == b

    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_json_equal(x, y) for x, y in zip(a, b))

    if isinstance(a, dict) and isinstance(b, dict):
        if a.keys() != b.keys():
            return False
        return all(_json_equal(a[key], b[key]) for key in a)

    return False


def apply_patch(document, patch):
    if not isinstance(patch, list):
        raise ValueError("patch must be a list")

    doc = _clone(document)

    for operation in patch:
        if not isinstance(operation, dict):
            raise ValueError("each patch operation must be a dict")
        if "op" not in operation or "path" not in operation:
            raise ValueError("patch operation requires 'op' and 'path'")

        op = operation["op"]
        path = operation["path"]

        if not isinstance(op, str):
            raise ValueError("'op' must be a string")
        if not isinstance(path, str):
            raise ValueError("'path' must be a string")

        tokens = _parse_pointer(path)

        if op == "add":
            if "value" not in operation:
                raise ValueError("'add' requires 'value'")
            doc = _add_value(doc, tokens, _clone(operation["value"]))

        elif op == "remove":
            doc = _remove_value(doc, tokens)

        elif op == "replace":
            if "value" not in operation:
                raise ValueError("'replace' requires 'value'")
            doc = _replace_value(doc, tokens, _clone(operation["value"]))

        elif op == "move":
            if "from" not in operation:
                raise ValueError("'move' requires 'from'")
            from_pointer = operation["from"]
            if not isinstance(from_pointer, str):
                raise ValueError("'from' must be a string")

            from_tokens = _parse_pointer(from_pointer)
            _get_value(doc, from_tokens)

            if tokens == from_tokens:
                continue

            if _is_descendant(tokens, from_tokens):
                raise ValueError("cannot move a node into one of its children")

            moved_value = _remove_value(doc, from_tokens)
            doc = _add_value(doc, tokens, moved_value)

        elif op == "copy":
            if "from" not in operation:
                raise ValueError("'copy' requires 'from'")
            from_pointer = operation["from"]
            if not isinstance(from_pointer, str):
                raise ValueError("'from' must be a string")

            from_tokens = _parse_pointer(from_pointer)
            copied_value = _clone(_get_value(doc, from_tokens))
            doc = _add_value(doc, tokens, copied_value)

        elif op == "test":
            if "value" not in operation:
                raise ValueError("'test' requires 'value'")
            actual = _get_value(doc, tokens)
            if not _json_equal(actual, operation["value"]):
                raise ValueError("'test' failed")

        else:
            raise ValueError("unknown patch operation")

    return doc
