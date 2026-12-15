import copy
import re

_INDEX_RE = re.compile(r"^(?:0|[1-9][0-9]*)$")


class PatchError(ValueError):
    pass


def _parse_pointer(pointer):
    if not isinstance(pointer, str):
        raise PatchError("pointer must be a string")
    if pointer == "":
        return []
    if not pointer.startswith("/"):
        raise PatchError("pointer must start with '/'")
    tokens = []
    for raw in pointer[1:].split("/"):
        chars = []
        i = 0
        while i < len(raw):
            ch = raw[i]
            if ch == "~":
                if i + 1 >= len(raw) or raw[i + 1] not in "01":
                    raise PatchError("invalid escape in pointer")
                chars.append("/" if raw[i + 1] == "1" else "~")
                i += 2
            else:
                chars.append(ch)
                i += 1
        tokens.append("".join(chars))
    return tokens


def _parse_index(token, allow_dash=False):
    if token == "-":
        if allow_dash:
            return "-"
        raise PatchError("'-' index is not allowed here")
    if not isinstance(token, str) or not _INDEX_RE.match(token):
        raise PatchError(f"invalid array index: {token!r}")
    return int(token)


def _resolve_parent(doc, tokens):
    current = doc
    for token in tokens[:-1]:
        if isinstance(current, dict):
            if token not in current:
                raise PatchError(f"path does not exist: {token!r}")
            current = current[token]
        elif isinstance(current, list):
            index = _parse_index(token)
            if index < 0 or index >= len(current):
                raise PatchError("array index out of range")
            current = current[index]
        else:
            raise PatchError("cannot traverse into a scalar value")
    return current, tokens[-1]


def _existing_target(doc, tokens):
    parent, token = _resolve_parent(doc, tokens)
    if isinstance(parent, dict):
        if token not in parent:
            raise PatchError("target key does not exist")
        return parent, token
    if isinstance(parent, list):
        index = _parse_index(token)
        if index < 0 or index >= len(parent):
            raise PatchError("array index out of range")
        return parent, index
    raise PatchError("cannot traverse into a scalar value")


def _get(doc, tokens):
    if not tokens:
        return doc
    parent, key = _existing_target(doc, tokens)
    return parent[key]


def _add(doc, tokens, value):
    if not tokens:
        return copy.deepcopy(value)
    parent, token = _resolve_parent(doc, tokens)
    if isinstance(parent, dict):
        parent[token] = copy.deepcopy(value)
        return doc
    if isinstance(parent, list):
        if token == "-":
            parent.append(copy.deepcopy(value))
            return doc
        index = _parse_index(token, allow_dash=True)
        if index < 0 or index > len(parent):
            raise PatchError("array index out of range")
        parent.insert(index, copy.deepcopy(value))
        return doc
    raise PatchError("cannot add into a scalar value")


def _remove(doc, tokens):
    if not tokens:
        raise PatchError("cannot remove the document root")
    parent, key = _existing_target(doc, tokens)
    return parent.pop(key)


def _replace(doc, tokens, value):
    if not tokens:
        return copy.deepcopy(value)
    parent, key = _existing_target(doc, tokens)
    parent[key] = copy.deepcopy(value)
    return doc


def _json_equal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if a is None or b is None:
        return a is None and b is None
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b
    if isinstance(a, str) and isinstance(b, str):
        return a == b
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_json_equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_json_equal(a[k], b[k]) for k in a)
    return False


def apply_patch(document, patch):
    if not isinstance(patch, list):
        raise PatchError("patch must be a list")
    doc = copy.deepcopy(document)

    for op in patch:
        if not isinstance(op, dict):
            raise PatchError("each patch operation must be an object")
        if "op" not in op or "path" not in op:
            raise PatchError("operation requires 'op' and 'path'")
        name = op["op"]
        if not isinstance(name, str):
            raise PatchError("op must be a string")
        tokens = _parse_pointer(op["path"])

        if name == "add":
            if "value" not in op:
                raise PatchError("add requires 'value'")
            doc = _add(doc, tokens, op["value"])
        elif name == "remove":
            _remove(doc, tokens)
        elif name == "replace":
            if "value" not in op:
                raise PatchError("replace requires 'value'")
            doc = _replace(doc, tokens, op["value"])
        elif name == "test":
            if "value" not in op:
                raise PatchError("test requires 'value'")
            actual = _get(doc, tokens)
            if not _json_equal(actual, op["value"]):
                raise PatchError("test operation failed")
        elif name == "move":
            if "from" not in op:
                raise PatchError("move requires 'from'")
            from_tokens = _parse_pointer(op["from"])
            if from_tokens == tokens:
                _get(doc, tokens)
                continue
            if len(from_tokens) < len(tokens) and tokens[:len(from_tokens)] == from_tokens:
                raise PatchError("cannot move a value into its own child")
            value = _remove(doc, from_tokens)
            doc = _add(doc, tokens, value)
        elif name == "copy":
            if "from" not in op:
                raise PatchError("copy requires 'from'")
            from_tokens = _parse_pointer(op["from"])
            value = _get(doc, from_tokens)
            doc = _add(doc, tokens, value)
        else:
            raise PatchError(f"unknown operation: {name!r}")

    return doc
