"""preserve trainer workout plan revisions

Revision ID: e51d9c738a42
Revises: f1c8b93a4d62
Create Date: 2026-12-08

"""
import uuid
from datetime import datetime
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e51d9c738a42"
down_revision: Union[str, Sequence[str], None] = "f1c8b93a4d62"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "workout_plan_history",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("workout_plan_id", sa.Uuid(), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=False),
        sa.Column("trainer_id", sa.Uuid(), nullable=False),
        sa.Column("owner_admin_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=100), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("exercises", sa.JSON(), nullable=False),
        sa.Column(
            "saved_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["workout_plan_id"],
            ["workout_plans.id"],
            name="fk_workout_plan_history_workout_plan_id_workout_plans",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name="fk_workout_plan_history_member_id_members",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["trainer_id"],
            ["trainers.id"],
            name="fk_workout_plan_history_trainer_id_trainers",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["owner_admin_id"],
            ["users.id"],
            name="fk_workout_plan_history_owner_admin_id_users",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_workout_plan_history_workout_plan_id",
        "workout_plan_history",
        ["workout_plan_id"],
    )
    op.create_index(
        "ix_workout_plan_history_member_id",
        "workout_plan_history",
        ["member_id"],
    )
    op.create_index(
        "ix_workout_plan_history_trainer_id",
        "workout_plan_history",
        ["trainer_id"],
    )
    op.create_index(
        "ix_workout_plan_history_owner_admin_id",
        "workout_plan_history",
        ["owner_admin_id"],
    )
    op.create_index(
        "ix_workout_plan_history_member_saved_at",
        "workout_plan_history",
        ["member_id", "saved_at"],
    )

    connection = op.get_bind()
    history_table = sa.table(
        "workout_plan_history",
        sa.column("id", sa.Uuid()),
        sa.column("workout_plan_id", sa.Uuid()),
        sa.column("member_id", sa.Uuid()),
        sa.column("trainer_id", sa.Uuid()),
        sa.column("owner_admin_id", sa.Uuid()),
        sa.column("title", sa.String(length=100)),
        sa.column("notes", sa.Text()),
        sa.column("exercises", sa.JSON()),
        sa.column("saved_at", sa.DateTime(timezone=True)),
    )
    plans = connection.execute(
        sa.text(
            "SELECT id, member_id, trainer_id, owner_admin_id, title, notes, updated_at "
            "FROM workout_plans"
        )
    ).mappings()
    for plan in plans:
        plan_id = uuid.UUID(str(plan["id"]))
        exercises = connection.execute(
            sa.text(
                "SELECT day_label, name, sets, reps, rest_seconds, notes "
                "FROM workout_exercises WHERE plan_id = :plan_id ORDER BY position"
            ).bindparams(sa.bindparam("plan_id", type_=sa.Uuid())),
            {"plan_id": plan_id},
        ).mappings()
        saved_at = plan["updated_at"]
        if isinstance(saved_at, str):
            saved_at = datetime.fromisoformat(saved_at)
        connection.execute(
            history_table.insert().values({
                "id": uuid.uuid4(),
                "workout_plan_id": plan_id,
                "member_id": uuid.UUID(str(plan["member_id"])),
                "trainer_id": uuid.UUID(str(plan["trainer_id"])),
                "owner_admin_id": uuid.UUID(str(plan["owner_admin_id"])),
                "title": plan["title"],
                "notes": plan["notes"],
                "exercises": [
                    dict(exercise)
                    for exercise in exercises
                ],
                "saved_at": saved_at,
            })
        )


def downgrade() -> None:
    op.drop_index(
        "ix_workout_plan_history_member_saved_at",
        table_name="workout_plan_history",
    )
    op.drop_index(
        "ix_workout_plan_history_owner_admin_id",
        table_name="workout_plan_history",
    )
    op.drop_index(
        "ix_workout_plan_history_trainer_id",
        table_name="workout_plan_history",
    )
    op.drop_index(
        "ix_workout_plan_history_member_id",
        table_name="workout_plan_history",
    )
    op.drop_index(
        "ix_workout_plan_history_workout_plan_id",
        table_name="workout_plan_history",
    )
    op.drop_table("workout_plan_history")
