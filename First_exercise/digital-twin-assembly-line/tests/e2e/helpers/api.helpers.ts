/** Deletes all persisted scenarios so a test starts from a known state. */
export async function clearAllScenarios(): Promise<void> {
  const baseUrl = 'http://127.0.0.1:3001'
  const response = await fetch(`${baseUrl}/api/scenarios`)
  if (!response.ok) throw new Error(`Unable to list scenarios: ${response.status}`)
  const scenarios = await response.json() as { id: string }[]
  await Promise.all(scenarios.map(async ({ id }) => {
    const deleteResponse = await fetch(`${baseUrl}/api/scenarios/${id}`, { method: 'DELETE' })
    if (!deleteResponse.ok && deleteResponse.status !== 404) throw new Error(`Unable to delete scenario ${id}`)
  }))
}
