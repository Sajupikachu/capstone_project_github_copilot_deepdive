# Digital Twin Assembly-Line Simulation

## Implementation Status

The MVP is implemented through Step 7. The application includes a React/Vite frontend, a TypeScript/Express backend, deterministic simulation and recommendation services, SQLite scenario persistence, responsive visualizations, API-backed scenario management, and a Playwright happy-path test.

Verified commands:

- `npm test`: 16 unit and API tests pass.
- `npm run test:e2e`: 1 browser test passes.
- `npm run lint`: passes.
- `npm run build`: frontend and backend builds pass.

## Project Overview

### Problem Statement
Manufacturing teams need a fast way to estimate assembly-line throughput when cycle times, downtime, batch sizes, shift duration, and station availability change. Spreadsheet-based analysis is slow, difficult to compare, and often hides the station that limits output.

### Business Objective
Deliver a usable digital-twin MVP that models a simplified assembly line, calculates expected output and losses, identifies bottlenecks, and helps users compare operating scenarios during planning or improvement discussions.

### Target Users
- **Manufacturing Supervisor:** evaluates daily capacity and the effect of downtime or station availability.
- **Production Planner:** tests production scenarios against shift and batch requirements.
- **Operations Manager:** compares improvement options and prioritizes actions using KPIs.

### Key Value Proposition
A single, transparent simulation view turns a small set of operational inputs into explainable throughput, utilization, bottleneck, loss, and recommendation insights within seconds.

## MVP Scope

### In Scope
- Configure one assembly line with a user-defined sequence of multiple stations.
- Enter station name, cycle time, downtime percentage, and availability.
- Enter global batch size and shift duration.
- Run a deterministic simulation in the browser.
- Calculate throughput, capacity, utilization, production loss, and basic efficiency KPIs.
- Identify the primary bottleneck and rank stations by constraint severity.
- Save named scenarios through the backend using SQLite persistence.
- Compare two or more scenarios in a table and chart.
- Generate rule-based recommendations.
- Provide validation messages for invalid or unsafe inputs.
- Present results through a dashboard and assembly-line visualization.

### Out of Scope
- Real-time PLC, MES, ERP, or IoT integration.
- Stochastic or discrete-event simulation, queues, buffers, WIP, scrap, rework, changeovers, or labor constraints.
- Multi-line plant modeling, routing alternatives, parallel stations, or product variants.
- Authentication, multi-user collaboration, cloud persistence, and production deployment operations.
- Financial costing, carbon reporting, predictive maintenance, and optimization algorithms.
- Historical data ingestion or statistical calibration against a live line.

### Future Enhancements
- Probabilistic downtime and cycle-time variation with confidence intervals.
- Buffers, WIP, batch transfer logic, setup/changeover, scrap, and rework.
- Product mix, parallel resources, shifts, calendars, and labor skills.
- Import/export of scenarios and persistent storage.
- Actual-versus-simulated performance tracking and MES/IoT connectors.
- Optimization recommendations, sensitivity analysis, and what-if sweeps.

## User Stories

### Manufacturing Supervisor
- As a manufacturing supervisor, I want to configure station cycle times and downtime so that I can estimate expected shift output.
- As a manufacturing supervisor, I want the bottleneck and station utilization highlighted so that I know where to focus corrective action.
- As a manufacturing supervisor, I want validation and visible assumptions so that I can trust the result during a daily review.

### Production Planner
- As a production planner, I want to set batch size and shift duration so that I can test whether a plan can meet demand.
- As a production planner, I want to save and compare scenarios so that I can evaluate staffing, maintenance, or cycle-time alternatives.
- As a production planner, I want throughput and production loss KPIs so that I can communicate capacity risks clearly.

### Operations Manager
- As an operations manager, I want a concise KPI dashboard so that I can assess line performance quickly.
- As an operations manager, I want ranked recommendations tied to measurable losses so that I can prioritize improvement work.
- As an operations manager, I want to compare baseline and improvement scenarios so that I can support investment and operating decisions.

## Functional Requirements

1. **Assembly-line configuration:** Users can create, edit, reorder, and remove stations in a line.
2. **Multiple stations:** A scenario supports at least 2 stations and a practical MVP maximum of 20 stations.
3. **Cycle time input:** Each station accepts a positive cycle time in seconds per unit.
4. **Downtime input:** Each station accepts downtime from 0% through 100%.
5. **Station availability:** Each station accepts availability from 0% through 100%; default is 100%.
6. **Batch size input:** Users enter a positive integer batch size in units.
7. **Shift duration input:** Users enter a positive shift duration in minutes.
8. **Simulation:** Users can run a deterministic simulation from the active configuration.
9. **Throughput calculation:** The result shows expected units produced per shift and average units per hour.
10. **Bottleneck identification:** The result identifies the station with the lowest effective capacity and explains why.
11. **KPI generation:** The dashboard shows line capacity, throughput, utilization, effective production time, and production loss.
12. **Scenario comparison:** Users can name, save, select, and compare scenarios using KPI differences and charts.
13. **Recommendations:** The application generates prioritized, rule-based actions such as reducing the bottleneck cycle time or downtime.
14. **Input validation:** Invalid values prevent simulation and show actionable field-level feedback.

