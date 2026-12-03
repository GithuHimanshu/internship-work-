from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import HTTPException, status
from jwt import InvalidTokenError
from pwdlib import PasswordHash

from core.config import settings

password_hasher = PasswordHash.recommended()

ROLE_PERMISSIONS: dict[str, tuple[str, ...]] = {
    "admin": (
        "members:read:any",
        "members:create",
        "members:update",
        "members:delete",
        "members:manage_accounts",
        "trainers:read:any",
        "trainers:create",
        "trainers:update",
        "trainers:delete",
        "trainers:manage_accounts",
        "trainers:assign_members",
        "system:database:read",
    ),
    "trainer": (
        "profile:read:own",
        "members:read:assigned",
    ),
    "member": (
        "profile:read:own",
        "profile:update:own",
    ),
}


def credentials_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return password_hasher.verify(password, hashed)


def permissions_for_role(role: str) -> tuple[str, ...]:
    try:
        return ROLE_PERMISSIONS[role]
    except KeyError as exc:
        raise ValueError(f"Unknown user role: {role}") from exc


def _create_token(
    user_id: str,
    token_type: str,
    secret: str,
    expires: timedelta,
    token_version: int,
    additional_claims: dict[str, Any] | None = None,
) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "type": token_type,
        "ver": token_version,
        "iat": now,
        "exp": now + expires,
    }
    if additional_claims is not None:
        payload.update(additional_claims)
    return jwt.encode(payload, secret, algorithm=settings.ALGORITHM)


def create_access_token(
    user_id: str,
    role: str,
    token_version: int = 0,
) -> str:
    return _create_token(
        user_id,
        "access",
        settings.ACCESS_TOKEN_SECRET,
        timedelta(minutes=settings.ACCESS_TOKEN_EXPIRY),
        token_version,
        {
            "role": role,
            "permissions": list(permissions_for_role(role)),
        },
    )


def create_refresh_token(user_id: str, token_version: int = 0) -> str:
    return _create_token(
        user_id,
        "refresh",
        settings.REFRESH_TOKEN_SECRET,
        timedelta(days=settings.REFRESH_TOKEN_EXPIRY),
        token_version,
    )


def decode_token_claims(
    token: str,
    secret: str,
    expected_type: str,
) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, secret, algorithms=[settings.ALGORITHM])
    except InvalidTokenError as exc:
        raise credentials_error() from exc

    subject = payload.get("sub")
    token_version = payload.get("ver", 0)
    if (
        payload.get("type") != expected_type
        or not isinstance(subject, str)
        or not subject
        or type(token_version) is not int
        or token_version < 0
    ):
        raise credentials_error()
    return payload


def decode_token(token: str, secret: str, expected_type: str) -> str:
    return str(decode_token_claims(token, secret, expected_type)["sub"])
