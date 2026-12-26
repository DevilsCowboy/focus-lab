import { depthOfField } from './dof.ts'
import { pointDistances, type PointDistance } from './geometry.ts'
import type { Landmark } from '../model/dimensions.ts'

/** Full-stop rows for the live depth-of-field table. */
export const DOF_TABLE_STOPS: readonly number[] = [2.8, 4, 5.6, 8, 11, 16]

export interface DofTableInput {
  focalLengthMm: number
  cocMm: number
  subjectDistanceM: number
  angleDeg: number
  focusAlongM: number
  focusHeightM: number
  points: readonly Landmark[]
  maxAperture: number
  currentFNumber: number
}

export interface DofTableRow {
  fNumber: number
  nearM: number
  farM: number | null
  totalM: number | null
  allSharp: boolean
  current: boolean
  points: PointDistance[]
}

/** Stops the lens can set, from the table list. Wider than max aperture are dropped. */
export function dofTableStops(maxAperture: number): number[] {
  return DOF_TABLE_STOPS.filter((stop) => stop + 1e-9 >= maxAperture)
}

export function dofTable(input: DofTableInput): DofTableRow[] {
  return dofTableStops(input.maxAperture).map((fNumber) => {
    const dof = depthOfField({
      focalLengthMm: input.focalLengthMm,
      fNumber,
      cocMm: input.cocMm,
      subjectDistanceM: input.subjectDistanceM,
    })
    const points = pointDistances({
      subjectDistanceM: input.subjectDistanceM,
      angleDeg: input.angleDeg,
      focusAlongM: input.focusAlongM,
      focusHeightM: input.focusHeightM,
      points: input.points,
      nearM: dof.nearM,
      farM: dof.farM,
    })
    return {
      fNumber,
      nearM: dof.nearM,
      farM: dof.farM,
      totalM: dof.totalM,
      allSharp: points.length > 0 && points.every((point) => point.inFocus),
      current: Math.abs(fNumber - input.currentFNumber) < 1e-9,
      points,
    }
  })
}
