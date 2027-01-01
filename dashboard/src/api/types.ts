// Mirrors backend/warden/schemas.py. Keep the two in step.
export type Decision = "allow" | "approve" | "block";

export interface Overview {
  runs: number;
  steps: number;
  pending_approvals: number;
  decisions: Record<Decision, number>;
  audit_entries: number;
}

export interface Run {
  id: string;
  agent: string;
  policy_version: string;
  model: string;
  status: "running" | "done" | "failed" | string;
  started_at: string;
  ended_at: string | null;
}

export interface RunStats {
  steps: number;
  blocked: number;
  held: number;
  pii: number;
}

export interface RunSummary extends Run {
  stats: RunStats;
}

export interface Catch {
  run_id: string;
  agent: string;
  step: Step;
}

export interface Step {
  id: string;
  index: number;
  kind: "model" | "tool" | "tool_result" | string;
  name: string;
  input_masked: Record<string, unknown>;
  output: Record<string, unknown> | null;
  decision: Decision;
  reason: string;
  pii_found: string[];
  injection_flags: string[];
  latency_ms: number;
  created_at: string;
}

export interface RunDetail extends Run {
  steps: Step[];
}

export interface Approval {
  id: string;
  step_id: string;
  run_id: string;
  agent: string;
  tool: string;
  args_masked: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  approver: string | null;
  note: string;
  created_at: string;
  decided_at: string | null;
}

export interface AuditEntry {
  seq: number;
  run_id: string | null;
  event: string;
  payload: Record<string, unknown>;
  ts: string;
  prev_hash: string;
  hash: string;
}

export interface VerifyResult {
  ok: boolean;
  checked: number;
  broken_at: number | null;
}

export interface Policy {
  agent: string;
  version: string;
  allow: string[];
  approve: string[];
  block: string[];
  max_steps: number;
  mask: string[];
  raw: string;
}
