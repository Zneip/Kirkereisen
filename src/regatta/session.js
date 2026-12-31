import * as T from 'three'
import { runTime } from '../runs.js'
import { markers, wakes, yacht } from './model.js'
import { base, boarding, harbors, knownPort } from './harbors.js'
import { atStartLine, castOff, distanceTo, sail } from './cruise.js'
import { chart, progress } from './chart.js'
import { jetties } from './piers.js'
import { sailLook } from './look.js'
import {
  advance,
  bearing,
  berth,
  clamp,
  course,
  finished,
  gates,
  launch,
  names,
  pilot,
  place,
  range,
  step,
  target,
  trim,
  wrap,
} from './race.js'

const windText = (n) => n.toFixed(1).replace('.', ',')
const degrees = (angle) => (angle * 180) / Math.PI
const setPoint = (el, x, z, angle = 0) =>
  el.setAttribute('transform', 'translate(' + x + ' ' + z + ') rotate(' + degrees(angle) + ')')

const raceClass = b => b.usedAuto || b.auto ? 'Autoseil' : 'Manuell'

export function regatta({ $, scene, explorer, pack, sound, clock, blocked, enter, leave, draw }) {
  const camera = new T.PerspectiveCamera(52, 1, 0.06, 144)
  const fleet = [yacht(0, explorer)]
  const icon = fleet[0].root.clone()
  icon.rotation.y = 1.14
  const mark = markers(scene)
  const showPiers = jetties(scene, fleet[0].mooring())
  fleet[0].root.visible = false
  scene.add(fleet[0].root)
  const helm = $('sailHelm'),
    stick = $('sailStick'),
    sheet = $('sailSheet')
  const keys = new Set()
  let mode = null,
    boats,
    finger,
    yaw,
    time = 0,
    delay = 0,
    lag = 0,
    message = '',
    until = 0
  let lastWidth, lastHeight, foam, cruise, origin
  const look = sailLook($, () => mode === 'race')
  const text = (id, s) => {
    if ($(id).textContent !== s) $(id).textContent = s
  }
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches
  const steering = touch ? 'Styr på venstre side.' : 'Styr med ← → eller A og D.'
  const view = touch ? 'Dra på høyre side for å se deg rundt.' : 'Se deg rundt med musa eller IJKL. Trykk C for å se fram.'
  const help = steering + ' Følg den gule pila mellom flaggene.'
  $('sailRoute').setAttribute('d', 'M' + course.map((p) => p.join(' ')).join('L') + 'Z')

  function center() {
    finger = null
    stick.style.left = stick.style.top = ''
    $('sailKnob').style.transform = ''
    helm.setAttribute('aria-valuenow', '0')
  }
  function screen(next) {
    keys.clear()
    center()
    look.stop()
    if (next !== 'intro' && next !== 'race') sound.sail(null)
    mode = next
    $('regatta').hidden = !mode
    $('sailIntro').hidden = mode !== 'intro'
    $('sailHud').hidden = mode !== 'race'
    $('sailAtlas').hidden = mode !== 'chart'
    $('sailChart').hidden = !!cruise
    $('sailOpenMap').hidden = !cruise
    $('sailChoose').hidden = !cruise
    $('sailRestart').hidden = !!cruise
    $('sailBack').textContent = cruise || origin !== base ? 'Tilbake til ' + origin.name : 'Til kaia'
    $('sailHeading').hidden = false
    $('sailLand').hidden = true
    $('sailArrow').style.display = ''
    $('sailVeil').hidden = mode !== 'pause' && mode !== 'finish'
    $('sailResume').hidden = mode !== 'pause'
    $('sailFinishRanks').hidden = mode !== 'finish'
    lastWidth = 0
  }
  function start() {
    if (blocked()) return
    look.reset(true)
    const approach = cruise?.toStart ? boats[0] : null
    cruise = null
    while (fleet.length < names.length) {
      const model = yacht(fleet.length, explorer)
      scene.add(model.root)
      fleet.push(model)
    }
    boats = names.map((_, id) => launch(id, clock.time))
    // Start a fresh manual race even if Auto brought us to the flags.
    if (approach && !approach.auto) boats[0].sail = approach.sail
    delay = 3
    lag = 0
    message = approach?.auto ? 'Auto slått av · Manuell start' : 'På startlinja · Ytterøy rundt'
    until = approach ? 0.6 : 0
    yaw = boats[0].angle
    screen('race')
  }
  function discover(port) {
    if (knownPort(port, pack.s.harbors)) return ''
    pack.s.harbors.push(port.id)
    pack.save()
    const all = pack.s.harbors.length === harbors.length - 1
    return (all ? 'Alle bryggene funnet!' : 'Ny brygge') + ' · ' + port.name + ' · ' + progress(pack.s.harbors)
  }
  function depart(toStart) {
    if (mode !== 'intro' || blocked()) return
    look.reset(true)
    boats = [castOff(origin, clock.time)]
    yaw = boats[0].angle
    const fresh = discover(origin)
    cruise = chart($, origin, pack.s.harbors, resume, toStart)
    delay = lag = 0
    message = toStart ? 'Følg pila til start · Ingen tidtaking' : fresh || 'Velg en brygge på sjøkartet'
    until = 4
    for (const m of fleet) m.root.visible = false
    screen('race')
  }
  function openChart() {
    if (!cruise || mode !== 'race' || blocked()) return
    screen('chart')
    cruise.open(boats[0])
  }
  function dockHere() {
    if (!cruise || mode !== 'race' || blocked()) return
    const p = cruise.destination(boats[0])
    if (!p) return
    const fresh = discover(p)
    sound.cue('dock')
    close(p, fresh || 'I land ved ' + p.name)
  }
  function pause() {
    if (mode !== 'race') return
    screen('pause')
    const trip = cruise?.toStart ? 'Til regattastart' : 'Fri seiling'
    text('sailStage', cruise ? trip + ' · Fra ' + origin.name : 'Ytterøy rundt · ' + raceClass(boats[0]))
    text('sailTitle', 'Pause')
    text(
      'sailResult',
      cruise?.toStart ? 'Seil mellom flaggene ved Ytterøy. Auto slås av ved startlinja. Bare seilingen etter nedtellingen teller på topplista.' :
      cruise ? steering + ' ' + view + '\nVelg en brygge på kartet eller seil hvor du vil. Trykk «Legg til» for å gå i land.' :
        help + ' ' + view +
        '\nGul trekant viser hvor vinden kommer fra. Kryss i motvind. Juster seilet med skyveren eller W og S.',
    )
  }
  function resume() {
    if ((mode !== 'pause' && mode !== 'chart') || blocked()) return
    if (mode === 'chart') until = 0
    if (!cruise) delay = Math.max(1.3, delay)
    screen('race')
  }
  function finish() {
    screen('finish')
    const b = boats[0],
      cs = Math.round(b.seconds * 100)
    const key = b.usedAuto ? 'regatta' : 'regattaManual'
    const best = !pack.s[key] || cs < pack.s[key]
    if (best) {
      pack.s[key] = cs
      pack.save()
    }
    sound.cue('dock')
    text('sailStage', raceClass(b) + ' · ' + place(boats) + '. plass · ' + gates.length + ' av ' + gates.length + ' porter')
    text('sailTitle', runTime(cs))
    text(
      'sailResult',
      (best ? 'Ny personlig rekord!' : 'Personlig rekord  ' + runTime(pack.s[key])) +
        '\n' +
        boats
          .slice(1)
          .map(
            (r) => names[r.id] + '  ' + (finished(r) ? runTime(Math.round(r.seconds * 100)) : 'på fjorden'),
          )
          .join('   ·   '),
    )
  }
  function close(port, message) {
    if (!mode) return
    cruise = null
    screen(null)
    for (const m of fleet) m.root.visible = false
    foam([])
    mark(...berth, time)
    leave(port, message)
  }
  const action = {
    model: 'Yacht',
    figure: icon,
    speaker: berth,
    text: 'Ytterøy rundt',
    detail: 'Regatta eller fri seiling · E',
    run(port = base, preview = false) {
      if (mode || blocked()) return
      enter()
      foam ??= wakes(scene)
      origin = port
      const away = origin !== base
      boats = [away ? castOff(origin, clock.time) : launch(0, clock.time)]
      boats[0].boom = -0.82
      text('sailStart', away ? 'Seil regatta' : 'Start regatta')
      text('sailHeadline', preview ? 'Fri seiling' : 'Ytterøy rundt')
      text('sailSubtitle', away
        ? 'Fra ' + origin.name + ' · ' + Math.round(distanceTo(boats[0], course[0])) + ' m til start'
        : preview ? 'Fra Ytterøy · 8 nye brygger' : '15 porter · 3 båter · 1 runde')
      const tip = away ? 'Følg pila til Ytterøy. Du kan bruke Auto fram til startlinja. Der slås Auto av.' :
        steering + ' Dra seilet til det gule merket. Bruker du Auto etter startsignalet, teller runden i Autoseil.'
      text('sailTips', preview ? steering + ' ' + view + ' Trykk «Legg til» nær brygga.' : tip)
      text('sailPortCount', progress(pack.s.harbors) + ' brygger')
      const records = []
      if (pack.s.regattaManual) records.push('Manuell ' + runTime(pack.s.regattaManual))
      if (pack.s.regatta) records.push('Autoseil ' + runTime(pack.s.regatta))
      text('sailBest', preview ? 'Prøvetur · Lagres ikke' : records.join(' · ') || 'Du starter med manuelt seil')
      screen('intro')
    },
  }
  $('sailStart').onclick = () => {
    if (mode !== 'intro') return
    if (origin === base) start()
    else depart(true)
  }
  $('sailRestart').onclick = () => {
    if (!cruise && (mode === 'pause' || mode === 'finish')) start()
  }
  $('sailFree').onclick = () => depart(false)
  $('sailChoose').onclick = $('sailOpenMap').onclick = openChart
  $('sailMapClose').onclick = resume
  $('sailLand').onclick = dockHere
  $('sailPause').onclick = pause
  $('sailResume').onclick = resume
  $('sailExit').onclick = $('sailBack').onclick = () => close()
  $('sailLeaderboard').onclick = () => pack.board.openRegatta()
  $('sailFinishRanks').onclick = () => pack.board.openRegatta(boats[0].usedAuto)
  function recordAuto(b) {
    if (!b.auto || b.usedAuto) return
    b.usedAuto = true
    b.autoNoticeUntil = b.seconds + 4
  }
  $('sailAuto').onclick = () => {
    if (mode !== 'race') return
    const b = boats[0]
    b.auto = !b.auto
    // A tap between frames counts once the gun has gone, including on resume.
    if (!cruise && (!delay || b.seconds > 0)) recordAuto(b)
  }
  sheet.oninput = () => {
    if (mode !== 'race') return
    boats[0].auto = false
    boats[0].sail = Number(sheet.value)
  }
  helm.onpointerdown = (e) => {
    if (mode !== 'race' || finger || e.button > 0) return
    e.preventDefault()
    helm.setPointerCapture(e.pointerId)
    finger = { id: e.pointerId, x: e.clientX, value: 0 }
    stick.style.left = e.clientX + 'px'
    stick.style.top = e.clientY + 'px'
  }
  helm.onpointermove = (e) => {
    if (finger?.id !== e.pointerId) return
    if (e.pointerType === 'mouse' && !e.buttons) return center()
    const dx = e.clientX - finger.x
    finger.value = Math.sign(dx) * clamp((Math.abs(dx) - 4) / 38, 0, 1)
  }
  helm.onpointerup =
    helm.onpointercancel =
    helm.onlostpointercapture =
      (e) => {
        if (finger?.id === e.pointerId) center()
      }
  helm.oncontextmenu = (e) => e.preventDefault()
  addEventListener('keydown', (e) => {
    if (!mode || blocked() || e.ctrlKey || e.altKey || e.metaKey) return
    if (cruise && (e.code === 'KeyE' || e.code === 'KeyM')) {
      if (e.repeat) return
      if (e.code === 'KeyE') dockHere()
      else if (mode === 'chart') resume()
      else openChart()
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (e.repeat) return
      if (mode === 'race') pause()
      else if (mode === 'pause' || mode === 'chart') resume()
      else close()
    } else if (mode === 'race' && ['KeyI', 'KeyJ', 'KeyK', 'KeyL', 'KeyC'].includes(e.code)) {
      e.preventDefault()
      if (e.code === 'KeyC') look.reset()
      else keys.add(e.code)
    } else if (
      mode === 'race' &&
      ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(
        e.code,
      )
    ) {
      e.preventDefault()
      if (e.code === 'Space' && !e.repeat) $('sailAuto').onclick()
      keys.add(e.code)
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })

  function hud(b) {
    const { relative, ideal, speed } = trim(b)
    const rotation = cruise ? 0 : wrap(bearing(b) - b.angle)
    const port = cruise?.hud(b, look.angle)
    if (!cruise) {
      const g = target(b)
      text('sailTime', runTime(Math.round(b.seconds * 100)))
      text('sailClass', raceClass(b))
      text('sailPlace', place(boats) + '/3')
      text('sailTarget', b.passed === gates.length ? 'Mål' : 'Port ' + b.passed + '/' + gates.length)
      text('sailRange', Math.round(range(b)) + ' m')
      $('sailArrow').style.transform = 'rotate(' + wrap(rotation - look.angle) + 'rad)'
      setPoint($('sailNext'), g.x, g.z)
      for (const r of boats) setPoint($('sailDot' + r.id), r.x, r.z, r.angle)
    }
    text('sailSpeed', windText(b.speed) + ' kn')
    text('windSpeed', 'Vind ' + windText(speed) + ' m/s')
    text('sailTrimLabel', 'Seil ' + Math.round(b.sail) + '°')
    text('sailCountdown', cruise ? '' : delay > 0 ? String(Math.ceil(delay)) : b.seconds < 0.7 ? 'Seil!' : '')
    // Give the change of leaderboard priority over transient gate messages.
    const notice = b.seconds < b.autoNoticeUntil
    $('sailSignal').toggleAttribute('data-ranking', notice)
    text(
      'sailSignal',
      notice ? 'Runden teller på Autoseil-lista' :
      !cruise && delay && !b.seconds && b.auto ? 'Auto ved start gir Autoseil' :
      port ? '' : b.grounded
        ? cruise ? 'Grunt vann · Sving ut' : 'På grunn!'
        : b.seconds < until
          ? message
          : Math.abs(relative) < 0.52
            ? 'Motvind · kryss på skrå'
            : Math.abs(rotation) > 2.1
              ? 'Snu mot porten'
              : '',
    )
    $('windDial').style.transform = 'rotate(' + relative + 'rad)'
    $('sailIdeal').style.left = ((ideal - 8) / 74) * 100 + '%'
    if (Number(sheet.value) !== Math.round(b.sail)) sheet.value = String(Math.round(b.sail))
    $('sailAuto').setAttribute('aria-pressed', String(b.auto))
  }
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  function update(dt) {
    look.update(dt, keys)
    const b = boats[0]
    const x = key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA') || finger?.value || 0
    const adjust = key('ArrowDown', 'KeyS') - key('ArrowUp', 'KeyW')
    $('sailKnob').style.transform = 'translateX(' + x * 75 + '%)'
    helm.setAttribute('aria-valuenow', String(Math.round(x * 100)))
    const wait = Math.min(delay, dt)
    delay -= wait
    if (wait && !delay && !b.seconds) {
      sound.cue('regattaStart')
      recordAuto(b)
    }
    lag += dt - wait
    const steer = x * (0.5 + 0.5 * Math.abs(x))
    if (cruise) {
      while (lag >= step) {
        sail(b, steer, adjust)
        lag -= step
        if (cruise.toStart && atStartLine(b)) {
          start()
          return hud(boats[0])
        }
      }
      return hud(b)
    }
    while (lag >= step && !finished(b)) {
      const gate = b.passed,
        grounded = b.grounded
      advance(b, steer, adjust)
      for (let i = 1; i < boats.length; i++) advance(boats[i], pilot(boats[i]))
      lag -= step
      if (finished(b)) return finish()
      if (gate !== b.passed || (grounded > 1.4 && !b.grounded)) {
        message = gate !== b.passed ? 'Gjennom port ' + gate + '!' : 'Tilbake ved forrige port'
        until = b.seconds + 1.4
        if (gate !== b.passed) sound.cue('buoy')
      }
    }
    hud(b)
  }
  function frame(dt, w, h) {
    if (blocked()) {
      if (mode === 'intro') sound.sail(null)
      return pause()
    }
    if ((mode === 'pause' || mode === 'finish' || mode === 'chart') && w === lastWidth && h === lastHeight) return
    const intro = mode === 'intro'
    if (intro || mode === 'race') time += dt
    if (mode === 'race') update(dt)
    const b = boats[0]
    if (w !== lastWidth || h !== lastHeight) {
      lastWidth = w
      lastHeight = h
      camera.clearViewOffset()
      camera.aspect = w / h
      if (intro) camera.setViewOffset(w, h, -w * 0.206, 0, w, h)
      camera.updateProjectionMatrix()
    }
    for (const r of boats) {
      const m = fleet[r.id]
      m.root.visible = true
      const wind = trim(r)
      if (r === b && (intro || mode === 'race')) sound.sail(b, wind)
      m.pose(r, wind.from, time)
    }
    foam(boats, time)
    const gate = cruise ? (cruise.toStart ? 0 : -1) : intro || finished(b) ? -1 : b.passed % gates.length
    mark(b.x, b.z, time, gate, !!cruise || (intro && origin !== base))
    showPiers(b.x, b.z, time, false)
    if (intro) {
      const angle = (origin === base ? 0 : b.angle) + 1.11 + Math.sin(time * 0.21) * 0.11
      camera.position.set(b.x + Math.cos(angle) * 8.1, 2.85, b.z + Math.sin(angle) * 8.1)
      camera.lookAt(b.x, 1.95, b.z)
    } else {
      yaw += wrap(b.angle - yaw) * (1 - Math.exp(-dt * 5))
      look.position(camera, b, yaw)
    }
    draw(camera, b, mode === 'race' ? dt : 0)
  }
  return {
    previewCruise: () => action.run(base, true),
    get active() {
      return !!mode
    },
    get racing() {
      return mode === 'race'
    },
    prompt(pos) {
      const p = boarding(pos)
      if (!p) return null
      if (p === base) return action
      const text = knownPort(p, pack.s.harbors) ? 'Seil videre' : 'Seilbåt'
      return { ...action, text, speaker: p.berth, run: () => action.run(p) }
    },
    update([x, z], t) {
      showPiers(x, z, t, true)
      mark(x, z, t)
    },
    frame,
    pause,
  }
}
