import type { CareRequest } from '../types'

export const formatDateTime = (t?: string) =>
  t
    ? new Date(t).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

export const formatTimeOnly = (t?: string) =>
  t
    ? new Date(t).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

export const formatDateKey = (t: string) => new Date(t).toLocaleDateString('en-CA')

export const minutesSince = (t: string) =>
  Math.max(0, Math.round((Date.now() - +new Date(t)) / 60_000))

export const formatDuration = (mins: number) => {
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

export const isRequestOpen = (r: CareRequest) =>
  r.status === 'Pending' || r.status === 'Acknowledged' || r.status === 'In Progress'

export const exportCsvFile = (filename: string, rows: (string | number | null | undefined)[][]) => {
  const escape = (v: unknown) =>
    `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const avgAcknowledgementMinutes = (requests: CareRequest[]) => {
  const acked = requests.filter((r) => r.acknowledgedAt)
  if (!acked.length) return null
  const sum = acked.reduce(
    (acc, r) => acc + (+new Date(r.acknowledgedAt!) - +new Date(r.createdAt)),
    0
  )
  return Number((sum / acked.length / 60_000).toFixed(1))
}

export const loadStored = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const saveStored = <T,>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota issues in demo mode
  }
}
