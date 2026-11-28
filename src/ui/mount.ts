import { CAMERAS, cameraById } from '../model/cameras.ts'
import { LENSES, lensById } from '../model/lenses.ts'
import { landmark } from '../model/dimensions.ts'
import {
  DEFAULT_STATE,
  loadState,
  planFromSetup,
  resolveSetup,
  saveState,
  type AppState,
  type FocusTarget,
} from '../model/state.ts'
import { formatCoc, formatDistance, formatFStop, formatFocalLength, formatOffsetFromEye, metersToFeet } from '../math/format.ts'
import { evaluateScene } from '../math/scene.ts'
import { suggestionsFor, type Suggestion } from '../math/suggestions.ts'
import { ISO_VALUES, SHUTTER_SPEEDS } from '../math/stops.ts'
import { angleCaption, angleName, relationText, verdictCopy } from './copy.ts'
import { diagramSvg } from './diagram.ts'

const EYE = landmark('horseEye')
const RIDER = landmark('rider')

export function mount(): void {
  const verdict = must<HTMLElement>('#verdict')
  const sceneLine = must<HTMLElement>('#scene-line')
  const verdictTitle = must<HTMLElement>('#verdict-title')
  const verdictDetail = must<HTMLElement>('#verdict-detail')
  const points = must<HTMLElement>('#points')
  const dofLine = must<HTMLElement>('#dof-line')
  const hyperLine = must<HTMLElement>('#hyper-line')
  const diagram = must<HTMLElement>('#diagram')
  const angleReadout = must<HTMLElement>('#angle-readout')
  const angleCaptionEl = must<HTMLElement>('#angle-caption')
  const angle = must<HTMLInputElement>('#angle')
  const angleButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-angle]')]
  const suggestCard = must<HTMLElement>('#suggest-card')
  const suggestionsEl = must<HTMLElement>('#suggestions')
  const distance = must<HTMLInputElement>('#distance')
  const unitM = must<HTMLButtonElement>('#unit-m')
  const unitFt = must<HTMLButtonElement>('#unit-ft')
  const customFocus = must<HTMLElement>('#custom-focus')
  const offset = must<HTMLInputElement>('#offset')
  const offsetLabel = must<HTMLElement>('#offset-label')
  const camera = must<HTMLSelectElement>('#camera')
  const sensorFact = must<HTMLElement>('#sensor-fact')
  const cocFact = must<HTMLElement>('#coc-fact')
  const customCamera = must<HTMLElement>('#custom-camera')
  const sensorWidth = must<HTMLInputElement>('#sensor-width')
  const sensorHeight = must<HTMLInputElement>('#sensor-height')
  const coc = must<HTMLInputElement>('#coc')
  const lens = must<HTMLSelectElement>('#lens')
  const customLens = must<HTMLElement>('#custom-lens')
  const lensMin = must<HTMLInputElement>('#lens-min')
  const lensMax = must<HTMLInputElement>('#lens-max')
  const lensAperture = must<HTMLInputElement>('#lens-aperture')
  const focal = must<HTMLInputElement>('#focal')
  const focalReadout = must<HTMLElement>('#focal-readout')
  const focalMin = must<HTMLElement>('#focal-min')
  const focalMax = must<HTMLElement>('#focal-max')
  const aperture = must<HTMLInputElement>('#aperture')
  const apertureReadout = must<HTMLElement>('#aperture-readout')
  const apertureWide = must<HTMLElement>('#aperture-wide')
  const apertureNarrow = must<HTMLElement>('#aperture-narrow')
  const shutter = must<HTMLSelectElement>('#shutter')
  const iso = must<HTMLSelectElement>('#iso')

  fillSelect(camera, CAMERAS.map((item) => ({ value: item.id, label: item.label })))
  fillSelect(lens, LENSES.map((item) => ({ value: item.id, label: item.label })))
  fillSelect(shutter, SHUTTER_SPEEDS.map((item) => ({ value: item.label, label: item.label })))
  fillSelect(iso, ISO_VALUES.map((item) => ({ value: String(item), label: String(item) })))

  const nose = landmark('nose')
  const hind = landmark('hindquarters')
  offset.min = String(nose.alongM - EYE.alongM)
  offset.max = String(hind.alongM - EYE.alongM)

  let state = loadState()
  let latestSuggestions: Suggestion[] = []

  const publish = (options?: { writeDistance?: boolean }) => {
    const setup = resolveSetup(state)
    state = {
      ...state,
      focalLengthMm: setup.focalLengthMm,
      fNumber: setup.fNumber,
      angleDeg: setup.angleDeg,
      offsetFromEyeM: setup.offsetFromEyeM,
      shutter: setup.shutter,
      iso: setup.iso,
      subjectDistanceM: options?.writeDistance ? setup.subjectDistanceM : state.subjectDistanceM,
    }
    const plan = planFromSetup(setup)
    const report = evaluateScene(plan)
    latestSuggestions = suggestionsFor(plan)
    const copy = verdictCopy(report, report.dof.nearM)
    const unit = setup.distanceUnit

    verdict.classList.toggle('good', copy.tone === 'good')
    verdict.classList.toggle('bad', copy.tone === 'bad')
    sceneLine.textContent = `${setup.cameraLabel} · ${formatFocalLength(setup.focalLengthMm)} · ${formatFStop(setup.fNumber)} · ${formatDistance(setup.subjectDistanceM, unit)} · ${angleName(setup.angleDeg)}`
    verdictTitle.textContent = copy.title
    verdictDetail.textContent = copy.detail

    points.replaceChildren(
      ...report.points.map((point) => {
        const row = document.createElement('li')
        row.className = 'point'
        row.id = `point-${point.id}`
        const focused = Math.abs(point.alongM - setup.focusAlongM) < 0.03
        const badgeClass = focused ? 'focus' : point.inFocus ? 'sharp' : 'soft'
        const badgeText = focused ? 'Focus' : point.inFocus ? 'Sharp' : 'Soft'
        row.append(
          labeled('span', 'name', point.label),
          labeled('span', 'relation', relationText(point.axisM, setup.subjectDistanceM, unit)),
          labeled('span', 'dist', point.axisM > 0.05 ? formatDistance(point.axisM, unit) : '—'),
          labeled('span', `badge ${badgeClass}`, badgeText),
        )
        return row
      }),
    )

    const near = formatDistance(report.dof.nearM, unit)
    const far = formatDistance(report.dof.farM ?? Number.POSITIVE_INFINITY, unit)
    const depth =
      report.dof.totalM === null ? 'open to infinity' : `${formatDistance(report.dof.totalM, unit)} deep`
    dofLine.textContent = `Sharp from ${near} to ${far} · ${depth}`
    hyperLine.textContent = `Hyperfocal distance ${formatDistance(report.dof.hyperfocalM, unit)}`

    const caption = angleCaption(setup.angleDeg)
    angleReadout.textContent = `${angleName(setup.angleDeg)} · ${Math.round(setup.angleDeg)}°`
    angleCaptionEl.textContent = caption
    diagram.innerHTML = diagramSvg({
      angleDeg: setup.angleDeg,
      focusAlongM: setup.focusAlongM,
      points: report.points,
      caption,
    })
    setValue(angle, String(Math.round(setup.angleDeg)))
    for (const button of angleButtons) {
      button.classList.toggle('is-on', Number(button.dataset.angle) === Math.round(setup.angleDeg))
      button.setAttribute(
        'aria-pressed',
        Number(button.dataset.angle) === Math.round(setup.angleDeg) ? 'true' : 'false',
      )
    }

    const suggestTitle = suggestCard.querySelector('h2')
    if (report.allInFocus) {
      if (suggestTitle) suggestTitle.textContent = 'Nothing to change'
      suggestionsEl.replaceChildren(paragraph('All four points are already inside the sharp zone.'))
    } else {
      if (suggestTitle) suggestTitle.textContent = 'What would get all four sharp'
      suggestionsEl.replaceChildren(
        ...latestSuggestions.map((suggestion, index) => {
          const block = document.createElement('article')
          block.className = 'suggestion'
          const text = document.createElement('p')
          text.textContent = suggestion.text
          block.append(text)
          if (suggestion.button) {
            const button = document.createElement('button')
            button.type = 'button'
            button.dataset.suggestion = String(index)
            button.textContent = suggestion.button
            block.append(button)
          }
          return block
        }),
      )
    }

    setValue(distance, distanceField(setup.subjectDistanceM, unit))
    distance.step = unit === 'ft' ? '0.1' : '0.01'
    unitM.setAttribute('aria-pressed', unit === 'm' ? 'true' : 'false')
    unitFt.setAttribute('aria-pressed', unit === 'ft' ? 'true' : 'false')
    unitM.classList.toggle('is-on', unit === 'm')
    unitFt.classList.toggle('is-on', unit === 'ft')

    for (const input of document.querySelectorAll<HTMLInputElement>('input[name="focus"]')) {
      input.checked = input.value === setup.focusTarget
    }
    customFocus.hidden = setup.focusTarget !== 'custom'
    setValue(offset, String(setup.offsetFromEyeM))
    offsetLabel.textContent = formatOffsetFromEye(setup.offsetFromEyeM, unit)

    setValue(camera, state.cameraId)
    sensorFact.hidden = setup.isCustomCamera
    cocFact.hidden = setup.isCustomCamera
    customCamera.hidden = !setup.isCustomCamera
    sensorFact.textContent = `${setup.formatLabel} sensor · ${trimNumber(setup.sensorWidthMm)} × ${trimNumber(setup.sensorHeightMm)} mm`
    cocFact.textContent = `Circle of confusion ${formatCoc(setup.cocMm)} · diagonal ÷ 1500`
    setValue(sensorWidth, trimNumber(state.customWidthMm))
    setValue(sensorHeight, trimNumber(state.customHeightMm))
    setValue(coc, setup.cocMm.toFixed(4))

    setValue(lens, state.lensId)
    customLens.hidden = !setup.isCustomLens
    setValue(lensMin, trimNumber(state.customMinFocalMm))
    setValue(lensMax, trimNumber(state.customMaxFocalMm))
    setValue(lensAperture, trimNumber(state.customMaxAperture))

    focal.min = String(setup.minFocalMm)
    focal.max = String(setup.maxFocalMm)
    setValue(focal, String(Math.round(setup.focalLengthMm)))
    focalReadout.textContent = formatFocalLength(setup.focalLengthMm)
    focalMin.textContent = String(Math.round(setup.minFocalMm))
    focalMax.textContent = String(Math.round(setup.maxFocalMm))

    const stopIndex = Math.max(0, setup.allowedFNumbers.indexOf(setup.fNumber))
    aperture.max = String(Math.max(0, setup.allowedFNumbers.length - 1))
    setValue(aperture, String(stopIndex))
    apertureReadout.textContent = formatFStop(setup.fNumber)
    apertureWide.textContent = formatFStop(setup.allowedFNumbers[0] ?? setup.fNumber)
    apertureNarrow.textContent = formatFStop(
      setup.allowedFNumbers[setup.allowedFNumbers.length - 1] ?? setup.fNumber,
    )

    setValue(shutter, setup.shutter)
    setValue(iso, String(setup.iso))
    saveState(state)
  }

  angle.addEventListener('input', () => {
    state.angleDeg = Number(angle.value)
    publish()
  })
  for (const button of angleButtons) {
    button.addEventListener('click', () => {
      state.angleDeg = Number(button.dataset.angle)
      publish()
    })
  }

  suggestionsEl.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-suggestion]')
    if (!button) return
    const suggestion = latestSuggestions[Number(button.dataset.suggestion)]
    if (!suggestion) return
    if (suggestion.fNumber !== undefined) state.fNumber = suggestion.fNumber
    if (suggestion.subjectDistanceM !== undefined) state.subjectDistanceM = suggestion.subjectDistanceM
    if (suggestion.focusAlongM !== undefined) applyFocus(state, suggestion.focusAlongM)
    publish({ writeDistance: true })
  })

  distance.addEventListener('input', () => {
    const value = readNumber(distance.value)
    if (value === null) return
    state.subjectDistanceM = state.distanceUnit === 'ft' ? value * 0.3048 : value
    publish()
  })
  distance.addEventListener('blur', () => publish({ writeDistance: true }))

  unitM.addEventListener('click', () => {
    state.distanceUnit = 'm'
    publish({ writeDistance: true })
  })
  unitFt.addEventListener('click', () => {
    state.distanceUnit = 'ft'
    publish({ writeDistance: true })
  })

  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="focus"]')) {
    input.addEventListener('change', () => {
      if (!input.checked) return
      state.focusTarget = input.value as FocusTarget
      publish()
    })
  }
  offset.addEventListener('input', () => {
    state.offsetFromEyeM = Number(offset.value)
    publish()
  })

  camera.addEventListener('change', () => {
    if (camera.value === 'custom' && state.cameraId !== 'custom') {
      const previous = cameraById(state.cameraId)
      if (previous) {
        state.customWidthMm = previous.sensorWidthMm
        state.customHeightMm = previous.sensorHeightMm
        state.cocOverridden = false
      }
    }
    state.cameraId = camera.value
    publish()
  })
  sensorWidth.addEventListener('input', () => {
    const value = readNumber(sensorWidth.value)
    if (value === null) return
    state.customWidthMm = value
    state.cocOverridden = false
    publish()
  })
  sensorHeight.addEventListener('input', () => {
    const value = readNumber(sensorHeight.value)
    if (value === null) return
    state.customHeightMm = value
    state.cocOverridden = false
    publish()
  })
  coc.addEventListener('input', () => {
    const value = readNumber(coc.value)
    if (value === null) return
    state.customCocMm = value
    state.cocOverridden = true
    publish()
  })
  must<HTMLButtonElement>('#coc-reset').addEventListener('click', () => {
    state.cocOverridden = false
    publish()
  })

  lens.addEventListener('change', () => {
    if (lens.value === 'custom' && state.lensId !== 'custom') {
      const previous = lensById(state.lensId)
      if (previous) {
        state.customMinFocalMm = previous.minFocalMm
        state.customMaxFocalMm = previous.maxFocalMm
        state.customMaxAperture = previous.maxAperture
      }
    }
    state.lensId = lens.value
    publish()
  })
  lensMin.addEventListener('input', () => {
    const value = readNumber(lensMin.value)
    if (value === null) return
    state.customMinFocalMm = value
    publish()
  })
  lensMax.addEventListener('input', () => {
    const value = readNumber(lensMax.value)
    if (value === null) return
    state.customMaxFocalMm = value
    publish()
  })
  lensAperture.addEventListener('input', () => {
    const value = readNumber(lensAperture.value)
    if (value === null) return
    state.customMaxAperture = value
    publish()
  })

  focal.addEventListener('input', () => {
    state.focalLengthMm = Number(focal.value)
    publish()
  })
  aperture.addEventListener('input', () => {
    const setup = resolveSetup(state)
    const next = setup.allowedFNumbers[Number(aperture.value)]
    if (next === undefined) return
    state.fNumber = next
    publish()
  })
  shutter.addEventListener('change', () => {
    state.shutter = shutter.value
    publish()
  })
  iso.addEventListener('change', () => {
    state.iso = Number(iso.value)
    publish()
  })
  must<HTMLButtonElement>('#reset').addEventListener('click', () => {
    state = { ...DEFAULT_STATE }
    publish({ writeDistance: true })
  })

  publish({ writeDistance: true })
}

