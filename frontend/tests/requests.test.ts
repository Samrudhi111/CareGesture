import { beforeAll, describe, expect, it, vi } from 'vitest'
import { submitGesture } from '../src/services/gestureRequest'
import { ApiError, mlApi, type Prediction } from '../src/services/mlApi'
import type { Bed } from '../src/types'

const bed = { id: 'b1', patientRef: 'PT-1' } as Bed
const accepted: Prediction = { hand_detected: true, gesture: 'Water', confidence: 0.94, status: 'Accepted', request: 'Patient requests water', request_accepted: true }

describe('accepted gesture to request', () => {
  it('calls DataContext.create once with gesture details', async () => {
    const create = vi.fn(async () => ({ id: 'REQ-1' }) as never)
    await submitGesture(accepted, bed, [], create)
    expect(create).toHaveBeenCalledWith('b1', 'Water', 0.94, '', 'PT-1', 'system')
    expect(create).toHaveBeenCalledTimes(1)
  })
  it('creates nothing when not accepted, Neutral or switched off', async () => {
    const create = vi.fn()
    await submitGesture({ ...accepted, request_accepted: false }, bed, [], create)
    await submitGesture({ ...accepted, gesture: 'Neutral' }, bed, [], create)
    await submitGesture(accepted, bed, ['Water'], create)
    expect(create).not.toHaveBeenCalled()
  })
})

describe('request service', () => {
  let service: typeof import('../src/services/requestService').requestService
  beforeAll(async () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) })
    service = (await import('../src/services/requestService')).requestService
  })
  const base = { bedId: 'test-bed', patientRef: 'PT-9', wardId: 'A', roomNumber: '1', bedNumber: '1', requestType: 'Food' as const }

  it('keeps manual requests working', async () => {
    const result = await service.create({ ...base, gestureType: null, source: 'Manual', confidence: null }, 'nurse')
    expect(result?.created).toMatchObject({ source: 'Manual', status: 'Pending', confidence: null })
  })
  it('suppresses a repeat gesture request while one is open, and no longer says Simulated', async () => {
    const data = { ...base, requestType: 'Water' as const, gestureType: 'Water' as const, source: 'Gesture' as const, confidence: 0.9 }
    const first = await service.create(data, 'PT-9')
    expect(first?.created.timeline?.[0].detail).toBe('Water gesture recognised (90%)')
    expect(await service.create(data, 'PT-9')).toBeNull()
  })
})

describe('API client', () => {
  it('posts the Stage 5 schema', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(accepted)))
    vi.stubGlobal('fetch', fetch)
    await mlApi.predict('session-1', [0, 1], 'wrist-palm-v1')
    expect(fetch.mock.calls[0][0]).toBe('http://127.0.0.1:8000/api/ml/predict')
    expect(JSON.parse(fetch.mock.calls[0][1].body as string)).toEqual({ session_id: 'session-1', features: [0, 1], feature_version: 'wrist-palm-v1' })
  })
  it('turns backend and network errors into ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{"message":"Model artifact not found"}}', { status: 503 })))
    await expect(mlApi.status()).rejects.toThrow('Model artifact not found')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('refused') }))
    await expect(mlApi.status()).rejects.toBeInstanceOf(ApiError)
  })
})
