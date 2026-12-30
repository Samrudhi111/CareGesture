import type { CameraStatus, Status } from '../../types'

const requestStyles: Record<Status, string> = {
  Pending:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70',
  Acknowledged:
    'bg-[#EDE7F4] text-[#514267] border-[#DDD3EA] dark:bg-[#312844] dark:text-[#EDE7F4] dark:border-[#4C3E66]',
  'In Progress':
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/70',
  Completed:
    'bg-[#E8F1EF] text-[#255D54] border-[#CFE1DD] dark:bg-[#1E3431] dark:text-[#9AD3C8] dark:border-[#2F524C]',
  Cancelled:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
  Invalid:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/70',
}

const cameraStyles: Record<CameraStatus, string> = {
  Connected:
    'bg-[#E8F1EF] text-[#255D54] border-[#CFE1DD] dark:bg-[#1E3431] dark:text-[#9AD3C8] dark:border-[#2F524C]',
  'Low Light':
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70',
  Disconnected:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/70',
  'Recognition Unavailable':
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70',
  Maintenance:
    'bg-[#EDE7F4] text-[#514267] border-[#DDD3EA] dark:bg-[#312844] dark:text-[#EDE7F4] dark:border-[#4C3E66]',
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${requestStyles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </span>
  )
}

export function CameraBadge({ status }: { status: CameraStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cameraStyles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </span>
  )
}

export function PillBadge({
  children,
  tone = 'lavender',
}: {
  children: React.ReactNode
  tone?: 'lavender' | 'mint' | 'amber' | 'rose' | 'neutral'
}) {
  const tones = {
    lavender: 'bg-[#EDE7F4] text-[#514267] border-[#DDD3EA] dark:bg-[#312844] dark:text-[#EDE7F4] dark:border-[#4C3E66]',
    mint: 'bg-[#E8F1EF] text-[#255D54] border-[#CFE1DD] dark:bg-[#1E3431] dark:text-[#9AD3C8] dark:border-[#2F524C]',
    amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/70',
    rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/70',
    neutral: 'bg-slate-100 text-[#667085] border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  )
}
