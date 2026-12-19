import React from "react";
import {
  CloudCog,
  LayoutDashboard,
  Server,
  AlertTriangle,
  History,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { getInitials } from "../services/api.js";

const NAV_ITEMS = [
  { id: "Dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "Resources", label: "Resources", icon: Server, badgeKey: "resources" },
  { id: "Incidents", label: "Incidents", icon: AlertTriangle, badgeKey: "active" },
  { id: "Activity", label: "Activity History", icon: History, badgeKey: "events" },
];

export default function Sidebar({
  page,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userEmail,
  onLogout,
  busy,
  counts = {},
}) {
  const initials = getInitials(userEmail);

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              onNavigate("Dashboard");
              onCloseMobile();
            }}
            title="CloudOps Tracker"
          >
            <span className="brand-icon" aria-hidden="true">
              <CloudCog size={20} strokeWidth={2.2} />
            </span>
            <span className="brand-text">
              <span className="brand-name">CloudOps</span>
              <span className="brand-sub">Tracker</span>
            </span>
          </button>
          <button
            type="button"
            className="sidebar-close-mobile icon-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {NAV_ITEMS.map(({ id, label, icon: Icon, badgeKey }) => {
            const active = page === id;
            const badge = badgeKey ? counts[badgeKey] : null;
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-item ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={collapsed ? label : undefined}
                onClick={() => {
                  onNavigate(id);
                  onCloseMobile();
                }}
              >
                <span className="sidebar-item-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={active ? 2.25 : 1.9} />
                </span>
                <span className="sidebar-item-label">{label}</span>
                {typeof badge === "number" && badge > 0 && (
                  <span
                    className={`sidebar-badge ${
                      badgeKey === "active" ? "danger" : ""
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span className="sidebar-item-label">Collapse</span>
          </button>

          <div className="sidebar-profile" title={userEmail}>
            <div className="avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="sidebar-profile-info">
              <span className="sidebar-profile-name">
                {userEmail.split("@")[0]}
              </span>
              <span className="sidebar-profile-email">{userEmail}</span>
            </div>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={onLogout}
              disabled={busy}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
