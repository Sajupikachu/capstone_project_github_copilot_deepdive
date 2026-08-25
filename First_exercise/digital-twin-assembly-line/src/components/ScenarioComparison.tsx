import type { SavedScenario } from '../models/domain'
import { compareScenarios } from '../services/scenarioService'
import ComparisonChart from './ComparisonChart'
import ComparisonTable from './ComparisonTable'
import ScenarioRow from './ScenarioRow'
import ScenarioSelector from './ScenarioSelector'

interface ScenarioComparisonProps {
  scenarios: SavedScenario[]
  baselineId: string
  candidateId: string
  onBaselineChange: (id: string) => void
  onCandidateChange: (id: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}

function ScenarioComparison({ scenarios, baselineId, candidateId, onBaselineChange, onCandidateChange, onRename, onDelete }: ScenarioComparisonProps) {
  const baseline = scenarios.find((scenario) => scenario.id === baselineId)
  const candidate = scenarios.find((scenario) => scenario.id === candidateId)
  const comparisons = baseline && candidate ? compareScenarios(baseline, candidate) : []
  const chartData = comparisons.map((comparison) => ({ name: comparison.label, Baseline: Number(comparison.baseline.toFixed(1)), Candidate: Number(comparison.candidate.toFixed(1)) }))

  return <section className="comparison-panel">
    <div className="section-heading"><div><p className="eyebrow">What-if analysis</p><h2>Compare scenarios</h2></div><span className="field-note">{scenarios.length} saved</span></div>
    {scenarios.length < 2 ? <div className="comparison-empty"><p>Save a second simulation to compare baseline and improvement results.</p></div> : <>
      <div className="scenario-selectors"><ScenarioSelector scenarios={scenarios} value={baselineId} label="Baseline" onChange={onBaselineChange} /><ScenarioSelector scenarios={scenarios} value={candidateId} label="Candidate" onChange={onCandidateChange} /></div>
      <div className="saved-scenarios" data-testid="saved-scenarios">{scenarios.map((scenario) => <ScenarioRow scenario={scenario} onRename={onRename} onDelete={onDelete} key={scenario.id} />)}</div>
      {comparisons.length > 0 && <div className="comparison-content"><ComparisonTable comparisons={comparisons} baseline={baseline} candidate={candidate} /><ComparisonChart chartData={chartData} /></div>}
    </>}
  </section>
}

export default ScenarioComparison
