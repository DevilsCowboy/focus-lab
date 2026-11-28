/**
 * Horse and rider as points on a straight body axis.
 *
 * The camera stays a distance s from the focus point and walks around it.
 * Angle 0° is head-on: the nose is closest, the tail points away.
 * Angle 90° is perpendicular (side-on). Angle 180° is from behind.
 *
 * Distance along the camera axis, which is what the depth-of-field limits
 * are compared with:
 *
 *   z = s + (x − xFocus) · cos θ
 *
 * Straight-line (slant) distance is also reported. At show distances the
 * rider's extra height changes it by centimeters, not by a focus decision.
 */

export interface AxisPoint {
  id: string
  label: string
  alongM: number
  heightM: number
}

export interface PointDistance {
  id: string
  label: string
  alongM: number
  heightM: number
  axisM: number
  slantM: number
  inFocus: boolean
}

/** Half a millimeter. Keeps the focused point inside its own sharp zone. */
const IN_FOCUS_EPSILON_M = 0.0005

export function axisDistanceM(subjectDistanceM: number, deltaAlongM: number, angleDeg: number): number {
  const radians = (angleDeg * Math.PI) / 180
  return subjectDistanceM + deltaAlongM * Math.cos(radians)
}

export function slantDistanceM(
  subjectDistanceM: number,
  deltaAlongM: number,
  deltaHeightM: number,
  angleDeg: number,
): number {
  const radians = (angleDeg * Math.PI) / 180
  const lateral = deltaAlongM * Math.sin(radians)
  const axial = subjectDistanceM + deltaAlongM * Math.cos(radians)
  return Math.hypot(lateral, deltaHeightM, axial)
}

export function isInsideDepthOfField(distanceM: number, nearM: number, farM: number | null): boolean {
  if (distanceM + IN_FOCUS_EPSILON_M < nearM) return false
  if (farM === null) return true
  return distanceM - IN_FOCUS_EPSILON_M <= farM
}

export function pointDistances(args: {
  subjectDistanceM: number
  angleDeg: number
  focusAlongM: number
  focusHeightM: number
  points: readonly AxisPoint[]
  nearM: number
  farM: number | null
}): PointDistance[] {
  return args.points.map((point) => {
    const deltaAlong = point.alongM - args.focusAlongM
    const deltaHeight = point.heightM - args.focusHeightM
    const axisM = axisDistanceM(args.subjectDistanceM, deltaAlong, args.angleDeg)
    const slantM = slantDistanceM(args.subjectDistanceM, deltaAlong, deltaHeight, args.angleDeg)
    return {
      id: point.id,
      label: point.label,
      alongM: point.alongM,
      heightM: point.heightM,
      axisM,
      slantM,
      inFocus: axisM > 0.05 && isInsideDepthOfField(axisM, args.nearM, args.farM),
    }
  })
}
