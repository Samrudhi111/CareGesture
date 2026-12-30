import assistanceImg from '../assets/gestures/assistance.jpg'
import comfortImg from '../assets/gestures/comfort.jpg'
import discomfortImg from '../assets/gestures/discomfort.jpg'
import foodImg from '../assets/gestures/food.jpg'
import neutralImg from '../assets/gestures/neutral.jpg'
import waterImg from '../assets/gestures/water.jpg'
import type { Gesture, GestureClass } from '../types'

export interface GestureMeta {
  id: GestureClass
  label: string
  poseName: string
  patientNeed: string
  shortDescription: string
  steps: string[]
  whenToUse: string
  designNote: string
  image: string
  imageAlt: string
  modelClass: number
  isRequest: boolean
}

/**
 * Single source of truth for CareGesture's patient webcam hand gesture definitions.
 * Simple, low-effort one-handed gestures for bedside communication.
 */
export const gestureDefinitions: GestureMeta[] = [
  {
    id: 'Assistance',
    label: 'Assistance',
    poseName: 'Open palm',
    patientNeed: 'I need help',
    shortDescription: 'Open palm — Fingers spread, palm facing camera.',
    steps: [
      'Hold one hand up where the bedside camera can clearly see it.',
      'Open your palm with all five fingers spread and facing the camera.',
      'Hold steady for 2 seconds until the request is confirmed.',
    ],
    whenToUse: 'Use when you need general help from a caregiver, such as repositioning or reaching an item.',
    designNote: 'Single open palm with fingers spread — easy to perform while lying down or seated.',
    image: assistanceImg,
    imageAlt: 'Patient in a hospital bed showing an open palm gesture with fingers spread facing the camera for Assistance',
    modelClass: 0,
    isRequest: true,
  },
  {
    id: 'Water',
    label: 'Water',
    poseName: "'C' shape",
    patientNeed: 'I need water',
    shortDescription: "'C' shape — Curved thumb and fingers as if holding a glass.",
    steps: [
      'Raise one hand comfortably into view of the bedside camera.',
      "Curve your thumb and fingers into a clear 'C' shape as if holding a glass.",
      'Hold steady briefly until the request is confirmed.',
    ],
    whenToUse: 'Use when you are thirsty or would like drinking water refilled.',
    designNote: "Distinct open 'C' curve clearly separates Water from the bunched fingertips used for Food.",
    image: waterImg,
    imageAlt: "Patient in a hospital bed holding one hand in a curved 'C' shape as if holding a glass for Water",
    modelClass: 1,
    isRequest: true,
  },
  {
    id: 'Food',
    label: 'Food',
    poseName: 'Bunched fingertips',
    patientNeed: 'I need food',
    shortDescription: 'Bunched fingertips — All tips touching, pointing upward.',
    steps: [
      'Bring all five fingertips gently together so the tips touch.',
      'Point the bunched fingertips upward near chest or chin height.',
      'Hold steady briefly facing the camera until the request is confirmed.',
    ],
    whenToUse: 'Use when you are hungry, ready for a meal, or need help with food.',
    designNote: "Closed upward-pointing fingertips — visually distinct from the open 'C' shape used for Water.",
    image: foodImg,
    imageAlt: 'Patient in a hospital bed holding bunched fingertips touching and pointing upward for Food',
    modelClass: 2,
    isRequest: true,
  },
  {
    id: 'Comfort',
    label: 'Comfort',
    poseName: 'Thumbs up',
    patientNeed: "I'm okay",
    shortDescription: 'Thumbs up — Fist with thumb raised.',
    steps: [
      'Curl your fingers into a relaxed fist facing the bedside camera.',
      'Raise your thumb straight upward clearly.',
      'Hold steady briefly to signal comfort ("I\'m okay").',
    ],
    whenToUse: 'Use during check-ins or when you want to let caregivers know you are comfortable and okay.',
    designNote: 'Clear thumbs-up pose signals comfort ("I\'m okay") with low effort and zero ambiguity.',
    image: comfortImg,
    imageAlt: "Patient in a hospital bed giving a thumbs up gesture to signal comfort and 'I'm okay'",
    modelClass: 3,
    isRequest: true,
  },
  {
    id: 'Discomfort',
    label: 'Discomfort',
    poseName: 'Closed fist',
    patientNeed: 'I feel discomfort',
    shortDescription: 'Closed fist — Knuckles facing camera, thumb tucked.',
    steps: [
      'Curl all four fingers into a comfortable closed fist.',
      'Tuck your thumb across your fingers and face your knuckles toward the camera.',
      'Hold steady briefly until the request is confirmed.',
    ],
    whenToUse: 'Use for non-emergency discomfort. For urgent pain or emergencies, always use the bedside nurse-call button.',
    designNote: 'Closed fist with forward-facing knuckles and tucked thumb — clearly distinct from thumbs up (Comfort) and open palm (Assistance).',
    image: discomfortImg,
    imageAlt: 'Patient in a hospital bed holding up a closed fist with knuckles facing the camera and thumb tucked for Discomfort',
    modelClass: 4,
    isRequest: true,
  },
  {
    id: 'Neutral',
    label: 'Neutral',
    poseName: 'Relaxed rest',
    patientNeed: 'No request',
    shortDescription: 'Relaxed hand resting on bed, no active gesture.',
    steps: [
      'Let your hands rest naturally down on the bed or blanket.',
      'Avoid holding a raised or deliberate communication pose.',
      'The system stays idle and does not create any request.',
    ],
    whenToUse: 'Default resting state between requests to prevent accidental or duplicate detections.',
    designNote: 'Essential idle class in the 6-class webcam model to prevent false positives.',
    image: neutralImg,
    imageAlt: 'Patient resting peacefully in a hospital bed with relaxed hands on the blanket representing the Neutral idle state',
    modelClass: 5,
    isRequest: false,
  },
]

export const requestGestures: Gesture[] = ['Assistance', 'Water', 'Food', 'Comfort', 'Discomfort']
export const allGestureClasses: GestureClass[] = [...requestGestures, 'Neutral']

export const gestureById = Object.fromEntries(
  gestureDefinitions.map((g) => [g.id, g])
) as Record<GestureClass, GestureMeta>
