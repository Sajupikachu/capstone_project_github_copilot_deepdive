export interface Station {
  id: string
  name: string
  sequence: number
  cycleTimeSeconds: number
  downtimePercent: number
  availabilityPercent: number
}

export interface AssemblyLine {
  id: string
  name: string
  stations: Station[]
  shiftDurationMinutes: number
  batchSize: number
}

export interface SimulationScenario {
  id: string
  name: string
  assemblyLine: AssemblyLine
  createdAt: string
  isBaseline: boolean
}

export interface StationResult {
  stationId: string
  effectiveTimeMinutes: number
  capacityUnits: number
  utilizationPercent: number
  isBottleneck: boolean
}

export interface SimulationResult {
  scenarioId: string
  stationResults: StationResult[]
  lineThroughputUnits: number
  completedOutputUnits: number
  throughputPerHour: number
  lineUtilizationPercent: number
  productionLossUnits: number
  bottleneckStationIds: string[]
  kpis: KPI[]
  recommendations: Recommendation[]
}

export interface KPI {
  name: string
  value: number | string
  unit: string
  status?: 'normal' | 'warning' | 'critical'
  delta?: number
}

export interface Recommendation {
  priority: 'high' | 'medium' | 'low'
  title: string
  reason: string
  estimatedImpactUnits?: number
  stationId?: string
  dominantLossDriver?: string
}

export interface SavedScenario extends SimulationScenario {
  result: SimulationResult
}