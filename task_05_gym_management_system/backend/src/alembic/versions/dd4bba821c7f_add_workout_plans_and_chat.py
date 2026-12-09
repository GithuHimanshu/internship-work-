"""add trainer-managed workout plans and member-trainer chat

Revision ID: dd4bba821c7f
Revises: c3f1e7a9d246
Create Date: 2026-12-08

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "dd4bba821c7f"
down_revision: Union[str, Sequence[str], None] = "c3f1e7a9d246"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "workout_plans",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("trainer_id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=100), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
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
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_workout_plans_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["trainer_id"],
            ["trainers.id"],
            name="fk_workout_plans_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_workout_plans_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("member_id", name="uq_workout_plans_member_id"),
    )
    op.create_index("ix_workout_plans_member_id", "workout_plans", ["member_id"])
    op.create_index("ix_workout_plans_trainer_id", "workout_plans", ["trainer_id"])
    op.create_index(
        "ix_workout_plans_owner_admin_id",
        "workout_plans",
        ["owner_admin_id"],
    )
    op.create_table(
        "workout_exercises",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("plan_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("day_label", sa.String(length=60), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("sets", sa.Integer(), nullable=False),
        sa.Column("reps", sa.String(length=30), nullable=False),
        sa.Column("rest_seconds", sa.Integer(), nullable=True),
        sa.Column("notes", sa.String(length=300), nullable=True),
        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["workout_plans.id"],
            name="fk_workout_exercises_plan_id_workout_plans",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_workout_exercises_plan_id",
        "workout_exercises",
        ["plan_id"],
    )
    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("trainer_id", sa.Uuid(), nullable=False),
        sa.Column("sender_user_id", sa.Uuid(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_chat_messages_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_chat_messages_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["trainer_id"],
            ["trainers.id"],
            name="fk_chat_messages_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["sender_user_id"],
            ["users.id"],
            name="fk_chat_messages_sender_user_id_users",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_chat_messages_member_trainer_created",
        "chat_messages",
        ["member_id", "trainer_id", "created_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_chat_messages_member_trainer_created", table_name="chat_messages")
    op.drop_table("chat_messages")
    op.drop_index("ix_workout_exercises_plan_id", table_name="workout_exercises")
    op.drop_table("workout_exercises")
    op.drop_index("ix_workout_plans_owner_admin_id", table_name="workout_plans")
    op.drop_index("ix_workout_plans_trainer_id", table_name="workout_plans")
    op.drop_index("ix_workout_plans_member_id", table_name="workout_plans")
    op.drop_table("workout_plans")
