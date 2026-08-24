export const defaultAssemblyLine = {
    id: 'line-001',
    name: 'Demo Assembly Line',
    shiftDurationMinutes: 480,
    batchSize: 100,
    stations: [
        {
            id: 'station-loading',
            name: 'Onboard',
            sequence: 1,
            cycleTimeSeconds: 30,
            downtimePercent: 5,
            availabilityPercent: 100,
        },
        {
            id: 'station-assembly',
            name: 'Assembly',
            sequence: 2,
            cycleTimeSeconds: 45,
            downtimePercent: 8,
            availabilityPercent: 98,
        },
        {
            id: 'station-inspection',
            name: 'Inspection',
            sequence: 3,
            cycleTimeSeconds: 60,
            downtimePercent: 3,
            availabilityPercent: 100,
        },
        {
            id: 'station-packaging',
            name: 'Packaging',
            sequence: 4,
            cycleTimeSeconds: 40,
            downtimePercent: 6,
            availabilityPercent: 99,
        },
    ],
};
export const defaultSimulationScenario = {
    id: 'scenario-baseline',
    name: 'Baseline',
    assemblyLine: defaultAssemblyLine,
    createdAt: '2026-08-24T00:00:00.000Z',
    isBaseline: true,
};
