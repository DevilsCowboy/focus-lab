import { describe, expect, it } from 'vitest'
import {
  arenaById,
  clampHorseToArena,
  defaultArenaStance,
  letterById,
  railStationLabel,
  snapCameraToRail,
} from './arena.ts'
import { relativeAngleDeg, subjectDistanceFromPose } from './topdown.ts'

describe('arena letters', () => {
  it('places the 20×40 letters on the FEI small-arena stations', () => {
    const arena = arenaById('arena40')
    expect(arena.widthM).toBe(20)
    expect(arena.lengthM).toBe(40)
    expect(letterById(arena, 'A')).toMatchObject({ x: 10, y: -1.7 })
    expect(letterById(arena, 'C').y).toBeCloseTo(41.7, 8)
    expect(letterById(arena, 'K').y).toBe(6)
    expect(letterById(arena, 'E').y).toBe(20)
    expect(letterById(arena, 'H').y).toBe(34)
    expect(letterById(arena, 'F').y).toBe(6)
    expect(letterById(arena, 'B').y).toBe(20)
    expect(letterById(arena, 'M').y).toBe(34)
    expect(letterById(arena, 'X')).toMatchObject({ x: 10, y: 20 })
    expect(letterById(arena, 'D').y).toBe(6)
    expect(letterById(arena, 'G').y).toBe(34)
  })

  it('places the 20×60 letters 6 m from the ends and 12 m apart', () => {
    const arena = arenaById('arena60')
    expect(arena.lengthM).toBe(60)
    expect(letterById(arena, 'K').y).toBe(6)
    expect(letterById(arena, 'V').y).toBe(18)
    expect(letterById(arena, 'E').y).toBe(30)
    expect(letterById(arena, 'S').y).toBe(42)
    expect(letterById(arena, 'H').y).toBe(54)
    expect(letterById(arena, 'P').y).toBe(18)
    expect(letterById(arena, 'B').y).toBe(30)
    expect(letterById(arena, 'R').y).toBe(42)
    expect(letterById(arena, 'X')).toMatchObject({ x: 10, y: 30 })
    expect(letterById(arena, 'L').y).toBe(18)
    expect(letterById(arena, 'I').y).toBe(42)
  })
})

describe('rail and horse clamps', () => {
  it('snaps a camera beside E onto the left rail', () => {
    const arena = arenaById('arena40')
    const snapped = snapCameraToRail(-2, 20.2, arena)
    expect(snapped.x).toBeCloseTo(-0.55, 8)
    expect(snapped.y).toBeCloseTo(20.2, 8)
    expect(railStationLabel(snapped, arena)).toBe('At E')
  })

  it('names the gap between two letters', () => {
    const arena = arenaById('arena40')
    const snapped = snapCameraToRail(-0.55, 13, arena)
    expect(railStationLabel(snapped, arena)).toBe('Between K and E')
  })

  it('keeps the horse inside the arena', () => {
    const arena = arenaById('arena60')
    expect(clampHorseToArena(-3, 80, arena)).toEqual({ x: 0.4, y: 59.6 })
  })

  it('measures camera-on-rail to a horse on the centerline', () => {
    const stance = defaultArenaStance('arena40')
    const pose = {
      focusXM: stance.horseXM - stance.cameraXM,
      focusYM: stance.horseYM - stance.cameraYM,
      headingDeg: stance.headingDeg,
    }
    expect(stance.cameraXM).toBeCloseTo(-0.55, 8)
    expect(stance.cameraYM).toBeCloseTo(20, 8)
    expect(subjectDistanceFromPose(pose)).toBeCloseTo(10.55, 8)
    // Horse faces C, camera is square-on from E, so the view is side-on.
    expect(relativeAngleDeg(pose)).toBeCloseTo(90, 6)
  })
})
