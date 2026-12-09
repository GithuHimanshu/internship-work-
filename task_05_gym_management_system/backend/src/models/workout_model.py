from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.database import Base


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"
    __table_args__ = (
        UniqueConstraint("member_id", name="uq_workout_plans_member_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_workout_plans_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    trainer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "trainers.id",
            name="fk_workout_plans_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_workout_plans_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        onupdate=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    exercises: Mapped[list[WorkoutExercise]] = relationship(
        back_populates="plan",
        cascade="all, delete-orphan",
        order_by="WorkoutExercise.position",
    )


class WorkoutExercise(Base):
    __tablename__ = "workout_exercises"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "workout_plans.id",
            name="fk_workout_exercises_plan_id_workout_plans",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    day_label: Mapped[str] = mapped_column(String(60), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    sets: Mapped[int] = mapped_column(Integer, nullable=False)
    reps: Mapped[str] = mapped_column(String(30), nullable=False)
    rest_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    plan: Mapped[WorkoutPlan] = relationship(back_populates="exercises")


class WorkoutPlanHistory(Base):
    __tablename__ = "workout_plan_history"
    __table_args__ = (
        Index(
            "ix_workout_plan_history_member_saved_at",
            "member_id",
            "saved_at",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    workout_plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "workout_plans.id",
            name="fk_workout_plan_history_workout_plan_id_workout_plans",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_workout_plan_history_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    trainer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "trainers.id",
            name="fk_workout_plan_history_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_workout_plan_history_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    exercises: Mapped[list[dict[str, object]]] = mapped_column(
        JSON,
        nullable=False,
    )
    saved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_chat_messages_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_chat_messages_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    trainer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "trainers.id",
            name="fk_chat_messages_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    sender_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_chat_messages_sender_user_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
