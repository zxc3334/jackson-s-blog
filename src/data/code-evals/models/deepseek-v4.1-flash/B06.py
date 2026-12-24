"""Authentication utilities: PBKDF2 password hashing and HS256 JWT-like tokens.

Standard library only. Public API:

- hash_password / verify_password
- issue_token / verify_token
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import hmac
import json
import re
import secrets
import time

__all__ = [
    "hash_password",
    "verify_password",
    "issue_token",
    "verify_token",
]

_HASH_SCHEME = "pbkdf2_sha256"
_SALT_BYTES = 16
_DERIVED_KEY_BYTES = 32
_DEFAULT_ITERATIONS = 100_000

_JWT_HEADER = {"alg": "HS256", "typ": "JWT"}

_B64URL_RE = re.compile(r"^[A-Za-z0-9_-]*$")
_DIGITS_RE = re.compile(r"^[0-9]+$")


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _b64encode_standard(raw: bytes) -> str:
    return base64.b64encode(raw).decode("ascii")


def _b64decode_standard(data: str) -> bytes:
    if not isinstance(data, str):
        raise ValueError("base64 value must be a str")
    try:
        raw = data.encode("ascii")
    except UnicodeEncodeError as exc:
        raise ValueError("invalid base64") from exc
    if len(raw) % 4 != 0:
        raise ValueError("invalid base64 padding")
    try:
        return base64.b64decode(raw, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("invalid base64") from exc


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    if not isinstance(segment, str):
        raise ValueError("invalid base64url segment")
    if _B64URL_RE.match(segment) is None:
        raise ValueError("invalid base64url segment")
    if len(segment) % 4 == 1:
        raise ValueError("invalid base64url length")
    padding = "=" * (-len(segment) % 4)
    try:
        return base64.urlsafe_b64decode(segment + padding)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("invalid base64url segment") from exc


def _json_encode(obj) -> bytes:
    try:
        text = json.dumps(obj, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
        return text.encode("utf-8")
    except (TypeError, ValueError) as exc:
        raise ValueError("object is not JSON serializable") from exc


def _json_decode_object(raw: bytes, name: str) -> dict:
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError(f"invalid {name} encoding") from exc
    try:
        obj = json.loads(text)
    except (ValueError, TypeError) as exc:
        raise ValueError(f"invalid {name} JSON") from exc
    if not isinstance(obj, dict):
        raise ValueError(f"{name} must be a JSON object")
    return obj


def _validate_secret(secret) -> str:
    if not isinstance(secret, str) or secret == "":
        raise ValueError("secret must be a non-empty str")
    return secret


def _validate_now(now) -> None:
    if now is None:
        return
    if isinstance(now, bool) or not isinstance(now, int):
        raise ValueError("now must be an integer timestamp")


def _is_valid_int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------

def hash_password(password: str, *, salt: bytes | None = None, iterations: int = 100_000) -> str:
    """Hash ``password`` with PBKDF2-HMAC-SHA256.

    Returns ``pbkdf2_sha256$<iterations>$<salt_base64>$<hash_base64>``.
    """
    if not isinstance(password, str):
        raise ValueError("password must be a str")
    if not _is_valid_int(iterations) or iterations < 1:
        raise ValueError("iterations must be an integer >= 1")

    if salt is None:
        salt_bytes = secrets.token_bytes(_SALT_BYTES)
    else:
        if not isinstance(salt, bytes) or len(salt) == 0:
            raise ValueError("salt must be a non-empty bytes object")
        salt_bytes = salt

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_bytes,
        iterations,
        dklen=_DERIVED_KEY_BYTES,
    )

    return "${}${}${}${}".format(
        _HASH_SCHEME,
        iterations,
        _b64encode_standard(salt_bytes),
        _b64encode_standard(derived),
    )


def verify_password(password: str, encoded: str) -> bool:
    """Verify ``password`` against an encoded PBKDF2 hash.

    Never raises: any malformed input simply returns ``False``.
    """
    try:
        if not isinstance(password, str) or not isinstance(encoded, str):
            return False

        parts = encoded.split("$")
        if len(parts) != 4:
            return False

        scheme, iterations_text, salt_text, hash_text = parts
        if scheme != _HASH_SCHEME:
            return False
        if _DIGITS_RE.match(iterations_text) is None:
            return False

        iterations = int(iterations_text)
        if iterations < 1:
            return False

        salt_bytes = _b64decode_standard(salt_text)
        expected = _b64decode_standard(hash_text)
        if len(salt_bytes) == 0 or len(expected) == 0:
            return False

        derived = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt_bytes,
            iterations,
            dklen=_DERIVED_KEY_BYTES,
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Stateless signed tokens (JWT-like, HS256)
# ---------------------------------------------------------------------------

def issue_token(
    claims: dict,
    secret: str,
    ttl_seconds: int | None = None,
    now: int | None = None,
) -> str:
    """Issue a signed HS256 token carrying ``claims``."""
    if not isinstance(claims, dict):
        raise ValueError("claims must be a dict")
    _validate_secret(secret)
    _validate_now(now)

    if ttl_seconds is not None:
        if not _is_valid_int(ttl_seconds) or ttl_seconds <= 0:
            raise ValueError("ttl_seconds must be a positive integer")

    issued_at = int(time.time()) if now is None else now

    payload = dict(claims)
    # Caller-provided iat/exp are ignored/overridden.
    payload.pop("iat", None)
    payload.pop("exp", None)
    payload["iat"] = issued_at
    if ttl_seconds is not None:
        payload["exp"] = issued_at + ttl_seconds

    header_b64 = _b64url_encode(_json_encode(_JWT_HEADER))
    payload_b64 = _b64url_encode(_json_encode(payload))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(
        secret.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()

    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def verify_token(token: str, secret: str, now: int | None = None) -> dict:
    """Verify a token and return its payload dict.

    Raises ``ValueError`` for any invalid token (malformed, bad algorithm,
    bad signature, invalid secret, or expired token).
    """
    _validate_secret(secret)
    _validate_now(now)

    if not isinstance(token, str) or token == "":
        raise ValueError("token must be a non-empty str")

    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("malformed token: expected 3 segments")

    header_b64, payload_b64, signature_b64 = parts

    header = _json_decode_object(_b64url_decode(header_b64), "header")
    if header.get("alg") != "HS256":
        raise ValueError("unsupported algorithm")

    signature = _b64url_decode(signature_b64)
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_signature = hmac.new(
        secret.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()

    if not hmac.compare_digest(signature, expected_signature):
        raise ValueError("signature mismatch")

    payload = _json_decode_object(_b64url_decode(payload_b64), "payload")

    current_time = int(time.time()) if now is None else now

    if "exp" in payload:
        exp = payload["exp"]
        if isinstance(exp, bool) or not isinstance(exp, (int, float)):
            raise ValueError("invalid exp claim")
        if current_time >= exp:
            raise ValueError("token expired")

    return payload
