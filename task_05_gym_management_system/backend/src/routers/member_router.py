import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from core.dependencies import (
    get_current_member,
    get_current_user,
    require_permissions,
    require_roles,
)
from database.database import get_db
from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User
from schemas.member_schema import (
    MemberCreate,
    MemberResponse,
    MemberSelfUpdate,
    MemberUpdate,
)
from schemas.auth_schema import ProvisionProfileAccountRequest, UserResponse
from services.access import (
    ensure_admin_owns_member,
    ensure_admin_owns_trainer,
    ensure_can_access_member,
)
from services.database import commit_or_conflict

router = APIRouter(prefix="/api/v1/members", tags=["Members"], dependencies=[
                   Depends(require_roles("admin", "trainer", "member"))])


@router.get("/", response_model=list[MemberResponse])
def get_members(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:read:any"))],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[Member]:
    query = (
        select(Member)
        .options(selectinload(Member.trainer))
        .where(
            Member.deleted_at.is_(None),
            Member.owner_admin_id == current_user.id,
        )
        .order_by(
            Member.created_at.desc(),
            Member.joined_at.desc(),
            Member.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(query).all())


@router.get("/deleted", response_model=list[MemberResponse])
def get_deleted_members(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:read:any"))],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[Member]:
    query = (
        select(Member)
        .options(selectinload(Member.trainer))
        .where(
            Member.deleted_at.is_not(None),
            Member.owner_admin_id == current_user.id,
        )
        .order_by(Member.deleted_at.desc(), Member.id)
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(query).all())


@router.get("/me", response_model=MemberResponse)
def get_my_profile(
    member: Annotated[Member, Depends(get_current_member)],
) -> Member:
    return member


@router.patch("/me", response_model=MemberResponse)
def update_my_profile(
    data: MemberSelfUpdate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> Member:
    changes = data.model_dump(exclude_unset=True)
    if any(
        field in changes and changes[field] is None
        for field in ("full_name", "phone")
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Name and phone cannot be set to null.",
        )

    if "phone" in changes:
        duplicate = db.scalar(
            select(Member.id).where(
                Member.phone == changes["phone"],
                Member.id != member.id,
            )
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A member with this phone number already exists.",
            )

    for field, value in changes.items():
        setattr(member, field, value)
    commit_or_conflict(db)
    db.refresh(member)
    return member


@router.get("/{member_id}", response_model=MemberResponse)
def get_member(
    member_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Member:
    member = db.scalar(
        select(Member)
        .options(selectinload(Member.trainer))
        .where(Member.id == member_id)
    )
    if member is None or member.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found.",
        )
    ensure_can_access_member(db, current_user, member)
    return member


@router.post(
    "/",
    response_model=MemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_member(
    data: MemberCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:create"))],
) -> Member:
    if db.scalar(select(Member.id).where(Member.phone == data.phone)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A member with this phone number already exists.",
        )
    if data.email and db.scalar(
        select(Member.id).where(Member.email == str(data.email))
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A member with this email already exists.",
        )

    if data.trainer_id is not None:
        trainer = db.get(Trainer, data.trainer_id)
        if trainer is None or trainer.deleted_at is not None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Trainer not found.",
            )
        if not trainer.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot assign an inactive trainer.",
            )
        ensure_admin_owns_trainer(current_user, trainer)

    member = Member(**data.model_dump(), owner_admin_id=current_user.id)
    db.add(member)
    commit_or_conflict(db)
    db.refresh(member)
    return member


@router.post(
    "/{member_id}/account",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def provision_member_account(
    member_id: uuid.UUID,
    data: ProvisionProfileAccountRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:manage_accounts"))],
) -> User:
    member = db.get(Member, member_id)
    if member is None or member.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found.",
        )
    ensure_admin_owns_member(current_user, member)
    if member.user_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This member already has a login account.",
        )
    if member.email is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Add an email to the member profile before creating an account.",
        )

    email = member.email.strip().lower()
    user = db.scalar(
        select(User).where(func.lower(User.email) == email)
    )
    if user is not None:
        if user.role != "member":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The email belongs to a non-member account.",
            )
        linked_profile = db.scalar(
            select(Member.id).where(Member.user_id == user.id)
        )
        if linked_profile is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The account is already linked to another member.",
            )
    else:
        if data.password is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A password is required when creating a new account.",
            )
        user = User(
            email=email,
            hashed_password=hash_password(data.password.get_secret_value()),
            role="member",
            is_active=member.is_active,
        )
        db.add(user)

    member.user = user
    member.email = email
    commit_or_conflict(db)
    db.refresh(user)
    return user


@router.patch("/{member_id}", response_model=MemberResponse)
def update_member(
    member_id: uuid.UUID,
    data: MemberUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:update"))],
) -> Member:
    member = db.get(Member, member_id)
    if member is None or member.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found.",
        )
    ensure_admin_owns_member(current_user, member)

    changes = data.model_dump(exclude_unset=True)
    for field in ("full_name", "phone", "is_active"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )
    if "email" in changes and changes["email"] is None and member.user_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A linked account must keep an email address.",
        )

    if "phone" in changes and changes["phone"] != member.phone:
        duplicate = db.scalar(
            select(Member.id).where(
                Member.phone == changes["phone"],
                Member.id != member.id,
            )
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A member with this phone number already exists.",
            )

    if "email" in changes and changes["email"] != member.email:
        email = str(changes["email"]) if changes["email"] else None
        if email and db.scalar(
            select(Member.id).where(
                Member.email == email,
                Member.id != member.id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A member with this email already exists.",
            )
        if email and member.user_id and db.scalar(
            select(User.id).where(
                User.email == email,
                User.id != member.user_id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That email is already used by another account.",
            )
        if member.user is not None:
            member.user.email = email
        changes["email"] = email

    if changes.get("trainer_id") is not None:
        trainer = db.get(Trainer, changes["trainer_id"])
        if trainer is None or trainer.deleted_at is not None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Trainer not found.",
            )
        if not trainer.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot assign an inactive trainer.",
            )
        ensure_admin_owns_trainer(current_user, trainer)

    if "is_active" in changes and member.user is not None:
        member.user.is_active = changes["is_active"]

    for field, value in changes.items():
        setattr(member, field, value)
    commit_or_conflict(db)
    db.refresh(member)
    return member


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_member(
    member_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:delete"))],
) -> Response:
    member = db.get(Member, member_id)
    if member is None or member.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found.",
        )
    ensure_admin_owns_member(current_user, member)

    member.deleted_at = datetime.now(timezone.utc)
    member.is_active = False
    if member.user is not None:
        member.user.is_active = False
    commit_or_conflict(db)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{member_id}/restore", response_model=MemberResponse)
def restore_member(
    member_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:delete"))],
) -> Member:
    member = db.get(Member, member_id)
    if member is None or member.deleted_at is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted member not found.",
        )
    ensure_admin_owns_member(current_user, member)

    member.deleted_at = None
    commit_or_conflict(db)
    db.refresh(member)
    return member
