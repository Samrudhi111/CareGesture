import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  PlayCircle,
  PlusCircle,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import RequestTable from '../../components/requests/RequestTable'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { requestGestures } from '../../data/gestures'
import {
  avgAcknowledgementMinutes,
  formatDateKey,
  isRequestOpen,
} from '../../utils/format'

const STATUS_COLORS: Record<string, string> = {
  Pending: '#D97706',
  Acknowledged: '#9B87B8',
  'In Progress': '#0284C7',
  Completed: '#2D6A61',
  Cancelled: '#94A3B8',
  Invalid: '#E11D48',
}

export default function Dashboard() {
  const { requests, beds } = useData()
  const { user } = useAuth()

  const countStatus = (s: string) => requests.filter((r) => r.status === s).length
  const connected = beds.filter((b) => b.camera === 'Connected').length
  const lowLight = beds.filter((b) => b.camera === 'Low Light').length
  const disconnected = beds.filter((b) => b.camera !== 'Connected' && b.camera !== 'Low Light').length
  const avgAck = avgAcknowledgementMinutes(requests)

  // Requests by category
  const byCategory = requestGestures.map((g) => ({
    name: g,
    count: requests.filter((r) => r.requestType === g).length,
  }))

  // Requests by status
  const statuses = ['Pending', 'Acknowledged', 'In Progress', 'Completed', 'Invalid']
  const byStatus = statuses.map((s) => ({
    name: s,
    count: countStatus(s),
  }))

  // Daily trend (last 5 days including today)
  const dailyTrend = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date()
    d.setDate(d.getDate() - (4 - idx))
    const key = formatDateKey(d.toISOString())
    return {
      day: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      total: requests.filter((r) => formatDateKey(r.createdAt) === key).length,
    }
  })

  // Sort open requests strictly by waiting time (oldest first) — no invented clinical priority levels
  const openRequests = requests
    .filter(isRequestOpen)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Caregiver Workspace"
        title={`Welcome back${user?.name ? `, ${user.name}` : ''}`}
        description="Operational summary of patient requests, bedside camera readiness, and recent activity. All values reflect sample prototype data."
        badge={<PillBadge tone="lavender">Sample Data</PillBadge>}
        actions={
          <>
            <Link to="/caregiver/station" className="btn">
              <Camera size={15} /> Gesture Station
            </Link>
            <Link to="/caregiver/manual-request" className="btn-p">
              <PlusCircle size={15} /> Manual Request
            </Link>
          </>
        }
      />

      {/* 8 Summary KPI Cards */}
      <section aria-label="Operational metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Assigned Patients"
          value={beds.filter((b) => b.patientRef).length}
          note={`${beds.length} registered beds`}
          icon={BedDouble}
          tone="plum"
          to="/caregiver/patients"
        />
        <StatCard
          label="Pending"
          value={countStatus('Pending')}
          note="Awaiting acknowledgement"
          icon={ClipboardList}
          tone="amber"
          to="/caregiver/requests"
        />
        <StatCard
          label="Acknowledged"
          value={countStatus('Acknowledged')}
          note="Seen by caregiver"
          icon={CheckCircle2}
          tone="plum"
        />
        <StatCard
          label="In Progress"
          value={countStatus('In Progress')}
          note="Currently attending"
          icon={PlayCircle}
          tone="plum"
        />
        <StatCard
          label="Completed"
          value={countStatus('Completed')}
          note="Closed requests"
          icon={CheckCircle2}
          tone="mint"
          to="/caregiver/history"
        />
        <StatCard
          label="Connected Cameras"
          value={`${connected}/${beds.length}`}
          note={lowLight ? `${lowLight} low light` : 'All online normal'}
          icon={Camera}
          tone="mint"
          to="/caregiver/devices"
        />
        <StatCard
          label="Offline / Issues"
          value={disconnected}
          note="Manual fallback advised"
          icon={CameraOff}
          tone={disconnected > 0 ? 'rose' : 'mint'}
          to="/caregiver/devices"
        />
        <StatCard
          label="Avg. Acknowledgement"
          value={avgAck !== null ? `${avgAck} min` : '—'}
          note="Based on acknowledged items"
          icon={Clock}
          tone="neutral"
        />
      </section>

      {/* Quick actions bar */}
      <section className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E4DDE9] bg-white p-3 dark:border-[#3B334D] dark:bg-[#211C2C]">
        <span className="px-2 text-xs font-semibold uppercase tracking-wide text-[#9B87B8]">
          Quick Actions
        </span>
        <Link to="/caregiver/requests" className="btn-soft !py-1.5 !text-xs">
          Open Live Requests
        </Link>
        <Link to="/caregiver/manual-request" className="btn !py-1.5 !text-xs">
          Create Manual Request
        </Link>
        <Link to="/caregiver/station" className="btn !py-1.5 !text-xs">
          Open Gesture Station
        </Link>
        <Link to="/caregiver/patients" className="btn !py-1.5 !text-xs">
          <Users size={13} /> Assigned Patients
        </Link>
        <Link to="/caregiver/history" className="btn !py-1.5 !text-xs">
          Request History
        </Link>
      </section>

      {/* Analytics charts */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card">
          <h2 className="text-sm font-semibold">Requests by Category</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">All recorded demo requests</p>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#514267" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Requests by Status</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Current workflow distribution</p>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {byStatus.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? '#514267'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Daily Request Trend</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Last 5 days (sample data)</p>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend} margin={{ left: -20, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#9B87B8"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#514267' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Open Request Summary */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Open Requests</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
              Ordered longest-waiting first. Request categories do not determine clinical emergency urgency.
            </p>
          </div>
          <Link to="/caregiver/requests" className="inline-flex items-center gap-1 text-sm font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">
            Manage all <ArrowRight size={15} />
          </Link>
        </div>
        <RequestTable
          items={openRequests.slice(0, 6)}
          emptyTitle="All caught up"
          emptyDescription="There are no open patient requests waiting for attention."
        />
      </section>

      {/* Device Summary */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Device & Camera Summary</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
              Simulated hardware statuses — no physical webcams are connected.
            </p>
          </div>
          <Link to="/caregiver/devices" className="text-xs font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">
            Open Devices →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {beds.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E4DDE9] bg-[#F8F7FA] px-3.5 py-3 dark:border-[#3B334D] dark:bg-[#1B1726]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {b.deviceId || 'Unassigned'} · Rm {b.roomNumber}
                </p>
                <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
                  Ward {b.wardId}, Bed {b.bedNumber} · {b.recognition ? 'Recognition on' : 'Paused'}
                </p>
              </div>
              <CameraBadge status={b.camera} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
