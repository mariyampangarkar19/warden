import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { Icon } from "../components/Icon";
import { Card, Loading, PageHeader } from "../components/ui";
import { agentName, entityLabel, toolLabel } from "../lib/describe";

export function Rules() {
  const { data, error, loading } = useApi(api.policies);
  return (
    <>
      <PageHeader
        kicker="Gate E · Clearance rules"
        title="Rules"
        subtitle="What each agent may do. Anything not listed is refused. Edit the files in backend/policies and restart the backend to change them."
      />
      <Loading error={error} loading={loading} />
      <div className="rules-grid">
        {data?.map((p) => (
          <Card key={p.agent} title={agentName(p.agent)} hint={`Version ${p.version}`}>
            <Group icon="check" tone="allow" title="Cleared on its own" items={p.allow} />
            <Group icon="clock" tone="approve" title="Held for your OK" items={p.approve} />
            <div className="rule-group">
              <h3 className="tone-block"><Icon name="stop" size={15} /> Always denied</h3>
              <p className="meta">Anything not listed above.</p>
            </div>
            <ul className="rule-facts">
              <li>Stops after <strong>{p.max_steps} steps</strong>, so a stuck agent can't loop forever.</li>
              <li>Redacts: {(p.mask.length ? p.mask : ["all known types"]).map((m) => entityLabel(m)).join(", ")}.</li>
            </ul>
            <details className="raw">
              <summary>Show the rule file</summary>
              <pre className="json">{p.raw}</pre>
            </details>
          </Card>
        ))}
      </div>
    </>
  );
}

function Group({ icon, tone, title, items }: { icon: "check" | "clock"; tone: string; title: string; items: string[] }) {
  return (
    <div className="rule-group">
      <h3 className={`tone-${tone}`}><Icon name={icon} size={15} /> {title}</h3>
      {items.length ? (
        <ul className="rule-items">
          {items.map((t) => (
            <li key={t}>{toolLabel(t)} <code>{t}</code></li>
          ))}
        </ul>
      ) : (
        <p className="meta">Nothing.</p>
      )}
    </div>
  );
}
