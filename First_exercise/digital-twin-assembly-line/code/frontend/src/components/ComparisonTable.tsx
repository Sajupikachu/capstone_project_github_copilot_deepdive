import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { KpiComparison } from '../services/scenarioService'
import type { SavedScenario } from '../models/domain'

interface ComparisonTableProps { comparisons: KpiComparison[]; baseline?: SavedScenario; candidate?: SavedScenario }

function ComparisonTable({ comparisons, baseline, candidate }: ComparisonTableProps) {
  return <div className="comparison-table" data-testid="comparison-table" role="table">
    <div className="comparison-row comparison-header" role="row"><span>Metric</span><span>Baseline</span><span>Candidate</span><span>Delta</span></div>
    {comparisons.map((comparison) => <div className="comparison-row" role="row" key={comparison.label}><span>{comparison.label}</span><span>{comparison.baseline.toFixed(1)}</span><span>{comparison.candidate.toFixed(1)}</span><span className={`delta-${comparison.direction}`}>{comparison.direction === 'improvement' ? <ArrowUpRight size={13} /> : comparison.direction === 'deterioration' ? <ArrowDownRight size={13} /> : null}{comparison.delta > 0 ? '+' : ''}{comparison.delta.toFixed(1)} ({comparison.percentDelta > 0 ? '+' : ''}{comparison.percentDelta.toFixed(1)}%)</span></div>)}
    <div className="comparison-row" role="row"><span>Bottleneck station</span><span>{baseline?.result.bottleneckStationIds.join(', ')}</span><span>{candidate?.result.bottleneckStationIds.join(', ')}</span><span className="delta-unchanged">See station details</span></div>
  </div>
}

export default ComparisonTable
