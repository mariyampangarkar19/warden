import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { Decision } from "../api/types";
import { Card, Loading, PageHeader, StatusPill, fmtTime } from "../components/ui";

const ORDER: Decision[] = ["allow", "approve", "block"];
const LABEL: Record<Decision, string> = { allow: "Allowed", approve: "Held for approval", block: "Blocked" };

export function Overview() {
  const ov = useApi(api.overview);
  const runs = useApi(api.runs);
  const verify = useApi(api.verify);

  const total = ov.data ? ORDER.reduce((s, d) => s + ov.data!.decisions[d], 0) : 0;

  return (
    <>
      <PageHeader title="Overview" subtitle="Every model call and tool call your agents made, and what Warden decided." />
      <Loading {...ov} />
      {ov.data && (
        <div className="stats">
          <Stat label="Agent runs" value={ov.data.runs} />
          <Stat label="Steps checked" value={ov.data.steps} />
          <Stat label="Waiting for you" value={ov.data.pending_approvals} tone={ov.data.pending_approvals ? "approve" : undefined}
                link={ov.data.pending_approvals ? "/approvals" : undefined} />
          <Stat label="Audit chain" value={verify.data ? (verify.data.ok ? "Intact" : "Broken") : "…"}
                tone={verify.data ? (verify.data.ok ? "allow" : "block") : undefined} link="/audit" />
        </div>
      )}

      <div className="grid-2">
        <Card title="Decisions">
          {ov.data && total > 0 ? (
            <>
              <div className="bar" role="img" aria-label="Share of decisions">
                {ORDER.map((d) => (
                  <div key={d} className={`bar-seg seg-${d}`} style={{ flexGrow: ov.data!.decisions[d] }} />
                ))}
              </div>
              <ul className="legend">
                {ORDER.map((d) => (
                  <li key={d}>
                    <span className={`swatch seg-${d}`} />
                    {LABEL[d]}
                    <strong>{ov.data!.decisions[d]}</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">No steps yet. Run <code>scripts/seed.py</code> for demo data.</p>
          )}
        </Card>

        <Card title="Recent runs" action={<Link to="/runs" className="link">All runs →</Link>}>
          <Loading {...runs} />
          <ul className="list">
            {runs.data?.slice(0, 5).map((r) => (
              <li key={r.id}>
                <Link to={`/runs/${r.id}`} className="row-link">
                  <span className="mono">{r.id}</span>
                  <span>{r.agent}</span>
                  <StatusPill status={r.status} />
                  <span className="muted small">{fmtTime(r.started_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, tone, link }: { label: string; value: number | string; tone?: Decision; link?: string }) {
  const body = (
    <>
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${tone ? `tone-${tone}` : ""}`}>{value}</div>
    </>
  );
  return link ? <Link to={link} className="stat stat-link">{body}</Link> : <div className="stat">{body}</div>;
}
