import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BedDouble,
  Building2,
  Camera,
  CameraOff,
  ClipboardList,
  Clock3,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { requestGestures } from '../../data/gestures'
import { formatDateKey, formatDateTime, isRequestOpen } from '../../utils/format'

const PIE_COLORS = ['#2D6A61', '#D97706', '#E11D48', '#9B87B8', '#94A3B8']

export default function Overview() {
  const { staff, wards, settings, audit } = useAdmin()
  const { beds, requests } = useData()

  const totalRooms = wards.reduce((sum, w) => sum + w.rooms.length, 0)
  const occupiedBeds = beds.filter((b) => !!b.patientRef).length
  const availableBeds = beds.length - occupiedBeds
  const approvedStaff = staff.filter((s) => s.approved).length
  const pendingStaff = staff.filter((s) => !s.approved && !s.rejected)
  const caregiversCount = staff.filter((s) => s.role === 'Caregiver' && s.approved).length
  const connected = beds.filter((b) => b.camera === 'Connected').length
  const disconnected = beds.filter((b) => b.camera === 'Disconnected' || b.camera === 'Recognition Unavailable').length
  const pendingRequests = requests.filter((r) => r.status === 'Pending').length
  const openRequests = requests.filter(isRequestOpen).length
  const deviceAlerts = beds.filter((b) => b.camera !== 'Connected')

  const byCategory = requestGestures.map((g) => ({
    name: g,
    total: requests.filter((r) => r.requestType === g).length,
  }))

  const byStatus = ['Pending', 'Acknowledged', 'In Progress', 'Completed', 'Invalid'].map((s) => ({
    name: s,
    total: requests.filter((r) => r.status === s).length,
  }))

  const byWard = wards.map((w) => ({
    name: `Ward ${w.code}`,
    total: requests.filter((r) => r.wardId === w.code).length,
  }))

  const trend = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date()
    d.setDate(d.getDate() - (4 - idx))
    const key = formatDateKey(d.toISOString())
    return {
      day: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      total: requests.filter((r) => formatDateKey(r.createdAt) === key).length,
    }
  })

  const devicePie = ['Connected', 'Low Light', 'Disconnected', 'Maintenance', 'Recognition Unavailable']
    .map((state) => ({ name: state, value: beds.filter((b) => b.camera === state).length }))
    .filter((d) => d.value > 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator Workspace"
        title={settings.site}
        description="Operational overview across wards, beds, staff approvals, device readiness, and patient communication activity."
        badge={<PillBadge tone="lavender">Sample Prototype Data</PillBadge>}
        actions={
          <>
            <Link to="/admin/staff" className="btn">
              <UserCheck size={15} /> Staff Approvals ({pendingStaff.length})
            </Link>
            <Link to="/admin/reports" className="btn-p">
              View Reports <ArrowRight size={15} />
            </Link>
          </>
        }
      />

      {/* Comprehensive KPI grid */}
      <section aria-label="Facility KPIs" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Wards / Rooms" value={`${wards.length} / ${totalRooms}`} note="Configured structure" icon={Building2} tone="plum" to="/admin/wards" />
        <StatCard label="Bed Occupancy" value={`${occupiedBeds}/${beds.length}`} note={`${availableBeds} available`} icon={BedDouble} tone="plum" to="/admin/wards" />
        <StatCard label="Total Patients" value={occupiedBeds} note="Fictional sample records" icon={Users} tone="mint" to="/admin/patients" />
        <StatCard label="Caregivers / Staff" value={`${caregiversCount} / ${approvedStaff}`} note={`${pendingStaff.length} awaiting approval`} icon={UserCheck} tone={pendingStaff.length > 0 ? 'amber' : 'mint'} to="/admin/staff" />
        <StatCard label="Connected Devices" value={`${connected}/${beds.length}`} note={`${disconnected} offline/unavailable`} icon={Camera} tone="mint" to="/admin/devices" />
        <StatCard label="Device Alerts" value={deviceAlerts.length} note="Non-connected bedside units" icon={CameraOff} tone={deviceAlerts.length > 0 ? 'rose' : 'mint'} to="/admin/devices" />
        <StatCard label="Total Requests" value={requests.length} note={`${openRequests} currently open`} icon={ClipboardList} tone="plum" to="/admin/requests" />
        <StatCard label="Pending Requests" value={pendingRequests} note="Awaiting caregiver action" icon={Clock3} tone={pendingRequests > 0 ? 'amber' : 'mint'} to="/admin/requests" />
      </section>

      {/* Charts row 1 */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card">
          <h2 className="text-sm font-semibold">Requests by Category</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="total" fill="#514267" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Requests by Status</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="total" fill="#9B87B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Device Availability</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={devicePie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3}>
                  {devicePie.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-[11px] text-[#667085] dark:text-[#B8AEC9]">
            {devicePie.map((d, idx) => (
              <span key={d.name} className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Charts row 2 */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold">Ward-Wise Request Activity</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byWard} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="total" fill="#2D6A61" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Request Trend (Last 5 Days)</h2>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ left: -20, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke="#514267" strokeWidth={2.5} dot={{ r: 4, fill: '#9B87B8' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Operational panels */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Pending Staff Approvals */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Pending Staff Approvals</h2>
            <Link to="/admin/staff" className="text-xs font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">Review →</Link>
          </div>
          {pendingStaff.length === 0 ? (
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">No registrations awaiting approval.</p>
          ) : (
            <ul className="divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
              {pendingStaff.slice(0, 4).map((s) => (
                <li key={s.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{s.name}</span>
                    <PillBadge tone="amber">Ward {s.ward}</PillBadge>
                  </div>
                  <p className="text-[#667085] dark:text-[#B8AEC9]">{s.role} · {s.email}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Device Alerts */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Device Alerts (Demo)</h2>
            <Link to="/admin/devices" className="text-xs font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">Manage →</Link>
          </div>
          {deviceAlerts.length === 0 ? (
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">All bedside cameras report Connected.</p>
          ) : (
            <ul className="divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
              {deviceAlerts.slice(0, 4).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <span className="font-mono font-semibold">{b.deviceId || b.id}</span>
                    <p className="text-[#667085] dark:text-[#B8AEC9]">Ward {b.wardId}, Rm {b.roomNumber}</p>
                  </div>
                  <CameraBadge status={b.camera} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Audit Activity */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck size={15} className="text-[#9B87B8]" /> Recent Activity
            </h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">Audit log →</Link>
          </div>
          <ul className="divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
            {audit.slice(0, 4).map((ev) => (
              <li key={ev.id} className="py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{ev.action}</span>
                  <span className="text-[#98A2B3]">{formatDateTime(ev.at)}</span>
                </div>
                <p className="truncate text-[#667085] dark:text-[#B8AEC9]">{ev.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Quick Action Bar */}
      <section className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E4DDE9] bg-white p-3 dark:border-[#3B334D] dark:bg-[#211C2C]">
        <span className="px-2 text-xs font-semibold uppercase tracking-wide text-[#9B87B8]">Quick Actions</span>
        <Link to="/admin/patients" className="btn-soft !py-1.5 !text-xs">Manage Patients</Link>
        <Link to="/admin/wards" className="btn !py-1.5 !text-xs">Wards & Beds</Link>
        <Link to="/admin/assignments" className="btn !py-1.5 !text-xs">Caregiver Assignment</Link>
        <Link to="/admin/gestures" className="btn !py-1.5 !text-xs">Gesture Config</Link>
        <Link to="/admin/ml-performance" className="btn !py-1.5 !text-xs"><Activity size={13} /> ML Performance</Link>
      </section>
    </div>
  )
}
