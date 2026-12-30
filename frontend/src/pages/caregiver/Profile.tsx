import { Building2, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'

export default function Profile({ adminView = false }: { adminView?: boolean }) {
  const { user, logout } = useAuth()
  const { settings } = useAdmin()
  const { requests } = useData()

  const pending = requests.filter((r) => r.status === 'Pending').length
  const initials = (user?.name ?? 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Account"
        title="My Profile"
        description="Your current demo account details, assigned workspace, and session overview."
      />

      <section className="overflow-hidden rounded-2xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="h-24 bg-[#514267] dark:bg-[#2A2238]" />
        <div className="px-6 pb-6">
          <div className="-mt-9 flex flex-wrap items-end justify-between gap-3">
            <div className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white bg-[#EDE7F4] text-2xl font-bold text-[#514267] shadow-sm dark:border-[#211C2C] dark:bg-[#312844] dark:text-[#EDE7F4]">
              {initials}
            </div>
            <PillBadge tone="mint">
              <ShieldCheck size={13} /> Demo session active
            </PillBadge>
          </div>
          <h2 className="mt-3 text-xl font-bold">{user?.name ?? 'Demo User'}</h2>
          <p className="text-sm text-[#667085] dark:text-[#B8AEC9]">
            {adminView ? 'Administrator' : 'Caregiver'} · {settings.site}
          </p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3">
          <h3 className="text-base font-semibold">Account Information</h3>
          <dl className="divide-y divide-[#E4DDE9] text-sm dark:divide-[#3B334D]">
            <div className="flex items-center gap-3 py-3">
              <UserRound size={17} className="text-[#9B87B8]" />
              <div>
                <dt className="text-xs text-[#667085] dark:text-[#B8AEC9]">Staff ID</dt>
                <dd className="font-mono font-semibold">{user?.staffId || 'DEMO-USER'}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3">
              <Mail size={17} className="text-[#9B87B8]" />
              <div>
                <dt className="text-xs text-[#667085] dark:text-[#B8AEC9]">Email</dt>
                <dd className="font-medium">{user?.email || 'demo@caregesture.demo'}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3">
              <Building2 size={17} className="text-[#9B87B8]" />
              <div>
                <dt className="text-xs text-[#667085] dark:text-[#B8AEC9]">Assigned Ward & Facility</dt>
                <dd className="font-medium">Ward {user?.ward ?? 'A'} · {settings.site}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="card flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">Workspace Snapshot</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F4F0F8] p-4 dark:bg-[#2A2438]">
                <p className="text-2xl font-bold">{pending}</p>
                <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Pending requests</p>
              </div>
              <div className="rounded-xl bg-[#E8F1EF] p-4 dark:bg-[#1E3431]">
                <p className="text-2xl font-bold text-[#255D54] dark:text-[#9AD3C8]">{requests.length}</p>
                <p className="text-xs text-[#255D54]/80 dark:text-[#9AD3C8]/80">Total requests</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={adminView ? '/admin/dashboard' : '/caregiver/dashboard'} className="btn-soft">
              Back to Dashboard
            </Link>
            <button type="button" className="btn-danger" onClick={logout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
