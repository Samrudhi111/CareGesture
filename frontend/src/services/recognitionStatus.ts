// Latest recognition summary for Gesture Station (same browser only). No images or landmarks.
export interface StationStatus {
  bedId: string
  camera: string
  message: string
  gesture: string | null
  confidence: number | null
  at: string
}

export const STATUS_KEY = 'cg-recognition-status-v1'

export function readStatus(): Record<string, StationStatus> {
  try {
    return JSON.parse(localStorage.getItem(STATUS_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function publishStatus(status: Omit<StationStatus, 'at'>) {
  try {
    localStorage.setItem(STATUS_KEY, JSON.stringify({ ...readStatus(), [status.bedId]: { ...status, at: new Date().toISOString() } }))
  } catch {
    // Monitoring is optional; never interrupt recognition.
  }
}
