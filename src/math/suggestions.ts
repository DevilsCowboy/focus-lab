import { heightAtAlongM } from '../model/dimensions.ts'
import { formatDistance, formatFStop, type DistanceUnit } from './format.ts'
import { evaluateScene, type PlanInput, type SceneInput } from './scene.ts'

export interface Suggestion {
  kind: 'aperture' | 'distance' | 'focus'
  text: string
  button: string
  fNumber?: number
  subjectDistanceM?: number
  focusAlongM?: number
  /** What the focus suggestion actually achieves. */
  covers?: 'all' | 'pair'
}

function alongOf(input: SceneInput, id: string): number {
  return input.points.find((point) => point.id === id)?.alongM ?? 0
}

function withChanges(input: SceneInput, changes: Partial<SceneInput>): SceneInput {
  return { ...input, ...changes }
}

function joinList(items: readonly string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function describeFocus(alongM: number, unit: DistanceUnit, input: SceneInput): string {
  const eyeAlong = alongOf(input, 'horseEye')
  const riderAlong = alongOf(input, 'rider')
  const fromEye = alongM - eyeAlong
  const fromRider = alongM - riderAlong
  if (Math.abs(fromEye) < 0.05) return "on the horse's eye"
  if (Math.abs(fromRider) < 0.05) return "on the rider's eye"
  if (alongM < eyeAlong) {
    return `${formatDistance(eyeAlong - alongM, unit)} in front of the horse's eye, toward the nose`
  }
  if (alongM < riderAlong) {
    return `between the horse's eye and the rider, ${formatDistance(fromEye, unit)} behind the eye`
  }
  if (fromRider > 0) {
    return `${formatDistance(fromRider, unit)} behind the rider, toward the hindquarters`
  }
  return `on the rider's eye`
}

function apertureSuggestion(input: PlanInput): Suggestion | null {
  const current = evaluateScene(input)
  if (current.allInFocus) return null
  const stops = [...input.allowedFNumbers]
    .filter((stop) => stop + 1e-6 >= input.fNumber)
    .sort((a, b) => a - b)
  for (const fNumber of stops) {
    if (fNumber <= input.fNumber + 1e-6) continue
    const report = evaluateScene(withChanges(input, { fNumber }))
    if (report.allInFocus) {
      const label = formatFStop(fNumber)
      return {
        kind: 'aperture',
        fNumber,
        button: `Use ${label}`,
        text: `Stop down to ${label}. That is the widest aperture that still holds the nose, the horse's eye, the rider, and the hindquarters in focus.`,
      }
    }
  }
  const narrowest = stops[stops.length - 1]
  if (narrowest === undefined) return null
  return {
    kind: 'aperture',
    text: `Stopping down to ${formatFStop(narrowest)} still does not hold all four points. Step back, or shorten the part of the horse you need sharp.`,
    button: '',
  }
}

function minimumWorkingDistance(input: PlanInput): number | null {
  const works = (subjectDistanceM: number) =>
    evaluateScene(withChanges(input, { subjectDistanceM })).allInFocus
  let high = 250
  if (!works(high)) return null
  let low = 1
  if (works(low)) return low
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2
    if (works(mid)) high = mid
    else low = mid
  }
  let suggested = Math.ceil(high * 10 - 1e-9) / 10
  while (suggested < 250 && !works(suggested)) {
    suggested = Math.round((suggested + 0.1) * 10) / 10
  }
  return suggested
}

function distanceSuggestion(input: PlanInput): Suggestion | null {
  if (evaluateScene(input).allInFocus) return null
  const subjectDistanceM = minimumWorkingDistance(input)
  if (subjectDistanceM === null) {
    return {
      kind: 'distance',
      text: `At ${formatFStop(input.fNumber)} and ${Math.round(input.focalLengthMm)} mm, no distance out to 250 m holds all four points.`,
      button: '',
    }
  }
  if (Math.abs(subjectDistanceM - input.subjectDistanceM) < 0.05) return null
  const place = formatDistance(subjectDistanceM, input.distanceUnit)
  const farther = subjectDistanceM > input.subjectDistanceM
  return {
    kind: 'distance',
    subjectDistanceM,
    button: `Use ${place}`,
    text: farther
      ? `Step back to ${place}. At ${formatFStop(input.fNumber)} and ${Math.round(input.focalLengthMm)} mm, all four points fall in the sharp zone.`
      : `Move in to ${place}. At ${formatFStop(input.fNumber)} and ${Math.round(input.focalLengthMm)} mm, all four points fall in the sharp zone.`,
  }
}

