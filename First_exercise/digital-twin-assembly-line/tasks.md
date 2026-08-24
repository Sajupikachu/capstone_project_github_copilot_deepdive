# TASKS.md

# Digital Twin Assembly-Line Simulation
## MVP Execution Roadmap: 6 Development Steps

---

# Step 1: Project Foundation and Domain Setup

## Goal
Establish the project structure, development environment, and domain models.

## Tasks

### 1.1 Initialize Project
- Create a React and TypeScript project using Vite.
- Configure ESLint and Prettier.
- Verify that the application starts successfully.

### 1.2 Install Dependencies
- Recharts
- Lucide React
- Testing dependencies

### 1.3 Create Folder Structure

```text
src/
├── components/
├── services/
├── models/
├── data/
├── hooks/
├── utils/
├── types/
└── tests/
```

### 1.4 Create Domain Models
Create TypeScript interfaces for:
- Station
- AssemblyLine
- SimulationScenario
- SimulationResult
- KPI
- Recommendation

### 1.5 Create Sample Data
Create a default assembly line containing:
- Onboard
- Assembly
- Inspection
- Packaging

## Deliverables
- Application runs successfully.
- Domain models are created.
- Sample data is available.
- Project structure is ready.

---

# Step 2: Build the Simulation Engine

## Goal
Create the core business logic that powers the digital twin.

## Tasks

### 2.1 Effective Time Calculation

```text
Effective Time = Shift Time × Availability × (1 - Downtime)
```

### 2.2 Station Capacity Calculation

```text
Station Capacity = Effective Time in Seconds ÷ Cycle Time
```

### 2.3 Bottleneck Detection
Identify the station or stations with the minimum effective capacity.

### 2.4 Throughput Calculation

```text
Line Throughput = Minimum Station Capacity
```

### 2.5 Completed Output Calculation

```text
Completed Output = Floor(Line Throughput ÷ Batch Size) × Batch Size
```

### 2.6 KPI Calculation
Generate:
- Line throughput
- Completed output
- Throughput per hour
- Station utilization
- Production loss
- Bottleneck details

### 2.7 Unit Testing
Validate:
- Normal operating case
- 100% downtime
- 0% availability
- Invalid cycle time
- Tied bottlenecks
- Small and large batch sizes

## Deliverables
- Simulation engine is complete.
- KPI calculations are complete.
- Unit tests pass.

---

# Step 3: Build the Configuration Dashboard

## Goal
Create the user interface for configuring and running simulations.

## Tasks

### 3.1 Dashboard Layout
Create:
- Header
- Main content area
- Configuration section
- Results section

### 3.2 Global Configuration
Add fields for:
- Assembly-line name
- Shift duration in minutes
- Batch size in units

### 3.3 Station Editor
For each station, provide fields for:
- Station name
- Cycle time in seconds
- Downtime percentage
- Availability percentage

Allow users to:
- Add stations
- Remove stations
- Reorder stations
- Edit station values

### 3.4 User Actions
Add buttons for:
- Run Simulation
- Reset
- Load Sample
- Save Scenario

### 3.5 Input Validation
Prevent simulation when inputs contain:
- Empty mandatory values
- Negative values
- Zero cycle time
- Downtime outside 0% to 100%
- Availability outside 0% to 100%
- Fewer than two stations

## Deliverables
- Configuration UI is complete.
- Field-level validation works.
- Users can run a simulation from the dashboard.

---

# Step 4: Build the Results Dashboard and Visualizations

## Goal
Present simulation outputs and assembly-line status clearly.

## Tasks

### 4.1 KPI Cards
Display:
- Completed output
- Line capacity
- Throughput per hour
- Line utilization
- Production loss
- Bottleneck station

### 4.2 Assembly-Line Visualization
Display the stations in their production sequence.

```text
Onboard → Assembly → Inspection → Packaging
```

Each station should show:
- Cycle time
- Effective capacity
- Utilization
- Operating status

### 4.3 Status Highlighting
Use clear visual indicators:
- Green: normal
- Yellow: high utilization
- Red: bottleneck
- Grey: unavailable

### 4.4 Capacity Chart
Create a responsive bar chart showing station capacity.

