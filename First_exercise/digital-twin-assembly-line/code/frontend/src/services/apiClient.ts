import type { SavedScenario, SimulationResult, SimulationScenario } from '../models/domain'

export class ApiClientError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiClientError'
  }
}

const request = async <Response>(path: string, options?: RequestInit): Promise<Response> => {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new ApiClientError(response.status, body.message ?? 'Request failed')
  }
  return response.status === 204 ? (undefined as Response) : response.json()
}

export const apiClient = {
  listScenarios: () => request<SavedScenario[]>('/api/scenarios'),
  getScenario: (id: string) => request<SavedScenario>(`/api/scenarios/${id}`),
  saveScenario: (scenario: SimulationScenario, name: string) => request<SavedScenario>('/api/scenarios', { method: 'POST', body: JSON.stringify({ name, assemblyLine: scenario.assemblyLine, isBaseline: scenario.isBaseline }) }),
  renameScenario: (id: string, name: string) => request<SavedScenario>(`/api/scenarios/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteScenario: (id: string) => request<void>(`/api/scenarios/${id}`, { method: 'DELETE' }),
  runSimulation: (scenario: SimulationScenario) => request<SimulationResult>('/api/simulations', { method: 'POST', body: JSON.stringify({ scenario }) }),
}