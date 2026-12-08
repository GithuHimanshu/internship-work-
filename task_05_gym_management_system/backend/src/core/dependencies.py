import uuid
from typing import Annotated, Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.config import settings
from core.security import (
    credentials_error,
    decode_token_claims,
    permissions_for_role,
)
from database.database import get_db
from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User

bearer_scheme = HTTPBearer(auto_error=False)
ACCESS_TOKEN_SECRET = settings.ACCESS_TOKEN_SECRET


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None:
        raise credentials_error()

    claims = decode_token_claims(
        credentials.credentials,
        ACCESS_TOKEN_SECRET,
        "access",
    )
    try:
        user = db.get(User, uuid.UUID(claims["sub"]))
    except ValueError as exc:
        raise credentials_error() from exc

    if user is None or not user.is_active or claims.get("ver", 0) != user.token_version:
        raise credentials_error()

    try:
        expected_permissions = list(permissions_for_role(user.role))
    except ValueError as exc:
        raise credentials_error() from exc

    if (
        claims.get("role") != user.role
        or claims.get("permissions") != expected_permissions
    ):
        raise credentials_error()

    return user


def get_current_member(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Member:
    if current_user.role != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only members can access this resource.",
        )

    member = db.scalar(
        select(Member).where(
            Member.user_id == current_user.id,
            Member.deleted_at.is_(None),
        )
    )
    if member is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member profile not found.",
        )
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Member profile is inactive.",
        )
    return member


def get_current_trainer(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Trainer:
    if current_user.role != "trainer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only trainers can access this resource.",
        )

    trainer = db.scalar(
        select(Trainer).where(
            Trainer.user_id == current_user.id,
            Trainer.deleted_at.is_(None),
        )
    )
    if trainer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer profile not found.",
        )
    if not trainer.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainer profile is inactive.",
        )
    return trainer


def require_roles(*roles: str) -> Callable[..., User]:
    def checker(
        current_user: Annotated[User, Depends(get_current_user)],
    ) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user

    return checker


def require_permissions(*permissions: str) -> Callable[..., User]:
    required_permissions = frozenset(permissions)
    if not required_permissions:
        raise ValueError("At least one permission is required.")

    def checker(
        current_user: Annotated[User, Depends(get_current_user)],
    ) -> User:
        granted_permissions = permissions_for_role(current_user.role)
        if not required_permissions.issubset(granted_permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return current_user

    return checker
