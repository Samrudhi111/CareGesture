import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  BellOff,
  Camera,
  CameraOff,
  CheckCircle2,
  Contrast,
  Hand,
  HelpCircle,
  Home,
  LogOut,
  MessageSquareHeart,
  Type,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { useAdmin } from '../../context/AdminContext'
import { gestureDefinitions, gestureById } from '../../data/gestures'
import type { Bed, Gesture, Status } from '../../types'
import { formatTimeOnly, isRequestOpen } from '../../utils/format'
import HandIllustration from '../../components/gestures/HandIllustration'
import BrandLogo from '../../components/common/BrandLogo'
import { ConfirmDialog } from '../../components/common/Modal'
import GestureCamera from '../../components/patient/GestureCamera'

const friendlyStatus: Record<Status, { label: string; headline: (type: string) => string }> = {
  Pending: {
    label: 'Waiting for caregiver',
    headline: (t) => `Your request for ${t.toLowerCase()} has been received and is waiting for a caregiver.`,
  },
  Acknowledged: {
    label: 'Acknowledged',
    headline: (t) => `A caregiver has acknowledged your request for ${t.toLowerCase()}.`,
  },
  'In Progress': {
    label: 'Being attended to',
    headline: (t) => `A caregiver is on the way and attending to your ${t.toLowerCase()} request.`,
  },
  Completed: {
    label: 'Completed',
    headline: (t) => `Your request for ${t.toLowerCase()} has been completed.`,
  },
  Cancelled: {
    label: 'Cancelled',
    headline: (t) => `Your request for ${t.toLowerCase()} was cancelled.`,
  },
  Invalid: {
    label: 'Cleared',
    headline: (t) => `Your request for ${t.toLowerCase()} was marked as not needed.`,
  },
}

const progressSteps: { status: Status; label: string }[] = [
  { status: 'Pending', label: 'Submitted' },
  { status: 'Acknowledged', label: 'Acknowledged' },
  { status: 'In Progress', label: 'Being attended' },
  { status: 'Completed', label: 'Completed' },
]

type Tab = 'home' | 'requests' | 'guide' | 'profile'

