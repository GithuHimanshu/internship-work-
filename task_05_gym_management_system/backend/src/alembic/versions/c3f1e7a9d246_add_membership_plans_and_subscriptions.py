"""add membership plans and manual subscriptions

Revision ID: c3f1e7a9d246
Revises: a6c8412d50be
Create Date: 2026-12-08

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c3f1e7a9d246"
down_revision: Union[str, Sequence[str], None] = "a6c8412d50be"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "membership_plans",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("duration_days", sa.Integer(), nullable=False),
        sa.Column("price_inr", sa.Numeric(10, 2), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "duration_days > 0",
            name="ck_membership_plans_duration_positive",
        ),
        sa.CheckConstraint(
            "price_inr >= 0",
            name="ck_membership_plans_price_non_negative",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_membership_plans_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_membership_plans_owner_admin_id",
        "membership_plans",
        ["owner_admin_id"],
    )
    op.create_table(
        "membership_subscriptions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("plan_id", sa.Uuid(), nullable=False),
        sa.Column("open_member_id", sa.Uuid(), nullable=True),
        sa.Column("plan_name", sa.String(length=100), nullable=False),
        sa.Column("duration_days", sa.Integer(), nullable=False),
        sa.Column("price_inr", sa.Numeric(10, 2), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="pending", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("activated_at", sa.Date(), nullable=True),
        sa.Column("expires_at", sa.Date(), nullable=True),
        sa.CheckConstraint(
            "status IN ('pending', 'active', 'rejected', 'cancelled', 'expired')",
            name="ck_membership_subscriptions_status",
        ),
        sa.CheckConstraint(
            "duration_days > 0",
            name="ck_membership_subscriptions_duration_positive",
        ),
        sa.CheckConstraint(
            "price_inr >= 0",
            name="ck_membership_subscriptions_price_non_negative",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_membership_subscriptions_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_membership_subscriptions_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["membership_plans.id"],
            name="fk_membership_subscriptions_plan_id_membership_plans",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["open_member_id"],
            ["members.id"],
            name="fk_membership_subscriptions_open_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("open_member_id"),
    )
    op.create_index(
        "ix_membership_subscriptions_member_id",
        "membership_subscriptions",
        ["member_id"],
    )
    op.create_index(
        "ix_membership_subscriptions_owner_admin_id",
        "membership_subscriptions",
        ["owner_admin_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_membership_subscriptions_owner_admin_id",
        table_name="membership_subscriptions",
    )
    op.drop_index(
        "ix_membership_subscriptions_member_id",
        table_name="membership_subscriptions",
    )
    op.drop_table("membership_subscriptions")
    op.drop_index(
        "ix_membership_plans_owner_admin_id",
        table_name="membership_plans",
    )
    op.drop_table("membership_plans")
