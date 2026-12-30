import { courses, defaults } from './courses.js'
import { race, tuning, limits } from './event.js'
import { scale, clamp, turn } from './glide.js'
import { flightScene } from './sky.js'
import { alreadyPaid, flightTime, flightResult, flightMissCost } from './log.js'
import { landingTrack } from './landing.js'
import { controls } from './controls.js'
import { effects } from './effects.js'
import { visibility, bindVisibility } from '../visibility.js'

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

export function flightSession({ renderer, scene, world, avatar, root, walk }) {
  const $ = (id) => root.getElementById(id)
  const text = (id, value) => {
    if ($(id).textContent !== String(value)) $(id).textContent = value
  }
  const view = flightScene(scene, world, avatar, walk?.clock)
  const range = $('viewDistance')
  const updateRange = () => view.setRange(visibility(range.value, null, true))
  bindVisibility(range, updateRange)
  const sound = effects(),
    saved = walk ? null : load()
  const records = () => (walk ? walk.pack.s.flight.records : saved.records)
  let track, afterLanding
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
  const input = controls($, { escape, camera, active: () => !!mode })
  const id = () => course.peak.id
  const values = () => (walk ? defaults : tuning(saved.routes[id()]))
  const practice = () => !!walk && alreadyPaid(walk.pack.s, course)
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
    $('rangeBox').hidden = !menu || !!walk
    $('onFoot').hidden = !menu
    $('panel').hidden = airborne
    for (const name of ['break', 'lobby', 'settings', 'result']) $(name).hidden = mode !== name
    $('panel').scrollTop = 0
    $('skyInfo').hidden = $('help').hidden = !menu
    if (!airborne) sound.wind(0)
    prev = 0
  }
  function choose(c) {
    course = c
    view.select(c, walk?.ramp())
    flight = race(course, values(), report, world.blocked)
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-pressed', String(c === courses[i]))
    const { coins, bonus, timeAdjust } = flight.config
    text('summit', walk ? c.level : c.peak.name)
    if (walk) text('routeTitle', 'Fly fra ' + c.peak.name)
    const record = records()[course.recordKey]
    const ranked = walk?.pack.s.flight.ranked[course.scoreField]
    text(
      'stats',
      c.peak.moh +
        ' moh. · ' +
        c.rings +
        ' ringer' +
        (ranked ? ' · Beste sluttid ' + flightTime(ranked)
          : record ? ' · Beste flytid ' + flightTime(Math.round(record * 100)) : ''),
    )
    text('courseStats', c.seconds + timeAdjust + ' s fra start · +' + bonus + ' s per ring')
    if (walk) {
      const done = practice()
      $('claimed').hidden = !done
      text('launch', done ? 'Treningsløp' : 'Ringløp')
      text(
        'explain',
        done
          ? `Trening teller på topplisten. Hver bom gir +${flightMissCost} s på sluttiden. Nytt sølv ved soloppgang.`
          : 'Dagens første målgang gir 1 sølvmynt per treff og ' +
              c.finishBonus +
              ` i målbonus. Hver bom gir +${flightMissCost} s på sluttiden.`,
      )
    } else
      text(
        'explain',
        'Fly gjennom ringene og nå målporten før tiden går ut. Du får ' +
          price(coins) +
          ' per treff og ' +
          c.finishBonus +
          ' i målbonus.',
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
      }
      feedback = 1.18
      const miss = walk ? `Bom · +${flightMissCost} s på sluttiden` : 'Bom · videre til neste'
      text('feedback', type === 'ring' ? 'Treff · +' + bonus + ' s' : miss)
      return
    }
    const landed = ['ground', 'tree', 'outside'].includes(type)
    if (walk && stats.free && landed) return leave(track.land(flight.s, type))
    const success = type === 'finish'
    $('continue').hidden = !walk || !success
    $('retry').classList.toggle('primary', !walk || !success)
    if (walk) text('choose', landed ? 'Gå videre' : 'Tilbake til toppen')
    const standard = !timeAdjust && bonus === defaults.bonus && coins === defaults.coins
    let best = false,
      perfectBest = false,
      earned = 0
    if (success && walk) {
      const result = walk.pack.finishFlight(course, stats)
      best = result.rankBest
      perfectBest = result.perfectBest
      earned = result.coins
      if (result.donate) afterLanding = result.donate
    } else if (success) {
      best = standard && (!records()[course.recordKey] || stats.elapsed < records()[course.recordKey])
      if (best) records()[course.recordKey] = stats.elapsed
      earned = stats.coins
      saved.total += earned
    }
    if (walk) {
      const done = practice()
      text('retry', done ? 'Treningsløp' : 'Prøv igjen')
      $('resultClaimed').hidden = !done
      $('balance').hidden = done && !earned
      text(
        'balance',
        earned
          ? stats.hits + ' for ringene + ' + course.finishBonus + ' i målbonus'
          : 'Du kan fortsatt hente dagens belønning.',
      )
    }
    screen('result')
    sound.cue(success ? 'finish' : 'warn')
    text(
      'resultCourse',
      course.peak.name +
        ' · ' +
        (walk
          ? stats.practice
            ? 'Treningsløp'
            : 'Ringløp'
          : standard
            ? 'Standardløype'
            : 'Egne innstillinger'),
    )
    text(
      'headline',
      {
        finish: best && perfectBest ? 'Ny rekord uten bom!' : best ? 'Ny egen bestetid!' : 'I mål!',
        wide: 'Utenfor målporten',
        ground: 'Du landet',
        tree: 'Du traff et tre',
        outside: 'Utenfor kartet',
        timeout: 'Tiden er ute!',
      }[type],
    )
    text('hit', stats.hits + ' / ' + course.rings)
    const raw = Math.round(stats.elapsed * 100)
    const total = success && walk ? flightResult(course, stats) : raw
    text('timeLabel', success && walk ? 'Sluttid' : 'Flytid')
    text('elapsed', flightTime(total))
    text('earned', earned ? '+' + earned : '0')
    text(
      'advice',
      success
        ? walk && stats.hits < course.rings
          ? `Flytid ${flightTime(raw)} + ${(total - raw) / 100} s for ${course.rings - stats.hits} bom.`
          : 'Du hadde ' +
            sec(stats.left) +
            ' igjen. ' +
            (stats.next === stats.hits
              ? 'Du traff hver eneste ring!'
              : 'Du klarte det med ' + (stats.next - stats.hits) + ' bom.')
        : type === 'timeout'
          ? 'Hver ring gir ' + bonus + ' sekunder ekstra. Prøv å fly en strammere linje.'
          : type === 'tree'
            ? 'Prøv å holde litt mer høyde over skogen.'
            : type === 'wide'
              ? 'Fly gjennom den rutete porten på slutten.'
              : 'Slipp stikka for å gli rolig. Et kort dykk gir fart som du kan veksle inn i høyde.',
    )
    if (!walk)
      text(
        'balance',
        saved.total +
          ' sølvmynter i flyprøven · ' +
          (save() ? 'Bare på denne enheten' : 'Bare i denne økten'),
      )
  }
  function launch(free = false) {
    sound.start()
    flight = race(course, values(), report, world.blocked, !free && practice())
    $('practice').hidden = !flight.stats.practice
    if (walk) track = landingTrack(walk.canLand)
    if (free) flight.flyFree()
    view.reset()
    remaining = 2.6
    feedback = 0
    lastStall = false
    screen('race')
  }
  function continueFlight() {
    if (mode !== 'result' || !flight.flyFree()) return
    sound.start()
    remaining = feedback = 0
    screen('race')
  }
  function pause() {
    if (mode !== 'race') return
    text('pauseTitle', flight.stats.practice ? 'Treningsløp' : course.peak.name)
    screen('break')
  }
  function resume() {
    sound.start()
    if (remaining <= 0) remaining = 1.45
    screen('race')
  }
  function camera() {
    cockpit = !cockpit
    $('camera').setAttribute('aria-pressed', String(cockpit))
  }
  function leave(landing) {
    if (!walk) return choose(course)
    input.clear()
    cancelAnimationFrame(animation)
    mode = null
    sound.wind(0)
    view.hide()
    walk.returnToTrail(landing)
    afterLanding?.()
    afterLanding = null
  }
  function escape() {
    if (mode === 'race') pause()
    else if (mode === 'break') resume()
    else if (mode === 'settings') choose(course)
    else leave()
  }
  $('camera').onclick = camera
  $('pause').onclick = pause
  function syncSound() {
    const enabled = walk.sound.getAttribute('aria-pressed') === 'true'
    $('sound').setAttribute('aria-pressed', String(sound.toggle(enabled)))
  }
  $('sound').onclick = () => {
    if (walk) {
      walk.sound.click()
      syncSound()
    } else $('sound').setAttribute('aria-pressed', String(sound.toggle()))
  }
  $('resume').onclick = resume
  $('launch').onclick = $('retry').onclick = () => launch()
  $('restart').onclick = () => launch(flight.stats.free)
  $('leave').onclick = () => leave()
  $('choose').onclick = () => {
    const status = flight.stats.status
    leave(walk && ['ground', 'tree', 'outside'].includes(status) ? track.land(flight.s, status) : undefined)
  }
  $('onFoot').onclick = () => {
    if (walk) return leave()
    location.assign('./tur.html?topp=' + course.peak.id)
  }
  if (walk) {
    $('routes').hidden = $('tune').hidden = true
    $('free').hidden = false
    $('free').onclick = () => launch(true)
    $('continue').onclick = continueFlight
    text('flightTitle', 'Kirkereisen · Hangglider')
    for (const id of ['onFoot', 'leave', 'choose']) text(id, 'Tilbake til toppen')
  }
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
  if (!walk)
    $('tune').onclick = () => {
      adjust(values())
      screen('settings')
    }
  $('standard').onclick = () => adjust(defaults)
  if (!walk)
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
    if (!walk) renderer.setDrawingBufferSize(w, h, ratio)
  }
  addEventListener('resize', resize)
  addEventListener('blur', pause)
  addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    prev = 0
  })
  function show({ v, u, dist, behind, speed, clearance }) {
    const { s, stats } = flight
    $('readings').classList.toggle('free', stats.free)
    text('speed', Math.round(speed * 3.6))
    text('alt', Math.max(0, Math.round(clearance / scale)))
    text('count', remaining > 0 ? Math.ceil(remaining) : '')
    $('feedback').hidden = stats.free || feedback <= 0
    $('hint').hidden = stats.elapsed > 4.2 || feedback > 0
    text(
      'hint',
      stats.free
        ? 'Skyv for å dykke · Trekk for å stige'
        : 'Styr det hvite siktet gjennom den oransje ringen',
    )
    const warn = s.stall
      ? 'Steiling · slipp stikka'
      : s.speed < 9.9
        ? 'Lav fart · senk nesen'
        : stats.elapsed > 0.65 && stats.clearance < 3
          ? 'Lav høyde!'
          : ''
    $('warning').hidden = !warn
    if (s.stall && !lastStall) sound.cue('warn')
    lastStall = s.stall
    text('warning', warn)
    if (stats.free) return text('target', 'Fri flyging')
    const gate = course.gates[stats.next]
    text('time', sec(stats.left))
    $('timer').classList.toggle('low', stats.left <= 6)
    text('score', stats.hits + ' / ' + course.rings)
    text('target', (gate.end ? 'Mål' : 'Ring ' + (stats.next + 1)) + ' · ' + Math.round(dist / scale) + ' m')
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
  let animation
  function open(c) {
    if (walk) {
      range.value = walk.visibility()
      syncSound()
    }
    updateRange()
    choose(c)
    resize()
    animation = requestAnimationFrame(frame)
  }
  let frames = 0,
    mark = 0
  function frame(now) {
    if (!mode) return
    animation = requestAnimationFrame(frame)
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
        if (!mode) return
        if (mode === 'race') {
          track?.follow(flight.s)
          sound.wind(flight.s.speed)
        }
      }
    }
    const menu = mode === 'lobby' || mode === 'settings'
    const roll = flight.stats.elapsed === 0 && !menu ? Math.max(remaining, 0) : 0
    const result = view.draw(renderer, flight, Math.min(dt, 0.12), menu, cockpit && !menu, w, h, roll)
    if (mode === 'race') show(result)
    frames++
    if (!$('performance').hidden && now - mark > 1000) {
      text('performance', Math.round((frames * 1000) / (now - mark)) + ' fps')
      mark = now
      frames = 0
    }
  }
  if (!walk) open(courses[0])
  return { open }
}
