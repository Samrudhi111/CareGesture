import { useState } from 'react'
import { Info } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useAdmin } from '../../context/AdminContext'
import { useToast } from '../../context/ToastContext'
import { gestureDefinitions, type GestureMeta } from '../../data/gestures'

export default function Gestures() {
  const { off, setOff, logEvent } = useAdmin()
  const { notify } = useToast()
  const [inspect, setInspect] = useState<GestureMeta | null>(null)

  const toggle = (g: GestureMeta) => {
    if (!g.isRequest) return
    const inactive = off.includes(g.id)
    setOff(inactive ? off.filter((x) => x !== g.id) : [...off, g.id])
    logEvent({
      action: inactive ? 'Gesture Activated' : 'Gesture Deactivated',
      module: 'Gestures',
      description: `${g.label} gesture set to ${inactive ? 'Active' : 'Inactive'}.`,
    })
    notify(`${g.label} gesture ${inactive ? 'activated' : 'deactivated'}.`, 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communication Configuration"
        title="Gesture Configuration"
        description="Manage the five supported one-handed bedside communication gestures and the Neutral resting state."
        badge={<PillBadge tone="lavender">6 planned model classes</PillBadge>}
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {gestureDefinitions.map((g, idx) => {
          const inactive = off.includes(g.id)
          const displayLabel =
            g.id === 'Comfort'
              ? `Comfort ("I'm okay")`
              : g.id === 'Neutral'
              ? 'Neutral (No Request)'
              : g.label

          return (
            <article key={g.id} className="card flex flex-col overflow-hidden !p-0">
              <div className="relative bg-[#F4F0F8] dark:bg-[#1B1726]">
                <img
                  src={g.image}
                  alt={g.imageAlt}
                  className="aspect-[16/10] w-full object-cover object-center"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E3D43]/90 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm">
                  <span className="text-[#9AD3C8]">{idx + 1}.</span> {displayLabel.toUpperCase()}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3.5 p-5">
                <div className="flex items-start gap-3">
                  <HandIllustration gesture={g.id} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-base font-bold">{g.poseName}</h2>
                      <PillBadge tone={!g.isRequest ? 'mint' : inactive ? 'rose' : 'lavender'}>
                        {!g.isRequest ? 'Idle (Locked On)' : inactive ? 'Inactive' : 'Active'}
                      </PillBadge>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[#514267] dark:text-[#EDE7F4]">
                      “{g.patientNeed}”
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#667085] dark:text-[#B8AEC9]">
                      ID: {g.id.toUpperCase()} · Class {g.modelClass} (planned)
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#667085] dark:text-[#B8AEC9]">
                  {g.shortDescription}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E4DDE9] pt-3 dark:border-[#3B334D]">
                  <button type="button" className="btn !px-3 !py-1.5 !text-xs" onClick={() => setInspect(g)}>
                    Instructions
                  </button>
                  {g.isRequest ? (
                    <button
                      type="button"
                      className={inactive ? 'btn-p !px-3 !py-1.5 !text-xs' : 'btn-danger !px-3 !py-1.5 !text-xs'}
                      onClick={() => toggle(g)}
                    >
                      {inactive ? 'Activate' : 'Deactivate'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#255D54] dark:text-[#9AD3C8]">
                      Always enabled
                    </span>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#DDD3EA] bg-[#F4F0F8] p-4 text-xs text-[#667085] dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#B8AEC9]">
        <Info size={16} className="mt-0.5 shrink-0 text-[#514267] dark:text-[#9B87B8]" />
        <span>
          <b>Model requirement:</b> Adding a new gesture label does not create a working ML class automatically. Any new gesture requires structured data collection, landmark preparation, retraining, evaluation, and user testing before deployment.
        </span>
      </div>

      <Modal
        open={!!inspect}
        onClose={() => setInspect(null)}
        size="lg"
        title={
          inspect
            ? inspect.id === 'Comfort'
              ? `Comfort ("I'm okay") — ${inspect.poseName}`
              : inspect.id === 'Neutral'
              ? `Neutral (No Request) — ${inspect.poseName}`
              : `${inspect.label} — ${inspect.poseName}`
            : ''
        }
        subtitle={inspect ? `Class ${inspect.modelClass} (planned) · "${inspect.patientNeed}"` : ''}
      >
        {inspect && (
          <div className="space-y-4">
            <img
              src={inspect.image}
              alt={inspect.imageAlt}
              className="aspect-[16/10] w-full rounded-xl border border-[#E4DDE9] object-cover object-center dark:border-[#3B334D]"
            />
            <div className="flex items-start gap-3">
              <HandIllustration gesture={inspect.id} className="h-16 w-16 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold">Step-by-step instructions</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[#667085] dark:text-[#B8AEC9]">
                  {inspect.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </div>
            </div>
            <div className="rounded-lg bg-[#F4F0F8] p-3 text-xs text-[#667085] dark:bg-[#2A2438] dark:text-[#B8AEC9]">
              <p><b>When to use:</b> {inspect.whenToUse}</p>
              <p className="mt-1.5"><b>Design rationale:</b> {inspect.designNote}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
