import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface ComparisonChartProps { chartData: { name: string; Baseline: number; Candidate: number }[] }

function ComparisonChart({ chartData }: ComparisonChartProps) {
  return <div className="comparison-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#d7dbd2" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#6b726c', fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#6b726c', fontSize: 9 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="Baseline" fill="#9aaba0" radius={[3, 3, 0, 0]} /><Bar dataKey="Candidate" fill="#1d6b50" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>
}

export default ComparisonChart
