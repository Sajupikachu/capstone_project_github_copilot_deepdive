import type { SimulationScenario } from '../models/domain'
import { defaultAssemblyLine } from './defaultAssemblyLine'

const cloneLine = (line: typeof defaultAssemblyLine) => ({
  ...line,
  stations: line.stations.map((station) => ({ ...station })),
})

export const demoBaselineScenario: SimulationScenario = {
  id: 'demo-baseline',
  name: 'Baseline shift',
  assemblyLine: cloneLine(defaultAssemblyLine),
  createdAt: '2026-08-24T00:00:00.000Z',
  isBaseline: true,
}

export const demoImprovementScenario: SimulationScenario = {
  id: 'demo-improvement',
  name: 'Inspection improvement',
  assemblyLine: {
    ...cloneLine(defaultAssemblyLine),
    stations: defaultAssemblyLine.stations.map((station) =>
      station.id === 'station-inspection'
        ? { ...station, cycleTimeSeconds: 45, downtimePercent: 1 }
        : { ...station },
    ),
  },
  createdAt: '2026-08-24T00:00:00.000Z',
  isBaseline: false,
}