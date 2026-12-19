import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  FilterX,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Clock,
  User,
  Server,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  STATES,
  PRIORITIES,
  formatDateTime,
  formatRelativeTime,
} from "../services/api.js";

export default function Incidents({
  resources = [],
  incidents = [],
  busy = false,
  statusFilter,
  priorityFilter,
  onStatusFilterChange,
  onPriorityFilterChange,
  onNewIncident,
  onAddResource,
  onUpdateStatus,
}) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const statusCounts = useMemo(() => {
    const map = { "All statuses": incidents.length };
    STATES.forEach((s) => {
      map[s] = incidents.filter((i) => i.status === s).length;
    });
    return map;
  }, [incidents]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (statusFilter !== "All statuses" && inc.status !== statusFilter) {
        return false;
      }
      if (
        priorityFilter !== "All priorities" &&
        inc.priority !== priorityFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [
        inc.title,
        inc.resource,
        inc.resourceRegion,
        inc.assignee,
        inc.priority,
        inc.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [incidents, query, statusFilter, priorityFilter]);

  const hasFilters =
    query.trim() !== "" ||
    statusFilter !== "All statuses" ||
    priorityFilter !== "All priorities";

  function clearFilters() {
    setQuery("");
    onStatusFilterChange("All statuses");
    onPriorityFilterChange("All priorities");
  }

  return (
    <div className="page">
      <div className="pill-tabs" role="tablist" aria-label="Filter by status">
        {["All statuses", ...STATES].map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={active}
              className={`pill-tab ${active ? "active" : ""}`}
              onClick={() => onStatusFilterChange(status)}
            >
              <span>{status}</span>
              <span className="pill-count">{statusCounts[status]}</span>
            </button>
          );
        })}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-field">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search title, resource, assignee, or priority..."
              aria-label="Search incidents"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="toolbar-controls">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => onPriorityFilterChange(e.target.value)}
            >
              {["All priorities", ...PRIORITIES].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
            >
              {["All statuses", ...STATES].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
              >
                <FilterX size={15} />
                Clear
              </button>
            )}

            <button
              type="button"
              className="btn btn-primary"
              onClick={
                resources.length > 0 ? () => onNewIncident() : onAddResource
              }
            >
              <Plus size={16} />
              {resources.length > 0 ? "New incident" : "Add resource"}
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-ring">
              {resources.length === 0 ? (
                <Server size={24} />
              ) : incidents.length === 0 ? (
                <ShieldCheck size={24} />
              ) : (
                <AlertTriangle size={24} />
              )}
            </div>
            <h3>
              {resources.length === 0
                ? "Add a resource first"
                : incidents.length === 0
                  ? "No incidents logged yet"
                  : "No matching incidents"}
            </h3>
            <p>
              {resources.length === 0
                ? "Incidents must belong to a cloud resource. Create your first resource to start logging."
                : incidents.length === 0
                  ? "When an outage or alert occurs, log it here to track ownership and resolution history."
                  : "Try clearing your search query or adjusting the status and priority filters."}
            </p>
            {resources.length === 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onAddResource}
              >
                <Plus size={16} />
                Add resource
              </button>
            ) : incidents.length === 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNewIncident()}
              >
                <Plus size={16} />
                New incident
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearFilters}
              >
                <FilterX size={16} />
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table incidents-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Resource</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Logged</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((inc) => {
                  const isOpen = expandedId === inc._id;
                  const history = Array.isArray(inc.history) ? inc.history : [];
                  return (
                    <React.Fragment key={inc._id}>
                      <tr className={isOpen ? "row-expanded" : ""}>
                        <td>
                          <button
                            type="button"
                            className="expand-btn"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setExpandedId(isOpen ? null : inc._id)
                            }
                          >
                            <span className="expand-chevron" aria-hidden="true">
                              {isOpen ? (
                                <ChevronDown size={15} />
                              ) : (
                                <ChevronRight size={15} />
                              )}
                            </span>
                            <div>
                              <div className="cell-primary">{inc.title}</div>
                              <div className="cell-secondary">
                                {history.length}{" "}
                                {history.length === 1
                                  ? "history entry"
                                  : "history entries"}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td>
                          <span className="resource-tag">
                            <Server size={12} aria-hidden="true" />
                            {inc.resource}
                          </span>
                        </td>
                        <td>
                          <span className="assignee-cell">
                            <User size={13} aria-hidden="true" />
                            {inc.assignee}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`priority-pill priority-${inc.priority}`}
                          >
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
                              onUpdateStatus(
                                inc._id,
                                e.target.value,
                                inc.title,
                              )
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
                      {isOpen && (
                        <tr className="history-drawer-row">
                          <td colSpan={6}>
                            <div className="history-drawer">
                              <div className="history-drawer-title">
                                Status History ({inc.resource} ·{" "}
                                {inc.resourceRegion})
                              </div>
                              <div className="history-steps">
                                {history.map((h, idx) => (
                                  <div className="history-step" key={idx}>
                                    {idx > 0 && (
                                      <ArrowRight
                                        size={13}
                                        className="history-arrow"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span
                                      className={`status-pill status-${h.status}`}
                                    >
                                      {h.status}
                                    </span>
                                    <span className="history-timestamp">
                                      {formatDateTime(h.at)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
