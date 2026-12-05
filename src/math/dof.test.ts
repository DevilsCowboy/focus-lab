import { describe, expect, it } from 'vitest'
import { cameraById } from '../model/cameras.ts'
import { circleOfConfusionMm, depthOfField } from './dof.ts'

/**
 * Reference values from the published formulas, computed independently of
 * depthOfField (a one-off Python run of the same expressions, frozen here).
 * See docs/verification.md.
 *
 *   H = f² / (N c) + f
 *   near = s (H − f) / (H + s − 2f)
 *   far = s (H − f) / (H − s)
 */
interface ReferenceCase {
  name: string
  focalMm: number
  fNumber: number
  cocMm: number
  distanceM: number
  hyperfocalM: number
  nearM: number
  farM: number | null
}

const CASES: readonly ReferenceCase[] = [
  {
    name: 'D850 200 mm f/2.8 at 15 m',
    focalMm: 200,
    fNumber: 2.8,
    cocMm: 0.028751966,
    distanceM: 15,
    hyperfocalM: 497.060431,
    nearM: 14.566118,
    farM: 15.460523,
  },
  {
    name: 'D850 70 mm f/5.6 at 10 m',
    focalMm: 70,
    fNumber: 5.6,
    cocMm: 0.028751966,
    distanceM: 10,
    hyperfocalM: 30.502701,
    nearM: 7.539808,
    farM: 14.843264,
  },
  {
    name: 'D850 135 mm f/4 at 20 m',
    focalMm: 135,
    fNumber: 4,
    cocMm: 0.028751966,
    distanceM: 20,
    hyperfocalM: 158.602424,
    nearM: 17.772138,
    farM: 22.866472,
  },
  {
    name: 'D500 DX 200 mm f/2.8 at 15 m',
    focalMm: 200,
    fNumber: 2.8,
    cocMm: 0.018841326,
    distanceM: 15,
    hyperfocalM: 758.411735,
    nearM: 14.712812,
    farM: 15.298623,
  },
  {
    name: 'Canon R5 85 mm f/1.8 at 8 m',
    focalMm: 85,
    fNumber: 1.8,
    cocMm: 0.02884441,
    distanceM: 8,
    hyperfocalM: 139.24156,
    nearM: 7.569461,
    farM: 8.482469,
  },
  {
    name: 'D850 35 mm f/16 at 20 m (past hyperfocal)',
    focalMm: 35,
    fNumber: 16,
    cocMm: 0.028751966,
    distanceM: 20,
    hyperfocalM: 2.697861,
    nearM: 2.353613,
    farM: null,
  },
  {
    name: 'DOFMaster-style CoC 0.030 mm, 200 mm f/2.8 at 15 m',
    focalMm: 200,
    fNumber: 2.8,
    cocMm: 0.03,
    distanceM: 15,
    hyperfocalM: 476.390476,
    nearM: 14.547853,
    farM: 15.481154,
  },
  {
    name: 'DOFMaster-style CoC 0.030 mm, 50 mm f/8 at 5 m',
    focalMm: 50,
    fNumber: 8,
    cocMm: 0.03,
    distanceM: 5,
    hyperfocalM: 10.466667,
    nearM: 3.389371,
    farM: 9.527439,
  },
]

function expectCase(item: ReferenceCase) {
  const result = depthOfField({
    focalLengthMm: item.focalMm,
    fNumber: item.fNumber,
    cocMm: item.cocMm,
    subjectDistanceM: item.distanceM,
  })
  expect(result.hyperfocalM, item.name).toBeCloseTo(item.hyperfocalM, 3)
  expect(result.nearM, item.name).toBeCloseTo(item.nearM, 3)
  if (item.farM === null) {
    expect(result.farM, item.name).toBeNull()
    expect(result.totalM, item.name).toBeNull()
  } else {
    expect(result.farM, item.name).toBeCloseTo(item.farM, 3)
    expect(result.totalM, item.name).toBeCloseTo(item.farM - item.nearM, 3)
  }
}

describe('circle of confusion', () => {
  it('uses sensor diagonal / 1500', () => {
    expect(circleOfConfusionMm(35.9, 23.9)).toBeCloseTo(0.028751966, 6)
    expect(circleOfConfusionMm(23.5, 15.7)).toBeCloseTo(0.018841326, 6)
    expect(circleOfConfusionMm(36, 24)).toBeCloseTo(0.02884441, 6)
  })

  it('lands near 0.029 mm on the D850 and near 0.019 mm on the D500', () => {
    const d850 = cameraById('d850')
    const d500 = cameraById('d500')
    expect(d850 && d500).toBeTruthy()
    const fx = circleOfConfusionMm(d850!.sensorWidthMm, d850!.sensorHeightMm)
    const dx = circleOfConfusionMm(d500!.sensorWidthMm, d500!.sensorHeightMm)
    expect(fx).toBeGreaterThan(0.028)
    expect(fx).toBeLessThan(0.03)
    expect(dx).toBeGreaterThan(0.018)
    expect(dx).toBeLessThan(0.02)
  })
})

describe('depth of field against published formulas', () => {
  it.each(CASES)('$name', (item) => {
    expectCase(item)
  })

  it('matches the H′ = f²/(Nc) form of the same limits', () => {
    const focal = 200
    const n = 2.8
    const coc = 0.028751966
    const subjectMm = 15_000
    const hPrime = (focal * focal) / (n * coc)
    const near = (hPrime * subjectMm) / (hPrime + (subjectMm - focal)) / 1000
    const far = (hPrime * subjectMm) / (hPrime - (subjectMm - focal)) / 1000
    const result = depthOfField({
      focalLengthMm: focal,
      fNumber: n,
      cocMm: coc,
      subjectDistanceM: 15,
    })
    expect(result.hyperfocalM).toBeCloseTo((hPrime + focal) / 1000, 6)
    expect(result.nearM).toBeCloseTo(near, 6)
    expect(result.farM).toBeCloseTo(far, 6)
  })
})
