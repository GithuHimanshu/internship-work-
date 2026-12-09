from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.database import Base
from models.member_model import Member


class MembershipPlan(Base):
    __tablename__ = "membership_plans"
    __table_args__ = (
        CheckConstraint(
            "duration_days > 0",
            name="ck_membership_plans_duration_positive",
        ),
        CheckConstraint(
            "price_inr >= 0",
            name="ck_membership_plans_price_non_negative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_membership_plans_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    price_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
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


class MembershipSubscription(Base):
    __tablename__ = "membership_subscriptions"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'active', 'rejected', 'cancelled', 'expired')",
            name="ck_membership_subscriptions_status",
        ),
        CheckConstraint(
            "duration_days > 0",
            name="ck_membership_subscriptions_duration_positive",
        ),
        CheckConstraint(
            "price_inr >= 0",
            name="ck_membership_subscriptions_price_non_negative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    member_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_membership_subscriptions_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    owner_admin_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "users.id",
            name="fk_membership_subscriptions_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        nullable=False,
        index=True,
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey(
            "membership_plans.id",
            name="fk_membership_subscriptions_plan_id_membership_plans",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    renewal_of_subscription_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "membership_subscriptions.id",
            name="fk_membership_subscriptions_renewal_of_subscription_id",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    open_member_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid,
        ForeignKey(
            "members.id",
            name="fk_membership_subscriptions_open_member_id_members",
            ondelete="RESTRICT",
        ),
        nullable=True,
        unique=True,
    )
    plan_name: Mapped[str] = mapped_column(String(100), nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    price_inr: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20),
        default="pending",
        server_default="pending",
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=func.now(),
        server_default=func.now(),
        nullable=False,
    )
    activated_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    expires_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    member: Mapped[Member] = relationship("Member", foreign_keys=[member_id])
    plan: Mapped[MembershipPlan] = relationship("MembershipPlan")
