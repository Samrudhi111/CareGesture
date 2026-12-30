import { useState } from 'react'
import { Eye, Search, Users } from 'lucide-react'
import EmptyState from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { CameraBadge, PillBadge, StatusBadge } from '../../components/common/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import type { Bed } from '../../types'
import { formatDateTime, isRequestOpen } from '../../utils/format'

export default function AssignedPatients() {
  const { beds, requests } = useData()
  const { user } = useAuth()
  const [q, setQ] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const [selected, setSelected] = useState<Bed | null>(null)

  const patients = beds.filter((b) => {
    if (!b.patientRef) return false
    if (onlyMine && user?.name && b.caregiver !== user.name) return false
    if (q.trim()) {
      const hay = `${b.patientRef} ${b.patientName ?? ''} ward ${b.wardId} room ${b.roomNumber} ${b.caregiver ?? ''}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  })

  const selectedHistory = selected
    ? requests
        .filter((r) => r.bedId === selected.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Patient & Device Monitoring"
        title="Assigned Patients & Beds"
        description="View bedside communication status, open requests, and recent activity for patients under your care."
        badge={<PillBadge tone="lavender">{patients.length} occupied beds</PillBadge>}
      />

      <div className="card flex flex-wrap items-center justify-between gap-3 !p-4">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search patients</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
          <input
            className="input pl-9"
            placeholder="Search patient ID, name, room, caregiver..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-[#667085] dark:text-[#B8AEC9]">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="h-4 w-4 accent-[#514267]"
          />
          Show only my assigned patients ({user?.name || 'current caregiver'})
        </label>
      </div>

      {!patients.length ? (
        <EmptyState
          icon={Users}
          title="No matching patients"
          description="Try clearing the filter or unchecking 'Show only my assigned patients'."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="th">Patient</th>
                  <th className="th">Location</th>
                  <th className="th">Assigned Caregiver</th>
                  <th className="th">Device Status</th>
                  <th className="th">Preference</th>
                  <th className="th">Open Requests</th>
                  <th className="th">Last Activity</th>
                  <th className="th text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((b) => {
                  const openCount = requests.filter((r) => r.bedId === b.id && isRequestOpen(r)).length
                  return (
                    <tr key={b.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                      <td className="td whitespace-nowrap">
                        <span className="font-semibold">{b.patientRef}</span>
                        {b.patientName && (
                          <span className="block text-xs text-[#667085] dark:text-[#B8AEC9]">
                            {b.patientName}
                          </span>
                        )}
                      </td>
                      <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                        Ward {b.wardId}, Rm {b.roomNumber}, Bed {b.bedNumber}
                      </td>
                      <td className="td whitespace-nowrap text-xs">{b.caregiver || 'Unassigned'}</td>
                      <td className="td whitespace-nowrap"><CameraBadge status={b.camera} /></td>
                      <td className="td whitespace-nowrap text-xs">{b.commPreference ?? 'Gesture + Manual'}</td>
                      <td className="td whitespace-nowrap">
                        <PillBadge tone={openCount > 0 ? 'amber' : 'mint'}>
                          {openCount} open
                        </PillBadge>
                      </td>
                      <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                        {formatDateTime(b.lastActivity)}
                      </td>
                      <td className="td whitespace-nowrap text-right">
                        <button type="button" className="btn !px-2.5 !py-1.5 !text-xs" onClick={() => setSelected(b)}>
                          <Eye size={13} /> View History
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        size="md"
        title={selected ? `${selected.patientRef}${selected.patientName ? ` — ${selected.patientName}` : ''}` : ''}
        subtitle={
          selected
            ? `Ward ${selected.wardId}, Room ${selected.roomNumber}, Bed ${selected.bedNumber} · Device ${selected.deviceId || 'Unassigned'}`
            : ''
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <CameraBadge status={selected.camera} />
              <PillBadge tone="lavender">{selected.commPreference ?? 'Gesture + Manual'}</PillBadge>
              <PillBadge tone={selected.cameraConsent ? 'mint' : 'amber'}>
                {selected.cameraConsent ? 'Consent recorded (demo)' : 'Consent pending'}
              </PillBadge>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Recent Request History</h3>
              {!selectedHistory.length ? (
                <p className="mt-2 text-sm text-[#667085] dark:text-[#B8AEC9]">No requests recorded for this patient.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#E4DDE9] rounded-xl border border-[#E4DDE9] dark:divide-[#3B334D] dark:border-[#3B334D]">
                  {selectedHistory.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="font-semibold">{r.requestType}</span>
                        <span className="ml-2 font-mono text-xs text-[#667085]">{r.id}</span>
                        <span className="block text-xs text-[#667085] dark:text-[#B8AEC9]">
                          {r.source} · {formatDateTime(r.createdAt)}
                        </span>
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
