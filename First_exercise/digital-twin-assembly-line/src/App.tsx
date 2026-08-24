import { useState } from 'react'
import { Activity, Check, Factory } from 'lucide-react'
import './App.css'
import AssemblyLineVisualization from './components/AssemblyLineVisualization'
import ConfigurationPanel from './components/ConfigurationPanel'
import KpiCards from './components/KpiCards'
import RecommendationPanel from './components/RecommendationPanel'
import ScenarioComparison from './components/ScenarioComparison'
import SimulationCharts from './components/SimulationCharts'
import { defaultAssemblyLine } from './data/defaultAssemblyLine'
import { demoBaselineScenario, demoImprovementScenario } from './data/demoScenarios'
import type { AssemblyLine, SavedScenario, SimulationResult } from './models/domain'
import { simulateScenario } from './services/simulationEngine'

const cloneLine = (line: AssemblyLine): AssemblyLine => ({
  ...line,
  stations: line.stations.map((station) => ({ ...station })),
})

const createScenario = (line: AssemblyLine) => ({
  id: 'scenario-active',
  name: line.name || 'Active scenario',
  assemblyLine: line,
  createdAt: new Date().toISOString(),
  isBaseline: true,
})

function App() {
  const [line, setLine] = useState(() => cloneLine(defaultAssemblyLine))
  const [result, setResult] = useState<SimulationResult | null>(null)
  const [scenarioName, setScenarioName] = useState('Baseline')
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([])
  const [baselineId, setBaselineId] = useState('')
  const [candidateId, setCandidateId] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')

  const runSimulation = () => {
    try {
      const nextResult = simulateScenario(createScenario(cloneLine(line)))
      setResult(nextResult)
      setErrors({})
      setNotice('Simulation completed')
    } catch (error) {
      setResult(null)
      setNotice('')
      setErrors({ form: error instanceof Error ? error.message : 'Invalid configuration' })
    }
  }

  const reset = () => {
    setLine(cloneLine(defaultAssemblyLine))
    setResult(null)
    setErrors({})
    setNotice('Configuration reset')
  }

  const loadSample = () => {
    setLine(cloneLine(defaultAssemblyLine))
    setResult(null)
    setErrors({})
    setNotice('Sample line loaded')
  }

  const loadDemo = () => {
    const baselineResult = simulateScenario(demoBaselineScenario)
    const improvementResult = simulateScenario(demoImprovementScenario)
    setLine(cloneLine(demoBaselineScenario.assemblyLine))
    setResult(baselineResult)
    setScenarioName(demoImprovementScenario.name)
    setSavedScenarios([
      { ...demoBaselineScenario, assemblyLine: cloneLine(demoBaselineScenario.assemblyLine), result: baselineResult },
      { ...demoImprovementScenario, assemblyLine: cloneLine(demoImprovementScenario.assemblyLine), result: improvementResult },
    ])
    setBaselineId(demoBaselineScenario.id)
    setCandidateId(demoImprovementScenario.id)
    setErrors({})
    setNotice('Demo scenarios loaded')
  }

  const saveScenario = () => {
    if (!result) {
      setNotice('Run a simulation before saving')
      return
    }
    const id = `scenario-${Date.now()}`
    const isBaseline = savedScenarios.length === 0
    const savedScenario: SavedScenario = {
      ...createScenario(cloneLine(line)),
      id,
      name: scenarioName.trim() || `Scenario ${savedScenarios.length + 1}`,
      isBaseline,
      result: { ...result, scenarioId: id },
    }
    setSavedScenarios((current) => [...current, savedScenario])
    if (isBaseline) setBaselineId(id)
    else setCandidateId(id)
    setNotice('Scenario saved for this session')
  }

  const renameScenario = (scenario: SavedScenario) => {
    const nextName = window.prompt('Enter a new scenario name', scenario.name)?.trim()
    if (!nextName) return
    setSavedScenarios((current) => current.map((item) => item.id === scenario.id ? { ...item, name: nextName } : item))
  }

  const deleteScenario = (id: string) => {
    const remaining = savedScenarios.filter((scenario) => scenario.id !== id)
    setSavedScenarios(remaining)
    if (baselineId === id) setBaselineId(remaining[0]?.id ?? '')
    if (candidateId === id) setCandidateId(remaining.find((scenario) => scenario.id !== baselineId)?.id ?? '')
    setNotice('Scenario deleted')
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><Factory size={22} strokeWidth={2.5} /></div>
          <div>
            <p className="eyebrow">Operations intelligence</p>
            <h1>Assembly line twin</h1>
          </div>
        </div>
        <div className="header-status"><span className="status-dot" aria-hidden="true" /> Local simulation</div>
      </header>

      <section className="intro-row">
        <div>
          <p className="eyebrow">Scenario workspace</p>
          <h2>Configure your line</h2>
          <p className="intro-copy">Model shift capacity, expose the constraint, and create a reliable starting point for improvement conversations.</p>
        </div>
        <div className="intro-metric"><Activity size={18} /><span>{line.stations.length} stations configured</span></div>
      </section>

      <div className="workspace-grid">
        <ConfigurationPanel
          line={line}
          scenarioName={scenarioName}
          errors={errors}
          onChange={setLine}
          onScenarioNameChange={setScenarioName}
          onRun={runSimulation}
          onReset={reset}
          onLoadSample={loadSample}
          onLoadDemo={loadDemo}
          onSave={saveScenario}
        />

        <section className="results-panel" aria-live="polite">
          <div className="section-heading">
            <div><p className="eyebrow">Simulation output</p><h2>Results</h2></div>
            {notice && <span className="notice"><Check size={15} /> {notice}</span>}
          </div>
          {result ? (
            <div className="result-content">
              <KpiCards line={line} result={result} />
              <AssemblyLineVisualization line={line} result={result} />
              <SimulationCharts line={line} result={result} />
              <RecommendationPanel line={line} recommendations={result.recommendations} />
            </div>
          ) : (
            <div className="empty-results"><div className="empty-icon"><Activity size={22} /></div><h3>Ready when you are</h3><p>Configure the line, then run a simulation to see capacity, station status, and bottleneck results here.</p></div>
          )}
        </section>
      </div>
      <ScenarioComparison
        scenarios={savedScenarios}
        baselineId={baselineId}
        candidateId={candidateId}
        onBaselineChange={setBaselineId}
        onCandidateChange={setCandidateId}
        onRename={renameScenario}
        onDelete={deleteScenario}
      />
    </main>
  )
}

export default App
