# CloudOps Tracker

CloudOps Tracker is a full-stack MERN operations dashboard for managing cloud service inventory and tracking incident lifecycles from creation to resolution.

---

## Project Overview & Problem Statement

When cloud services degrade (for example, checkout latency spikes or elevated database connections), small operations teams often lose context across chat threads and spreadsheets—making it difficult to see which resource is affected, who owns the investigation, how severe the issue is, and when its status changed.

**CloudOps Tracker** solves this by providing a private, authenticated workspace backed by MongoDB Atlas where an operator can:
- Maintain a structured inventory of cloud resources (`name`, `type`, `region`).
- Log prioritized incidents (`Critical`, `High`, `Medium`, `Low`) linked to specific resources with assigned owners.
- Transition incidents atomically through `Open` → `Investigating` → `Resolved` while preserving a timestamped audit history.
- Monitor real-time operational counts, charts, and activity feeds derived strictly from persisted database records.

---

## Features & Functionality

- **Authentication & Private Workspaces**: Email/password registration and login using `scrypt` password hashing with random per-user salts, `timingSafeEqual` verification, and HTTP-only session cookies (`sid`, `sameSite: "strict"`, 24-hour expiry).
- **Dashboard Analytics**: Real-time KPI cards (`Total Resources`, `Active Incidents`, `Critical Incidents`, `Resolved Incidents`), an interactive **Incident Status Donut Chart**, a **Priority Distribution Bar Chart**, a recent incidents table with inline status controls, and a recent activity timeline. Clicking chart slices, bars, or KPI cards navigates to filtered incidents.
- **Resource Inventory**: Create, edit, search, and filter cloud resources by region, view active/total incident counts and health status per resource, jump straight to logging an incident, and delete unused resources via a custom confirmation dialog. Resources with incident history are protected from deletion.
- **Incident Management**: Search by title/resource/assignee/priority, filter via status tabs and priority/status dropdowns, log new incidents, update statuses inline (`PATCH`), and expand any row to inspect its timestamped status history.
- **Activity History**: Full audit timeline built from MongoDB `incident.history` arrays, grouped chronologically by date (`Today`, `Yesterday`, formatted dates) with search, status, and priority filters.
- **Enterprise UI/UX**: Collapsible dark navy sidebar (with mobile slide-out drawer), responsive tables, light and dark themes persisted in `localStorage`, toast notifications, loading animations, ESC-dismissible modals, and tailored empty states.

---

## Technology Stack

| Layer | Technology | Version (`package.json`) |
| --- | --- | --- |
| Frontend UI | React / React DOM | `^19.3.1` |
| Icons | `lucide-react` | `^1.94.0` |
| Charts | Recharts | `^3.11.3` |
| Bundler | esbuild | `^0.28.2` |
| Backend API | Express | `^5.3.0` |
| Database | MongoDB Node.js Driver (MongoDB Atlas / local) | `^6.22.0` |
| Testing | Node.js built-in test runner (`node --test`) | Built into Node.js |
| Formatting | Prettier (`devDependency`) | `^3.10.3` |
| Auth & Security | Node.js `crypto` (`scrypt`, `timingSafeEqual`, `randomBytes`) | Built into Node.js |

---

## Application Architecture

```mermaid
flowchart LR
  User["Browser Client (React SPA)"]
  Bundle["public/app.js + public/style.css"]
  Express["Express 5 Server (server.js)"]
  Auth["Session Middleware (HTTP-only sid cookie)"]
  Mongo[("MongoDB Atlas / Local MongoDB")]

  User -->|"Loads shell & assets"| Bundle
  Bundle -->|"Bundled from client.jsx + src/"| Express
  User -->|"JSON fetch /api/*"| Express
  Express -->|"scrypt / register / login"| Mongo
  Express --> Auth
  Auth -->|"Authenticated CRUD & PATCH"| Mongo
  Mongo -->|"Embedded incidents + history"| Express
  Express -->|"Authoritative GET /api/resources"| User
```

### Data Model & Design Decisions

