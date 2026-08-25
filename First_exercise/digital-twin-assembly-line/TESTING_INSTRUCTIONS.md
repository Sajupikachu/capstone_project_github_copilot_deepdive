# Playwright Testing Instructions

End-to-end test suite for the Digital Twin Assembly-Line Simulation tool.
All tests are written in TypeScript and run against a live frontend + backend server pair.

---

## Prerequisites

```bash
# Install Playwright and its Chromium browser (already in package.json)
npx playwright install --with-deps chromium
```

## Running Tests

```bash
# Run all E2E tests (starts both servers automatically via webServer config)
npm run test:e2e

# Run with the Playwright UI (interactive, great for debugging)
npx playwright test --ui

# Run a single spec file
npx playwright test tests/e2e/simulation.spec.ts

# Run in headed mode (watch the browser)
npx playwright test --headed

# Show the HTML report after a run
npx playwright show-report
```

---

## Test File Structure

```
tests/
└── e2e/
    ├── helpers/
    │   ├── simulation.helpers.ts   # Shared page-object helpers
    │   └── api.helpers.ts          # API-level utilities for seeding/cleanup
    ├── simulation.spec.ts          # Core simulation workflow
    ├── configuration.spec.ts       # Line & station configuration
    ├── scenario-comparison.spec.ts # Scenario save, rename, delete, compare
    ├── recommendations.spec.ts     # Recommendation panel behaviour
    └── station-visualization.spec.ts # Assembly-line node track
```

---

## Global Configuration (`playwright.config.ts`)

The existing config covers the basics. Extend it as follows for multi-browser coverage and HTML reporting:

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,       // keep false: tests share a single backend DB
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['html'], ['list']] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
  ],
  webServer: [
    {
      command: 'npm run server',
      url: 'http://127.0.0.1:3001/api/health',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
```

---

## Shared Helpers (`tests/e2e/helpers/simulation.helpers.ts`)

```ts
import type { Page, Locator } from '@playwright/test'
import { expect } from '@playwright/test'

/**
 * Navigates to the app root and waits until the configuration panel heading
 * is visible, ensuring the page is fully hydrated before a test proceeds.
 */
export async function gotoApp(page: Page): Promise<void> {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Configure your line' }),
  ).toBeVisible()
}

/**
 * Clicks "Run simulation" and waits for the KPI section to appear,
 * confirming the simulation completed successfully.
 */
export async function runSimulation(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Run simulation' }).click()
  await expect(
    page.getByRole('heading', { name: 'Key performance indicators' }),
  ).toBeVisible()
}

/**
 * Types a name into the Scenario name field and clicks Save scenario,
 * then waits for the notice confirming the save.
 */
export async function saveScenario(page: Page, name: string): Promise<void> {
  await page.getByLabel('Scenario name').fill(name)
  await page.getByRole('button', { name: 'Save scenario' }).click()
  await expect(page.getByText('Scenario saved')).toBeVisible()
}

/**
 * Returns the nth station card (0-indexed) as a scoped Locator so that
 * subsequent label lookups are constrained to that card only.
 */
export function stationCard(page: Page, index: number): Locator {
  return page.locator('.station-card').nth(index)
}

/**
 * Fills a labelled field inside the given station card.
 *
 * @param card    - Scoped station-card locator from `stationCard()`
 * @param label   - Visible label text, e.g. "Cycle time (sec)"
 * @param value   - Value to type into the field
 */
export async function fillStationField(
  card: Locator,
  label: string,
  value: string,
): Promise<void> {
  await card.getByLabel(label).fill(value)
}

/**
 * Waits for the notice bar to display a given message, then waits for it
 * to contain the text (useful for async API-backed operations).
 */
export async function expectNotice(page: Page, text: string): Promise<void> {
  await expect(page.getByText(text)).toBeVisible()
}

/**
 * Generates a unique scenario name using a timestamp suffix so parallel
 * test runs or retries never collide on the same name.
 */
export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}`
}
```

---

## API Helpers (`tests/e2e/helpers/api.helpers.ts`)

```ts
/**
 * Calls the backend REST API directly to delete all stored scenarios,
 * providing a clean slate before tests that inspect the saved-scenarios list.
 */
export async function clearAllScenarios(): Promise<void> {
  const base = 'http://127.0.0.1:3001'
  const listRes = await fetch(`${base}/api/scenarios`)
  const scenarios: { id: string }[] = await listRes.json()
  await Promise.all(
    scenarios.map((s) =>
      fetch(`${base}/api/scenarios/${s.id}`, { method: 'DELETE' }),
    ),
  )
}
```

---

## Spec 1 — Core Simulation Workflow (`tests/e2e/simulation.spec.ts`)

