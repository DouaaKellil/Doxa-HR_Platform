"""Role -> permission map. The single place that answers "what may this role do?".

Permissions ending in `_own` or `_assigned` are only HALF of the check: the role
grants the capability, but the service layer must still verify the object really
belongs to / is assigned to the user (e.g. an assessor sees only assigned candidates).
"""
from typing import Iterable

from app.models.user import Role

PERMISSIONS: dict[Role, set[str]] = {
    Role.MANAGER: {
        "request:create", "request:read_own", "request:edit_own", "request:submit",
        "shortlist:opine", "rubric:manage", "decision:approve_as_manager",
    },
    Role.HR: {
        "request:read_all", "request:decide",          # approve / ask info / deny
        "profile:approve", "strategy:approve",
        "comparison:read", "decision:approve_as_hr", "decision:record",
        "history:read", "user:manage",
    },
    Role.RECRUITER: {
        "profile:write", "strategy:write",
        "application:manage", "application:shortlist_or_reject",
        "summary:compile", "settings:manage",          # R7: thresholds, mail timing
    },
    Role.INTERNAL_EVALUATOR: {
        "plan:manage", "assessor:assign", "reschedule:manage", "replies:read",
    },
    Role.ASSESSOR: {
        "interview:read_assigned", "evaluation:submit_assigned", "availability:manage",
    },
}


def permissions_for(roles: Iterable[Role]) -> set[str]:
    """A user with several roles gets the union of their permissions."""
    granted: set[str] = set()
    for role in roles:
        granted |= PERMISSIONS.get(role, set())
    return granted


def has_permission(roles: Iterable[Role], permission: str) -> bool:
    return permission in permissions_for(roles)
