"""add soft-delete timestamps to member and trainer profiles

Revision ID: c51f3b12a9e4
Revises: d306926ed5e2
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c51f3b12a9e4"
down_revision: Union[str, Sequence[str], None] = "d306926ed5e2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "members",
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "trainers",
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("trainers", "deleted_at")
    op.drop_column("members", "deleted_at")
