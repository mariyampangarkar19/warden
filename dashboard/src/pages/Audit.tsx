import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { AuditEntry } from "../api/types";
import { Icon } from "../components/Icon";
import { Card, Empty, Loading, PageHeader, fmtTime, short } from "../components/ui";
import { DECISION_TEXT, agentName, resultLabel, toolLabel } from "../lib/describe";
import type { Decision } from "../api/types";

export function Audit() {
  const log = useApi(api.audit);
  const verify = useApi(api.verify);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(log.data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `warden-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  return (
    <>
      <PageHeader
        kicker="Gate D · Sealed ledger"
        title="Audit trail"
        subtitle="A permanent record of every step. Each entry is sealed with a fingerprint of the one before it, so an edit anywhere breaks the seal."
        action={
          <button className="btn btn-ghost" onClick={exportJson} disabled={!log.data}>
            <Icon name="download" size={15} /> Export
          </button>
        }
      />

      {verify.data && (
        <div className={`verify ${verify.data.ok ? "verify-ok" : "verify-bad"}`}>
          <Icon name={verify.data.ok ? "seal" : "stop"} size={26} />
          <div>
            <strong>{verify.data.ok ? "Seal intact. Nothing has been changed." : `Seal broken at entry #${verify.data.broken_at}. It was changed after it was written.`}</strong>
            <span>
              {verify.data.ok
                ? verify.data.checked === 0
                  ? "The ledger is empty. Entries appear here as soon as an agent runs."
                  : `All ${verify.data.checked} entries checked just now. Every fingerprint matches.`
                : "Everything from that entry on can't be trusted."}
            </span>
          </div>
          <button className="btn btn-ghost" onClick={verify.reload}><Icon name="scan" size={15} /> Re-inspect</button>
        </div>
      )}

      <Card>
        <Loading {...log} />
        {log.data?.length === 0 && <Empty icon="audit">No entries yet.</Empty>}
        <ol className="ledger">
          {log.data?.map((e) => (
            <li key={e.seq}>
              <span className="ledger-seq">#{e.seq}</span>
              <span className="ledger-what">{describe(e)}</span>
              {e.run_id ? <Link to={`/activity/${e.run_id}`} className="link meta">view run</Link> : <span />}
              <span className="meta">{fmtTime(e.ts)}</span>
              <span className="ledger-hash" title={`Fingerprint ${e.hash}\nPrevious ${e.prev_hash}`}>
                <Icon name="audit" size={12} /> {short(e.hash)}
              </span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

function describe(e: AuditEntry): string {
  const p = e.payload as Record<string, string>;
  if (e.event === "run_start") return `${agentName(p.agent)} started a run`;
  if (e.event === "run_end") return p.status === "done" ? "Run finished" : "Run stopped early";
  if (e.event === "approval") return `${p.approver} ${p.status} an action`;
  if (e.event === "step") {
    const what = p.kind === "model" ? "Asked the AI model" : p.kind === "tool_result" ? `Checked ${resultLabel(p.name)}` : `Wanted to ${toolLabel(p.name)}`;
    return `${what} → ${DECISION_TEXT[p.decision as Decision] ?? p.decision}`;
  }
  return e.event;
}
