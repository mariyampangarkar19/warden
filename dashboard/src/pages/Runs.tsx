import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { Card, Empty, Loading, PageHeader, StatusPill, fmtTime } from "../components/ui";

export function Runs() {
  const { data, error, loading } = useApi(api.runs);
  return (
    <>
      <PageHeader title="Runs" subtitle="One row per agent run. Open a run to see each step and Warden's decision." />
      <Card>
        <Loading error={error} loading={loading} />
        {data && !data.length && <Empty>No runs yet.</Empty>}
        {data && data.length > 0 && (
          <table className="table">
            <thead>
              <tr><th>Run</th><th>Agent</th><th>Model</th><th>Policy</th><th>Status</th><th>Started</th></tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/runs/${r.id}`} className="mono link">{r.id}</Link></td>
                  <td>{r.agent}</td>
                  <td className="mono small">{r.model}</td>
                  <td className="mono small">{r.policy_version}</td>
                  <td><StatusPill status={r.status} /></td>
                  <td className="muted small">{fmtTime(r.started_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
