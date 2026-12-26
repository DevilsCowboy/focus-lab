import { describe, expect, it } from 'vitest'
import { ISO_VALUES } from './stops.ts'
import {
  nearestIso,
  sceneEv100,
  settingsEv100,
  suggestedIso,
} from './exposure.ts'

describe('exposure estimate', () => {
  it('puts full sun at EV 15 and open shade at EV 12', () => {
    expect(sceneEv100('fullSun', 'none')).toBe(15)
    expect(sceneEv100('fullShade', 'none')).toBe(12)
    expect(sceneEv100('fullSun', 'full')).toBe(12)
    expect(sceneEv100('overcast', 'none')).toBe(12)
    expect(sceneEv100('indoor', 'none')).toBe(8)
  })

  it('matches Sunny 16: f/16 at 1/100 s is about EV 15, ISO 100', () => {
    expect(settingsEv100(16, 1 / 100)).toBeCloseTo(14.64, 2)
    const iso = suggestedIso({
      lighting: 'fullSun',
      shadows: 'none',
      fNumber: 16,
      shutterSeconds: 1 / 125,
    })
    expect(iso).toBeGreaterThan(70)
    expect(iso).toBeLessThan(140)
    expect(nearestIso(iso, ISO_VALUES)).toBe(100)
  })

  it('asks for more ISO indoors than in full sun at the same settings', () => {
    const sun = suggestedIso({
      lighting: 'fullSun',
      shadows: 'none',
      fNumber: 2.8,
      shutterSeconds: 1 / 1000,
    })
    const indoor = suggestedIso({
      lighting: 'indoor',
      shadows: 'none',
      fNumber: 2.8,
      shutterSeconds: 1 / 1000,
    })
    expect(indoor).toBeGreaterThan(sun * 50)
  })

  it('raises the suggested ISO when the horse stands in full shadow', () => {
    const open = suggestedIso({
      lighting: 'fullSun',
      shadows: 'none',
      fNumber: 4,
      shutterSeconds: 1 / 1000,
    })
    const shade = suggestedIso({
      lighting: 'fullSun',
      shadows: 'full',
      fNumber: 4,
      shutterSeconds: 1 / 1000,
    })
    expect(shade / open).toBeCloseTo(8, 5)
  })
})