function focusSuggestion(input: PlanInput): Suggestion | null {
  const current = evaluateScene(input)
  if (current.allInFocus) return null

  let bestAll: { alongM: number; slack: number } | null = null
  let bestPair: { alongM: number; slack: number } | null = null

  const noseAlong = alongOf(input, 'nose')
  const hindAlong = alongOf(input, 'hindquarters')
  for (let alongM = noseAlong; alongM <= hindAlong + 1e-9; alongM += 0.02) {
    const focusHeightM = heightAtAlongM(alongM, input.points)
    const report = evaluateScene(withChanges(input, { focusAlongM: alongM, focusHeightM }))
    const slack = minSlack(report.points, report.dof.nearM, report.dof.farM)
    if (report.allInFocus && (bestAll === null || slack > bestAll.slack)) {
      bestAll = { alongM, slack }
    }
    const eye = report.points.find((point) => point.id === 'horseEye')
    const rider = report.points.find((point) => point.id === 'rider')
    const pairSlack = Math.min(
      pointSlack(eye, report.dof.nearM, report.dof.farM),
      pointSlack(rider, report.dof.nearM, report.dof.farM),
    )
    if (
      eye?.inFocus &&
      rider?.inFocus &&
      !report.allInFocus &&
      (bestPair === null || pairSlack > bestPair.slack)
    ) {
      bestPair = { alongM, slack: pairSlack }
    }
  }

  if (bestAll && Math.abs(bestAll.alongM - input.focusAlongM) >= 0.03) {
    return {
      kind: 'focus',
      covers: 'all',
      focusAlongM: roundAlong(bestAll.alongM),
      button: 'Focus here',
      text: `Focus ${describeFocus(bestAll.alongM, input.distanceUnit, input)}. Nose, horse's eye, rider, and hindquarters then all sit in the sharp zone.`,
    }
  }

  if (!current.pairInFocus && bestPair && Math.abs(bestPair.alongM - input.focusAlongM) >= 0.03) {
    const report = evaluateScene(
      withChanges(input, {
        focusAlongM: bestPair.alongM,
        focusHeightM: heightAtAlongM(bestPair.alongM, input.points),
      }),
    )
    const soft = report.points.filter((point) => !point.inFocus).map((point) => {
      const landmarkPoint = input.points.find((item) => item.id === point.id)
      return landmarkPoint?.sentence ?? point.label
    })
    const remainder =
      soft.length === 0
        ? ''
        : soft.length === 1
          ? ` ${capitalize(soft[0] ?? '')} stays soft.`
          : ` ${capitalize(joinList(soft))} stay soft.`
    return {
      kind: 'focus',
      covers: 'pair',
      focusAlongM: roundAlong(bestPair.alongM),
      button: 'Focus here',
      text: `Focus ${describeFocus(bestPair.alongM, input.distanceUnit, input)}. That puts the horse's eye and the rider in the sharp zone.${remainder}`,
    }
  }

  if (!current.pairInFocus && !bestPair && !bestAll) {
    return {
      kind: 'focus',
      text: 'No focus point along the horse keeps both the eye and the rider sharp at this aperture and distance.',
      button: '',
    }
  }

  return null
}

function roundAlong(alongM: number): number {
  return Math.round(alongM * 100) / 100
}

function pointSlack(
  point: { axisM: number; inFocus: boolean } | undefined,
  nearM: number,
  farM: number | null,
): number {
  if (!point) return -Infinity
  const behind = point.axisM - nearM
  const ahead = farM === null ? 1_000 : farM - point.axisM
  return Math.min(behind, ahead)
}

function minSlack(
  points: readonly { axisM: number; inFocus: boolean }[],
  nearM: number,
  farM: number | null,
): number {
  return points.reduce((worst, point) => Math.min(worst, pointSlack(point, nearM, farM)), Infinity)
}

function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function suggestionsFor(input: PlanInput): Suggestion[] {
  return [apertureSuggestion(input), distanceSuggestion(input), focusSuggestion(input)].filter(
    (item): item is Suggestion => item !== null,
  )
}
