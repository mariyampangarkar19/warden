import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { Catch } from "../api/types";
import { ApprovalItem } from "../components/ApprovalItem";
import { Icon, type IconName } from "../components/Icon";
import { Card, Empty, Loading, PageHeader } from "../components/ui";
import { BRAND } from "../brand";
import { agentName, catchText, timeAgo } from "../lib/describe";

const HOW = [
  { icon: "lock", title: "Redact", text: "Emirates IDs, phone numbers, IBANs and emails are blacked out before the AI sees them." },
  { icon: "rules", title: "Inspect", text: "Each action is checked against the agent's rules: cleared, held for you, or denied." },
  { icon: "approvals", title: "Hold", text: "Risky actions, like sending an email, wait in the vault until you approve them." },
  { icon: "seal", title: "Seal", text: "Every step is sealed into a ledger that shows if anyone edits it later." },
] as const;

export function Home() {
  const ov = useApi(api.overview);
  const pending = useApi(() => api.approvals("pending"));
  const caught = useApi(api.catches);
  const verify = useApi(api.verify);

  const reload = () => {
    pending.reload();
    ov.reload();
    caught.reload();
  };

  return (
    <>
      <PageHeader kicker="Control room" title="Home" subtitle={`What your AI agents did, and where ${BRAND.name} stepped in.`} />

      {ov.data && (
        <div className="stats">
          <Stat label="Agent runs" value={ov.data.runs} to="/activity" />
          <Stat label="Steps inspected" value={ov.data.steps} to="/activity" />
          <Stat label="Denied" value={ov.data.decisions.block} tone={ov.data.decisions.block ? "block" : undefined} to="/activity" />
          <Stat
            label="Ledger seal"
            value={verify.data ? (verify.data.ok ? "Intact" : "Broken") : "…"}
            tone={verify.data ? (verify.data.ok ? "allow" : "block") : undefined}
            to="/audit"
          />
        </div>
      )}

      <div className="home-grid">
        <Card
          title="Needs your OK"
          hint="Actions an agent can't take without you."
          action={pending.data && pending.data.length > 0 ? <Link to="/approvals" className="link">All approvals</Link> : undefined}
        >
          <Loading {...pending} />
          {pending.data && !pending.data.length && <Empty>You're all caught up. Nothing is waiting.</Empty>}
          <div className="stack">
            {pending.data?.slice(0, 3).map((a) => <ApprovalItem key={a.id} a={a} onDone={reload} compact />)}
          </div>
        </Card>

        <Card title={`Where ${BRAND.name} stepped in`} hint="The latest steps it redacted, held or denied.">
          <Loading {...caught} />
          {caught.data && !caught.data.length && <Empty icon="shield">Nothing to report yet.</Empty>}
          <ul className="feed">
            {caught.data?.slice(0, 6).map((c) => <CatchRow key={c.step.id} c={c} />)}
          </ul>
        </Card>
      </div>

      <section className="how">
        <h2>The inspection line every step passes through</h2>
        <ol>
          {HOW.map((h, i) => (
            <li key={h.title}>
              <span className="how-num">{String(i + 1).padStart(2, "0")}</span>
              <Icon name={h.icon as IconName} size={20} />
              <strong>{h.title}</strong>
              <p>{h.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function CatchRow({ c }: { c: Catch }) {
  const s = c.step;
  const [icon, tone]: [IconName, string] =
    s.decision === "block" ? ["stop", "block"] : s.decision === "approve" ? ["clock", "approve"] : ["lock", "mask"];
  return (
    <li>
      <Link to={`/activity/${c.run_id}`} className="feed-row">
        <span className={`feed-icon tone-bg-${tone}`}><Icon name={icon} size={16} /></span>
        <span className="feed-text">
          {catchText(s)}
          <span className="meta">{agentName(c.agent)} · {timeAgo(s.created_at)}</span>
        </span>
      </Link>
    </li>
  );
}

function Stat({ label, value, tone, to }: { label: string; value: number | string; tone?: string; to: string }) {
  return (
    <Link to={to} className="stat">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${tone ? `tone-${tone}` : ""}`}>{value}</div>
    </Link>
  );
}
