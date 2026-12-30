import { useState } from 'react'
import { AlertTriangle, Bell, CameraOff, CheckCheck, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '../../components/common/EmptyState'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../utils/format'

export default function Notifications({ adminView = false }: { adminView?: boolean }) {
  const { notifications, unreadCount, markRead, markAllRead } = useData()
  const { notify } = useToast()
  const [filter, setFilter] = useState<'all' | 'unread' | 'request' | 'device' | 'system'>('all')

  const visible = notifications.filter((n) => {
    if (filter === 'unread') return !n.read
    if (filter === 'request') return n.kind === 'request' || n.kind === 'wait'
    if (filter === 'device') return n.kind === 'device'
    if (filter === 'system') return n.kind === 'system'
    return true
  })

  const iconFor = (kind: string) => {
    if (kind === 'wait') return AlertTriangle
    if (kind === 'device') return CameraOff
    if (kind === 'system') return Info
    return Bell
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={adminView ? 'Administration' : 'Request Management'}
        title="Notifications"
        description="Alerts corresponding to prototype events such as new requests, acknowledgements, camera changes, and staff registrations."
        badge={<PillBadge tone={unreadCount > 0 ? 'amber' : 'mint'}>{unreadCount} unread</PillBadge>}
        actions={
          <button
            type="button"
            className="btn-soft"
            disabled={unreadCount === 0}
            onClick={() => {
              markAllRead()
              notify('All notifications marked as read.')
            }}
          >
            <CheckCheck size={16} /> Mark all as read
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All'],
            ['unread', 'Unread'],
            ['request', 'Requests'],
            ['device', 'Devices'],
            ['system', 'System'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              filter === id
                ? 'bg-[#514267] text-white dark:bg-[#8E76B3] dark:text-[#16131E]'
                : 'border border-[#E4DDE9] bg-white text-[#667085] hover:bg-[#EDE7F4] dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#B8AEC9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!visible.length ? (
        <EmptyState
          icon={Bell}
          title="No notifications here"
          description="You are all caught up for the selected filter."
        />
      ) : (
        <div className="divide-y divide-[#E4DDE9] overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:divide-[#3B334D] dark:border-[#3B334D] dark:bg-[#211C2C]">
          {visible.map((n) => {
            const Icon = iconFor(n.kind)
            const targetLink =
              adminView && n.linkTo.startsWith('/caregiver/requests')
                ? '/admin/requests'
                : adminView && n.linkTo.startsWith('/caregiver/devices')
                ? '/admin/devices'
                : n.linkTo
            return (
              <div
                key={n.id}
                className={`flex flex-wrap items-start gap-4 p-4 transition-colors ${
                  !n.read ? 'bg-[#F4F0F8]/70 dark:bg-[#2A2438]/60' : ''
                }`}
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                    n.kind === 'wait' || n.kind === 'device'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'bg-[#EDE7F4] text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]'
                  }`}
                >
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{n.title}</h3>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-[#514267] dark:bg-[#9B87B8]" aria-label="Unread" />}
                  </div>
                  <p className="mt-0.5 text-sm text-[#667085] dark:text-[#B8AEC9]">{n.message}</p>
                  <p className="mt-1 text-xs text-[#98A2B3]">{formatDateTime(n.at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!n.read && (
                    <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => markRead(n.id)}>
                      Mark read
                    </button>
                  )}
                  <Link
                    to={targetLink}
                    onClick={() => !n.read && markRead(n.id)}
                    className="btn-soft !px-2.5 !py-1 !text-xs"
                  >
                    Open →
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
