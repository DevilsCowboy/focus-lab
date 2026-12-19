import { describe, expect, it } from 'vitest'
import { landmarksForCarriage } from '../model/dimensions.ts'
import { axisDistanceM } from './geometry.ts'
import {
  axisDepthM,
  pointOnHorse,
  poseFacing,
  poseFromShot,
  poseWithAngle,
  poseWithDistance,
  relativeAngleDeg,
  subjectDistanceFromPose,
} from './topdown.ts'

const points = landmarksForCarriage(10)
const eye = points.find((point) => point.id === 'horseEye')!

describe('top-down pose', () => {
  it('matches the 1D axis depth at head-on, 45°, and 90°', () => {
    for (const angleDeg of [0, 45, 90, 180]) {
      const pose = poseFromShot(15, angleDeg)
      expect(subjectDistanceFromPose(pose)).toBeCloseTo(15, 8)
      expect(relativeAngleDeg(pose)).toBeCloseTo(angleDeg, 6)
      for (const point of points) {
        const world = pointOnHorse(pose, point.alongM, eye.alongM)
        const depth = axisDepthM(pose, world)
        const expected = axisDistanceM(15, point.alongM - eye.alongM, angleDeg)
        expect(depth).toBeCloseTo(expected, 8)
      }
    }
  })

  it('keeps distance and angle when the shot is rebuilt from the sliders', () => {
    const dragged = { focusXM: 6, focusYM: 12, headingDeg: 20 }
    const angled = poseWithAngle(dragged, 45)
    expect(subjectDistanceFromPose(angled)).toBeCloseTo(Math.hypot(6, 12), 8)
    expect(relativeAngleDeg(angled)).toBeCloseTo(45, 6)

    const farther = poseWithDistance(angled, 20)
    expect(subjectDistanceFromPose(farther)).toBeCloseTo(20, 8)
    expect(relativeAngleDeg(farther)).toBeCloseTo(45, 6)
  })

  it('turns the nose toward the rotation handle', () => {
    const pose = poseFromShot(15, 0)
    const turned = poseFacing(pose, { x: 4, y: 15 })
    expect(relativeAngleDeg(turned)).toBeGreaterThan(10)
    const nose = points.find((point) => point.id === 'nose')!
    const noseWorld = pointOnHorse(turned, nose.alongM, eye.alongM)
    expect(noseWorld.x).toBeGreaterThan(pose.focusXM)
  })
})
