import { describe, expect, it } from 'vitest'
import { feetToMeters, formatDistance, metersToFeet } from './format.ts'

describe('feet and meters', () => {
  it('converts 15 m to 49.2 ft and back', () => {
    expect(metersToFeet(15)).toBeCloseTo(49.212598, 4)
    expect(formatDistance(15, 'ft')).toBe('49.2 ft')
    expect(feetToMeters(metersToFeet(15))).toBeCloseTo(15, 8)
    expect(feetToMeters(49.2)).toBeCloseTo(15, 1)
  })

  it('keeps the internal unit in meters when the label is feet', () => {
    expect(formatDistance(10, 'm')).toBe('10.00 m')
    expect(feetToMeters(32.8084)).toBeCloseTo(10, 3)
  })
})
