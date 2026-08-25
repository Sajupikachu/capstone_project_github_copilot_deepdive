import type { SavedScenario } from '../../frontend/src/models/domain'

export interface ScenarioRepository {
  list(): SavedScenario[]
  getById(id: string): SavedScenario | undefined
  save(scenario: SavedScenario): SavedScenario
  updateName(id: string, name: string): SavedScenario | undefined
  delete(id: string): boolean
}

const copy = <T>(value: T): T => structuredClone(value)

export class InMemoryScenarioRepository implements ScenarioRepository {
  private readonly scenarios = new Map<string, SavedScenario>()

  list(): SavedScenario[] {
    return [...this.scenarios.values()].map(copy)
  }

  getById(id: string): SavedScenario | undefined {
    const scenario = this.scenarios.get(id)
    return scenario ? copy(scenario) : undefined
  }

  save(scenario: SavedScenario): SavedScenario {
    const snapshot = copy(scenario)
    this.scenarios.set(snapshot.id, snapshot)
    return copy(snapshot)
  }

  updateName(id: string, name: string): SavedScenario | undefined {
    const scenario = this.scenarios.get(id)
    if (!scenario) return undefined
    scenario.name = name
    return copy(scenario)
  }

  delete(id: string): boolean {
    return this.scenarios.delete(id)
  }
}
