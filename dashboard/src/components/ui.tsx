import type { ReactNode } from "react";
import type { Decision } from "../api/types";

const DECISION_LABEL: Record<Decision, string> = { allow: "Allowed", approve: "Needs approval", block: "Blocked" };

export function DecisionBadge({ decision }: { decision: Decision }) {
  return <span className={`badge badge-${decision}`}>{DECISION_LABEL[decision]}</span>;
}

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill pill-${status}`}>{status}</span>;
}

export function PiiTags({ items }: { items: string[] }) {
  const unique = [...new Set(items)];
  if (!unique.length) return <span className="muted">none</span>;
  return (
    <span className="tags">
      {unique.map((p) => (
        <span key={p} className="tag tag-pii">{p.replace(/^AE_/, "UAE ").replace(/_/g, " ").toLowerCase()}</span>
      ))}
    </span>
  );
}

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {(title || action) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Loading({ error, loading }: { error: string | null; loading: boolean }) {
  if (error) return <div className="notice notice-error">Couldn't load: {error}</div>;
  if (loading) return <div className="muted pad">Loading…</div>;
  return null;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Json({ value }: { value: unknown }) {
  return <pre className="json">{JSON.stringify(value, null, 2)}</pre>;
}

export const fmtTime = (iso: string) =>
  new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").toLocaleString(undefined, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });

export const short = (h: string, n = 10) => h.slice(0, n);
