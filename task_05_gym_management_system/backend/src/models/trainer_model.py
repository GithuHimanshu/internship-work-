from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.database import Base
from models.user_model import User


class Trainer(Base):
    __tablename__ = "trainers"
    __table_args__ = (
        UniqueConstraint("email", name="uq_trainers_email"),
        UniqueConstraint("phone", name="uq_trainers_phone"),
        UniqueConstraint("user_id", name="uq_trainers_user_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    full_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(15))
    email: Mapped[Optional[str]] = mapped_column(String(255))
    gender: Mapped[Optional[str]] = mapped_column(String(10))
    date_of_birth: Mapped[Optional[date]]
    emergency_contact: Mapped[Optional[str]] = mapped_column(String(15))
    specialization: Mapped[str] = mapped_column(String(100), nullable=False)
    experience_years: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(default=True, server_default=text("true"))
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    joining_date: Mapped[date] = mapped_column(
        default=date.today,
        server_default=func.current_date(),
    )

    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_trainers_user_id_users",
            ondelete="SET NULL",
        ),
        nullable=True,
    )
    owner_admin_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_trainers_owner_admin_id_users",
            ondelete="SET NULL",
        ),
        nullable=True,
        index=True,
    )
    user: Mapped[Optional[User]] = relationship("User", foreign_keys=[user_id])
    members: Mapped[list["Member"]] = relationship(
        "Member",
        back_populates="trainer",
    )
