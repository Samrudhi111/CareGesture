import type { ReactNode } from 'react'

interface Props {
  eyebrow?: string
  title: string
  description?: string
  badge?: ReactNode
  actions?: ReactNode
}

export default function PageHeader({ eyebrow, title, description, badge, actions }: Props) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DDE9] pb-5 dark:border-[#3B334D]">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">
            {eyebrow}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-[#667085] dark:text-[#B8AEC9]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </header>
  )
}
