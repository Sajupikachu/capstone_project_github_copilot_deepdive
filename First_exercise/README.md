# Digital Twin Assembly-Line Simulation

A browser-based digital twin for estimating assembly-line throughput, identifying bottlenecks, comparing operating scenarios, and generating rule-based improvement recommendations.

## Features

- Configure shift duration, batch size, and multiple stations.
- Edit cycle time, downtime, and availability for each station.
- Run deterministic simulations through the backend API.
- View completed output, capacity, throughput rate, utilization, and production loss.
- Identify bottleneck and unavailable stations.
- Compare saved baseline and improvement scenarios.
- Receive prioritized recommendations for cycle time, downtime, availability, and batch rounding.
- Click a recommendation arrow to scroll to and highlight its affected station.

## Technology

- React and TypeScript
- Vite
- Express and Node.js
- SQLite via `better-sqlite3`
- Zod request validation
- Recharts visualizations
- Vitest and Supertest
- Playwright

## Project Structure

```text
digital-twin-assembly-line/
├── instructions/           # Product, backend, testing, and workflow notes
├── code/
│   ├── frontend/
│   │   ├── src/             # React application and shared simulation services
│   │   ├── public/          # Static frontend assets
│   │   └── index.html       # Vite entry document
│   └── backend/             # Express API and SQLite repository
└── testing/
	├── tests/e2e/          # Playwright browser tests and helpers
	└── results/             # Generated unit and browser test results
```

## Setup

From the repository workspace:

```bash
cd digital-twin-assembly-line
npm install
```

Install Playwright browsers for E2E testing:

```bash
npx playwright install --with-deps chromium firefox webkit
```

## Run Locally

Start the backend in one terminal:

```bash
npm run server
```

Start the frontend in a second terminal:

```bash
npm run dev -- --host 0.0.0.0
```

Open `http://localhost:5173/`. Vite proxies `/api` requests to the backend at `http://localhost:3001`.

The backend uses `scenarios.db` by default. Configure `PORT`, `DATABASE_PATH`, and `FRONTEND_ORIGIN` with environment variables when needed.

## API

- `GET /api/health` - service health check
- `GET /api/scenarios` - list saved scenarios
- `POST /api/scenarios` - validate and save a scenario
- `GET /api/scenarios/:id` - retrieve a scenario
- `PUT /api/scenarios/:id` - rename a scenario
- `DELETE /api/scenarios/:id` - delete a scenario
- `POST /api/simulations` - run a simulation

See [BACKEND.md](digital-twin-assembly-line/instructions/BACKEND.md) for request examples and error response details.

## Testing

Run unit and API tests:

```bash
npm test
```

Run the Playwright suite across Chromium, Firefox, WebKit, and mobile Chrome:

```bash
npm run test:e2e
```

Run quality checks and production builds:

```bash
npm run lint
npm run build
```

The Playwright run writes detailed results to `testing/results/test-report.txt`, including each unit/API and browser test case. Passing browser tests also include screenshot and video paths under `testing/results/artifacts/`. These generated files are ignored by Git.

## Simulation Model

The engine calculates effective production time using availability and downtime, then derives each station's capacity. Line throughput is constrained by the station with the lowest effective capacity. Completed output is rounded down to complete batches.

The model is intentionally deterministic and excludes PLC/MES integrations, stochastic variation, buffers, scrap, rework, parallel routing, and labor constraints. See [MANUAL_VALIDATION.md](digital-twin-assembly-line/instructions/MANUAL_VALIDATION.md) for hand-calculated fixtures.

## Documentation

- [Product plan](PLAN.md)
- [Execution roadmap](digital-twin-assembly-line/instructions/tasks.md)
- [Backend guide](digital-twin-assembly-line/instructions/BACKEND.md)
- [Testing instructions](digital-twin-assembly-line/instructions/TESTING_INSTRUCTIONS.md)
- [Manual validation](digital-twin-assembly-line/instructions/MANUAL_VALIDATION.md)
- [Copilot evidence](digital-twin-assembly-line/instructions/COPILOT_EVIDENCE.md)
