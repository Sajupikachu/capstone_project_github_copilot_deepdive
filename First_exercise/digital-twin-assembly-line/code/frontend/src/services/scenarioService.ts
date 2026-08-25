import type { SavedScenario, SimulationResult } from '../models/domain'

export interface KpiComparison {
  label: string
  baseline: number
  candidate: number
  delta: number
  percentDelta: number
  direction: 'improvement' | 'deterioration' | 'unchanged'
}

const comparisonMetrics = [
  ['Completed output', (result: SimulationResult) => result.completedOutputUnits],
  ['Throughput per hour', (result: SimulationResult) => result.throughputPerHour],
  ['Utilization', (result: SimulationResult) => result.lineUtilizationPercent],
  ['Production loss', (result: SimulationResult) => result.productionLossUnits],
] as const

export function compareScenarios(baseline: SavedScenario, candidate: SavedScenario): KpiComparison[] {
  return comparisonMetrics.map(([label, readValue]) => {
    const baselineValue = readValue(baseline.result)
    const candidateValue = readValue(candidate.result)
    const delta = candidateValue - baselineValue
    const isImprovement = label === 'Production loss' ? delta < 0 : delta > 0
    return {
      label,
      baseline: baselineValue,
      candidate: candidateValue,
      delta,
      percentDelta: baselineValue === 0 ? 0 : (delta / baselineValue) * 100,
      direction: delta === 0 ? 'unchanged' : isImprovement ? 'improvement' : 'deterioration',
    }
  })
}