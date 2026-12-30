import type { ReactNode } from "react";
import type { Decision } from "../api/types";
import { DECISION_TEXT } from "../lib/describe";
import { Icon, type IconName } from "./Icon";

const DECISION_ICON: Record<Decision, IconName> = { allow: "check", approve: "clock", block: "stop" };

export function DecisionBadge({ decision, label }: { decision: Decision; label?: string }) {
  return (
    <span className={`badge badge-${decision}`}>
      <Icon name={DECISION_ICON[decision]} size={13} />
      {label ?? DECISION_TEXT[decision]}
    </span>
  );
}

const STATUS_TEXT: Record<string, string> = {
  running: "In progress", done: "Finished", failed: "Stopped early",
  pending: "Waiting", approved: "Approved", rejected: "Rejected",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill pill-${status}`}>{STATUS_TEXT[status] ?? status}</span>;
}

export function Card({ title, hint, action, children, className = "" }: {
  title?: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {hint && <p className="hint">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, action, kicker }: {
  title: string; subtitle?: string; action?: ReactNode; kicker?: string;
}) {
  return (
    <div className="page-head">
      <div>
        {kicker && <div className="kicker">{kicker}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Loading({ error, loading }: { error: string | null; loading: boolean }) {
  if (error) return <div className="notice notice-error">Couldn't load this: {error}</div>;
  if (loading) return <div className="muted pad">Loading…</div>;
  return null;
}

export function Empty({ icon = "check", children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} size={22} />
      <div>{children}</div>
    </div>
  );
}

export function RawJson({ value, label = "Show raw data" }: { value: unknown; label?: string }) {
  return (
    <details className="raw">
      <summary>{label}</summary>
      <pre className="json">{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

export const fmtTime = (iso: string) =>
  new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").toLocaleString(undefined, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });

export const short = (h: string, n = 8) => h.slice(0, n);
