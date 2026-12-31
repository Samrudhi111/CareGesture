import { useEffect, useState } from 'react'
import { Activity, ShieldCheck } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { API_URL, mlApi, type GestureInfo, type ModelStatus } from '../../services/mlApi'
import { readStatus, STATUS_KEY } from '../../services/recognitionStatus'
import { formatTimeOnly } from '../../utils/format'

const pipelineSteps = [
  'Patient device webcam',
  'Hand detection (browser)',
  'Landmark extraction',
  'Feature normalization',
  'Gesture classification (FastAPI)',
  'Confidence & stability check',
  'Duplicate suppression',
  'Request creation',
]

/** Monitoring and diagnostics only. This page never opens a camera or creates requests. */
export default function GestureStation() {
  const { beds, requests, toggleRecognition } = useData()
  const { notify } = useToast()
  const [bedId, setBedId] = useState(beds[0]?.id ?? '')
  const [model, setModel] = useState<ModelStatus | null>(null)
  const [gestures, setGestures] = useState<GestureInfo[]>([])
  const [connection, setConnection] = useState<'Checking…' | 'Connected' | 'Not reachable'>('Checking…')
  const [statuses, setStatuses] = useState(readStatus)

  useEffect(() => {
    let alive = true
    const check = async () => {
      try {
        const [status, list] = await Promise.all([mlApi.status(), mlApi.gestures()])
        if (!alive) return
        setModel(status)
        setGestures(list)
        setConnection('Connected')
      } catch {
        if (alive) {
          setModel(null)
          setConnection('Not reachable')
        }
      }
    }
    void check()
    const timer = setInterval(check, 10000)
    const onStorage = (e: StorageEvent) => { if (e.key === STATUS_KEY) setStatuses(readStatus()) }
    window.addEventListener('storage', onStorage)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const bed = beds.find((b) => b.id === bedId) ?? beds[0]
  if (!bed) return null
  const latest = statuses[bed.id]
  const recent = requests
    .filter((r) => r.bedId === bed.id && r.source === 'Gesture')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
  const muted = 'text-[#667085] dark:text-[#B8AEC9]'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Patient Communication"
        title="Gesture Station"
        description="Monitoring and diagnostics for bedside gesture recognition. The camera runs only on the patient device."
        badge={<PillBadge tone={connection === 'Connected' && model?.model_loaded ? 'lavender' : 'amber'}>ML service: {connection}</PillBadge>}
        actions={
          <select aria-label="Select monitoring bed" className="input !w-auto" value={bed.id} onChange={(e) => setBedId(e.target.value)}>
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
            <p className="mt-1 text-sm font-semibold">{bed.recognition ? 'Enabled' : 'Paused'}</p>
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

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card space-y-3 lg:col-span-6">
          <h2 className="text-sm font-semibold">Latest recognition from the patient device</h2>
          {latest ? (
            <div className="text-sm">
              <p className="font-semibold">{latest.gesture ? `${latest.gesture} (${Math.round((latest.confidence ?? 0) * 100)}%)` : 'No gesture'}</p>
              <p role="status">{latest.message}</p>
              <p className={`text-xs ${muted}`}>Camera {latest.camera} · last change {formatTimeOnly(latest.at)}</p>
            </div>
          ) : (
            <p className={`text-xs ${muted}`}>Nothing received yet for this bed.</p>
          )}
          <p className={`text-xs ${muted}`}>Only visible when the patient page is open in this same browser.</p>
        </div>

        <div className="card space-y-2 text-sm lg:col-span-6">
          <h2 className="font-semibold">Model diagnostics</h2>
          <p>API: <span className="font-mono text-xs">{API_URL}</span></p>
          <p>Model: {model ? (model.model_loaded ? `${model.model_name} loaded` : 'Not loaded') : '—'}</p>
          <p>Feature version: {model?.feature_version ?? '—'}</p>
          <p>
            {model
              ? `Threshold ${Math.round(model.confidence_threshold * 100)}% · ${model.stability_frames} stable frames · ${model.cooldown_seconds}s cooldown`
              : 'Settings unavailable'}
          </p>
          <div className={`flex items-start gap-2 text-xs ${muted}`}>
            <ShieldCheck size={16} className="shrink-0" />
            <span>Obtain patient consent before using a bedside camera. Video is never stored or shown here.</span>
          </div>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-sm font-semibold">Supported gestures</h2>
        {gestures.length === 0 ? (
          <p className={`text-xs ${muted}`}>Start the backend to load the gesture list.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gestures.map((g) => (
              <li key={g.name} className="flex items-center gap-3 text-xs">
                <HandIllustration gesture={g.name} className="h-10 w-10 shrink-0" />
                <div>
                  <p className="font-semibold">{g.name}</p>
                  <p className={muted}>{g.request_description}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card space-y-3 lg:col-span-6">
          <h2 className="text-sm font-semibold">Recent gesture requests for this bed</h2>
          {recent.length === 0 ? (
            <p className={`text-xs ${muted}`}>No gesture requests yet.</p>
          ) : (
            <ul className="divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
              {recent.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 py-2 text-xs">
                  <span><b>{r.requestType}</b> · {r.patientRef} · {r.status}</span>
                  <span className={muted}>{formatTimeOnly(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card space-y-3 lg:col-span-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Activity size={16} /> Recognition pipeline</h2>
          <ol className="list-decimal space-y-1 pl-5 text-xs">
            {pipelineSteps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </div>
      </div>
    </div>
  )
}
