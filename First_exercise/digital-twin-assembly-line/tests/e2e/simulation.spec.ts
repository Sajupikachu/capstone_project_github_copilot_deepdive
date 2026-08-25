import { expect, test } from '@playwright/test'
import { clearAllScenarios } from './helpers/api.helpers'
import { gotoApp, runSimulation, saveScenario, stationCard, uniqueName } from './helpers/simulation.helpers'

test.describe('Core simulation workflow', () => {
  test.beforeEach(async ({ page }) => {
    await clearAllScenarios()
    await gotoApp(page)
  })

  test('runs a simulation, saves scenarios, and compares results', async ({ page }) => {
    const baselineName = uniqueName('Baseline E2E')
    const improvementName = uniqueName('Improved E2E')
    await runSimulation(page)
    await expect(page.getByTestId('kpi-card-completed-output')).toBeVisible()

    await saveScenario(page, baselineName)

    await stationCard(page, 2).getByLabel('Cycle time (sec)').fill('45')
    await runSimulation(page)

    await saveScenario(page, improvementName)
    await expect(page.getByRole('heading', { name: 'Compare scenarios' })).toBeVisible()
    await expect(page.getByTestId('saved-scenarios').getByText(`${baselineName} baseline`)).toBeVisible()
    await expect(page.getByTestId('saved-scenarios').getByText(improvementName)).toBeVisible()
    await expect(page.getByTestId('comparison-table').getByText('Production loss')).toBeVisible()
  })
})