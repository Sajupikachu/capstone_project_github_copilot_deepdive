# Digital Twin Assembly-Line — Refactoring Instructions

> **11 refactors across three priority tiers.**
> P1 = do first (correctness / architecture); P2 = next sprint (UX / maintainability); P3 = nice-to-have.

---

## P1 — Do First

### R1 · Create `domain.ts` with exported interfaces

**Problem:** `src/models/domain.ts` compiles to `export {}` — it exports nothing. Every file re-declares or infers its own types, creating silent drift.

**Target:** A single authoritative `src/models/domain.ts` that every file imports from.

```ts
// src/models/domain.ts

export interface Station {
  id: string
  name: string
  sequence: number
  cycleTimeSeconds: number
  downtimePercent: number
  availabilityPercent: number
}

export interface AssemblyLine {
  id: string
  name: string
  shiftDurationMinutes: number
  batchSize: number
  stations: Station[]
}

export interface StationResult {
  stationId: string
  effectiveTimeMinutes: number
  capacityUnits: number
  utilizationPercent: number
  isBottleneck: boolean
}

export interface Kpi {
  name: string
  value: number | string
  unit: string
}

export interface Recommendation {
  priority: 'high' | 'medium' | 'low'
  title: string
  reason: string
  stationId?: string
  estimatedImpactUnits?: number
  dominantLossDriver: string
}

export interface SimulationResult {
  scenarioId: string
  stationResults: StationResult[]
  lineThroughputUnits: number
  completedOutputUnits: number
  throughputPerHour: number
  lineUtilizationPercent: number
  productionLossUnits: number
  bottleneckStationIds: string[]
  kpis: Kpi[]
  recommendations: Recommendation[]
}

export interface SimulationScenario {
  id: string
  name: string
  assemblyLine: AssemblyLine
  createdAt: string
  isBaseline: boolean
}

export interface SavedScenario extends SimulationScenario {
  result: SimulationResult
}
```

**Steps:**
1. Paste the above into `src/models/domain.ts`.
2. Run `npx tsc --noEmit` and fix any type errors that surface.
3. Delete any inline interface declarations that now duplicate the above.

---

### R2 · Route simulation through the API instead of direct import

**Problem:** `App.tsx` imports `simulateScenario` directly from `src/services/simulationEngine`. The Express `/api/simulations` endpoint exists but is never used. The architecture is split and confusing.

**Target:** The SPA calls `POST /api/simulations` for every simulation run. The engine lives on the server only.

```ts
// src/services/apiClient.ts  (replace existing stub)

const API = '/api'

export async function runSimulation(scenario: SimulationScenario): Promise<SimulationResult> {
  const res = await fetch(`${API}/simulations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenario }),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message ?? 'Simulation failed')
  }
  return res.json()
}

export async function saveScenario(scenario: SimulationScenario, name: string): Promise<SavedScenario> {
  const res = await fetch(`${API}/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, assemblyLine: scenario.assemblyLine, isBaseline: scenario.isBaseline }),
  })
  if (!res.ok) throw new Error('Save failed')
  return res.json()
}
```

```ts
// src/App.tsx  — replace the runSimulation handler

import { runSimulation as apiRunSimulation } from './services/apiClient'

const [loading, setLoading] = useState(false)

const runSimulation = async () => {
  setLoading(true)
  try {
    const nextResult = await apiRunSimulation(createScenario(cloneLine(line)))
    setResult(nextResult)
    setErrors({})
    setNotice('Simulation completed')
  } catch (error) {
    setResult(null)
    setErrors({ form: error instanceof Error ? error.message : 'Invalid configuration' })
  } finally {
    setLoading(false)
  }
}
```

**Steps:**
1. Implement `src/services/apiClient.ts` as above.
2. Replace the direct `simulateScenario` call in `App.tsx` with `apiRunSimulation`.
3. Add a `loading` boolean to disable the Run button while the request is in flight.
4. Remove the `import { simulateScenario }` line from `App.tsx`.

---

### R3 · Add SQLite persistence (drop-in repository swap)

**Problem:** `InMemoryScenarioRepository` loses all saved scenarios when the server restarts. Unacceptable for any real use.

**Target:** A `SQLiteScenarioRepository` that fulfils the existing `ScenarioRepository` interface.

```bash
npm install better-sqlite3
npm install --save-dev @types/better-sqlite3
```

```ts
// server/repositories/sqliteScenarioRepository.ts

import Database from 'better-sqlite3'
import type { SavedScenario } from '../../src/models/domain'
import type { ScenarioRepository } from './scenarioRepository'

export class SQLiteScenarioRepository implements ScenarioRepository {
  private db: Database.Database

  constructor(filePath = './scenarios.db') {
    this.db = new Database(filePath)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scenarios (
        id   TEXT PRIMARY KEY,
        data TEXT NOT NULL
      )
    `)
  }

  list(): SavedScenario[] {
    return (this.db.prepare('SELECT data FROM scenarios ORDER BY rowid').all() as { data: string }[])
      .map(r => JSON.parse(r.data) as SavedScenario)
  }

  save(scenario: SavedScenario): SavedScenario {
    this.db.prepare('INSERT OR REPLACE INTO scenarios VALUES (?, ?)').run(scenario.id, JSON.stringify(scenario))
    return scenario
  }

  getById(id: string): SavedScenario | undefined {
    const row = this.db.prepare('SELECT data FROM scenarios WHERE id = ?').get(id) as { data: string } | undefined
    return row ? JSON.parse(row.data) as SavedScenario : undefined
  }

  updateName(id: string, name: string): SavedScenario | undefined {
    const scenario = this.getById(id)
    if (!scenario) return undefined
    const updated = { ...scenario, name }
    this.save(updated)
    return updated
  }

  delete(id: string): boolean {
    const info = this.db.prepare('DELETE FROM scenarios WHERE id = ?').run(id)
    return info.changes > 0
  }
}
```

```ts
// server/index.ts  — swap the repository

