// TypeScript twin of backend/caregesture/feature_extractor.py. Change both together.
export const FEATURE_VERSION = 'wrist-palm-v1'

export interface Landmark { x: number; y: number; z: number }
export interface DetectedHand { landmarks: Landmark[]; handedness: string }

const toPixels = (l: Landmark[], w: number, h: number) => l.map((p) => [p.x * w, p.y * h, p.z * w])

export function extractFeatures(hand: DetectedHand, width: number, height: number): number[] | null {
  if (hand.landmarks.length !== 21 || !(width > 0) || !(height > 0)) return null
  const points = toPixels(hand.landmarks, width, height)
  if (!points.every((p) => p.every(Number.isFinite))) return null
  const relative = points.map((p) => p.map((v, i) => v - points[0][i]))
  const scale = Math.hypot(...relative[9])
  if (scale < 1e-6) return null
  const mirror = hand.handedness === 'Left' ? -1 : 1
  return relative.flatMap(([x, y, z]) => [(x / scale) * mirror, y / scale, z / scale])
}

/** Same choice as Python: the hand with the longest wrist-to-landmark-9 distance. */
export function largestHand(hands: DetectedHand[], width: number, height: number): DetectedHand | null {
  const size = (hand: DetectedHand) => {
    const p = toPixels(hand.landmarks, width, height)
    return Math.hypot(...p[9].map((v, i) => v - p[0][i]))
  }
  return hands.reduce<DetectedHand | null>((best, h) => (!best || size(h) > size(best) ? h : best), null)
}
