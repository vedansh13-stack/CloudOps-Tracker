import React from "react";
import {
  AlertCircle,
  SearchCheck,
  CheckCircle2,
  Clock,
  Server,
  User,
  ArrowRight,
  History,
} from "lucide-react";
import { formatDateTime, formatRelativeTime } from "../services/api.js";

const STATUS_META = {
  Open: { icon: AlertCircle, cls: "tone-open" },
  Investigating: { icon: SearchCheck, cls: "tone-investigating" },
  Resolved: { icon: CheckCircle2, cls: "tone-resolved" },
};

export default function ActivityTimeline({
  events = [],
  compact = false,
  emptyTitle = "No activity recorded yet",
  emptyDescription = "Status updates and new incidents will appear here automatically.",
}) {
  if (!events.length) {
    return (
      <div className="empty-state compact-empty">
        <div className="empty-icon-ring">
          <History size={22} />
        </div>
        <h3>{emptyTitle}</h3>
        <p>{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className={`timeline ${compact ? "timeline-compact" : ""}`}>
      {events.map((ev) => {
        const meta = STATUS_META[ev.status] || STATUS_META.Open;
        const Icon = meta.icon;
        return (
          <div className="timeline-item" key={ev.id}>
            <div className="timeline-rail">
              <span className={`timeline-dot ${meta.cls}`} aria-hidden="true">
                <Icon size={14} strokeWidth={2.2} />
              </span>
              <span className="timeline-line" aria-hidden="true" />
            </div>

            <div className="timeline-content">
              <div className="timeline-top">
                <div className="timeline-headline">
                  <strong className="timeline-title">{ev.title}</strong>
                  {ev.isInitial ? (
                    <span className="timeline-action-text">
                      logged as <span className={`status-pill status-${ev.status}`}>{ev.status}</span>
                    </span>
                  ) : (
                    <span className="timeline-action-text">
                      {ev.previousStatus && (
                        <>
                          <span className="muted-inline">{ev.previousStatus}</span>
                          <ArrowRight size={12} className="inline-arrow" aria-hidden="true" />
                        </>
                      )}
                      <span className={`status-pill status-${ev.status}`}>
                        {ev.status}
                      </span>
                    </span>
                  )}
                </div>

                <span
                  className="timeline-time"
                  title={formatDateTime(ev.at)}
                >
                  <Clock size={12} aria-hidden="true" />
                  {formatRelativeTime(ev.at)}
                </span>
              </div>

              <div className="timeline-meta">
                <span className="meta-chip">
                  <Server size={12} aria-hidden="true" />
                  {ev.resource}
                </span>
                <span className="meta-chip">
                  <User size={12} aria-hidden="true" />
                  {ev.assignee}
                </span>
                <span className={`priority-pill priority-${ev.priority}`}>
                  {ev.priority}
                </span>
                {!compact && (
                  <span className="timeline-exact">{formatDateTime(ev.at)}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