### 4.5 Utilization Chart
Create a responsive chart showing station utilization.

### 4.6 Empty and Error States
Show meaningful messages when:
- No simulation has been run.
- Input validation fails.
- A station has no effective production time.

## Deliverables
- KPI dashboard is complete.
- Assembly-line visualization is complete.
- Charts update when the simulation changes.
- Bottlenecks are highlighted correctly.

---

# Step 5: Add Scenario Comparison and Recommendations

## Goal
Enable what-if analysis and generate improvement suggestions.

## Tasks

### 5.1 Scenario Management
Allow users to:
- Name a scenario
- Save a scenario
- Select saved scenarios
- Rename a scenario
- Delete a scenario

### 5.2 Baseline and Candidate Scenarios
Support selecting:
- One baseline scenario
- One improvement scenario

### 5.3 KPI Comparison
Compare:
- Completed output
- Throughput per hour
- Utilization
- Production loss
- Bottleneck station

### 5.4 Delta Calculation
Display:
- Absolute difference
- Percentage difference
- Improvement or deterioration status

### 5.5 Comparison Visualization
Create a table and chart comparing the selected scenarios.

### 5.6 Recommendation Engine
Generate deterministic recommendations, such as:

```text
If bottleneck utilization is above 90%, recommend reducing its cycle time.
```

```text
If station downtime is above 15%, recommend investigating maintenance losses.
```

```text
If station availability is low, recommend reviewing resource availability.
```

```text
If completed output is below potential capacity because of batch rounding, explain the batch-size effect separately.
```

### 5.7 Recommendation Prioritization
Rank recommendations by:
- Priority
- Affected station
- Estimated impact
- Dominant loss driver

## Deliverables
- Scenario management is functional.
- Baseline and candidate scenarios can be compared.
- KPI deltas are displayed correctly.
- Rule-based recommendations are generated and prioritized.

---

# Step 6: Testing, Polish, and Demo Preparation

## Goal
Prepare a stable, accurate, and presentation-ready MVP.

## Tasks

### 6.1 Functional Testing
Verify:
- Configuration flow
- Simulation accuracy
- Bottleneck identification
- KPI calculations
- Scenario saving and comparison
- Recommendation generation

### 6.2 Edge-Case Testing
Test:
- Zero downtime
- 100% downtime
- Zero availability
- Equal station capacities
- Very small batch size
- Batch size larger than capacity
- Invalid values
- Missing result state

### 6.3 Manual Calculation Validation
Create hand-calculated fixtures and confirm that:
- Effective time is correct.
- Capacity is correct.
- Bottleneck is correct.
- Completed output is correctly rounded to full batches.
- Production loss is explained correctly.

### 6.4 UI Polish
Improve:
- Layout
- Colors
- Responsiveness
- Accessibility
- Labels and units
- Loading, success, empty, and error states

### 6.5 Demo Dataset
Prepare:
- A baseline scenario with a clear bottleneck.
- An improved scenario with reduced cycle time or downtime.
- A repeatable comparison showing measurable improvement.

### 6.6 GitHub Copilot Evidence
Capture:
- Prompts used
- Code generated
- Suggestions accepted
- Suggestions modified or rejected
- Tests generated
- Time saved
- Challenges encountered
- Learning takeaways

### 6.7 Final Verification
Run:
- Unit tests
- TypeScript validation
- Linting
- Production build
- Complete five-minute demo rehearsal

## Deliverables
- End-to-end MVP is complete.
- Calculation results are validated.
- Production build succeeds without TypeScript errors.
- Demo flow is repeatable within five minutes.
- GitHub Copilot contribution is documented.

---

# MVP Definition of Done

- A user can configure an assembly line with at least three stations.
- A user can run a deterministic simulation.
- Throughput and completed output are calculated correctly.
- The correct bottleneck is identified and highlighted.
- KPI cards and charts update dynamically.
- Invalid inputs cannot produce misleading results.
- Baseline and improvement scenarios can be saved and compared.
- Recommendations identify the dominant constraint or loss driver.
- Core calculations are covered by manually verified unit tests.
- The production build completes without TypeScript errors.
- The full demo can be completed within five minutes.
- GitHub Copilot's impact on development is clearly demonstrated.