## Non-Functional Requirements

- **Usability:** A new user can configure and run a basic scenario without instructions; units and assumptions are always visible.
- **Performance:** A simulation of 20 stations completes in under 100 ms on a typical development laptop; the UI remains responsive.
- **Maintainability:** Domain calculations are isolated from React components, use typed interfaces, and have focused tests.
- **Extensibility:** The simulation engine accepts a scenario object so future queueing, scrap, or variability models can be added without redesigning the UI contract.
- **Reliability:** Identical inputs produce identical results; calculations handle boundary values without NaN, infinity, or silent negative output.

## Assumptions

- The line produces one unit at a time through stations in a fixed sequence.
- Every unit follows every station; there are no alternate routes or parallel resources.
- Cycle time is constant for a station during a shift.
- Downtime and unavailability are represented as independent time losses and are applied as percentages of scheduled time.
- A station's availability is an additional multiplier after downtime: effective time = shift time x (1 - downtime) x availability.
- The line is constrained by its slowest effective station capacity; upstream stations do not build inventory.
- Batch size is a planning quantity and caps the number of units considered for output; it does not introduce setup time.
- There is no scrap, rework, quality loss, starvation, blocking, or material shortage.
- Shift duration is scheduled time in minutes and excludes breaks unless represented as downtime.
- Capacity and throughput are reported as decimal estimates, while whole-unit output is rounded down for planned production.
- All scenario values are entered in one consistent unit system: seconds, minutes, percentages, and units.
- Recommendations are directional decision support, not an automatic production schedule.

## Domain Model

| Entity | Description | Key attributes |
|---|---|---|
| **Station** | A sequential work center in the line. | `id`, `name`, `sequence`, `cycleTimeSeconds`, `downtimePercent`, `availabilityPercent` |
| **Assembly Line** | Ordered collection of stations and global operating settings. | `id`, `name`, `stations`, `shiftDurationMinutes`, `batchSize` |
| **Simulation Scenario** | A named, reproducible input snapshot. | `id`, `name`, `lineConfiguration`, `createdAt`, `isBaseline` |
| **Simulation Result** | Output of running one scenario. | `scenarioId`, `stationResults`, `throughputUnits`, `lineCapacityUnits`, `bottleneckStationId`, `timestamp` |
| **KPI** | A labeled metric with value, unit, and optional comparison delta. | `name`, `value`, `unit`, `status`, `delta` |
| **Recommendation** | Rule-based improvement suggestion linked to a limiting factor. | `priority`, `title`, `reason`, `expectedImpact`, `stationId` |

## Business Rules

Let scheduled shift time be $T$ minutes, station cycle time be $C$ seconds per unit, downtime be $D$ as a decimal, and availability be $A$ as a decimal.

### Capacity Calculation
For station $i$:

$$
E_i = T \times (1 - D_i) \times A_i
$$

where $E_i$ is effective production time in minutes. Station capacity is:

$$
K_i = \frac{E_i \times 60}{C_i}
$$

Capacity is expressed as potential units per shift before the batch-size cap.

### Effective Production Time
Effective production time excludes modeled downtime and unavailable time. Values are bounded to $0 \leq E_i \leq T$.

### Throughput Calculation
The line's unconstrained throughput is the lowest station capacity:

$$
K_{line} = \min(K_i)
$$

Expected throughput is capped by batch size:

$$
Q = \min(K_{line}, B)
$$

where $B$ is batch size. Planned whole-unit output is $\lfloor Q \rfloor$.

### Bottleneck Identification
The bottleneck is the station with the minimum $K_i$. Ties are reported as co-bottlenecks, with the first station in sequence used as the primary display label.

### Utilization Calculation
For station $i$, modeled utilization against line throughput is:

$$
U_i = \frac{Q \times C_i}{E_i \times 60} \times 100
$$

If $E_i = 0$, utilization is 0% when throughput is zero and otherwise treated as an invalid configuration. Utilization is capped at 100% for display only, while the underlying ratio remains available for validation.

### Production Loss Calculation
Theoretical baseline capacity uses each station's cycle time with no downtime or unavailability. Line production loss is:

$$
L = \max(0, K_{baseline} - Q)
$$

The dashboard reports loss in units per shift and percentage of baseline capacity. Batch-size caps must be shown separately so a small batch is not incorrectly attributed to downtime.

## Application Architecture

Use a lightweight client-side architecture:

