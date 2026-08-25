import Database from 'better-sqlite3'
import type { SavedScenario } from '../../frontend/src/models/domain'
import type { ScenarioRepository } from './scenarioRepository'

export class SQLiteScenarioRepository implements ScenarioRepository {
  private readonly db: Database.Database

  constructor(filePath = process.env.DATABASE_PATH ?? './scenarios.db') {
    this.db = new Database(filePath)
    this.db.exec('CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, data TEXT NOT NULL)')
  }

  list(): SavedScenario[] {
    const rows = this.db.prepare('SELECT data FROM scenarios ORDER BY rowid').all() as { data: string }[]
    return rows.map((row) => JSON.parse(row.data) as SavedScenario)
  }

  save(scenario: SavedScenario): SavedScenario {
    this.db.prepare('INSERT OR REPLACE INTO scenarios (id, data) VALUES (?, ?)').run(scenario.id, JSON.stringify(scenario))
    return structuredClone(scenario)
  }

  getById(id: string): SavedScenario | undefined {
    const row = this.db.prepare('SELECT data FROM scenarios WHERE id = ?').get(id) as { data: string } | undefined
    return row ? JSON.parse(row.data) as SavedScenario : undefined
  }

  updateName(id: string, name: string): SavedScenario | undefined {
    const scenario = this.getById(id)
    return scenario ? this.save({ ...scenario, name }) : undefined
  }

  delete(id: string): boolean {
    return this.db.prepare('DELETE FROM scenarios WHERE id = ?').run(id).changes > 0
  }
}
