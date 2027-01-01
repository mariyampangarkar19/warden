"""Request and response shapes for the API."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

Decision = Literal["allow", "approve", "block"]


class RunCreate(BaseModel):
    agent: str = Field(examples=["inbox-triage"])


class ModelCallIn(BaseModel):
    messages: list[dict[str, Any]]
    system: str | None = None
    max_tokens: int = 512


class ToolCallIn(BaseModel):
    tool: str = Field(examples=["send_email"])
    args: dict[str, Any] = {}


class ToolResultIn(BaseModel):
    """Text a tool returned, screened for injection before the agent sees it."""

    tool: str
    content: str


class GuardResult(BaseModel):
    step_id: str
    decision: Decision
    reason: str
    masked: dict[str, Any] | str
    pii_found: list[str] = []
    injection_flags: list[str] = []
    approval_id: str | None = None
    output: dict[str, Any] | None = None


class StepOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    index: int
    kind: str
    name: str
    input_masked: dict[str, Any]
    output: dict[str, Any] | None
    decision: Decision
    reason: str
    pii_found: list[str]
    injection_flags: list[str]
    latency_ms: int
    created_at: datetime


class RunOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agent: str
    policy_version: str
    model: str
    status: str
    started_at: datetime
    ended_at: datetime | None


class RunStats(BaseModel):
    steps: int = 0
    blocked: int = 0
    held: int = 0
    pii: int = 0


class RunSummary(RunOut):
    stats: RunStats


class CatchOut(BaseModel):
    """A step worth a person's attention: blocked, held, or one where personal data was masked."""

    run_id: str
    agent: str
    step: StepOut


class RunDetail(RunOut):
    steps: list[StepOut]


class ApprovalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    step_id: str
    run_id: str
    agent: str
    tool: str
    args_masked: dict[str, Any]
    status: str
    approver: str | None
    note: str
    created_at: datetime
    decided_at: datetime | None


class ApprovalDecisionIn(BaseModel):
    approve: bool
    approver: str = "reviewer"
    note: str = ""


class AuditEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    seq: int
    run_id: str | None
    event: str
    payload: dict[str, Any]
    ts: str
    prev_hash: str
    hash: str


class VerifyOut(BaseModel):
    ok: bool
    checked: int
    broken_at: int | None = None
