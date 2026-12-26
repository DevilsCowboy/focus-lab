/**
 * Dressage arenas, drawn with A on the near short side.
 *
 * Interior coordinates: x runs 0–20 m across the width, y runs from A to C.
 * Entering at A and facing C, K–H are on the left rail and F–M on the right.
 *
 * 20×60 m: FEI Dressage Rules, Article 411 and Annex 1. Long-side letters sit
 * 6 m from the short sides and 12 m apart.
 * 20×40 m: the small arena, same 6 m corner offset, with E and B at the
 * midpoint and 14 m between the long-side letters.
 */

export type ArenaId = 'arena40' | 'arena60'
export type SceneMode = 'field' | ArenaId

export interface ArenaLetter {
  id: string
  x: number
  y: number
  /** Perimeter letters sit outside the rail. Centerline letters are inside. */
  rail: boolean
}

export interface ArenaSpec {
  id: ArenaId
  widthM: number
  lengthM: number
  letters: readonly ArenaLetter[]
}

export const ARENA_WIDTH_M = 20
export const RAIL_STANDOFF_M = 0.55
export const LETTER_OUTSET_M = 1.7

function longSide(lengthM: number, stations: readonly number[], left: readonly string[], right: readonly string[]): ArenaLetter[] {
  const letters: ArenaLetter[] = []
  for (let i = 0; i < stations.length; i++) {
    const y = stations[i]!
    letters.push({ id: left[i]!, x: -LETTER_OUTSET_M, y, rail: true })
    letters.push({ id: right[i]!, x: ARENA_WIDTH_M + LETTER_OUTSET_M, y, rail: true })
  }
  letters.push({ id: 'A', x: ARENA_WIDTH_M / 2, y: -LETTER_OUTSET_M, rail: true })
  letters.push({ id: 'C', x: ARENA_WIDTH_M / 2, y: lengthM + LETTER_OUTSET_M, rail: true })
  return letters
}

function centerline(stations: readonly (readonly [string, number])[]): ArenaLetter[] {
  return stations.map(([id, y]) => ({ id, x: ARENA_WIDTH_M / 2, y, rail: false }))
}

export const ARENAS: Record<ArenaId, ArenaSpec> = {
  arena40: {
    id: 'arena40',
    widthM: ARENA_WIDTH_M,
    lengthM: 40,
    letters: [
      ...longSide(40, [6, 20, 34], ['K', 'E', 'H'], ['F', 'B', 'M']),
      ...centerline([
        ['D', 6],
        ['X', 20],
        ['G', 34],
      ]),
    ],
  },
  arena60: {
    id: 'arena60',
    widthM: ARENA_WIDTH_M,
    lengthM: 60,
    letters: [
      ...longSide(60, [6, 18, 30, 42, 54], ['K', 'V', 'E', 'S', 'H'], ['F', 'P', 'B', 'R', 'M']),
      ...centerline([
        ['D', 6],
        ['L', 18],
        ['X', 30],
        ['I', 42],
        ['G', 54],
      ]),
    ],
  },
}

export function arenaById(id: ArenaId): ArenaSpec {
  return ARENAS[id]
}

export function letterById(arena: ArenaSpec, id: string): ArenaLetter {
  const found = arena.letters.find((letter) => letter.id === id)
  if (!found) throw new Error(`Unknown letter ${id}`)
  return found
}

/** Closest point on the rectangle a short standoff outside the rail. */
export function snapCameraToRail(x: number, y: number, arena: ArenaSpec, standoffM = RAIL_STANDOFF_M): { x: number; y: number } {
  const left = -standoffM
  const right = arena.widthM + standoffM
  const bottom = -standoffM
  const top = arena.lengthM + standoffM
  const clampedX = Math.min(right, Math.max(left, x))
  const clampedY = Math.min(top, Math.max(bottom, y))
  const inside = x > left && x < right && y > bottom && y < top
  if (!inside) {
    // Outside or already on the expanded rail: clamp onto the boundary.
    const onVertical = clampedX === left || clampedX === right
    const onHorizontal = clampedY === bottom || clampedY === top
    if (onVertical || onHorizontal) return { x: clampedX, y: clampedY }
    const distLeft = Math.abs(x - left)
    const distRight = Math.abs(x - right)
    const distBottom = Math.abs(y - bottom)
    const distTop = Math.abs(y - top)
    const nearest = Math.min(distLeft, distRight, distBottom, distTop)
    if (nearest === distLeft) return { x: left, y: clampedY }
    if (nearest === distRight) return { x: right, y: clampedY }
    if (nearest === distBottom) return { x: clampedX, y: bottom }
    return { x: clampedX, y: top }
  }
  const distLeft = x - left
  const distRight = right - x
  const distBottom = y - bottom
  const distTop = top - y
  const nearest = Math.min(distLeft, distRight, distBottom, distTop)
  if (nearest === distLeft) return { x: left, y }
  if (nearest === distRight) return { x: right, y }
  if (nearest === distBottom) return { x, y: bottom }
  return { x, y: top }
}

