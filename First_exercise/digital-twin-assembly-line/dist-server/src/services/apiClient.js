export class ApiClientError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
        this.name = 'ApiClientError';
    }
}
const request = async (path, options) => {
    const response = await fetch(path, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options?.headers },
    });
    if (!response.ok) {
        const body = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new ApiClientError(response.status, body.message ?? 'Request failed');
    }
    return response.status === 204 ? undefined : response.json();
};
export const apiClient = {
    listScenarios: () => request('/api/scenarios'),
    getScenario: (id) => request(`/api/scenarios/${id}`),
    saveScenario: (scenario, name) => request('/api/scenarios', { method: 'POST', body: JSON.stringify({ name, assemblyLine: scenario.assemblyLine, isBaseline: scenario.isBaseline }) }),
    renameScenario: (id, name) => request(`/api/scenarios/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
    deleteScenario: (id) => request(`/api/scenarios/${id}`, { method: 'DELETE' }),
    runSimulation: (scenario) => request('/api/simulations', { method: 'POST', body: JSON.stringify({ scenario }) }),
};