- **`users` collection**: Unique index on `email`; stores `salt`, `hash`, active `session` token, and `expires` timestamp.
- **`resources` collection**: Compound unique index on `{ owner: 1, name: 1 }`; stores `name`, `type`, `region`, `owner`, and an embedded `incidents` array.
- **Embedded Incidents**: Each incident embeds its own `_id`, `title`, `assignee`, `priority`, `status`, `created` date, and `history` array (`[{ status, at }]`). Embedding allows `PATCH /api/incidents/:key` to update the status and append history atomically in a single MongoDB `updateOne` call.
- **Authoritative Reads**: After every successful write (`POST`, `PUT`, `PATCH`, `DELETE`), the frontend re-fetches `GET /api/resources` so KPI cards, charts, tables, and the activity timeline always reflect persisted database state.

---

## Folder Structure

```text
cloudops/
├── .env.example                 # Placeholder environment configuration
├── .gitignore                   # Excludes .env, node_modules/, public/app.js, .DS_Store
├── README.md                    # Project documentation
├── api.test.js                  # Node integration test suite (temporary DB per run)
├── client.jsx                   # esbuild entry point & main App shell
├── server.js                    # Express API, auth middleware, MongoDB integration
├── package.json                 # Dependencies and scripts
├── package-lock.json            # Pinned dependency lockfile
├── docs/
│   └── dashboard.png            # Initial v1 dashboard screenshot
├── public/
│   ├── index.html               # HTML shell
│   ├── style.css                # Responsive light/dark theme stylesheet
│   └── app.js                   # Generated bundle (gitignored)
└── src/
    ├── services/
    │   └── api.js               # Fetch wrapper, constants, and data/date helpers
    ├── components/
    │   ├── ActivityTimeline.jsx # Reusable incident status audit timeline
    │   ├── IncidentChart.jsx    # Recharts donut & priority bar charts
    │   ├── Navbar.jsx           # Sticky top bar, theme toggle, quick actions
    │   ├── Sidebar.jsx          # Collapsible dark navy navigation sidebar
    │   └── StatCard.jsx         # Dashboard KPI metric card
    └── pages/
        ├── Activity.jsx         # Date-grouped searchable activity log
        ├── Dashboard.jsx        # Overview KPIs, charts, recent table & feed
        ├── Incidents.jsx        # Filterable incident table + expandable history
        └── Resources.jsx        # Resource inventory CRUD table & filters
```

---

## Installation Instructions

### Prerequisites

- Node.js (local environment verified with `v26.12.1`; `README` originally targeted Node.js `24.12+`)
- npm (`11.20.0` locally)
- MongoDB Atlas cluster **or** a local MongoDB instance (e.g., via Docker)

### Setup

```sh
git clone <your-repo-url>
cd cloudops
cp .env.example .env
npm ci
```

Update `.env` with your MongoDB connection string (see below). Never commit `.env`.

---

## MongoDB Atlas Configuration

`.env.example` contains placeholder values only:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/cloudops
```

1. In MongoDB Atlas, create a cluster and database user with read/write access to your target database.
2. Under **Network Access**, allow your development machine's IP address.
3. Copy the connection string into `.env` as `MONGODB_URI`, replacing `USERNAME`, `PASSWORD`, and `CLUSTER_HOST` and specifying the database name (for example `/cloudops`).
4. Optional environment variables read by `server.js`:
   - `PORT` — HTTP port to bind on `127.0.0.1` (defaults to `3000`).
   - `NODE_ENV` — When set to `production`, session cookies are marked `Secure`.
   - `TEST_MONGODB_URI` — Used only by `api.test.js` (defaults to `mongodb://127.0.0.1:27017`).

If `MONGODB_URI` is not set, `server.js` falls back to `mongodb://127.0.0.1:27017/cloudops`.

### Optional Local MongoDB via Docker

```sh
docker run -d --name cloudops-mongo -p 127.0.0.1:27017:27017 -v cloudops-data:/data/db mongo:7
```

---

## Build & Execution Commands

