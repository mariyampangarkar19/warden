import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { Icon } from "../components/Icon";
import { Card, Empty, Loading, PageHeader, StatusPill, fmtTime } from "../components/ui";
import { agentName } from "../lib/describe";

export function Activity() {
  const { data, error, loading } = useApi(api.runs);
  return (
    <>
      <PageHeader kicker="Gate B · Inspection logs" title="Activity" subtitle="Every time an agent ran. Open one to see each step and the decision on it." />
      <Card>
        <Loading error={error} loading={loading} />
        {data && !data.length && <Empty icon="activity">No agent has run yet.</Empty>}
        <ul className="runs">
          {data?.map((r) => (
            <li key={r.id}>
              <Link to={`/activity/${r.id}`} className="run-row">
                <span className="run-icon"><Icon name="inbox" /></span>
                <span className="run-main">
                  <strong>{agentName(r.agent)}</strong>
                  <span className="meta"><span className="case-no">#{r.id.slice(0, 6).toUpperCase()}</span> · {fmtTime(r.started_at)}</span>
                </span>
                <span className="run-facts">
                  <span>{r.stats.steps} steps</span>
                  {r.stats.pii > 0 && <span className="fact fact-mask"><Icon name="lock" size={13} />{r.stats.pii} redacted</span>}
                  {r.stats.held > 0 && <span className="fact fact-approve"><Icon name="clock" size={13} />{r.stats.held} held</span>}
                  {r.stats.blocked > 0 && <span className="fact fact-block"><Icon name="stop" size={13} />{r.stats.blocked} denied</span>}
                </span>
                <StatusPill status={r.status} />
                <Icon name="chevron" className="muted" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
