import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CloudCog,
  ShieldCheck,
  Activity as ActivityIcon,
  BarChart3,
  Eye,
  EyeOff,
  Sun,
  Moon,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  api,
  PRIORITIES,
  flattenIncidents,
  buildActivityEvents,
} from "./src/services/api.js";
import Sidebar from "./src/components/Sidebar.jsx";
import Navbar from "./src/components/Navbar.jsx";
import Dashboard from "./src/pages/Dashboard.jsx";
import Resources from "./src/pages/Resources.jsx";
import Incidents from "./src/pages/Incidents.jsx";
import Activity from "./src/pages/Activity.jsx";

function getInitialTheme() {
  try {
    return localStorage.getItem("cloudops-theme") === "dark";
  } catch {
    return false;
  }
}

function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-container" aria-live="polite" aria-relevant="additions">
      {toasts.map((t) => {
        const Icon =
          t.type === "error"
            ? AlertCircle
            : t.type === "info"
              ? Info
              : CheckCircle2;
        return (
          <div key={t.id} className={`toast toast-${t.type}`} role="status">
            <Icon size={18} className="toast-icon" aria-hidden="true" />
            <span className="toast-message">{t.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function ConfirmDialog({ dialog, busy, onConfirm, onCancel }) {
  if (!dialog) return null;
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && !busy && onCancel()}
    >
      <div
        className="modal-card modal-sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
      >
        <div className="confirm-header">
          <span className="confirm-icon-wrap" aria-hidden="true">
            <Trash2 size={20} />
          </span>
          <div>
            <h2 id="confirm-title" className="modal-title">
              {dialog.title}
            </h2>
            <p id="confirm-desc" className="confirm-desc">
              {dialog.message}
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? <Loader2 size={15} className="spin" /> : null}
            {dialog.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RecordModal({ modal, resources, busy, error, onClose, onSubmit }) {
  if (!modal) return null;
  const isIncident = modal.kind === "incident";
  const isEditResource = modal.kind === "resource" && Boolean(modal.item?._id);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="record-modal-title" className="modal-title">
              {isIncident
                ? "New Incident"
                : isEditResource
                  ? "Edit Resource"
                  : "Add Cloud Resource"}
            </h2>
            <p className="modal-subtitle">
              {isIncident
                ? "Assign an owner and severity level for operational tracking."
                : "Register a cloud service with its type and deployment region."}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="modal-form">
          {isIncident ? (
            <>
              <div className="form-field">
                <label htmlFor="inc-title">Incident title</label>
                <input
                  id="inc-title"
                  name="title"
                  type="text"
                  required
                  maxLength={140}
                  autoFocus
                  placeholder="e.g. Checkout API timeout spike"
                />
              </div>
              <div className="form-field">
                <label htmlFor="inc-resource">Affected resource</label>
                <select
                  id="inc-resource"
                  name="resource"
                  required
                  defaultValue={modal.resourceId || resources[0]?._id || ""}
                >
                  {resources.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name} ({r.type} · {r.region})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="inc-assignee">Assigned to</label>
                  <input
                    id="inc-assignee"
                    name="assignee"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="e.g. On-call SRE"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="inc-priority">Priority</label>
                  <select
                    id="inc-priority"
                    name="priority"
                    defaultValue="Medium"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="form-field">
                <label htmlFor="res-name">Resource name</label>
                <input
                  id="res-name"
                  name="name"
                  type="text"
                  required
                  maxLength={80}
                  autoFocus
                  defaultValue={modal.item?.name || ""}
                  placeholder="e.g. payments-api"
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="res-type">Service type</label>
                  <input
                    id="res-type"
                    name="type"
                    type="text"
                    required
                    maxLength={80}
                    defaultValue={modal.item?.type || ""}
                    placeholder="e.g. EC2, RDS, Lambda"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="res-region">Region</label>
                  <input
                    id="res-region"
                    name="region"
                    type="text"
                    required
                    maxLength={80}
                    defaultValue={modal.item?.region || ""}
                    placeholder="e.g. ap-south-1"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? <Loader2 size={15} className="spin" /> : null}
              {isIncident
                ? "Log incident"
                : isEditResource
                  ? "Save changes"
                  : "Create resource"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AuthView({ dark, onToggleTheme, busy, error, onSubmit, isRegister, onToggleMode }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <span className="brand-icon" aria-hidden="true">
            <CloudCog size={22} strokeWidth={2.2} />
          </span>
          <span className="brand-text">
            <span className="brand-name">CloudOps</span>
            <span className="brand-sub">Tracker</span>
          </span>
        </div>

        <div className="auth-hero-body">
          <span className="auth-eyebrow">Enterprise Operations Console</span>
          <h1>Monitor cloud resources &amp; coordinate incidents with clarity.</h1>
          <p>
            A focused workspace backed by MongoDB Atlas for tracking services,
            assigning incident ownership, and auditing every status transition.
          </p>

          <div className="auth-features">
            <div className="auth-feature">
              <span className="auth-feature-icon" aria-hidden="true">
                <BarChart3 size={18} />
              </span>
              <div>
                <strong>Live Analytics</strong>
                <span>Real-time status and priority charts from your records</span>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon" aria-hidden="true">
                <ActivityIcon size={18} />
              </span>
              <div>
                <strong>Audit Timeline</strong>
                <span>Atomic timestamped history for every incident update</span>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon" aria-hidden="true">
                <ShieldCheck size={18} />
              </span>
              <div>
                <strong>Private Workspace</strong>
                <span>HTTP-only session auth and scrypt password hashing</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-hero-footer">
          CloudOps Tracker · Secure Operational Inventory
        </div>
      </div>

      <div className="auth-panel">
        <button
          type="button"
          className="icon-btn auth-theme-toggle"
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Light mode" : "Dark mode"}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="auth-card">
          <div className="auth-mobile-brand">
            <span className="brand-icon" aria-hidden="true">
              <CloudCog size={20} strokeWidth={2.2} />
            </span>
            <strong>CloudOps Tracker</strong>
          </div>

          <span className="auth-card-eyebrow">Operations Workspace</span>
          <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="auth-card-subtitle">
            {isRegister
              ? "Register to create your private CloudOps workspace."
              : "Sign in to manage your cloud resources and incidents."}
          </p>

          <form className="auth-form" onSubmit={onSubmit}>
            <div className="form-field">
              <label htmlFor="auth-email">Work email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                maxLength={160}
                autoComplete="email"
                placeholder="operator@company.com"
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password (8–128 characters)</label>
              <div className="password-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="form-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={busy}
            >
              {busy ? <Loader2 size={16} className="spin" /> : null}
              {isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <div className="auth-switch">
            <span>
              {isRegister
                ? "Already have an account?"
                : "New to CloudOps Tracker?"}
            </span>
            <button type="button" className="link-btn" onClick={onToggleMode}>
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [page, setPage] = useState("Dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState(getInitialTheme);
  const [modal, setModal] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, type = "success") => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  useEffect(() => {
    try {
      localStorage.setItem("cloudops-theme", dark ? "dark" : "light");
    } catch {
      // ignore storage restrictions
    }
    document.documentElement.classList.toggle("dark-mode", dark);
  }, [dark]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape" && !busy) {
        setModal(null);
        setConfirmDialog(null);
        setMobileMenuOpen(false);
        setError("");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy]);

  const loadWorkspace = useCallback(
    async ({ silent = false, showToastOnError = false } = {}) => {
      if (!silent) setBusy(true);
      try {
        const data = await api.getResources();
        setUser(data);
        setError("");
        return data;
      } catch (e) {
        if (e.status === 401) {
          setUser(null);
          setModal(null);
          setConfirmDialog(null);
        } else if (showToastOnError) {
          pushToast(e.message || "Failed to refresh data", "error");
        } else {
          setError(e.message);
        }
        return null;
      } finally {
        if (!silent) setBusy(false);
        setInitializing(false);
      }
    },
    [pushToast],
  );

  useEffect(() => {
    loadWorkspace({ silent: true });
  }, [loadWorkspace]);

  const resources = user?.resources || [];
  const incidents = useMemo(() => flattenIncidents(resources), [resources]);
  const activityEvents = useMemo(
    () => buildActivityEvents(incidents),
    [incidents],
  );
  const activeCount = useMemo(
    () => incidents.filter((i) => i.status !== "Resolved").length,
    [incidents],
  );

  async function runAction(action, { successMessage, closeModal = false } = {}) {
    setBusy(true);
    setError("");
    try {
      await action();
      if (closeModal) setModal(null);
      setConfirmDialog(null);
      const fresh = await api.getResources();
      setUser(fresh);
      if (successMessage) pushToast(successMessage, "success");
      return true;
    } catch (e) {
      if (e.status === 401) {
        setUser(null);
        setModal(null);
        setConfirmDialog(null);
      }
      setError(e.message || "Operation failed");
      pushToast(e.message || "Operation failed", "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    const ok = await runAction(
      () => (isRegister ? api.register(form) : api.login(form)),
      {
        successMessage: isRegister
          ? "Workspace created. Welcome to CloudOps Tracker!"
          : "Signed in successfully.",
      },
    );
    if (ok) {
      setPage("Dashboard");
      setStatusFilter("All statuses");
      setPriorityFilter("All priorities");
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await api.logout();
      setUser(null);
      setModal(null);
      setConfirmDialog(null);
      setError("");
      setIsRegister(false);
      setPage("Dashboard");
      setStatusFilter("All statuses");
      setPriorityFilter("All priorities");
      pushToast("Signed out of CloudOps Tracker.", "info");
    } catch (e) {
      if (e.status === 401) {
        setUser(null);
      } else {
        pushToast(e.message || "Sign out failed", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleNavigate(nextPage) {
    setPage(nextPage);
    setError("");
  }

  function handleFilterIncidents({ status, priority }) {
    setStatusFilter(status || "All statuses");
    setPriorityFilter(priority || "All priorities");
    setPage("Incidents");
  }

  function openAddResource() {
    setError("");
    setModal({ kind: "resource", item: null });
  }

  function openEditResource(resource) {
    setError("");
    setModal({ kind: "resource", item: resource });
  }

  function openNewIncident(resourceId) {
    if (!resources.length) {
      pushToast("Add a resource first before logging an incident.", "info");
      openAddResource();
      return;
    }
    setError("");
    setModal({ kind: "incident", resourceId });
  }

  function handleQuickAction() {
    if (page === "Resources" || !resources.length) {
      openAddResource();
    } else {
      openNewIncident();
    }
  }

  async function handleModalSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (modal?.kind === "incident") {
      const payload = {
        title: data.title,
        assignee: data.assignee,
        priority: data.priority,
      };
      const ok = await runAction(
        () => api.createIncident(data.resource, payload),
        {
          successMessage: `Incident "${data.title.trim()}" logged.`,
          closeModal: true,
        },
      );
      if (ok && page === "Resources") setPage("Incidents");
      return;
    }

    const editingId = modal?.item?._id;
    await runAction(
      () =>
        editingId
          ? api.updateResource(editingId, data)
          : api.createResource(data),
      {
        successMessage: editingId
          ? `Resource "${data.name.trim()}" updated.`
          : `Resource "${data.name.trim()}" added.`,
        closeModal: true,
      },
    );
  }

  function requestDeleteResource(resource) {
    setConfirmDialog({
      title: `Delete "${resource.name}"?`,
      message:
        "This permanently removes the unused cloud resource from your inventory. This action cannot be undone.",
      confirmLabel: "Delete resource",
      onConfirm: () =>
        runAction(() => api.deleteResource(resource._id), {
          successMessage: `Resource "${resource.name}" removed.`,
        }),
    });
  }

  function handleUpdateStatus(incidentId, nextStatus, title) {
    runAction(() => api.updateIncidentStatus(incidentId, nextStatus), {
      successMessage: `"${title}" marked as ${nextStatus}.`,
    });
  }

  if (initializing) {
    return (
      <div className={`app-root ${dark ? "dark" : ""}`}>
        <div className="splash-loader" role="status" aria-live="polite">
          <div className="splash-icon">
            <CloudCog size={28} strokeWidth={2} />
          </div>
          <strong>CloudOps Tracker</strong>
          <div className="splash-bar">
            <span />
          </div>
          <small>Connecting to workspace…</small>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-root ${dark ? "dark" : ""}`}>
      {!user ? (
        <AuthView
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          busy={busy}
          error={error}
          isRegister={isRegister}
          onSubmit={handleAuthSubmit}
          onToggleMode={() => {
            setIsRegister((v) => !v);
            setError("");
          }}
        />
      ) : (
        <div
          className={`app-shell ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}
        >
          <Sidebar
            page={page}
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            userEmail={user.email}
            onLogout={handleLogout}
            busy={busy}
            counts={{
              resources: resources.length,
              active: activeCount,
              events: activityEvents.length,
            }}
          />

          <div className="app-main">
            <Navbar
              page={page}
              dark={dark}
              onToggleTheme={() => setDark((d) => !d)}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onRefresh={async () => {
                const res = await loadWorkspace({ showToastOnError: true });
                if (res) pushToast("Workspace synced with database.", "info");
              }}
              busy={busy}
              userEmail={user.email}
              onLogout={handleLogout}
              onQuickAction={handleQuickAction}
              hasResources={resources.length > 0}
            />

            <main className="main-content">
              {page === "Dashboard" && (
                <Dashboard
                  resources={resources}
                  incidents={incidents}
                  activityEvents={activityEvents}
                  dark={dark}
                  busy={busy}
                  onNavigate={handleNavigate}
                  onAddResource={openAddResource}
                  onNewIncident={() => openNewIncident()}
                  onUpdateStatus={handleUpdateStatus}
                  onFilterIncidents={handleFilterIncidents}
                />
              )}

              {page === "Resources" && (
                <Resources
                  resources={resources}
                  busy={busy}
                  onAddResource={openAddResource}
                  onEditResource={openEditResource}
                  onDeleteResource={requestDeleteResource}
                  onNewIncident={(resId) => openNewIncident(resId)}
                />
              )}

              {page === "Incidents" && (
                <Incidents
                  resources={resources}
                  incidents={incidents}
                  busy={busy}
                  statusFilter={statusFilter}
                  priorityFilter={priorityFilter}
                  onStatusFilterChange={setStatusFilter}
                  onPriorityFilterChange={setPriorityFilter}
                  onNewIncident={(resId) => openNewIncident(resId)}
                  onAddResource={openAddResource}
                  onUpdateStatus={handleUpdateStatus}
                />
              )}

              {page === "Activity" && <Activity events={activityEvents} />}
            </main>
          </div>

          <RecordModal
            modal={modal}
            resources={resources}
            busy={busy}
            error={error}
            onClose={() => {
              setModal(null);
              setError("");
            }}
            onSubmit={handleModalSubmit}
          />

          <ConfirmDialog
            dialog={confirmDialog}
            busy={busy}
            onCancel={() => setConfirmDialog(null)}
            onConfirm={() => confirmDialog?.onConfirm()}
          />
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
