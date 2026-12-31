// Camera lifecycle and prediction loop. No React and no request creation in here.
// Thresholds, stability and cooldown are decided ONLY by the backend.
import { extractFeatures, FEATURE_VERSION, largestHand } from './features'
import type { HandTracker } from './handTracker'
import type { MlApi, Prediction } from './mlApi'

export const FRAME_MS = 125 // about 8 predictions per second

export type CameraState = 'off' | 'starting' | 'on' | 'error'

export interface RecognitionState {
  camera: CameraState
  service: 'ok' | 'unreachable'
  handDetected: boolean
  message: string
  gesture: string | null
  confidence: number | null
}

export const initialState: RecognitionState = {
  camera: 'off', service: 'ok', handDetected: false, message: 'Camera is off', gesture: null, confidence: null,
}

export interface Deps {
  api: MlApi
  getStream: () => Promise<MediaStream>
  createTracker: () => Promise<HandTracker>
  onState: (state: RecognitionState) => void
  onAccepted: (prediction: Prediction) => void
  isHidden?: () => boolean
}

export function cameraErrorMessage(error: unknown): string {
  const name = (error as { name?: string })?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera permission was not given. Please allow the camera, or use the buttons below.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.'
  if (name === 'NotReadableError') return 'The camera is being used by another application.'
  return 'The camera could not be started.'
}

export class RecognitionController {
  state: RecognitionState = initialState
  private stream: MediaStream | null = null
  private tracker: HandTracker | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight = false
  private hadHand = false
  private run = 0 // increases on every start/stop so late replies are ignored

  constructor(private deps: Deps, private sessionId: string) {}

  private update(patch: Partial<RecognitionState>) {
    this.state = { ...this.state, ...patch }
    this.deps.onState(this.state)
  }

  async start(video: HTMLVideoElement) {
    if (this.state.camera === 'starting' || this.state.camera === 'on') return
    const run = ++this.run
    this.update({ ...initialState, camera: 'starting', message: 'Starting camera…' })
    try {
      const status = await this.deps.api.status()
      if (run !== this.run) return
      if (!status.model_loaded) return this.fail('The recognition model is not available. Please use the buttons.')
      if (status.feature_version !== FEATURE_VERSION) {
        return this.fail('Recognition is disabled: the app and model use different feature versions.')
      }
      await this.deps.api.reset(this.sessionId)
    } catch {
      if (run === this.run) this.fail('Cannot reach the recognition service. Please use the buttons.', 'unreachable')
      return
    }
    if (run !== this.run) return

    let stream: MediaStream
    try {
      stream = await this.deps.getStream()
    } catch (error) {
      if (run === this.run) this.fail(cameraErrorMessage(error))
      return
    }
    if (run !== this.run) return stream.getTracks().forEach((t) => t.stop())
    this.stream = stream
    stream.getTracks().forEach((t) => {
      t.onended = () => { if (run === this.run) this.fail('The camera was disconnected.') }
    })

    try {
      video.srcObject = stream
      await video.play()
      const tracker = await this.deps.createTracker()
      if (run !== this.run) return tracker.close()
      this.tracker = tracker
    } catch {
      if (run === this.run) this.fail('Hand detection could not be started. Please use the buttons.')
      return
    }
    this.update({ camera: 'on', message: 'Show your hand to the camera' })
    this.timer = setInterval(() => void this.tick(video, run), FRAME_MS)
  }

  /** One frame. Skipped while the previous request is still running. */
  async tick(video: HTMLVideoElement, run = this.run) {
    if (run !== this.run || this.inFlight || !this.tracker || video.readyState < 2) return
    if (this.deps.isHidden?.()) return
    this.inFlight = true
    try {
      const width = video.videoWidth
      const height = video.videoHeight
      let features: number[] | null
      try {
        const hand = largestHand(this.tracker.detect(video, performance.now()), width, height)
        features = hand ? extractFeatures(hand, width, height) : null
      } catch {
        this.fail('Hand detection stopped unexpectedly.')
        return
      }
      if (!features) {
        // Tell the backend once, when the hand disappears.
        if (this.hadHand) {
          await this.deps.api.noHand(this.sessionId)
          this.hadHand = false
        }
        if (run === this.run) this.update({ service: 'ok', handDetected: false, gesture: null, confidence: null, message: 'No hand detected' })
        return
      }
      this.hadHand = true
      const result = await this.deps.api.predict(this.sessionId, features, FEATURE_VERSION)
      if (run !== this.run) return
      this.update({ service: 'ok', handDetected: true, gesture: result.gesture, confidence: result.confidence, message: result.status })
      if (result.request_accepted === true) this.deps.onAccepted(result)
    } catch {
      if (run === this.run) this.update({ service: 'unreachable', message: 'Recognition service unavailable. Retrying… the buttons still work.' })
    } finally {
      this.inFlight = false
    }
  }

  private release() {
    this.run++
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
    this.tracker?.close()
    this.tracker = null
    this.hadHand = false
  }

  private fail(message: string, service: 'ok' | 'unreachable' = 'ok') {
    this.release()
    this.update({ ...initialState, camera: 'error', service, message })
  }

  stop() {
    const wasActive = this.state.camera === 'on'
    this.release()
    this.update(initialState)
    if (wasActive) void this.deps.api.reset(this.sessionId).catch(() => {})
  }
}
