from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User


def get_trainer_profile(db: Session, user: User) -> Trainer:
    trainer = db.scalar(
        select(Trainer).where(
            Trainer.user_id == user.id,
            Trainer.deleted_at.is_(None),
        )
    )
    if trainer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer profile not found.",
        )
    return trainer


def ensure_can_access_member(db: Session, user: User, member: Member) -> None:
    if user.role == "admin":
        return
    if user.role == "member" and member.user_id == user.id:
        return
    if user.role == "trainer":
        trainer = get_trainer_profile(db, user)
        if member.trainer_id == trainer.id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You can only access your own profile or assigned members.",
    )
