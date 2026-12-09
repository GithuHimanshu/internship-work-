"""add gym admin ownership to members and trainers

Revision ID: a6c8412d50be
Revises: b2d8e413a7c1
Create Date: 2026-12-08

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a6c8412d50be"
down_revision: Union[str, Sequence[str], None] = "b2d8e413a7c1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("members") as batch_op:
        batch_op.add_column(sa.Column("owner_admin_id", sa.Uuid(), nullable=True))
        batch_op.create_foreign_key(
            "fk_members_owner_admin_id_users",
            "users",
            ["owner_admin_id"],
            ["id"],
            ondelete="SET NULL",
        )
    with op.batch_alter_table("trainers") as batch_op:
        batch_op.add_column(sa.Column("owner_admin_id", sa.Uuid(), nullable=True))
        batch_op.create_foreign_key(
            "fk_trainers_owner_admin_id_users",
            "users",
            ["owner_admin_id"],
            ["id"],
            ondelete="SET NULL",
        )
    op.create_index("ix_members_owner_admin_id", "members", ["owner_admin_id"])
    op.create_index("ix_trainers_owner_admin_id", "trainers", ["owner_admin_id"])

    for table in ("members", "trainers"):
        op.execute(
            sa.text(
                f"""
                UPDATE {table}
                SET owner_admin_id = (
                    SELECT id FROM users WHERE role = 'admin' LIMIT 1
                )
                WHERE (
                    SELECT COUNT(*) FROM users WHERE role = 'admin'
                ) = 1
                """
            )
        )


def downgrade() -> None:
    op.drop_index("ix_trainers_owner_admin_id", table_name="trainers")
    op.drop_index("ix_members_owner_admin_id", table_name="members")
    with op.batch_alter_table("trainers") as batch_op:
        batch_op.drop_constraint(
            "fk_trainers_owner_admin_id_users",
            type_="foreignkey",
        )
        batch_op.drop_column("owner_admin_id")
    with op.batch_alter_table("members") as batch_op:
        batch_op.drop_constraint(
            "fk_members_owner_admin_id_users",
            type_="foreignkey",
        )
        batch_op.drop_column("owner_admin_id")
