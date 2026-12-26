import { CAMERAS, cameraById } from './cameras.ts'
import { LENSES, lensById, widestAperture } from './lenses.ts'
import {
  DEFAULT_FACE_ANGLE_DEG,
  DEFAULT_HORSE_SIZE,
  heightAtAlongM,
  landmark,
  landmarksForCarriage,
  type HorseSize,
  type Landmark,
} from './dimensions.ts'
import {
  arenaById,
  clampHorseToArena,
  defaultArenaStance,
  snapCameraToRail,
  type SceneMode,
} from '../math/arena.ts'
import {
  poseFromShot,
  poseWithDistance,
  relativeAngleDeg,
  subjectDistanceFromPose,
} from '../math/topdown.ts'
import { circleOfConfusionMm } from '../math/dof.ts'
import type { DistanceUnit } from '../math/format.ts'
import { ISO_VALUES, SHUTTER_SPEEDS, clamp, nearestStop, stopsAtLeast } from '../math/stops.ts'
import type { PlanInput } from '../math/scene.ts'
import { lightingById, shadowById, type LightingId, type ShadowId } from '../math/exposure.ts'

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
  /** Focus point in the top-down scene. The camera sits at the origin. */
  focusXM: number
  focusYM: number
  /** Body axis, nose toward tail, degrees. 90 points away from the camera at the default stance. */
  headingDeg: number
  bodyLengthM: number
  riderSetbackM: number
  sceneMode: SceneMode
  /** Arena coordinates. The camera stands outside the rail; the horse focus stays inside. */
  cameraXM: number
  cameraYM: number
  horseXM: number
  horseYM: number
  lighting: LightingId
  shadows: ShadowId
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
  focusXM: 0,
  focusYM: 15,
  headingDeg: 90,
  bodyLengthM: DEFAULT_HORSE_SIZE.bodyLengthM,
  riderSetbackM: DEFAULT_HORSE_SIZE.riderSetbackM,
  sceneMode: 'field',
  cameraXM: 0,
  cameraYM: 0,
  horseXM: 10,
  horseYM: 20,
  lighting: 'fullSun',
  shadows: 'none',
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
  focusXM: number
  focusYM: number
  headingDeg: number
  sceneMode: SceneMode
  cameraXM: number
  cameraYM: number
  horseXM: number
  horseYM: number
  horseSize: HorseSize
  points: readonly Landmark[]
  focusTarget: FocusTarget
  focusAlongM: number
  focusHeightM: number
  focusLabel: string
  offsetFromEyeM: number
  shutter: string
  iso: number
  lighting: LightingId
  shadows: ShadowId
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
  const horseSize: HorseSize = {
    bodyLengthM: clamp(state.bodyLengthM, 1.4, 3.2),
    riderSetbackM: clamp(state.riderSetbackM, -0.1, 0.8),
  }
  const sceneMode: SceneMode =
    state.sceneMode === 'arena40' || state.sceneMode === 'arena60' ? state.sceneMode : 'field'
  let cameraXM = state.cameraXM
  let cameraYM = state.cameraYM
  let horseXM = state.horseXM
  let horseYM = state.horseYM
  let pose = {
    focusXM: state.focusXM,
    focusYM: state.focusYM,
    headingDeg: state.headingDeg,
  }
  if (sceneMode !== 'field') {
    const arena = arenaById(sceneMode)
    const camera = snapCameraToRail(cameraXM, cameraYM, arena)
    const horse = clampHorseToArena(horseXM, horseYM, arena)
    cameraXM = camera.x
    cameraYM = camera.y
    horseXM = horse.x
    horseYM = horse.y
    pose = {
      focusXM: horseXM - cameraXM,
      focusYM: horseYM - cameraYM,
      headingDeg: state.headingDeg,
    }
  }
  if (!(subjectDistanceFromPose(pose) > 0.05)) pose = poseFromShot(15, 0)
  const rawDistance = subjectDistanceFromPose(pose)
  const subjectDistanceM = clamp(rawDistance, 1, 300)
  if (Math.abs(subjectDistanceM - rawDistance) > 1e-9) pose = poseWithDistance(pose, subjectDistanceM)
  const angleDeg = clamp(relativeAngleDeg(pose), 0, 180)
  const faceAngleFromVerticalDeg = clamp(state.faceAngleFromVerticalDeg, 0, 80)
  const points = landmarksForCarriage(faceAngleFromVerticalDeg, horseSize)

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
  const lighting = lightingById(state.lighting).id
  const shadows = shadowById(state.shadows).id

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
    focusXM: pose.focusXM,
    focusYM: pose.focusYM,
    headingDeg: pose.headingDeg,
    sceneMode,
    cameraXM,
    cameraYM,
    horseXM,
    horseYM,
    horseSize,
    points,
    focusTarget,
    focusAlongM,
    focusHeightM,
    focusLabel,
    offsetFromEyeM,
    shutter,
    iso,
    lighting,
    shadows,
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
  const state: AppState = {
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
    focusXM: num(raw.focusXM, Number.NaN),
    focusYM: num(raw.focusYM, Number.NaN),
    headingDeg: num(raw.headingDeg, Number.NaN),
    bodyLengthM: num(raw.bodyLengthM, DEFAULT_STATE.bodyLengthM),
    riderSetbackM: num(raw.riderSetbackM, DEFAULT_STATE.riderSetbackM),
    sceneMode: raw.sceneMode === 'arena40' || raw.sceneMode === 'arena60' ? raw.sceneMode : 'field',
    cameraXM: num(raw.cameraXM, DEFAULT_STATE.cameraXM),
    cameraYM: num(raw.cameraYM, DEFAULT_STATE.cameraYM),
    horseXM: num(raw.horseXM, DEFAULT_STATE.horseXM),
    horseYM: num(raw.horseYM, DEFAULT_STATE.horseYM),
    lighting: lightingById(typeof raw.lighting === 'string' ? raw.lighting : DEFAULT_STATE.lighting).id,
    shadows: shadowById(typeof raw.shadows === 'string' ? raw.shadows : DEFAULT_STATE.shadows).id,
  }
  if (!Number.isFinite(state.focusXM) || !Number.isFinite(state.focusYM) || !Number.isFinite(state.headingDeg)) {
    const pose = poseFromShot(state.subjectDistanceM, state.angleDeg)
    state.focusXM = pose.focusXM
    state.focusYM = pose.focusYM
    state.headingDeg = pose.headingDeg
  }
  return state
}

export function stanceForMode(mode: SceneMode): Pick<AppState, 'sceneMode' | 'cameraXM' | 'cameraYM' | 'horseXM' | 'horseYM' | 'headingDeg' | 'focusXM' | 'focusYM'> {
  if (mode === 'field') {
    return {
      sceneMode: 'field',
      cameraXM: 0,
      cameraYM: 0,
      horseXM: 10,
      horseYM: 20,
      headingDeg: DEFAULT_STATE.headingDeg,
      focusXM: DEFAULT_STATE.focusXM,
      focusYM: DEFAULT_STATE.focusYM,
    }
  }
  const stance = defaultArenaStance(mode)
  return {
    sceneMode: mode,
    ...stance,
    focusXM: stance.horseXM - stance.cameraXM,
    focusYM: stance.horseYM - stance.cameraYM,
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
