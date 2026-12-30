import { useState } from 'react'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { isRequestOpen } from '../../utils/format'

export default function Assignments() {
  const { staff, wards, logEvent } = useAdmin()
  const { beds, requests, updateBed } = useData()
  const { notify } = useToast()

  const [wardFilter, setWardFilter] = useState('')
  const [caregiverFilter, setCaregiverFilter] = useState('')

  const activeCaregivers = staff.filter((s) => s.approved && s.active)

  const filteredBeds = beds.filter((b) => {
    if (wardFilter && b.wardId !== wardFilter) return false
    if (caregiverFilter && (b.caregiver ?? '') !== caregiverFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hospital Operations"
        title="Caregiver Assignment"
        description="Balance workloads by assigning active caregivers to wards, beds, and patients."
      />

      {/* Workload summary cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {activeCaregivers.map((c) => {
          const assignedBeds = beds.filter((b) => b.caregiver === c.name)
          const occupied = assignedBeds.filter((b) => !!b.patientRef).length
          const open = requests.filter(
            (r) => isRequestOpen(r) && assignedBeds.some((b) => b.id === r.bedId)
          ).length
          return (
            <div key={c.id} className="card space-y-2 !p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{c.name}</span>
                <PillBadge tone="lavender">Ward {c.ward}</PillBadge>
              </div>
              <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">{c.role} · {c.staffId}</p>
              <div className="flex gap-3 pt-1 text-xs">
                <span><b>{occupied}</b> patients</span>
                <span><b>{assignedBeds.length}</b> beds</span>
                <span><b>{open}</b> open req.</span>
              </div>
            </div>
          )
        })}
      </section>

      <div className="card flex flex-wrap gap-3 !p-4">
        <select aria-label="Filter by ward" className="input !w-auto" value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
          <option value="">All Wards</option>
          {wards.map((w) => <option key={w.code} value={w.code}>Ward {w.code} — {w.name}</option>)}
        </select>
        <select aria-label="Filter by caregiver" className="input !w-auto" value={caregiverFilter} onChange={(e) => setCaregiverFilter(e.target.value)}>
          <option value="">All Caregivers</option>
          {activeCaregivers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Location</th>
                <th className="th">Patient</th>
                <th className="th">Open Requests</th>
                <th className="th">Assigned Caregiver</th>
              </tr>
            </thead>
            <tbody>
              {filteredBeds.map((b) => {
                const open = requests.filter((r) => r.bedId === b.id && isRequestOpen(r)).length
                return (
                  <tr key={b.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                    <td className="td font-medium whitespace-nowrap">Ward {b.wardId}, Room {b.roomNumber}, Bed {b.bedNumber}</td>
                    <td className="td whitespace-nowrap text-xs">
                      {b.patientRef ? `${b.patientRef}${b.patientName ? ` — ${b.patientName}` : ''}` : <span className="text-[#98A2B3]">Available bed</span>}
                    </td>
                    <td className="td whitespace-nowrap">
                      <PillBadge tone={open > 0 ? 'amber' : 'mint'}>{open} open</PillBadge>
                    </td>
                    <td className="td whitespace-nowrap">
                      <select
                        aria-label={`Assign caregiver for Ward ${b.wardId} Room ${b.roomNumber}`}
                        className="input !w-auto !py-1.5 !text-xs"
                        value={b.caregiver ?? ''}
                        onChange={(e) => {
                          const next = e.target.value
                          updateBed(b.id, { caregiver: next })
                          logEvent({
                            action: 'Caregiver Reassigned',
                            module: 'Patients',
                            description: `Ward ${b.wardId}, Rm ${b.roomNumber} assigned to ${next || 'Unassigned'}.`,
                          })
                          notify(`Assignment updated for Room ${b.roomNumber}.`)
                        }}
                      >
                        <option value="">Unassigned</option>
                        {activeCaregivers.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} (Ward {c.ward})
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
