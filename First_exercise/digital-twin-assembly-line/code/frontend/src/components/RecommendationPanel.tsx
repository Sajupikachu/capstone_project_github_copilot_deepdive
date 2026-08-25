import { AlertTriangle, ArrowRight, Info, Wrench } from 'lucide-react'
import type { AssemblyLine, Recommendation } from '../models/domain'

interface RecommendationPanelProps {
  line: AssemblyLine
  recommendations: Recommendation[]
  onStationFocus: (stationId: string | undefined) => void
}

const icons = { high: AlertTriangle, medium: Wrench, low: Info }

function RecommendationPanel({ line, recommendations, onStationFocus }: RecommendationPanelProps) {
  return (
    <section className="recommendation-panel" aria-labelledby="recommendations-heading">
      <div className="subsection-heading"><div><h3 id="recommendations-heading">Recommended actions</h3><span className="subsection-copy">Rule-based improvement opportunities</span></div><span>{recommendations.length} found</span></div>
      {recommendations.length === 0 ? <div className="recommendation-empty"><Info size={16} /><span>No improvement signal detected for this scenario.</span></div> : <div className="recommendation-list" data-testid="recommendation-list">{recommendations.slice(0, 3).map((recommendation) => { const Icon = icons[recommendation.priority]; const stationName = line.stations.find((station) => station.id === recommendation.stationId)?.name; return <article className={`recommendation recommendation-${recommendation.priority}`} key={`${recommendation.title}-${recommendation.stationId ?? 'line'}`}><div className="recommendation-icon"><Icon size={16} /></div><div className="recommendation-body"><div className="recommendation-meta"><span>{recommendation.priority} priority</span>{stationName && <span>{stationName}</span>}</div><h4>{recommendation.title}</h4><p>{recommendation.reason}</p>{recommendation.estimatedImpactUnits !== undefined && <small>Modeled opportunity: {recommendation.estimatedImpactUnits.toFixed(1)} units / shift</small>}</div><button type="button" className="recommendation-arrow-btn" aria-label={`Go to ${stationName ?? 'bottleneck'} station`} onClick={() => onStationFocus(recommendation.stationId)}><ArrowRight className="recommendation-arrow" size={16} /></button></article> })}</div>}
    </section>
  )
}

export default RecommendationPanel
