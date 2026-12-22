"""audit_logs_append_only

Makes the audit trail tamper-resistant at the DATABASE level: any UPDATE or DELETE on
audit_logs raises an error, whatever the application code does. TRUNCATE is not blocked
(tests use it). Consequence: users with audit rows can't be hard-deleted (the FK would
try to UPDATE actor_id to NULL). Deactivate users instead.

Revision ID: c7d2e91a4b38
Revises: f54612cae318
Create Date: 2026-12-21 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = 'c7d2e91a4b38'
down_revision: Union[str, Sequence[str], None] = 'f54612cae318'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE FUNCTION audit_logs_block_modification() RETURNS trigger AS $$
        BEGIN
            RAISE EXCEPTION 'audit_logs is append-only: % is not allowed', TG_OP
                USING ERRCODE = 'integrity_constraint_violation';
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER audit_logs_append_only
        BEFORE UPDATE OR DELETE ON audit_logs
        FOR EACH ROW EXECUTE FUNCTION audit_logs_block_modification();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS audit_logs_append_only ON audit_logs")
    op.execute("DROP FUNCTION IF EXISTS audit_logs_block_modification()")