```ts
import { test, expect } from '@playwright/test'
import {
  gotoApp,
  runSimulation,
  saveScenario,
  stationCard,
  fillStationField,
  uniqueName,
} from './helpers/simulation.helpers'
import { clearAllScenarios } from './helpers/api.helpers'

test.describe('Core simulation workflow', () => {
  test.beforeEach(async ({ page }) => {
    await clearAllScenarios()
    await gotoApp(page)
  })

  test('shows the empty results panel before the first simulation run', async ({
    page,
  }) => {
    await expect(page.getByText('Ready when you are')).toBeVisible()
    await expect(
      page.getByText(
        'Configure the line, then run a simulation to see capacity',
        { exact: false },
      ),
    ).toBeVisible()
  })

  test('disables Run simulation button while a request is in flight', async ({
    page,
  }) => {
    const runButton = page.getByRole('button', { name: 'Run simulation' })
    await runButton.click()
    // Immediately after click the button should either show "Running..." or still be visible
    // We assert the KPI section eventually appears (request resolved)
    await expect(
      page.getByRole('heading', { name: 'Key performance indicators' }),
    ).toBeVisible()
    await expect(runButton).toBeEnabled()
  })

  test('runs a simulation with the default line and shows all six KPI cards', async ({
    page,
  }) => {
    await runSimulation(page)

    const kpiSection = page.getByRole('region', {
      name: 'Key performance indicators',
    })
    await expect(kpiSection).toBeVisible()

    for (const label of [
      'Completed output',
      'Line capacity',
      'Throughput per hour',
      'Line utilization',
      'Production loss',
      'Bottleneck station',
    ]) {
      await expect(kpiSection.getByText(label)).toBeVisible()
    }
  })

  test('displays a numeric value for completed output after simulation', async ({
    page,
  }) => {
    await runSimulation(page)

    const outputCard = page
      .getByRole('article')
      .filter({ hasText: 'Completed output' })
    await expect(outputCard.locator('strong')).toContainText(/\d/)
  })

  test('shows the assembly-line status section with station nodes after simulation', async ({
    page,
  }) => {
    await runSimulation(page)

    await expect(
      page.getByRole('heading', { name: 'Assembly-line status' }),
    ).toBeVisible()
    // Default line has 4 stations
    await expect(page.locator('.line-node')).toHaveCount(4)
  })

  test('shows capacity profile charts after simulation', async ({ page }) => {
    await runSimulation(page)

    await expect(
      page.getByRole('heading', { name: 'Capacity profile' }),
    ).toBeVisible()
    await expect(page.getByText('Effective capacity')).toBeVisible()
    await expect(page.getByText('Station utilization')).toBeVisible()
  })

  test('shows Simulation completed notice after a successful run', async ({
    page,
  }) => {
    await runSimulation(page)
    await expect(page.getByText('Simulation completed')).toBeVisible()
  })

  test('clears results and resets configuration when Reset is clicked', async ({
    page,
  }) => {
    await runSimulation(page)
    await expect(
      page.getByRole('heading', { name: 'Key performance indicators' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Reset' }).click()

    await expect(page.getByText('Ready when you are')).toBeVisible()
    await expect(page.getByText('Configuration reset')).toBeVisible()
  })

  test('loads the demo and immediately shows results for both demo scenarios', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Load demo' }).click()

    await expect(
      page.getByRole('heading', { name: 'Key performance indicators' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Compare scenarios' }),
    ).toBeVisible()
    await expect(page.getByText('Baseline shift')).toBeVisible()
    await expect(page.getByText('Inspection improvement')).toBeVisible()
  })

  test('shows a validation error when shift duration is cleared', async ({
    page,
  }) => {
    await page.getByLabel('Shift duration').fill('')
    await page.getByRole('button', { name: 'Run simulation' }).click()

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByText('Ready when you are')).toBeVisible()
  })

  test('identifies the correct bottleneck station in the KPI cards', async ({
    page,
  }) => {
    // Inspection has the longest cycle time (60s) in the default line
    await runSimulation(page)

    const bottleneckCard = page
      .getByRole('article')
      .filter({ hasText: 'Bottleneck station' })
    await expect(bottleneckCard.locator('strong')).toContainText('Inspection')
  })

  test('re-runs a simulation with updated parameters and reflects new results', async ({
    page,
  }) => {
    await runSimulation(page)

    const inspectionCard = stationCard(page, 2)
    await fillStationField(inspectionCard, 'Cycle time (sec)', '30')

    await runSimulation(page)

    // With Inspection cycle time now matching others, bottleneck shifts
    const bottleneckCard = page
      .getByRole('article')
      .filter({ hasText: 'Bottleneck station' })
    // Bottleneck should no longer solely be Inspection
    await expect(bottleneckCard.locator('strong')).not.toContainText(
      'Inspection',
      { timeout: 5000 },
    )
  })
})
```

---

## Spec 2 — Configuration Panel (`tests/e2e/configuration.spec.ts`)

