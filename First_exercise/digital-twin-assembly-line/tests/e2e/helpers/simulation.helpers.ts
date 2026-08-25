import { expect, type Locator, type Page } from '@playwright/test'

/** Navigates to the application and waits for the configuration dashboard. */
export async function gotoApp(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Configure your line' })).toBeVisible()
}

/** Runs the API-backed simulation and waits for the KPI dashboard. */
export async function runSimulation(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Run simulation' }).click()
  await expect(page.getByRole('heading', { name: 'Key performance indicators' })).toBeVisible()
}

/** Saves a named scenario and waits for the success notice. */
export async function saveScenario(page: Page, name: string): Promise<void> {
  await page.getByLabel('Scenario name').fill(name)
  await page.getByRole('button', { name: 'Save scenario' }).click()
  await expect(page.getByText('Scenario saved')).toBeVisible()
}

/** Returns a station card using its stable test identifier. */
export function stationCard(page: Page, index: number): Locator {
  return page.getByTestId(`station-card-${index}`)
}

/** Fills a labelled field within a station card. */
export async function fillStationField(card: Locator, label: string, value: string): Promise<void> {
  await card.getByLabel(label).fill(value)
}

/** Generates a unique scenario name for repeatable test runs. */
export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}`
}
