import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Bell,
  BedDouble,
  Camera,
  ClipboardList,
  FileText,
  Hand,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorSmartphone,
  Moon,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useTheme } from '../../context/ThemeContext'
import { useAdmin } from '../../context/AdminContext'
import BrandLogo from '../common/BrandLogo'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  badge?: number
}

interface NavGroup {
  title: string
  items: NavItem[]
}

export default function AppLayout({ admin = false }: { admin?: boolean }) {
  const { user, role, logout } = useAuth()
  const { unreadCount, requests } = useData()
  const { settings, staff } = useAdmin()
  const { dark, toggleDark } = useTheme()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  if (!role || !user) return <Navigate to="/login" replace />
  if (role === 'patient') return <Navigate to="/patient" replace />
  if (admin && role !== 'admin') return <Navigate to="/caregiver/dashboard" replace />

  const pendingReqCount = requests.filter((r) => r.status === 'Pending').length
  const pendingStaffCount = staff.filter((s) => !s.approved && !s.rejected).length

  const caregiverGroups: NavGroup[] = [
    {
      title: 'Overview',
      items: [{ to: '/caregiver/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      title: 'Patient Communication',
      items: [
        { to: '/caregiver/requests', label: 'Live Requests', icon: ClipboardList, badge: pendingReqCount || undefined },
        { to: '/caregiver/station', label: 'Gesture Station', icon: Camera },
        { to: '/caregiver/manual-request', label: 'Manual Request', icon: PlusCircle },
        { to: '/caregiver/gesture-guide', label: 'Gesture Guide', icon: Hand },
      ],
    },
    {
      title: 'Patient & Device Monitoring',
      items: [
        { to: '/caregiver/patients', label: 'Assigned Beds', icon: Users },
        { to: '/caregiver/devices', label: 'Devices & Cameras', icon: MonitorSmartphone },
      ],
    },
    {
      title: 'Request Management',
      items: [
        { to: '/caregiver/history', label: 'Request History', icon: History },
        { to: '/caregiver/notifications', label: 'Notifications', icon: Bell, badge: unreadCount || undefined },
        { to: '/caregiver/handover', label: 'Shift Handover', icon: FileText },
      ],
    },
    {
      title: 'Account',
      items: [
        { to: '/caregiver/profile', label: 'My Profile', icon: UserRound },
        { to: '/caregiver/settings', label: 'Settings', icon: Settings },
      ],
    },
  ]

  const adminGroups: NavGroup[] = [
    {
      title: 'Overview',
      items: [{ to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard }],
    },
    {
      title: 'Hospital Operations',
      items: [
        { to: '/admin/patients', label: 'Patient Management', icon: Users },
        { to: '/admin/wards', label: 'Wards & Beds', icon: BedDouble },
        { to: '/admin/assignments', label: 'Caregiver Assignment', icon: UserCheck },
      ],
    },
    {
      title: 'Staff Management',
      items: [
        { to: '/admin/staff', label: 'Staff Directory', icon: UserRound, badge: pendingStaffCount || undefined },
      ],
    },
    {
      title: 'Communication',
      items: [
        { to: '/admin/gestures', label: 'Gesture Config', icon: Hand },
        { to: '/admin/requests', label: 'Request Management', icon: ClipboardList, badge: pendingReqCount || undefined },
      ],
    },
    {
      title: 'Monitoring',
      items: [
        { to: '/admin/devices', label: 'Device Management', icon: MonitorSmartphone },
        { to: '/admin/ml-performance', label: 'ML Performance', icon: Activity },
      ],
    },
    {
      title: 'Administration',
      items: [
        { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
        { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
        { to: '/admin/settings', label: 'Settings', icon: Settings },
        { to: '/admin/profile', label: 'My Profile', icon: UserRound },
      ],
    },
  ]

  const groups = admin ? adminGroups : caregiverGroups

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#514267] text-white dark:bg-[#1E1928]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link to="/" onClick={() => setDrawerOpen(false)} className="focus-visible:outline-white">
          <BrandLogo dark size="sm" subtitle={admin ? 'Admin Portal' : 'Caregiver Portal'} />
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={admin ? 'Administrator navigation' : 'Caregiver navigation'}>
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#EDE7F4]/60">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive
                          ? 'bg-white text-[#514267] shadow-sm dark:bg-[#312844] dark:text-[#F2EFF7]'
                          : 'text-[#EDE7F4]/90 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={17} strokeWidth={2} className="shrink-0" />
                    <span className="flex-1 truncate">{label}</span>
                    {badge !== undefined && badge > 0 && (
                      <span className="rounded-full bg-[#E8F1EF] px-2 py-0.5 text-[11px] font-bold text-[#255D54] dark:bg-[#8E76B3] dark:text-[#16131E]">
                        {badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        {role === 'admin' && (
          <Link
            to={admin ? '/caregiver/dashboard' : '/admin/dashboard'}
            onClick={() => setDrawerOpen(false)}
            className="flex w-full items-center justify-center rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Switch to {admin ? 'Caregiver Portal' : 'Admin Portal'}
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            logout()
            setDrawerOpen(false)
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#EDE7F4]/90 hover:bg-white/10 hover:text-white"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8F7FA] dark:bg-[#16131E] lg:flex">
      {/* Desktop persistent sidebar */}
      <aside className="hidden print:hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex print:hidden lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#2E243D]/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top operational bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E4DDE9] bg-white/95 px-4 backdrop-blur print:hidden dark:border-[#3B334D] dark:bg-[#211C2C]/95 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[#E4DDE9] p-2 text-[#344054] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:text-[#F2EFF7] dark:hover:bg-[#312844] lg:hidden"
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#344054] dark:text-[#F2EFF7]">
                {settings.site}
              </p>
              <p className="hidden text-xs text-[#667085] dark:text-[#B8AEC9] sm:block">
                Demo workspace · Simulated data · Non-emergency use
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E4DDE9] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:text-[#F2EFF7] dark:hover:bg-[#312844] sm:inline-flex"
            >
              <Home size={14} />
              Public Site
            </Link>
            <Link
              to={admin ? '/admin/notifications' : '/caregiver/notifications'}
              aria-label="Notifications"
              className="relative rounded-lg border border-[#E4DDE9] p-2 text-[#344054] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:text-[#F2EFF7] dark:hover:bg-[#312844]"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#514267] px-1 text-[10px] font-bold text-white dark:bg-[#8E76B3] dark:text-[#16131E]">
                  {unreadCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={toggleDark}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg border border-[#E4DDE9] p-2 text-[#344054] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:text-[#F2EFF7] dark:hover:bg-[#312844]"
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link
              to={admin ? '/admin/profile' : '/caregiver/profile'}
              className="flex items-center gap-2 rounded-lg border border-[#E4DDE9] py-1 pl-1 pr-2.5 hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:hover:bg-[#312844]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-md bg-[#EDE7F4] text-xs font-bold text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]">
                {user.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase()}
              </span>
              <span className="hidden text-left leading-tight md:block">
                <span className="block max-w-28 truncate text-xs font-semibold text-[#344054] dark:text-[#F2EFF7]">
                  {user.name}
                </span>
                <span className="block text-[10px] text-[#667085] dark:text-[#B8AEC9]">
                  {admin ? 'Administrator' : 'Caregiver'}
                </span>
              </span>
            </Link>
          </div>
        </header>

        <main key={location.pathname} className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
