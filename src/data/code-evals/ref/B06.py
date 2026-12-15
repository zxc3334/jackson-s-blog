import base64
import hashlib
import hmac
import json
import os
import re
import time

_B64URL_RE = re.compile(r"^[A-Za-z0-9_-]*$")


def _b64url_encode(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(text):
    if not isinstance(text, str) or not _B64URL_RE.match(text) or len(text) % 4 == 1:
        raise ValueError("invalid base64url segment")
    padding = "=" * (-len(text) % 4)
    try:
        return base64.urlsafe_b64decode(text + padding)
    except Exception as exc:
        raise ValueError("invalid base64url segment") from exc


def _validate_password(password):
    if not isinstance(password, str):
        raise ValueError("password must be a str")


def _validate_iterations(iterations):
    if isinstance(iterations, bool) or not isinstance(iterations, int) or iterations < 1:
        raise ValueError("iterations must be an integer >= 1")


def _validate_secret(secret):
    if not isinstance(secret, str) or not secret:
        raise ValueError("secret must be a non-empty str")


def _validate_now(now):
    if now is None:
        return int(time.time())
    if isinstance(now, bool) or not isinstance(now, int):
        raise ValueError("now must be an integer")
    return now


def hash_password(password, *, salt=None, iterations=100_000):
    _validate_password(password)
    _validate_iterations(iterations)
    if salt is None:
        salt = os.urandom(16)
    elif not isinstance(salt, bytes) or len(salt) == 0:
        raise ValueError("salt must be non-empty bytes")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    salt_b64 = base64.b64encode(salt).decode("ascii")
    hash_b64 = base64.b64encode(digest).decode("ascii")
    return f"pbkdf2_sha256${iterations}${salt_b64}${hash_b64}"


def verify_password(password, encoded):
    try:
        if not isinstance(password, str) or not isinstance(encoded, str):
            return False
        parts = encoded.split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False
        iterations_text, salt_b64, hash_b64 = parts[1], parts[2], parts[3]
        if not iterations_text.isdigit():
            return False
        iterations = int(iterations_text)
        if iterations < 1:
            return False
        salt = base64.b64decode(salt_b64.encode("ascii"), validate=True)
        expected = base64.b64decode(hash_b64.encode("ascii"), validate=True)
        if not salt or len(expected) != 32:
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def _compact_json_bytes(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def issue_token(claims, secret, ttl_seconds=None, now=None):
    _validate_secret(secret)
    if not isinstance(claims, dict):
        raise ValueError("claims must be a dict")
    timestamp = _validate_now(now)
    if ttl_seconds is not None:
        if isinstance(ttl_seconds, bool) or not isinstance(ttl_seconds, int) or ttl_seconds <= 0:
            raise ValueError("ttl_seconds must be a positive integer")

    header = {"alg": "HS256", "typ": "JWT"}
    try:
        payload = json.loads(json.dumps(claims, ensure_ascii=False))
    except (TypeError, ValueError) as exc:
        raise ValueError("claims must be JSON-serializable") from exc
    payload["iat"] = timestamp
    if ttl_seconds is None:
        payload.pop("exp", None)
    else:
        payload["exp"] = timestamp + ttl_seconds

    header_b64 = _b64url_encode(_compact_json_bytes(header))
    payload_b64 = _b64url_encode(_compact_json_bytes(payload))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def verify_token(token, secret, now=None):
    _validate_secret(secret)
    current_time = _validate_now(now)
    if not isinstance(token, str):
        raise ValueError("token must be a string")
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("invalid token format")
    header_b64, payload_b64, signature_b64 = parts
    if not header_b64 or not payload_b64 or not signature_b64:
        raise ValueError("invalid token format")

    try:
        header = json.loads(_b64url_decode(header_b64).decode("utf-8"))
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception as exc:
        raise ValueError("invalid token encoding") from exc
    if not isinstance(header, dict) or not isinstance(payload, dict):
        raise ValueError("invalid token payload")
    if header.get("alg") != "HS256":
        raise ValueError("unsupported token alg")

    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        provided_sig = _b64url_decode(signature_b64)
    except ValueError as exc:
        raise ValueError("invalid token signature") from exc
    if not hmac.compare_digest(expected_sig, provided_sig):
        raise ValueError("invalid token signature")

    if "exp" in payload:
        exp = payload["exp"]
        if isinstance(exp, bool) or not isinstance(exp, (int, float)):
            raise ValueError("invalid exp claim")
        if current_time >= exp:
            raise ValueError("token expired")

    return payload
