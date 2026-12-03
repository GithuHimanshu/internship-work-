import uuid
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.config import settings
from core.dependencies import get_current_user
from core.security import (
    credentials_error,
    create_access_token,
    create_refresh_token,
    decode_token_claims,
    hash_password,
    verify_password,
)
from database.database import get_db
from models.member_model import Member
from models.user_model import User
from schemas.auth_schema import (
    LoginRequest,
    RegistrationResponse,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from services.database import commit_or_conflict

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])

REFRESH_COOKIE = "refresh_token"
COOKIE_OPTIONS = {
    "httponly": True,
    "secure": settings.COOKIE_SECURE,
    "samesite": settings.COOKIE_SAMESITE,
    "path": "/api/v1/auth",
}
REFRESH_COOKIE_MAX_AGE = settings.REFRESH_TOKEN_EXPIRY * 24 * 60 * 60


def _set_refresh_cookie(response: Response, user: User) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=create_refresh_token(str(user.id), user.token_version),
        max_age=REFRESH_COOKIE_MAX_AGE,
        **COOKIE_OPTIONS,
    )


@router.post(
    "/register",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    db: Annotated[Session, Depends(get_db)],
) -> RegistrationResponse:
    email = str(data.email)
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered.",
        )
    if db.scalar(select(Member.id).where(Member.email == email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A gym profile already uses this email. Contact the gym to link it.",
        )
    if db.scalar(select(Member.id).where(Member.phone == data.phone)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A member with this phone number already exists.",
        )

    user = User(
        email=email,
        hashed_password=hash_password(data.password),
        role="member",
    )
    member = Member(
        user=user,
        full_name=data.full_name,
        phone=data.phone,
        email=email,
    )
    db.add_all([user, member])
    commit_or_conflict(db)
    db.refresh(user)
    db.refresh(member)

    return RegistrationResponse(user=user, member_id=member.id)


@router.post("/login", response_model=TokenResponse)
def login(
    data: LoginRequest,
    response: Response,
    db: Annotated[Session, Depends(get_db)],
) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == str(data.email)))

    if user is None or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled.",
        )

    _set_refresh_cookie(response, user)
    return TokenResponse(
        access_token=create_access_token(
            str(user.id),
            user.role,
            user.token_version,
        )
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(
    db: Annotated[Session, Depends(get_db)],
    refresh_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE)] = None,
) -> TokenResponse:
    if refresh_token is None:
        raise credentials_error()

    claims = decode_token_claims(
        refresh_token,
        settings.REFRESH_TOKEN_SECRET,
        "refresh",
    )
    try:
        user_uuid = uuid.UUID(claims["sub"])
    except ValueError as exc:
        raise credentials_error() from exc

    user = db.get(User, user_uuid)
    if (
        user is None
        or not user.is_active
        or claims.get("ver", 0) != user.token_version
    ):
        raise credentials_error()

    return TokenResponse(
        access_token=create_access_token(
            str(user.id),
            user.role,
            user.token_version,
        )
    )


@router.post("/logout")
def logout(
    response: Response,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    current_user.token_version += 1
    db.commit()
    response.delete_cookie(REFRESH_COOKIE, **COOKIE_OPTIONS)
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserResponse)
def get_my_account(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    return current_user
