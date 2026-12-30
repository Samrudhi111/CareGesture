import { Activity, AlertTriangle, BarChart3, CheckCircle2, HelpCircle } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { PillBadge } from '../../components/common/StatusBadge'
import { allGestureClasses } from '../../data/gestures'

// Clearly labeled ILLUSTRATIVE DEMO MATRIX (rows = actual, columns = predicted)
// Not produced by a trained ML model or clinical evaluation dataset.
const demoMatrix: number[][] = [
  [18, 0, 0, 1, 0, 1],
  [0, 18, 1, 0, 0, 1],
  [0, 1, 17, 1, 0, 1],
  [1, 0, 1, 16, 1, 1],
  [0, 0, 0, 2, 17, 1],
  [0, 0, 0, 1, 0, 19],
]

const confidenceBins = [
  { range: '50–60%', count: 4 },
  { range: '60–70%', count: 8 },
  { range: '70–80%', count: 14 },
  { range: '80–90%', count: 38 },
  { range: '90–100%', count: 56 },
]

export default function Performance() {
  const totalSamples = demoMatrix.flat().reduce((a, b) => a + b, 0)
  const correct = demoMatrix.reduce((sum, row, i) => sum + row[i], 0)
  const accuracy = (correct / totalSamples) * 100

  const perClass = allGestureClasses.map((cls, i) => {
    const tp = demoMatrix[i][i]
    const actualSum = demoMatrix[i].reduce((a, b) => a + b, 0)
    const predSum = demoMatrix.reduce((a, r) => a + r[i], 0)
    const precision = predSum ? tp / predSum : 0
    const recall = actualSum ? tp / actualSum : 0
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
    return {
      name: cls,
      Precision: Number((precision * 100).toFixed(1)),
      Recall: Number((recall * 100).toFixed(1)),
      F1: Number((f1 * 100).toFixed(1)),
      falseDetections: predSum - tp,
      missedRequests: actualSum - tp,
    }
  })

  const macroP = perClass.reduce((s, c) => s + c.Precision, 0) / perClass.length
  const macroR = perClass.reduce((s, c) => s + c.Recall, 0) / perClass.length
  const macroF1 = perClass.reduce((s, c) => s + c.F1, 0) / perClass.length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Monitoring"
        title="ML Model Performance"
        description="Evaluation dashboard layout ready for future MediaPipe / classifier metrics across all five gestures plus Neutral."
        badge={<PillBadge tone="amber">Illustrative Demo Data — Not Trained</PillBadge>}
      />

      {/* Strong honesty notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
        <AlertTriangle size={20} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold">Actual evaluated metrics are not yet available.</p>
          <p className="mt-0.5 text-xs opacity-90">
            No ML model is trained or connected in this frontend phase. All values, matrices, and distributions below are <b>illustrative demonstration placeholders</b> showing how future real evaluation runs will be presented.
          </p>
        </div>
      </div>

      {/* Model version metadata */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card !p-4">
          <p className="text-xs text-[#667085]">Model Version</p>
          <p className="mt-1 font-mono text-sm font-semibold">Not deployed (Planned v0.1)</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-[#667085]">Evaluation Date</p>
          <p className="mt-1 text-sm font-semibold">Pending dataset collection</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-[#667085]">Data Source Status</p>
          <div className="mt-1"><PillBadge tone="amber">Demonstration placeholders</PillBadge></div>
        </div>
      </div>

      {/* Overall KPIs (demo) */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Accuracy (Demo)" value={`${accuracy.toFixed(1)}%`} note="Not measured on real data" icon={CheckCircle2} tone="plum" />
        <StatCard label="Macro Precision (Demo)" value={`${macroP.toFixed(1)}%`} note="Placeholder" icon={Activity} tone="plum" />
        <StatCard label="Macro Recall (Demo)" value={`${macroR.toFixed(1)}%`} note="Placeholder" icon={BarChart3} tone="mint" />
        <StatCard label="Macro F1 (Demo)" value={`${macroF1.toFixed(1)}%`} note="Placeholder" icon={HelpCircle} tone="mint" />
      </section>

      {/* Confusion Matrix (6x6 including Neutral) */}
      <section className="card space-y-4">
        <div>
          <h2 className="text-base font-semibold">Confusion Matrix — Illustrative Demo (6 Classes incl. Neutral)</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
            Rows represent actual labels; columns represent predicted labels (sample n = {totalSamples} synthetic examples).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-center text-xs">
            <thead>
              <tr>
                <th className="th text-left">Actual \ Predicted</th>
                {allGestureClasses.map((cls) => (
                  <th key={cls} className="th text-center">{cls}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allGestureClasses.map((rowCls, i) => (
                <tr key={rowCls}>
                  <td className="td text-left font-semibold">{rowCls}</td>
                  {demoMatrix[i].map((val, j) => {
                    const isDiag = i === j
                    return (
                      <td
                        key={j}
                        className={`td font-mono font-semibold ${
                          isDiag
                            ? 'bg-[#E8F1EF] text-[#255D54] dark:bg-[#1E3431] dark:text-[#9AD3C8]'
                            : val > 0
                            ? 'bg-amber-50/70 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                            : 'text-[#98A2B3]'
                        }`}
                      >
                        {val}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-class chart + confidence distribution */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold">Per-Gesture Metrics (Demo %)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perClass} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#667085' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Precision" fill="#514267" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recall" fill="#9B87B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1" fill="#2D6A61" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Recognition Confidence Distribution (Demo)</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Synthetic histogram illustrating threshold placement</p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={confidenceBins} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#9B87B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* False detections & missed requests */}
      <section className="card space-y-3">
        <h2 className="text-sm font-semibold">False Detections & Missed Requests (Demo Breakdown)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Gesture Class</th>
                <th className="th">Precision</th>
                <th className="th">Recall</th>
                <th className="th">F1-Score</th>
                <th className="th">False Detections</th>
                <th className="th">Missed Requests</th>
              </tr>
            </thead>
            <tbody>
              {perClass.map((c) => (
                <tr key={c.name}>
                  <td className="td font-semibold">{c.name}</td>
                  <td className="td font-mono text-xs">{c.Precision}%</td>
                  <td className="td font-mono text-xs">{c.Recall}%</td>
                  <td className="td font-mono text-xs">{c.F1}%</td>
                  <td className="td text-xs">{c.falseDetections}</td>
                  <td className="td text-xs">{c.missedRequests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
