import { useEffect, useState } from 'react'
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
import { apiClient } from './services/apiClient'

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
  const [loading, setLoading] = useState(false)

  const handleStationFocus = (stationId: string | undefined) => {
    const targetId = stationId ?? result?.bottleneckStationIds[0]
    if (!targetId) return

    const node = document.getElementById(`line-node-${targetId}`)
    if (!node) return

    node.scrollIntoView({ behavior: 'smooth', block: 'center' })
    node.classList.add('node-highlighted')
    window.setTimeout(() => node.classList.remove('node-highlighted'), 1500)
  }

  useEffect(() => {
    apiClient.listScenarios().then((scenarios) => {
      setSavedScenarios(scenarios)
      const baseline = scenarios.find((scenario) => scenario.isBaseline)
      setBaselineId(baseline?.id ?? '')
      setCandidateId(scenarios.find((scenario) => scenario.id !== baseline?.id)?.id ?? '')
    }).catch(() => setNotice('Backend unavailable; start the API to sync scenarios'))
  }, [])

  const runSimulation = async () => {
    setLoading(true)
    try {
      const nextResult = await apiClient.runSimulation(createScenario(cloneLine(line)))
      setResult(nextResult)
      setErrors({})
      setNotice('Simulation completed')
    } catch (error) {
      setResult(null)
      setNotice('')
      setErrors({ form: error instanceof Error ? error.message : 'Simulation request failed' })
    } finally {
      setLoading(false)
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

  const loadDemo = async () => {
    setLoading(true)
    const [baselineResult, improvementResult] = await Promise.all([
      apiClient.runSimulation(demoBaselineScenario),
      apiClient.runSimulation(demoImprovementScenario),
    ])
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
    setLoading(false)
  }

  const saveScenario = async () => {
    if (!result) {
      setNotice('Run a simulation before saving')
      return
    }
    try {
      const scenario = createScenario(cloneLine(line))
      const savedScenario = await apiClient.saveScenario(scenario, scenarioName.trim() || `Scenario ${savedScenarios.length + 1}`)
      setSavedScenarios((current) => [...current, savedScenario])
      if (savedScenarios.length === 0) setBaselineId(savedScenario.id)
      else setCandidateId(savedScenario.id)
      setNotice('Scenario saved')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Scenario save failed')
    }
  }

  const renameScenario = async (id: string, name: string) => {
    try {
      const updated = await apiClient.renameScenario(id, name)
      setSavedScenarios((current) => current.map((item) => item.id === id ? updated : item))
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Scenario rename failed')
    }
  }

  const deleteScenario = async (id: string) => {
    try {
      await apiClient.deleteScenario(id)
      const remaining = savedScenarios.filter((scenario) => scenario.id !== id)
      setSavedScenarios(remaining)
      if (baselineId === id) setBaselineId(remaining[0]?.id ?? '')
      if (candidateId === id) setCandidateId(remaining.find((scenario) => scenario.id !== baselineId)?.id ?? '')
      setNotice('Scenario deleted')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Scenario delete failed')
    }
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
          loading={loading}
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
              <RecommendationPanel line={line} recommendations={result.recommendations} onStationFocus={handleStationFocus} />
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
