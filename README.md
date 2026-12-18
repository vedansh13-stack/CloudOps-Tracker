# CloudOps Tracker

A personal operations dashboard for tracking cloud resources and incident handovers. When checkout becomes slow, an operator can record the affected API, its priority and the person investigating, then review when the incident was resolved.

![Dashboard with sample incidents](docs/dashboard.png)

## 1. Run locally

Install Node.js 24.12+ (24.x), npm and Docker Desktop. Start Docker Desktop. From the folder containing package.json, run these commands in Terminal.

```sh
node -v
npm -v
docker info
docker run -d --name cloudops-mongo -p 127.0.0.1:27017:27017 -v cloudops-data:/data/db mongo:7
cp .env.example .env
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:3000 after “CloudOps ready”. Keep the terminal running. No AWS credentials are needed. If MongoDB already listens locally on 27017, skip the Docker command. For Atlas, put a connection URI including the database name in .env as MONGODB_URI. Keep credentials private. Tests use local MongoDB by default, even when the application uses Atlas.

On subsequent runs use `docker start cloudops-mongo` if stopped, then `npm start`. Stop Node with Control+C and MongoDB with `docker stop cloudops-mongo`. The volume retains the records. Rebuild after JSX edits, refresh after CSS edits and restart Node after server edits.

## 2. Try the main workflow

1. Create an account with a fictional email and a unique password of 8–128 characters.
2. Add payments-api, service EC2, region ap-south-1. Edit its name. Try a duplicate and expect an error.
3. Select Incidents → New incident. Enter Checkout timeouts, select your resource, assign a name and choose Critical. Save. Active and Critical active should both increase by one.
4. Change Open to Investigating, then Resolved. Expand the title to see the timestamped history. Refresh to confirm persistence.
5. Click the Resolved bar, search for checkout, then clear the search and reset All statuses. Summary counts cover the whole account.
6. Add and delete an unused resource. Resources with history are protected. Sign out and back in. A second account should see an empty workspace.

## 3. Understand the implementation

| File | Responsibility |
| --- | --- |
| client.jsx | React forms, fetch requests, search, status filters, charts, theme and history |
| public/index.html and public/style.css | Page shell and responsive layout |
| server.js | Express routes, validation, authentication, MongoDB operations and static hosting |
| api.test.js | Node integration test using a temporary database |
| package-lock.json | Pinned dependency tree for npm ci |

The esbuild command bundles React into public/app.js. Express serves both the frontend and API. A successful write triggers a fresh GET so counts reflect persisted data. The server derives the owner from an HTTP-only session cookie. Passwords use scrypt with a random salt.

| Method and path | Result |
| --- | --- |
| POST /api/register, /api/login, /api/logout | Create account, start session or revoke it |
| GET /api/resources | Current user's resources with embedded incidents |
| POST /api/resources | Create a resource with name, type and region |
| PUT /api/resources/:id | Replace the three editable fields |
| DELETE /api/resources/:id | Remove only an unused resource |
| POST /api/resources/:id/incidents | Append title, assignee, priority and initial Open history |
| PATCH /api/incidents/:id | Set status and append history in one MongoDB update |

The unique owner/name index prevents duplicate resource names within an account. Embedding incidents lets MongoDB update status and history atomically. A large installation would need separate paginated incident and event collections.

## 4. Testing and troubleshooting

Run `npm test` with MongoDB running. The suite starts Express on a temporary port, creates a randomly named test database, checks HTTP responses and persisted data, then drops that test database. To use a separate test server set TEST_MONGODB_URI in the shell with permission to create and drop temporary databases. Use a development instance.

- Connection failure — check docker ps, the MongoDB port and .env. Never commit .env.
- Container name in use — start the existing cloudops-mongo container.
- Blank page — rerun npm run build from the project root and reload.
- Port 3000 busy — run PORT=3001 npm start and use port 3001.
- Unexpected sign-out — signing in elsewhere replaces the previous session. Sessions expire after 24 hours.

## 5. Limitations

Manual inventory only. Assignees are text labels. There is no AWS polling, shared team access, alert delivery or password recovery. History is retained. This local demo loads all records for the user. Public hosting would require additional controls including HTTPS, login rate limits and operational monitoring.

## 6. AI development experience

OpenAI Codex assisted with the initial implementation, documentation and testing. Code0 activities are pending. Replace the entries below with actual work before submitting.

| Task | How Code0 helped | Independent check | Outcome and commit |
| --- | --- | --- | --- |
| Pending | | | |
| Pending | | | |
| Pending | | | |
