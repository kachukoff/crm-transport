"""add order requests

Revision ID: 7a1f3c9d2e10
Revises: 299f020d6cb0
Create Date: 2026-12-06
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7a1f3c9d2e10"
down_revision: Union[str, None] = "299f020d6cb0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "order_requests",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=50), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("from_address", sa.String(length=255), nullable=False),
        sa.Column("to_address", sa.String(length=255), nullable=False),
        sa.Column("cargo_name", sa.String(length=255), nullable=True),
        sa.Column("weight_kg", sa.Integer(), nullable=True),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="new", nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("processed_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_order_requests_id", "order_requests", ["id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_order_requests_id", table_name="order_requests")
    op.drop_table("order_requests")
