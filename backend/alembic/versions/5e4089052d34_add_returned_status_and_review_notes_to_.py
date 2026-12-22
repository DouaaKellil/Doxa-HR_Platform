
"""add returned status and review notes to job profiles

Revision ID: 5e4089052d34
Revises: c6b97a8b13f4
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5e4089052d34"
down_revision: Union[str, Sequence[str], None] = "c6b97a8b13f4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add the new status to the existing PostgreSQL enum.
    op.execute(
        "ALTER TYPE job_profile_status ADD VALUE IF NOT EXISTS 'returned'"
    )

    # Store HR's review comment when returning a profile.
    op.add_column(
        "job_profiles",
        sa.Column("review_notes", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    # PostgreSQL cannot directly remove an enum value.
    # Refuse downgrade if existing rows use the new status.
    connection = op.get_bind()

    returned_count = connection.execute(
        sa.text(
            "SELECT COUNT(*) FROM job_profiles "
            "WHERE status::text = 'returned'"
        )
    ).scalar_one()

    if returned_count:
        raise RuntimeError(
            "Cannot downgrade: job profiles with status 'returned' exist."
        )

    op.drop_column("job_profiles", "review_notes")

    # Recreate the enum without the 'returned' value.
    op.execute(
        "ALTER TABLE job_profiles ALTER COLUMN status DROP DEFAULT"
    )

    op.execute(
        "ALTER TYPE job_profile_status RENAME TO job_profile_status_old"
    )

    op.execute(
        "CREATE TYPE job_profile_status AS ENUM "
        "('draft', 'pending', 'approved')"
    )

    op.execute(
        "ALTER TABLE job_profiles "
        "ALTER COLUMN status TYPE job_profile_status "
        "USING status::text::job_profile_status"
    )

    op.execute(
        "ALTER TABLE job_profiles "
        "ALTER COLUMN status SET DEFAULT 'draft'"
    )

    op.execute("DROP TYPE job_profile_status_old")
