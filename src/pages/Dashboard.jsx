import React, { useMemo } from "react";
import {
  Server,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ArrowUpRight,
  Plus,
  Clock,
  ShieldCheck,
} from "lucide-react";
import StatCard from "../components/StatCard.jsx";
import IncidentChart from "../components/IncidentChart.jsx";
import ActivityTimeline from "../components/ActivityTimeline.jsx";
import {
  STATES,
  formatRelativeTime,
  formatDateTime,
} from "../services/api.js";

export default function Dashboard({
  resources = [],
  incidents = [],
  activityEvents = [],
  dark = false,
  busy = false,
  onNavigate,
  onAddResource,
  onNewIncident,
  onUpdateStatus,
  onFilterIncidents,
}) {
  const stats = useMemo(() => {
    const active = incidents.filter((i) => i.status !== "Resolved");
    const open = incidents.filter((i) => i.status === "Open");
    const investigating = incidents.filter((i) => i.status === "Investigating");
    const resolved = incidents.filter((i) => i.status === "Resolved");
    const criticalActive = active.filter((i) => i.priority === "Critical");
    const criticalTotal = incidents.filter((i) => i.priority === "Critical");
    const regions = new Set(resources.map((r) => r.region));
    const resolutionRate =
      incidents.length > 0
        ? Math.round((resolved.length / incidents.length) * 100)
        : null;

    return {
      totalResources: resources.length,
      regionCount: regions.size,
      activeCount: active.length,
      openCount: open.length,
      investigatingCount: investigating.length,
      criticalActiveCount: criticalActive.length,
      criticalTotalCount: criticalTotal.length,
      resolvedCount: resolved.length,
      resolutionRate,
    };
  }, [resources, incidents]);

  const recentIncidents = incidents.slice(0, 6);
  const recentEvents = activityEvents.slice(0, 6);

  return (
    <div className="page">
      <div className="page-banner">
        <div>
          <h2 className="banner-title">Operations Overview</h2>
          <p className="banner-subtitle">
            {resources.length === 0
              ? "Get started by adding your first cloud resource to monitor."
              : stats.activeCount === 0
                ? "All monitored services are clear with zero active incidents."
                : `Monitoring ${stats.totalResources} ${
                    stats.totalResources === 1 ? "resource" : "resources"
                  } with ${stats.activeCount} active ${
                    stats.activeCount === 1 ? "incident" : "incidents"
                  }${
                    stats.criticalActiveCount > 0
                      ? ` (${stats.criticalActiveCount} critical)`
                      : ""
                  }.`}
          </p>
        </div>
        <div className="banner-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onAddResource}
          >
            <Plus size={16} />
            Add resource
          </button>
          {resources.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNewIncident}
            >
              <AlertTriangle size={16} />
              New incident
            </button>
          )}
        </div>
      </div>

      <section className="stats-grid" aria-label="Key metrics">
        <StatCard
          label="Total Resources"
          value={stats.totalResources}
          sublabel={
            stats.totalResources === 0
              ? "No resources added yet"
              : `Across ${stats.regionCount} ${
                  stats.regionCount === 1 ? "region" : "regions"
                }`
          }
          icon={Server}
          tone="navy"
          onClick={() => onNavigate("Resources")}
        />
        <StatCard
          label="Active Incidents"
          value={stats.activeCount}
          sublabel={
            incidents.length === 0
              ? "No incidents logged"
              : `${stats.openCount} open · ${stats.investigatingCount} investigating`
          }
          icon={AlertTriangle}
          tone="amber"
          onClick={() => onFilterIncidents({ status: "Open", priority: "All priorities" })}
        />
        <StatCard
          label="Critical Incidents"
          value={stats.criticalActiveCount}
          sublabel={
            stats.criticalTotalCount === 0
              ? "None reported"
              : `${stats.criticalTotalCount} total critical logged`
          }
          icon={Flame}
          tone="crimson"
          onClick={() =>
            onFilterIncidents({
              status: "All statuses",
              priority: "Critical",
            })
          }
        />
        <StatCard
          label="Resolved Incidents"
          value={stats.resolvedCount}
          sublabel={
            stats.resolutionRate === null
              ? "No incidents logged"
              : `${stats.resolutionRate}% of ${incidents.length} total`
          }
          icon={CheckCircle2}
          tone="emerald"
          onClick={() =>
            onFilterIncidents({
              status: "Resolved",
              priority: "All priorities",
            })
          }
        />
      </section>

      <IncidentChart
        incidents={incidents}
        dark={dark}
        onSelectStatus={(status) =>
          onFilterIncidents({ status, priority: "All priorities" })
        }
        onSelectPriority={(priority) =>
          onFilterIncidents({ status: "All statuses", priority })
        }
      />

      <div className="dashboard-lower-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Incidents</h2>
              <p className="card-subtitle">
                Latest {recentIncidents.length} of {incidents.length} recorded{" "}
                {incidents.length === 1 ? "incident" : "incidents"}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate("Incidents")}
            >
              View all
              <ArrowUpRight size={14} />
            </button>
          </div>

          {recentIncidents.length === 0 ? (
            <div className="empty-state compact-empty">
              <div className="empty-icon-ring">
                <ShieldCheck size={22} />
              </div>
              <h3>
                {resources.length === 0
                  ? "No resources configured"
                  : "No incidents reported"}
              </h3>
              <p>
                {resources.length === 0
                  ? "Add your first cloud resource to start tracking incidents."
                  : "Your workspace currently has zero incidents logged."}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={resources.length === 0 ? onAddResource : onNewIncident}
              >
                <Plus size={15} />
                {resources.length === 0 ? "Add resource" : "Log incident"}
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Resource</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Logged</th>
                  </tr>
                </thead>
                <tbody>
                  {recentIncidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <div className="cell-primary">{inc.title}</div>
                        <div className="cell-secondary">{inc.assignee}</div>
                      </td>
                      <td>
                        <span className="resource-tag">{inc.resource}</span>
                      </td>
                      <td>
                        <span className={`priority-pill priority-${inc.priority}`}>
                          {inc.priority}
                        </span>
                      </td>
                      <td>
                        <select
                          aria-label={`Status of ${inc.title}`}
                          className={`status-select status-${inc.status}`}
                          disabled={busy}
                          value={inc.status}
                          onChange={(e) =>
                            onUpdateStatus(inc._id, e.target.value, inc.title)
                          }
                        >
                          {STATES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span
                          className="time-cell"
                          title={formatDateTime(inc.created)}
                        >
                          <Clock size={12} aria-hidden="true" />
                          {formatRelativeTime(inc.created)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Activity</h2>
              <p className="card-subtitle">
                Latest status transitions from MongoDB history
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate("Activity")}
            >
              Full history
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="card-body">
            <ActivityTimeline
              events={recentEvents}
              compact
              emptyTitle="No activity yet"
              emptyDescription="Create an incident or update a status to populate the timeline."
            />
          </div>
        </div>
      </div>
    </div>
  );
}
