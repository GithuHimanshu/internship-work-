"""add member progress, workout history, and change requests

Revision ID: f1c8b93a4d62
Revises: dd4bba821c7f
Create Date: 2026-12-08

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f1c8b93a4d62"
down_revision: Union[str, Sequence[str], None] = "dd4bba821c7f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "membership_subscriptions",
        sa.Column("renewal_of_subscription_id", sa.Uuid(), nullable=True),
    )
    op.create_foreign_key(
        "fk_membership_subscriptions_renewal_of_subscription_id",
        "membership_subscriptions",
        "membership_subscriptions",
        ["renewal_of_subscription_id"],
        ["id"],
        ondelete="RESTRICT",
    )

    op.create_table(
        "workout_completions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("plan_id", sa.Uuid(), nullable=False),
        sa.Column("day_label", sa.String(length=60), nullable=False),
        sa.Column(
            "completion_date",
            sa.Date(),
            server_default=sa.func.current_date(),
            nullable=False,
        ),
        sa.Column(
            "completed_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_workout_completions_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["workout_plans.id"],
            name="fk_workout_completions_plan_id_workout_plans",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "member_id",
            "plan_id",
            "day_label",
            "completion_date",
            name="uq_workout_completions_member_plan_day_date",
        ),
    )
    op.create_index(
        "ix_workout_completions_member_id",
        "workout_completions",
        ["member_id"],
    )
    op.create_index(
        "ix_workout_completions_plan_id",
        "workout_completions",
        ["plan_id"],
    )

    op.create_table(
        "fitness_goals",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=100), nullable=False),
        sa.Column("metric", sa.String(length=24), nullable=False),
        sa.Column("target_value", sa.Numeric(precision=8, scale=2), nullable=False),
        sa.Column("target_direction", sa.String(length=10), nullable=False),
        sa.Column("target_date", sa.Date(), nullable=True),
        sa.Column(
            "status",
            sa.String(length=12),
            server_default="active",
            nullable=False,
        ),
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
            "metric IN ('weight_kg', 'waist_cm', 'body_fat_percent')",
            name="ck_fitness_goals_metric",
        ),
        sa.CheckConstraint(
            "target_direction IN ('at_most', 'at_least')",
            name="ck_fitness_goals_target_direction",
        ),
        sa.CheckConstraint(
            "status IN ('active', 'completed', 'archived')",
            name="ck_fitness_goals_status",
        ),
        sa.CheckConstraint(
            "target_value > 0",
            name="ck_fitness_goals_target_positive",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_fitness_goals_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_fitness_goals_member_id", "fitness_goals", ["member_id"])

    op.create_table(
        "fitness_progress_entries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("metric", sa.String(length=24), nullable=False),
        sa.Column("value", sa.Numeric(precision=8, scale=2), nullable=False),
        sa.Column("recorded_on", sa.Date(), nullable=False),
        sa.Column("note", sa.String(length=300), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "metric IN ('weight_kg', 'waist_cm', 'body_fat_percent')",
            name="ck_fitness_progress_entries_metric",
        ),
        sa.CheckConstraint(
            "value > 0",
            name="ck_fitness_progress_entries_value_positive",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_fitness_progress_entries_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "member_id",
            "metric",
            "recorded_on",
            name="uq_fitness_progress_member_metric_date",
        ),
    )
    op.create_index(
        "ix_fitness_progress_entries_member_id",
        "fitness_progress_entries",
        ["member_id"],
    )

    op.create_table(
        "trainer_change_requests",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("current_trainer_id", sa.Uuid(), nullable=True),
        sa.Column("requested_trainer_id", sa.Uuid(), nullable=False),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column(
            "status",
            sa.String(length=12),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("open_member_id", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_trainer_change_requests_status",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_trainer_change_requests_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_trainer_change_requests_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["current_trainer_id"],
            ["trainers.id"],
            name="fk_trainer_change_requests_current_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["requested_trainer_id"],
            ["trainers.id"],
            name="fk_trainer_change_requests_requested_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["open_member_id"],
            ["members.id"],
            name="fk_trainer_change_requests_open_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("open_member_id"),
    )
    op.create_index(
        "ix_trainer_change_requests_member_id",
        "trainer_change_requests",
        ["member_id"],
    )
    op.create_index(
        "ix_trainer_change_requests_owner_admin_id",
        "trainer_change_requests",
        ["owner_admin_id"],
    )

    op.create_table(
        "membership_plan_change_requests",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("active_subscription_id", sa.Uuid(), nullable=False),
        sa.Column("requested_plan_id", sa.Uuid(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=12),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("open_member_id", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_membership_plan_change_requests_status",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_membership_plan_change_requests_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_membership_plan_change_requests_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["active_subscription_id"],
            ["membership_subscriptions.id"],
            name="fk_membership_plan_change_requests_subscription_id",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["requested_plan_id"],
            ["membership_plans.id"],
            name="fk_membership_plan_change_requests_plan_id",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["open_member_id"],
            ["members.id"],
            name="fk_membership_plan_change_requests_open_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("open_member_id"),
    )
    op.create_index(
        "ix_membership_plan_change_requests_member_id",
        "membership_plan_change_requests",
        ["member_id"],
    )
    op.create_index(
        "ix_membership_plan_change_requests_owner_admin_id",
        "membership_plan_change_requests",
        ["owner_admin_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_membership_plan_change_requests_owner_admin_id",
        table_name="membership_plan_change_requests",
    )
    op.drop_index(
        "ix_membership_plan_change_requests_member_id",
        table_name="membership_plan_change_requests",
    )
    op.drop_table("membership_plan_change_requests")
    op.drop_constraint(
        "fk_membership_subscriptions_renewal_of_subscription_id",
        "membership_subscriptions",
        type_="foreignkey",
    )
    op.drop_column("membership_subscriptions", "renewal_of_subscription_id")
    op.drop_index(
        "ix_trainer_change_requests_owner_admin_id",
        table_name="trainer_change_requests",
    )
    op.drop_index(
        "ix_trainer_change_requests_member_id",
        table_name="trainer_change_requests",
    )
    op.drop_table("trainer_change_requests")
    op.drop_index(
        "ix_fitness_progress_entries_member_id",
        table_name="fitness_progress_entries",
    )
    op.drop_table("fitness_progress_entries")
    op.drop_index("ix_fitness_goals_member_id", table_name="fitness_goals")
    op.drop_table("fitness_goals")
    op.drop_index(
        "ix_workout_completions_plan_id",
        table_name="workout_completions",
    )
    op.drop_index(
        "ix_workout_completions_member_id",
        table_name="workout_completions",
    )
    op.drop_table("workout_completions")