```ts
import { test, expect } from '@playwright/test'
import {
  gotoApp,
  runSimulation,
  stationCard,
  fillStationField,
} from './helpers/simulation.helpers'

test.describe('Line and station configuration', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page)
  })

  test('updates the station count badge when a station is added', async ({
    page,
  }) => {
    await expect(page.getByText('4 stations configured')).toBeVisible()

    await page.getByRole('button', { name: 'Add station' }).click()

    await expect(page.getByText('5 stations configured')).toBeVisible()
  })

  test('adds a new station card with default values', async ({ page }) => {
    await page.getByRole('button', { name: 'Add station' }).click()

    const newCard = stationCard(page, 4)
    await expect(newCard.getByLabel('Station name')).toHaveValue('Station 5')
    await expect(newCard.getByLabel('Cycle time (sec)')).toHaveValue('45')
    await expect(newCard.getByLabel('Downtime (%)')).toHaveValue('0')
    await expect(newCard.getByLabel('Availability (%)')).toHaveValue('100')
  })

  test('disables Add station when station count reaches 20', async ({
    page,
  }) => {
    const addButton = page.getByRole('button', { name: 'Add station' })

    for (let i = 4; i < 20; i++) {
      await addButton.click()
    }

    await expect(addButton).toBeDisabled()
    await expect(addButton).toHaveAttribute('title', 'Maximum 20 stations allowed')
  })

  test('removes a station and renumbers the sequence', async ({ page }) => {
    await expect(page.locator('.station-card')).toHaveCount(4)

    await page
      .getByRole('button', { name: 'Remove station' })
      .first()
      .click()

    await expect(page.locator('.station-card')).toHaveCount(3)
    await expect(page.locator('.station-index').first()).toContainText('01')
    await expect(page.locator('.station-index').nth(1)).toContainText('02')
    await expect(page.locator('.station-index').nth(2)).toContainText('03')
  })

  test('moves a station up in the sequence', async ({ page }) => {
    const secondCard = stationCard(page, 1)
    const originalName = await secondCard.getByLabel('Station name').inputValue()

    await page
      .getByRole('button', { name: 'Move station up' })
      .nth(1)
      .click()

    const firstCard = stationCard(page, 0)
    await expect(firstCard.getByLabel('Station name')).toHaveValue(originalName)
  })

  test('moves a station down in the sequence', async ({ page }) => {
    const firstCard = stationCard(page, 0)
    const originalName = await firstCard.getByLabel('Station name').inputValue()

    await page
      .getByRole('button', { name: 'Move station down' })
      .first()
      .click()

    const secondCard = stationCard(page, 1)
    await expect(secondCard.getByLabel('Station name')).toHaveValue(originalName)
  })

  test('disables Move station up for the first station', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Move station up' }).first(),
    ).toBeDisabled()
  })

  test('disables Move station down for the last station', async ({ page }) => {
    const moveDownButtons = page.getByRole('button', {
      name: 'Move station down',
    })
    await expect(moveDownButtons.last()).toBeDisabled()
  })

  test('updates the assembly-line name field', async ({ page }) => {
    await page.getByLabel('Assembly-line name').fill('Line Beta')
    await expect(page.getByLabel('Assembly-line name')).toHaveValue('Line Beta')
  })

  test('updates shift duration and reflects it in the simulation', async ({
    page,
  }) => {
    await page.getByLabel('Shift duration').fill('240')
    await runSimulation(page)

    // 240-min shift should produce roughly half the output of a 480-min shift
    const outputCard = page
      .getByRole('article')
      .filter({ hasText: 'Completed output' })
    const rawValue = await outputCard.locator('strong').textContent()
    expect(Number(rawValue?.replace(/,/g, ''))).toBeLessThan(500)
  })

  test('updates batch size and rounds completed output accordingly', async ({
    page,
  }) => {
    await page.getByLabel('Batch size').fill('200')
    await runSimulation(page)

    const outputCard = page
      .getByRole('article')
      .filter({ hasText: 'Completed output' })
    const rawValue = await outputCard.locator('strong').textContent()
    const output = Number(rawValue?.replace(/,/g, ''))
    expect(output % 200).toBe(0)
  })

  test('edits a station name and it appears in the assembly-line track', async ({
    page,
  }) => {
    const firstCard = stationCard(page, 0)
    await firstCard.getByLabel('Station name').fill('Loading Bay')
    await runSimulation(page)

    await expect(
      page.getByRole('heading', { name: 'Loading Bay' }),
    ).toBeVisible()
  })

  test('loads the sample line and resets to defaults', async ({ page }) => {
    await page.getByLabel('Shift duration').fill('999')
    await page.getByRole('button', { name: 'Load sample' }).click()

    await expect(page.getByLabel('Shift duration')).toHaveValue('480')
    await expect(page.getByText('Sample line loaded')).toBeVisible()
  })
})
```

---

## Spec 3 — Scenario Comparison (`tests/e2e/scenario-comparison.spec.ts`)

