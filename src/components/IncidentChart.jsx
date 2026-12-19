import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { PieChart as PieIcon, BarChart3 } from "lucide-react";
import { STATES, PRIORITIES } from "../services/api.js";

const STATUS_COLORS = {
  Open: "#f59e0b",
  Investigating: "#3b82f6",
  Resolved: "#10b981",
};

const PRIORITY_COLORS = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#0ea5e9",
  Low: "#64748b",
};

function ChartTooltip({ active, payload, label, dark }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  const color = item.payload?.color || item.color;
  const name = label || item.name;
  return (
    <div className={`chart-tooltip ${dark ? "dark" : ""}`}>
      <div className="chart-tooltip-title">
        <span className="dot" style={{ background: color }} />
        <span>{name}</span>
      </div>
      <div className="chart-tooltip-value">
        <strong>{item.value}</strong>{" "}
        <span>{item.value === 1 ? "incident" : "incidents"}</span>
      </div>
    </div>
  );
}

export default function IncidentChart({
  incidents = [],
  dark = false,
  onSelectStatus,
  onSelectPriority,
}) {
  const statusData = useMemo(
    () =>
      STATES.map((status) => ({
        name: status,
        value: incidents.filter((i) => i.status === status).length,
        color: STATUS_COLORS[status],
      })),
    [incidents],
  );

  const nonZeroStatusData = useMemo(
    () => statusData.filter((d) => d.value > 0),
    [statusData],
  );

  const priorityData = useMemo(
    () =>
      PRIORITIES.map((priority) => ({
        name: priority,
        value: incidents.filter((i) => i.priority === priority).length,
        color: PRIORITY_COLORS[priority],
      })),
    [incidents],
  );

  const axisColor = dark ? "#94a3b8" : "#64748b";
  const gridColor = dark ? "#1f2d47" : "#e2e8f0";
  const total = incidents.length;

  return (
    <div className="charts-grid">
      <div className="card chart-card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Incident Status Breakdown</h2>
            <p className="card-subtitle">
              Distribution across Open, Investigating, and Resolved
            </p>
          </div>
          <span className="card-header-icon" aria-hidden="true">
            <PieIcon size={18} />
          </span>
        </div>

        {total === 0 ? (
          <div className="chart-empty">
            <div className="empty-icon-ring">
              <PieIcon size={22} />
            </div>
            <strong>No incident data yet</strong>
            <span>Log an incident to see live status distribution.</span>
          </div>
        ) : (
          <div className="donut-layout">
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={nonZeroStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={nonZeroStatusData.length > 1 ? 3 : 0}
                    strokeWidth={0}
                    onClick={(entry) => {
                      const name = entry?.payload?.name || entry?.name;
                      if (name && onSelectStatus) onSelectStatus(name);
                    }}
                    style={{ cursor: onSelectStatus ? "pointer" : "default" }}
                  >
                    {nonZeroStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip dark={dark} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>{total}</strong>
                <span>{total === 1 ? "Incident" : "Incidents"}</span>
              </div>
            </div>

            <div className="chart-legend">
              {statusData.map((entry) => {
                const pct =
                  total > 0 ? Math.round((entry.value / total) * 100) : 0;
                return (
                  <button
                    key={entry.name}
                    type="button"
                    className="legend-row"
                    onClick={() =>
                      onSelectStatus && onSelectStatus(entry.name)
                    }
                  >
                    <span className="legend-left">
                      <span
                        className="dot"
                        style={{ background: entry.color }}
                      />
                      <span className="legend-name">{entry.name}</span>
                    </span>
                    <span className="legend-right">
                      <strong>{entry.value}</strong>
                      <span className="legend-pct">{pct}%</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="card chart-card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Priority Distribution</h2>
            <p className="card-subtitle">
              Click any bar to filter incidents by severity
            </p>
          </div>
          <span className="card-header-icon" aria-hidden="true">
            <BarChart3 size={18} />
          </span>
        </div>

        {total === 0 ? (
          <div className="chart-empty">
            <div className="empty-icon-ring">
              <BarChart3 size={22} />
            </div>
            <strong>No priority metrics yet</strong>
            <span>Priority counts appear automatically as incidents are logged.</span>
          </div>
        ) : (
          <div className="bar-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={priorityData}
                margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridColor}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12, fontWeight: 500 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <Tooltip
                  cursor={{
                    fill: dark
                      ? "rgba(148, 163, 184, 0.08)"
                      : "rgba(15, 23, 42, 0.04)",
                  }}
                  content={<ChartTooltip dark={dark} />}
                />
                <Bar
                  dataKey="value"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={56}
                  onClick={(entry) => {
                    const name = entry?.payload?.name || entry?.name;
                    if (name && onSelectPriority) onSelectPriority(name);
                  }}
                  style={{ cursor: onSelectPriority ? "pointer" : "default" }}
                >
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
