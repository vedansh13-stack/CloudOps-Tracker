import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
const states = ["Open", "Investigating", "Resolved"],
  priorities = ["Critical", "High", "Medium", "Low"];
async function request(path, method = "GET", body) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(result.error), { status: res.status });
  return result;
}
function Input({ name, label, value, type = "text", maxLength = 80 }) {
  return (
    <label>
      {label}
      <input
        required
        {...{ name, type, maxLength }}
        defaultValue={value}
        minLength={type === "password" ? 8 : 1}
      />
    </label>
  );
}
function Options({ values }) {
  return values.map((v) => <option key={v}>{v}</option>);
}
function App() {
  const [user, setUser] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [register, setRegister] = useState(false),
    [page, setPage] = useState("Incidents"),
    [edit, setEdit] = useState(null),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All statuses"),
    [dark, setDark] = useState(false);
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      if (action) await action();
      setEdit(null);
      setUser(await request("resources"));
    } catch (e) {
      if (e.status === 401) {
        setUser(null);
        setEdit(null);
      }
      if (action || e.status !== 401) setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  function submit(e, callback) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(() => callback(data));
  }
  const resources = user?.resources || [],
    incidents = resources
      .flatMap((r) => r.incidents.map((i) => ({ ...i, resource: r.name })))
      .sort((a, b) => b.created.localeCompare(a.created));
  const active = incidents.filter((i) => i.status !== "Resolved");
  const isIncident = page === "Incidents";
  const rows = (isIncident ? incidents : resources).filter(
    (r) =>
      (!isIncident || filter === "All statuses" || r.status === filter) &&
      [r.name, r.region, r.type, r.title, r.resource, r.assignee, r.priority]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function navigate(p) {
    setPage(p);
    setQuery("");
    setFilter("All statuses");
    setError("");
  }
  const alert = error && <p role="alert">{error}</p>;
  return (
    <div className={dark ? "dark" : ""}>
      <header>
        <nav>
          <strong>
            <b>◈</b> CloudOps
          </strong>
          {user && (
            <>
              <small>{user.email}</small>
              <button
                disabled={busy}
                onClick={() =>
                  run(() => request("logout", "POST", {})).then(() => {
                    navigate("Incidents");
                    setRegister(false);
                  })
                }
              >
                Sign out
              </button>
            </>
          )}
          <button aria-label="Toggle theme" onClick={() => setDark(!dark)}>
            ◐
          </button>
        </nav>
      </header>
      {!user ? (
        <form
          className="login"
          onSubmit={(e) =>
            submit(e, (d) =>
              request(register ? "register" : "login", "POST", d),
            )
          }
        >
          <small>OPERATIONS WORKSPACE</small>
          <h1>{register ? "Create account" : "Sign in"}</h1>
          <Input name="email" label="Email" type="email" maxLength={160} />
          <Input
            name="password"
            label="Password (8–128 characters)"
            type="password"
            maxLength={128}
          />
          {alert}
          <button className="primary" disabled={busy}>
            {register ? "Register" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "Back to sign in" : "Create account"}
          </button>
        </form>
      ) : (
        <main>
          <small>WORKSPACE / OVERVIEW</small>
          <h1>Operations overview</h1>
          <section>
            {[
              ["Resources", resources.length],
              ["Active incidents", active.length],
              [
                "Critical active",
                active.filter((i) => i.priority === "Critical").length,
              ],
              ["Resolved", incidents.length - active.length],
            ].map(([label, n]) => (
              <article key={label}>
                {label}
                <strong>{n}</strong>
              </article>
            ))}
          </section>
          {incidents.length > 0 && (
            <aside>
              {states.map((s) => {
                const count = incidents.filter((i) => i.status === s).length;
                return (
                  <button
                    key={s}
                    onClick={() => {
                      navigate("Incidents");
                      setFilter(s);
                    }}
                  >
                    {s} · {count}
                    <div>
                      <div
                        className={s}
                        style={{
                          width: (100 * count) / incidents.length + "%",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </aside>
          )}
          <div className="bar">
            {["Incidents", "Resources"].map((p) => (
              <button
                key={p}
                aria-pressed={p === page}
                onClick={() => navigate(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="primary"
              onClick={() =>
                setEdit({ incident: isIncident && resources.length > 0 })
              }
            >
              {isIncident && resources.length
                ? "+ New incident"
                : "+ Add resource"}
            </button>
          </div>
          <div className="panel">
            <div className="bar">
              <input
                type="search"
                placeholder="Search records…"
                aria-label="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {isIncident && (
                <select
                  aria-label="Filter status"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <Options values={["All statuses", ...states]} />
                </select>
              )}
            </div>
            {!edit && alert}
            {!rows.length && (
              <p>
                {!resources.length
                  ? "Add your first resource to start tracking incidents."
                  : !incidents.length && isIncident
                    ? "No incidents yet. Use New incident to log one."
                    : "No matching records."}
              </p>
            )}
            {rows.map((r) =>
              isIncident ? (
                <div className="row" key={r._id}>
                  <details>
                    <summary>{r.title}</summary>
                    {r.history.map((h, j) => (
                      <small key={j}>
                        {h.status} · {new Date(h.at).toLocaleString()}
                      </small>
                    ))}
                  </details>
                  <span>{r.resource}</span>
                  <span>{r.assignee}</span>
                  <em className={r.priority}>{r.priority}</em>
                  <select
                    aria-label={"Status of " + r.title}
                    disabled={busy}
                    value={r.status}
                    onChange={(e) =>
                      run(() =>
                        request("incidents/" + r._id, "PATCH", {
                          status: e.target.value,
                        }),
                      )
                    }
                  >
                    <Options values={states} />
                  </select>
                </div>
              ) : (
                <div className="row" key={r._id}>
                  <strong>{r.name}</strong>
                  <span>{r.type}</span>
                  <span>{r.region}</span>
                  <button onClick={() => setEdit(r)}>Edit</button>
                  <button
                    disabled={busy || !!r.incidents.length}
                    title="Only unused resources can be removed"
                    onClick={() =>
                      confirm("Delete " + r.name + "?") &&
                      run(() => request("resources/" + r._id, "DELETE", {}))
                    }
                  >
                    Delete
                  </button>
                </div>
              ),
            )}
          </div>
          {edit && (
            <div className="overlay">
              <form
                onSubmit={(e) =>
                  submit(e, (d) => {
                    navigate(edit.incident ? "Incidents" : "Resources");
                    return edit.incident
                      ? request(
                          "resources/" + d.resource + "/incidents",
                          "POST",
                          d,
                        )
                      : request(
                          edit._id ? "resources/" + edit._id : "resources",
                          edit._id ? "PUT" : "POST",
                          d,
                        );
                  })
                }
              >
                <h2>
                  {edit.incident
                    ? "New incident"
                    : edit._id
                      ? "Edit resource"
                      : "Add resource"}
                </h2>
                {edit.incident ? (
                  <>
                    <Input
                      name="title"
                      label="Incident title"
                      maxLength={140}
                    />
                    <label>
                      Resource
                      <select name="resource">
                        {resources.map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input name="assignee" label="Assigned to" />
                    <label>
                      Priority
                      <select name="priority" defaultValue="Medium">
                        <Options values={priorities} />
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    <Input
                      name="name"
                      label="Resource name"
                      value={edit.name}
                    />
                    <Input
                      name="type"
                      label="Service (e.g. EC2)"
                      value={edit.type}
                    />
                    <Input name="region" label="Region" value={edit.region} />
                  </>
                )}
                {alert}
                <button className="primary" disabled={busy}>
                  Save
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEdit(null);
                    setError("");
                  }}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