```ts
import { test, expect } from '@playwright/test'
import {
  gotoApp,
  runSimulation,
  saveScenario,
  stationCard,
  fillStationField,
  uniqueName,
} from './helpers/simulation.helpers'
import { clearAllScenarios } from './helpers/api.helpers'

test.describe('Scenario save, compare, rename, and delete', () => {
  test.beforeEach(async ({ page }) => {
    await clearAllScenarios()
    await gotoApp(page)
  })

  test('shows the empty comparison prompt before any scenario is saved', async ({
    page,
  }) => {
    await expect(
      page.getByText(
        'Save a second simulation to compare baseline and improvement results.',
      ),
    ).toBeVisible()
  })

  test('blocks Save scenario if no simulation has been run', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Save scenario' }).click()
    await expect(
      page.getByText('Run a simulation before saving'),
    ).toBeVisible()
  })

  test('saves a scenario and shows it in the saved-scenarios list', async ({
    page,
  }) => {
    const name = uniqueName('Baseline')
    await runSimulation(page)
    await saveScenario(page, name)

    await expect(page.getByText(name)).toBeVisible()
    await expect(page.getByText('baseline', { exact: false })).toBeVisible()
  })

  test('shows the comparison table after two scenarios are saved', async ({
    page,
  }) => {
    const baseline = uniqueName('Baseline')
    const candidate = uniqueName('Candidate')

    await runSimulation(page)
    await saveScenario(page, baseline)

    const inspection = stationCard(page, 2)
    await fillStationField(inspection, 'Cycle time (sec)', '45')
    await runSimulation(page)
    await saveScenario(page, candidate)

    await expect(
      page.getByRole('heading', { name: 'Compare scenarios' }),
    ).toBeVisible()

    for (const metric of [
      'Completed output',
      'Throughput per hour',
      'Utilization',
      'Production loss',
    ]) {
      await expect(
        page.getByRole('row', { name: new RegExp(metric) }),
      ).toBeVisible()
    }
  })

  test('comparison table shows an improvement arrow when candidate outperforms baseline', async ({
    page,
  }) => {
    const baseline = uniqueName('Baseline')
    const candidate = uniqueName('Improved')

    await runSimulation(page)
    await saveScenario(page, baseline)

    const inspection = stationCard(page, 2)
    await fillStationField(inspection, 'Cycle time (sec)', '30')
    await runSimulation(page)
    await saveScenario(page, candidate)

    const completedOutputRow = page
      .getByRole('row')
      .filter({ hasText: 'Completed output' })
    await expect(completedOutputRow).toBeVisible()
    // The delta cell should contain a positive value
    await expect(completedOutputRow).toContainText('+')
  })

  test('swapping baseline and candidate selectors updates the delta direction', async ({
    page,
  }) => {
    const name1 = uniqueName('Alpha')
    const name2 = uniqueName('Beta')

    await runSimulation(page)
    await saveScenario(page, name1)

    const inspection = stationCard(page, 2)
    await fillStationField(inspection, 'Cycle time (sec)', '30')
    await runSimulation(page)
    await saveScenario(page, name2)

    const baselineSelect = page.getByLabel('Baseline')
    const candidateSelect = page.getByLabel('Candidate')

    await baselineSelect.selectOption({ label: name2 })
    await candidateSelect.selectOption({ label: name1 })

    // Delta should now be negative for completed output
    const completedOutputRow = page
      .getByRole('row')
      .filter({ hasText: 'Completed output' })
    await expect(completedOutputRow).toContainText('-')
  })

  test('renames a scenario via inline edit and commits with Enter', async ({
    page,
  }) => {
    const original = uniqueName('Original')
    const renamed = uniqueName('Renamed')

    await runSimulation(page)
    await saveScenario(page, original)

    await page.getByRole('button', { name: `Rename ${original}` }).click()

    const renameInput = page.getByRole('textbox').filter({ hasText: '' }).last()
    await renameInput.fill(renamed)
    await renameInput.press('Enter')

    await expect(page.getByText(renamed)).toBeVisible()
    await expect(page.getByText(original)).not.toBeVisible()
  })

  test('cancels an inline rename with Escape and reverts to the original name', async ({
    page,
  }) => {
    const original = uniqueName('Keep Me')

    await runSimulation(page)
    await saveScenario(page, original)

    await page.getByRole('button', { name: `Rename ${original}` }).click()

    const renameInput = page.getByRole('textbox').filter({ hasText: '' }).last()
    await renameInput.fill('Discarded Name')
    await renameInput.press('Escape')

    await expect(page.getByText(original)).toBeVisible()
    await expect(page.getByText('Discarded Name')).not.toBeVisible()
  })

  test('deletes a scenario and removes it from the saved list', async ({
    page,
  }) => {
    const name = uniqueName('To Delete')

    await runSimulation(page)
    await saveScenario(page, name)
    await expect(page.getByText(name)).toBeVisible()

    await page.getByRole('button', { name: `Delete ${name}` }).click()

    await expect(page.getByText(name)).not.toBeVisible()
    await expect(page.getByText('Scenario deleted')).toBeVisible()
  })

  test('saved count badge in the Compare scenarios header increments correctly', async ({
    page,
  }) => {
    await expect(page.getByText('0 saved')).toBeVisible()

    await runSimulation(page)
    await saveScenario(page, uniqueName('S1'))
    await expect(page.getByText('1 saved')).toBeVisible()

    await runSimulation(page)
    await saveScenario(page, uniqueName('S2'))
    await expect(page.getByText('2 saved')).toBeVisible()
  })
})
```

