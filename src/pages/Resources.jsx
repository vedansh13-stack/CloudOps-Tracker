import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Server,
  Globe,
  Pencil,
  Trash2,
  AlertTriangle,
  Layers,
  FilterX,
  CheckCircle2,
} from "lucide-react";

export default function Resources({
  resources = [],
  busy = false,
  onAddResource,
  onEditResource,
  onDeleteResource,
  onNewIncident,
}) {
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("All regions");

  const regions = useMemo(() => {
    const unique = Array.from(new Set(resources.map((r) => r.region))).sort();
    return ["All regions", ...unique];
  }, [resources]);

  useEffect(() => {
    if (!regions.includes(regionFilter)) {
      setRegionFilter("All regions");
    }
  }, [regions, regionFilter]);

  const metrics = useMemo(() => {
    const withActive = resources.filter((r) =>
      (r.incidents || []).some((i) => i.status !== "Resolved"),
    ).length;
    const removable = resources.filter(
      (r) => !(r.incidents && r.incidents.length),
    ).length;
    return {
      total: resources.length,
      regions: Math.max(0, regions.length - 1),
      withActive,
      removable,
    };
  }, [resources, regions]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      if (regionFilter !== "All regions" && r.region !== regionFilter) {
        return false;
      }
      if (!q) return true;
      return [r.name, r.type, r.region].join(" ").toLowerCase().includes(q);
    });
  }, [resources, query, regionFilter]);

  const hasFilters = query.trim() !== "" || regionFilter !== "All regions";

  function clearFilters() {
    setQuery("");
    setRegionFilter("All regions");
  }

  return (
    <div className="page">
      <div className="mini-stats-row">
        <div className="mini-stat">
          <span className="mini-stat-icon tone-navy" aria-hidden="true">
            <Server size={16} />
          </span>
          <div>
            <span className="mini-stat-label">Total Resources</span>
            <strong className="mini-stat-value">{metrics.total}</strong>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-icon tone-indigo" aria-hidden="true">
            <Globe size={16} />
          </span>
          <div>
            <span className="mini-stat-label">Regions</span>
            <strong className="mini-stat-value">{metrics.regions}</strong>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-icon tone-amber" aria-hidden="true">
            <AlertTriangle size={16} />
          </span>
          <div>
            <span className="mini-stat-label">With Active Incidents</span>
            <strong className="mini-stat-value">{metrics.withActive}</strong>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-icon tone-emerald" aria-hidden="true">
            <CheckCircle2 size={16} />
          </span>
          <div>
            <span className="mini-stat-label">Unused (Removable)</span>
            <strong className="mini-stat-value">{metrics.removable}</strong>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-field">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, service type, or region..."
              aria-label="Search resources"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="toolbar-controls">
            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
            >
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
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
              onClick={onAddResource}
            >
              <Plus size={16} />
              Add resource
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-ring">
              <Layers size={24} />
            </div>
            <h3>
              {resources.length === 0
                ? "No cloud resources yet"
                : "No matching resources"}
            </h3>
            <p>
              {resources.length === 0
                ? "Add your first cloud service (such as an API, database, or EC2 instance) to begin tracking incidents."
                : "Try adjusting your search query or region filter."}
            </p>
            {resources.length === 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onAddResource}
              >
                <Plus size={16} />
                Add first resource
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
            <table className="data-table">
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Service Type</th>
                  <th>Region</th>
                  <th>Incidents</th>
                  <th>Health</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const totalInc = (r.incidents || []).length;
                  const activeInc = (r.incidents || []).filter(
                    (i) => i.status !== "Resolved",
                  ).length;
                  const hasCritical = (r.incidents || []).some(
                    (i) => i.status !== "Resolved" && i.priority === "Critical",
                  );

                  return (
                    <tr key={r._id}>
                      <td>
                        <div className="resource-cell">
                          <span className="resource-avatar" aria-hidden="true">
                            <Server size={16} />
                          </span>
                          <div>
                            <div className="cell-primary">{r.name}</div>
                            <div className="cell-secondary">
                              {totalInc === 0
                                ? "No incident history"
                                : `${totalInc} total ${
                                    totalInc === 1 ? "incident" : "incidents"
                                  }`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="service-badge">{r.type}</span>
                      </td>
                      <td>
                        <span className="region-cell">
                          <Globe size={13} aria-hidden="true" />
                          {r.region}
                        </span>
                      </td>
                      <td>
                        <div className="incident-count-cell">
                          <strong className={activeInc > 0 ? "text-amber" : ""}>
                            {activeInc} active
                          </strong>
                          <span className="cell-secondary">
                            {totalInc} logged
                          </span>
                        </div>
                      </td>
                      <td>
                        {hasCritical ? (
                          <span className="health-pill health-critical">
                            <span className="dot" />
                            Critical
                          </span>
                        ) : activeInc > 0 ? (
                          <span className="health-pill health-warning">
                            <span className="dot" />
                            Attention
                          </span>
                        ) : (
                          <span className="health-pill health-ok">
                            <span className="dot" />
                            Clear
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Log incident for this resource"
                            aria-label={`Log incident for ${r.name}`}
                            onClick={() => onNewIncident(r._id)}
                          >
                            <AlertTriangle size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit resource"
                            aria-label={`Edit ${r.name}`}
                            onClick={() => onEditResource(r)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            disabled={busy || totalInc > 0}
                            title={
                              totalInc > 0
                                ? "Only resources with no incident history can be removed"
                                : "Delete resource"
                            }
                            aria-label={`Delete ${r.name}`}
                            onClick={() => onDeleteResource(r)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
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
