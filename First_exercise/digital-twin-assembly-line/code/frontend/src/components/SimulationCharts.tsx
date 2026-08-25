import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AssemblyLine, SimulationResult } from '../models/domain'

interface SimulationChartsProps {
  line: AssemblyLine
  result: SimulationResult
}

function SimulationCharts({ line, result }: SimulationChartsProps) {
  const data = result.stationResults.map((stationResult) => ({
    name: line.stations.find((station) => station.id === stationResult.stationId)?.name ?? stationResult.stationId,
    capacity: Number(stationResult.capacityUnits.toFixed(1)),
    utilization: Number(stationResult.utilizationPercent.toFixed(1)),
    bottleneck: stationResult.isBottleneck,
  }))

  const tooltipStyle = { background: '#26332d', border: '1px solid #52635a', borderRadius: 4, color: '#fff' }

  return (
    <section className="charts-section" aria-labelledby="charts-heading">
      <div className="subsection-heading"><div><h3 id="charts-heading">Capacity profile</h3><span className="subsection-copy">Compare station constraints at a glance</span></div></div>
      <div className="charts-grid">
        <div className="chart-card"><h4>Effective capacity <span>units / shift</span></h4><div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><CartesianGrid stroke="#3a4940" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#9aaba0', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#9aaba0', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#314038' }} /><Bar dataKey="capacity" radius={[3, 3, 0, 0]}>{data.map((entry) => <Cell fill={entry.bottleneck ? '#e6a45e' : '#75b889'} key={entry.name} />)}</Bar></BarChart></ResponsiveContainer></div></div>
        <div className="chart-card"><h4>Station utilization <span>percent</span></h4><div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><CartesianGrid stroke="#3a4940" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#9aaba0', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fill: '#9aaba0', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#314038' }} /><Bar dataKey="utilization" fill="#83c59c" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
      </div>
    </section>
  )
}

export default SimulationCharts
