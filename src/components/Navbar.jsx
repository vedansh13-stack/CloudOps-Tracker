import React from "react";
import {
  Menu,
  Moon,
  Sun,
  RefreshCw,
  Plus,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { getInitials } from "../services/api.js";

const PAGE_META = {
  Dashboard: {
    title: "Dashboard",
    subtitle: "Real-time overview of your cloud resources and incidents",
  },
  Resources: {
    title: "Resources",
    subtitle: "Manage monitored cloud services across regions",
  },
  Incidents: {
    title: "Incidents",
    subtitle: "Track, filter, and resolve operational incidents",
  },
  Activity: {
    title: "Activity History",
    subtitle: "Complete audit timeline of incident status changes",
  },
};

export default function Navbar({
  page,
  dark,
  onToggleTheme,
  onOpenMobileMenu,
  onRefresh,
  busy,
  userEmail,
  onLogout,
  onQuickAction,
  hasResources,
}) {
  const meta = PAGE_META[page] || PAGE_META.Dashboard;
  const quickLabel =
    page === "Resources" || !hasResources ? "Add resource" : "New incident";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar-heading">
          <div className="breadcrumb" aria-label="Breadcrumb">
            <span>CloudOps</span>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="breadcrumb-current">{meta.title}</span>
          </div>
          <h1 className="topbar-title">{meta.title}</h1>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm topbar-cta"
          onClick={onQuickAction}
        >
          <Plus size={16} strokeWidth={2.2} />
          <span className="hide-xs">{quickLabel}</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          disabled={busy}
          aria-label="Refresh workspace data"
          title="Refresh data"
        >
          <RefreshCw size={17} className={busy ? "spin" : ""} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Light mode" : "Dark mode"}
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div className="topbar-user">
          <span className="avatar avatar-sm" aria-hidden="true">
            {getInitials(userEmail)}
          </span>
          <span className="topbar-email hide-md">{userEmail}</span>
          <button
            type="button"
            className="icon-btn topbar-logout"
            onClick={onLogout}
            disabled={busy}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
