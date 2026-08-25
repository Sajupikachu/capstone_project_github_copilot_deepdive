import { AlertTriangle, CheckCircle2, CircleOff, Wrench } from 'lucide-react'
import type { AssemblyLine, SimulationResult, StationResult } from '../models/domain'

interface AssemblyLineVisualizationProps {
  line: AssemblyLine
  result: SimulationResult
}

type StationStatus = 'normal' | 'high' | 'bottleneck' | 'unavailable'

const getStatus = (station: StationResult): StationStatus => {
  if (station.effectiveTimeMinutes === 0) return 'unavailable'
  if (station.isBottleneck) return 'bottleneck'
  if (station.utilizationPercent >= 90) return 'high'
  return 'normal'
}

const statusDetails: Record<StationStatus, { label: string; icon: typeof CheckCircle2 }> = {
  normal: { label: 'Normal', icon: CheckCircle2 },
  high: { label: 'High utilization', icon: Wrench },
  bottleneck: { label: 'Bottleneck', icon: AlertTriangle },
  unavailable: { label: 'Unavailable', icon: CircleOff },
}

function AssemblyLineVisualization({ line, result }: AssemblyLineVisualizationProps) {
  return (
    <section className="line-section" aria-labelledby="line-heading">
      <div className="subsection-heading"><div><h3 id="line-heading">Assembly-line status</h3><span className="subsection-copy">Production sequence and station health</span></div><div className="status-legend"><span><i className="legend-dot normal" />Normal</span><span><i className="legend-dot high" />High</span><span><i className="legend-dot bottleneck" />Bottleneck</span></div></div>
      <div className="line-track" data-testid="line-track">
        {line.stations.map((station, index) => {
          const stationResult = result.stationResults.find((item) => item.stationId === station.id)
          if (!stationResult) return null
          const status = getStatus(stationResult)
          const details = statusDetails[status]
          const StatusIcon = details.icon
          return (
            <div className="line-node-wrap" key={station.id}>
              <article id={`line-node-${station.id}`} className={`line-node node-${status}`} data-testid={`line-node-${station.id}`}>
                <div className="node-header"><span className="node-sequence">{String(index + 1).padStart(2, '0')}</span><StatusIcon size={17} /></div>
                <h4>{station.name}</h4>
                <span className="node-status">{details.label}</span>
                <dl><div><dt>Cycle</dt><dd>{station.cycleTimeSeconds}s</dd></div><div><dt>Capacity</dt><dd>{stationResult.capacityUnits.toFixed(1)}</dd></div><div><dt>Utilization</dt><dd>{stationResult.utilizationPercent.toFixed(1)}%</dd></div></dl>
              </article>
              {index < line.stations.length - 1 && <span className="flow-arrow" aria-hidden="true">→</span>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default AssemblyLineVisualization
