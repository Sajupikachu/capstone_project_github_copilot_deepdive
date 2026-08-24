const copy = (value) => structuredClone(value);
export class InMemoryScenarioRepository {
    scenarios = new Map();
    list() {
        return [...this.scenarios.values()].map(copy);
    }
    getById(id) {
        const scenario = this.scenarios.get(id);
        return scenario ? copy(scenario) : undefined;
    }
    save(scenario) {
        const snapshot = copy(scenario);
        this.scenarios.set(snapshot.id, snapshot);
        return copy(snapshot);
    }
    updateName(id, name) {
        const scenario = this.scenarios.get(id);
        if (!scenario)
            return undefined;
        scenario.name = name;
        return copy(scenario);
    }
    delete(id) {
        return this.scenarios.delete(id);
    }
}
