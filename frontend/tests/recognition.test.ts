import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Prediction } from '../src/services/mlApi'
import { RecognitionController, type Deps } from '../src/services/recognitionController'
import cases from './parity.json'

const reply = (patch: Partial<Prediction> = {}): Prediction => ({
  hand_detected: true, gesture: 'Water', confidence: 0.94, status: 'Hold still 1/8', request: null, request_accepted: false, ...patch,
})
const video = { play: async () => {}, readyState: 4, videoWidth: 640, videoHeight: 480, srcObject: null } as unknown as HTMLVideoElement

function setup(patch: Partial<Deps> = {}) {
  const track = { stop: vi.fn(), onended: null }
  const tracker = { detect: vi.fn(() => [cases[0]]), close: vi.fn() }
  const api = {
    health: vi.fn(), gestures: vi.fn(),
    status: vi.fn(async () => ({ model_loaded: true, feature_version: 'wrist-palm-v1' })),
    predict: vi.fn(async () => reply()),
    noHand: vi.fn(async () => reply()),
    reset: vi.fn(async () => ({ reset: true })),
  }
  const deps = {
    api, onState: vi.fn(), onAccepted: vi.fn(),
    getStream: vi.fn(async () => ({ getTracks: () => [track] }) as unknown as MediaStream),
    createTracker: vi.fn(async () => tracker),
    ...patch,
  }
  return { c: new RecognitionController(deps as unknown as Deps, 'web-test-session'), deps, api, track, tracker }
}

describe('recognition controller', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('opens one camera only and releases everything on stop', async () => {
    const { c, deps, track, tracker, api } = setup()
    await Promise.all([c.start(video), c.start(video)])
    expect(deps.getStream).toHaveBeenCalledTimes(1)
    c.stop()
    expect(track.stop).toHaveBeenCalled()
    expect(tracker.close).toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.predict).not.toHaveBeenCalled()
  })

  it('stops a camera that opens after the patient has left', async () => {
    let open!: (s: MediaStream) => void
    const { c, track } = setup({ getStream: () => new Promise((r) => { open = r }) })
    const starting = c.start(video)
    await vi.advanceTimersByTimeAsync(0)
    c.stop()
    open({ getTracks: () => [track] } as unknown as MediaStream)
    await starting
    expect(track.stop).toHaveBeenCalled()
  })

  it('sends 63 features and never overlaps requests', async () => {
    const { c, api } = setup()
    api.predict.mockImplementation(() => new Promise(() => {}))
    await c.start(video)
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.predict).toHaveBeenCalledTimes(1)
    const [session, features, version] = api.predict.mock.calls[0] as unknown as [string, number[], string]
    expect([session, features.length, version]).toEqual(['web-test-session', 63, 'wrist-palm-v1'])
    c.stop()
  })

  it.each([
    ['Neutral - no request', { gesture: 'Neutral' as const }],
    ['Uncertain - rejected', { confidence: 0.5 }],
    ['Hold still 7/8', {}],
    ['Duplicate suppressed (cooldown)', {}],
  ])('does not accept: %s', async (status, patch) => {
    const { c, api, deps } = setup()
    api.predict.mockResolvedValue(reply({ status, ...patch }))
    await c.start(video)
    await vi.advanceTimersByTimeAsync(1000)
    expect(deps.onAccepted).not.toHaveBeenCalled()
    c.stop()
  })

  it('passes on a backend acceptance', async () => {
    const { c, api, deps } = setup()
    api.predict.mockResolvedValueOnce(reply({ request_accepted: true, status: 'Accepted' }))
    await c.start(video)
    await vi.advanceTimersByTimeAsync(600)
    expect(deps.onAccepted).toHaveBeenCalledTimes(1)
    c.stop()
  })

  it('reports no hand once and does not predict', async () => {
    const { c, api, tracker } = setup()
    await c.start(video)
    await vi.advanceTimersByTimeAsync(125)
    tracker.detect.mockReturnValue([])
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.noHand).toHaveBeenCalledTimes(1)
    expect(api.predict).toHaveBeenCalledTimes(1)
    expect(c.state.handDetected).toBe(false)
    c.stop()
  })

  it('survives a backend outage and recovers', async () => {
    const { c, api } = setup()
    await c.start(video)
    api.predict.mockRejectedValueOnce(new Error('down'))
    await vi.advanceTimersByTimeAsync(125)
    expect(c.state.service).toBe('unreachable')
    await vi.advanceTimersByTimeAsync(125)
    expect(c.state.service).toBe('ok')
    c.stop()
  })

  it.each([
    [{ model_loaded: false, feature_version: null }],
    [{ model_loaded: true, feature_version: 'other' }],
  ])('keeps the camera closed for an unusable model', async (status) => {
    const { c, api, deps } = setup()
    api.status.mockResolvedValue(status as never)
    await c.start(video)
    expect(deps.getStream).not.toHaveBeenCalled()
    expect(c.state.camera).toBe('error')
  })

  it.each([['NotAllowedError', 'permission'], ['NotFoundError', 'No camera']])('explains %s', async (name, text) => {
    const { c } = setup({ getStream: async () => { throw Object.assign(new Error(), { name }) } })
    await c.start(video)
    expect(c.state.message).toContain(text)
  })
})