export default function Patient() {
  const { beds, requests, create, setStatus, updateBed } = useData()
  const { role, user, logout } = useAuth()
  const { reducedMotion, toggleReducedMotion } = useTheme()
  const { off } = useAdmin()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [tab, setTab] = useState<Tab>('home')
  const [selectedBedId, setSelectedBedId] = useState<string>(user?.bedId ?? beds[0]?.id ?? '')
  const [pendingPick, setPendingPick] = useState<Gesture | null>(null)
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null)
  const [largeText, setLargeText] = useState(false)
  const [highContrast, setHighContrast] = useState(false)

  if (role !== 'patient') return <Navigate to="/login" replace />

  const occupiedBeds = beds.filter((b) => b.patientRef)
  const bed: Bed | undefined =
    occupiedBeds.find((b) => b.id === selectedBedId) ?? occupiedBeds[0] ?? beds[0]

  if (!bed) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="card max-w-md space-y-3">
          <h1 className="text-xl font-bold">No bedside profile assigned</h1>
          <p className="text-sm text-[#667085]">Please ask a caregiver or administrator to assign a bed.</p>
          <Link to="/login" className="btn-p">Return to Sign In</Link>
        </div>
      </div>
    )
  }

  const myRequests = requests
    .filter((r) => r.bedId === bed.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const openRequests = myRequests.filter(isRequestOpen)

  const cameraAllowed = bed.recognition && bed.commPreference !== 'Manual Only'
  const activeGestures = gestureDefinitions.filter((g) => g.isRequest && !off.includes(g.id))

  const cardClass = highContrast
    ? 'rounded-3xl border-[3px] border-black bg-white text-black'
    : 'rounded-3xl border border-[#E4DDE9] bg-white text-[#344054] shadow-card dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#F2EFF7]'

  const sendManualRequest = async () => {
    if (!pendingPick) return
    const created = await create(
      bed.id,
      pendingPick,
      null,
      'Sent from Patient Interface',
      bed.patientRef || 'Patient',
      'patient'
    )
    if (created) {
      notify(`Your request for ${pendingPick.toLowerCase()} has been sent.`)
    } else {
      notify('Could not send request right now. Please use the nurse-call button.', 'error')
    }
    setPendingPick(null)
  }

  const handleCancel = async () => {
    if (!cancelTargetId) return
    await setStatus(cancelTargetId, 'Cancelled', bed.patientRef || 'Patient', 'patient')
    notify('Your request was cancelled.', 'info')
    setCancelTargetId(null)
  }

  const renderTracker = (r: (typeof myRequests)[number]) => {
    const stepIdx = progressSteps.findIndex((s) => s.status === r.status)
    const info = friendlyStatus[r.status]

    return (
      <article key={r.id} className={`p-5 sm:p-6 ${cardClass}`}>
        <div className="flex flex-wrap items-center gap-4">
          <HandIllustration
            gesture={r.requestType}
            highContrast={highContrast}
            className="h-16 w-16 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">{r.requestType}</h3>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  highContrast
                    ? 'border-2 border-black bg-white text-black'
                    : r.status === 'Completed'
                    ? 'bg-[#E8F1EF] text-[#255D54] dark:bg-[#1E3431] dark:text-[#9AD3C8]'
                    : r.status === 'Pending'
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                    : r.status === 'Cancelled' || r.status === 'Invalid'
                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    : 'bg-[#EDE7F4] text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]'
                }`}
              >
                {info.label}
              </span>
            </div>
            <p className="mt-1.5 leading-snug">{info.headline(r.requestType)}</p>
            <p className="mt-1 text-xs opacity-75">Sent at {formatTimeOnly(r.createdAt)}</p>
          </div>
        </div>

        {stepIdx >= 0 && (
          <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Request progress">
            {progressSteps.map((st, idx) => {
              const reached = idx <= stepIdx
              return (
                <li key={st.status} className="space-y-1.5 text-center">
                  <div
                    className={`h-2.5 rounded-full ${
                      highContrast
                        ? reached
                          ? 'bg-black'
                          : 'border-2 border-black bg-white'
                        : reached
                        ? 'bg-[#514267] dark:bg-[#8E76B3]'
                        : 'bg-[#EDE7F4] dark:bg-[#312844]'
                    }`}
                  />
                  <span
                    className={`block text-[11px] font-semibold leading-tight sm:text-xs ${
                      reached ? 'opacity-100' : 'opacity-45'
                    }`}
                  >
                    {st.label}
                  </span>
                </li>
              )
            })}
          </ol>
        )}

        {r.status === 'Pending' && (
          <div className="mt-4 border-t border-current/10 pt-3">
            <button
              type="button"
              onClick={() => setCancelTargetId(r.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold underline ${
                highContrast ? 'text-black' : 'text-[#514267] hover:bg-[#EDE7F4] dark:text-[#EDE7F4] dark:hover:bg-[#312844]'
              }`}
            >
              Cancel this request
            </button>
          </div>
        )}
      </article>
    )
  }

  return (
    <div
      className={`min-h-screen pb-12 ${largeText ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'} ${
        highContrast
          ? 'bg-white text-black'
          : 'bg-[#F8F7FA] text-[#344054] dark:bg-[#16131E] dark:text-[#F2EFF7]'
      }`}
    >
      {/* Clean top bar */}
      <header
        className={`border-b ${
          highContrast
            ? 'border-b-[3px] border-black bg-white text-black'
            : 'border-[#E4DDE9] bg-[#514267] text-white dark:border-[#3B334D] dark:bg-[#1E1928]'
        }`}
      >
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BrandLogo dark={!highContrast} size="sm" subtitle="Patient Interface" />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={largeText}
                onClick={() => setLargeText((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${
                  highContrast
                    ? largeText
                      ? 'border-2 border-black bg-black text-white'
                      : 'border-2 border-black bg-white text-black'
                    : largeText
                    ? 'bg-white text-[#514267]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Type size={16} /> Larger Text
              </button>
              <button
                type="button"
                aria-pressed={highContrast}
                onClick={() => setHighContrast((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${
                  highContrast
                    ? 'border-2 border-black bg-black text-white'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Contrast size={16} /> High Contrast
              </button>
              <button
                type="button"
                aria-pressed={reducedMotion}
                onClick={toggleReducedMotion}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${
                  highContrast
                    ? reducedMotion
                      ? 'border-2 border-black bg-black text-white'
                      : 'border-2 border-black bg-white text-black'
                    : reducedMotion
                    ? 'bg-white text-[#514267]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <BellOff size={16} /> Less Motion
              </button>
              <button
                type="button"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${
                  highContrast
                    ? 'border-2 border-black bg-white text-black'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <LogOut size={16} /> Exit
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className={`text-2xl font-bold sm:text-3xl ${highContrast ? 'text-black' : 'text-white'}`}>
                Hello, {bed.patientName || bed.patientRef}
              </h1>
              <p className={`mt-1 text-sm sm:text-base ${highContrast ? 'text-black' : 'text-[#EDE7F4]'}`}>
                Patient {bed.patientRef} · Ward {bed.wardId}, Room {bed.roomNumber}, Bed {bed.bedNumber}
                {bed.caregiver ? ` · Caregiver: ${bed.caregiver}` : ''}
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold ${
                highContrast
                  ? 'border-2 border-black bg-white text-black'
                  : 'bg-[#E8F1EF] text-[#255D54]'
              }`}
            >
              {cameraAllowed ? <Camera size={18} /> : <CameraOff size={18} />}
              {cameraAllowed ? 'Gestures available — buttons always work' : 'Touch buttons only — tap to ask'}
            </div>
          </div>

          <p
            className={`rounded-2xl px-4 py-2.5 text-sm font-medium ${
              highContrast
                ? 'border-2 border-black bg-white text-black'
                : 'bg-white/15 text-[#EDE7F4]'
            }`}
          >
            For everyday comfort and help only. In an emergency, always press your bedside nurse-call button.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Big friendly tab navigation */}
        <nav aria-label="Patient sections" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {(
            [
              ['home', 'Ask for Help', MessageSquareHeart],
              ['requests', `My Requests${openRequests.length ? ` (${openRequests.length})` : ''}`, CheckCircle2],
              ['guide', 'Gesture Guide', Hand],
              ['profile', 'My Details', UserRound],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-4 text-sm font-bold sm:text-base ${
                  highContrast
                    ? active
                      ? 'border-[3px] border-black bg-black text-white'
                      : 'border-[3px] border-black bg-white text-black'
                    : active
                    ? 'bg-[#514267] text-white shadow-md dark:bg-[#8E76B3] dark:text-[#16131E]'
                    : 'border border-[#E4DDE9] bg-white text-[#344054] hover:border-[#9B87B8] hover:bg-[#EDE7F4]/50 dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#F2EFF7]'
                }`}
              >
                <Icon size={20} className="shrink-0" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Tab 1: Ask for Help */}
        {tab === 'home' && (
          <div className="space-y-6">
            {/* Simple confirmation panel */}
            {pendingPick && (
              <section
                role="dialog"
                aria-label="Confirm your request"
                className={`p-6 ${cardClass} border-2 ${highContrast ? 'border-black' : 'border-[#514267] bg-[#F4F0F8] dark:bg-[#2A2438]'}`}
              >
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <HandIllustration gesture={pendingPick} highContrast={highContrast} className="h-24 w-24 shrink-0" />
                  <div className="flex-1">
                    <h2 className="text-xl font-bold">
                      Send a request for {pendingPick.toLowerCase()}?
                    </h2>
                    <p className="mt-1 opacity-80">
                      Your caregiver will see “{gestureById[pendingPick].patientNeed}” right away.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={sendManualRequest}
                        className={`rounded-2xl px-6 py-4 text-lg font-bold ${
                          highContrast
                            ? 'border-[3px] border-black bg-black text-white'
                            : 'bg-[#514267] text-white hover:bg-[#3D3050] dark:bg-[#8E76B3] dark:text-[#16131E]'
                        }`}
                      >
                        Yes, Send Request
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingPick(null)}
                        className={`rounded-2xl px-6 py-4 text-lg font-bold ${
                          highContrast
                            ? 'border-[3px] border-black bg-white text-black'
                            : 'bg-[#EDE7F4] text-[#514267] hover:bg-[#DDD3EA] dark:bg-[#312844] dark:text-[#EDE7F4]'
                        }`}
                      >
                        No, Go Back
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">Tap what you need</h2>
                <button
                  type="button"
                  onClick={() => setTab('guide')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#514267] underline dark:text-[#EDE7F4]"
                >
                  <HelpCircle size={16} /> How to use hand gestures
                </button>
              </div>
              <p className="opacity-80">
                Choose a button below anytime — especially if you prefer not to use hand gestures or the camera is paused.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeGestures.map((g) => {
                  const activeReq = openRequests.find((r) => r.requestType === g.id)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={!!activeReq}
                      onClick={() => {
                        setPendingPick(g.id as Gesture)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className={`flex flex-col items-center gap-3 p-6 text-center transition ${cardClass} ${
                        activeReq
                          ? highContrast
                            ? 'opacity-70'
                            : 'bg-[#E8F1EF] dark:bg-[#1E3431]'
                          : 'hover:-translate-y-0.5 hover:border-[#514267] hover:shadow-elevated'
                      }`}
                    >
                      <HandIllustration
                        gesture={g.id}
                        highContrast={highContrast}
                        className="h-28 w-28"
                      />
                      <div>
                        <span className="block text-xl font-bold">
                          {g.id === 'Comfort' ? `Comfort` : g.label}
                        </span>
                        <span className="mt-0.5 block text-sm opacity-80">
                          {g.patientNeed} · {g.poseName}
                        </span>
                      </div>
                      {activeReq ? (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#255D54] dark:bg-[#211C2C] dark:text-[#9AD3C8]">
                          Already sent · {friendlyStatus[activeReq.status].label}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#514267] dark:text-[#EDE7F4]">
                          Tap to ask
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>

            <GestureCamera key={bed.id} bed={bed} className={cardClass} />

            {/* Current active requests right on the home view */}
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Your active requests</h2>
              {openRequests.length > 0 ? (
                <div className="space-y-3">{openRequests.map(renderTracker)}</div>
              ) : (
                <div className={`p-6 text-center ${cardClass}`}>
                  <p className="font-medium">You have no waiting requests right now.</p>
                  <p className="mt-1 text-sm opacity-75">Tap any option above whenever you need water, food, comfort, or help.</p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 2: My Requests */}
        {tab === 'requests' && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold">All your requests</h2>
            {myRequests.length > 0 ? (
              <div className="space-y-3">{myRequests.map(renderTracker)}</div>
            ) : (
              <div className={`p-8 text-center ${cardClass}`}>
                <p className="font-semibold">No requests yet.</p>
                <button
                  type="button"
                  onClick={() => setTab('home')}
                  className="btn-p mt-4"
                >
                  Go to Ask for Help
                </button>
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Patient Webcam Gesture Guide */}
        {tab === 'guide' && (
          <section className="space-y-4">
            <div className={`p-5 ${cardClass}`}>
              <h2 className="text-xl font-bold">Patient Webcam Hand Gestures</h2>
              <p className="mt-1 opacity-80">
                Simple, low-effort one-handed gestures for bedside communication. Look at the photo and hand icon below to practice each pose.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {gestureDefinitions.map((g, idx) => {
                const heading =
                  g.id === 'Comfort'
                    ? `Comfort ("I'm okay")`
                    : g.id === 'Neutral'
                    ? 'Neutral (No Request)'
                    : g.label
                return (
                  <article key={g.id} className={`flex flex-col overflow-hidden ${cardClass}`}>
                    <div className="relative">
                      <img
                        src={g.image}
                        alt={g.imageAlt}
                        className={`aspect-[16/10] w-full object-cover object-center ${
                          highContrast ? 'border-b-[3px] border-black' : ''
                        }`}
                      />
                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                          highContrast
                            ? 'border-2 border-black bg-white text-black'
                            : 'bg-[#1E3D43]/90 text-white shadow-sm backdrop-blur-sm'
                        }`}
                      >
                        {idx + 1}. {heading}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-center gap-3">
                        <HandIllustration gesture={g.id} highContrast={highContrast} className="h-16 w-16 shrink-0" />
                        <div>
                          <h3 className="text-lg font-bold">{g.poseName}</h3>
                          <p className={`text-sm font-medium ${highContrast ? 'text-black' : 'text-[#514267] dark:text-[#EDE7F4]'}`}>
                            “{g.patientNeed}”
                          </p>
                          <p className="mt-0.5 text-sm opacity-80">{g.shortDescription}</p>
                        </div>
                      </div>
                      <ol className="list-decimal space-y-1.5 pl-5 text-sm opacity-90">
                        {g.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Tab 4: Minimal Patient Profile & Preferences */}
        {tab === 'profile' && (
          <section className="space-y-5">
            <div className={`p-6 ${cardClass}`}>
              <h2 className="text-xl font-bold">My Details</h2>
              <p className="mt-1 text-sm opacity-75">Only basic information needed for bedside communication is shown.</p>

              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-65">Name</dt>
                  <dd className="mt-0.5 font-semibold">{bed.patientName || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-65">Patient ID</dt>
                  <dd className="mt-0.5 font-semibold">{bed.patientRef}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-65">Ward / Room / Bed</dt>
                  <dd className="mt-0.5 font-semibold">
                    Ward {bed.wardId}, Room {bed.roomNumber}, Bed {bed.bedNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide opacity-65">Assigned Caregiver</dt>
                  <dd className="mt-0.5 font-semibold">{bed.caregiver || 'Assigned on shift'}</dd>
                </div>
              </dl>

              <div className="mt-6 border-t border-current/10 pt-5">
                <label htmlFor="patient-pref" className="label">
                  Preferred communication method
                </label>
                <select
                  id="patient-pref"
                  className="input max-w-sm"
                  value={bed.commPreference ?? 'Gesture + Manual'}
                  onChange={(e) => {
                    updateBed(bed.id, { commPreference: e.target.value as Bed['commPreference'] })
                    notify('Communication preference updated.')
                  }}
                >
                  <option value="Gesture + Manual">Hand gestures and touch buttons</option>
                  <option value="Gesture Preferred">Hand gestures preferred</option>
                  <option value="Manual Only">Touch buttons only</option>
                </select>
              </div>
            </div>

            {/* Demo patient switcher so reviewers can verify cross-bed flows */}
            <div className={`p-5 ${cardClass}`}>
              <label htmlFor="demo-patient-switch" className="label">
                Switch Demo Patient (prototype testing only)
              </label>
              <select
                id="demo-patient-switch"
                className="input max-w-sm"
                value={bed.id}
                onChange={(e) => setSelectedBedId(e.target.value)}
              >
                {occupiedBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.patientRef} — {b.patientName || 'Patient'} (Ward {b.wardId}, Rm {b.roomNumber})
                  </option>
                ))}
              </select>
              <div className="mt-4">
                <Link to="/" className="btn inline-flex items-center gap-1.5">
                  <Home size={15} /> Return to Public Website
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <ConfirmDialog
        open={!!cancelTargetId}
        title="Cancel this request?"
        description="Your caregiver will be notified that you no longer need this request."
        confirmLabel="Yes, Cancel Request"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelTargetId(null)}
      />
    </div>
  )
}
