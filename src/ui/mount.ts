import { cameraById } from '../model/cameras.ts'
import { lensById } from '../model/lenses.ts'
import { bodiesFor, lensesFor, lensMakers, lensMounts, makersFor, type BodyKind } from '../model/catalog.ts'
import { DEFAULT_HORSE_SIZE, horizontalEyeToNoseM, landmark } from '../model/dimensions.ts'
import { poseFacing, poseWithAngle, poseWithDistance } from '../math/topdown.ts'
import { arenaById, clampHorseToArena, snapCameraToRail, type SceneMode } from '../math/arena.ts'
import { stanceForMode } from '../model/state.ts'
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
import { dofTable } from '../math/dofTable.ts'
import {
  GAITS,
  formatShutterSeconds,
  handheldShutterSeconds,
  maxShutterSeconds,
  shutterIsFastEnough,
} from '../math/shutter.ts'
import {
  lightingById,
  nearestIso,
  sceneEv100,
  suggestedIso,
  type LightingId,
  type ShadowId,
} from '../math/exposure.ts'
import { angleCaption, angleName, relationText, verdictCopy } from './copy.ts'
import { diagramSvg, horseContains, sceneFromSvg } from './diagram.ts'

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
  const cameraButton = must<HTMLButtonElement>('#camera-button')
  const cameraPanel = must<HTMLElement>('#camera-panel')
  const cameraKindRow = must<HTMLElement>('#camera-kind')
  const cameraMakers = must<HTMLElement>('#camera-makers')
  const cameraModels = must<HTMLElement>('#camera-models')
  const sensorFact = must<HTMLElement>('#sensor-fact')
  const cocFact = must<HTMLElement>('#coc-fact')
  const customCamera = must<HTMLElement>('#custom-camera')
  const sensorWidth = must<HTMLInputElement>('#sensor-width')
  const sensorHeight = must<HTMLInputElement>('#sensor-height')
  const coc = must<HTMLInputElement>('#coc')
  const lensButton = must<HTMLButtonElement>('#lens-button')
  const lensPanel = must<HTMLElement>('#lens-panel')
  const lensMountRow = must<HTMLElement>('#lens-mounts')
  const lensMakerRow = must<HTMLElement>('#lens-makers')
  const lensModels = must<HTMLElement>('#lens-models')
  const customLens = must<HTMLElement>('#custom-lens')
  const lensMin = must<HTMLInputElement>('#lens-min')
  const lensMax = must<HTMLInputElement>('#lens-max')
  const lensAperture = must<HTMLInputElement>('#lens-aperture')
  const focal = must<HTMLInputElement>('#focal')
  const focalInput = must<HTMLInputElement>('#focal-input')
  const focalReadout = must<HTMLElement>('#focal-readout')
  const faceAngle = must<HTMLInputElement>('#face-angle')
  const faceCaption = must<HTMLElement>('#face-caption')
  const faceButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-face]')]
  const focalMin = must<HTMLElement>('#focal-min')
  const focalMax = must<HTMLElement>('#focal-max')
  const aperture = must<HTMLInputElement>('#aperture')
  const apertureReadout = must<HTMLElement>('#aperture-readout')
  const apertureWide = must<HTMLElement>('#aperture-wide')
  const apertureNarrow = must<HTMLElement>('#aperture-narrow')
  const shutter = must<HTMLSelectElement>('#shutter')
  const iso = must<HTMLSelectElement>('#iso')
  const dofTableBody = must<HTMLTableSectionElement>('#dof-table tbody')
  const shutterTableBody = must<HTMLTableSectionElement>('#shutter-table tbody')
  const handheldRule = must<HTMLElement>('#handheld-rule')
  const isoSuggestion = must<HTMLElement>('#iso-suggestion')
  const isoDetail = must<HTMLElement>('#iso-detail')

  fillSelect(shutter, SHUTTER_SPEEDS.map((item) => ({ value: item.label, label: item.label })))
  fillSelect(iso, ISO_VALUES.map((item) => ({ value: String(item), label: String(item) })))

  const hind = landmark('hindquarters')
  offset.max = String(hind.alongM - EYE.alongM)

  let state = loadState()
  let latestSuggestions: Suggestion[] = []
  let cameraOpen = false
  let lensOpen = false
  let cameraKind: BodyKind = 'dslr'
  let cameraMaker = 'Nikon'
  let lensMount = 'Nikon F'
  let lensMaker = 'Nikon'

  const renderPickers = () => {
    const currentBody = cameraById(state.cameraId)
    const currentLens = lensById(state.lensId)
    cameraButton.textContent = currentBody?.label ?? 'Custom'
    lensButton.textContent = currentLens?.label ?? 'Custom lens'
    cameraButton.setAttribute('aria-expanded', cameraOpen ? 'true' : 'false')
    lensButton.setAttribute('aria-expanded', lensOpen ? 'true' : 'false')
    cameraPanel.hidden = !cameraOpen
    lensPanel.hidden = !lensOpen

    for (const button of cameraKindRow.querySelectorAll<HTMLButtonElement>('[data-kind]')) {
      const on = button.dataset.kind === cameraKind
      button.classList.toggle('is-on', on)
      button.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    const makers = makersFor(cameraKind)
    if (!makers.includes(cameraMaker)) cameraMaker = makers[0] ?? 'Nikon'
    cameraMakers.replaceChildren(
      ...makers.map((maker) => chip(maker, maker === cameraMaker, () => {
        cameraMaker = maker
        renderPickers()
      })),
    )
    cameraModels.replaceChildren(
      ...bodiesFor(cameraKind, cameraMaker).map((item) =>
        chip(item.model, item.id === state.cameraId, () => chooseCamera(item.id)),
      ),
    )

    const mounts = lensMounts()
    if (!mounts.includes(lensMount)) lensMount = mounts[0] ?? 'Nikon F'
    lensMountRow.replaceChildren(
      ...mounts.map((mount) => chip(mount, mount === lensMount, () => {
        lensMount = mount
        const nextMakers = lensMakers(lensMount)
        lensMaker = nextMakers[0] ?? lensMaker
        renderPickers()
      })),
    )
    const makersForMount = lensMakers(lensMount)
    if (!makersForMount.includes(lensMaker)) lensMaker = makersForMount[0] ?? lensMaker
    lensMakerRow.replaceChildren(
      ...makersForMount.map((maker) => chip(maker, maker === lensMaker, () => {
        lensMaker = maker
        renderPickers()
      })),
    )
    lensModels.replaceChildren(
      ...lensesFor(lensMount, lensMaker).map((item) =>
        chip(item.label, item.id === state.lensId, () => chooseLens(item.id)),
      ),
    )
  }

  const publish = (_options?: { writeDistance?: boolean }) => {
    const setup = resolveSetup(state)
    state = {
      ...state,
      focalLengthMm: setup.focalLengthMm,
      fNumber: setup.fNumber,
      angleDeg: setup.angleDeg,
      faceAngleFromVerticalDeg: setup.faceAngleFromVerticalDeg,
      focusXM: setup.focusXM,
      focusYM: setup.focusYM,
      headingDeg: setup.headingDeg,
      bodyLengthM: setup.horseSize.bodyLengthM,
      riderSetbackM: setup.horseSize.riderSetbackM,
      sceneMode: setup.sceneMode,
      cameraXM: setup.cameraXM,
      cameraYM: setup.cameraYM,
      horseXM: setup.horseXM,
      horseYM: setup.horseYM,
      offsetFromEyeM: setup.offsetFromEyeM,
      shutter: setup.shutter,
      iso: setup.iso,
      subjectDistanceM: setup.subjectDistanceM,
      lighting: setup.lighting,
      shadows: setup.shadows,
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
      focusXM: setup.focusXM,
      focusYM: setup.focusYM,
      headingDeg: setup.headingDeg,
      nearM: report.dof.nearM,
      farM: report.dof.farM,
      unit,
      bodyLengthM: setup.horseSize.bodyLengthM,
      riderAlongM: landmark('rider', setup.points).alongM,
      sceneMode: setup.sceneMode,
      cameraXM: setup.cameraXM,
      cameraYM: setup.cameraYM,
      horseXM: setup.horseXM,
      horseYM: setup.horseYM,
    })
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-scene]')) {
      const on = button.dataset.scene === setup.sceneMode
      button.classList.toggle('is-on', on)
      button.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    const bodyLength = document.querySelector<HTMLInputElement>('#body-length')
    const riderSetback = document.querySelector<HTMLInputElement>('#rider-setback')
    if (bodyLength) setValue(bodyLength, setup.horseSize.bodyLengthM.toFixed(2))
    if (riderSetback) setValue(riderSetback, setup.horseSize.riderSetbackM.toFixed(2))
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
    const nose = landmark('nose', setup.points)
    offset.min = String(nose.alongM - landmark('horseEye', setup.points).alongM)
    setValue(offset, String(setup.offsetFromEyeM))
    offsetLabel.textContent = formatOffsetFromEye(setup.offsetFromEyeM, unit)

    renderPickers()
    sensorFact.hidden = setup.isCustomCamera
    cocFact.hidden = setup.isCustomCamera
    customCamera.hidden = !setup.isCustomCamera
    sensorFact.textContent = `${setup.formatLabel} sensor · ${trimNumber(setup.sensorWidthMm)} × ${trimNumber(setup.sensorHeightMm)} mm`
    cocFact.textContent = `Circle of confusion ${formatCoc(setup.cocMm)} · diagonal ÷ 1500`
    setValue(sensorWidth, trimNumber(state.customWidthMm))
    setValue(sensorHeight, trimNumber(state.customHeightMm))
    setValue(coc, setup.cocMm.toFixed(4))

    customLens.hidden = !setup.isCustomLens
    setValue(lensMin, trimNumber(state.customMinFocalMm))
    setValue(lensMax, trimNumber(state.customMaxFocalMm))
    setValue(lensAperture, trimNumber(state.customMaxAperture))

    const prime = setup.minFocalMm === setup.maxFocalMm
    focal.min = String(setup.minFocalMm)
    focal.max = String(setup.maxFocalMm)
    focal.disabled = prime
    setValue(focal, String(Math.round(setup.focalLengthMm)))
    focalInput.min = String(setup.minFocalMm)
    focalInput.max = String(setup.maxFocalMm)
    focalInput.disabled = prime
    setValue(focalInput, String(Math.round(setup.focalLengthMm)))
    focalReadout.textContent = formatFocalLength(setup.focalLengthMm)
    focalMin.textContent = String(Math.round(setup.minFocalMm))
    focalMax.textContent = String(Math.round(setup.maxFocalMm))

    setValue(faceAngle, String(Math.round(setup.faceAngleFromVerticalDeg)))
    for (const button of faceButtons) {
      const on = Number(button.dataset.face) === Math.round(setup.faceAngleFromVerticalDeg)
      button.classList.toggle('is-on', on)
      button.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    const gapM = horizontalEyeToNoseM(setup.faceAngleFromVerticalDeg, setup.horseSize)
    faceCaption.textContent = `Face ${Math.round(setup.faceAngleFromVerticalDeg)}° from vertical. The nose sits ${formatDistance(gapM, unit)} ahead of the eye.`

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
    renderDofTable(setup, unit)
    renderShutterTable(setup)
    renderLighting(setup)
    saveState(state)
  }

  const renderDofTable = (setup: ReturnType<typeof resolveSetup>, unit: AppState['distanceUnit']) => {
    const rows = dofTable({
      focalLengthMm: setup.focalLengthMm,
      cocMm: setup.cocMm,
      subjectDistanceM: setup.subjectDistanceM,
      angleDeg: setup.angleDeg,
      focusAlongM: setup.focusAlongM,
      focusHeightM: setup.focusHeightM,
      points: setup.points,
      maxAperture: setup.maxAperture,
      currentFNumber: setup.fNumber,
    })
    dofTableBody.replaceChildren(
      ...rows.map((row) => {
        const tr = document.createElement('tr')
        tr.dataset.fstop = String(row.fNumber)
        tr.classList.toggle('is-current', row.current)
        tr.tabIndex = 0
        tr.setAttribute('role', 'button')
        tr.setAttribute('aria-pressed', row.current ? 'true' : 'false')
        const depth = row.totalM === null ? '∞' : formatDistance(row.totalM, unit)
        tr.append(
          cell(formatFStop(row.fNumber)),
          cell(formatDistance(row.nearM, unit)),
          cell(formatDistance(row.farM ?? Number.POSITIVE_INFINITY, unit)),
          cell(depth),
          cell(row.allSharp ? 'Sharp' : 'Soft', row.allSharp ? 'ok' : 'soft'),
        )
        return tr
      }),
    )
  }

  const renderShutterTable = (setup: ReturnType<typeof resolveSetup>) => {
    const current = SHUTTER_SPEEDS.find((item) => item.label === setup.shutter)?.seconds ?? 1 / 1000
    const handheld = handheldShutterSeconds(setup.focalLengthMm)
    handheldRule.textContent = `Handheld rule: stay at ${formatShutterSeconds(handheld)} or faster for ${formatFocalLength(setup.focalLengthMm)}. Current shutter ${setup.shutter}.`
    shutterTableBody.replaceChildren(
      ...GAITS.map((gait) => {
        const required = maxShutterSeconds({
          focalLengthMm: setup.focalLengthMm,
          subjectDistanceM: setup.subjectDistanceM,
          angleDeg: setup.angleDeg,
          cocMm: setup.cocMm,
          gaitSpeedMps: gait.speedMps,
        })
        const ok = shutterIsFastEnough(current, required)
        const tr = document.createElement('tr')
        tr.append(
          cell(gait.label),
          cell(gait.speedMps === 0 ? '0 m/s' : `${gait.speedMps.toFixed(1)} m/s`),
          cell(formatShutterSeconds(required)),
          cell(ok ? 'OK' : 'Too slow', ok ? 'ok' : 'slow'),
        )
        return tr
      }),
    )
  }

  const renderLighting = (setup: ReturnType<typeof resolveSetup>) => {
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-lighting]')) {
      const on = button.dataset.lighting === setup.lighting
      button.classList.toggle('is-on', on)
      button.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-shadow]')) {
      const on = button.dataset.shadow === setup.shadows
      button.classList.toggle('is-on', on)
      button.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    const seconds = SHUTTER_SPEEDS.find((item) => item.label === setup.shutter)?.seconds ?? 1 / 1000
    const ideal = suggestedIso({
      lighting: setup.lighting,
      shadows: setup.shadows,
      fNumber: setup.fNumber,
      shutterSeconds: seconds,
    })
    const nearest = nearestIso(ideal, ISO_VALUES)
    const light = lightingById(setup.lighting)
    const ev = sceneEv100(setup.lighting, setup.shadows)
    isoSuggestion.textContent = `Start at ISO ${nearest}`
    isoDetail.textContent = `${light.label}, EV ${ev.toFixed(1)} at ISO 100. Ideal ISO about ${Math.round(ideal)} for ${formatFStop(setup.fNumber)} and ${setup.shutter}. Estimate, check your meter.`
  }

  angle.addEventListener('input', () => {
    const pose = poseWithAngle(horsePose(state), Number(angle.value))
    state.headingDeg = pose.headingDeg
    state.angleDeg = Number(angle.value)
    publish()
  })
  for (const button of angleButtons) {
    button.addEventListener('click', () => {
      const pose = poseWithAngle(horsePose(state), Number(button.dataset.angle))
      state.headingDeg = pose.headingDeg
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
    if (suggestion.subjectDistanceM !== undefined) applyDistance(state, suggestion.subjectDistanceM)
    if (suggestion.focusAlongM !== undefined) applyFocus(state, suggestion.focusAlongM)
    publish({ writeDistance: true })
  })

  distance.addEventListener('input', () => {
    const value = readNumber(distance.value)
    if (value === null) return
    state.subjectDistanceM = state.distanceUnit === 'ft' ? value * 0.3048 : value
    applyDistance(state, state.subjectDistanceM)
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

  const chooseCamera = (id: string) => {
    if (id === 'custom' && state.cameraId !== 'custom') {
      const previous = cameraById(state.cameraId)
      if (previous && previous.kind !== 'custom') {
        state.customWidthMm = previous.sensorWidthMm
        state.customHeightMm = previous.sensorHeightMm
        state.cocOverridden = false
      }
    }
    state.cameraId = id
    const chosen = cameraById(id)
    if (chosen && chosen.kind !== 'custom') {
      cameraKind = chosen.kind
      cameraMaker = chosen.maker
      const matched = lensById(state.lensId)
      if (chosen.mount !== 'Fixed lens' && matched && matched.mount !== chosen.mount && matched.id !== 'custom') {
        lensMount = chosen.mount
        const makers = lensMakers(chosen.mount)
        lensMaker = makers[0] ?? lensMaker
      }
    }
    cameraOpen = id !== 'custom' ? cameraOpen : false
    publish()
  }

  const chooseLens = (id: string) => {
    if (id === 'custom' && state.lensId !== 'custom') {
      const previous = lensById(state.lensId)
      if (previous && previous.id !== 'custom') {
        state.customMinFocalMm = previous.minFocalMm
        state.customMaxFocalMm = previous.maxFocalMm
        state.customMaxAperture = previous.maxAperture
      }
    }
    state.lensId = id
    const chosen = lensById(id)
    if (chosen && chosen.id !== 'custom') {
      lensMount = chosen.mount
      lensMaker = chosen.maker
    }
    if (id === 'custom') lensOpen = false
    publish()
  }

  cameraButton.addEventListener('click', () => {
    cameraOpen = !cameraOpen
    if (cameraOpen) {
      const current = cameraById(state.cameraId)
      if (current && current.kind !== 'custom') {
        cameraKind = current.kind
        cameraMaker = current.maker
      }
    }
    renderPickers()
  })
  cameraKindRow.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-kind]')
    if (!button?.dataset.kind) return
    cameraKind = button.dataset.kind === 'mirrorless' ? 'mirrorless' : 'dslr'
    renderPickers()
  })
  must<HTMLButtonElement>('#camera-custom').addEventListener('click', () => chooseCamera('custom'))
  must<HTMLButtonElement>('#lens-custom').addEventListener('click', () => chooseLens('custom'))
  lensButton.addEventListener('click', () => {
    lensOpen = !lensOpen
    if (lensOpen) {
      const current = lensById(state.lensId)
      if (current && current.id !== 'custom') {
        lensMount = current.mount
        lensMaker = current.maker
      }
    }
    renderPickers()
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
  const applyTypedFocal = () => {
    const value = readNumber(focalInput.value)
    if (value === null) return
    state.focalLengthMm = value
    publish()
  }
  focalInput.addEventListener('input', applyTypedFocal)
  focalInput.addEventListener('change', applyTypedFocal)
  faceAngle.addEventListener('input', () => {
    state.faceAngleFromVerticalDeg = Number(faceAngle.value)
    publish()
  })
  for (const button of faceButtons) {
    button.addEventListener('click', () => {
      state.faceAngleFromVerticalDeg = Number(button.dataset.face)
      publish()
    })
  }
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
  dofTableBody.addEventListener('click', (event) => {
    const row = (event.target as HTMLElement | null)?.closest<HTMLTableRowElement>('tr[data-fstop]')
    if (!row?.dataset.fstop) return
    state.fNumber = Number(row.dataset.fstop)
    publish()
  })
  dofTableBody.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const row = (event.target as HTMLElement | null)?.closest<HTMLTableRowElement>('tr[data-fstop]')
    if (!row?.dataset.fstop) return
    event.preventDefault()
    state.fNumber = Number(row.dataset.fstop)
    publish()
  })
  must<HTMLElement>('#lighting-choices').addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-lighting]')
    if (!button?.dataset.lighting) return
    state.lighting = button.dataset.lighting as LightingId
    publish()
  })
  must<HTMLElement>('#shadow-choices').addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-shadow]')
    if (!button?.dataset.shadow) return
    state.shadows = button.dataset.shadow as ShadowId
    publish()
  })
  const bodyLength = must<HTMLInputElement>('#body-length')
  const riderSetback = must<HTMLInputElement>('#rider-setback')
  bodyLength.addEventListener('input', () => {
    const value = readNumber(bodyLength.value)
    if (value === null) return
    state.bodyLengthM = value
    publish()
  })
  riderSetback.addEventListener('input', () => {
    const value = readNumber(riderSetback.value)
    if (value === null) return
    state.riderSetbackM = value
    publish()
  })
  must<HTMLButtonElement>('#size-reset').addEventListener('click', () => {
    state.bodyLengthM = DEFAULT_HORSE_SIZE.bodyLengthM
    state.riderSetbackM = DEFAULT_HORSE_SIZE.riderSetbackM
    publish()
  })

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-scene]')) {
    button.addEventListener('click', () => {
      const mode = button.dataset.scene as SceneMode
      state = { ...state, ...stanceForMode(mode) }
      publish({ writeDistance: true })
    })
  }

  let drag: 'horse' | 'turn' | 'camera' | null = null
  let grabDX = 0
  let grabDY = 0
  diagram.addEventListener('pointerdown', (event) => {
    const svg = diagram.querySelector('svg')
    if (!svg) return
    const world = sceneFromSvg(svg, event.clientX, event.clientY)
    if (!world) return
    const target = event.target as Element | null
    const turn = target?.closest('[data-drag="turn"]')
    const cameraHit = target?.closest('[data-drag="camera"]')
    if (turn) drag = 'turn'
    else if (state.sceneMode !== 'field' && cameraHit) drag = 'camera'
    else if (horseContains(horsePose(state), world) || target?.closest('[data-drag="horse"]')) drag = 'horse'
    else return
    const focus = horsePose(state)
    grabDX = focus.focusXM - world.x
    grabDY = focus.focusYM - world.y
    diagram.setPointerCapture(event.pointerId)
    event.preventDefault()
  })
  diagram.addEventListener('pointermove', (event) => {
    if (!drag) return
    const svg = diagram.querySelector('svg')
    if (!svg) return
    const world = sceneFromSvg(svg, event.clientX, event.clientY)
    if (!world) return
    if (drag === 'camera' && state.sceneMode !== 'field') {
      const snapped = snapCameraToRail(world.x, world.y, arenaById(state.sceneMode))
      state.cameraXM = snapped.x
      state.cameraYM = snapped.y
    } else if (drag === 'horse') {
      if (state.sceneMode === 'field') {
        state.focusXM = world.x + grabDX
        state.focusYM = world.y + grabDY
      } else {
        const horse = clampHorseToArena(world.x + grabDX, world.y + grabDY, arenaById(state.sceneMode))
        state.horseXM = horse.x
        state.horseYM = horse.y
      }
    } else {
      const pose = poseFacing(horsePose(state), world)
      state.headingDeg = pose.headingDeg
    }
    publish()
  })
  const endDrag = () => {
    drag = null
  }
  diagram.addEventListener('pointerup', endDrag)
  diagram.addEventListener('pointercancel', endDrag)

  must<HTMLButtonElement>('#reset').addEventListener('click', () => {
    state = { ...DEFAULT_STATE }
    publish({ writeDistance: true })
  })

  publish({ writeDistance: true })
}

