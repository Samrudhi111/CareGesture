import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, Plus, Search } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { CameraBadge, PillBadge, StatusBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { Bed } from '../../types'
import { formatDateTime, isRequestOpen } from '../../utils/format'

const schema = z.object({
  patientRef: z.string().trim().min(2, 'Patient ID is required'),
  patientName: z.string().trim().max(80).optional(),
  wardId: z.string().min(1, 'Required'),
  roomNumber: z.string().trim().min(1, 'Required'),
  bedNumber: z.string().trim().min(1, 'Required'),
  caregiver: z.string().optional(),
  commPreference: z.enum(['Gesture + Manual', 'Gesture Preferred', 'Manual Only']),
  cameraConsent: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export default function Patients() {
  const { beds, requests, saveBed, updateBed } = useData()
  const { staff, wards, logEvent } = useAdmin()
  const { notify } = useToast()

  const [q, setQ] = useState('')
  const [wardFilter, setWardFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Bed | null>(null)
  const [viewing, setViewing] = useState<Bed | null>(null)
  const [formError, setFormError] = useState('')

  const caregivers = staff.filter((s) => s.approved && s.active)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      patientRef: '',
      patientName: '',
      wardId: wards[0]?.code ?? 'A',
      roomNumber: '',
      bedNumber: '1',
      caregiver: '',
      commPreference: 'Gesture + Manual',
      cameraConsent: false,
    },
  })

  const openAdd = () => {
    setEditing(null)
    setFormError('')
    reset({
      patientRef: `PT-${Math.floor(110 + Math.random() * 80)}`,
      patientName: '',
      wardId: wards[0]?.code ?? 'A',
      roomNumber: '',
      bedNumber: '1',
      caregiver: caregivers[0]?.name ?? '',
      commPreference: 'Gesture + Manual',
      cameraConsent: false,
    })
    setModalOpen(true)
  }

  const openEdit = (b: Bed) => {
    setEditing(b)
    setFormError('')
    reset({
      patientRef: b.patientRef,
      patientName: b.patientName ?? '',
      wardId: b.wardId,
      roomNumber: b.roomNumber,
      bedNumber: b.bedNumber,
      caregiver: b.caregiver ?? '',
      commPreference: b.commPreference ?? 'Gesture + Manual',
      cameraConsent: !!b.cameraConsent,
    })
    setModalOpen(true)
  }

  const onSave = (v: FormValues) => {
    setFormError('')
    const others = beds.filter((b) => b.id !== editing?.id)
    if (others.some((b) => b.patientRef.toLowerCase() === v.patientRef.toLowerCase())) {
      setFormError('That Patient ID is already assigned.')
      return
    }
    const existingBed = others.find(
      (b) => b.wardId === v.wardId && b.roomNumber === v.roomNumber && b.bedNumber === v.bedNumber
    )
    if (existingBed?.patientRef) {
      setFormError('That bed is already occupied by another patient.')
      return
    }

    const patch: Partial<Bed> = {
      patientRef: v.patientRef,
      patientName: v.patientName || '',
      wardId: v.wardId,
      roomNumber: v.roomNumber,
      bedNumber: v.bedNumber,
      caregiver: v.caregiver || '',
      commPreference: v.commPreference,
      cameraConsent: v.cameraConsent,
      admissionDate: editing?.admissionDate ?? new Date().toISOString().slice(0, 10),
    }

    if (editing) {
      updateBed(editing.id, patch)
    } else if (existingBed) {
      updateBed(existingBed.id, patch)
    } else {
      saveBed('', { ...patch, deviceId: '', camera: 'Disconnected', recognition: false })
    }

    logEvent({
      action: editing ? 'Patient Updated' : 'Patient Added',
      module: 'Patients',
      description: `${v.patientRef} assigned to Ward ${v.wardId}, Room ${v.roomNumber}, Bed ${v.bedNumber}.`,
    })
    notify(editing ? `Updated ${v.patientRef}.` : `Added ${v.patientRef}.`)
    setModalOpen(false)
  }

  const rows = beds.filter((b) => {
    if (!b.patientRef) return false
    if (wardFilter && b.wardId !== wardFilter) return false
    if (q.trim()) {
      const hay = `${b.patientRef} ${b.patientName ?? ''} ${b.wardId} ${b.roomNumber} ${b.caregiver ?? ''}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  })

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Hospital Operations"
        title="Patient Management"
        description="Minimal fictional patient directory for bedside communication only. No clinical medical records are stored."
        badge={<PillBadge tone="lavender">{rows.length} patients</PillBadge>}
        actions={
          <button type="button" className="btn-p" onClick={openAdd}>
            <Plus size={15} /> Add Patient
          </button>
        }
      />

      <div className="card flex flex-wrap gap-3 !p-4">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search patients</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
          <input className="input pl-9" placeholder="Search ID, name, ward, room..." value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select aria-label="Filter by ward" className="input !w-auto" value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
          <option value="">All Wards</option>
          {wards.map((w) => (
            <option key={w.code} value={w.code}>Ward {w.code} — {w.name}</option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Patient ID</th>
                <th className="th">Name (Fictional)</th>
                <th className="th">Location</th>
                <th className="th">Admission</th>
                <th className="th">Caregiver</th>
                <th className="th">Communication</th>
                <th className="th">Consent</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                  <td className="td font-mono text-xs font-semibold whitespace-nowrap">{b.patientRef}</td>
                  <td className="td whitespace-nowrap font-medium">{b.patientName || '—'}</td>
                  <td className="td whitespace-nowrap text-xs">Ward {b.wardId}, Rm {b.roomNumber}, Bed {b.bedNumber}</td>
                  <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">{b.admissionDate || '—'}</td>
                  <td className="td whitespace-nowrap text-xs">{b.caregiver || <span className="text-[#98A2B3]">Unassigned</span>}</td>
                  <td className="td whitespace-nowrap text-xs">{b.commPreference ?? 'Gesture + Manual'}</td>
                  <td className="td whitespace-nowrap">
                    <PillBadge tone={b.cameraConsent ? 'mint' : 'amber'}>
                      {b.cameraConsent ? 'Recorded' : 'Pending'}
                    </PillBadge>
                  </td>
                  <td className="td whitespace-nowrap text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => setViewing(b)}>
                        <Eye size={13} /> Details
                      </button>
                      <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => openEdit(b)}>
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={8} className="td py-8 text-center text-sm text-[#667085]">
                    No patients match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.patientRef}` : 'Add Fictional Sample Patient'}
      >
        <form noValidate onSubmit={handleSubmit(onSave)} className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pt-id" className="label">Patient ID</label>
              <input id="pt-id" {...register('patientRef')} className="input" />
              {errors.patientRef && <p className="mt-1 text-xs text-rose-600">{errors.patientRef.message}</p>}
            </div>
            <div>
              <label htmlFor="pt-name" className="label">Name (Fictional)</label>
              <input id="pt-name" {...register('patientName')} className="input" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="pt-ward" className="label">Ward</label>
              <select id="pt-ward" {...register('wardId')} className="input">
                {wards.map((w) => <option key={w.code} value={w.code}>Ward {w.code}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pt-room" className="label">Room</label>
              <input id="pt-room" {...register('roomNumber')} className="input" placeholder="101" />
              {errors.roomNumber && <p className="mt-1 text-xs text-rose-600">{errors.roomNumber.message}</p>}
            </div>
            <div>
              <label htmlFor="pt-bed" className="label">Bed</label>
              <input id="pt-bed" {...register('bedNumber')} className="input" placeholder="1" />
              {errors.bedNumber && <p className="mt-1 text-xs text-rose-600">{errors.bedNumber.message}</p>}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pt-cg" className="label">Assigned Caregiver</label>
              <select id="pt-cg" {...register('caregiver')} className="input">
                <option value="">Unassigned</option>
                {caregivers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pt-pref" className="label">Communication Preference</label>
              <select id="pt-pref" {...register('commPreference')} className="input">
                <option value="Gesture + Manual">Gesture + Manual</option>
                <option value="Gesture Preferred">Gesture Preferred</option>
                <option value="Manual Only">Manual Only</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('cameraConsent')} className="h-4 w-4 accent-[#514267]" />
            Simulated camera consent recorded
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-p">{editing ? 'Save Changes' : 'Add Patient'}</button>
          </div>
        </form>
      </Modal>

      {/* Patient details modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.patientRef}${viewing.patientName ? ` — ${viewing.patientName}` : ''}` : ''}
        subtitle={viewing ? `Ward ${viewing.wardId}, Room ${viewing.roomNumber}, Bed ${viewing.bedNumber}` : ''}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <CameraBadge status={viewing.camera} />
              <PillBadge tone="lavender">{viewing.commPreference ?? 'Gesture + Manual'}</PillBadge>
              <PillBadge tone="neutral">
                {requests.filter((r) => r.bedId === viewing.id && isRequestOpen(r)).length} open requests
              </PillBadge>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Request History</h3>
              <ul className="mt-2 divide-y divide-[#E4DDE9] rounded-xl border border-[#E4DDE9] dark:divide-[#3B334D] dark:border-[#3B334D]">
                {requests
                  .filter((r) => r.bedId === viewing.id)
                  .map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                      <div>
                        <span className="font-semibold">{r.requestType}</span>
                        <span className="ml-2 text-xs text-[#667085]">{formatDateTime(r.createdAt)}</span>
                      </div>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                {requests.filter((r) => r.bedId === viewing.id).length === 0 && (
                  <li className="px-3.5 py-4 text-center text-xs text-[#667085]">No requests recorded yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
