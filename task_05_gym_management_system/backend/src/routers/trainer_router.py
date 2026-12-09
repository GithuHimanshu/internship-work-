import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from core.dependencies import get_current_trainer, require_permissions
from core.security import hash_password
from database.database import get_db
from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User
from schemas.trainer_schema import (
    AssignTrainerRequest,
    AssignTrainerResponse,
    TrainerCreate,
    TrainerListResponse,
    TrainerMemberCountResponse,
    TrainerMembersResponse,
    TrainerMemberResponse,
    TrainerResponse,
    TrainerSelfUpdate,
    TrainerUpdate,
)
from schemas.auth_schema import ProvisionProfileAccountRequest, UserResponse
from services.access import ensure_admin_owns_member, ensure_admin_owns_trainer
from services.database import commit_or_conflict

router = APIRouter(prefix="/api/v1/trainers", tags=["Trainers"])


@router.get("/", response_model=TrainerListResponse)
def get_trainers(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:read:any"))],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> TrainerListResponse:
    total_count = db.scalar(
        select(func.count(Trainer.id)).where(
            Trainer.deleted_at.is_(None),
            Trainer.owner_admin_id == current_user.id,
        )
    )
    trainers = db.scalars(
        select(Trainer)
        .where(
            Trainer.deleted_at.is_(None),
            Trainer.owner_admin_id == current_user.id,
        )
        .order_by(
            Trainer.created_at.desc(),
            Trainer.joining_date.desc(),
            Trainer.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    ).all()
    return TrainerListResponse(
        message="Trainers retrieved successfully.",
        data=list(trainers),
        total_count=total_count or 0,
    )


@router.get("/deleted", response_model=TrainerListResponse)
def get_deleted_trainers(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:read:any"))],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> TrainerListResponse:
    total_count = db.scalar(
        select(func.count(Trainer.id)).where(
            Trainer.deleted_at.is_not(None),
            Trainer.owner_admin_id == current_user.id,
        )
    )
    trainers = db.scalars(
        select(Trainer)
        .where(
            Trainer.deleted_at.is_not(None),
            Trainer.owner_admin_id == current_user.id,
        )
        .order_by(Trainer.deleted_at.desc(), Trainer.id)
        .limit(limit)
        .offset(offset)
    ).all()
    return TrainerListResponse(
        message="Deleted trainers retrieved successfully.",
        data=list(trainers),
        total_count=total_count or 0,
    )


@router.get("/me", response_model=TrainerResponse)
def get_my_profile(
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
) -> Trainer:
    return trainer


@router.patch("/me", response_model=TrainerResponse)
def update_my_profile(
    data: TrainerSelfUpdate,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> Trainer:
    changes = data.model_dump(exclude_unset=True)
    if "phone" in changes and changes["phone"] != trainer.phone:
        duplicate = db.scalar(
            select(Trainer.id).where(
                Trainer.phone == changes["phone"],
                Trainer.id != trainer.id,
            )
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A trainer with this phone number already exists.",
            )

    for field, value in changes.items():
        setattr(trainer, field, value)
    commit_or_conflict(db)
    db.refresh(trainer)
    return trainer


@router.get("/me/members", response_model=TrainerMembersResponse)
def get_my_members(
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> TrainerMembersResponse:
    if trainer.owner_admin_id is None:
        return TrainerMembersResponse(total_members=0, members=[])

    members = db.scalars(
        select(Member)
        .where(
            Member.trainer_id == trainer.id,
            Member.owner_admin_id == trainer.owner_admin_id,
            Member.deleted_at.is_(None),
        )
        .order_by(
            Member.created_at.desc(),
            Member.joined_at.desc(),
            Member.id.desc(),
        )
    ).all()
    return TrainerMembersResponse(
        total_members=len(members),
        members=[
            TrainerMemberResponse.model_validate(member)
            for member in members
        ],
    )


@router.get("/me/members/count", response_model=TrainerMemberCountResponse)
def get_my_member_count(
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> TrainerMemberCountResponse:
    if trainer.owner_admin_id is None:
        return TrainerMemberCountResponse(
            trainer_id=trainer.id,
            total_members=0,
        )

    total_members = db.scalar(
        select(func.count(Member.id)).where(
            Member.trainer_id == trainer.id,
            Member.owner_admin_id == trainer.owner_admin_id,
            Member.deleted_at.is_(None),
        )
    )
    return TrainerMemberCountResponse(
        trainer_id=trainer.id,
        total_members=total_members or 0,
    )


@router.get("/{trainer_id}", response_model=TrainerResponse)
def get_trainer_by_id(
    trainer_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:read:any"))],
) -> Trainer:
    trainer = db.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)
    return trainer


@router.post(
    "/",
    response_model=TrainerResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_trainer(
    data: TrainerCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:create"))],
) -> Trainer:
    email = str(data.email)
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already belongs to an account.",
        )
    if db.scalar(select(Trainer.id).where(Trainer.email == email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A trainer with this email already exists.",
        )
    if db.scalar(select(Trainer.id).where(Trainer.phone == data.phone)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A trainer with this phone number already exists.",
        )

    user = User(
        email=email,
        hashed_password=hash_password(data.password.get_secret_value()),
        role="trainer",
    )
    trainer = Trainer(
        user=user,
        full_name=data.full_name,
        phone=data.phone,
        email=email,
        specialization=data.specialization,
        experience_years=data.experience_years,
        gender=data.gender,
        date_of_birth=data.date_of_birth,
        emergency_contact=data.emergency_contact,
        owner_admin_id=current_user.id,
    )
    db.add_all([user, trainer])
    commit_or_conflict(db)
    db.refresh(trainer)
    return trainer


@router.post(
    "/{trainer_id}/account",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def provision_trainer_account(
    trainer_id: uuid.UUID,
    data: ProvisionProfileAccountRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:manage_accounts"))],
) -> User:
    trainer = db.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)
    if trainer.user_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This trainer already has a login account.",
        )
    if trainer.email is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Add an email to the trainer profile before creating an account.",
        )

    email = trainer.email.strip().lower()
    user = db.scalar(
        select(User).where(func.lower(User.email) == email)
    )
    if user is not None:
        if user.role != "trainer":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The email belongs to a non-trainer account.",
            )
        linked_profile = db.scalar(
            select(Trainer.id).where(Trainer.user_id == user.id)
        )
        if linked_profile is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The account is already linked to another trainer.",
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
            role="trainer",
            is_active=trainer.is_active,
        )
        db.add(user)

    trainer.user = user
    trainer.email = email
    commit_or_conflict(db)
    db.refresh(user)
    return user


@router.patch("/{trainer_id}", response_model=TrainerResponse)
def update_trainer(
    trainer_id: uuid.UUID,
    data: TrainerUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:update"))],
) -> Trainer:
    trainer = db.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)

    changes = data.model_dump(exclude_unset=True)
    for field in ("full_name", "phone", "specialization", "experience_years", "is_active"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )
    if "email" in changes and changes["email"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Email cannot be null.",
        )

    if "phone" in changes and changes["phone"] != trainer.phone:
        duplicate = db.scalar(
            select(Trainer.id).where(
                Trainer.phone == changes["phone"],
                Trainer.id != trainer.id,
            )
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A trainer with this phone number already exists.",
            )

    if "email" in changes and changes["email"] != trainer.email:
        email = str(changes["email"])
        if db.scalar(
            select(Trainer.id).where(
                Trainer.email == email,
                Trainer.id != trainer.id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A trainer with this email already exists.",
            )
        if trainer.user_id and db.scalar(
            select(User.id).where(
                User.email == email,
                User.id != trainer.user_id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That email is already used by another account.",
            )
        if trainer.user is not None:
            trainer.user.email = email
        changes["email"] = email

    if "is_active" in changes and trainer.user is not None:
        trainer.user.is_active = changes["is_active"]

    for field, value in changes.items():
        setattr(trainer, field, value)
    commit_or_conflict(db)
    db.refresh(trainer)
    return trainer


@router.delete("/{trainer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trainer(
    trainer_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:delete"))],
) -> None:
    trainer = db.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)

    trainer.deleted_at = datetime.now(timezone.utc)
    trainer.is_active = False
    if trainer.user is not None:
        trainer.user.is_active = False
    commit_or_conflict(db)


@router.post("/{trainer_id}/restore", response_model=TrainerResponse)
def restore_trainer(
    trainer_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:delete"))],
) -> Trainer:
    trainer = db.get(Trainer, trainer_id)
    if trainer is None or trainer.deleted_at is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deleted trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)

    trainer.deleted_at = None
    commit_or_conflict(db)
    db.refresh(trainer)
    return trainer


@router.patch(
    "/members/{member_id}/assign-trainer",
    response_model=AssignTrainerResponse,
)
def assign_trainer_to_member(
    member_id: uuid.UUID,
    data: AssignTrainerRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("trainers:assign_members"))],
) -> AssignTrainerResponse:
    member = db.get(Member, member_id)
    if member is None or member.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found.",
        )
    ensure_admin_owns_member(current_user, member)

    trainer = db.get(Trainer, data.trainer_id)
    if trainer is None or trainer.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer not found.",
        )
    ensure_admin_owns_trainer(current_user, trainer)
    if not trainer.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot assign an inactive trainer.",
        )

    member.trainer_id = trainer.id
    commit_or_conflict(db)
    return AssignTrainerResponse(
        message="Trainer assigned successfully.",
        member_id=member.id,
        trainer_id=trainer.id,
    )
