import { CAMERAS, cameraById } from './cameras.ts'
import { LENSES, lensById, widestAperture } from './lenses.ts'
import {
  DEFAULT_FACE_ANGLE_DEG,
  heightAtAlongM,
  landmark,
  landmarksForCarriage,
  type Landmark,
} from './dimensions.ts'
import { circleOfConfusionMm } from '../math/dof.ts'
import type { DistanceUnit } from '../math/format.ts'
import { ISO_VALUES, SHUTTER_SPEEDS, clamp, nearestStop, stopsAtLeast } from '../math/stops.ts'
import type { PlanInput } from '../math/scene.ts'

export type FocusTarget = 'horseEye' | 'rider' | 'custom'

export interface AppState {
  cameraId: string
  customWidthMm: number
  customHeightMm: number
  customCocMm: number
  cocOverridden: boolean
  lensId: string
  customMinFocalMm: number
  customMaxFocalMm: number
  customMaxAperture: number
  focalLengthMm: number
  fNumber: number
  shutter: string
  iso: number
  subjectDistanceM: number
  distanceUnit: DistanceUnit
  focusTarget: FocusTarget
  /** Meters from the horse's eye toward the tail. Negative is toward the nose. */
  offsetFromEyeM: number
  angleDeg: number
  /** Degrees from vertical. 10 is on the bit, 55 is a stretched neck. */
  faceAngleFromVerticalDeg: number
}

export const DEFAULT_STATE: AppState = {
  cameraId: 'd850',
  customWidthMm: 36,
  customHeightMm: 24,
  customCocMm: circleOfConfusionMm(36, 24),
  cocOverridden: false,
  lensId: 'nikkor-afs-70-200-28e',
  customMinFocalMm: 70,
  customMaxFocalMm: 200,
  customMaxAperture: 2.8,
  focalLengthMm: 200,
  fNumber: 2.8,
  shutter: '1/1000',
  iso: 400,
  subjectDistanceM: 15,
  distanceUnit: 'ft',
  focusTarget: 'horseEye',
  offsetFromEyeM: 0.5,
  angleDeg: 0,
  faceAngleFromVerticalDeg: DEFAULT_FACE_ANGLE_DEG,
}

const STORAGE_KEY = 'focus-lab.v2'

export interface ResolvedSetup {
  cameraLabel: string
  isCustomCamera: boolean
  formatLabel: string
  sensorWidthMm: number
  sensorHeightMm: number
  cocMm: number
  lensLabel: string
  isCustomLens: boolean
  minFocalMm: number
  maxFocalMm: number
  maxAperture: number
  focalLengthMm: number
  fNumber: number
  allowedFNumbers: number[]
  subjectDistanceM: number
  distanceUnit: DistanceUnit
  angleDeg: number
  faceAngleFromVerticalDeg: number
  points: readonly Landmark[]
  focusTarget: FocusTarget
  focusAlongM: number
  focusHeightM: number
  focusLabel: string
  offsetFromEyeM: number
  shutter: string
  iso: number
}

function positive(value: number, fallback: number): number {
  return value > 0 && Number.isFinite(value) ? value : fallback
}

