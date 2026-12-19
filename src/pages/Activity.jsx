import React, { useMemo, useState } from "react";
import { Search, FilterX, Calendar, Activity as ActivityIcon } from "lucide-react";
import ActivityTimeline from "../components/ActivityTimeline.jsx";
import { STATES, PRIORITIES } from "../services/api.js";

function formatGroupDate(value) {
  const d = new Date(value);
  const now = new Date();
  const todayKey = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === todayKey) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export default function Activity({ events = [] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== "All statuses" && ev.status !== statusFilter) {
        return false;
      }
      if (
        priorityFilter !== "All priorities" &&
        ev.priority !== priorityFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [ev.title, ev.resource, ev.assignee, ev.status, ev.priority]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [events, query, statusFilter, priorityFilter]);

  const grouped = useMemo(() => {
    const groups = [];
    const byKey = new Map();
    for (const ev of filtered) {
      const label = formatGroupDate(ev.at);
      if (!byKey.has(label)) {
        const group = { label, items: [] };
        byKey.set(label, group);
        groups.push(group);
      }
      byKey.get(label).items.push(ev);
    }
    return groups;
  }, [filtered]);

  const hasFilters =
    query.trim() !== "" ||
    statusFilter !== "All statuses" ||
    priorityFilter !== "All priorities";

  function clearFilters() {
    setQuery("");
    setStatusFilter("All statuses");
    setPriorityFilter("All priorities");
  }

  return (
    <div className="page">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Audit &amp; Activity Log</h2>
            <p className="card-subtitle">
              Showing {filtered.length} of {events.length} recorded{" "}
              {events.length === 1 ? "event" : "events"} from MongoDB incident
              history
            </p>
          </div>
          <span className="card-header-icon" aria-hidden="true">
            <ActivityIcon size={18} />
          </span>
        </div>

        <div className="toolbar toolbar-bordered">
          <div className="search-field">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search incidents, resources, or assignees..."
              aria-label="Search activity history"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="toolbar-controls">
            <select
              aria-label="Filter events by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              {["All priorities", ...PRIORITIES].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter events by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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
          </div>
        </div>

        <div className="card-body">
          {grouped.length === 0 ? (
            <ActivityTimeline
              events={[]}
              emptyTitle={
                events.length === 0
                  ? "No activity history yet"
                  : "No matching events"
              }
              emptyDescription={
                events.length === 0
                  ? "Create an incident or change an incident status to build your audit trail."
                  : "Try clearing your search or filter criteria."
              }
            />
          ) : (
            <div className="activity-groups">
              {grouped.map((group) => (
                <section className="activity-group" key={group.label}>
                  <div className="activity-group-header">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{group.label}</span>
                    <span className="pill-count">{group.items.length}</span>
                  </div>
                  <ActivityTimeline events={group.items} />
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