function applyFocus(state: AppState, alongM: number): void {
  if (Math.abs(alongM - EYE.alongM) < 0.03) {
    state.focusTarget = 'horseEye'
    return
  }
  if (Math.abs(alongM - RIDER.alongM) < 0.03) {
    state.focusTarget = 'rider'
    return
  }
  state.focusTarget = 'custom'
  state.offsetFromEyeM = alongM - EYE.alongM
}

function distanceField(meters: number, unit: AppState['distanceUnit']): string {
  const shown = unit === 'ft' ? metersToFeet(meters) : meters
  const digits = unit === 'ft' ? 1 : 2
  return trimNumber(Number(shown.toFixed(digits)))
}

function trimNumber(value: number): string {
  if (!Number.isFinite(value)) return ''
  return String(Number(value.toFixed(4)))
}

function readNumber(value: string): number | null {
  if (value.trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function setValue(element: HTMLInputElement | HTMLSelectElement, value: string): void {
  if (document.activeElement === element) return
  if (element.value !== value) element.value = value
}

function labeled(tag: 'span', className: string, text: string): HTMLElement {
  const element = document.createElement(tag)
  element.className = className
  element.textContent = text
  return element
}

function paragraph(text: string): HTMLParagraphElement {
  const element = document.createElement('p')
  element.className = 'quiet'
  element.textContent = text
  return element
}

function fillSelect(select: HTMLSelectElement, options: readonly { value: string; label: string }[]): void {
  for (const option of options) {
    const element = document.createElement('option')
    element.value = option.value
    element.textContent = option.label
    select.append(element)
  }
}

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}
