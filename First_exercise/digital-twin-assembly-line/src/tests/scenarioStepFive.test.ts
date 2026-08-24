import { describe, expect, it } from 'vitest'
import { defaultSimulationScenario } from '../data/defaultAssemblyLine'
import type { SavedScenario } from '../models/domain'
import { generateRecommendations } from '../services/recommendationEngine'
import { compareScenarios } from '../services/scenarioService'
import { simulateScenario } from '../services/simulationEngine'

const scenarioWith = (changes: Partial<typeof defaultSimulationScenario.assemblyLine>): SavedScenario => {
  const scenario = { ...defaultSimulationScenario, assemblyLine: { ...defaultSimulationScenario.assemblyLine, ...changes } }
  const result = simulateScenario(scenario)
  return { ...scenario, result }
}

describe('scenario comparison and recommendations', () => {
  it('recommends maintenance and availability actions in priority order', () => {
    const scenario = scenarioWith({ stations: defaultSimulationScenario.assemblyLine.stations.map((station, index) => index === 0 ? { ...station, downtimePercent: 20, availabilityPercent: 80 } : station) })
    const recommendations = generateRecommendations(scenario.assemblyLine, scenario.result)

    expect(recommendations[0].priority).toBe('high')
    expect(recommendations.some((item) => item.dominantLossDriver === 'Downtime')).toBe(true)
    expect(recommendations.some((item) => item.dominantLossDriver === 'Availability')).toBe(true)
  })

  it('marks lower production loss as an improvement', () => {
    const baseline = scenarioWith({})
    const candidate = scenarioWith({ stations: defaultSimulationScenario.assemblyLine.stations.map((station) => ({ ...station, downtimePercent: 0, availabilityPercent: 100 })) })
    const lossComparison = compareScenarios(baseline, candidate).find((item) => item.label === 'Production loss')

    expect(lossComparison?.direction).toBe('improvement')
  })
})