import { ArrowDown, ArrowUp, Play, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import type { AssemblyLine, Station } from '../models/domain'
import { useDebouncedCallback } from '../hooks/useDebouncedCallback'

interface ConfigurationPanelProps {
  line: AssemblyLine
  scenarioName: string
  errors: Record<string, string>
  onChange: (line: AssemblyLine) => void
  onScenarioNameChange: (name: string) => void
  onRun: () => void
  loading: boolean
  onReset: () => void
  onLoadSample: () => void
  onLoadDemo: () => void
  onSave: () => void
}

type StationField = 'name' | 'cycleTimeSeconds' | 'downtimePercent' | 'availabilityPercent'

const fieldLabels: Record<StationField, string> = {
  name: 'Station name',
  cycleTimeSeconds: 'Cycle time (sec)',
  downtimePercent: 'Downtime (%)',
  availabilityPercent: 'Availability (%)',
}

function ConfigurationPanel({ line, scenarioName, errors, onChange, onScenarioNameChange, onRun, loading, onReset, onLoadSample, onLoadDemo, onSave }: ConfigurationPanelProps) {
  const updateLine = (updates: Partial<AssemblyLine>) => onChange({ ...line, ...updates })
  const displayValue = (value: string | number) => typeof value === 'number' && Number.isNaN(value) ? '' : value

  const updateStation = (stationId: string, field: StationField, value: string) => {
    const nextValue = field === 'name' ? value : Number(value)
    onChange({ ...line, stations: line.stations.map((station) => station.id === stationId ? { ...station, [field]: nextValue } : station) })
  }

  const updateNumericStationField = useDebouncedCallback(updateStation)

  const addStation = () => {
    const stationNumber = line.stations.length + 1
    const newStation: Station = {
      id: `station-${crypto.randomUUID()}`,
      name: `Station ${stationNumber}`,
      sequence: stationNumber,
      cycleTimeSeconds: 45,
      downtimePercent: 0,
      availabilityPercent: 100,
    }
    updateLine({ stations: [...line.stations, newStation] })
  }

  const removeStation = (stationId: string) => updateLine({
    stations: line.stations.filter((station) => station.id !== stationId).map((station, index) => ({ ...station, sequence: index + 1 })),
  })

  const moveStation = (stationIndex: number, direction: -1 | 1) => {
    const targetIndex = stationIndex + direction
    if (targetIndex < 0 || targetIndex >= line.stations.length) return
    const stations = [...line.stations]
    const [movedStation] = stations.splice(stationIndex, 1)
    stations.splice(targetIndex, 0, movedStation)
    updateLine({ stations: stations.map((station, index) => ({ ...station, sequence: index + 1 })) })
  }

  return (
    <section className="configuration-panel">
      <div className="section-heading"><div><p className="eyebrow">Inputs</p><h2>Line configuration</h2></div><span className="field-note">Times in minutes unless noted</span></div>
      {errors.form && <div className="form-error" role="alert">{errors.form}</div>}

      <div className="global-fields">
        <label className="field"><span>Scenario name</span><input value={scenarioName} onChange={(event) => onScenarioNameChange(event.target.value)} placeholder="e.g. Baseline" /></label>
        <label className="field field-wide"><span>Assembly-line name</span><input value={line.name} onChange={(event) => updateLine({ name: event.target.value })} placeholder="e.g. Line A" /></label>
        <label className="field"><span>Shift duration</span><div className="input-with-unit"><input type="number" min="1" value={displayValue(line.shiftDurationMinutes)} onChange={(event) => updateLine({ shiftDurationMinutes: Number(event.target.value) })} aria-invalid={Boolean(errors.shiftDurationMinutes)} /><em>min</em></div>{errors.shiftDurationMinutes && <small className="field-error">{errors.shiftDurationMinutes}</small>}</label>
        <label className="field"><span>Batch size</span><div className="input-with-unit"><input type="number" min="1" step="1" value={displayValue(line.batchSize)} onChange={(event) => updateLine({ batchSize: Number(event.target.value) })} aria-invalid={Boolean(errors.batchSize)} /><em>units</em></div>{errors.batchSize && <small className="field-error">{errors.batchSize}</small>}</label>
      </div>

      <div className="station-heading"><div><h3>Stations</h3><p>Arrange each work center in production sequence.</p></div><button className="button button-secondary button-small" type="button" onClick={addStation} disabled={line.stations.length >= 20} title={line.stations.length >= 20 ? 'Maximum 20 stations allowed' : undefined}><Plus size={16} /> Add station</button></div>
      <div className="station-list">
        {line.stations.map((station, index) => (
          <div className="station-card" data-testid={`station-card-${index}`} key={station.id}>
            <div className="station-index">{String(index + 1).padStart(2, '0')}</div>
            <div className="station-fields">
              {(Object.keys(fieldLabels) as StationField[]).map((field) => (
                <label className={field === 'name' ? 'field station-name-field' : 'field'} key={field}>
                  <span>{fieldLabels[field]}</span>
                  <input type={field === 'name' ? 'text' : 'number'} min={field === 'name' ? undefined : '0'} max={field === 'name' || field === 'cycleTimeSeconds' ? undefined : '100'} step={field === 'name' ? undefined : '0.1'} value={displayValue(station[field])} onChange={(event) => field === 'name' ? updateStation(station.id, field, event.target.value) : updateNumericStationField(station.id, field, event.target.value)} aria-invalid={Boolean(errors[`station.${station.id}.${field}`])} />
                  {errors[`station.${station.id}.${field}`] && <small className="field-error">{errors[`station.${station.id}.${field}`]}</small>}
                </label>
              ))}
            </div>
            <div className="station-actions">
              <button type="button" className="icon-button" onClick={() => moveStation(index, -1)} disabled={index === 0} title="Move station up" aria-label="Move station up"><ArrowUp size={15} /></button>
              <button type="button" className="icon-button" onClick={() => moveStation(index, 1)} disabled={index === line.stations.length - 1} title="Move station down" aria-label="Move station down"><ArrowDown size={15} /></button>
              <button type="button" className="icon-button danger" onClick={() => removeStation(station.id)} title="Remove station" aria-label="Remove station"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="panel-footer"><div className="secondary-actions"><button type="button" className="text-button" onClick={onLoadSample}><Upload size={15} /> Load sample</button><button type="button" className="text-button" onClick={onLoadDemo}><Upload size={15} /> Load demo</button><button type="button" className="text-button" onClick={onReset}><RotateCcw size={15} /> Reset</button><button type="button" className="text-button" onClick={onSave}><Save size={15} /> Save scenario</button></div><button type="button" className="button button-primary" onClick={onRun} disabled={loading}><Play size={17} fill="currentColor" /> {loading ? 'Running...' : 'Run simulation'}</button></div>
    </section>
  )
}

export default ConfigurationPanel
