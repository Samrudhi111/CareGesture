import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check, Clock3, Plus, Search, ShieldCheck, Users, XCircle } from 'lucide-react'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useToast } from '../../context/ToastContext'
import type { StaffMember } from '../../types'
import { formatDateTime } from '../../utils/format'

const schema = z.object({
  name: z.string().trim().min(2, 'Full name required'),
  email: z.string().trim().email('Valid email required'),
  role: z.enum(['Caregiver', 'Administrator']),
  ward: z.string().min(1, 'Ward required'),
})

type FormValues = z.infer<typeof schema>

export default function StaffPage() {
  const { staff, setStaff, wards, logEvent } = useAdmin()
  const { notify } = useToast()

  const [q, setQ] = useState('')
  const [wardFilter, setWardFilter] = useState('')
  const [tab, setTab] = useState<'all' | 'pending' | 'active' | 'inactive'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [confirmToggle, setConfirmToggle] = useState<StaffMember | null>(null)
  const [confirmReject, setConfirmReject] = useState<StaffMember | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const activeCount = staff.filter((s) => s.approved && s.active).length
  const pendingCount = staff.filter((s) => !s.approved && !s.rejected).length

  const filtered = useMemo(
    () =>
      staff.filter((s) => {
        if (tab === 'pending' && (s.approved || s.rejected)) return false
        if (tab === 'active' && !(s.approved && s.active)) return false
        if (tab === 'inactive' && !(s.approved && !s.active)) return false
        if (wardFilter && s.ward !== wardFilter) return false
        if (q.trim()) {
          const hay = `${s.staffId} ${s.name} ${s.email} ${s.role}`.toLowerCase()
          if (!hay.includes(q.toLowerCase())) return false
        }
        return true
      }),
    [staff, tab, wardFilter, q]
  )

  const updateMember = (id: string, patch: Partial<StaffMember>, action: string, desc: string) => {
    setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
    logEvent({ action, module: 'Staff', description: desc })
  }

  const openAdd = () => {
    setEditing(null)
    reset({ name: '', email: '', role: 'Caregiver', ward: wards[0]?.code ?? 'A' })
    setModalOpen(true)
  }

  const openEdit = (s: StaffMember) => {
    setEditing(s)
    reset({ name: s.name, email: s.email, role: s.role, ward: s.ward })
    setModalOpen(true)
  }

  const onSave = (v: FormValues) => {
    if (editing) {
      updateMember(editing.id, v, 'Staff Updated', `Updated ${v.name} (${v.role}, Ward ${v.ward}).`)
      notify(`Updated ${v.name}.`)
    } else {
      const nextNum = 110 + staff.length + 1
      const newMember: StaffMember = {
        id: `st-${crypto.randomUUID().slice(0, 6)}`,
        staffId: v.role === 'Administrator' ? `CG-A${nextNum}` : `CG-N${nextNum}`,
        name: v.name,
        email: v.email,
        role: v.role,
        ward: v.ward,
        active: true,
        approved: true,
        registeredAt: new Date().toISOString(),
      }
      setStaff((prev) => [newMember, ...prev])
      logEvent({ action: 'Staff Added', module: 'Staff', description: `Added ${v.name} (${v.role}, Ward ${v.ward}).` })
      notify(`Added ${v.name}.`)
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Staff Management"
        title="Staff Directory & Approvals"
        description="Approve pending registrations, manage role and ward assignments, and activate or deactivate demo staff accounts."
        actions={
          <button type="button" className="btn-p" onClick={openAdd}>
            <Plus size={15} /> Add Staff Member
          </button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total Staff" value={staff.length} icon={Users} tone="plum" />
        <StatCard label="Active Accounts" value={activeCount} icon={ShieldCheck} tone="mint" />
        <StatCard label="Pending Approvals" value={pendingCount} icon={Clock3} tone={pendingCount > 0 ? 'amber' : 'mint'} />
      </section>

      {/* Filter bar */}
      <div className="card space-y-3 !p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', `All (${staff.length})`],
              ['pending', `Awaiting Approval (${pendingCount})`],
              ['active', `Active (${activeCount})`],
              ['inactive', 'Inactive'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === id
                  ? 'bg-[#514267] text-white dark:bg-[#8E76B3] dark:text-[#16131E]'
                  : 'border border-[#E4DDE9] bg-white text-[#667085] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#B8AEC9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-60 flex-1">
            <span className="sr-only">Search staff</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
            <input className="input pl-9" placeholder="Search staff ID, name, email..." value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <select aria-label="Filter by ward" className="input !w-auto" value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
            <option value="">All Wards</option>
            {wards.map((w) => <option key={w.code} value={w.code}>Ward {w.code}</option>)}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Staff ID</th>
                <th className="th">Name & Email</th>
                <th className="th">Role</th>
                <th className="th">Ward</th>
                <th className="th">Registered</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                  <td className="td font-mono text-xs font-semibold whitespace-nowrap">{s.staffId}</td>
                  <td className="td whitespace-nowrap">
                    <span className="font-semibold">{s.name}</span>
                    <span className="block text-xs text-[#667085] dark:text-[#B8AEC9]">{s.email}</span>
                  </td>
                  <td className="td whitespace-nowrap text-xs">{s.role}</td>
                  <td className="td whitespace-nowrap text-xs">Ward {s.ward}</td>
                  <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                    {formatDateTime(s.registeredAt)}
                  </td>
                  <td className="td whitespace-nowrap">
                    <PillBadge
                      tone={
                        s.rejected
                          ? 'rose'
                          : !s.approved
                          ? 'amber'
                          : s.active
                          ? 'mint'
                          : 'neutral'
                      }
                    >
                      {s.rejected ? 'Rejected' : !s.approved ? 'Pending Approval' : s.active ? 'Active' : 'Inactive'}
                    </PillBadge>
                  </td>
                  <td className="td whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {!s.approved && !s.rejected && (
                        <>
                          <button
                            type="button"
                            className="btn-p !px-2.5 !py-1 !text-xs"
                            onClick={() => {
                              updateMember(s.id, { approved: true, active: true }, 'Staff Approved', `Approved and activated ${s.name}.`)
                              notify(`Approved ${s.name}.`)
                            }}
                          >
                            <Check size={13} /> Approve
                          </button>
                          <button
                            type="button"
                            className="btn-danger !px-2.5 !py-1 !text-xs"
                            onClick={() => setConfirmReject(s)}
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        </>
                      )}
                      {s.approved && (
                        <button
                          type="button"
                          className="btn !px-2.5 !py-1 !text-xs"
                          onClick={() => setConfirmToggle(s)}
                        >
                          {s.active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                      <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => openEdit(s)}>
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={7} className="td py-8 text-center text-sm text-[#667085]">
                    No staff members match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="sm" title={editing ? `Edit ${editing.name}` : 'Add Staff Member'}>
        <form noValidate onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div>
            <label htmlFor="st-name" className="label">Full Name</label>
            <input id="st-name" {...register('name')} className="input" />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>
          <div>
            <label htmlFor="st-email" className="label">Work Email</label>
            <input id="st-email" type="email" {...register('email')} className="input" />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="st-role" className="label">Role</label>
              <select id="st-role" {...register('role')} className="input">
                <option value="Caregiver">Caregiver</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div>
              <label htmlFor="st-ward" className="label">Assigned Ward</label>
              <select id="st-ward" {...register('ward')} className="input">
                {wards.map((w) => <option key={w.code} value={w.code}>Ward {w.code}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-p">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmToggle}
        title={`${confirmToggle?.active ? 'Deactivate' : 'Activate'} ${confirmToggle?.name}?`}
        description={
          confirmToggle?.active
            ? 'Deactivated staff will no longer appear in active caregiver assignment lists.'
            : 'This staff member will be marked active and available for ward assignments.'
        }
        confirmLabel={confirmToggle?.active ? 'Deactivate' : 'Activate'}
        danger={!!confirmToggle?.active}
        onConfirm={() => {
          if (!confirmToggle) return
          const next = !confirmToggle.active
          updateMember(
            confirmToggle.id,
            { active: next },
            next ? 'Staff Activated' : 'Staff Deactivated',
            `${confirmToggle.name} set to ${next ? 'active' : 'inactive'}.`
          )
          notify(`${confirmToggle.name} ${next ? 'activated' : 'deactivated'}.`, 'info')
        }}
        onCancel={() => setConfirmToggle(null)}
      />

      <ConfirmDialog
        open={!!confirmReject}
        title={`Reject registration for ${confirmReject?.name}?`}
        description="This marks the pending registration request as rejected in the directory."
        confirmLabel="Reject Request"
        danger
        onConfirm={() => {
          if (!confirmReject) return
          updateMember(
            confirmReject.id,
            { rejected: true, active: false, approved: false },
            'Registration Rejected',
            `Rejected registration for ${confirmReject.name}.`
          )
          notify(`Rejected ${confirmReject.name}.`, 'info')
        }}
        onCancel={() => setConfirmReject(null)}
      />
    </div>
  )
}
