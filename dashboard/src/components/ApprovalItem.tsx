import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { api } from "../api/client";
import type { Approval } from "../api/types";
import { agentName, humanize, timeAgo, toolLabel } from "../lib/describe";
import { Icon } from "./Icon";
import { MaskedText } from "./MaskedText";
import { StatusPill, fmtTime } from "./ui";

/** One action waiting for a person. Used on Home (compact) and Approvals. */
export function ApprovalItem({ a, onDone, compact = false }: { a: Approval; onDone: () => void; compact?: boolean }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ctx = useOutletContext<{ refreshPending?: () => void } | undefined>();

  const decide = async (approve: boolean) => {
    setBusy(true);
    try {
      await api.decide(a.id, approve, note);
      ctx?.refreshPending?.();
      onDone();
    } catch (e) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  };

  const pending = a.status === "pending";
  return (
    <article className={`approval ${compact ? "approval-compact" : ""}`}>
      <header className="approval-head">
        <div>
          <h3>{agentName(a.agent)} wants to {toolLabel(a.tool)}</h3>
          <p className="meta">
            {timeAgo(a.created_at)} · <Link to={`/activity/${a.run_id}`} className="link">see the whole run</Link>
          </p>
        </div>
        {!pending && <StatusPill status={a.status} />}
      </header>

      <dl className="fields">
        {Object.entries(a.args_masked).map(([k, v]) => (
          <div key={k}>
            <dt>{humanize(k)}</dt>
            <dd><MaskedText text={typeof v === "string" ? v : JSON.stringify(v)} /></dd>
          </div>
        ))}
      </dl>

      {pending ? (
        <div className="decide">
          {!compact && (
            <input placeholder="Add a note for the ledger (optional)" value={note}
                   onChange={(e) => setNote(e.target.value)} />
          )}
          <button className="btn btn-quiet" disabled={busy} onClick={() => decide(false)}>
            <Icon name="x" size={15} /> Reject
          </button>
          <button className="btn btn-approve" disabled={busy} onClick={() => decide(true)}>
            <Icon name="check" size={15} /> Approve and release
          </button>
        </div>
      ) : (
        <p className="meta">
          {a.status === "approved" ? "Approved" : "Rejected"} by {a.approver}
          {a.decided_at && `, ${fmtTime(a.decided_at)}`}
          {a.note && <> · “{a.note}”</>}
        </p>
      )}
      {err && <div className="notice notice-error">{err}</div>}
    </article>
  );
}
