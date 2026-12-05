import { describe, expect, it } from 'vitest'
import { circleOfConfusionMm } from '../math/dof.ts'
import { DEFAULT_STATE, resolveSetup, sanitizeState } from './state.ts'

describe('setup', () => {
  it('defaults to a D850, 200 mm, f/2.8, 15 m, horse’s eye, head-on', () => {
    const setup = resolveSetup(DEFAULT_STATE)
    expect(setup.cameraLabel).toBe('Nikon D850')
    expect(setup.focalLengthMm).toBe(200)
    expect(setup.fNumber).toBe(2.8)
    expect(setup.subjectDistanceM).toBe(15)
    expect(setup.angleDeg).toBe(0)
    expect(setup.focusLabel).toBe("Horse's eye")
    expect(setup.focusAlongM).toBeCloseTo(0.38, 5)
    expect(setup.cocMm).toBeCloseTo(circleOfConfusionMm(35.9, 23.9), 8)
    expect(setup.shutter).toBe('1/1000')
    expect(setup.iso).toBe(400)
    expect(setup.allowedFNumbers[0]).toBe(2.8)
    expect(setup.distanceUnit).toBe('ft')
    expect(setup.lensLabel).toContain('70–200')
  })

  it('clamps focal length and aperture to the lens', () => {
    const setup = resolveSetup({
      ...DEFAULT_STATE,
      focalLengthMm: 400,
      fNumber: 1.4,
    })
    expect(setup.focalLengthMm).toBe(200)
    expect(setup.fNumber).toBe(2.8)
  })

  it('uses a custom lens maximum aperture as the widest stop', () => {
    const setup = resolveSetup({
      ...DEFAULT_STATE,
      lensId: 'custom',
      customMaxAperture: 4,
      fNumber: 2.8,
    })
    expect(setup.fNumber).toBe(4)
    expect(setup.minFocalMm).toBe(70)
  })

  it('uses an edited circle of confusion only after it is overridden', () => {
    const computed = resolveSetup({
      ...DEFAULT_STATE,
      cameraId: 'custom',
      customWidthMm: 36,
      customHeightMm: 24,
      customCocMm: 0.01,
      cocOverridden: false,
    })
    expect(computed.cocMm).toBeCloseTo(circleOfConfusionMm(36, 24), 8)
    const overridden = resolveSetup({
      ...DEFAULT_STATE,
      cameraId: 'custom',
      customWidthMm: 36,
      customHeightMm: 24,
      customCocMm: 0.03,
      cocOverridden: true,
    })
    expect(overridden.cocMm).toBeCloseTo(0.03, 5)
  })

  it('drops unknown saved fields', () => {
    const state = sanitizeState({ cameraId: 'r5', focalLengthMm: 135, angleDeg: 45, extra: true })
    expect(state.cameraId).toBe('r5')
    expect(state.focalLengthMm).toBe(135)
    expect(state.angleDeg).toBe(45)
    expect(state.subjectDistanceM).toBe(DEFAULT_STATE.subjectDistanceM)
    expect(state.distanceUnit).toBe('ft')
  })
})