---

# Step 7: Build the Backend Service

## Goal
Add a lightweight backend that centralizes simulation execution, scenario persistence, and recommendations while preserving the existing frontend workflow.

## Recommended Technology

- Node.js with TypeScript
- Express for the HTTP API
- Zod for request validation
- Vitest and Supertest for automated tests
- In-memory persistence for the MVP, with a repository interface ready for a database later

## Tasks

### 7.1 Backend Project Setup
- Create a `server/` or `backend/` workspace within the project.
- Add development, test, lint, and production start scripts.
- Configure TypeScript for the backend.
- Add environment configuration for the API port and frontend origin.
- Add a health-check endpoint: `GET /api/health`.

### 7.2 Shared Domain Contracts
- Reuse or extract the Station, AssemblyLine, SimulationScenario, SimulationResult, KPI, and Recommendation types.
- Keep the simulation formulas in one authoritative service to avoid frontend/backend calculation drift.
- Define typed API request and response contracts.

### 7.3 Scenario API
Implement the following endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/scenarios` | List saved scenarios. |
| `POST` | `/api/scenarios` | Validate and save a scenario. |
| `GET` | `/api/scenarios/:id` | Retrieve one scenario and its result. |
| `PUT` | `/api/scenarios/:id` | Rename or update a scenario. |
| `DELETE` | `/api/scenarios/:id` | Delete a scenario. |
| `POST` | `/api/simulations` | Run a simulation for a submitted scenario. |

### 7.4 Request Validation and Error Handling
- Validate station count, names, cycle times, downtime, availability, shift duration, and batch size at the API boundary.
- Return consistent JSON errors with HTTP status, error code, message, and field details.
- Reject malformed JSON and unsupported methods with clear responses.
- Prevent invalid or partial scenarios from being stored.
- Do not expose stack traces or internal implementation details to clients.

### 7.5 Persistence Layer
- Implement an in-memory scenario repository for the demo.
- Generate stable IDs and timestamps on the server.
- Store immutable input snapshots with their simulation results.
- Keep repository methods behind an interface so SQLite or PostgreSQL can be added later.
- Document that in-memory data is lost when the server restarts.

### 7.6 Frontend Integration
- Add a frontend API client under `src/services/`.
- Replace local scenario save, load, rename, and delete operations with API calls.
- Run simulations through `POST /api/simulations`.
- Add loading, success, network-error, and retry states.
- Configure the Vite development proxy or a documented backend URL.
- Keep a local fallback only if explicitly enabled for offline demos.

### 7.7 Backend Testing
Test:
- Health-check response.
- Valid simulation request and expected throughput.
- Invalid cycle time, downtime, availability, batch size, and station count.
- Scenario create, list, retrieve, update, and delete flows.
- Missing scenario and malformed request responses.
- Repository behavior and server restart data-loss limitation.
- Recommendation output for bottleneck, downtime, availability, and batch rounding.

### 7.8 Security and Reliability Basics
- Restrict CORS to configured frontend origins.
- Apply a request body size limit.
- Avoid logging scenario payloads if they may contain operationally sensitive data.
- Handle uncaught request errors through one error middleware.
- Keep simulation execution deterministic and bounded by a station-count limit.

### 7.9 Documentation and Demo
- Document backend setup, environment variables, API endpoints, and run commands.
- Add an API example for creating and simulating a scenario.
- Update the architecture diagram to include the backend and repository.
- Rehearse the frontend and backend running together.

## Deliverables

- Backend service runs independently with a health-check endpoint.
- Scenarios can be created, retrieved, renamed, and deleted through the API.
- Simulations and recommendations are generated by the backend service.
- Frontend can use the backend for scenario and simulation operations.
- API validation and error responses are tested.
- Backend tests pass without TypeScript errors.
- Setup and integration instructions are documented.

## Step 7 Definition of Done

- `GET /api/health` returns a successful response.
- A valid scenario can be simulated through the API.
- Invalid inputs return useful `4xx` responses and do not reach the simulation engine.
- Scenario CRUD works across server requests.
- Frontend and backend run together using documented commands.
- Backend and frontend tests, linting, and production builds pass.
