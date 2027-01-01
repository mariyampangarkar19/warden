"""What the dashboard reads. Read-mostly, plus approve/reject."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from warden import service
from warden.api.deps import get_policies, get_run, require_reviewer_key
from warden.audit import chain
from warden.db import get_session
from warden.guards.policy import Policy
from warden.models import Approval, AuditEntry, Run, Step
from warden.schemas import (
    ApprovalDecisionIn,
    ApprovalOut,
    AuditEntryOut,
    CatchOut,
    RunDetail,
    RunOut,
    RunStats,
    RunSummary,
    StepOut,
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


def _stats(run: Run) -> RunStats:
    return RunStats(
        steps=len(run.steps),
        blocked=sum(s.decision == "block" for s in run.steps),
        held=sum(s.decision == "approve" for s in run.steps),
        pii=sum(len(s.pii_found) for s in run.steps),
    )


@router.get("/runs", response_model=list[RunSummary])
def list_runs(limit: int = Query(50, ge=1, le=500), session: Session = Depends(get_session)):
    runs = session.scalars(select(Run).order_by(Run.started_at.desc()).limit(limit)).all()
    return [RunSummary(**RunOut.model_validate(r).model_dump(), stats=_stats(r)) for r in runs]


@router.get("/catches", response_model=list[CatchOut])
def catches(limit: int = Query(20, ge=1, le=200), session: Session = Depends(get_session)):
    """Recent steps where Warden stepped in: blocked, held for approval, or masked personal data."""
    steps = session.scalars(select(Step).order_by(Step.created_at.desc()).limit(500)).all()
    out = []
    for s in steps:
        if s.decision != "allow" or s.pii_found:
            out.append(CatchOut(run_id=s.run_id, agent=s.run.agent, step=StepOut.model_validate(s)))
        if len(out) >= limit:
            break
    return out


@router.get("/runs/{run_id}", response_model=RunDetail)
def run_detail(run: Run = Depends(get_run)):
    return run


@router.get("/approvals", response_model=list[ApprovalOut])
def list_approvals(status: str | None = "pending", session: Session = Depends(get_session)):
    stmt = select(Approval).order_by(Approval.created_at.desc())
    if status:
        stmt = stmt.where(Approval.status == status)
    return session.scalars(stmt).all()


@router.post("/approvals/{approval_id}", response_model=ApprovalOut, dependencies=[Depends(require_reviewer_key)])
def decide(approval_id: str, body: ApprovalDecisionIn, session: Session = Depends(get_session)):
    a = session.get(Approval, approval_id)
    if a is None:
        raise HTTPException(404, "approval not found")
    if a.status != "pending":
        raise HTTPException(409, f"already {a.status}")
    return service.decide_approval(session, a, body.approve, body.approver, body.note)


@router.get("/audit", response_model=list[AuditEntryOut])
def audit(limit: int = Query(200, ge=1, le=2000), session: Session = Depends(get_session)):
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
