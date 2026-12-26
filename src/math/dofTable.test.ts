import { describe, expect, it } from 'vitest'
import { circleOfConfusionMm } from './dof.ts'
import { dofTable, dofTableStops } from './dofTable.ts'
import { formatDistance, feetToMeters } from './format.ts'
import { landmarksForCarriage, DEFAULT_FACE_ANGLE_DEG, DEFAULT_HORSE_SIZE } from '../model/dimensions.ts'

const D850_COC = circleOfConfusionMm(35.9, 23.9)
const POINTS = landmarksForCarriage(DEFAULT_FACE_ANGLE_DEG, DEFAULT_HORSE_SIZE)

describe('depth-of-field table', () => {
  it('drops stops wider than the lens maximum aperture', () => {
    expect(dofTableStops(2.8)).toEqual([2.8, 4, 5.6, 8, 11, 16])
    expect(dofTableStops(4)).toEqual([4, 5.6, 8, 11, 16])
    expect(dofTableStops(5.6)).toEqual([5.6, 8, 11, 16])
  })

  it('matches the D850, 200 mm, f/2.8, 49.2 ft reference of 47.8–50.7 ft', () => {
    const rows = dofTable({
      focalLengthMm: 200,
      cocMm: D850_COC,
      subjectDistanceM: feetToMeters(49.2),
      angleDeg: 0,
      focusAlongM: 0.38,
      focusHeightM: 1.7,
      points: POINTS,
      maxAperture: 2.8,
      currentFNumber: 2.8,
    })
    const row = rows.find((item) => item.fNumber === 2.8)
    expect(row).toBeTruthy()
    expect(formatDistance(row!.nearM, 'ft')).toBe('47.8 ft')
    expect(formatDistance(row!.farM ?? Number.POSITIVE_INFINITY, 'ft')).toBe('50.7 ft')
    expect(row!.current).toBe(true)
    expect(row!.totalM).toBeGreaterThan(0)
  })

  it('marks a narrower stop sharp when the wide stop leaves a point soft', () => {
    const rows = dofTable({
      focalLengthMm: 200,
      cocMm: D850_COC,
      subjectDistanceM: 15,
      angleDeg: 0,
      focusAlongM: 0.38,
      focusHeightM: 1.7,
      points: POINTS,
      maxAperture: 2.8,
      currentFNumber: 2.8,
    })
    const wide = rows.find((item) => item.fNumber === 2.8)
    const narrow = rows.find((item) => item.fNumber === 16)
    expect(wide?.allSharp).toBe(false)
    expect(narrow?.allSharp).toBe(true)
  })
})