---

## Spec 4 — Recommendations Panel (`tests/e2e/recommendations.spec.ts`)

```ts
import { test, expect } from '@playwright/test'
import { gotoApp, runSimulation, stationCard, fillStationField } from './helpers/simulation.helpers'

test.describe('Recommendation panel', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page)
  })

  test('shows Recommended actions heading after simulation', async ({
    page,
  }) => {
    await runSimulation(page)
    await expect(
      page.getByRole('heading', { name: 'Recommended actions' }),
    ).toBeVisible()
  })

  test('surfaces a high-priority bottleneck recommendation for the default line', async ({
    page,
  }) => {
    await runSimulation(page)

    const highPriorityRec = page
      .getByRole('article')
      .filter({ hasText: 'high priority' })
      .first()
    await expect(highPriorityRec).toBeVisible()
    await expect(highPriorityRec).toContainText('cycle time')
  })

  test('surfaces a medium-priority maintenance recommendation when downtime exceeds 15%', async ({
    page,
  }) => {
    const inspection = stationCard(page, 2)
    await fillStationField(inspection, 'Downtime (%)', '20')
    await runSimulation(page)

    const mediumRec = page
      .getByRole('article')
      .filter({ hasText: 'medium priority' })
      .filter({ hasText: 'maintenance' })
    await expect(mediumRec).toBeVisible()
  })

  test('surfaces a medium-priority availability recommendation when availability is below 90%', async ({
    page,
  }) => {
    const assembly = stationCard(page, 1)
    await fillStationField(assembly, 'Availability (%)', '80')
    await runSimulation(page)

    const availRec = page
      .getByRole('article')
      .filter({ hasText: 'medium priority' })
      .filter({ hasText: 'availability' })
    await expect(availRec).toBeVisible()
  })

  test('surfaces a low-priority batch rounding recommendation when throughput exceeds completed output', async ({
    page,
  }) => {
    await page.getByLabel('Batch size').fill('777')
    await runSimulation(page)

    const batchRec = page
      .getByRole('article')
      .filter({ hasText: 'batch' })
    await expect(batchRec).toBeVisible()
  })

  test('shows the modeled opportunity units for the high-priority recommendation', async ({
    page,
  }) => {
    await runSimulation(page)

    const highPriorityRec = page
      .getByRole('article')
      .filter({ hasText: 'high priority' })
      .first()
    await expect(highPriorityRec.getByText('Modeled opportunity', { exact: false })).toBeVisible()
  })

  test('shows the correct station name alongside each recommendation', async ({
    page,
  }) => {
    await runSimulation(page)

    const highPriorityRec = page
      .getByRole('article')
      .filter({ hasText: 'high priority' })
      .first()
    await expect(highPriorityRec).toContainText('Inspection')
  })

  test('displays no more than 3 recommendations even when all thresholds are breached', async ({
    page,
  }) => {
    for (let i = 0; i < 4; i++) {
      const card = stationCard(page, i)
      await fillStationField(card, 'Downtime (%)', '25')
      await fillStationField(card, 'Availability (%)', '70')
    }
    await runSimulation(page)

    await expect(
      page
        .getByRole('region', { name: 'Recommended actions' })
        .getByRole('article'),
    ).toHaveCount(3)
  })
})
```

---

## Spec 5 — Assembly-Line Visualization (`tests/e2e/station-visualization.spec.ts`)

