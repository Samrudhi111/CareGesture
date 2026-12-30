import { useState } from 'react'
import { Activity, Camera, CameraOff, ShieldCheck, Sparkles } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { gestureById, requestGestures } from '../../data/gestures'
import type { Gesture, GestureClass } from '../../types'
import { formatTimeOnly } from '../../utils/format'

const pipelineSteps = [
  'Webcam frame input',
  'Hand detection',
  'Landmark extraction',
  'Feature normalization',
  'Gesture classification',
  'Confidence & stability check',
  'Duplicate suppression',
  'Request creation',
]

interface StationEvent {
  at: string
  gesture: GestureClass | 'Uncertain'
  confidence: number | null
  outcome: string
  ok: boolean
}

export default function GestureStation() {
  const { beds, create, toggleRecognition } = useData()
  const { off, settings } = useAdmin()
  const { notify } = useToast()

  const [bedId, setBedId] = useState(beds[0]?.id ?? '')
  const [latestGesture, setLatestGesture] = useState<GestureClass>('Neutral')
  const [latestConfidence, setLatestConfidence] = useState<number | null>(null)
  const [statusMessage, setStatusMessage] = useState('Idle — waiting for simulated gesture input.')
  const [log, setLog] = useState<StationEvent[]>([])

  const bed = beds.find((b) => b.id === bedId) ?? beds[0]

  const recordEvent = (gesture: GestureClass | 'Uncertain', confidence: number | null, outcome: string, ok: boolean) => {
    setStatusMessage(outcome)
    setLog((prev) => [{ at: new Date().toISOString(), gesture, confidence, outcome, ok }, ...prev].slice(0, 8))
  }

  const simulateDetection = async (g: GestureClass, confidence: number) => {
    if (!bed) return
    setLatestGesture(g)
    setLatestConfidence(confidence)

    if (g === 'Neutral') {
      recordEvent('Neutral', confidence, 'Neutral resting pose detected. No request created.', true)
      return
    }
    if (!bed.recognition) {
      recordEvent(g, confidence, 'Recognition service is paused for this bed. No request created.', false)
      notify('Recognition service is paused for this bed.', 'error')
      return
    }
    if (bed.camera !== 'Connected' && bed.camera !== 'Low Light') {
      recordEvent(g, confidence, `Camera status is "${bed.camera}". Use manual fallback instead.`, false)
      notify(`Camera unavailable (${bed.camera}).`, 'error')
      return
    }
    if (off.includes(g)) {
      recordEvent(g, confidence, `${g} gesture is currently deactivated in Admin Gesture Config.`, false)
      notify(`${g} is inactive.`, 'info')
      return
    }
    if (confidence * 100 < settings.threshold) {
      recordEvent('Uncertain', confidence, `Confidence (${Math.round(confidence * 100)}%) below threshold (${settings.threshold}%). Ignored.`, false)
      notify('Uncertain detection safely ignored.', 'info')
      return
    }

    const created = await create(bed.id, g as Gesture, confidence, '', 'Gesture Station (Demo)', 'system')
    if (!created) {
      recordEvent(g, confidence, `Duplicate ${g} request suppressed (already open for ${bed.patientRef}).`, false)
      notify(`Duplicate ${g} request suppressed.`, 'info')
      return
    }
    recordEvent(g, confidence, `${created.id} created for ${bed.patientRef || `Bed ${bed.bedNumber}`}.`, true)
    notify(`Simulated ${g} request created (${created.id}).`)
  }

  if (!bed) return null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Patient Communication"
        title="Gesture Station"
        description="Demonstration console showing how a bedside camera station interacts with gesture configuration, thresholds, and live requests."
        badge={<PillBadge tone="amber">Demonstration Mode — No Real Webcam</PillBadge>}
        actions={
          <select
            aria-label="Select monitoring bed"
            className="input !w-auto"
            value={bed.id}
            onChange={(e) => setBedId(e.target.value)}
          >
            {beds.map((b) => (
              <option key={b.id} value={b.id}>
                Ward {b.wardId}, Rm {b.roomNumber} · Bed {b.bedNumber} ({b.patientRef || 'Empty'})
              </option>
            ))}
          </select>
        }
      />

      {/* Device info strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card !p-4">
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Location</p>
          <p className="mt-1 font-semibold">Ward {bed.wardId}, Room {bed.roomNumber}, Bed {bed.bedNumber}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Device ID</p>
          <p className="mt-1 font-mono text-sm font-semibold">{bed.deviceId || 'Unassigned'}</p>
        </div>
        <div className="card flex items-center justify-between gap-2 !p-4">
          <div>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Camera Status</p>
            <div className="mt-1"><CameraBadge status={bed.camera} /></div>
          </div>
        </div>
        <div className="card flex items-center justify-between gap-2 !p-4">
          <div>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Recognition Service</p>
            <p className="mt-1 text-sm font-semibold">{bed.recognition ? 'Active (Demo)' : 'Paused'}</p>
          </div>
          <button
            type="button"
            className="btn !px-2.5 !py-1.5 !text-xs"
            onClick={() => {
              toggleRecognition(bed.id)
              notify(`Recognition ${bed.recognition ? 'paused' : 'enabled'} for ${bed.deviceId}.`, 'info')
            }}
          >
            {bed.recognition ? 'Pause' : 'Enable'}
          </button>
        </div>
      </div>

      {/* Main Preview + Latest Detection */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card space-y-4 lg:col-span-7">
          <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-[#9B87B8]/60 bg-[#2E243D] p-6 text-center text-white">
            <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/10">
              {bed.camera === 'Connected' || bed.camera === 'Low Light' ? (
                <Camera size={28} />
              ) : (
                <CameraOff size={28} />
              )}
            </span>
            <p className="text-base font-semibold">Webcam not connected – demonstration mode</p>
            <p className="mt-1 max-w-sm text-xs text-[#EDE7F4]/80">
              No live video feed is shown or recorded. Use the clearly labeled simulation controls below to test request workflows and threshold checks.
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#CFE1DD] bg-[#E8F1EF] px-4 py-3 text-xs text-[#255D54] dark:border-[#2F524C] dark:bg-[#1E3431] dark:text-[#9AD3C8]">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            <span>
              <b>Privacy notice:</b> Obtain patient consent before activating a bedside camera. Raw video should never be stored or exposed to general admin dashboards.
            </span>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-4 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#9B87B8]">
              Latest Simulated Detection
            </p>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#E4DDE9] bg-[#F8F7FA] dark:border-[#3B334D] dark:bg-[#1B1726]">
              <img
                src={gestureById[latestGesture].image}
                alt={gestureById[latestGesture].imageAlt}
                className="aspect-[16/9] w-full object-cover object-center"
              />
              <div className="flex items-center gap-3 p-3.5">
                <HandIllustration gesture={latestGesture} className="h-14 w-14 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">
                    {latestGesture === 'Comfort'
                      ? `Comfort ("I'm okay")`
                      : latestGesture === 'Neutral'
                      ? 'Neutral (No Request)'
                      : latestGesture}
                  </h2>
                  <p className="text-xs font-medium text-[#514267] dark:text-[#EDE7F4]">
                    {gestureById[latestGesture].poseName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#667085] dark:text-[#B8AEC9]">
                    {latestConfidence !== null
                      ? `Simulated confidence: ${Math.round(latestConfidence * 100)}% (threshold: ${settings.threshold}%)`
                      : 'No simulated prediction yet'}
                  </p>
                </div>
              </div>
            </div>
            <p role="status" className="mt-3 rounded-lg bg-[#F4F0F8] px-3 py-2 text-xs font-medium text-[#514267] dark:bg-[#2A2438] dark:text-[#EDE7F4]">
              {statusMessage}
            </p>
          </div>

          <div className="space-y-2 border-t border-[#E4DDE9] pt-4 dark:border-[#3B334D]">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#667085] dark:text-[#B8AEC9]">
              <Sparkles size={14} className="text-[#9B87B8]" /> Simulation Controls (Demo Only)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {requestGestures.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => simulateDetection(g, 0.92)}
                  className="btn !justify-start !gap-2 !px-2.5 !py-2 !text-xs"
                >
                  <HandIllustration gesture={g} className="h-7 w-7 shrink-0" />
                  {g}
                </button>
              ))}
              <button
                type="button"
                onClick={() => simulateDetection('Neutral', 0.97)}
                className="btn !justify-start !gap-2 !px-2.5 !py-2 !text-xs"
              >
                <HandIllustration gesture="Neutral" className="h-7 w-7 shrink-0" />
                Neutral
              </button>
            </div>
            <button
              type="button"
              onClick={() => simulateDetection('Water', 0.58)}
              className="btn-soft w-full !py-1.5 !text-xs"
            >
              Simulate Uncertain Prediction (58% — below threshold)
            </button>
          </div>
        </div>
      </div>

      {/* Recent station log & Planned recognition pipeline */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card space-y-3 lg:col-span-6">
          <h2 className="text-sm font-semibold">Recent Station Activity (This Session)</h2>
          {log.length === 0 ? (
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
              Trigger a simulation button above to inspect how detections are checked and converted into requests.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
              {log.map((ev, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold">{ev.gesture}</span>
                    {ev.confidence !== null && (
                      <span className="ml-1.5 text-[#667085]">({Math.round(ev.confidence * 100)}%)</span>
                    )}
                    <p className="text-[#667085] dark:text-[#B8AEC9]">{ev.outcome}</p>
                  </div>
                  <span className="shrink-0 text-[#98A2B3]">{formatTimeOnly(ev.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card space-y-3 lg:col-span-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Activity size={16} className="text-[#514267] dark:text-[#9B87B8]" />
            Planned Recognition Pipeline (Future Integration)
          </h2>
          <ol className="grid gap-2 sm:grid-cols-2">
            {pipelineSteps.map((step, i) => (
              <li
                key={step}
                className="flex items-center gap-2.5 rounded-lg border border-[#E4DDE9] bg-[#F8F7FA] px-3 py-2 text-xs dark:border-[#3B334D] dark:bg-[#1B1726]"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#EDE7F4] font-mono text-[10px] font-bold text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
