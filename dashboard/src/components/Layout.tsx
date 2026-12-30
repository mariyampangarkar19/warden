import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { api, isDemo, onDemoChange } from "../api/client";
import { BRAND } from "../brand";
import { Icon, type IconName } from "./Icon";
import { VaultDial } from "./VaultDial";

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/activity", label: "Activity", icon: "activity" },
  { to: "/approvals", label: "Approvals", icon: "approvals" },
  { to: "/audit", label: "Audit trail", icon: "audit" },
  { to: "/rules", label: "Rules", icon: "rules" },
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
          <VaultDial />
          <div>
            <div className="brand-name">{BRAND.name}</div>
            <div className="brand-sub">AI agent inspection</div>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.to === "/approvals" && pending > 0 && <span className="nav-count">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={`dot ${demo ? "dot-demo" : "dot-live"}`} />
          <span className="mono-label">{demo ? "Sample data" : "Vault online"}</span>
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