```sh
npm run build   # Bundle & minify client.jsx -> public/app.js via esbuild
npm start       # Start Express server (loads .env if present via Node flag)
npm test        # Run integration tests (requires local MongoDB or TEST_MONGODB_URI)
```

Once `npm start` prints `CloudOps ready`, open `http://127.0.0.1:3000`.

- Rebuild with `npm run build` after modifying `client.jsx` or files in `src/`.
- Refresh the browser after editing `public/style.css`.
- Restart `npm start` after editing `server.js`.

---

## API Documentation

All non-`GET` requests to `/api/*` require `Content-Type: application/json` and a JSON body (e.g., `{}` when no fields are needed), or the server returns `415 JSON required`. All `/api/*` responses send `Cache-Control: no-store`.

| Method & Path | Auth | Request Body | Success Response | Common Error Codes |
| --- | --- | --- | --- | --- |
| `POST /api/register` | Public | `{ "email": string, "password": string }` (8–128 chars) | `200` `{ "email": string }` + sets `sid` cookie | `400` validation, `409` duplicate email |
| `POST /api/login` | Public | `{ "email": string, "password": string }` | `200` `{ "email": string }` + sets `sid` cookie | `400` validation, `401` invalid credentials |
| `POST /api/logout` | Cookie | `{}` | `200` `{}` + clears `sid` cookie | `401` unauthenticated |
| `GET /api/resources` | Cookie | — | `200` `{ "email": string, "resources": Resource[] }` | `401` unauthenticated |
| `POST /api/resources` | Cookie | `{ "name", "type", "region" }` (1–80 chars each) | `201` `{ "_id": string }` | `400` validation, `409` duplicate name |
| `PUT /api/resources/:resourceId` | Cookie | `{ "name", "type", "region" }` (1–80 chars each) | `200` `{}` | `400` invalid ID/body, `404` not found, `409` duplicate name |
| `DELETE /api/resources/:resourceId` | Cookie | `{}` | `200` `{}` (only if `incidents.length === 0`) | `400` invalid ID, `409` unavailable or has incident history |
| `POST /api/resources/:key/incidents` | Cookie | `{ "title" (1–140), "assignee" (1–80), "priority": "Critical" \| "High" \| "Medium" \| "Low" }` | `201` created incident object with initial `Open` history | `400` validation, `404` resource not found |
| `PATCH /api/incidents/:key` | Cookie | `{ "status": "Open" \| "Investigating" \| "Resolved" }` | `200` `{}` (updates status and appends history atomically) | `400` validation, `404` incident not found |

---

## Application Screenshots

> **Note:** The only screenshot currently committed in the repository is `docs/dashboard.png`, captured from the initial v1 interface prior to the modular sidebar and Recharts dashboard redesign. Replace or add screenshots after capturing the redesigned views locally if desired.

![Initial v1 CloudOps Dashboard screenshot](docs/dashboard.png)

---

## Testing & Debugging

### Automated Tests (`api.test.js`)

