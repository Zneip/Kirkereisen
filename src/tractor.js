import { steerTractor, steerAssistedPlough, ploughMap } from './plough-camera.js'
import { farmDrive } from './farms.js'
import { fieldView } from './farm-view.js'

export function tractorJob(library, pack, ui, finish) {
  const { $, cue } = ui
  const panel = $('farm'),
    pad = $('farmPad'),
    stick = $('farmStick')
  const trial = typeof PLOUGH_TRIAL !== 'undefined' && PLOUGH_TRIAL
  let map = null
  const keys = new Set()
  let drive,
    view,
    finger,
    near = false,
    dirty = false,
    elapsed = 0,
    lastSound = 0,
    ready = 0
  const arrows = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd']
  function stop() {
    keys.clear()
    finger = null
    stick.hidden = true
  }
  function close(save) {
    if (!drive) return
    stop()
    view.dispose()
    map = null
    drive = view = null
    panel.close()
    ui.release()
    if (save) pack.save()
  }
  function pause() {
    if (!drive || ready) return
    close(true)
    ui.note('Trykk på traktoren for å kjøre videre.')
  }
  function pointer(e) {
    if (finger?.id !== e.pointerId) return
    const x = e.clientX - finger.x,
      z = e.clientY - finger.y
    const length = Math.max(36, Math.hypot(x, z))
    finger.dx = x / length
    finger.dz = z / length
    $('farmKnob').style.transform = 'translate(' + finger.dx * 31 + 'px,' + finger.dz * 31 + 'px)'
  }
  pad.onpointerdown = (e) => {
    if (finger && e.isPrimary) stop()
    if (!drive || finger || e.button !== 0) return
    e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY }
    stick.hidden = false
    stick.style.left = e.clientX + 'px'
    stick.style.top = e.clientY + 'px'
    pointer(e)
  }
  pad.onpointermove = pointer
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (finger?.id === e.pointerId) stop()
      }
  pad.addEventListener('touchend', (e) => {
    if (!e.touches.length) stop()
  })
  pad.addEventListener('touchcancel', stop)
  pad.oncontextmenu = (e) => e.preventDefault()
  panel.onkeydown = (e) => {
    const key = e.key.toLowerCase()
    if (arrows.includes(key)) {
      e.preventDefault()
      keys.add(key)
    }
  }
  panel.onkeyup = (e) => keys.delete(e.key.toLowerCase())
  panel.oncancel = (e) => {
    e.preventDefault()
    pause()
  }
  $('farmClose').onclick = pause
  function zoom(value) {
    near = value
    $('farmZoom').textContent = value ? (map ? 'Lenger unna' : 'Hele jordet') : 'Nærmere'
  }
  $('farmZoom').onclick = () => zoom(!near)
  function display() {
    const { job, done, row } = drive
    const hay = job.id === 'rundball'
    const percent = Math.floor((100 * done.size) / job.total)
    $('farmBar').value = percent
    $('farmCount').textContent = hay ? done.size + ' / ' + job.total : percent + ' %'
    $('farmHint').textContent = ready
      ? 'Ferdig!'
      : view.parked !== undefined && done.size === job.total
        ? 'Kjør tilbake til den blå P-en'
        : hay
          ? drive.full()
            ? 'Kjør til det gule feltet ved låven'
            : 'På hengeren · ' + row.load.length + ' / 2'
          : job.total - done.size <= 8
            ? (map ? 'Se på kartet · ' : 'Følg pila · ') + (job.total - done.size) + ' igjen'
            : job.hint
  }
  function start(job, row) {
    if (drive) return
    ui.release()
    stop()
    zoom(false)
    const field = ui.fields?.[job.id]
    const follow = !!field || (trial && job.id === 'plog')
    drive = farmDrive(
      job,
      row,
      field ? 0 : pack.s.daily[job.id]?.run?.day,
      field ? steerTractor : follow ? steerAssistedPlough : undefined,
    )
    $('ploughMap').hidden = !follow
    $('farmClose').textContent = field ? 'Gå ut' : 'Ta pause'
    if (follow) map = ploughMap($('ploughMap'), drive)
    view = field ? field.mount(drive, job.mark) : fieldView(library, drive, follow)
    elapsed = lastSound = ready = 0
    dirty = false
    $('farmTitle').textContent = job.name
    $('farmHelp').textContent = follow
      ? ui.touch
        ? 'Opp for fart · Sving til siden · Ned for revers'
        : 'Dra eller bruk piltastene · Ned for revers'
      : ui.touch
        ? 'Dra i retningen du vil kjøre'
        : 'Dra for å styre eller bruk WASD / piltaster'
    $('farmHelp').hidden = false
    display()
    panel.showModal()
  }
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  function frame(dt, w, h, renderer) {
    if (!drive) return
    elapsed += dt
    if (finger && !pad.hasPointerCapture(finger.id)) stop()
    const dx = finger?.dx ?? key('d', 'arrowright') - key('a', 'arrowleft')
    const dz = finger?.dz ?? key('s', 'arrowdown') - key('w', 'arrowup')
    const event = !ready && drive.step(dt * (view.timeScale ?? 1), dx, dz)
    if (event) {
      view.refresh()
      dirty = true
      if (event !== 'crop' || elapsed - lastSound > 0.72) {
        cue(event === 'unload' ? 'site' : 'fruit')
        lastSound = elapsed
      }
    }
    if (dirty && elapsed > 2) {
      pack.save()
      dirty = false
      elapsed = lastSound = 0
    }
    if (!ready && drive.done.size === drive.job.total && view.parked !== false) {
      ready = 0.7
      stop()
      cue('milestone')
    }
    if (Math.abs(drive.tractor.roll) > (map ? 7 : 2)) $('farmHelp').hidden = true
    map?.()
    if (event || ready) display()
    view.draw(renderer, w, h, dt, near)
    if (ready && (ready -= dt) <= 0) {
      const { job, row } = drive
      close(false)
      row.stage = 'finished'
      finish(job)
    }
  }
  return {
    start,
    frame,
    stop,
    reset: () => close(false),
    get open() {
      return !!drive
    },
    get rpm() {
      return drive ? 0.64 + 0.094 * Math.abs(drive.tractor.speed) : 0
    },
  }
}
