from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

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
