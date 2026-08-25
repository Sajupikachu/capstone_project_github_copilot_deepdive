import { AlertTriangle, Gauge, Layers3, Timer, TrendingDown, Workflow } from 'lucide-react'
import type { AssemblyLine, SimulationResult } from '../models/domain'

interface KpiCardsProps {
  line: AssemblyLine
  result: SimulationResult
}

const formatNumber = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 1 })

function KpiCards({ line, result }: KpiCardsProps) {
  const bottleneckNames = result.bottleneckStationIds.map((id) => line.stations.find((station) => station.id === id)?.name ?? id).join(', ')
  const cards = [
    { label: 'Completed output', value: formatNumber(result.completedOutputUnits), unit: 'units / shift', icon: Layers3, tone: 'primary' },
    { label: 'Line capacity', value: formatNumber(result.lineThroughputUnits), unit: 'potential units / shift', icon: Workflow, tone: 'neutral' },
    { label: 'Throughput per hour', value: formatNumber(result.throughputPerHour), unit: 'units / hour', icon: Timer, tone: 'neutral' },
    { label: 'Line utilization', value: `${formatNumber(result.lineUtilizationPercent)}%`, unit: 'against baseline capacity', icon: Gauge, tone: result.lineUtilizationPercent >= 90 ? 'warning' : 'neutral' },
    { label: 'Production loss', value: formatNumber(result.productionLossUnits), unit: 'units / shift', icon: TrendingDown, tone: result.productionLossUnits > 0 ? 'warning' : 'neutral' },
    { label: 'Bottleneck station', value: bottleneckNames, unit: 'lowest effective capacity', icon: AlertTriangle, tone: 'critical' },
  ]

  return (
    <section className="kpi-section" aria-labelledby="kpi-heading">
      <div className="subsection-heading"><h3 id="kpi-heading">Key performance indicators</h3><span>Latest run</span></div>
      <div className="kpi-grid" data-testid="kpi-grid">
        {cards.map(({ label, value, unit, icon: Icon, tone }) => (
          <article className={`kpi-card kpi-${tone}`} data-testid={`kpi-card-${label.toLowerCase().replaceAll(' ', '-')}`} key={label}>
            <div className="kpi-topline"><span>{label}</span><Icon size={17} /></div>
            <strong>{value}</strong>
            <small>{unit}</small>
          </article>
        ))}
      </div>
    </section>
  )
}

export default KpiCards
