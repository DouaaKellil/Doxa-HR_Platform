"""foundation_improvements

Revision ID: f54612cae318
Revises: 19722e950a20
Create Date: 2026-12-21 01:23:25.828640

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'f54612cae318'
down_revision: Union[str, Sequence[str], None] = '19722e950a20'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

STAFF_ROLE_VALUES = ('manager', 'hr', 'recruiter', 'internal_evaluator', 'assessor')
ACTOR_TYPE_VALUES = ('staff', 'candidate', 'agent', 'system')


def upgrade() -> None:
    """Upgrade schema."""
    bind = op.get_bind()

    # Reuse existing staff_role enum created by the initial migration.
    staff_role_enum = postgresql.ENUM(
        *STAFF_ROLE_VALUES,
        name='staff_role',
        create_type=False,
    )

    # Create new actor_type enum explicitly for add_column compatibility.
    actor_type_enum = postgresql.ENUM(
        *ACTOR_TYPE_VALUES,
        name='actor_type',
        create_type=False,
    )
    actor_type_enum.create(bind, checkfirst=True)

    # 1. Create user_roles association table and migrate existing roles.
    op.create_table(
        'user_roles',
        sa.Column('user_id', sa.BigInteger(), nullable=False),
        sa.Column('role', staff_role_enum, nullable=False),
        sa.Column(
            'assigned_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'role'),
    )
    op.create_index(op.f('ix_user_roles_role'), 'user_roles', ['role'], unique=False)

    op.execute(
        """
        INSERT INTO user_roles (user_id, role)
        SELECT id, role FROM users
        ON CONFLICT (user_id, role) DO NOTHING
        """
    )

    # 2. Enhance audit_logs with actor attribution and root request tracking.
    op.add_column(
        'audit_logs',
        sa.Column(
            'actor_type',
            actor_type_enum,
            server_default=sa.text("'system'"),
            nullable=False,
        ),
    )
    op.add_column('audit_logs', sa.Column('actor_identifier', sa.String(length=255), nullable=True))
    op.add_column('audit_logs', sa.Column('root_entity_type', sa.String(length=100), nullable=True))
    op.add_column('audit_logs', sa.Column('root_entity_id', sa.BigInteger(), nullable=True))

    op.execute(
        """
        UPDATE audit_logs
        SET actor_type = 'staff'
        WHERE actor_id IS NOT NULL
        """
    )

    op.create_index(op.f('ix_audit_logs_actor_type'), 'audit_logs', ['actor_type'], unique=False)
    op.create_index('ix_audit_logs_actor_type_id', 'audit_logs', ['actor_type', 'actor_id'], unique=False)
    op.create_index('ix_audit_logs_root_entity', 'audit_logs', ['root_entity_type', 'root_entity_id'], unique=False)

    # 3. Enhance outbox_events for crash recovery and idempotency.
    op.add_column('outbox_events', sa.Column('idempotency_key', sa.String(length=255), nullable=True))
    op.add_column('outbox_events', sa.Column('locked_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f('ix_outbox_events_idempotency_key'), 'outbox_events', ['idempotency_key'], unique=True)

    # 4. Add token_version and replace case-sensitive email index with lower(email).
    op.add_column(
        'users',
        sa.Column('token_version', sa.Integer(), server_default=sa.text('1'), nullable=False),
    )
    op.drop_index(op.f('ix_users_email'), table_name='users')
    op.drop_index(op.f('ix_users_role'), table_name='users')
    op.create_index('ix_users_email_lower', 'users', [sa.literal_column('lower(email)')], unique=True)
    op.drop_column('users', 'role')


def downgrade() -> None:
    """Downgrade schema.

    Note: If a user has multiple roles in user_roles, downgrading keeps their
    earliest assigned role (breaking ties alphabetically by role).
    """
    bind = op.get_bind()

    staff_role_enum = postgresql.ENUM(
        *STAFF_ROLE_VALUES,
        name='staff_role',
        create_type=False,
    )
    actor_type_enum = postgresql.ENUM(
        *ACTOR_TYPE_VALUES,
        name='actor_type',
        create_type=False,
    )

    op.add_column(
        'users',
        sa.Column('role', staff_role_enum, autoincrement=False, nullable=True),
    )
    op.execute(
        """
        UPDATE users u
        SET role = ur.role
        FROM (
            SELECT DISTINCT ON (user_id) user_id, role
            FROM user_roles
            ORDER BY user_id, assigned_at ASC, role::text ASC
        ) ur
        WHERE u.id = ur.user_id
        """
    )

    # Restore NOT NULL only when every user row has a role backfilled.
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM users WHERE role IS NULL) THEN
                ALTER TABLE users ALTER COLUMN role SET NOT NULL;
            END IF;
        END $$;
        """
    )

    op.drop_index('ix_users_email_lower', table_name='users')
    op.create_index(op.f('ix_users_role'), 'users', ['role'], unique=False)
    op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
    op.drop_column('users', 'token_version')

    op.drop_index(op.f('ix_outbox_events_idempotency_key'), table_name='outbox_events')
    op.drop_column('outbox_events', 'locked_at')
    op.drop_column('outbox_events', 'idempotency_key')

    op.drop_index('ix_audit_logs_root_entity', table_name='audit_logs')
    op.drop_index('ix_audit_logs_actor_type_id', table_name='audit_logs')
    op.drop_index(op.f('ix_audit_logs_actor_type'), table_name='audit_logs')
    op.drop_column('audit_logs', 'root_entity_id')
    op.drop_column('audit_logs', 'root_entity_type')
    op.drop_column('audit_logs', 'actor_identifier')
    op.drop_column('audit_logs', 'actor_type')

    op.drop_index(op.f('ix_user_roles_role'), table_name='user_roles')
    op.drop_table('user_roles')

    actor_type_enum.drop(bind, checkfirst=True)