- **React:** component-based UI and local application state.
- **TypeScript:** typed domain contracts and calculation interfaces.
- **Vite:** fast development server and production build.
- **Recharts:** line/bar charts for KPI and scenario comparison views.
- **Simulation engine:** pure TypeScript functions under a domain/simulation module, independent of React.
- **State:** React state manages the active draft and result; the Express API and SQLite repository persist saved scenarios.
- **Backend:** Express endpoints validate requests with Zod, run simulations, and provide scenario CRUD operations.
- **API client:** The frontend calls `/api/simulations` and `/api/scenarios` through the Vite development proxy.

```mermaid
flowchart LR
    User[User] --> UI[React UI]
    UI --> State[Scenario State]
    State --> Engine[TypeScript Simulation Engine]
    Engine --> Result[Simulation Result]
    Result --> KPIs[KPI Cards]
    Result --> LineView[Assembly Line View]
    Result --> Charts[Recharts Visualizations]
    Result --> Rules[Recommendation Rules]
    State --> Compare[Scenario Comparison]
    Compare --> Charts
```

## UI Pages and Components

### Dashboard
The primary page combines active scenario controls, latest simulation status, KPI cards, bottleneck emphasis, and recommendations. It should make the answer to “how many units can we produce?” immediately visible.

### Configuration Panel
Editable line name, shift duration, batch size, and station rows. Each station row includes name, cycle time, downtime, availability, ordering controls, and removal. Validation is inline.

### Assembly Line Visualization
A horizontal or responsive sequence of station nodes showing cycle time, effective capacity, utilization, and bottleneck status. On narrow screens it becomes a vertical sequence.

### KPI Cards
Show throughput, line capacity, effective production time, bottleneck, utilization, and production loss with units, status colors, and scenario delta where applicable.

### Comparison View
A selectable baseline and candidate scenario are shown in a KPI table plus Recharts bar chart. Differences use absolute and percentage deltas and clearly identify the better result.

### Recommendation Panel
Displays the top three rule-based recommendations, priority, affected station, rationale, and modeled opportunity. Empty and no-improvement states are explicit.

## Data Flow

1. The user edits typed line and station fields in the configuration panel.
2. Input handlers normalize values and validation prevents unsupported ranges.
3. The active configuration is stored as a scenario draft in client state.
4. Selecting **Run Simulation** passes an immutable scenario snapshot to the pure simulation engine.
5. The engine calculates effective time, station capacities, line throughput, utilization, baseline capacity, and loss.
6. Result mapping produces KPI objects, bottleneck details, and rule-based recommendations.
7. React renders the result in cards, the station visualization, and Recharts.
8. Saving sends the scenario snapshot to the API, which validates, simulates, and persists it in SQLite.
9. On mount, the frontend hydrates saved scenarios from the API; rename and delete actions are also API-backed.
10. The comparison view calculates deltas from saved results without rerunning unrelated scenarios.

## Development Phases

1. **Project Setup:** Create Vite React TypeScript app, install Recharts, establish folders and scripts.
2. **Domain Models:** Define typed entities, validation limits, KPI contracts, and sample scenario data.
3. **Simulation Engine:** Implement pure calculations, bottleneck logic, loss rules, and recommendations.
4. **UI Development:** Build dashboard, configuration panel, validation, run/save actions, and KPI cards.
5. **Visualization:** Add responsive station visualization and Recharts capacity/utilization chart.
6. **Scenario Comparison:** Add scenario naming, selection, KPI deltas, comparison chart, and API persistence.
7. **Recommendations:** Implement and connect deterministic recommendation rules.
8. **Testing:** Test calculations, boundary cases, validation, and the primary user flow.
9. **Backend Integration:** Add Express routes, Zod validation, SQLite persistence, API client, and frontend proxy.
10. **Demo Preparation:** Seed a compelling baseline, prepare an improvement scenario, polish labels, and rehearse the five-minute flow.

## GitHub Copilot Usage Strategy