import { SQLiteScenarioRepository } from './repositories/sqliteScenarioRepository'

const app = createApp(new SQLiteScenarioRepository())
```

**Steps:**
1. Install `better-sqlite3` and its types.
2. Create `server/repositories/sqliteScenarioRepository.ts` as above.
3. In `server/index.ts`, replace `new InMemoryScenarioRepository()` with `new SQLiteScenarioRepository()`.
4. Keep `InMemoryScenarioRepository` for tests (pass it explicitly in test setup).

---

## P2 — Next Sprint

### R4 · Replace `window.prompt()` with inline rename UI

**Problem:** `renameScenario()` in `App.tsx` uses `window.prompt()`, which is blocked in sandboxed iframes and is visually jarring.

**Target:** An inline editable input that appears in place of the scenario name when the user clicks Rename.

```tsx
// Inside ScenarioComparison.tsx (or extract to a ScenarioRow component)

function ScenarioRow({ scenario, onRename, onDelete }: {
  scenario: SavedScenario
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(scenario.name)

  const commit = () => {
    if (draft.trim()) onRename(scenario.id, draft.trim())
    setEditing(false)
  }

  return (
    <div className="saved-scenario">
      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false) }}
        />
      ) : (
        <span>{scenario.name}{scenario.isBaseline && <small> baseline</small>}</span>
      )}
      <div>
        <button type="button" className="icon-button" onClick={() => { setDraft(scenario.name); setEditing(true) }}
          aria-label={`Rename ${scenario.name}`}><Pencil size={14} /></button>
        <button type="button" className="icon-button danger" onClick={() => onDelete(scenario.id)}
          aria-label={`Delete ${scenario.name}`}><Trash2 size={14} /></button>
      </div>
    </div>
  )
}
```

**Steps:**
1. Create the `ScenarioRow` component above (or inline the state into the existing map).
2. Update `onRename` in `App.tsx` to accept `(id: string, name: string)` instead of a full `SavedScenario`.
3. Remove the `window.prompt()` call from `App.tsx`.

---

### R5 · Replace `Date.now()` IDs with `crypto.randomUUID()`

**Problem:** `station-${Date.now()}` and `scenario-${Date.now()}` can collide if triggered in the same millisecond.

**Target:** Use the platform-native `crypto.randomUUID()`.

```ts
// ConfigurationPanel.tsx — addStation()
const newStation: Station = {
  id: `station-${crypto.randomUUID()}`,
  // ...
}

// App.tsx — saveScenario()
const id = `scenario-${crypto.randomUUID()}`
```

**Steps:**
1. Find all `Date.now()` usages used for ID generation.
2. Replace with `crypto.randomUUID()` — available in all browsers and Node ≥ 14.17 with no import needed.

---

### R6 · Extract recommendation thresholds to named constants

**Problem:** `15` (downtime review threshold) and `90` (availability review threshold) are magic numbers buried inside `recommendationEngine.ts`.

**Target:** Named, exported constants that can be documented and potentially surfaced in the UI.

```ts
// src/services/constants.ts

/** Stations with downtime above this percent trigger a maintenance review recommendation. */
export const DOWNTIME_REVIEW_THRESHOLD_PCT = 15

/** Stations with availability below this percent trigger a resource availability recommendation. */
export const AVAILABILITY_REVIEW_THRESHOLD_PCT = 90
```

```ts
// src/services/recommendationEngine.ts

import { DOWNTIME_REVIEW_THRESHOLD_PCT, AVAILABILITY_REVIEW_THRESHOLD_PCT } from './constants'

line.stations
  .filter(s => s.downtimePercent > DOWNTIME_REVIEW_THRESHOLD_PCT)
  // ...

line.stations
  .filter(s => s.availabilityPercent < AVAILABILITY_REVIEW_THRESHOLD_PCT)
  // ...
