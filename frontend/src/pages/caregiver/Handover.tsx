import { useState } from 'react'
import { CheckCircle2, ClipboardList, FileText } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { PillBadge } from '../../components/common/StatusBadge'
import RequestTable from '../../components/requests/RequestTable'
import { useAdmin } from '../../context/AdminContext'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { HandoverNote } from '../../types'
import { formatDateTime, isRequestOpen } from '../../utils/format'

const shifts: HandoverNote['shift'][] = ['Morning', 'Afternoon', 'Night']

export default function Handover() {
  const { requests, handovers, addHandover } = useData()
  const { staff } = useAdmin()
  const { user } = useAuth()
  const { notify } = useToast()

  const caregivers = staff.filter((s) => s.approved && s.active)
  const [shift, setShift] = useState<HandoverNote['shift']>('Afternoon')
  const [previousShift, setPreviousShift] = useState<HandoverNote['shift']>('Morning')
  const [assignedCaregiver, setAssignedCaregiver] = useState(caregivers[0]?.name ?? 'Priya Nair')
  const [text, setText] = useState('')

  const openRequests = requests.filter(isRequestOpen)
  const completedCount = requests.filter((r) => r.status === 'Completed').length

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addHandover({
      shift,
      previousShift,
      author: user?.name ?? 'Caregiver',
      assignedCaregiver,
      text: text.trim(),
    })
    notify('Shift handover note recorded.')
    setText('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Request Management"
        title="Shift Handover"
        description="Coordinate unresolved comfort and assistance follow-ups between shifts. Not official clinical handover documentation."
        badge={<PillBadge tone="lavender">Operational follow-ups only</PillBadge>}
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Unresolved Requests" value={openRequests.length} icon={ClipboardList} tone="amber" />
        <StatCard label="Completed Requests" value={completedCount} icon={CheckCircle2} tone="mint" />
        <StatCard label="Handover Entries" value={handovers.length} icon={FileText} tone="plum" />
      </section>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <h2 className="text-base font-semibold">Record Handover Note</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ho-prev" className="label">Previous Shift</label>
            <select id="ho-prev" className="input" value={previousShift} onChange={(e) => setPreviousShift(e.target.value as HandoverNote['shift'])}>
              {shifts.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ho-curr" className="label">Current / Incoming Shift</label>
            <select id="ho-curr" className="input" value={shift} onChange={(e) => setShift(e.target.value as HandoverNote['shift'])}>
              {shifts.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ho-care" className="label">Assigned Caregiver</label>
            <select id="ho-care" className="input" value={assignedCaregiver} onChange={(e) => setAssignedCaregiver(e.target.value)}>
              {caregivers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="ho-note" className="label">Handover Notes & Pending Follow-Ups</label>
          <textarea
            id="ho-note"
            rows={3}
            className="input"
            placeholder="Summarize any open requests, lighting issues, or offline cameras to monitor..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-p" disabled={!text.trim()}>
            Save Handover Note
          </button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Handover History</h2>
        <div className="grid gap-3">
          {handovers.map((h) => (
            <article key={h.id} className="card space-y-2 !p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#9B87B8]">{h.id}</span>
                  <PillBadge tone="lavender">{h.previousShift} → {h.shift}</PillBadge>
                  <span className="text-xs text-[#667085] dark:text-[#B8AEC9]">
                    By <b>{h.author}</b> · Assigned to <b>{h.assignedCaregiver}</b>
                  </span>
                </div>
                <span className="text-xs text-[#98A2B3]">{formatDateTime(h.at)}</span>
              </div>
              <p className="text-sm">{h.text}</p>
              <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
                Snapshot at handover: {h.openCount} unresolved · {h.completedCount} completed
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Outstanding Requests</h2>
        <RequestTable
          items={openRequests}
          emptyTitle="No unresolved requests"
          emptyDescription="All patient requests are currently closed."
        />
      </section>
    </div>
  )
}
