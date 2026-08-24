import type { SavedScenario } from '../models/domain'

interface ScenarioSelectorProps {
  scenarios: SavedScenario[]
  value: string
  label: string
  onChange: (id: string) => void
}

function ScenarioSelector({ scenarios, value, label, onChange }: ScenarioSelectorProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {scenarios.map((scenario) => <option value={scenario.id} key={scenario.id}>{scenario.name}</option>)}
      </select>
    </label>
  )
}

export default ScenarioSelector
