"""What agents call. Everything an agent does goes through these four endpoints."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from warden import service
from warden.api.deps import get_open_run, get_policies, policy_for, require_agent_key
from warden.db import get_session
from warden.guards.policy import Policy
from warden.llm.client import get_client
from warden.models import Approval, Run
from warden.schemas import ApprovalOut, GuardResult, ModelCallIn, RunCreate, RunOut, ToolCallIn, ToolResultIn

router = APIRouter(prefix="/v1", tags=["gateway"], dependencies=[Depends(require_agent_key)])


@router.post("/runs", response_model=RunOut, status_code=201)
def start_run(body: RunCreate, session: Session = Depends(get_session),
              policies: dict[str, Policy] = Depends(get_policies)):
    if body.agent not in policies:
        raise HTTPException(404, f"no policy for agent '{body.agent}'. Add policies/{body.agent}.yaml")
    return service.start_run(session, policies[body.agent], get_client().model)


@router.post("/runs/{run_id}/model", response_model=GuardResult)
def model_call(body: ModelCallIn, run: Run = Depends(get_open_run), session: Session = Depends(get_session),
               policies: dict[str, Policy] = Depends(get_policies)):
    r = service.model_call(session, run, policy_for(run, policies), get_client(),
                           body.messages, body.system, body.max_tokens)
    s = r["step"]
    return GuardResult(step_id=s.id, decision=s.decision, reason=s.reason, masked=r["masked"],
                       pii_found=s.pii_found, output=s.output)


@router.post("/runs/{run_id}/tool", response_model=GuardResult)
def tool_call(body: ToolCallIn, run: Run = Depends(get_open_run), session: Session = Depends(get_session),
              policies: dict[str, Policy] = Depends(get_policies)):
    r = service.tool_call(session, run, policy_for(run, policies), body.tool, body.args)
    s, a = r["step"], r["approval"]
    return GuardResult(step_id=s.id, decision=s.decision, reason=s.reason, masked=r["masked"],
                       pii_found=s.pii_found, approval_id=a.id if a else None)


@router.post("/runs/{run_id}/tool-result", response_model=GuardResult)
def tool_result(body: ToolResultIn, run: Run = Depends(get_open_run), session: Session = Depends(get_session),
                policies: dict[str, Policy] = Depends(get_policies)):
    r = service.tool_result(session, run, policy_for(run, policies), body.tool, body.content)
    s = r["step"]
    # Blocked content is withheld: the agent should never read text flagged as an injection
    masked = "" if s.decision == "block" else r["masked"]
    return GuardResult(step_id=s.id, decision=s.decision, reason=s.reason, masked=masked,
                       pii_found=s.pii_found, injection_flags=s.injection_flags)


@router.post("/runs/{run_id}/end", response_model=RunOut)
def end_run(status: Literal["done", "failed"] = "done", run: Run = Depends(get_open_run),
            session: Session = Depends(get_session)):
    return service.end_run(session, run, status)


@router.get("/approvals/{approval_id}", response_model=ApprovalOut)
def approval_status(approval_id: str, session: Session = Depends(get_session)):
    """Lets an agent check whether a held action was approved, so it can go ahead or give up."""
    a = session.get(Approval, approval_id)
    if a is None:
        raise HTTPException(404, "approval not found")
    return a
