import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import type { SavedScenario } from '../models/domain'

interface ScenarioRowProps { scenario: SavedScenario; onRename: (id: string, name: string) => void; onDelete: (id: string) => void }

function ScenarioRow({ scenario, onRename, onDelete }: ScenarioRowProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(scenario.name)
  const commit = () => { if (draft.trim()) onRename(scenario.id, draft.trim()); setEditing(false) }

  return <div className="saved-scenario">
    {editing ? <input autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') { setDraft(scenario.name); setEditing(false) } }} /> : <span>{scenario.name}{scenario.isBaseline && <small> baseline</small>}</span>}
    <div><button type="button" className="icon-button" onClick={() => { setDraft(scenario.name); setEditing(true) }} title={`Rename ${scenario.name}`} aria-label={`Rename ${scenario.name}`}><Pencil size={14} /></button><button type="button" className="icon-button danger" onClick={() => onDelete(scenario.id)} title={`Delete ${scenario.name}`} aria-label={`Delete ${scenario.name}`}><Trash2 size={14} /></button></div>
  </div>
}

export default ScenarioRow