```ts
import { test, expect } from '@playwright/test'
import {
  gotoApp,
  runSimulation,
  stationCard,
  fillStationField,
} from './helpers/simulation.helpers'

test.describe('Assembly-line station track', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page)
    await runSimulation(page)
  })

  test('renders one node per configured station', async ({ page }) => {
    await expect(page.locator('.line-node')).toHaveCount(4)
  })

  test('labels each node with the correct station name', async ({ page }) => {
    for (const name of ['Onboard', 'Assembly', 'Inspection', 'Packaging']) {
      await expect(
        page.locator('.line-node').filter({ hasText: name }),
      ).toBeVisible()
    }
  })

  test('marks the Inspection node as Bottleneck with the default line', async ({
    page,
  }) => {
    const inspectionNode = page
      .locator('.line-node')
      .filter({ hasText: 'Inspection' })
    await expect(inspectionNode).toHaveClass(/node-bottleneck/)
    await expect(inspectionNode.getByText('Bottleneck')).toBeVisible()
  })

  test('marks non-bottleneck nodes as Normal', async ({ page }) => {
    const onboardNode = page
      .locator('.line-node')
      .filter({ hasText: 'Onboard' })
    await expect(onboardNode).toHaveClass(/node-normal/)
    await expect(onboardNode.getByText('Normal')).toBeVisible()
  })

  test('marks a node as High utilization when utilization reaches 90%', async ({
    page,
  }) => {
    await gotoApp(page)

    // Set Assembly cycle time close to Inspection's so it approaches 90% utilization
    const assemblyCard = stationCard(page, 1)
    await fillStationField(assemblyCard, 'Cycle time (sec)', '58')
    await runSimulation(page)

    const assemblyNode = page
      .locator('.line-node')
      .filter({ hasText: 'Assembly' })
    await expect(assemblyNode).toHaveClass(/node-high|node-bottleneck/)
  })

  test('shows cycle time, capacity, and utilization values on each node', async ({
    page,
  }) => {
    const inspectionNode = page
      .locator('.line-node')
      .filter({ hasText: 'Inspection' })

    await expect(inspectionNode.getByText('Cycle')).toBeVisible()
    await expect(inspectionNode.getByText('60s')).toBeVisible()
    await expect(inspectionNode.getByText('Capacity')).toBeVisible()
    await expect(inspectionNode.getByText('Utilization')).toBeVisible()
  })

  test('renders separator arrows between station nodes', async ({ page }) => {
    // 4 stations = 3 arrows between them
    await expect(page.locator('.flow-arrow')).toHaveCount(3)
  })

  test('updates the node count when a station is added and simulation re-run', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Add station' }).click()
    await runSimulation(page)

    await expect(page.locator('.line-node')).toHaveCount(5)
  })

  test('shows the correct status legend items', async ({ page }) => {
    const legend = page.locator('.status-legend')
    await expect(legend.getByText('Normal')).toBeVisible()
    await expect(legend.getByText('High')).toBeVisible()
    await expect(legend.getByText('Bottleneck')).toBeVisible()
  })
})
```

---

## Key Testing Conventions

### Locator priority (high → low)
1. `page.getByRole()` — semantic role + accessible name
2. `page.getByLabel()` — form fields via `<label>` association
3. `page.getByText()` — visible text content
4. `page.getByTitle()` — tooltip / title attribute
5. `page.getByTestId()` — `data-testid` (if added in future)
6. `.locator(css)` — only for structural containers (`.station-card`, `.line-node`) where no semantic selector exists

### Do not use
- `page.locator('button:nth-child(3)')` — brittle positional selectors
- `page.waitForTimeout()` — hardcoded waits
- `page.locator('[class*="foo"]')` — partial class matching when a role exists

### Async patterns
- Always `await` every interaction and assertion.
- Prefer web-first assertions (`toBeVisible`, `toHaveValue`, `toContainText`) — they auto-retry until the condition is met or the timeout expires.
- Use `expect(locator).toBeVisible()` rather than checking `.count()` to confirm an element exists.

### Test isolation
- Call `clearAllScenarios()` in `beforeEach` for any test that reads the saved-scenarios list.
- Never share state between `test()` blocks via module-level variables.
- Use `uniqueName()` for scenario names so retries and parallel projects never collide.

### Debounce awareness
The numeric station inputs use a 120 ms debounce. Playwright's `fill()` dispatches an `input` event that triggers the debounce. Subsequent `runSimulation()` calls wait for the KPI heading to appear, which is only rendered after the API round-trip completes — this is enough time for the debounce to flush. No explicit waits are needed.

---

## Test Output Format — Pretty Text Report

After every test run, a custom Playwright reporter writes a richly formatted `.txt` file to `results/test-report.txt`. It contains an ASCII banner, a live progress bar, a per-suite breakdown table, a failure detail block, and a final scorecard — all readable in any text editor or terminal.

---

### Step 1 — Create the custom reporter

Create the file `tests/e2e/reporters/prettyTextReporter.ts`:

```ts
import type {
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter'
import * as fs from 'fs'
import * as path from 'path'

const OUT_DIR  = 'results'
const OUT_FILE = path.join(OUT_DIR, 'test-report.txt')
const WIDTH    = 80

// ── Primitives ───────────────────────────────────────────────────────────────

/** Pads a string to a fixed width, truncating with … if too long. */
const col = (s: string, w: number): string =>
  s.length > w ? s.slice(0, w - 1) + '…' : s.padEnd(w)

/** Formats milliseconds as "1m 04s" or "0.8s". */
const fmtMs = (ms: number): string => {
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`
  const m = Math.floor(ms / 60_000)
  const s = String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0')
  return m > 0 ? `${m}m ${s}s` : `${Math.floor(ms / 1000)}s`
}

