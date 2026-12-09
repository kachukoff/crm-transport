"""add order request order id

Revision ID: b1d2c3e4f5a6
Revises: 9c4e2f7a1b30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = 'b1d2c3e4f5a6'
down_revision: Union[str, Sequence[str], None] = '9c4e2f7a1b30'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'order_requests',
        sa.Column('order_id', sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        'fk_order_requests_order_id',
        'order_requests',
        'orders',
        ['order_id'],
        ['id'],
    )


def downgrade() -> None:
    op.drop_constraint('fk_order_requests_order_id', 'order_requests', type_='foreignkey')
    op.drop_column('order_requests', 'order_id')