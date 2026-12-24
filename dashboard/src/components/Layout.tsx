import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { isDemo, onDemoChange } from "../api/client";

const NAV = [
  { to: "/", label: "Overview", icon: "◎" },
  { to: "/runs", label: "Runs", icon: "↯" },
  { to: "/approvals", label: "Approvals", icon: "✓" },
  { to: "/audit", label: "Audit log", icon: "⛓" },
  { to: "/policies", label: "Policies", icon: "§" },
];

export function Layout() {
  const [demo, setDemo] = useState(isDemo());
  useEffect(() => {
    const off = onDemoChange(setDemo);
    return () => {
      off();
    };
  }, []);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
            <path d="M16 2 4 7v8c0 7.2 5 13.3 12 15 7-1.7 12-7.8 12-15V7z" fill="currentColor" opacity=".14" />
            <path d="M16 2 4 7v8c0 7.2 5 13.3 12 15 7-1.7 12-7.8 12-15V7z" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m11 16 3.5 3.5L21.5 12" stroke="var(--brass)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <div className="brand-name">Warden</div>
            <div className="brand-sub">AI governance layer</div>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={`dot ${demo ? "dot-demo" : "dot-live"}`} />
          {demo ? "Demo data (API offline)" : "Connected to API"}
        </div>
      </aside>
      <main className="main">
        {demo && (
          <div className="demo-banner">
            Showing synthetic demo data. Start the API (<code>uv run uvicorn warden.main:app</code>) to see live runs.
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
