import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { requestGestures } from '../../data/gestures'
import type { Gesture } from '../../types'

const schema = z.object({
  bedId: z.string().min(1, 'Please select a patient / bed'),
  requestType: z.enum(['Assistance', 'Water', 'Food', 'Comfort', 'Discomfort']),
  note: z.string().max(240, 'Keep notes under 240 characters').optional(),
})

type FormValues = z.infer<typeof schema>

export default function ManualRequest() {
  const { beds, create } = useData()
  const { user, role } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { bedId: beds[0]?.id ?? '', requestType: 'Water', note: '' },
  })

  const selectedBed = beds.find((b) => b.id === watch('bedId'))
  const selectedType = watch('requestType')

  const onSubmit = async (v: FormValues) => {
    const created = await create(
      v.bedId,
      v.requestType,
      null,
      v.note ?? '',
      user?.name ?? 'Caregiver',
      role ?? 'nurse'
    )
    if (created) {
      notify(`Manual request ${created.id} (${v.requestType}) created.`)
      navigate('/caregiver/requests')
    } else {
      notify('Could not create manual request.', 'error')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Patient Communication"
        title="Create Manual Request"
        description="Log a bedside request on behalf of a patient when gesture recognition is unavailable or bypassed."
      />

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6">
        <div>
          <label htmlFor="manual-bed" className="label">Patient & Bed</label>
          <select id="manual-bed" {...register('bedId')} className="input">
            {beds.map((b) => (
              <option key={b.id} value={b.id}>
                {b.patientRef ? `${b.patientRef}${b.patientName ? ` (${b.patientName})` : ''}` : 'Unassigned bed'} — Ward {b.wardId}, Room {b.roomNumber}, Bed {b.bedNumber}
              </option>
            ))}
          </select>
          {errors.bedId && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.bedId.message}</p>}
          {selectedBed && (
            <p className="mt-1.5 text-xs text-[#667085] dark:text-[#B8AEC9]">
              Location: Ward {selectedBed.wardId}, Room {selectedBed.roomNumber}, Bed {selectedBed.bedNumber} · Assigned caregiver: {selectedBed.caregiver || 'Unassigned'}
            </p>
          )}
        </div>

        <div>
          <span className="label">Request Category</span>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {requestGestures.map((g: Gesture) => {
              const active = selectedType === g
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setValue('requestType', g, { shouldValidate: true })}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-semibold ${
                    active
                      ? 'border-[#514267] bg-[#EDE7F4] text-[#514267] dark:border-[#9B87B8] dark:bg-[#312844] dark:text-white'
                      : 'border-[#E4DDE9] hover:border-[#9B87B8] dark:border-[#3B334D]'
                  }`}
                >
                  <HandIllustration gesture={g} className="h-14 w-14" />
                  {g}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label htmlFor="manual-note" className="label">Optional Notes</label>
          <textarea
            id="manual-note"
            rows={3}
            {...register('note')}
            placeholder="Brief context for colleagues (e.g., lukewarm water requested)..."
            className="input"
          />
          {errors.note && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.note.message}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E4DDE9] pt-4 dark:border-[#3B334D]">
          <button type="button" className="btn" onClick={() => navigate('/caregiver/requests')}>
            Cancel
          </button>
          <button type="submit" className="btn-p">
            Submit Manual Request
          </button>
        </div>
      </form>
    </div>
  )
}
