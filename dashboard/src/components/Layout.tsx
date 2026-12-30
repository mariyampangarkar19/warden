import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { api, isDemo, onDemoChange } from "../api/client";
import { BRAND } from "../brand";


// Each page is a "gate", lettered like airport signage.
export const NAV: { to: string; label: string; gate: string }[] = [
  { to: "/", label: "Home", gate: "A" },
  { to: "/activity", label: "Activity", gate: "B" },
  { to: "/approvals", label: "Approvals", gate: "C" },
  { to: "/audit", label: "Audit trail", gate: "D" },
  { to: "/rules", label: "Rules", gate: "E" },
];

export function Layout() {
  const [demo, setDemo] = useState(isDemo());
  const [pending, setPending] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    const off = onDemoChange(setDemo);
    return () => {
      off();
    };
  }, []);

  // Refresh the "waiting" count whenever the page changes.
  useEffect(() => {
    api.overview().then((o) => setPending(o.pending_approvals)).catch(() => {});
  }, [pathname]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden className="brand-mark">
            <rect width="40" height="40" rx="6" fill="var(--signal)" />
            <path d="M8 12l5 16 7-11 7 11 5-16" stroke="#111" strokeWidth="3.4" fill="none" />
          </svg>
          <div>
            <div className="brand-name">{BRAND.name}</div>
            <div className="brand-sub">{BRAND.tagline}</div>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
              <span className="gate">{n.gate}</span>
              <span>{n.label}</span>
              {n.to === "/approvals" && pending > 0 && <span className="nav-count">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={`dot ${demo ? "dot-demo" : "dot-live"}`} />
          <span className="mono-label">{demo ? "Sample data" : "Lanes open"}</span>
        </div>
      </aside>
      <main className="main">
        {demo && (
          <div className="demo-banner">
            You're looking at sample data. Start the backend to see your own agents.
          </div>
        )}
        <Outlet context={{ refreshPending: () => api.overview().then((o) => setPending(o.pending_approvals)) }} />
      </main>
    </div>
  );
}
