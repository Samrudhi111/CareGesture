import { useMemo, useState } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import EmptyState from '../../components/common/EmptyState'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { formatDateKey, formatDateTime } from '../../utils/format'

const modules = [
  'Requests',
  'Patients',
  'Wards & Beds',
  'Staff',
  'Devices',
  'Gestures',
  'Settings',
  'Handover',
  'Auth',
]

export default function Audit() {
  const { audit } = useAdmin()
  const [q, setQ] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  const filtered = useMemo(
    () =>
      audit.filter((ev) => {
        if (moduleFilter && ev.module !== moduleFilter) return false
        if (roleFilter && ev.role !== roleFilter) return false
        if (dateFilter && formatDateKey(ev.at) !== dateFilter) return false
        if (q.trim()) {
          const hay = `${ev.id} ${ev.user} ${ev.action} ${ev.module} ${ev.description}`.toLowerCase()
          if (!hay.includes(q.toLowerCase())) return false
        }
        return true
      }),
    [audit, q, moduleFilter, roleFilter, dateFilter]
  )

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administration"
        title="Audit Logs"
        description="Traceable log of simulated operational and administrative actions performed during this prototype session."
        badge={<PillBadge tone="lavender">{filtered.length} events</PillBadge>}
      />

      <div className="card grid gap-3 !p-4 md:grid-cols-12">
        <label className="relative md:col-span-5">
          <span className="sr-only">Search audit logs</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" />
          <input
            className="input pl-9"
            placeholder="Search user, action, event ID, description..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <select aria-label="Filter by module" className="input md:col-span-3" value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select aria-label="Filter by role" className="input md:col-span-2" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="nurse">Caregiver</option>
          <option value="patient">Patient</option>
          <option value="system">System</option>
        </select>
        <input
          type="date"
          aria-label="Filter by date"
          className="input md:col-span-2"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={ShieldCheck}
          title="No matching audit events"
          description="Try clearing filters or performing an action in another portal module."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="th">Event ID</th>
                  <th className="th">Timestamp</th>
                  <th className="th">User</th>
                  <th className="th">Role</th>
                  <th className="th">Module</th>
                  <th className="th">Action</th>
                  <th className="th">Description</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                    <td className="td font-mono text-xs font-semibold whitespace-nowrap">{ev.id}</td>
                    <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                      {formatDateTime(ev.at)}
                    </td>
                    <td className="td whitespace-nowrap text-xs font-medium">{ev.user}</td>
                    <td className="td whitespace-nowrap">
                      <PillBadge tone={ev.role === 'admin' ? 'lavender' : ev.role === 'system' ? 'neutral' : 'mint'}>
                        {ev.role}
                      </PillBadge>
                    </td>
                    <td className="td whitespace-nowrap text-xs">{ev.module}</td>
                    <td className="td whitespace-nowrap text-xs font-semibold">{ev.action}</td>
                    <td className="td text-xs text-[#667085] dark:text-[#B8AEC9]">{ev.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
