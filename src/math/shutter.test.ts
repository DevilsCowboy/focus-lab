import { describe, expect, it } from 'vitest'
import { circleOfConfusionMm } from './dof.ts'
import {
  GAITS,
  blurSpeedMps,
  formatShutterSeconds,
  handheldShutterSeconds,
  maxShutterSeconds,
  shutterIsFastEnough,
} from './shutter.ts'

const COC = circleOfConfusionMm(35.9, 23.9)

describe('gait shutter', () => {
  it('lists halt, walk, trot, canter, and extended', () => {
    expect(GAITS.map((gait) => gait.id)).toEqual(['halt', 'walk', 'trot', 'canter', 'extended'])
    expect(GAITS.find((gait) => gait.id === 'walk')?.speedMps).toBe(1.7)
    expect(GAITS.find((gait) => gait.id === 'trot')?.speedMps).toBe(4)
  })

  it('needs no subject shutter at the halt', () => {
    expect(
      maxShutterSeconds({
        focalLengthMm: 200,
        subjectDistanceM: 15,
        angleDeg: 90,
        cocMm: COC,
        gaitSpeedMps: 0,
      }),
    ).toBeNull()
    expect(shutterIsFastEnough(1 / 30, null)).toBe(true)
  })

  it('asks for a faster shutter as the gait gets faster', () => {
    const at = (speed: number) =>
      maxShutterSeconds({
        focalLengthMm: 200,
        subjectDistanceM: 15,
        angleDeg: 90,
        cocMm: COC,
        gaitSpeedMps: speed,
      })!
    expect(at(1.7)).toBeGreaterThan(at(4))
    expect(at(4)).toBeGreaterThan(at(5.5))
    expect(at(5.5)).toBeGreaterThan(at(7))
  })

  it('treats side-on motion as faster across the frame than head-on', () => {
    expect(blurSpeedMps(4, 90)).toBeGreaterThan(blurSpeedMps(4, 0))
    const side = maxShutterSeconds({
      focalLengthMm: 200,
      subjectDistanceM: 15,
      angleDeg: 90,
      cocMm: COC,
      gaitSpeedMps: 4,
    })!
    const headOn = maxShutterSeconds({
      focalLengthMm: 200,
      subjectDistanceM: 15,
      angleDeg: 0,
      cocMm: COC,
      gaitSpeedMps: 4,
    })!
    expect(side).toBeLessThan(headOn)
  })

  it('matches the blur formula for a side-on trot', () => {
    // Legs at 2× body speed, fully across the frame at 90°.
    const speed = 4 * 2
    const expected = (COC * 15) / (200 * speed)
    const actual = maxShutterSeconds({
      focalLengthMm: 200,
      subjectDistanceM: 15,
      angleDeg: 90,
      cocMm: COC,
      gaitSpeedMps: 4,
    })
    expect(actual).toBeCloseTo(expected, 10)
  })

  it('uses 1/focal-length for the handheld rule', () => {
    expect(handheldShutterSeconds(200)).toBeCloseTo(1 / 200, 12)
    expect(formatShutterSeconds(1 / 200)).toBe('1/200')
  })

  it('marks a slower shutter than the gait needs as too slow', () => {
    const required = maxShutterSeconds({
      focalLengthMm: 200,
      subjectDistanceM: 15,
      angleDeg: 90,
      cocMm: COC,
      gaitSpeedMps: 7,
    })
    expect(required).toBeLessThan(1 / 4000)
    expect(shutterIsFastEnough(1 / 8000, required)).toBe(true)
    expect(shutterIsFastEnough(1 / 1000, required)).toBe(false)
  })
})
