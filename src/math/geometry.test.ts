import { describe, expect, it } from 'vitest'
import { HORSE, LANDMARKS, horizontalEyeToNoseM, landmark, landmarksForCarriage } from '../model/dimensions.ts'
import { depthOfField } from './dof.ts'
import { axisDistanceM, pointDistances, slantDistanceM } from './geometry.ts'

const coc = Math.hypot(35.9, 23.9) / 1500
const focus = landmark('horseEye')

function distancesAt(angleDeg: number, subjectDistanceM = 15) {
  const dof = depthOfField({
    focalLengthMm: 200,
    fNumber: 2.8,
    cocMm: coc,
    subjectDistanceM,
  })
  return pointDistances({
    subjectDistanceM,
    angleDeg,
    focusAlongM: focus.alongM,
    focusHeightM: focus.heightM,
    points: LANDMARKS,
    nearM: dof.nearM,
    farM: dof.farM,
  })
}

describe('camera-axis distance', () => {
  it('puts the nose closest head-on and the hindquarters closest from behind', () => {
    const headOn = distancesAt(0)
    const nose = headOn.find((point) => point.id === 'nose')
    const eye = headOn.find((point) => point.id === 'horseEye')
    const rider = headOn.find((point) => point.id === 'rider')
    const hind = headOn.find((point) => point.id === 'hindquarters')
    expect(nose && eye && rider && hind).toBeTruthy()
    expect(nose!.axisM).toBeLessThan(eye!.axisM)
    expect(eye!.axisM).toBeCloseTo(15, 8)
    expect(eye!.axisM).toBeLessThan(rider!.axisM)
    expect(rider!.axisM).toBeLessThan(hind!.axisM)

    const behind = distancesAt(180)
    const behindNose = behind.find((point) => point.id === 'nose')!.axisM
    const behindHind = behind.find((point) => point.id === 'hindquarters')!.axisM
    expect(behindHind).toBeLessThan(behindNose)
  })

  it('collapses every landmark onto the focus distance at 90°', () => {
    for (const point of distancesAt(90)) {
      expect(point.axisM).toBeCloseTo(15, 6)
    }
  })

  it('shortens the head-on depth span at 45°', () => {
    const span = (angle: number) => {
      const points = distancesAt(angle)
      const axes = points.map((point) => point.axisM)
      return Math.max(...axes) - Math.min(...axes)
    }
    expect(span(45)).toBeLessThan(span(0) * 0.8)
    expect(span(45)).toBeGreaterThan(span(90))
  })

  it('keeps the focused eye sharp and the rider soft at 200 mm f/2.8 and 15 m head-on', () => {
    const points = distancesAt(0)
    expect(points.find((point) => point.id === 'horseEye')?.inFocus).toBe(true)
    expect(points.find((point) => point.id === 'nose')?.inFocus).toBe(true)
    expect(points.find((point) => point.id === 'rider')?.inFocus).toBe(false)
    expect(points.find((point) => point.id === 'hindquarters')?.inFocus).toBe(false)
  })

  it('holds all four points at a perpendicular angle in that same shot', () => {
    expect(distancesAt(90).every((point) => point.inFocus)).toBe(true)
  })

  it('marks a point behind the camera as out of focus', () => {
    const hind = LANDMARKS.find((point) => point.id === 'hindquarters')!
    const dof = depthOfField({ focalLengthMm: 200, fNumber: 2.8, cocMm: coc, subjectDistanceM: 2 })
    const points = pointDistances({
      subjectDistanceM: 2,
      angleDeg: 0,
      focusAlongM: hind.alongM,
      focusHeightM: hind.heightM,
      points: LANDMARKS,
      nearM: dof.nearM,
      farM: dof.farM,
    })
    const nose = points.find((point) => point.id === 'nose')!
    expect(nose.axisM).toBeLessThan(0)
    expect(nose.inFocus).toBe(false)
  })

  it('projects head carriage onto the camera axis', () => {
    const onBit = horizontalEyeToNoseM(10)
    expect(onBit).toBeCloseTo(HORSE.eyeFromNoseM * Math.sin((10 * Math.PI) / 180), 8)
    expect(onBit).toBeGreaterThan(0.05)
    expect(onBit).toBeLessThan(0.08)

    const points = landmarksForCarriage(10)
    const nose = points.find((point) => point.id === 'nose')!
    const eye = points.find((point) => point.id === 'horseEye')!
    expect(eye.alongM - nose.alongM).toBeCloseTo(onBit, 8)

    const headOn = pointDistances({
      subjectDistanceM: 15,
      angleDeg: 0,
      focusAlongM: eye.alongM,
      focusHeightM: eye.heightM,
      points,
      nearM: 14,
      farM: 16,
    })
    const noseAxis = headOn.find((point) => point.id === 'nose')!.axisM
    expect(15 - noseAxis).toBeCloseTo(onBit, 8)

    const stretched = landmarksForCarriage(55)
    const stretchedGap =
      stretched.find((point) => point.id === 'horseEye')!.alongM -
      stretched.find((point) => point.id === 'nose')!.alongM
    expect(stretchedGap).toBeGreaterThan(onBit)
    expect(horizontalEyeToNoseM(90)).toBeCloseTo(horizontalEyeToNoseM(80), 8)
  })

  it('changes slant range by only centimeters for the rider height at 15 m', () => {
    const rider = LANDMARKS.find((point) => point.id === 'rider')!
    const deltaAlong = rider.alongM - focus.alongM
    const deltaHeight = rider.heightM - focus.heightM
    const axis = axisDistanceM(15, deltaAlong, 0)
    const slant = slantDistanceM(15, deltaAlong, deltaHeight, 0)
    expect(slant - axis).toBeGreaterThan(0.005)
    expect(slant - axis).toBeLessThan(0.03)
  })
})
