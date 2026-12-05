import { describe, expect, it } from 'vitest'
import { circleOfConfusionMm } from '../math/dof.ts'
import {
  CAMERAS,
  DEFAULT_CAMERA_ID,
  DEFAULT_LENS_ID,
  LENSES,
  bodiesFor,
  cameraById,
  lensById,
  makersFor,
  widestAperture,
} from './catalog.ts'
import { DEFAULT_STATE, resolveSetup } from './state.ts'

describe('camera and lens catalog', () => {
  it('defaults to the Nikon D850 and a 70–200 mm f/2.8', () => {
    const body = cameraById(DEFAULT_CAMERA_ID)
    const glass = lensById(DEFAULT_LENS_ID)
    expect(body?.label).toBe('Nikon D850')
    expect(body?.kind).toBe('dslr')
    expect(body?.maker).toBe('Nikon')
    expect(body?.mount).toBe('Nikon F')
    expect(body?.sensorWidthMm).toBe(35.9)
    expect(body?.sensorHeightMm).toBe(23.9)
    expect(glass?.minFocalMm).toBe(70)
    expect(glass?.maxFocalMm).toBe(200)
    expect(glass?.maxAperture).toBe(2.8)
    expect(glass?.mount).toBe('Nikon F')
    const setup = resolveSetup(DEFAULT_STATE)
    expect(setup.distanceUnit).toBe('ft')
    expect(setup.cameraLabel).toBe('Nikon D850')
    expect(setup.fNumber).toBe(2.8)
  })

  it('groups DSLR and mirrorless bodies by manufacturer', () => {
    expect(makersFor('dslr')).toEqual(expect.arrayContaining(['Canon', 'Nikon', 'Pentax']))
    expect(makersFor('mirrorless')).toEqual(
      expect.arrayContaining(['Canon', 'Nikon', 'Sony', 'Fujifilm', 'Panasonic', 'OM System', 'Leica']),
    )
    expect(bodiesFor('dslr', 'Nikon').some((camera) => camera.id === 'd850')).toBe(true)
    expect(bodiesFor('mirrorless', 'Sony').some((camera) => camera.id === 'a7iv')).toBe(true)
    expect(CAMERAS.some((camera) => camera.id === 'custom')).toBe(true)
    expect(LENSES.some((item) => item.id === 'custom')).toBe(true)
  })

  it('uses a real sensor diagonal for every body', () => {
    const ids = new Set<string>()
    for (const camera of CAMERAS) {
      expect(ids.has(camera.id)).toBe(false)
      ids.add(camera.id)
      expect(camera.sensorWidthMm).toBeGreaterThan(10)
      expect(camera.sensorHeightMm).toBeGreaterThan(8)
      const coc = circleOfConfusionMm(camera.sensorWidthMm, camera.sensorHeightMm)
      expect(coc).toBeGreaterThan(0.01)
      expect(coc).toBeLessThan(0.04)
    }
  })

  it('tightens a variable zoom at the long end', () => {
    const zoom = LENSES.find((item) => item.maxApertureLong != null)
    expect(zoom).toBeTruthy()
    expect(widestAperture(zoom!, zoom!.minFocalMm)).toBe(zoom!.maxAperture)
    expect(widestAperture(zoom!, zoom!.maxFocalMm)).toBe(zoom!.maxApertureLong)
  })

  it('still recognizes the old 70–200 preset id', () => {
    expect(lensById('70-200-2.8')?.id).toBe(DEFAULT_LENS_ID)
  })
})
