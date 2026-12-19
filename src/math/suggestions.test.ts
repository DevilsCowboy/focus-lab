import { describe, expect, it } from 'vitest'
import { DEFAULT_STATE, planFromSetup, resolveSetup } from '../model/state.ts'
import { evaluateScene } from './scene.ts'
import { suggestionsFor, type Suggestion } from './suggestions.ts'
import { poseFromShot } from './topdown.ts'

function planAt(angleDeg: number, fNumber = DEFAULT_STATE.fNumber) {
  const pose = poseFromShot(DEFAULT_STATE.subjectDistanceM, angleDeg)
  return planFromSetup(resolveSetup({ ...DEFAULT_STATE, ...pose, angleDeg, fNumber }))
}

function apply(plan: ReturnType<typeof planAt>, suggestion: Suggestion) {
  return evaluateScene({
    ...plan,
    fNumber: suggestion.fNumber ?? plan.fNumber,
    subjectDistanceM: suggestion.subjectDistanceM ?? plan.subjectDistanceM,
    focusAlongM: suggestion.focusAlongM ?? plan.focusAlongM,
  })
}

describe('suggestions for a shallow head-on shot', () => {
  const plan = planAt(0)

  it('starts with the horse and rider not both sharp', () => {
    const report = evaluateScene(plan)
    expect(report.pairInFocus).toBe(false)
    expect(report.allInFocus).toBe(false)
  })

  it('offers the widest aperture that holds all four, and no wider stop', () => {
    const suggestion = suggestionsFor(plan).find((item) => item.kind === 'aperture')
    expect(suggestion?.fNumber).toBeTypeOf('number')
    const fNumber = suggestion!.fNumber!
    expect(fNumber).toBeGreaterThan(plan.fNumber)
    expect(apply(plan, suggestion!).allInFocus).toBe(true)
    const wider = [...plan.allowedFNumbers].filter((stop) => stop < fNumber - 1e-6).pop()
    expect(wider).toBeTypeOf('number')
    expect(evaluateScene({ ...plan, fNumber: wider! }).allInFocus).toBe(false)
  })

  it('offers a distance that holds all four at the current aperture', () => {
    const suggestion = suggestionsFor(plan).find((item) => item.kind === 'distance')
    expect(suggestion?.subjectDistanceM).toBeTypeOf('number')
    const distance = suggestion!.subjectDistanceM!
    expect(distance).toBeGreaterThan(plan.subjectDistanceM)
    expect(apply(plan, suggestion!).allInFocus).toBe(true)
    expect(evaluateScene({ ...plan, subjectDistanceM: distance - 1 }).allInFocus).toBe(false)
  })

  it('does not claim a focus point can do the impossible', () => {
    const suggestion = suggestionsFor(plan).find((item) => item.kind === 'focus')
    expect(suggestion).toBeTruthy()
    expect(suggestion!.covers).toBeUndefined()
    expect(suggestion!.text.toLowerCase()).toContain('no focus point')
  })
})

describe('suggestions when the angle already works', () => {
  it('stays quiet on a perpendicular view of the same shot', () => {
    const plan = planAt(90)
    expect(evaluateScene(plan).allInFocus).toBe(true)
    expect(suggestionsFor(plan)).toEqual([])
  })
})
