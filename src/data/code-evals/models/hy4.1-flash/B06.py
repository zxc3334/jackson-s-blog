from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import time
from typing import Any

__all__ = ["hash_password", "verify_password", "issue_token", "verify_token"]

_PASSWORD_SCHEME = "pbkdf2_sha256"
_DK_LEN = 32
_HEADER = {"alg": "HS256", "typ": "JWT"}
_B64URL_RE = re.compile(r"[A-Za-z0-9_-]+")


def _is_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _utf8_bytes(value: str, name: str) -> bytes:
    if not isinstance(value, str):
        raise ValueError(f"{name} must be a str")
    try:
        return value.encode("utf-8")
    except UnicodeEncodeError as exc:
        raise ValueError(f"{name} must be valid UTF-8") from exc


def _secret_bytes(secret: str) -> bytes:
    if not isinstance(secret, str) or secret == "":
        raise ValueError("secret must be a non-empty str")
    return _utf8_bytes(secret, "secret")


def _resolve_now(now: int | None) -> int:
    if now is None:
        return int(time.time())
    if not _is_int(now):
        raise ValueError("now must be an integer")
    return int(now)


def _b64_std_encode(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _b64_std_decode_strict(value: str) -> bytes:
    if not isinstance(value, str) or not value:
        raise ValueError("invalid base64")
    try:
        raw = value.encode("ascii")
    except UnicodeEncodeError as exc:
        raise ValueError("invalid base64") from exc
    try:
        decoded = base64.b64decode(raw, validate=True)
    except Exception as exc:
        raise ValueError("invalid base64") from exc
    if base64.b64encode(decoded).decode("ascii") != value:
        raise ValueError("invalid base64")
    return decoded


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode_strict(value: str) -> bytes:
    if not isinstance(value, str) or not value:
        raise ValueError("invalid base64url")
    if len(value) % 4 == 1:
        raise ValueError("invalid base64url")
    if _B64URL_RE.fullmatch(value) is None:
        raise ValueError("invalid base64url")
    padded = value.encode("ascii") + b"=" * (-len(value) % 4)
    try:
        decoded = base64.urlsafe_b64decode(padded)
    except Exception as exc:
        raise ValueError("invalid base64url") from exc
    if _b64url_encode(decoded) != value:
        raise ValueError("invalid base64url")
    return decoded


def _json_dumps_utf8(value: Any) -> bytes:
    try:
        return json.dumps(
            value,
            ensure_ascii=False,
            separators=(",", ":"),
            allow_nan=False,
        ).encode("utf-8")
    except (TypeError, ValueError, UnicodeEncodeError, RecursionError, OverflowError) as exc:
        raise ValueError("invalid JSON") from exc


def _reject_json_constant(value: str) -> Any:
    raise ValueError("invalid JSON constant")


def _json_loads_utf8(data: bytes) -> Any:
    try:
        return json.loads(data.decode("utf-8"), parse_constant=_reject_json_constant)
    except Exception as exc:
        raise ValueError("invalid JSON") from exc


def hash_password(
    password: str,
    *,
    salt: bytes | None = None,
    iterations: int = 100_000,
) -> str:
    if not isinstance(password, str):
        raise ValueError("password must be a str")
    if not _is_int(iterations) or iterations < 1:
        raise ValueError("iterations must be an integer >= 1")
    iterations = int(iterations)

    if salt is None:
        salt_bytes = os.urandom(16)
    else:
        if not isinstance(salt, bytes) or len(salt) == 0:
            raise ValueError("salt must be non-empty bytes")
        salt_bytes = bytes(salt)

    password_bytes = _utf8_bytes(password, "password")
    try:
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            password_bytes,
            salt_bytes,
            iterations,
            dklen=_DK_LEN,
        )
    except (OverflowError, ValueError) as exc:
        raise ValueError("invalid iterations") from exc

    return (
        f"{_PASSWORD_SCHEME}${iterations}$"
        f"{_b64_std_encode(salt_bytes)}${_b64_std_encode(derived)}"
    )


def verify_password(password: str, encoded: str) -> bool:
    try:
        if not isinstance(password, str) or not isinstance(encoded, str):
            return False

        parts = encoded.split("$")
        if len(parts) != 4:
            return False

        scheme, iterations_text, salt_b64, hash_b64 = parts
        if scheme != _PASSWORD_SCHEME:
            return False

        if not iterations_text or not all("0" <= ch <= "9" for ch in iterations_text):
            return False
        iterations = int(iterations_text)
        if iterations < 1:
            return False

        salt = _b64_std_decode_strict(salt_b64)
        expected = _b64_std_decode_strict(hash_b64)
        if not salt or len(expected) != _DK_LEN:
            return False

        password_bytes = _utf8_bytes(password, "password")
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            password_bytes,
            salt,
            iterations,
            dklen=_DK_LEN,
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def issue_token(
    claims: dict,
    secret: str,
    ttl_seconds: int | None = None,
    now: int | None = None,
) -> str:
    secret_bytes = _secret_bytes(secret)
    if not isinstance(claims, dict):
        raise ValueError("claims must be a dict")

    if ttl_seconds is not None:
        if not _is_int(ttl_seconds) or ttl_seconds <= 0:
            raise ValueError("ttl_seconds must be a positive integer")
        ttl = int(ttl_seconds)
    else:
        ttl = None

    iat = _resolve_now(now)

    payload = dict(claims)
    payload["iat"] = iat
    if ttl is None:
        payload.pop("exp", None)
    else:
        payload["exp"] = iat + ttl

    header_b64 = _b64url_encode(_json_dumps_utf8(_HEADER))
    payload_b64 = _b64url_encode(_json_dumps_utf8(payload))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(secret_bytes, signing_input, hashlib.sha256).digest()

    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def verify_token(token: str, secret: str, now: int | None = None) -> dict:
    secret_bytes = _secret_bytes(secret)
    now_ts = _resolve_now(now)

    if not isinstance(token, str):
        raise ValueError("invalid token")

    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("invalid token")

        header_b64, payload_b64, signature_b64 = parts
        header_bytes = _b64url_decode_strict(header_b64)
        payload_bytes = _b64url_decode_strict(payload_b64)
        signature = _b64url_decode_strict(signature_b64)

        header = _json_loads_utf8(header_bytes)
        payload = _json_loads_utf8(payload_bytes)
    except Exception as exc:
        raise ValueError("invalid token") from exc

    if header != _HEADER:
        raise ValueError("invalid header")
    if not isinstance(payload, dict):
        raise ValueError("invalid payload")

    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_signature = hmac.new(secret_bytes, signing_input, hashlib.sha256).digest()
    if not hmac.compare_digest(signature, expected_signature):
        raise ValueError("invalid signature")

    if "exp" in payload:
        exp = payload["exp"]
        if not _is_int(exp):
            raise ValueError("invalid exp")
        if now_ts >= int(exp):
            raise ValueError("token expired")

    return payload