| Phase | Copilot use and example prompt | Productivity benefit | Validation |
|---|---|---|---|
| Project Setup | “Create a minimal Vite React TypeScript structure for a client-side manufacturing simulator.” | Quickly establishes conventions and scripts. | Run install, dev server, and production build. |
| Domain Models | “Define strict TypeScript interfaces for Station, AssemblyLine, Scenario, Result, KPI, and Recommendation.” | Reduces boilerplate and exposes contracts early. | Review types against this plan and compile. |
| Simulation Engine | “Implement pure functions for effective time, station capacity, bottleneck, throughput, and production loss using these formulas.” | Speeds repetitive calculation code. | Hand-calculate known scenarios and unit test edge cases. |
| UI Development | “Build a responsive configuration form with field-level validation for station and shift inputs.” | Accelerates component scaffolding. | Exercise invalid, boundary, and normal inputs in the browser. |
| Visualization | “Create a Recharts bar chart comparing station capacity and highlight the bottleneck.” | Produces chart wiring and formatting quickly. | Check labels, units, responsiveness, and bottleneck match. |
| Scenario Comparison | “Add local scenario state and compare two simulation results with absolute and percentage KPI deltas.” | Speeds state and table boilerplate. | Compare identical and materially different scenarios. |
| Recommendations | “Generate deterministic recommendations from downtime, cycle time, and utilization thresholds.” | Converts business rules into a testable first pass. | Review each rule with domain examples and test ordering. |
| Testing | “Generate focused tests for zero availability, 100% downtime, small batch, and tied bottlenecks.” | Broadens edge-case coverage rapidly. | Keep only tests whose expected values are manually verified. |
| Demo Preparation | “Review the dashboard for a five-minute manufacturing capacity demo and identify unclear labels or missing assumptions.” | Finds communication gaps before presentation. | Rehearse from reset state and verify repeatable results. |

Copilot output must be treated as a draft: provide the formulas and types in the prompt, ask for small changes, inspect generated code, and run tests/build after each meaningful slice.

## Testing Strategy

### Unit Tests
Test pure simulation functions for effective time, capacity, throughput, bottleneck selection, utilization, baseline capacity, loss, KPI formatting, and recommendation ranking.

### Business Logic Validation
Use hand-worked fixtures such as two stations with cycle times of 30 and 60 seconds, an eight-hour shift, zero downtime, full availability, and a batch of 1,000 units. Confirm the 60-second station constrains output and that a downtime improvement increases capacity predictably.

### Edge Cases
- Empty line and fewer than two stations.
- Zero or negative cycle time, shift, or batch size.
- 0% and 100% downtime.
- 0% and 100% availability.
- Batch size below and above line capacity.
- Equal-capacity bottlenecks.
- Very small and very large valid values.
- Rounding without negative, NaN, or infinite results.
- Scenario comparison with identical results and missing result state.

### Acceptance Criteria
- A user can configure at least three stations and run a result in under one minute.
- For a known fixture, throughput and bottleneck match hand calculations.
- Changing the limiting station's cycle time, downtime, or availability changes the result in the expected direction.
- Invalid input is visible and cannot produce a misleading result.
- A baseline and candidate scenario can be saved and compared.
- The recommendation names the dominant loss driver and affected station.
- The production build completes without TypeScript errors.

## Demo Script

1. **0:00-0:30, context:** State that the tool estimates shift output and exposes the constraint behind lost capacity.
2. **0:30-1:30, baseline:** Show a three-station line, an eight-hour shift, batch size 1,000, and realistic cycle times. Run the simulation and point out throughput, utilization, and bottleneck.
3. **1:30-2:30, diagnosis:** Open the station visualization and explain that the slowest effective station limits the line. Show downtime and production-loss KPIs.
4. **2:30-3:30, improvement scenario:** Reduce downtime or cycle time at the bottleneck, save the scenario, and run it. Highlight the increased throughput and changed loss.
5. **3:30-4:30, comparison:** Compare baseline and improvement in the table and chart. Explain the absolute and percentage gains.
6. **4:30-5:00, decision:** Read the prioritized recommendation, state the assumptions, and close with how live data or variability could be added later.

## Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Scope becomes too large. | Prioritize one dashboard, deterministic engine, SQLite API, and one comparison path; defer integrations. |
| Formula interpretation is challenged. | Show formulas and assumptions in the UI or a compact assumptions section; verify fixtures manually. |
| Results look precise despite simplified assumptions. | Label output as an estimate and distinguish modeled loss from batch-size cap. |
| Copilot generates incorrect business logic. | Supply explicit formulas, review every calculation, and require known-value tests. |
| Invalid inputs produce misleading KPIs. | Centralize validation, disable simulation on errors, and test boundary values. |
| Chart or layout fails on small screens. | Use responsive layout constraints and test desktop and mobile widths before demo. |
| SQLite file is unavailable or corrupted. | Keep the repository interface isolated, validate at the API boundary, and document the configured database path and backup strategy. |
| No real production data is available. | Use a documented representative fixture and clearly label it as sample data. |

## Success Metrics

- A user can configure and simulate a representative three-to-five-station line in under 60 seconds.
- Simulation response is under 100 ms for 20 stations on the target development laptop.
- At least 90% of core calculation branches are covered by focused unit tests.
- All documented acceptance criteria pass, including invalid-input and boundary tests.
- Throughput and bottleneck results match manually verified fixtures with no unexplained discrepancy.
- Users can identify the bottleneck and top recommendation within 10 seconds of viewing results.
- The demo completes end to end in five minutes with a repeatable baseline-to-improvement comparison.
- The production build completes successfully with no TypeScript errors.
