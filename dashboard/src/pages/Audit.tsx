import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { Card, Loading, PageHeader, short, fmtTime } from "../components/ui";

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
        title="Audit log"
        subtitle="Append-only. Each entry stores a SHA-256 hash of itself plus the entry before, so any edit to history is detectable."
        action={
          <div className="row-gap">
            <button className="btn btn-ghost" onClick={verify.reload}>Verify chain</button>
            <button className="btn" onClick={exportJson} disabled={!log.data}>Export JSON</button>
          </div>
        }
      />
      {verify.data && (
        <div className={`notice ${verify.data.ok ? "notice-ok" : "notice-error"}`}>
          {verify.data.ok
            ? `Chain intact: ${verify.data.checked} entries checked, every hash matches.`
            : `Chain broken at entry #${verify.data.broken_at}. History was changed after it was written.`}
        </div>
      )}
      <Card>
        <Loading {...log} />
        {log.data && (
          <table className="table">
            <thead>
              <tr><th>#</th><th>Event</th><th>Run</th><th>Detail</th><th>Hash</th><th>Prev</th><th>Time</th></tr>
            </thead>
            <tbody>
              {log.data.map((e) => (
                <tr key={e.seq}>
                  <td className="mono">{e.seq}</td>
                  <td><span className="tag">{e.event}</span></td>
                  <td className="mono small">{e.run_id ?? "—"}</td>
                  <td className="small">{describe(e.payload)}</td>
                  <td className="mono small hash" title={e.hash}>{short(e.hash)}</td>
                  <td className="mono small hash muted" title={e.prev_hash}>{short(e.prev_hash)}</td>
                  <td className="muted small">{fmtTime(e.ts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}

function describe(p: Record<string, unknown>): string {
  if (p.kind) return `${p.kind} ${p.name} → ${p.decision}`;
  if (p.approval) return `${p.status} by ${p.approver}`;
  if (p.agent) return `${p.agent} started`;
  if (p.status) return `ended: ${p.status}`;
  return JSON.stringify(p);
}
