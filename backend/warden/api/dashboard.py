"""What the dashboard reads. Read-mostly, plus approve/reject."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from warden import service
from warden.api.deps import get_policies, get_run
from warden.audit import chain
from warden.db import get_session
from warden.guards.policy import Policy
from warden.models import Approval, AuditEntry, Run, Step
from warden.schemas import (
    ApprovalDecisionIn,
    ApprovalOut,
    AuditEntryOut,
    RunDetail,
    RunOut,
    VerifyOut,
)

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/overview")
def overview(session: Session = Depends(get_session)):
    def count(stmt):
        return int(session.scalar(stmt) or 0)

    by_decision = dict(session.execute(select(Step.decision, func.count()).group_by(Step.decision)).all())
    return {
        "runs": count(select(func.count()).select_from(Run)),
        "steps": count(select(func.count()).select_from(Step)),
        "pending_approvals": count(select(func.count()).select_from(Approval).where(Approval.status == "pending")),
        "decisions": {k: by_decision.get(k, 0) for k in ("allow", "approve", "block")},
        "audit_entries": count(select(func.count()).select_from(AuditEntry)),
    }


@router.get("/runs", response_model=list[RunOut])
def list_runs(limit: int = 50, session: Session = Depends(get_session)):
    return session.scalars(select(Run).order_by(Run.started_at.desc()).limit(limit)).all()


@router.get("/runs/{run_id}", response_model=RunDetail)
def run_detail(run: Run = Depends(get_run)):
    return run


@router.get("/approvals", response_model=list[ApprovalOut])
def list_approvals(status: str | None = "pending", session: Session = Depends(get_session)):
    stmt = select(Approval).order_by(Approval.created_at.desc())
    if status:
        stmt = stmt.where(Approval.status == status)
    return session.scalars(stmt).all()


@router.post("/approvals/{approval_id}", response_model=ApprovalOut)
def decide(approval_id: str, body: ApprovalDecisionIn, session: Session = Depends(get_session)):
    a = session.get(Approval, approval_id)
    if a is None:
        raise HTTPException(404, "approval not found")
    if a.status != "pending":
        raise HTTPException(409, f"already {a.status}")
    return service.decide_approval(session, a, body.approve, body.approver, body.note)


@router.get("/audit", response_model=list[AuditEntryOut])
def audit(limit: int = 200, session: Session = Depends(get_session)):
    return session.scalars(select(AuditEntry).order_by(AuditEntry.seq.desc()).limit(limit)).all()


@router.get("/audit/verify", response_model=VerifyOut)
def audit_verify(session: Session = Depends(get_session)):
    ok, n, broken = chain.verify(session)
    return VerifyOut(ok=ok, checked=n, broken_at=broken)


@router.get("/policies")
def policies(p: dict[str, Policy] = Depends(get_policies)):
    return [
        {"agent": x.agent, "version": x.version, "allow": x.allow, "approve": x.approve,
         "block": x.block, "max_steps": x.max_steps, "mask": x.mask, "raw": x.raw}
        for x in p.values()
    ]
