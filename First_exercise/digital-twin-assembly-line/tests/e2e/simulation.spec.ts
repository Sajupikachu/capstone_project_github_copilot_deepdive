import { expect, test } from '@playwright/test'

test('runs a simulation, saves scenarios, and compares results', async ({ page }) => {
  const suffix = Date.now().toString()
  const baselineName = `Baseline E2E ${suffix}`
  const improvementName = `Improved E2E ${suffix}`
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Configure your line' })).toBeVisible()

  await page.getByRole('button', { name: 'Run simulation' }).click()
  await expect(page.getByText('Key performance indicators')).toBeVisible()
  await expect(page.locator('.kpi-section').getByText('Completed output')).toBeVisible()

  await page.getByLabel('Scenario name').fill(baselineName)
  await page.getByRole('button', { name: 'Save scenario' }).click()

  await page.getByLabel('Cycle time (sec)').nth(2).fill('45')
  await page.getByRole('button', { name: 'Run simulation' }).click()
  await expect(page.getByText('Simulation completed')).toBeVisible()

  await page.getByLabel('Scenario name').fill(improvementName)
  await page.getByRole('button', { name: 'Save scenario' }).click()
  await expect(page.getByRole('heading', { name: 'Compare scenarios' })).toBeVisible()
  await expect(page.locator('.saved-scenarios').getByText(`${baselineName} baseline`)).toBeVisible()
  await expect(page.locator('.saved-scenarios').getByText(improvementName)).toBeVisible()
  await expect(page.locator('.comparison-table').getByText('Production loss')).toBeVisible()
})