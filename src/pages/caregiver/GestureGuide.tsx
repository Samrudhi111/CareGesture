import { useState } from 'react'
import { Maximize2 } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { PillBadge } from '../../components/common/StatusBadge'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useAdmin } from '../../context/AdminContext'
import { gestureDefinitions, type GestureMeta } from '../../data/gestures'

export default function GestureGuide() {
  const { off } = useAdmin()
  const [expanded, setExpanded] = useState<GestureMeta | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Patient Communication"
        title="Patient Webcam Hand Gesture Guide"
        description="Simple, low-effort one-handed gestures for bedside communication across all five requests plus the Neutral resting state."
        badge={<PillBadge tone="mint">6 defined classes</PillBadge>}
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {gestureDefinitions.map((g, idx) => {
          const inactive = off.includes(g.id)
          const heading =
            g.id === 'Comfort'
              ? `Comfort ("I'm okay")`
              : g.id === 'Neutral'
              ? 'Neutral (No Request)'
              : g.label

          return (
            <article key={g.id} className="card flex flex-col gap-4 overflow-hidden !p-0">
              <div className="relative bg-[#F4F0F8] dark:bg-[#1B1726]">
                <img
                  src={g.image}
                  alt={g.imageAlt}
                  className="aspect-[16/10] w-full object-cover object-center"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E3D43]/90 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm">
                  <span className="text-[#9AD3C8]">{idx + 1}.</span> {heading.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => setExpanded(g)}
                  aria-label={`Enlarge ${g.label} gesture reference image`}
                  className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/75"
                >
                  <Maximize2 size={12} /> View
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-3.5 px-5 pb-5">
                <div className="flex items-center gap-3">
                  <HandIllustration gesture={g.id} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold">{g.poseName}</h2>
                      <PillBadge tone={!g.isRequest ? 'mint' : inactive ? 'rose' : 'lavender'}>
                        {!g.isRequest ? 'Idle State' : inactive ? 'Inactive' : 'Active'}
                      </PillBadge>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[#514267] dark:text-[#EDE7F4]">
                      “{g.patientNeed}”
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#667085] dark:text-[#B8AEC9]">{g.shortDescription}</p>

                <div className="space-y-1.5 border-t border-[#E4DDE9] pt-3 dark:border-[#3B334D]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#9B87B8]">How to perform</p>
                  <ol className="list-decimal space-y-1 pl-4 text-xs text-[#667085] dark:text-[#B8AEC9]">
                    {g.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="mt-auto rounded-lg bg-[#F4F0F8] p-3 text-xs text-[#667085] dark:bg-[#2A2438] dark:text-[#B8AEC9]">
                  <b className="text-[#344054] dark:text-[#F2EFF7]">When to use:</b> {g.whenToUse}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <p className="card-muted text-xs text-[#667085] dark:text-[#B8AEC9]">
        <b>Note:</b> These bedside webcam hand gestures are project communication definitions and are not official sign-language signs or clinically validated signals. Patients unable to perform a gesture should always be offered the manual touch interface or bedside nurse-call system.
      </p>

      <Modal
        open={!!expanded}
        onClose={() => setExpanded(null)}
        size="lg"
        title={
          expanded
            ? expanded.id === 'Comfort'
              ? `Comfort ("I'm okay") — ${expanded.poseName}`
              : expanded.id === 'Neutral'
              ? `Neutral (No Request) — ${expanded.poseName}`
              : `${expanded.label} — ${expanded.poseName}`
            : ''
        }
        subtitle={expanded ? expanded.shortDescription : ''}
      >
        {expanded && (
          <div className="space-y-4">
            <img
              src={expanded.image}
              alt={expanded.imageAlt}
              className="aspect-[16/10] w-full rounded-xl border border-[#E4DDE9] object-cover object-center dark:border-[#3B334D]"
            />
            <div className="flex items-start gap-3 rounded-xl bg-[#F4F0F8] p-4 dark:bg-[#2A2438]">
              <HandIllustration gesture={expanded.id} className="h-14 w-14 shrink-0" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-[#344054] dark:text-white">
                  Meaning: “{expanded.patientNeed}”
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-xs text-[#667085] dark:text-[#B8AEC9]">
                  {expanded.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
