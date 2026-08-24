import type {
  AssemblyLine,
  KPI,
  SimulationResult,
  SimulationScenario,
  Station,
  StationResult,
} from '../models/domain'
import { generateRecommendations } from './recommendationEngine'

const CAPACITY_TOLERANCE = 1e-9

function assertFinitePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} must be a finite number greater than zero`)
  }
}

function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`)
  }
}

function validateStation(station: Station): void {
  if (station.name.trim().length === 0) {
    throw new RangeError('Station name is required')
  }

  assertFinitePositive(station.cycleTimeSeconds, 'Cycle time')
  assertPercentage(station.downtimePercent, 'Downtime')
  assertPercentage(station.availabilityPercent, 'Availability')
}

function validateAssemblyLine(line: AssemblyLine): void {
  assertFinitePositive(line.shiftDurationMinutes, 'Shift duration')
  assertFinitePositive(line.batchSize, 'Batch size')

  if (!Number.isInteger(line.batchSize)) {
    throw new RangeError('Batch size must be a whole number')
  }

  if (line.stations.length < 2) {
    throw new RangeError('At least two stations are required')
  }

  line.stations.forEach(validateStation)
}

/** Returns available production time after downtime and availability losses. */
export function calculateEffectiveTimeMinutes(
  shiftDurationMinutes: number,
  availabilityPercent: number,
  downtimePercent: number,
): number {
  assertFinitePositive(shiftDurationMinutes, 'Shift duration')
  assertPercentage(availabilityPercent, 'Availability')
  assertPercentage(downtimePercent, 'Downtime')

  return (
    shiftDurationMinutes *
    (availabilityPercent / 100) *
    (1 - downtimePercent / 100)
  )
}

export function calculateStationCapacity(
  effectiveTimeMinutes: number,
  cycleTimeSeconds: number,
): number {
  assertFinitePositive(effectiveTimeMinutes, 'Effective time')
  assertFinitePositive(cycleTimeSeconds, 'Cycle time')

  return (effectiveTimeMinutes * 60) / cycleTimeSeconds
}

export function identifyBottleneckStationIds(
  stationResults: Pick<StationResult, 'stationId' | 'capacityUnits'>[],
): string[] {
  if (stationResults.length === 0) {
    throw new RangeError('At least one station result is required')
  }

  const minimumCapacity = Math.min(
    ...stationResults.map((station) => station.capacityUnits),
  )

  return stationResults
    .filter(
      (station) =>
        Math.abs(station.capacityUnits - minimumCapacity) <= CAPACITY_TOLERANCE,
    )
    .map((station) => station.stationId)
}

export function calculateCompletedOutput(
  lineThroughputUnits: number,
  batchSize: number,
): number {
  assertFinitePositive(lineThroughputUnits, 'Line throughput')
  assertFinitePositive(batchSize, 'Batch size')

  return Math.floor(lineThroughputUnits / batchSize) * batchSize
}

function createKpis(
  lineThroughputUnits: number,
  completedOutputUnits: number,
  throughputPerHour: number,
  productionLossUnits: number,
  bottleneckStationIds: string[],
  stationResults: StationResult[],
): KPI[] {
  return [
    { name: 'Line throughput', value: lineThroughputUnits, unit: 'units/shift' },
    { name: 'Completed output', value: completedOutputUnits, unit: 'units' },
    { name: 'Throughput per hour', value: throughputPerHour, unit: 'units/hour' },
    { name: 'Production loss', value: productionLossUnits, unit: 'units/shift' },
    {
      name: 'Bottleneck stations',
      value: bottleneckStationIds.join(', '),
      unit: 'station IDs',
    },
    ...stationResults.map((station) => ({
      name: `Utilization: ${station.stationId}`,
      value: station.utilizationPercent,
      unit: '%',
    })),
  ]
}

export function simulateScenario(
  scenario: SimulationScenario,
): SimulationResult {
  validateAssemblyLine(scenario.assemblyLine)

  const { assemblyLine } = scenario
  const stationResults = assemblyLine.stations.map((station) => {
    const effectiveTimeMinutes = calculateEffectiveTimeMinutes(
      assemblyLine.shiftDurationMinutes,
      station.availabilityPercent,
      station.downtimePercent,
    )
    const capacityUnits =
      effectiveTimeMinutes === 0
        ? 0
        : calculateStationCapacity(effectiveTimeMinutes, station.cycleTimeSeconds)

    return {
      stationId: station.id,
      effectiveTimeMinutes,
      capacityUnits,
      utilizationPercent: 0,
      isBottleneck: false,
    }
  })

  const bottleneckStationIds = identifyBottleneckStationIds(stationResults)
  const lineThroughputUnits = Math.min(
    ...stationResults.map((station) => station.capacityUnits),
  )
  const completedOutputUnits =
    lineThroughputUnits === 0
      ? 0
      : calculateCompletedOutput(lineThroughputUnits, assemblyLine.batchSize)
  const throughputPerHour =
    (lineThroughputUnits / assemblyLine.shiftDurationMinutes) * 60

  const finalizedStationResults = stationResults.map((station, index) => {
    const sourceStation = assemblyLine.stations[index]
    const utilizationPercent =
      station.effectiveTimeMinutes === 0
        ? 0
        : (lineThroughputUnits * sourceStation.cycleTimeSeconds) /
            (station.effectiveTimeMinutes * 60) *
          100

    return {
      ...station,
      utilizationPercent,
      isBottleneck: bottleneckStationIds.includes(station.stationId),
    }
  })

  const baselineCapacity = Math.min(
    ...assemblyLine.stations.map(
      (station) =>
        (assemblyLine.shiftDurationMinutes * 60) / station.cycleTimeSeconds,
    ),
  )
  const productionLossUnits = Math.max(0, baselineCapacity - lineThroughputUnits)
  const lineUtilizationPercent =
    baselineCapacity === 0 ? 0 : (lineThroughputUnits / baselineCapacity) * 100

  const result: SimulationResult = {
    scenarioId: scenario.id,
    stationResults: finalizedStationResults,
    lineThroughputUnits,
    completedOutputUnits,
    throughputPerHour,
    lineUtilizationPercent,
    productionLossUnits,
    bottleneckStationIds,
    kpis: createKpis(
      lineThroughputUnits,
      completedOutputUnits,
      throughputPerHour,
      productionLossUnits,
      bottleneckStationIds,
      finalizedStationResults,
    ),
    recommendations: [],
  }

  result.recommendations = generateRecommendations(assemblyLine, result)
  return result
}