The integration test suite covers the full private resource and incident lifecycle using Node's test runner and an isolated temporary database (`cloudops_test_<ObjectId>`) that is dropped in teardown:
- Rejects unauthenticated access (`401`).
- Registers account, rejects duplicate registration (`409`).
- Validates empty resource names (`400`), creates resource (`201`), rejects duplicates (`409`), updates resource (`200`).
- Rejects invalid incident priority (`400`), logs incident (`201`), protects resource with incident history from deletion (`409`).
- Verifies cross-account isolation with a second account (`[]` resources, `404` on patching another user's incident).
- Logs out (`200`), verifies `401`, logs back in, patches incident to `Resolved` (`200`), verifies persisted history `["Open", "Resolved"]`.
- Creates and deletes an unused resource (`200`).

### Actual Verification Results (Current Session)

- **`npm run build`**: Passed (`public/app.js 741.1kb`, built in `105ms`).
- **`npm test`**: Could not complete in this session because no local MongoDB server was running on `127.0.0.1:27017` (`MongoServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017`). Tests were intentionally not pointed at the production Atlas database in `.env`.
- **Live Server Check**: `npm start` connected to MongoDB Atlas (`CloudOps ready`). Verified via `curl` against `http://127.0.0.1:3000`:
  - `GET /` → `200`
  - `GET /style.css` → `200`
  - `GET /app.js` → `200`
  - `GET /api/resources` → `401` (`{"error":"Please sign in again"}`)
  - `POST /api/login` (without JSON `Content-Type`) → `415`
- **Automated Browser Check**: Not completed because Chrome remote debugging was not enabled (`DevToolsActivePort` missing). Visual inspection of the redesigned UI should be done directly in a browser at `http://127.0.0.1:3000`.

### Common Troubleshooting

- **MongoDB connection failure**: Check that MongoDB is running locally (Docker) or that `MONGODB_URI` in `.env` and Atlas IP allowlist settings are valid.
- **Port 3000 already in use**: Run `PORT=3001 npm start` and open `http://127.0.0.1:3001`.
- **Blank page or stale UI**: Run `npm run build` from the project root and hard-refresh the browser.
- **Unexpected sign-out**: Logging in from another session overwrites the stored `session` token; sessions expire after 24 hours.

---

## Known Limitations

- Single-user private workspaces only (no shared team RBAC or multi-user collaboration).
- Manual cloud inventory only (no live AWS/GCP/Azure API polling).
- Assignees are free-text strings rather than user accounts.
- All user resources and embedded incidents are loaded in a single `GET /api/resources` response without pagination (suitable for small/demo datasets, not large-scale production inventories).
- No password reset flow, email/Slack alert notifications, or login rate limiting.
- Single active session token per user account (signing in elsewhere invalidates the prior session).
- `docs/dashboard.png` reflects the initial v1 UI, not the redesigned modular dashboard.

---

## Future Enhancements

- Separate paginated `incidents` and `activity_events` collections for large-scale workloads.
- Multi-user teams with role-based access control (Admin / Operator / Viewer) and assignable team members.
- Optional cloud provider integrations (AWS CloudWatch / EC2 / RDS sync) and webhook alerting (Slack, email, PagerDuty).
- Exportable incident reports (CSV / JSON) and resolution-time (MTTR) metrics derived from real history timestamps.
- Login rate limiting, multi-session support, CSRF hardening beyond `SameSite=Strict`, and password recovery.
- Automated frontend component and end-to-end (Playwright) tests plus CI pipeline.

---

## AI Development Experience

Different AI tools contributed to distinct stages of this project:

| Tool | Contributions |
| --- | --- |
| **OpenAI Codex** | Assisted with the initial full-stack MERN implementation (`server.js`, initial `client.jsx`, `api.test.js`, `public/index.html`, initial `public/style.css`, and initial documentation). |
| **CodeZero** | Application architecture analysis; code quality review and refactoring recommendations; dashboard redesign planning and dependency setup (`lucide-react` and `recharts`). |
| **Antigravity** | Implemented the modular frontend redesign (`src/services/api.js`, `src/components/*`, `src/pages/*`, updated `client.jsx`, `public/style.css`, `public/index.html`); reviewed the codebase and fixed two functional bugs (Recharts v3 bar-click payload reading in `src/components/IncidentChart.jsx` and stale region filter reset on resource deletion in `src/pages/Resources.jsx`); verified git hygiene and `.env` exclusion; ran `npm run build` and HTTP smoke checks; attempted `npm test` (reported `ECONNREFUSED` without local MongoDB); wrote this finalized `README.md`. |

### Independent Verification Notes

- `npm run build`, `git ls-files` / git history secret checks, and `curl` smoke checks against the running Express + Atlas server were executed directly in this session.
- `npm test` requires a running MongoDB test instance (`127.0.0.1:27017` or `TEST_MONGODB_URI`) and should be run by the reviewer/developer before submission.
- Manual visual walkthrough of the redesigned authenticated views (Dashboard charts, Resources CRUD, Incidents history drawer, Activity log, dark/light theme, mobile sidebar) should be verified directly in a browser before final submission.
