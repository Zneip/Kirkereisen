import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import tower from '../../blender/klokketarn.glb'
import church from '../../blender/levanger.glb'
import verdal from '../../blender/verdalsora.glb'
import churches from '../../blender/kirker.glb'
import yards from '../../blender/kirkegard.glb'
import landmarks from '../../blender/landemerker.glb'
import mule from '../../blender/mule.glb'
import locals from '../../blender/lokale.glb'
import hikers from '../../blender/folge.glb'
import explorer from '../../blender/vandrer.glb'
import { landscape } from '../art.js'
import { courses, defaults } from './courses.js'
import { race, tuning, limits } from './event.js'
import { scale, clamp, turn } from './glide.js'
import { flightScene } from './sky.js'
import { controls } from './controls.js'
import { effects } from './effects.js'
import { visibility, bindVisibility } from '../visibility.js'

const $ = (id) => document.getElementById(id)
const text = (id, value) => {
  if ($(id).textContent !== String(value)) $(id).textContent = value
}
const sec = (x) => Math.max(0, x).toFixed(1).replace('.', ',') + ' s'
const price = (n) => n + (n === 1 ? ' mynt' : ' mynter')
const key = 'kirkereisen.flyproeve.v1'
function load() {
  let data
  try {
    data = JSON.parse(localStorage.getItem(key))
  } catch {}
  return {
    total: Number.isSafeInteger(data?.total) ? data.total : 0,
    routes: data?.routes ?? {},
    records: data?.records ?? {},
  }
}

