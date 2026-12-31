import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, ShieldCheck } from 'lucide-react'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { submitGesture } from '../../services/gestureRequest'
import { createHandTracker } from '../../services/handTracker'
import { mlApi, type Prediction } from '../../services/mlApi'
import { initialState, RecognitionController } from '../../services/recognitionController'
import { publishStatus } from '../../services/recognitionStatus'
import type { Bed } from '../../types'

// One ID per bed for this tab, so restarting the camera keeps the backend cooldown.
const sessionIds = new Map<string, string>()
const sessionFor = (bedId: string) => {
  if (!sessionIds.has(bedId)) sessionIds.set(bedId, `web-${crypto.randomUUID()}`)
  return sessionIds.get(bedId)!
}

export default function GestureCamera({ bed, className }: { bed: Bed; className: string }) {
  const { create } = useData()
  const { off } = useAdmin()
  const { notify } = useToast()
  const videoRef = useRef<HTMLVideoElement>(null)
  const controller = useRef<RecognitionController | null>(null)
  const [state, setState] = useState(initialState)
  const [last, setLast] = useState<string | null>(null)

  // The controller outlives renders, so give it the newest create() through a ref.
  const accepted = useRef<(p: Prediction) => void>(() => {})
  accepted.current = async (prediction) => {
    setLast(prediction.gesture)
    const { created, message } = await submitGesture(prediction, bed, off, create)
    if (message) notify(message, created ? undefined : 'info')
  }

  const blocked = !bed.recognition
    ? 'Recognition is paused for this bed by your caregiver.'
    : bed.commPreference === 'Manual Only'
      ? 'This bed is set to touch buttons only (see My Details).'
      : null

  const stop = useCallback(() => controller.current?.stop(), [])

  useEffect(() => {
    controller.current = new RecognitionController(
      {
        api: mlApi,
        getStream: () => navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }),
        createTracker: createHandTracker,
        onState: setState,
        onAccepted: (p) => accepted.current(p),
        isHidden: () => document.hidden,
      },
      sessionFor(bed.id)
    )
    return () => controller.current?.stop() // leaving the page releases the camera
  }, [bed.id])

  useEffect(() => { if (blocked) stop() }, [blocked, stop])

  // Publish only when something visible changes.
  useEffect(() => {
    publishStatus({ bedId: bed.id, camera: state.camera, message: state.message, gesture: state.gesture, confidence: state.confidence })
  }, [bed.id, state.camera, state.message, state.gesture]) // eslint-disable-line react-hooks/exhaustive-deps

  const active = state.camera === 'on' || state.camera === 'starting'

  return (
    <section aria-label="Hand gesture camera" className={`space-y-4 p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Use hand gestures</h2>
        {active ? (
          <button type="button" className="btn" onClick={stop}><CameraOff size={18} /> Stop Camera</button>
        ) : (
          <button type="button" className="btn-p" disabled={!!blocked} onClick={() => videoRef.current && controller.current?.start(videoRef.current)}>
            <Camera size={18} /> Start Camera
          </button>
        )}
      </div>
      {blocked && <p className="text-sm font-semibold">{blocked}</p>}
      <video ref={videoRef} muted playsInline aria-label="Live camera preview"
        className={`mx-auto aspect-[4/3] w-full max-w-md -scale-x-100 rounded-2xl bg-black object-contain ${active ? '' : 'hidden'}`} />
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="opacity-65">Camera</dt><dd className="font-semibold">{{ off: 'Off', starting: 'Starting…', on: 'On', error: 'Unavailable' }[state.camera]}</dd></div>
        <div><dt className="opacity-65">Hand</dt><dd className="font-semibold">{state.camera !== 'on' ? '—' : state.handDetected ? 'Detected' : 'Not detected'}</dd></div>
        <div>
          <dt className="opacity-65">Seeing now</dt>
          <dd className="font-semibold">{state.gesture ? `${state.gesture} (${Math.round((state.confidence ?? 0) * 100)}%)` : '—'}</dd>
        </div>
        <div><dt className="opacity-65">Last recognised gesture</dt><dd className="font-semibold">{last ?? '—'}</dd></div>
      </dl>
      <p role="status" className="font-medium">{state.message}</p>
      <p className="flex items-start gap-2 text-xs opacity-75">
        <ShieldCheck size={16} className="shrink-0" />
        Starting the camera means you agree to live hand detection. Video stays on this device and is not recorded; only hand-position numbers are sent.
      </p>
    </section>
  )
}
