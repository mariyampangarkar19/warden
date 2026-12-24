import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { Approval } from "../api/types";
import { Card, Empty, Json, Loading, PageHeader, StatusPill, fmtTime } from "../components/ui";

export function Approvals() {
  const [tab, setTab] = useState<"pending" | "">("pending");
  const { data, error, loading, reload } = useApi(() => api.approvals(tab), [tab]);

  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle="Risky actions wait here until a person approves or rejects them."
        action={
          <div className="seg">
            <button className={tab === "pending" ? "on" : ""} onClick={() => setTab("pending")}>Pending</button>
            <button className={tab === "" ? "on" : ""} onClick={() => setTab("")}>All</button>
          </div>
        }
      />
      <Loading error={error} loading={loading} />
      {data && !data.length && <Card><Empty>Nothing waiting. Every risky action has been decided.</Empty></Card>}
      <div className="approvals">
        {data?.map((a) => <ApprovalCard key={a.id} a={a} onDone={reload} />)}
      </div>
    </>
  );
}

function ApprovalCard({ a, onDone }: { a: Approval; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const decide = async (approve: boolean) => {
    setBusy(true);
    try {
      await api.decide(a.id, approve, note);
      onDone();
    } catch (e) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={`${a.agent} wants to run ${a.tool}`}
      action={<StatusPill status={a.status} />}
    >
      <p className="muted small">
        <Link to={`/runs/${a.run_id}`} className="link mono">run {a.run_id}</Link> · {fmtTime(a.created_at)}
      </p>
      <div className="io-label">Arguments (personal data masked)</div>
      <Json value={a.args_masked} />
      {a.status === "pending" ? (
        <div className="decide">
          <input placeholder="Note for the audit log (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-reject" disabled={busy} onClick={() => decide(false)}>Reject</button>
          <button className="btn btn-approve" disabled={busy} onClick={() => decide(true)}>Approve</button>
        </div>
      ) : (
        <p className="small">
          {a.status} by <strong>{a.approver}</strong>{a.decided_at && ` · ${fmtTime(a.decided_at)}`}
          {a.note && <> · “{a.note}”</>}
        </p>
      )}
      {err && <div className="notice notice-error">{err}</div>}
    </Card>
  );
}
