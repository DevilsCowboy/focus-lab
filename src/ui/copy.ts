import { LANDMARKS } from '../model/dimensions.ts'
import { formatDistance, type DistanceUnit } from '../math/format.ts'
import type { PointDistance } from '../math/geometry.ts'
import type { SceneReport } from '../math/scene.ts'

export function angleName(angleDeg: number): string {
  const rounded = Math.round(angleDeg)
  if (rounded === 0) return 'Head-on'
  if (rounded === 45) return 'Off-center'
  if (rounded === 90) return 'Perpendicular'
  if (rounded === 180) return 'From behind'
  return `${rounded}°`
}

export function angleCaption(angleDeg: number): string {
  const rounded = Math.round(angleDeg)
  if (rounded === 0) return 'Head-on. The nose is closest to the camera.'
  if (rounded === 45) return 'Off-center, about 45°. Depth is shortened, not gone.'
  if (rounded === 90) return 'Perpendicular. A side-on view — the body has almost no depth.'
  if (rounded === 180) return 'From behind. The hindquarters are closest.'
  if (rounded < 90) return `${rounded}° from head-on.`
  return `${rounded}°. Past a side-on view, toward the tail.`
}

export function relationText(axisM: number, subjectDistanceM: number, unit: DistanceUnit): string {
  if (axisM <= 0.05) return 'Behind the camera'
  const delta = axisM - subjectDistanceM
  if (Math.abs(delta) < 0.005) return 'At the focus'
  const word = delta > 0 ? 'farther' : 'closer'
  return `${formatDistance(Math.abs(delta), unit)} ${word}`
}

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function sentenceFor(point: PointDistance): string {
  return LANDMARKS.find((item) => item.id === point.id)?.sentence ?? point.label
}

export function verdictCopy(
  report: SceneReport,
  nearM: number,
): { title: string; detail: string; tone: 'good' | 'bad' } {
  const soft = report.points.filter((point) => !point.inFocus)
  if (soft.length === 0) {
    return {
      title: 'All four points are sharp',
      detail: "Nose, horse's eye, rider, and hindquarters sit inside the sharp zone.",
      tone: 'good',
    }
  }
  const closer: string[] = []
  const past: string[] = []
  for (const point of soft) {
    const name = sentenceFor(point)
    if (point.axisM < nearM) closer.push(name)
    else past.push(name)
  }
  const bits: string[] = []
  if (closer.length === 1) bits.push(`${capitalize(joinList(closer))} is closer than the sharp zone`)
  if (closer.length > 1) bits.push(`${capitalize(joinList(closer))} are closer than the sharp zone`)
  if (past.length === 1) bits.push(`${capitalize(joinList(past))} is past the sharp zone`)
  if (past.length > 1) bits.push(`${capitalize(joinList(past))} are past the sharp zone`)
  const detail = `${bits.join('. ')}.`
  if (report.pairInFocus) {
    return { title: 'Horse and rider are both sharp', detail, tone: 'good' }
  }
  return { title: 'Not both sharp', detail, tone: 'bad' }
}

function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1)
}