```

**Steps:**
1. Create `src/services/constants.ts` with the two exports above.
2. Import and use them in `recommendationEngine.ts`.
3. Optionally display these thresholds as read-only notes in the ConfigurationPanel station fields.

---

### R7 · Connect the SPA to the API for scenario persistence

**Problem:** `apiClient.js` exists as a stub but is never called. Saved scenarios live only in React state and are lost on page refresh.

**Target:** `saveScenario` and `deleteScenario` in `App.tsx` call the corresponding API endpoints. On mount, `GET /api/scenarios` re-hydrates the scenario list.

```ts
// src/App.tsx — load scenarios on mount

useEffect(() => {
  fetch('/api/scenarios')
    .then(r => r.json())
    .then((data: SavedScenario[]) => {
      setSavedScenarios(data)
      const baseline = data.find(s => s.isBaseline)
      if (baseline) setBaselineId(baseline.id)
    })
    .catch(() => {/* silently ignore if server is not running */})
}, [])
```

**Steps:**
1. Add the `useEffect` above to load saved scenarios on mount.
2. Wire `saveScenario` to `POST /api/scenarios` (see R2's `apiClient.ts`).
3. Wire `deleteScenario` to `DELETE /api/scenarios/:id`.
4. Wire `renameScenario` (from R4) to `PUT /api/scenarios/:id`.

---

### R8 · Extract sub-components from `ScenarioComparison.tsx`

**Problem:** The comparison rows and chart are inlined as a single dense JSX expression, making the file hard to read and modify.

**Target:** Three focused sub-components.

```
ScenarioComparison.tsx
  └── ScenarioSelector      — the two baseline/candidate dropdowns
  └── ComparisonTable       — the delta rows
  └── ComparisonChart       — the Recharts BarChart
```

Each sub-component should be under 40 lines and accept only the props it needs.

**Steps:**
1. Extract `ScenarioSelector` — receives `scenarios`, `value`, `onChange`, `label`.
2. Extract `ComparisonTable` — receives `comparisons`, `baseline`, `candidate`.
3. Extract `ComparisonChart` — receives `chartData`.
4. Re-assemble them in `ScenarioComparison.tsx`.

---

## P3 — Nice-to-Have

### R9 · Guard "Add station" button at the 20-station limit

**Problem:** The Zod schema caps stations at 20, but the UI lets users keep clicking "Add station" past that limit, causing a silent validation error on simulation.

```tsx
// ConfigurationPanel.tsx

<button
  type="button"
  className="button button-secondary button-small"
  onClick={addStation}
  disabled={line.stations.length >= 20}
  title={line.stations.length >= 20 ? 'Maximum 20 stations allowed' : undefined}
>
  <Plus size={16} /> Add station
</button>
```

---

### R10 · Debounce numeric inputs

**Problem:** Every keystroke in a numeric field triggers a full re-render of the station list.

```ts
// src/hooks/useDebouncedCallback.ts

import { useCallback, useRef } from 'react'

export function useDebouncedCallback<T extends (...args: never[]) => void>(fn: T, delay = 120): T {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  return useCallback((...args: Parameters<T>) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => fn(...args), delay)
  }, [fn, delay]) as T
}
```

Apply to the numeric `onChange` handlers in `ConfigurationPanel.tsx` for `cycleTimeSeconds`, `downtimePercent`, and `availabilityPercent`.

---

### R11 · Add Playwright E2E tests

**Problem:** Only unit and API integration tests exist. A `.github/prompts/playwright-e2e-tester.prompt.md` file is already in the repo but not wired up.

**Steps:**
1. `npm install --save-dev @playwright/test && npx playwright install --with-deps chromium`
2. Create `playwright.config.ts` pointing at `http://localhost:5173`.
3. Write a `tests/e2e/simulation.spec.ts` that covers the happy path:
   - Load the app
   - Set shift duration and batch size
   - Add a third station
   - Click Run simulation
   - Assert KPI cards are visible
   - Save the scenario
   - Change a cycle time, run again, save
   - Assert the comparison table shows a delta
4. Add a GitHub Actions workflow step: `npx playwright test`.

---

## Summary Table

| # | Refactoring | Priority | Effort |
|---|---|---|---|
| R1 | Create `domain.ts` with exported interfaces | P1 | ~30 min |
| R2 | Route simulation through the API | P1 | ~1 hr |
| R3 | SQLite persistence | P1 | ~1 hr |
| R4 | Inline rename UI | P2 | ~45 min |
| R5 | `crypto.randomUUID()` for IDs | P2 | ~10 min |
| R6 | Named constants for thresholds | P2 | ~15 min |
| R7 | Wire SPA to API for persistence | P2 | ~1 hr |
| R8 | Extract `ScenarioComparison` sub-components | P2 | ~45 min |
| R9 | Guard Add station at limit 20 | P3 | ~10 min |
| R10 | Debounce numeric inputs | P3 | ~30 min |
| R11 | Playwright E2E tests | P3 | ~2 hr |
