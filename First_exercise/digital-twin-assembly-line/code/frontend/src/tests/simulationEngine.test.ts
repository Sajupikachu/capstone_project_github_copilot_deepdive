import { describe, expect, it } from 'vitest'
import { defaultSimulationScenario } from '../data/defaultAssemblyLine'
import {
  calculateCompletedOutput,
  calculateEffectiveTimeMinutes,
  calculateStationCapacity,
  identifyBottleneckStationIds,
  simulateScenario,
} from '../services/simulationEngine'
import type { SimulationScenario } from '../models/domain'

const createScenario = (
  overrides: Partial<SimulationScenario['assemblyLine']> = {},
): SimulationScenario => ({
  ...defaultSimulationScenario,
  assemblyLine: {
    ...defaultSimulationScenario.assemblyLine,
    ...overrides,
  },
})

describe('simulation engine calculations', () => {
  it('calculates effective time and station capacity', () => {
    expect(calculateEffectiveTimeMinutes(480, 90, 10)).toBe(388.8)
    expect(calculateStationCapacity(388.8, 60)).toBe(388.8)
  })

  it('calculates the normal operating case and KPIs', () => {
    const result = simulateScenario(
      createScenario({
        shiftDurationMinutes: 60,
        batchSize: 10,
        stations: [
          { ...defaultSimulationScenario.assemblyLine.stations[0], cycleTimeSeconds: 30, downtimePercent: 0, availabilityPercent: 100 },
          { ...defaultSimulationScenario.assemblyLine.stations[1], cycleTimeSeconds: 60, downtimePercent: 0, availabilityPercent: 100 },
        ],
      }),
    )

    expect(result.lineThroughputUnits).toBe(60)
    expect(result.completedOutputUnits).toBe(60)
    expect(result.throughputPerHour).toBe(60)
    expect(result.bottleneckStationIds).toEqual(['station-assembly'])
    expect(result.kpis.map((kpi) => kpi.name)).toContain('Completed output')
  })

  it('returns zero capacity for 100% downtime and zero availability', () => {
    expect(
      simulateScenario(
        createScenario({
          stations: defaultSimulationScenario.assemblyLine.stations.map(
            (station) => ({ ...station, downtimePercent: 100 }),
          ),
        }),
      ).lineThroughputUnits,
    ).toBe(0)
    expect(
      simulateScenario(
        createScenario({
          stations: defaultSimulationScenario.assemblyLine.stations.map(
            (station) => ({ ...station, availabilityPercent: 0 }),
          ),
        }),
      ).lineThroughputUnits,
    ).toBe(0)
  })

  it('rejects a line with fewer than two stations', () => {
    expect(() => simulateScenario(createScenario({ stations: [defaultSimulationScenario.assemblyLine.stations[0]] }))).toThrow('At least two stations')
  })

  it('rejects invalid cycle time', () => {
    expect(() => calculateStationCapacity(60, 0)).toThrow(RangeError)
    expect(() =>
      simulateScenario(
        createScenario({
          stations: [
            { ...defaultSimulationScenario.assemblyLine.stations[0], cycleTimeSeconds: -1 },
            { ...defaultSimulationScenario.assemblyLine.stations[1] },
          ],
        }),
      ),
    ).toThrow('Cycle time')
  })

  it('identifies tied bottlenecks', () => {
    expect(
      identifyBottleneckStationIds([
        { stationId: 'a', capacityUnits: 100 },
        { stationId: 'b', capacityUnits: 100 },
        { stationId: 'c', capacityUnits: 120 },
      ]),
    ).toEqual(['a', 'b'])
  })

  it('rounds output down to complete batches', () => {
    expect(calculateCompletedOutput(5, 10)).toBe(0)
    expect(calculateCompletedOutput(95, 10)).toBe(90)
    expect(calculateCompletedOutput(250, 100)).toBe(200)
  })

  it('rejects invalid percentages and non-positive batch sizes', () => {
    expect(() => calculateEffectiveTimeMinutes(60, 101, 0)).toThrow('Availability')
    expect(() => calculateEffectiveTimeMinutes(60, 100, -1)).toThrow('Downtime')
    expect(() => simulateScenario(createScenario({ batchSize: 0 }))).toThrow('Batch size')
  })

  it('keeps zero-capacity results finite and marks the unavailable station', () => {
    const result = simulateScenario(createScenario({ stations: defaultSimulationScenario.assemblyLine.stations.map((station, index) => index === 0 ? { ...station, availabilityPercent: 0 } : station) }))
    const unavailable = result.stationResults.find((station) => station.stationId === 'station-loading')

    expect(unavailable?.capacityUnits).toBe(0)
    expect(unavailable?.utilizationPercent).toBe(0)
    expect(result.lineThroughputUnits).toBe(0)
    expect(Number.isFinite(result.productionLossUnits)).toBe(true)
  })
})