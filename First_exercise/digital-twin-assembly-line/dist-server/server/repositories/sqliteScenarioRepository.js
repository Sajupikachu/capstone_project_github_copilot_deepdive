import Database from 'better-sqlite3';
export class SQLiteScenarioRepository {
    db;
    constructor(filePath = process.env.DATABASE_PATH ?? './scenarios.db') {
        this.db = new Database(filePath);
        this.db.exec('CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, data TEXT NOT NULL)');
    }
    list() {
        const rows = this.db.prepare('SELECT data FROM scenarios ORDER BY rowid').all();
        return rows.map((row) => JSON.parse(row.data));
    }
    save(scenario) {
        this.db.prepare('INSERT OR REPLACE INTO scenarios (id, data) VALUES (?, ?)').run(scenario.id, JSON.stringify(scenario));
        return structuredClone(scenario);
    }
    getById(id) {
        const row = this.db.prepare('SELECT data FROM scenarios WHERE id = ?').get(id);
        return row ? JSON.parse(row.data) : undefined;
    }
    updateName(id, name) {
        const scenario = this.getById(id);
        return scenario ? this.save({ ...scenario, name }) : undefined;
    }
    delete(id) {
        return this.db.prepare('DELETE FROM scenarios WHERE id = ?').run(id).changes > 0;
    }
}
