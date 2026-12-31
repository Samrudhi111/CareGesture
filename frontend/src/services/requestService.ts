import { sampleRequests } from '../data/mock'
import type { CareRequest, Status } from '../types'
import { loadStored, saveStored } from '../utils/format'

const REQ_KEY = 'cg-requests-v2'

// Mock service layer structured for clean future replacement with FastAPI endpoints.
let store: CareRequest[] = loadStored<CareRequest[]>(REQ_KEY, [...sampleRequests])

const persist = () => saveStored(REQ_KEY, store)

export const requestService = {
  async list(): Promise<CareRequest[]> {
    return [...store]
  },

  /** Re-read after another tab of this browser changed the stored requests. */
  async reload(): Promise<CareRequest[]> {
    store = loadStored<CareRequest[]>(REQ_KEY, store)
    return [...store]
  },

  async addNote(id: string, text: string, by: string): Promise<CareRequest[]> {
    const now = new Date().toISOString()
    store = store.map((r) =>
      r.id !== id
        ? r
        : {
            ...r,
            followUps: [...(r.followUps ?? []), { text, at: now, by }],
            timeline: [...(r.timeline ?? []), { status: 'Note', at: now, by, detail: text }],
          }
    )
    persist()
    return [...store]
  },

  async setStatus(id: string, status: Status, by: string): Promise<CareRequest[]> {
    const now = new Date().toISOString()
    store = store.map((r) =>
      r.id !== id
        ? r
        : {
            ...r,
            status,
            ...(status === 'Acknowledged' && { acknowledgedAt: now, acknowledgedBy: by }),
            ...(status === 'In Progress' && { inProgressAt: now, acknowledgedBy: r.acknowledgedBy ?? by }),
            ...(status === 'Completed' && { completedAt: now, acknowledgedBy: r.acknowledgedBy ?? by }),
            timeline: [...(r.timeline ?? []), { status, at: now, by }],
          }
    )
    persist()
    return [...store]
  },

  async create(
    data: Omit<CareRequest, 'id' | 'status' | 'createdAt' | 'timeline'>,
    by: string,
    suppressDuplicates = true
  ): Promise<{ list: CareRequest[]; created: CareRequest } | null> {
    if (suppressDuplicates && data.source === 'Gesture') {
      const open = store.some(
        (r) =>
          r.bedId === data.bedId &&
          r.requestType === data.requestType &&
          (r.status === 'Pending' || r.status === 'Acknowledged' || r.status === 'In Progress')
      )
      if (open) return null
    }
    const now = new Date().toISOString()
    const numericMax = store.reduce((m, r) => {
      const num = parseInt(r.id.replace(/\D/g, ''), 10)
      return Number.isFinite(num) ? Math.max(m, num) : m
    }, 1000)
    const created: CareRequest = {
      ...data,
      id: `REQ-${numericMax + 1}`,
      status: 'Pending',
      createdAt: now,
      timeline: [
        {
          status: 'Created',
          at: now,
          by,
          detail:
            data.source === 'Gesture' && data.confidence !== null
              ? `${data.requestType} gesture recognised (${Math.round(data.confidence * 100)}%)`
              : data.note || 'Manual request submitted',
        },
      ],
    }
    store = [created, ...store]
    persist()
    return { list: [...store], created }
  },

  async reset(): Promise<CareRequest[]> {
    store = [...sampleRequests]
    persist()
    return [...store]
  },
}
