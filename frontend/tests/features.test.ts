import { describe, expect, it } from 'vitest'
import { extractFeatures, largestHand } from '../src/services/features'
import cases from './parity.json'

describe('feature parity with Python', () => {
  it('matches all Python fixtures', () => {
    for (const c of cases) {
      const got = extractFeatures(c, c.width, c.height)!
      expect(got).toHaveLength(63)
      got.forEach((v, i) => expect(v).toBeCloseTo(c.expected[i], 8))
    }
  })
  it('rejects unusable input and picks the larger hand', () => {
    const flat = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
    expect(extractFeatures({ landmarks: flat, handedness: 'Right' }, 640, 480)).toBeNull()
    const sized = (d: number) => ({ handedness: 'Right', landmarks: flat.map((p, i) => (i === 9 ? { ...p, x: p.x + d } : p)) })
    const big = sized(0.3)
    expect(largestHand([sized(0.1), big], 640, 480)).toBe(big)
    expect(largestHand([], 640, 480)).toBeNull()
  })
})