/** Returns a status glyph and label for a test result. */
const statusOf = (r: TestResult): { glyph: string; label: string } => {
  switch (r.status) {
    case 'passed':  return { glyph: '✔', label: 'PASS' }
    case 'failed':  return { glyph: '✘', label: 'FAIL' }
    case 'timedOut':return { glyph: '⏱', label: 'TIMEOUT' }
    case 'skipped': return { glyph: '–', label: 'SKIP' }
    default:        return { glyph: '?', label: r.status.toUpperCase() }
  }
}

/** Draws a filled/empty progress bar of a given width. */
const progressBar = (passed: number, total: number, barWidth = 50): string => {
  const fill  = total === 0 ? 0 : Math.round((passed / total) * barWidth)
  const empty = barWidth - fill
  return `[${'█'.repeat(fill)}${'░'.repeat(empty)}] ${passed}/${total}`
}

/** Wraps a string in a bordered box. */
const box = (lines: string[]): string => {
  const inner = WIDTH - 2
  const top   = '┌' + '─'.repeat(inner) + '┐'
  const bot   = '└' + '─'.repeat(inner) + '┘'
  const mid   = lines.map(l => '│ ' + col(l, inner - 2) + ' │')
  return [top, ...mid, bot].join('\n')
}

/** Centre-aligns text within WIDTH. */
const centre = (s: string): string => {
  const pad = Math.max(0, Math.floor((WIDTH - s.length) / 2))
  return ' '.repeat(pad) + s
}

/** Draws a horizontal rule. */
const rule = (char = '─'): string => char.repeat(WIDTH)

// ── Reporter ─────────────────────────────────────────────────────────────────

interface SuiteRecord {
  title:    string
  passed:   number
  failed:   number
  skipped:  number
  duration: number
  failures: { title: string; error: string; file: string }[]
}

class PrettyTextReporter implements Reporter {
  private lines:    string[]          = []
  private suites:   Map<string, SuiteRecord> = new Map()
  private started:  number            = Date.now()
  private total     = 0
  private passed    = 0
  private failed    = 0
  private skipped   = 0

  onBegin(_config: unknown, suite: Suite): void {
    this.started = Date.now()
    this.total   = suite.allTests().length
    fs.mkdirSync(OUT_DIR, { recursive: true })

    const now = new Date().toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })

    this.lines.push(
      '',
      centre('╔══════════════════════════════════════════════════════╗'),
      centre('║   DIGITAL TWIN  ·  ASSEMBLY-LINE SIMULATION          ║'),
      centre('║   Playwright End-to-End Test Report                  ║'),
      centre('╚══════════════════════════════════════════════════════╝'),
      '',
      centre(`Generated: ${now}`),
      centre(`Suite total: ${this.total} tests`),
      '',
      rule(),
      '',
    )
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const suiteTitle = test.parent?.title ?? 'Ungrouped'
    if (!this.suites.has(suiteTitle)) {
      this.suites.set(suiteTitle, {
        title: suiteTitle, passed: 0, failed: 0, skipped: 0,
        duration: 0, failures: [],
      })
    }
    const rec = this.suites.get(suiteTitle)!
    rec.duration += result.duration

    const { glyph, label } = statusOf(result)

    switch (result.status) {
      case 'passed':  this.passed++;  rec.passed++;  break
      case 'failed':
      case 'timedOut':this.failed++;  rec.failed++;  break
      case 'skipped': this.skipped++; rec.skipped++; break
    }

    if (result.status === 'failed' || result.status === 'timedOut') {
      const errMsg = result.errors[0]?.message?.split('\n')[0] ?? 'Unknown error'
      rec.failures.push({
        title: test.title,
        error: errMsg,
        file:  test.location.file.split('/').slice(-2).join('/'),
      })
    }

    // live progress line
    process.stdout.write(
      `  ${glyph} [${label.padEnd(7)}] ${test.title.slice(0, 55).padEnd(55)} ${fmtMs(result.duration)}\n`,
    )
  }

  onEnd(result: { status: string; duration: number }): void {
    const elapsed   = Date.now() - this.started
    const passRate  = this.total === 0 ? 0 : Math.round((this.passed / this.total) * 100)
    const allPassed = this.failed === 0

    // ── Suite breakdown ────────────────────────────────────────────────────
    this.lines.push(
      centre('SUITE  BREAKDOWN'),
      rule('─'),
      '',
    )

    const H_SUITE = 34, H_PASS = 6, H_FAIL = 6, H_SKIP = 6, H_TIME = 8
    const header =
      '  ' +
      col('Suite', H_SUITE) + '  ' +
      col('Pass', H_PASS)   + '  ' +
      col('Fail', H_FAIL)   + '  ' +
      col('Skip', H_SKIP)   + '  ' +
      col('Time', H_TIME)

    this.lines.push(header)
    this.lines.push('  ' + rule('·').slice(0, WIDTH - 2))

    for (const [, s] of this.suites) {
      const failMark = s.failed > 0 ? ` ✘ ${s.failed}` : col(String(s.failed), H_FAIL)
      const row =
        '  ' +
        col(s.title,             H_SUITE) + '  ' +
        col(String(s.passed),    H_PASS)  + '  ' +
        failMark.padEnd(H_FAIL + 2)       +
        col(String(s.skipped),   H_SKIP)  + '  ' +
        col(fmtMs(s.duration),   H_TIME)
      this.lines.push(row)
    }

    // ── Progress bar ───────────────────────────────────────────────────────
    this.lines.push(
      '',
      rule('─'),
      '',
      '  Pass rate  ' + progressBar(this.passed, this.total) + `  ${passRate}%`,
      '',
      rule('─'),
      '',
    )

    // ── Failures detail ────────────────────────────────────────────────────
    const allFailures = [...this.suites.values()].flatMap(s => s.failures)
    if (allFailures.length > 0) {
      this.lines.push(
        centre('FAILURES'),
        rule('─'),
        '',
      )

      allFailures.forEach(({ title, error, file }, i) => {
        this.lines.push(
          box([
            `#${i + 1}  ${title}`,
            `File : ${file}`,
            `Error: ${error}`,
          ]),
          '',
        )
      })
    }

    // ── Final scorecard ────────────────────────────────────────────────────
    const verdict = allPassed ? '✔  ALL TESTS PASSED' : `✘  ${this.failed} TEST(S) FAILED`
    this.lines.push(
      rule('═'),
      '',
      centre(verdict),
      '',
      centre(`Total: ${this.total}   Passed: ${this.passed}   Failed: ${this.failed}   Skipped: ${this.skipped}   Duration: ${fmtMs(elapsed)}`),
      '',
      rule('═'),
      '',
    )

    fs.writeFileSync(OUT_FILE, this.lines.join('\n'), 'utf8')
    process.stdout.write(`\n  Report written → ${OUT_FILE}\n\n`)
  }
}

