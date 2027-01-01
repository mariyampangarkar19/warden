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
          <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden className="brand-mark">
            <path d="M20 3 L34 8.5 V19 C34 27.5 28 33.5 20 37 C12 33.5 6 27.5 6 19 V8.5 Z" fill="var(--signal)" stroke="var(--signal)" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="20" cy="17" r="4" fill="#161616" />
            <path d="M18.2 19.5 h3.6 l1 7 h-5.6 z" fill="#161616" strokeLinejoin="round" />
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
          <span className="mono-label">{demo ? "Offline" : "Connected"}</span>
        </div>
      </aside>
      <main className="main">
        {demo && (
          <div className="demo-banner">
            The backend isn't running, so there's nothing to show yet. Start it to see your agents.
          </div>
        )}
        <Outlet context={{ refreshPending: () => api.overview().then((o) => setPending(o.pending_approvals)) }} />
      </main>
    </div>
  );
}
