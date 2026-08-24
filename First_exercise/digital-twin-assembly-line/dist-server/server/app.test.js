import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { defaultSimulationScenario } from '../src/data/defaultAssemblyLine';
import { createApp } from './app';
const createTestApp = () => request(createApp());
describe('digital twin API', () => {
    it('returns a healthy status', async () => {
        const response = await createTestApp().get('/api/health');
        expect(response.status).toBe(200);
        expect(response.body.status).toBe('ok');
    });
    it('runs a valid simulation through the API', async () => {
        const response = await createTestApp().post('/api/simulations').send({ scenario: defaultSimulationScenario });
        expect(response.status).toBe(200);
        expect(response.body.completedOutputUnits).toBeGreaterThan(0);
        expect(response.body.recommendations).toBeInstanceOf(Array);
    });
    it('rejects invalid simulation input at the API boundary', async () => {
        const response = await createTestApp().post('/api/simulations').send({
            scenario: {
                ...defaultSimulationScenario,
                assemblyLine: {
                    ...defaultSimulationScenario.assemblyLine,
                    stations: defaultSimulationScenario.assemblyLine.stations.map((station) => ({ ...station, cycleTimeSeconds: 0 })),
                },
            },
        });
        expect(response.status).toBe(400);
        expect(response.body.code).toBe('VALIDATION_ERROR');
    });
    it('supports scenario create, list, rename, retrieve, and delete', async () => {
        const app = createTestApp();
        const created = await app.post('/api/scenarios').send(defaultSimulationScenario);
        const scenarioId = created.body.id;
        expect(created.status).toBe(201);
        expect((await app.get('/api/scenarios')).body).toHaveLength(1);
        expect((await app.get(`/api/scenarios/${scenarioId}`)).body.name).toBe('Baseline');
        expect((await app.put(`/api/scenarios/${scenarioId}`).send({ name: 'Improved shift' })).body.name).toBe('Improved shift');
        expect((await app.delete(`/api/scenarios/${scenarioId}`)).status).toBe(204);
        expect((await app.get(`/api/scenarios/${scenarioId}`)).status).toBe(404);
    });
    it('returns a consistent not-found error', async () => {
        const response = await createTestApp().get('/api/scenarios/missing');
        expect(response.status).toBe(404);
        expect(response.body.code).toBe('SCENARIO_NOT_FOUND');
    });
});
