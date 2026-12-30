import { useState } from 'react'
import { CheckCircle2, Clock, Hand, MessageSquarePlus, PlayCircle, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { CareRequest, Status } from '../../types'
import { formatDateTime, formatDuration, isRequestOpen, minutesSince } from '../../utils/format'
import { Modal } from '../common/Modal'
import { PillBadge, StatusBadge } from '../common/StatusBadge'
import HandIllustration from '../gestures/HandIllustration'

interface Props {
  request: CareRequest | null
  onClose: () => void
  readOnly?: boolean
}

export default function RequestDetailModal({ request, onClose, readOnly = false }: Props) {
  const { setStatus, addNote, beds } = useData()
  const { user, role } = useAuth()
  const { notify } = useToast()
  const [note, setNote] = useState('')

  if (!request) return null

  const bed = beds.find((b) => b.id === request.bedId)
  const actor = user?.name ?? (role === 'admin' ? 'Administrator' : 'Caregiver')
  const open = isRequestOpen(request)
  const waitMins = minutesSince(request.createdAt)

  const handleStatus = async (s: Status) => {
    await setStatus(request.id, s, actor, role ?? 'nurse')
    notify(`${request.id} marked ${s}.`)
    if (s === 'Completed' || s === 'Invalid' || s === 'Cancelled') onClose()
  }

  const handleNote = async () => {
    if (!note.trim()) return
    await addNote(request.id, note.trim(), actor)
    notify('Follow-up note added.')
    setNote('')
  }

  return (
    <Modal
      open={!!request}
      onClose={onClose}
      size="lg"
      title={`Request ${request.id}`}
      subtitle={`Ward ${request.wardId}, Room ${request.roomNumber}, Bed ${request.bedNumber} · ${request.patientRef}${bed?.patientName ? ` (${bed.patientName})` : ''}`}
      footer={
        !readOnly && open ? (
          <>
            <button type="button" className="btn-danger mr-auto" onClick={() => handleStatus('Invalid')}>
              <XCircle size={16} /> Mark Invalid
            </button>
            {request.status === 'Pending' && (
              <button type="button" className="btn-p" onClick={() => handleStatus('Acknowledged')}>
                <CheckCircle2 size={16} /> Acknowledge
              </button>
            )}
            {request.status === 'Acknowledged' && (
              <button type="button" className="btn-p" onClick={() => handleStatus('In Progress')}>
                <PlayCircle size={16} /> Start Attending
              </button>
            )}
            {request.status === 'In Progress' && (
              <button type="button" className="btn-p" onClick={() => handleStatus('Completed')}>
                <CheckCircle2 size={16} /> Mark Completed
              </button>
            )}
          </>
        ) : (
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <div className="space-y-6">
        {/* Top summary strip */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E4DDE9] bg-[#F8F7FA] p-4 dark:border-[#3B334D] dark:bg-[#1B1726]">
          <HandIllustration gesture={request.requestType} className="h-20 w-20 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-bold">{request.requestType}</span>
              <StatusBadge status={request.status} />
              <PillBadge tone={request.source === 'Gesture' ? 'lavender' : 'neutral'}>
                <Hand size={12} /> {request.source}
              </PillBadge>
            </div>
            <p className="text-sm text-[#667085] dark:text-[#B8AEC9]">
              {request.source === 'Gesture' && request.confidence !== null
                ? `Simulated detection confidence: ${Math.round(request.confidence * 100)}%`
                : 'Submitted manually (fallback or caregiver entry)'}
            </p>
            {open && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#514267] dark:text-[#EDE7F4]">
                <Clock size={13} /> Waiting {formatDuration(waitMins)}
              </p>
            )}
          </div>
        </div>

        {/* Metadata grid */}
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Patient</dt>
            <dd className="mt-0.5 font-semibold">{request.patientRef}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Assigned Caregiver</dt>
            <dd className="mt-0.5 font-semibold">{request.acknowledgedBy || bed?.caregiver || 'Unassigned'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Location</dt>
            <dd className="mt-0.5 font-semibold">Ward {request.wardId}, Rm {request.roomNumber}, Bed {request.bedNumber}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Created</dt>
            <dd className="mt-0.5">{formatDateTime(request.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Acknowledged</dt>
            <dd className="mt-0.5">{formatDateTime(request.acknowledgedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#667085] dark:text-[#B8AEC9]">Completed</dt>
            <dd className="mt-0.5">{formatDateTime(request.completedAt)}</dd>
          </div>
        </dl>

        {request.note && (
          <div className="rounded-lg border border-[#E4DDE9] bg-[#F4F0F8] p-3.5 text-sm dark:border-[#3B334D] dark:bg-[#2A2438]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085] dark:text-[#B8AEC9]">
              Request Note
            </p>
            <p className="mt-1">{request.note}</p>
          </div>
        )}

        {/* Timeline */}
        <div>
          <h3 className="text-sm font-semibold">Request Timeline</h3>
          <ol className="mt-3 space-y-3 border-l-2 border-[#DDD3EA] pl-4 dark:border-[#4C3E66]">
            {(request.timeline && request.timeline.length > 0
              ? request.timeline
              : [{ status: 'Created' as const, at: request.createdAt, by: 'System' }]
            ).map((ev, i) => (
              <li key={i} className="relative text-sm">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#514267] ring-4 ring-white dark:bg-[#8E76B3] dark:ring-[#211C2C]" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">{ev.status}</span>
                  <span className="text-xs text-[#667085] dark:text-[#B8AEC9]">{formatDateTime(ev.at)}</span>
                </div>
                <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
                  {ev.by}
                  {ev.detail ? ` — ${ev.detail}` : ''}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Follow-up notes */}
        {!readOnly && (
          <div className="border-t border-[#E4DDE9] pt-4 dark:border-[#3B334D]">
            <label htmlFor="cg-followup-note" className="label">
              Add follow-up note
            </label>
            <div className="flex gap-2">
              <input
                id="cg-followup-note"
                className="input flex-1"
                maxLength={240}
                placeholder="Record a brief update for colleagues..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleNote()}
              />
              <button type="button" className="btn-soft" disabled={!note.trim()} onClick={handleNote}>
                <MessageSquarePlus size={16} /> Add
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
