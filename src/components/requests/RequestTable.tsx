import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardList, Eye, PlayCircle } from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { CareRequest, Status } from '../../types'
import { formatDateTime, formatDuration, isRequestOpen, minutesSince } from '../../utils/format'
import EmptyState from '../common/EmptyState'
import { PillBadge, StatusBadge } from '../common/StatusBadge'
import RequestDetailModal from './RequestDetailModal'

interface Props {
  items: CareRequest[]
  readOnly?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

export default function RequestTable({
  items,
  readOnly = false,
  emptyTitle = 'No matching requests',
  emptyDescription = 'Try adjusting your search or filter selections.',
}: Props) {
  const { beds, setStatus } = useData()
  const { settings } = useAdmin()
  const { user, role } = useAuth()
  const { notify } = useToast()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = selectedId ? items.find((r) => r.id === selectedId) ?? null : null
  const actor = user?.name ?? 'Caregiver'

  const quickAdvance = async (r: CareRequest, next: Status) => {
    await setStatus(r.id, next, actor, role ?? 'nurse')
    notify(`${r.id} updated to ${next}.`)
  }

  if (!items.length) {
    return <EmptyState icon={ClipboardList} title={emptyTitle} description={emptyDescription} />
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Request ID</th>
                <th className="th">Patient</th>
                <th className="th">Location</th>
                <th className="th">Category</th>
                <th className="th">Source</th>
                <th className="th">Created</th>
                <th className="th">Waiting</th>
                <th className="th">Caregiver</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => {
                const bed = beds.find((b) => b.id === r.bedId)
                const open = isRequestOpen(r)
                const wait = minutesSince(r.createdAt)
                const longWait = r.status === 'Pending' && wait >= settings.longWaitMinutes
                const pad = settings.compactTables ? 'py-2' : 'py-3'

                return (
                  <tr
                    key={r.id}
                    className={`transition-colors hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60 ${
                      longWait ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''
                    }`}
                  >
                    <td className={`td ${pad} font-mono text-xs font-semibold whitespace-nowrap`}>
                      {r.id}
                    </td>
                    <td className={`td ${pad} whitespace-nowrap`}>
                      <span className="font-medium">{r.patientRef}</span>
                      {bed?.patientName && (
                        <span className="block text-xs text-[#667085] dark:text-[#B8AEC9]">
                          {bed.patientName}
                        </span>
                      )}
                    </td>
                    <td className={`td ${pad} whitespace-nowrap text-[#667085] dark:text-[#B8AEC9]`}>
                      Ward {r.wardId}, Rm {r.roomNumber} · Bed {r.bedNumber}
                    </td>
                    <td className={`td ${pad} font-semibold whitespace-nowrap`}>{r.requestType}</td>
                    <td className={`td ${pad} whitespace-nowrap`}>
                      <PillBadge tone={r.source === 'Gesture' ? 'lavender' : 'neutral'}>
                        {r.source}
                      </PillBadge>
                    </td>
                    <td className={`td ${pad} whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]`}>
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className={`td ${pad} whitespace-nowrap`}>
                      {open ? (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            longWait ? 'text-amber-700 dark:text-amber-300' : 'text-[#667085] dark:text-[#B8AEC9]'
                          }`}
                        >
                          {longWait && <AlertTriangle size={13} />}
                          {formatDuration(wait)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#98A2B3]">—</span>
                      )}
                    </td>
                    <td className={`td ${pad} whitespace-nowrap text-xs`}>
                      {r.acknowledgedBy || bed?.caregiver || <span className="text-[#98A2B3]">Unassigned</span>}
                    </td>
                    <td className={`td ${pad} whitespace-nowrap`}>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className={`td ${pad} whitespace-nowrap text-right`}>
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {!readOnly && r.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => quickAdvance(r, 'Acknowledged')}
                            className="btn-p !px-2.5 !py-1.5 !text-xs"
                          >
                            <CheckCircle2 size={13} /> Acknowledge
                          </button>
                        )}
                        {!readOnly && r.status === 'Acknowledged' && (
                          <button
                            type="button"
                            onClick={() => quickAdvance(r, 'In Progress')}
                            className="btn-soft !px-2.5 !py-1.5 !text-xs"
                          >
                            <PlayCircle size={13} /> Start
                          </button>
                        )}
                        {!readOnly && r.status === 'In Progress' && (
                          <button
                            type="button"
                            onClick={() => quickAdvance(r, 'Completed')}
                            className="btn-p !px-2.5 !py-1.5 !text-xs"
                          >
                            <CheckCircle2 size={13} /> Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedId(r.id)}
                          aria-label={`View details for ${r.id}`}
                          className="btn !px-2.5 !py-1.5 !text-xs"
                        >
                          <Eye size={13} /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <RequestDetailModal
        request={selected}
        onClose={() => setSelectedId(null)}
        readOnly={readOnly}
      />
    </>
  )
}
