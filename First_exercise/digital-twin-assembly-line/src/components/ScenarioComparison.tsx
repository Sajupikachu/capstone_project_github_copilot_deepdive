import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import type { SavedScenario } from '../models/domain'
import { compareScenarios } from '../services/scenarioService'

interface ScenarioComparisonProps {
  scenarios: SavedScenario[]
  baselineId: string
  candidateId: string
  onBaselineChange: (id: string) => void
  onCandidateChange: (id: string) => void
  onRename: (scenario: SavedScenario) => void
  onDelete: (id: string) => void
}

function ScenarioComparison({ scenarios, baselineId, candidateId, onBaselineChange, onCandidateChange, onRename, onDelete }: ScenarioComparisonProps) {
  const baseline = scenarios.find((scenario) => scenario.id === baselineId)
  const candidate = scenarios.find((scenario) => scenario.id === candidateId)
  const comparisons = baseline && candidate ? compareScenarios(baseline, candidate) : []
  const chartData = comparisons.map((comparison) => ({ name: comparison.label, Baseline: Number(comparison.baseline.toFixed(1)), Candidate: Number(comparison.candidate.toFixed(1)) }))

  return (
    <section className="comparison-panel">
      <div className="section-heading"><div><p className="eyebrow">What-if analysis</p><h2>Compare scenarios</h2></div><span className="field-note">{scenarios.length} saved</span></div>
      {scenarios.length < 2 ? (
        <div className="comparison-empty"><p>Save a second simulation to compare baseline and improvement results.</p></div>
      ) : (
        <>
          <div className="scenario-selectors">
            <label className="field"><span>Baseline</span><select value={baselineId} onChange={(event) => onBaselineChange(event.target.value)}>{scenarios.map((scenario) => <option value={scenario.id} key={scenario.id}>{scenario.name}</option>)}</select></label>
            <label className="field"><span>Candidate</span><select value={candidateId} onChange={(event) => onCandidateChange(event.target.value)}>{scenarios.map((scenario) => <option value={scenario.id} key={scenario.id}>{scenario.name}</option>)}</select></label>
          </div>
          <div className="saved-scenarios">{scenarios.map((scenario) => <div className="saved-scenario" key={scenario.id}><span>{scenario.name}{scenario.isBaseline && <small> baseline</small>}</span><div><button type="button" className="icon-button" onClick={() => onRename(scenario)} title={`Rename ${scenario.name}`} aria-label={`Rename ${scenario.name}`}><Pencil size={14} /></button><button type="button" className="icon-button danger" onClick={() => onDelete(scenario.id)} title={`Delete ${scenario.name}`} aria-label={`Delete ${scenario.name}`}><Trash2 size={14} /></button></div></div>)}</div>
          {comparisons.length > 0 && <div className="comparison-content"><div className="comparison-table" role="table"><div className="comparison-row comparison-header" role="row"><span>Metric</span><span>Baseline</span><span>Candidate</span><span>Delta</span></div>{comparisons.map((comparison) => <div className="comparison-row" role="row" key={comparison.label}><span>{comparison.label}</span><span>{comparison.baseline.toFixed(1)}</span><span>{comparison.candidate.toFixed(1)}</span><span className={`delta-${comparison.direction}`}>{comparison.direction === 'improvement' ? <ArrowUpRight size={13} /> : comparison.direction === 'deterioration' ? <ArrowDownRight size={13} /> : null}{comparison.delta > 0 ? '+' : ''}{comparison.delta.toFixed(1)} ({comparison.percentDelta > 0 ? '+' : ''}{comparison.percentDelta.toFixed(1)}%)</span></div>)}<div className="comparison-row" role="row"><span>Bottleneck station</span><span>{baseline?.result.bottleneckStationIds.join(', ')}</span><span>{candidate?.result.bottleneckStationIds.join(', ')}</span><span className="delta-unchanged">See station details</span></div></div><div className="comparison-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#d7dbd2" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#6b726c', fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#6b726c', fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="Baseline" fill="#9aaba0" radius={[3, 3, 0, 0]} /><Bar dataKey="Candidate" fill="#1d6b50" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div>}
        </>
      )}
    </section>
  )
}

export default ScenarioComparison