async function fly() {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  document.body.prepend(renderer.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x61c3ef)
  scene.fog = new T.Fog(0xafe0ed, 46, 284)
  const loader = new GLTFLoader()
  const models = await Promise.all(
    [tower, church, verdal, churches, yards, landmarks, mule, locals, hikers, explorer].map(
      async (bytes) => (await loader.parseAsync(bytes.buffer, '')).scene,
    ),
  )
  const avatar = models.pop(),
    party = models.pop()
  models.at(-1).add(party)
  const world = landscape(scene, ...models)
  const view = flightScene(scene, world, avatar)
  const range = $('viewDistance')
  const updateRange = () => view.setRange(visibility(range.value, null, true))
  bindVisibility(range, updateRange)
  updateRange()
  const sound = effects(),
    saved = load()
  let w,
    h,
    mode,
    course,
    flight,
    prev,
    remaining = 0,
    feedback = 0,
    cockpit = false,
    lastStall = false
  const input = controls($, { escape, camera })
  const id = () => course.peak.id
  const values = () => tuning(saved.routes[id()])
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(saved))
      return true
    } catch {
      return false
    }
  }
  function screen(next) {
    mode = next
    input.clear()
    const airborne = mode === 'race'
    const menu = mode === 'lobby' || mode === 'settings'
    $('readings').hidden = $('controls').hidden = $('pause').hidden = $('camera').hidden = !airborne
    $('rangeBox').hidden = !menu
    $('panel').hidden = airborne
    for (const name of ['break', 'lobby', 'settings', 'result']) $(name).hidden = mode !== name
    $('panel').scrollTop = 0
    $('skyInfo').hidden = $('help').hidden = !menu
    if (!airborne) sound.wind(0)
    prev = 0
  }
  function choose(c) {
    course = c
    view.select(c)
    flight = race(course, values(), report, world.blocked)
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-pressed', String(c === courses[i]))
    const { coins, bonus, timeAdjust } = flight.config
    text('summit', c.peak.name)
    const record = saved.records[course.recordKey]
    text('stats', c.peak.moh + ' moh. · ' + c.rings + ' ringer' + (record ? ' · Beste ' + sec(record) : ''))
    text(
      'courseStats',
      c.seconds + timeAdjust + ' s fra start · +' + bonus + ' s og ' + price(coins) + ' per ring',
    )
    screen('lobby')
  }
  const buttons = courses.map((c) => {
    const b = document.createElement('button')
    b.innerHTML = '<b>' + c.peak.name + '</b><small>' + c.level + ' · ' + c.rings + ' ringer</small>'
    b.onclick = () => choose(c)
    return b
  })
  $('routes').replaceChildren(...buttons)
  function report(type, stats) {
    const { bonus, coins, timeAdjust } = flight.config
    if (type === 'ring' || type === 'miss') {
      if (type === 'ring') {
        sound.cue('ring')
        view.spark(flight.s)
        saved.total += coins
        save()
      }
      feedback = 1.18
      text(
        'feedback',
        type === 'ring' ? '+' + price(coins) + '   ·   +' + bonus + ' s' : 'Bom · videre til neste',
      )
      return
    }
    const success = type === 'finish'
    const standard = !timeAdjust && bonus === defaults.bonus && coins === defaults.coins
    const best =
      success &&
      standard &&
      (!saved.records[course.recordKey] || stats.elapsed < saved.records[course.recordKey])
    if (best) saved.records[course.recordKey] = stats.elapsed
    screen('result')
    sound.cue(success ? 'finish' : 'warn')
    text('resultCourse', course.peak.name + ' · ' + (standard ? 'Standardløype' : 'Egne innstillinger'))
    text(
      'headline',
      {
        finish: best ? 'Ny bestetid!' : 'I mål!',
        wide: 'Utenfor målporten',
        ground: 'Du landet',
        tree: 'Du traff et tre',
        outside: 'Utenfor kartet',
        timeout: 'Tiden er ute!',
      }[type],
    )
    text('hit', stats.hits + ' / ' + course.rings)
    text('elapsed', sec(stats.elapsed))
    text('earned', '+' + stats.coins)
    text(
      'advice',
      success
        ? 'Du hadde ' +
            sec(stats.left) +
            ' igjen. ' +
            (stats.next === stats.hits
              ? 'Du traff hver eneste ring!'
              : 'Du klarte det med ' + (stats.next - stats.hits) + ' bom.')
        : type === 'timeout'
          ? 'Hver ring gir ' +
            bonus +
            ' sekunder ekstra. Prøv å fly en strammere linje eller juster starttiden.'
          : type === 'tree'
            ? 'Prøv å holde litt mer høyde over skogen.'
            : type === 'wide'
              ? 'Fly gjennom den rutete porten på slutten.'
              : 'Slipp stikka for å gli rolig. Et kort dykk gir fart som du kan veksle inn i høyde.',
    )
    text(
      'balance',
      saved.total + ' sølvmynter i flyprøven · ' + (save() ? 'Bare på denne enheten' : 'Bare i denne økten'),
    )
  }
  function launch() {
    sound.start()
    flight = race(course, values(), report, world.blocked)
    view.reset()
    remaining = 2.6
    feedback = 0
    lastStall = false
    screen('race')
  }
  function pause() {
    if (mode !== 'race') return
    text('pauseTitle', course.peak.name)
    screen('break')
  }
  function resume() {
    sound.start()
    remaining = 1.45
    screen('race')
  }
  function camera() {
    cockpit = !cockpit
    $('camera').setAttribute('aria-pressed', String(cockpit))
  }
  function escape() {
    if (mode === 'race') pause()
    else if (mode === 'break') resume()
    else choose(course)
  }
  $('camera').onclick = camera
  $('pause').onclick = pause
  $('sound').onclick = () => $('sound').setAttribute('aria-pressed', String(sound.toggle()))
  $('resume').onclick = resume
  $('launch').onclick = $('retry').onclick = $('restart').onclick = launch
  $('leave').onclick = $('choose').onclick = () => choose(course)
  const start = $('timeAdjust'),
    extra = $('bonus'),
    pay = $('pay')
  function update() {
    text('seconds', start.value + ' s')
    text('extra', '+' + extra.value + ' s')
    text('price', price(+pay.value))
  }
  function adjust(conf) {
    start.min = course.seconds + limits.timeAdjust[0]
    start.max = course.seconds + limits.timeAdjust[1]
    start.value = course.seconds + conf.timeAdjust
    extra.value = conf.bonus
    pay.value = conf.coins
    update()
  }
  start.oninput = extra.oninput = pay.oninput = update
  $('tune').onclick = () => {
    adjust(values())
    screen('settings')
  }
  $('standard').onclick = () => adjust(defaults)
  $('accept').onclick = () => {
    saved.routes[id()] = tuning({
      coins: +pay.value,
      bonus: +extra.value,
      timeAdjust: +start.value - course.seconds,
    })
    save()
    choose(course)
  }
  function resize() {
    w = window.innerWidth
    h = window.innerHeight
    if (w <= h) pause()
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(1350000 / (w * h)))
    renderer.setDrawingBufferSize(w, h, ratio)
  }
  addEventListener('resize', resize)
  addEventListener('blur', pause)
  addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    prev = 0
  })
  function show({ v, u, dist, behind }) {
    const { s, stats } = flight
    const gate = course.gates[stats.next]
    text('time', sec(stats.left))
    $('timer').classList.toggle('low', stats.left <= 6)
    text('score', stats.hits + ' / ' + course.rings)
    text('coins', stats.coins)
    text('speed', Math.round(s.speed * 3.6))
    text('alt', Math.max(0, Math.round(stats.clearance / scale)))
    text('target', (gate.end ? 'Mål' : 'Ring ' + (stats.next + 1)) + ' · ' + Math.round(dist / scale) + ' m')
    text('count', remaining > 0 ? Math.ceil(remaining) : '')
    $('feedback').hidden = feedback <= 0
    $('hint').hidden = stats.elapsed > 4.2 || feedback > 0
    const warn = s.stall
      ? 'Steiling · slipp stikka'
      : s.speed < 9.9
        ? 'Lav fart · senk nesen'
        : stats.clearance < 3
          ? 'Lav høyde!'
          : ''
    $('warning').hidden = !warn
    if (s.stall && !lastStall) sound.cue('warn')
    lastStall = s.stall
    text('warning', warn)
    const aim = $('aim'),
      edge = $('edge')
    aim.style.left = 50 * (1 + v.x) + '%'
    aim.style.top = 50 * (1 - v.y) + '%'
    const visible = !behind && Math.abs(u.x) < 0.88 && Math.abs(u.y) < 0.75
    edge.hidden = visible
    if (!visible) {
      const a = turn(Math.atan2(gate.x - s.x, s.z - gate.z) - s.yaw)
      const x = behind ? Math.sign(a) : u.x,
        y = behind ? 0 : -u.y
      const d = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.55)
      edge.style.left = 50 * (1 + x / d) + '%'
      edge.style.top = 50 * (1 + y / d) + '%'
      edge.style.transform = 'translate(-50%,-50%) rotate(' + Math.atan2(y * h, x * w) + 'rad)'
    }
  }
  choose(courses[0])
  resize()
  let frames = 0,
    mark = 0
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden || h >= w) return
    const dt = prev ? (now - prev) / 1000 : 0
    prev = now
    if (dt > 1 && mode === 'race') pause()
    if (mode === 'race') {
      const [side, back] = input.read()
      if (remaining > 0) {
        remaining -= dt
        if (remaining <= 0) sound.cue('go')
      } else {
        feedback -= dt
        flight.advance(dt, side, back)
        if (mode === 'race') sound.wind(flight.s.speed)
      }
    }
    const menu = mode === 'lobby' || mode === 'settings'
    const result = view.draw(renderer, flight, Math.min(dt, 0.12), menu, cockpit && !menu, w, h)
    if (mode === 'race') show(result)
    frames++
    if (!$('performance').hidden && now - mark > 1000) {
      text('performance', Math.round((frames * 1000) / (now - mark)) + ' fps')
      mark = now
      frames = 0
    }
  }
  requestAnimationFrame(frame)
}
export const startup = fly()
