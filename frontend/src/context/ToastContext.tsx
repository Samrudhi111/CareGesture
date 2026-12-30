import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

type ToastTone = 'success' | 'error' | 'info'
interface ToastItem {
  id: string
  message: string
  tone: ToastTone
}

interface ToastCtx {
  notify: (message: string, tone?: ToastTone) => void
}

const Ctx = createContext<ToastCtx>({ notify: () => {} })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((all) => all.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = crypto.randomUUID()
      setToasts((all) => [...all.slice(-3), { id, message, tone }])
      window.setTimeout(() => dismiss(id), 3800)
    },
    [dismiss]
  )

  return (
    <Ctx.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2 print:hidden"
      >
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info
          const styles =
            t.tone === 'success'
              ? 'border-[#CFE1DD] bg-[#E8F1EF] text-[#255D54] dark:border-[#2F524C] dark:bg-[#1E3431] dark:text-[#9AD3C8]'
              : t.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
              : 'border-[#DDD3EA] bg-[#EDE7F4] text-[#514267] dark:border-[#4C3E66] dark:bg-[#312844] dark:text-[#EDE7F4]'
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-elevated ${styles}`}
            >
              <Icon size={18} className="mt-0.5 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                className="rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X size={15} />
              </button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
