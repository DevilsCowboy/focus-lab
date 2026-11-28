import { describe, expect, it } from 'vitest'
import { nearestStop, stopsAtLeast, THIRD_STOPS } from './stops.ts'

describe('f-stops', () => {
  it('includes full stops and the usual 1/3-stop marks', () => {
    for (const stop of [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22]) {
      expect(THIRD_STOPS).toContain(stop)
    }
    expect(THIRD_STOPS).toContain(2.2)
    expect(THIRD_STOPS).toContain(7.1)
  })

  it('clamps a 70–200 f/2.8 so it cannot open past f/2.8', () => {
    const allowed = stopsAtLeast(2.8)
    expect(allowed[0]).toBe(2.8)
    expect(allowed).not.toContain(2.5)
    expect(allowed).not.toContain(2)
    expect(nearestStop(1.4, allowed)).toBe(2.8)
    expect(nearestStop(4, allowed)).toBe(4)
  })

  it('starts a slower custom lens at the first stop it can reach', () => {
    const allowed = stopsAtLeast(3)
    expect(allowed[0]).toBe(3.2)
  })
})
