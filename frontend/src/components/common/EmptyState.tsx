import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export default function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD3EA] bg-[#F8F7FA] px-6 py-10 text-center dark:border-[#3B334D] dark:bg-[#1B1726]">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#EDE7F4] text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]">
        <Icon size={22} />
      </span>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#667085] dark:text-[#B8AEC9]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
