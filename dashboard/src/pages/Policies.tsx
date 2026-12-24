import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { Card, Loading, PageHeader } from "../components/ui";

export function Policies() {
  const { data, error, loading } = useApi(api.policies);
  return (
    <>
      <PageHeader
        title="Policies"
        subtitle="One YAML file per agent in backend/policies. Anything not on a list is blocked."
      />
      <Loading error={error} loading={loading} />
      <div className="grid-2">
        {data?.map((p) => (
          <Card key={p.agent} title={p.agent} action={<span className="mono small muted">v {p.version}</span>}>
            <Rule label="Allowed" tone="allow" items={p.allow} />
            <Rule label="Needs approval" tone="approve" items={p.approve} />
            <Rule label="Blocked" tone="block" items={p.block} />
            <p className="small">Step limit: <strong>{p.max_steps}</strong></p>
            <p className="small">Masks: {p.mask.join(", ") || "all known types"}</p>
            <details>
              <summary className="small link">View YAML</summary>
              <pre className="json">{p.raw}</pre>
            </details>
          </Card>
        ))}
      </div>
    </>
  );
}

function Rule({ label, tone, items }: { label: string; tone: string; items: string[] }) {
  return (
    <div className="rule">
      <span className={`rule-label tone-${tone}`}>{label}</span>
      <span className="tags">
        {items.length ? items.map((t) => <span key={t} className={`tag tag-${tone}`}>{t}</span>) : <span className="muted">none</span>}
      </span>
    </div>
  );
}
