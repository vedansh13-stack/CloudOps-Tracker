export const STATES = ["Open", "Investigating", "Resolved"];
export const PRIORITIES = ["Critical", "High", "Medium", "Low"];

export async function request(path, method = "GET", body) {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (method !== "GET") {
    options.body = JSON.stringify(body ?? {});
  }
  const res = await fetch("/api/" + path, options);
  let result = {};
  try {
    result = await res.json();
  } catch {
    result = { error: "Unexpected server response" };
  }
  if (!res.ok) {
    throw Object.assign(new Error(result.error || "Request failed"), {
      status: res.status,
    });
  }
  return result;
}

export const api = {
  register: (data) => request("register", "POST", data),
  login: (data) => request("login", "POST", data),
  logout: () => request("logout", "POST", {}),
  getResources: () => request("resources"),
  createResource: (data) => request("resources", "POST", data),
  updateResource: (id, data) => request("resources/" + id, "PUT", data),
  deleteResource: (id) => request("resources/" + id, "DELETE", {}),
  createIncident: (resourceId, data) =>
    request("resources/" + resourceId + "/incidents", "POST", data),
  updateIncidentStatus: (incidentId, status) =>
    request("incidents/" + incidentId, "PATCH", { status }),
};

export function flattenIncidents(resources = []) {
  return resources
    .flatMap((r) =>
      (r.incidents || []).map((inc) => ({
        ...inc,
        resource: r.name,
        resourceId: r._id,
        resourceType: r.type,
        resourceRegion: r.region,
      })),
    )
    .sort((a, b) => new Date(b.created) - new Date(a.created));
}

export function buildActivityEvents(incidents = []) {
  const events = [];
  for (const inc of incidents) {
    const history = Array.isArray(inc.history) ? inc.history : [];
    history.forEach((entry, index) => {
      events.push({
        id: `${inc._id}-${index}-${entry.at}`,
        incidentId: inc._id,
        title: inc.title,
        resource: inc.resource,
        resourceRegion: inc.resourceRegion,
        assignee: inc.assignee,
        priority: inc.priority,
        status: entry.status,
        at: entry.at,
        isInitial: index === 0,
        previousStatus: index > 0 ? history[index - 1].status : null,
      });
    });
  }
  return events.sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function formatRelativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(email = "") {
  const local = email.split("@")[0] || "U";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}