export function clampHorseToArena(x: number, y: number, arena: ArenaSpec, insetM = 0.4): { x: number; y: number } {
  return {
    x: Math.min(arena.widthM - insetM, Math.max(insetM, x)),
    y: Math.min(arena.lengthM - insetM, Math.max(insetM, y)),
  }
}

function railLetters(arena: ArenaSpec): ArenaLetter[] {
  return arena.letters.filter((letter) => letter.rail)
}

/** Where the photographer is standing, from the snapped rail position. */
export function railStationLabel(camera: { x: number; y: number }, arena: ArenaSpec): string {
  const letters = railLetters(arena)
  let nearest = letters[0]!
  let nearestDist = Infinity
  for (const letter of letters) {
    const dist = Math.hypot(letter.x - camera.x, letter.y - camera.y)
    if (dist < nearestDist) {
      nearest = letter
      nearestDist = dist
    }
  }
  if (nearestDist <= 1.4) return `At ${nearest.id}`

  const side = railSide(camera, arena)
  const ordered = lettersOnSide(arena, side)
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i]!
    const b = ordered[i + 1]!
    if (between(camera, a, b, side)) return `Between ${a.id} and ${b.id}`
  }
  return `At ${nearest.id}`
}

type RailSide = 'left' | 'right' | 'near' | 'far'

function railSide(camera: { x: number; y: number }, arena: ArenaSpec): RailSide {
  const left = Math.abs(camera.x - -RAIL_STANDOFF_M)
  const right = Math.abs(camera.x - (arena.widthM + RAIL_STANDOFF_M))
  const near = Math.abs(camera.y - -RAIL_STANDOFF_M)
  const far = Math.abs(camera.y - (arena.lengthM + RAIL_STANDOFF_M))
  const best = Math.min(left, right, near, far)
  if (best === left) return 'left'
  if (best === right) return 'right'
  if (best === near) return 'near'
  return 'far'
}

function lettersOnSide(arena: ArenaSpec, side: RailSide): ArenaLetter[] {
  const letters = railLetters(arena)
  if (side === 'left') {
    return letters.filter((letter) => letter.id === 'A' || letter.x < 0 || letter.id === 'C').sort((a, b) => a.y - b.y)
  }
  if (side === 'right') {
    return letters.filter((letter) => letter.id === 'A' || letter.x > arena.widthM || letter.id === 'C').sort((a, b) => a.y - b.y)
  }
  if (side === 'near') {
    return letters.filter((letter) => letter.id === 'K' || letter.id === 'A' || letter.id === 'F').sort((a, b) => a.x - b.x)
  }
  return letters.filter((letter) => letter.id === 'H' || letter.id === 'C' || letter.id === 'M').sort((a, b) => a.x - b.x)
}

function between(
  camera: { x: number; y: number },
  a: ArenaLetter,
  b: ArenaLetter,
  side: RailSide,
): boolean {
  if (side === 'left' || side === 'right') return camera.y >= a.y && camera.y <= b.y
  return camera.x >= a.x && camera.x <= b.x
}

export function defaultArenaStance(id: ArenaId): {
  cameraXM: number
  cameraYM: number
  horseXM: number
  horseYM: number
  headingDeg: number
} {
  const arena = arenaById(id)
  const e = letterById(arena, 'E')
  const x = letterById(arena, 'X')
  const camera = snapCameraToRail(e.x, e.y, arena)
  if (id === 'arena40') {
    return { cameraXM: camera.x, cameraYM: camera.y, horseXM: x.x, horseYM: x.y, headingDeg: 90 }
  }
  const c = letterById(arena, 'C')
  const nearC = snapCameraToRail(c.x, c.y, arena)
  return {
    cameraXM: nearC.x,
    cameraYM: nearC.y,
    horseXM: 7,
    horseYM: 42,
    headingDeg: 35,
  }
}
