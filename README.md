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
| 1 | _Pending_ | | | | |
| 2 | _Pending_ | | | | |
| 3 | _Pending_ | | | | |
