# OpsPulse – DevOps Service, Deployment & Incident Tracker

A full-stack MERN app that helps small engineering teams answer three questions: **what is running, what shipped, and what is broken?** It also tracks cloud spend per provider, so cost, scale and reliability are visible in one place.

## The problem
Growing teams run services across AWS / Azure / GCP, deploy several times a day and lose track of which service is healthy, which release broke it and what the cloud bill looks like. OpsPulse is one lightweight dashboard for that.

## Features
- **Service registry** – name, environment, cloud provider, owner, monthly cost.
- **Deployment log** – record each release (success / failed / rolled-back).
- **Incident management** – severity (low → critical) and lifecycle (open → investigating → resolved).
- **Derived health (core business rule)** – a service's status is computed, never typed in:
  open critical incident → `down`; open high/medium incident → `degraded`; latest deploy failed → `degraded`; otherwise `healthy`.
- **Dashboard** – service health, cost by provider, 30-day deployment success rate, MTTR (mean time to resolve), open incidents.
- **Validation & error handling** – schema validation, whitelisted fields, ID checks, 400/404/409 responses with field-level messages, friendly UI errors.

## Tech stack
MongoDB + Mongoose · Express 5 · React 18 (Vite) · Node.js · Jest + Supertest + mongodb-memory-server · Helmet, CORS, Morgan

## Architecture
```
React (Vite)  ──/api proxy──▶  Express routes ─▶ controllers ─▶ Mongoose models ─▶ MongoDB
                                   │                  └─ utils/serviceStatus.js (health rule)
                                   └─ middleware/errorHandler.js (one place for all errors)
```
```
server/src  config-free entry (index.js) · app.js · routes/ · controllers/ · models/ · middleware/ · utils/
server/tests  API integration tests
client/src  App.jsx · components/ (Dashboard, Services, Deployments, Incidents, ui) · hooks/useApi.js · api.js
```

### API
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/services` | list (`?environment=`, `?status=`) / create |
| GET/PUT/DELETE | `/api/services/:id` | read / update / delete (cascades) |
| GET/POST | `/api/deployments` | list (`?service=`) / log deployment |
| DELETE | `/api/deployments/:id` | delete |
| GET/POST | `/api/incidents` | list (`?status=&severity=&service=`) / report |
| PUT/DELETE | `/api/incidents/:id` | update status etc. / delete |
| GET | `/api/stats` | dashboard aggregates |
| GET | `/api/health` | liveness check |

## Setup
Requires Node 18+ and MongoDB (local, or a free MongoDB Atlas URI).

```bash
git clone https://github.com/itsdivvy/opspulse.git && cd opspulse

# Backend
cd server && npm install
cp .env.example .env        # edit MONGO_URI if needed
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd client && npm install
npm run dev                 # http://localhost:5173
```

## Tests
```bash
cd server && npm test
```
Covers validation, duplicate handling, bad/unknown IDs, mass-assignment protection, cascade delete, the derived-health rule and the stats aggregation. Uses an in-memory MongoDB, so no setup needed.

## Known limitations
- No authentication / multi-user support.
- Lists are capped at 200 records and not paginated.
- Cost is entered manually, not pulled from cloud billing APIs.
- No frontend tests yet (manual testing of each workflow only).

## Screenshots

### Dashboard
![OpsPulse Dashboard](docs/screenshots/dashboard.png)

### Services
![OpsPulse Services](docs/screenshots/services.png)

### Deployments
![OpsPulse Deployments](docs/screenshots/deployments.png)

### Incidents
![OpsPulse Incidents](docs/screenshots/incidents.png)

## AI development experience – Code0
| # | Task | What I asked Code0 | How it helped | What I verified myself | Outcome |
|---|---|---|---|---|---|
| 1 | Project scaffolding | "Set up an Express 5 + Mongoose backend with app.js separated from index.js so Supertest can import the app without starting the server." | Suggested the routes/ -> controllers/ -> models/ layout and a separate app.js export, which made the integration tests easy to write. | Ran npm run dev, hit /api/health, and confirmed the server doesn't start when app.js is imported in tests. | Accepted with small changes (renamed folders) |
| 2 | Derived health rule | "Write a serviceStatus.js util: open critical incident -> down; open high/medium -> degraded; latest deploy failed -> degraded; else healthy." | Produced the first version of the function with clear rule precedence and suggested a single query for open incidents instead of one per service. | Wrote Jest cases for every branch, including a resolved critical incident (should be healthy) and a failed deploy followed by a successful one. | Accepted after fixing a bug where resolved incidents were still counted |
| 3 | Validation & error handling | "Add a central errorHandler.js that returns 400 with field-level messages for Mongoose validation errors, 404 for unknown IDs and 409 for duplicate keys." | Mapped ValidationError, CastError and error code 11000 to the right status codes and a consistent JSON shape. | Tested with invalid ObjectIds, missing fields and duplicate service names in Postman and Supertest. | Accepted |
| 4 | Mass-assignment protection | "How do I stop clients from setting fields like status or createdAt through POST/PUT?" | Suggested whitelisting fields in each controller and ignoring everything else. | Sent requests with status: "healthy" and confirmed the stored status is still computed. Added a test for this. | Accepted |
| 5 | Stats aggregation | "Write a Mongo aggregation for cost by provider, 30-day deployment success rate, and MTTR for resolved incidents." | Gave a $group pipeline for cost and a $dateDiff-based MTTR calculation. | Compared results against hand-calculated values from seed data. Found the success rate divided by zero with no deployments and handled it. | Partly modified (edge cases fixed manually) |
| 6 | Cascade delete | "When a service is deleted, remove its deployments and incidents too." | Suggested a deleteOne hook in the model, then recommended explicit deletes in the controller as clearer. | Confirmed in the database that no orphaned records remain after deleting a service, and added a test. | Accepted (used the controller approach) |
