import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props {
  label: string
  value: string | number
  note?: string
  icon: LucideIcon
  tone?: 'plum' | 'mint' | 'amber' | 'rose' | 'neutral'
  to?: string
}

const iconTones = {
  plum: 'bg-[#EDE7F4] text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]',
  mint: 'bg-[#E8F1EF] text-[#255D54] dark:bg-[#1E3431] dark:text-[#9AD3C8]',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200',
  neutral: 'bg-slate-100 text-[#667085] dark:bg-slate-800/70 dark:text-slate-300',
}

export default function StatCard({ label, value, note, icon: Icon, tone = 'plum', to }: Props) {
  const content = (
    <div className="flex h-full items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#667085] dark:text-[#B8AEC9]">
          {label}
        </p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-[#344054] dark:text-[#F2EFF7] sm:text-3xl">
          {value}
        </p>
        {note && (
          <p className="mt-1.5 text-xs text-[#667085] dark:text-[#B8AEC9]">{note}</p>
        )}
      </div>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconTones[tone]}`}>
        <Icon size={20} strokeWidth={2} />
      </span>
    </div>
  )

  if (to) {
    return (
      <Link
        to={to}
        className="card block hover:-translate-y-0.5 hover:border-[#9B87B8] hover:shadow-elevated"
      >
        {content}
      </Link>
    )
  }

  return <div className="card">{content}</div>
}
