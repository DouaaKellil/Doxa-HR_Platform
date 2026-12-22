"""rename changes requested to needs info

Revision ID: 0ee01acec89c
Revises: a9632797c3cf
"""

from typing import Sequence, Union

from alembic import op


revision: str = "0ee01acec89c"
down_revision: Union[str, Sequence[str], None] = "a9632797c3cf"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TYPE recruitment_request_status "
        "RENAME VALUE 'changes_requested' TO 'needs_info'"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TYPE recruitment_request_status "
        "RENAME VALUE 'needs_info' TO 'changes_requested'"
    )
