import { depthOfField, type DofResult } from './dof.ts'
import { pointDistances, type PointDistance } from './geometry.ts'
import type { Landmark } from '../model/dimensions.ts'
import type { DistanceUnit } from './format.ts'

export interface SceneInput {
  focalLengthMm: number
  fNumber: number
  cocMm: number
  subjectDistanceM: number
  angleDeg: number
  focusAlongM: number
  focusHeightM: number
  points: readonly Landmark[]
}

export interface SceneReport {
  dof: DofResult
  points: PointDistance[]
  allInFocus: boolean
  pairInFocus: boolean
}

export function evaluateScene(input: SceneInput): SceneReport {
  const dof = depthOfField({
    focalLengthMm: input.focalLengthMm,
    fNumber: input.fNumber,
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
  const eye = points.find((point) => point.id === 'horseEye')
  const rider = points.find((point) => point.id === 'rider')
  return {
    dof,
    points,
    allInFocus: points.length > 0 && points.every((point) => point.inFocus),
    pairInFocus: Boolean(eye?.inFocus && rider?.inFocus),
  }
}

export interface PlanInput extends SceneInput {
  allowedFNumbers: readonly number[]
  distanceUnit: DistanceUnit
}