export function resolveSetup(state: AppState): ResolvedSetup {
  const camera = cameraById(state.cameraId) ?? CAMERAS[0]
  if (!camera) throw new Error('No camera presets')
  const isCustomCamera = camera.id === 'custom'
  const sensorWidthMm = isCustomCamera ? positive(state.customWidthMm, 36) : camera.sensorWidthMm
  const sensorHeightMm = isCustomCamera ? positive(state.customHeightMm, 24) : camera.sensorHeightMm
  const computedCoc = circleOfConfusionMm(sensorWidthMm, sensorHeightMm)
  const cocMm =
    isCustomCamera && state.cocOverridden ? positive(state.customCocMm, computedCoc) : computedCoc

  const lens = lensById(state.lensId) ?? LENSES[0]
  if (!lens) throw new Error('No lens presets')
  const isCustomLens = lens.id === 'custom'
  let minFocalMm = isCustomLens ? state.customMinFocalMm : lens.minFocalMm
  let maxFocalMm = isCustomLens ? state.customMaxFocalMm : lens.maxFocalMm
  if (!(minFocalMm > 0)) minFocalMm = 70
  if (!(maxFocalMm > 0)) maxFocalMm = 200
  if (minFocalMm > maxFocalMm) {
    const swap = minFocalMm
    minFocalMm = maxFocalMm
    maxFocalMm = swap
  }
  const focalLengthMm = clamp(state.focalLengthMm, minFocalMm, maxFocalMm)
  const maxAperture = clamp(
    isCustomLens ? state.customMaxAperture : widestAperture(lens, focalLengthMm),
    0.95,
    32,
  )
  const allowedFNumbers = stopsAtLeast(maxAperture)
  const fNumber = nearestStop(state.fNumber, allowedFNumbers)
  const subjectDistanceM = clamp(state.subjectDistanceM, 1, 300)
  const angleDeg = clamp(state.angleDeg, 0, 180)
  const faceAngleFromVerticalDeg = clamp(state.faceAngleFromVerticalDeg, 0, 80)
  const points = landmarksForCarriage(faceAngleFromVerticalDeg)

  const eye = landmark('horseEye', points)
  const rider = landmark('rider', points)
  const nose = landmark('nose', points)
  const hind = landmark('hindquarters', points)
  const offsetFromEyeM = clamp(
    state.offsetFromEyeM,
    nose.alongM - eye.alongM,
    hind.alongM - eye.alongM,
  )

  let focusAlongM = eye.alongM
  let focusHeightM = eye.heightM
  let focusLabel = eye.label
  const focusTarget = state.focusTarget
  if (focusTarget === 'rider') {
    focusAlongM = rider.alongM
    focusHeightM = rider.heightM
    focusLabel = rider.label
  } else if (focusTarget === 'custom') {
    focusAlongM = eye.alongM + offsetFromEyeM
    focusHeightM = heightAtAlongM(focusAlongM, points)
    focusLabel = 'Custom point'
  }

  const shutter = SHUTTER_SPEEDS.some((item) => item.label === state.shutter) ? state.shutter : '1/1000'
  const iso = ISO_VALUES.includes(state.iso) ? state.iso : 400
  const distanceUnit: DistanceUnit = state.distanceUnit === 'ft' ? 'ft' : 'm'

  return {
    cameraLabel: camera.label,
    isCustomCamera,
    formatLabel: camera.formatLabel,
    sensorWidthMm,
    sensorHeightMm,
    cocMm,
    lensLabel: lens.label,
    isCustomLens,
    minFocalMm,
    maxFocalMm,
    maxAperture,
    focalLengthMm,
    fNumber,
    allowedFNumbers,
    subjectDistanceM,
    distanceUnit,
    angleDeg,
    faceAngleFromVerticalDeg,
    points,
    focusTarget,
    focusAlongM,
    focusHeightM,
    focusLabel,
    offsetFromEyeM,
    shutter,
    iso,
  }
}

export function planFromSetup(setup: ResolvedSetup): PlanInput {
  return {
    focalLengthMm: setup.focalLengthMm,
    fNumber: setup.fNumber,
    cocMm: setup.cocMm,
    subjectDistanceM: setup.subjectDistanceM,
    angleDeg: setup.angleDeg,
    focusAlongM: setup.focusAlongM,
    focusHeightM: setup.focusHeightM,
    points: setup.points,
    allowedFNumbers: setup.allowedFNumbers,
    distanceUnit: setup.distanceUnit,
  }
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function sanitizeState(value: unknown): AppState {
  const raw = value && typeof value === 'object' ? (value as Partial<AppState>) : {}
  const focusTarget: FocusTarget =
    raw.focusTarget === 'rider' || raw.focusTarget === 'custom' || raw.focusTarget === 'horseEye'
      ? raw.focusTarget
      : DEFAULT_STATE.focusTarget
  return {
    cameraId: typeof raw.cameraId === 'string' ? raw.cameraId : DEFAULT_STATE.cameraId,
    customWidthMm: num(raw.customWidthMm, DEFAULT_STATE.customWidthMm),
    customHeightMm: num(raw.customHeightMm, DEFAULT_STATE.customHeightMm),
    customCocMm: num(raw.customCocMm, DEFAULT_STATE.customCocMm),
    cocOverridden: Boolean(raw.cocOverridden),
    lensId: typeof raw.lensId === 'string' ? raw.lensId : DEFAULT_STATE.lensId,
    customMinFocalMm: num(raw.customMinFocalMm, DEFAULT_STATE.customMinFocalMm),
    customMaxFocalMm: num(raw.customMaxFocalMm, DEFAULT_STATE.customMaxFocalMm),
    customMaxAperture: num(raw.customMaxAperture, DEFAULT_STATE.customMaxAperture),
    focalLengthMm: num(raw.focalLengthMm, DEFAULT_STATE.focalLengthMm),
    fNumber: num(raw.fNumber, DEFAULT_STATE.fNumber),
    shutter: typeof raw.shutter === 'string' ? raw.shutter : DEFAULT_STATE.shutter,
    iso: num(raw.iso, DEFAULT_STATE.iso),
    subjectDistanceM: num(raw.subjectDistanceM, DEFAULT_STATE.subjectDistanceM),
    distanceUnit: raw.distanceUnit === 'm' ? 'm' : 'ft',
    focusTarget,
    offsetFromEyeM: num(raw.offsetFromEyeM, DEFAULT_STATE.offsetFromEyeM),
    angleDeg: num(raw.angleDeg, DEFAULT_STATE.angleDeg),
    faceAngleFromVerticalDeg: num(raw.faceAngleFromVerticalDeg, DEFAULT_STATE.faceAngleFromVerticalDeg),
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_STATE }
    return sanitizeState(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_STATE }
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode and full storage still leave the current shot usable.
  }
}
