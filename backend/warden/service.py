"""The guard pipeline: mask -> decide -> (call | queue | block) -> record -> audit."""

import time
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from warden.audit import chain
from warden.guards import injection, pii
from warden.guards.policy import Policy
from warden.llm.client import ModelClient
from warden.models import Approval, PiiVault, Run, Step


class UnknownAgent(Exception):
    pass


def _next_index(session: Session, run_id: str) -> int:
    n = session.scalar(select(func.count()).select_from(Step).where(Step.run_id == run_id))
    return int(n or 0)


def _store_vault(session: Session, run_id: str, vault: dict[str, tuple[str, str]]) -> None:
    for token, (entity, original) in vault.items():
        if session.get(PiiVault, token) is None:
            session.add(PiiVault(token=token, entity=entity, original=original, run_id=run_id))


def start_run(session: Session, policy: Policy, model: str) -> Run:
    run = Run(agent=policy.agent, policy_version=policy.version, model=model)
    session.add(run)
    session.flush()
    chain.append(session, "run_start", {"agent": run.agent, "policy": run.policy_version}, run.id)
    session.commit()
    return run


def end_run(session: Session, run: Run, status: str = "done") -> Run:
    run.status = status
    run.ended_at = datetime.now(UTC)
    chain.append(session, "run_end", {"status": status}, run.id)
    session.commit()
    return run


def model_call(
    session: Session, run: Run, policy: Policy, client: ModelClient,
    messages: list[dict[str, Any]], system: str | None, max_tokens: int,
) -> dict[str, Any]:
    masked_msgs, m = pii.mask_obj(messages, policy.mask)
    masked_system, ms = pii.mask_obj(system, policy.mask) if system else (None, pii.MaskResult(""))
    found = m.found + ms.found
    _store_vault(session, run.id, {**m.vault, **ms.vault})

    idx = _next_index(session, run.id)
    decision, reason = ("allow", "model call") if idx < policy.max_steps else ("block", "step limit reached")
    output = None
    t0 = time.perf_counter()
    if decision == "allow":
        output = client.complete(masked_msgs, masked_system, max_tokens)
    latency = int((time.perf_counter() - t0) * 1000)

    step = Step(
        run_id=run.id, index=idx, kind="model", name=client.model,
        input_masked={"messages": masked_msgs, "system": masked_system},
        output=output, decision=decision, reason=reason, pii_found=found, latency_ms=latency,
    )
    session.add(step)
    session.flush()
    chain.append(session, "step", _audit_payload(step), run.id)
    session.commit()
    return {"step": step, "masked": {"messages": masked_msgs}}


def tool_call(session: Session, run: Run, policy: Policy, tool: str, args: dict[str, Any]) -> dict[str, Any]:
    masked_args, m = pii.mask_obj(args, policy.mask)
    _store_vault(session, run.id, m.vault)
    idx = _next_index(session, run.id)
    decision, reason = policy.decide(tool, idx)

    step = Step(
        run_id=run.id, index=idx, kind="tool", name=tool, input_masked=masked_args,
        output=None, decision=decision, reason=reason, pii_found=m.found,
    )
    session.add(step)
    session.flush()

    approval = None
    if decision == "approve":
        approval = Approval(step_id=step.id, run_id=run.id, agent=run.agent, tool=tool, args_masked=masked_args)
        session.add(approval)
        session.flush()
    chain.append(session, "step", _audit_payload(step), run.id)
    session.commit()
    # NOTE: Warden decides; the agent executes allowed tools itself in stage 1.
    # TODO(stage 2): optional tool registry so Warden executes approved tools too.
    return {"step": step, "masked": masked_args, "approval": approval}


def tool_result(session: Session, run: Run, policy: Policy, tool: str, content: str) -> dict[str, Any]:
    flags = injection.screen(content)
    masked = pii.mask_text(content, policy.mask)
    _store_vault(session, run.id, masked.vault)
    decision, reason = ("block", f"possible injection: {', '.join(flags)}") if flags else ("allow", "clean")
    step = Step(
        run_id=run.id, index=_next_index(session, run.id), kind="tool_result", name=tool,
        input_masked={"content": masked.text}, output=None, decision=decision, reason=reason,
        pii_found=masked.found, injection_flags=flags,
    )
    session.add(step)
    session.flush()
    chain.append(session, "step", _audit_payload(step), run.id)
    session.commit()
    return {"step": step, "masked": masked.text}


def decide_approval(session: Session, approval: Approval, approve: bool, approver: str, note: str) -> Approval:
    approval.status = "approved" if approve else "rejected"
    approval.approver = approver
    approval.note = note
    approval.decided_at = datetime.now(UTC)
    chain.append(
        session, "approval",
        {"approval": approval.id, "step": approval.step_id, "status": approval.status, "approver": approver},
        approval.run_id,
    )
    session.commit()
    return approval


def _audit_payload(step: Step) -> dict[str, Any]:
    # Masked data only: the audit log never holds personal data in clear text.
    return {
        "step": step.id, "index": step.index, "kind": step.kind, "name": step.name,
        "decision": step.decision, "reason": step.reason, "pii": step.pii_found,
        "injection": step.injection_flags,
    }