function horsePose(state: AppState): { focusXM: number; focusYM: number; headingDeg: number } {
  if (state.sceneMode === 'field') {
    return { focusXM: state.focusXM, focusYM: state.focusYM, headingDeg: state.headingDeg }
  }
  return {
    focusXM: state.horseXM - state.cameraXM,
    focusYM: state.horseYM - state.cameraYM,
    headingDeg: state.headingDeg,
  }
}

function applyDistance(state: AppState, meters: number): void {
  if (state.sceneMode === 'field') {
    const pose = poseWithDistance(state, meters)
    state.focusXM = pose.focusXM
    state.focusYM = pose.focusYM
    return
  }
  const dx = state.horseXM - state.cameraXM
  const dy = state.horseYM - state.cameraYM
  const dist = Math.hypot(dx, dy) || 1
  const horse = clampHorseToArena(
    state.cameraXM + (dx / dist) * meters,
    state.cameraYM + (dy / dist) * meters,
    arenaById(state.sceneMode),
  )
  state.horseXM = horse.x
  state.horseYM = horse.y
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

function cell(text: string, className?: string): HTMLTableCellElement {
  const td = document.createElement('td')
  td.textContent = text
  if (className) td.className = className
  return td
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

function chip(label: string, on: boolean, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.classList.toggle('is-on', on)
  button.setAttribute('aria-pressed', on ? 'true' : 'false')
  button.addEventListener('click', onClick)
  return button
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
