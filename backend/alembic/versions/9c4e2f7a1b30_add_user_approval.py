"""add user approval

Revision ID: 9c4e2f7a1b30
Revises: 7a1f3c9d2e10
Create Date: 2026-12-09 16:05:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '9c4e2f7a1b30'
down_revision: Union[str, Sequence[str], None] = '7a1f3c9d2e10'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'users',
        sa.Column('is_approved', sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade() -> None:
    op.drop_column('users', 'is_approved')
