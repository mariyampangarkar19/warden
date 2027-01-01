import hmac

from fastapi import Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from warden.config import get_settings
from warden.db import get_session
from warden.guards.policy import Policy
from warden.models import Run


def get_policies(request: Request) -> dict[str, Policy]:
    return request.app.state.policies


def get_run(run_id: str, session: Session = Depends(get_session)) -> Run:
    run = session.get(Run, run_id)
    if run is None:
        raise HTTPException(404, f"run {run_id} not found")
    return run


def policy_for(run: Run, policies: dict[str, Policy]) -> Policy:
    if run.agent not in policies:
        raise HTTPException(409, f"no policy loaded for agent {run.agent}")
    return policies[run.agent]


def _check(expected: str, given: str | None) -> None:
    if expected and not hmac.compare_digest(expected, given or ""):
        raise HTTPException(401, "missing or wrong X-Warden-Key")


def require_agent_key(x_warden_key: str | None = Header(default=None)) -> None:
    _check(get_settings().agent_key, x_warden_key)


def require_reviewer_key(x_warden_key: str | None = Header(default=None)) -> None:
    _check(get_settings().reviewer_key, x_warden_key)


def get_open_run(run: Run = Depends(get_run)) -> Run:
    """A run that has ended takes no more steps; an agent can't add to a closed record."""
    if run.status != "running":
        raise HTTPException(409, f"run {run.id} has already ended ({run.status})")
    return run
