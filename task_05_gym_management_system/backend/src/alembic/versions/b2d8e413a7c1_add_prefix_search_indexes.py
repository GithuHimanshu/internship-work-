"""add indexes for prefix-based member and trainer search

Revision ID: b2d8e413a7c1
Revises: f741c1b6d922
Create Date: 2026-12-05

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b2d8e413a7c1"
down_revision: Union[str, Sequence[str], None] = "f741c1b6d922"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


SEARCH_COLUMNS = ("full_name", "email", "phone")
SEARCH_TABLES = ("members", "trainers")


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for table in SEARCH_TABLES:
                for column in SEARCH_COLUMNS:
                    op.execute(
                        f"CREATE INDEX CONCURRENTLY IF NOT EXISTS "
                        f"ix_{table}_lower_{column} ON {table} "
                        f"(lower({column}) text_pattern_ops)"
                    )
        return

    for table in SEARCH_TABLES:
        for column in SEARCH_COLUMNS:
            op.create_index(
                f"ix_{table}_lower_{column}",
                table,
                [sa.text(f"lower({column})")],
            )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for table in reversed(SEARCH_TABLES):
                for column in reversed(SEARCH_COLUMNS):
                    op.execute(
                        f"DROP INDEX CONCURRENTLY IF EXISTS "
                        f"ix_{table}_lower_{column}"
                    )
        return

    for table in reversed(SEARCH_TABLES):
        for column in reversed(SEARCH_COLUMNS):
            op.drop_index(f"ix_{table}_lower_{column}", table_name=table)
