from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.database import Base
from models.member_model import Member
from models.membership_model import MembershipPlan, MembershipSubscription
from models.trainer_model import Trainer
from models.workout_model import WorkoutPlan


class WorkoutCompletion(Base):
    __tablename__ = "workout_completions"
    __table_args__ = (
        UniqueConstraint(
            "member_id",
            "plan_id",
            "day_label",
            "completion_date",
            name="uq_workout_completions_member_plan_day_date",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_workout_completions_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "workout_plans.id",
            name="fk_workout_completions_plan_id_workout_plans",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    day_label: Mapped[str] = mapped_column(String(60), nullable=False)
    completion_date: Mapped[date] = mapped_column(
        Date,
        default=date.today,
        server_default=func.current_date(),
        nullable=False,
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    plan: Mapped[WorkoutPlan] = relationship()


class FitnessGoal(Base):
    __tablename__ = "fitness_goals"
    __table_args__ = (
        CheckConstraint(
            "metric IN ('weight_kg', 'waist_cm', 'body_fat_percent')",
            name="ck_fitness_goals_metric",
        ),
        CheckConstraint(
            "target_direction IN ('at_most', 'at_least')",
            name="ck_fitness_goals_target_direction",
        ),
        CheckConstraint(
            "status IN ('active', 'completed', 'archived')",
            name="ck_fitness_goals_status",
        ),
        CheckConstraint("target_value > 0", name="ck_fitness_goals_target_positive"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_fitness_goals_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    metric: Mapped[str] = mapped_column(String(24), nullable=False)
    target_value: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    target_direction: Mapped[str] = mapped_column(String(10), nullable=False)
    target_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(
        String(12),
        default="active",
        server_default="active",
        nullable=False,
    )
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


class FitnessProgressEntry(Base):
    __tablename__ = "fitness_progress_entries"
    __table_args__ = (
        CheckConstraint(
            "metric IN ('weight_kg', 'waist_cm', 'body_fat_percent')",
            name="ck_fitness_progress_entries_metric",
        ),
        CheckConstraint("value > 0", name="ck_fitness_progress_entries_value_positive"),
        UniqueConstraint(
            "member_id",
            "metric",
            "recorded_on",
            name="uq_fitness_progress_member_metric_date",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_fitness_progress_entries_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    metric: Mapped[str] = mapped_column(String(24), nullable=False)
    value: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    recorded_on: Mapped[date] = mapped_column(Date, nullable=False)
    note: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )


class TrainerChangeRequest(Base):
    __tablename__ = "trainer_change_requests"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_trainer_change_requests_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_trainer_change_requests_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_trainer_change_requests_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    current_trainer_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "trainers.id",
            name="fk_trainer_change_requests_current_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    requested_trainer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "trainers.id",
            name="fk_trainer_change_requests_requested_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(12),
        default="pending",
        server_default="pending",
        nullable=False,
    )
    open_member_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_trainer_change_requests_open_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=True,
        unique=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    member: Mapped[Member] = relationship(foreign_keys=[member_id])
    current_trainer: Mapped[Optional[Trainer]] = relationship(
        foreign_keys=[current_trainer_id],
    )
    requested_trainer: Mapped[Trainer] = relationship(
        foreign_keys=[requested_trainer_id],
    )


class MembershipPlanChangeRequest(Base):
    __tablename__ = "membership_plan_change_requests"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_membership_plan_change_requests_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_membership_plan_change_requests_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_membership_plan_change_requests_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    active_subscription_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "membership_subscriptions.id",
            name="fk_membership_plan_change_requests_subscription_id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    requested_plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "membership_plans.id",
            name="fk_membership_plan_change_requests_plan_id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        String(12),
        default="pending",
        server_default="pending",
        nullable=False,
    )
    open_member_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_membership_plan_change_requests_open_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=True,
        unique=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    member: Mapped[Member] = relationship(foreign_keys=[member_id])
    active_subscription: Mapped[MembershipSubscription] = relationship()
    requested_plan: Mapped[MembershipPlan] = relationship()
