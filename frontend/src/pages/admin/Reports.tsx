import { useMemo, useState } from 'react'
import { Download, Printer, Search } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { PillBadge, StatusBadge } from '../../components/common/StatusBadge'
import { useData } from '../../context/DataContext'
import {
  avgAcknowledgementMinutes,
  exportCsvFile,
  formatDateKey,
  formatDateTime,
} from '../../utils/format'
import { Activity, CheckCircle2, ClipboardList, Clock } from 'lucide-react'

export default function Reports() {
  const { requests, beds } = useData()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [q, setQ] = useState('')

  const filtered = useMemo(
    () =>
      requests.filter(
        (r) =>
          (!from || formatDateKey(r.createdAt) >= from) &&
          (!to || formatDateKey(r.createdAt) <= to)
      ),
    [requests, from, to]
  )

  const tableRows = useMemo(
    () =>
      filtered.filter((r) => {
        if (!q.trim()) return true
        const hay = `${r.id} ${r.patientRef} ${r.wardId} ${r.roomNumber} ${r.requestType} ${r.source} ${r.status} ${r.acknowledgedBy ?? ''}`.toLowerCase()
        return hay.includes(q.toLowerCase())
      }),
    [filtered, q]
  )

  const groupCount = (key: 'requestType' | 'status' | 'wardId' | 'source') =>
    Object.entries(
      filtered.reduce<Record<string, number>>((acc, r) => {
        const k = key === 'wardId' ? `Ward ${r[key]}` : r[key]
        acc[k] = (acc[k] ?? 0) + 1
        return acc
      }, {})
    ).map(([name, total]) => ({ name, total }))

  const completed = filtered.filter((r) => r.status === 'Completed').length
  const gestureCount = filtered.filter((r) => r.source === 'Gesture').length
  const avgAck = avgAcknowledgementMinutes(filtered)

  const caregiverActivity = Object.entries(
    filtered.reduce<Record<string, number>>((acc, r) => {
      if (r.acknowledgedBy) acc[r.acknowledgedBy] = (acc[r.acknowledgedBy] ?? 0) + 1
      return acc
    }, {})
  ).map(([name, total]) => ({ name, total }))

  const deviceAvail = Object.entries(
    beds.reduce<Record<string, number>>((acc, b) => {
      acc[b.camera] = (acc[b.camera] ?? 0) + 1
      return acc
    }, {})
  ).map(([name, total]) => ({ name, total }))

  const handleDownload = () => {
    exportCsvFile('caregesture-report.csv', [
      ['ID', 'Patient', 'Ward', 'Room', 'Bed', 'Category', 'Source', 'Status', 'Caregiver', 'Created'],
      ...filtered.map((r) => [
        r.id,
        r.patientRef,
        r.wardId,
        r.roomNumber,
        r.bedNumber,
        r.requestType,
        r.source,
        r.status,
        r.acknowledgedBy ?? '',
        formatDateTime(r.createdAt),
      ]),
    ])
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Reports & Analytics"
        description="Operational summaries generated from simulated sample records and current session actions — not clinical records."
        badge={<PillBadge tone="lavender">Sample Data</PillBadge>}
        actions={
          <>
            <button type="button" className="btn" onClick={() => window.print()}>
              <Printer size={15} /> Print Report
            </button>
            <button type="button" className="btn-p" disabled={!filtered.length} onClick={handleDownload}>
              <Download size={15} /> Export CSV
            </button>
          </>
        }
      />

      {/* Date range filter */}
      <div className="card flex flex-wrap items-end gap-3 !p-4 print:hidden">
        <label className="text-xs font-medium text-[#667085]">
          From Date
          <input type="date" className="input mt-1 !w-auto" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-[#667085]">
          To Date
          <input type="date" className="input mt-1 !w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        {(from || to) && (
          <button type="button" className="btn" onClick={() => { setFrom(''); setTo('') }}>
            Clear Dates
          </button>
        )}
      </div>

      {/* Summary metrics */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Requests" value={filtered.length} icon={ClipboardList} tone="plum" />
        <StatCard label="Completed" value={completed} note={filtered.length ? `${Math.round((completed / filtered.length) * 100)}% completion` : '—'} icon={CheckCircle2} tone="mint" />
        <StatCard label="Gesture vs Manual" value={`${gestureCount} / ${filtered.length - gestureCount}`} note="Gesture / Manual count" icon={Activity} tone="plum" />
        <StatCard label="Avg. Acknowledgement" value={avgAck !== null ? `${avgAck} min` : '—'} icon={Clock} tone="neutral" />
      </section>

      {/* Charts */}
      <section className="grid gap-4 lg:grid-cols-2">
        {(
          [
            ['Category-Wise Requests', groupCount('requestType'), '#514267'],
            ['Status Distribution', groupCount('status'), '#9B87B8'],
            ['Ward-Wise Requests', groupCount('wardId'), '#2D6A61'],
            ['Request Source Comparison', groupCount('source'), '#6A5885'],
            ['Caregiver Response Activity', caregiverActivity, '#514267'],
            ['Device Availability Snapshot', deviceAvail, '#9B87B8'],
          ] as const
        ).map(([title, data, color]) => (
          <div key={title} className="card">
            <h2 className="text-sm font-semibold">{title}</h2>
            <div className="mt-4 h-52">
              {data.length === 0 ? (
                <p className="flex h-full items-center justify-center text-xs text-[#667085]">No data for selected range.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ left: -18, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#667085' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                    <Tooltip />
                    <Bar dataKey="total" fill={color} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Detailed table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Included Request Records ({tableRows.length})</h2>
          <label className="relative w-64 print:hidden">
            <span className="sr-only">Search report rows</span>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
            <input className="input pl-9 !py-1.5 !text-xs" placeholder="Search records..." value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="th">ID</th>
                  <th className="th">Patient</th>
                  <th className="th">Location</th>
                  <th className="th">Category</th>
                  <th className="th">Source</th>
                  <th className="th">Caregiver</th>
                  <th className="th">Created</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((r) => (
                  <tr key={r.id}>
                    <td className="td font-mono text-xs font-semibold">{r.id}</td>
                    <td className="td text-xs">{r.patientRef}</td>
                    <td className="td text-xs">Ward {r.wardId}, Rm {r.roomNumber}</td>
                    <td className="td text-xs font-medium">{r.requestType}</td>
                    <td className="td text-xs">{r.source}</td>
                    <td className="td text-xs">{r.acknowledgedBy || '—'}</td>
                    <td className="td text-xs text-[#667085]">{formatDateTime(r.createdAt)}</td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
