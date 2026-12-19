/**
 * Top-down pose of the horse relative to a camera at the origin.
 *
 * World +Y points away from the camera at the default stance. headingDeg is
 * the direction of the body axis, from nose toward tail, in standard math
 * degrees (0° = +X, 90° = +Y).
 *
 * The relative angle matches the 1D model: 0° head-on, 90° side-on, 180°
 * from behind. A landmark's depth is its projection onto the camera-to-focus
 * axis, which is the same z the depth-of-field check already uses.
 */

export interface TopDownPose {
  focusXM: number
  focusYM: number
  headingDeg: number
}

export interface Vec2 {
  x: number
  y: number
}

const DEG = Math.PI / 180

export function poseFromShot(subjectDistanceM: number, angleDeg: number): TopDownPose {
  return {
    focusXM: 0,
    focusYM: subjectDistanceM,
    headingDeg: 90 - angleDeg,
  }
}

export function headingVector(headingDeg: number): Vec2 {
  const radians = headingDeg * DEG
  return { x: Math.cos(radians), y: Math.sin(radians) }
}

export function subjectDistanceFromPose(pose: TopDownPose): number {
  return Math.hypot(pose.focusXM, pose.focusYM)
}

export function relativeAngleDeg(pose: TopDownPose): number {
  const distance = subjectDistanceFromPose(pose)
  if (distance < 1e-9) return 0
  const heading = headingVector(pose.headingDeg)
  const cosine = (heading.x * pose.focusXM + heading.y * pose.focusYM) / distance
  const clamped = Math.min(1, Math.max(-1, cosine))
  return (Math.acos(clamped) * 180) / Math.PI
}

export function pointOnHorse(pose: TopDownPose, alongM: number, focusAlongM: number): Vec2 {
  const heading = headingVector(pose.headingDeg)
  const delta = alongM - focusAlongM
  return {
    x: pose.focusXM + heading.x * delta,
    y: pose.focusYM + heading.y * delta,
  }
}

/** Distance along the camera axis, matching `axisDistanceM`. */
export function axisDepthM(pose: TopDownPose, point: Vec2): number {
  const distance = subjectDistanceFromPose(pose)
  if (distance < 1e-9) return 0
  return (point.x * pose.focusXM + point.y * pose.focusYM) / distance
}

export function poseWithDistance(pose: TopDownPose, subjectDistanceM: number): TopDownPose {
  const distance = subjectDistanceFromPose(pose)
  if (distance < 1e-9) return { ...pose, focusXM: 0, focusYM: subjectDistanceM }
  const scale = subjectDistanceM / distance
  return { ...pose, focusXM: pose.focusXM * scale, focusYM: pose.focusYM * scale }
}

export function poseWithAngle(pose: TopDownPose, angleDeg: number): TopDownPose {
  const phi = (Math.atan2(pose.focusYM, pose.focusXM) * 180) / Math.PI
  return { ...pose, headingDeg: phi - angleDeg }
}

/** Point the nose at a world position. The body axis then points the other way. */
export function poseFacing(pose: TopDownPose, noseTarget: Vec2): TopDownPose {
  const dx = noseTarget.x - pose.focusXM
  const dy = noseTarget.y - pose.focusYM
  if (Math.hypot(dx, dy) < 1e-6) return pose
  const noseHeading = (Math.atan2(dy, dx) * 180) / Math.PI
  return { ...pose, headingDeg: noseHeading + 180 }
}
