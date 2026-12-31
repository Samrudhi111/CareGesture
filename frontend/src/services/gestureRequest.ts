// Turns an accepted prediction into a request through DataContext.create().
import type { Bed, CareRequest, Gesture } from '../types'
import type { Prediction } from './mlApi'

type Create = (
  bedId: string, type: Gesture, confidence: number | null, note?: string,
  by?: string, role?: 'patient' | 'nurse' | 'admin' | 'system'
) => Promise<CareRequest | null | undefined>

export async function submitGesture(result: Prediction, bed: Bed, off: string[], create: Create) {
  const { gesture, confidence } = result
  if (result.request_accepted !== true || !gesture || gesture === 'Neutral' || confidence === null) {
    return { created: null, message: '' }
  }
  if (off.includes(gesture)) return { created: null, message: `${gesture} is switched off. Please use the buttons.` }
  const created = await create(bed.id, gesture, confidence, '', bed.patientRef || 'Patient', 'system')
  return created
    ? { created, message: `Your request for ${gesture.toLowerCase()} has been sent.` }
    : { created: null, message: `A request for ${gesture.toLowerCase()} is already waiting.` }
}
