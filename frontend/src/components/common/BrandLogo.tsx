import { Hand } from 'lucide-react'

interface Props {
  dark?: boolean
  size?: 'sm' | 'md' | 'lg'
  subtitle?: string
}

export default function BrandLogo({ dark = false, size = 'md', subtitle }: Props) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl'
  const iconSize = size === 'sm' ? 17 : size === 'lg' ? 23 : 20
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`grid shrink-0 place-items-center ${iconBox} ${
          dark
            ? 'bg-white/15 text-white ring-1 ring-white/25'
            : 'bg-[#514267] text-white shadow-sm dark:bg-[#8E76B3] dark:text-[#16131E]'
        }`}
      >
        <Hand size={iconSize} strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span
          className={`block font-bold tracking-tight ${textSize} ${
            dark ? 'text-white' : 'text-[#344054] dark:text-[#F2EFF7]'
          }`}
        >
          CareGesture
        </span>
        {subtitle && (
          <span
            className={`block text-[11px] font-medium ${
              dark ? 'text-[#EDE7F4]/80' : 'text-[#667085] dark:text-[#B8AEC9]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  )
}
