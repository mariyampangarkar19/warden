// Talks to the Warden API. If the API isn't reachable (or VITE_DEMO=1), it falls
// back to bundled synthetic data so the dashboard can be shown anywhere for free.
import type { Approval, AuditEntry, Catch, Overview, Policy, RunDetail, RunSummary, VerifyResult } from "./types";
import overviewFx from "./fixtures/overview.json";
import runsFx from "./fixtures/runs.json";
import catchesFx from "./fixtures/catches.json";
import runDetailsFx from "./fixtures/run_details.json";
import approvalsFx from "./fixtures/approvals.json";
import auditFx from "./fixtures/audit.json";
import policiesFx from "./fixtures/policies.json";

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000";
let demo = import.meta.env.VITE_DEMO === "1";
const REVIEWER_KEY: string | undefined = import.meta.env.VITE_REVIEWER_KEY;
const listeners = new Set<(demo: boolean) => void>();

export const isDemo = () => demo;
export function onDemoChange(fn: (demo: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function setDemo(v: boolean) {
  if (demo !== v) {
    demo = v;
    listeners.forEach((fn) => fn(v));
  }
}

// In demo mode, approvals are decided in memory only.
const demoApprovals: Approval[] = structuredClone(approvalsFx) as Approval[];

async function get<T>(path: string, fallback: () => T): Promise<T> {
  if (demo) return fallback();
  try {
    const res = await fetch(BASE + path);
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof TypeError) {
      // Network error: API not running. Switch to demo data.
      setDemo(true);
      return fallback();
    }
    throw err;
  }
}

export const api = {
  overview: () =>
    get<Overview>("/api/overview", () => ({
      ...(overviewFx as Overview),
      pending_approvals: demoApprovals.filter((a) => a.status === "pending").length,
    })),
  runs: () => get<RunSummary[]>("/api/runs", () => runsFx as RunSummary[]),
  catches: () => get<Catch[]>("/api/catches", () => catchesFx as Catch[]),
  run: (id: string) =>
    get<RunDetail>(`/api/runs/${id}`, () => {
      const r = (runDetailsFx as Record<string, RunDetail>)[id];
      if (!r) throw new Error(`run ${id} not found`);
      return r;
    }),
  approvals: (status: "pending" | "" = "pending") =>
    get<Approval[]>(`/api/approvals?status=${status}`, () =>
      demoApprovals.filter((a) => !status || a.status === status),
    ),
  decide: async (id: string, approve: boolean, note: string, approver = "reviewer"): Promise<Approval> => {
    if (demo) {
      const a = demoApprovals.find((x) => x.id === id)!;
      Object.assign(a, {
        status: approve ? "approved" : "rejected",
        approver,
        note,
        decided_at: new Date().toISOString(),
      });
      return a;
    }
    const res = await fetch(`${BASE}/api/approvals/${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Local use only: anything in a VITE_ variable ends up in the built files.
        ...(REVIEWER_KEY ? { "X-Warden-Key": REVIEWER_KEY } : {}),
      },
      body: JSON.stringify({ approve, note, approver }),
    });
    if (res.status === 401) throw new Error("The backend needs a reviewer key. Set VITE_REVIEWER_KEY in dashboard/.env.local.");
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  audit: () => get<AuditEntry[]>("/api/audit", () => auditFx as AuditEntry[]),
  verify: () =>
    get<VerifyResult>("/api/audit/verify", () => ({ ok: true, checked: auditFx.length, broken_at: null })),
  policies: () => get<Policy[]>("/api/policies", () => policiesFx as Policy[]),
};