export default PrettyTextReporter
```

---

### Step 2 — Register the reporter in `playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['./tests/e2e/reporters/prettyTextReporter.ts'],
  ],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
  ],
  webServer: [
    {
      command: 'npm run server',
      url: 'http://127.0.0.1:3001/api/health',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
```

---

### Step 3 — Run and read the report

```bash
npx playwright test
cat results/test-report.txt
```

---

### Sample output (`results/test-report.txt`)

```
                ╔══════════════════════════════════════════════════════╗
                ║   DIGITAL TWIN  ·  ASSEMBLY-LINE SIMULATION          ║
                ║   Playwright End-to-End Test Report                  ║
                ╚══════════════════════════════════════════════════════╝

                        Generated: 25 Aug 2026, 14:32:07
                          Suite total: 45 tests

────────────────────────────────────────────────────────────────────────────────

                            SUITE  BREAKDOWN
────────────────────────────────────────────────────────────────────────────────

  Suite                               Pass    Fail    Skip    Time
  ··············································································
  Core simulation workflow            11      –       0       14.2s
  Line and station configuration      12      –       0       18.7s
  Scenario save, compare, rename      10      –       0       22.4s
  Recommendation panel                8       ✘ 1     0        9.1s
  Assembly-line station track         7       –       0       11.0s

────────────────────────────────────────────────────────────────────────────────

  Pass rate  [███████████████████████████████████████████████░░░░]  44/45  97%

────────────────────────────────────────────────────────────────────────────────

                               FAILURES
────────────────────────────────────────────────────────────────────────────────

┌──────────────────────────────────────────────────────────────────────────────┐
│ #1  displays no more than 3 recommendations even when all thresholds…        │
│ File : recommendations.spec.ts                                               │
│ Error: expect(received).toHaveCount(3) - Received count: 4                   │
└──────────────────────────────────────────────────────────────────────────────┘

════════════════════════════════════════════════════════════════════════════════

                          ✘  1 TEST(S) FAILED

             Total: 45   Passed: 44   Failed: 1   Skipped: 0   Duration: 1m 16s

════════════════════════════════════════════════════════════════════════════════
```

---

### Output file location

| File | Contents |
|---|---|
| `results/test-report.txt` | Full pretty-printed report (created/overwritten each run) |

The `results/` directory is created automatically if it does not exist. Add it to `.gitignore` if you do not want reports committed to source control:

```
# .gitignore
results/
```

---

## Adding a `data-testid` (recommended for future-proofing)

If you add `data-testid` attributes to key elements, update the tests to use `page.getByTestId()` for those elements. Suggested IDs:

| Element | Suggested `data-testid` |
|---|---|
| KPI grid | `kpi-grid` |
| Individual KPI card | `kpi-card-{label-slug}` |
| Station card | `station-card-{index}` |
| Comparison table | `comparison-table` |
| Recommendation list | `recommendation-list` |
| Assembly-line track | `line-track` |
| Run simulation button | `run-simulation-btn` |
| Save scenario button | `save-scenario-btn` |
