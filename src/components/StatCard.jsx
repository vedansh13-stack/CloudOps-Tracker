import React from "react";

export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "indigo",
  onClick,
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={`stat-card stat-${tone} ${onClick ? "stat-clickable" : ""}`}
      onClick={onClick}
    >
      <div className="stat-card-header">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon" aria-hidden="true">
            <Icon size={18} strokeWidth={2} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {sublabel && <div className="stat-sublabel">{sublabel}</div>}
    </Tag>
  );
}
