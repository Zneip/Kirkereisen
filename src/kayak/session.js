import { finish } from './course.js'
import { launch, advance, gates, tick, timeText, result, missCost, recordKayak } from './race.js'
import { riverSounds } from './sound.js'
import { river } from './river.js'

// Both builds drive this session from their own frame loop. Only the standalone
// page owns a canvas. On the trail the controls live in a shadow root.
export function kayakSession({ root, renderer, models, pack, walk }) {
  const $ = (id) => root.getElementById(id)
  function text(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value
  }
  const view = river(renderer, ...models)
  const sound = riverSounds()
  const held = new Map()
  const controls = ['left', 'right', 'paddle']
  let mode,
    run,
    countdown = 0,
    lag = 0,
    fresh = true,
    note = 0,
    moving = false
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches
  text('distance', finish + ' m')
  text(
    'tips',
    (touch ? 'Sving med pilene. Hold Padle for fart.' : 'Sving med ← →. Hold mellomrom for fart.') +
      ' Slipp før krappe svinger. Blå piler gir fart. Bom gir +' + missCost + ' s.' +
      (walk ? ' Bare løp uten bom teller på topplisten.' : ''),
  )
  function refresh() {
    for (const id of controls) $(id).classList.toggle('on', [...held.values()].includes(id))
  }
  function screen(next) {
    mode = next
    held.clear()
    refresh()
    for (const id of ['menu', 'hud', 'veil'])
      $(id).hidden = id !== (mode === 'race' ? 'hud' : mode === 'menu' ? 'menu' : 'veil')
    $('pause').hidden = mode !== 'race'
    $('exit').hidden = !walk || mode === 'race'
    $('leaderboard').hidden = !walk || (mode !== 'menu' && mode !== 'finish')
    $('land').hidden = !walk || mode !== 'finish'
    $('credit').hidden = mode !== 'pause'
    if (mode !== 'race') sound.flow(0)
    fresh = true
  }
  function menu() {
    run = launch()
    const best = pack.s.kayak
    text(
      'record',
      best
        ? 'Personlig rekord  ' + timeText(best)
        : gates.length + ' porter i elveløpet · Rolig tur uten tidtaking',
    )
    screen('menu')
  }
  function start(tour) {
    sound.start()
    view.reset()
    run = launch(tour)
    countdown = 2.5
    lag = note = 0
    text('feedback', '')
    $('watch').hidden = tour
    screen('race')
    hud()
  }
  function pause() {
    if (mode !== 'race') return
    screen('pause')
    text('kicker', run.tour ? 'Rolig tur' : 'Elveløp')
    text('title', 'Pause')
    text(
      'summary',
      Math.ceil(finish - run.s) +
        ' m igjen til Verdalsøra\n' +
        (touch
          ? 'Sving med pilene. Hold Padle for fart.'
          : 'Sving med ← → eller A og D. Mellomrom gir fart.'),
    )
    text('again', 'Fortsett')
    $('restart').hidden = false
  }
  function resume() {
    sound.start()
    countdown = Math.max(countdown, 1.2)
    screen('race')
  }
  function finishTrip() {
    screen('finish')
    sound.cue('finish')
    const { best, perfectBest } = recordKayak(pack.s, run)
    if (best || perfectBest) pack.save()
    text('kicker', run.tour ? 'Verdalsøra' : walk && perfectBest ? 'Ny rekord uten bom!'
      : best ? 'Ny personlig rekord!' : 'I mål ved Verdalsøra')
    text('title', run.tour ? 'Vel framme!' : timeText(result(run)))
    text(
      'summary',
      run.tour
        ? finish + ' m fra Vuku · ' + run.boosts + ' stryk truffet'
        : run.hits +
            ' av ' +
            gates.length +
            ' porter · ' +
            run.boosts +
            ' stryk truffet\nPadletid ' +
            timeText(result(run) - run.missed * missCost * 100) +
            ' + ' +
            run.missed * missCost +
            ' s i tillegg' +
            (!walk ? '' : run.missed ? '\nBare løp uten bom teller på topplisten.'
              : '\nAlle portene er passert!'),
    )
    text('again', run.tour ? 'Ny tur' : 'Prøv igjen')
    $('restart').hidden = true
  }
  $('race').onclick = () => start(false)
  $('tour').onclick = () => start(true)
  $('pause').onclick = pause
  $('again').onclick = () => (mode === 'pause' ? resume() : start(run.tour))
  $('restart').onclick = () => start(run.tour)
  $('back').onclick = menu
  function leave(land = false) {
    if (!walk || !mode || (land && mode !== 'finish')) return
    screen(null)
    walk.leave(land)
  }
  $('exit').onclick = () => leave()
  $('land').onclick = () => leave(true)
  $('leaderboard').onclick = () => pack.board.openKayak()
  function syncSound() {
    const enabled = sound.toggle(walk ? walk.sound.getAttribute('aria-pressed') === 'true' : undefined)
    $('sound').setAttribute('aria-pressed', String(enabled))
    $('sound')
      .querySelector('use')
      .setAttribute('href', enabled ? '#speaker' : '#quiet')
  }
  $('sound').onclick = () => {
    walk?.sound.click()
    syncSound()
  }
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('full').hidden = true
    }
  }
  for (const id of controls) {
    const button = $(id)
    button.onpointerdown = (e) => {
      if (mode !== 'race') return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      held.set(e.pointerId, id)
      refresh()
    }
    button.onlostpointercapture =
      button.onpointercancel =
      button.onpointerup =
        (e) => {
          held.delete(e.pointerId)
          refresh()
        }
    if (id !== 'paddle')
      button.onpointermove = (e) => {
        if (!held.has(e.pointerId)) return
        const center = button.parentElement.getBoundingClientRect()
        held.set(e.pointerId, e.clientX < center.left + center.width / 2 ? 'left' : 'right')
        refresh()
      }
    button.oncontextmenu = (e) => e.preventDefault()
  }
  const mapping = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'paddle',
    KeyW: 'paddle',
    ArrowUp: 'paddle',
  }
  addEventListener('keydown', (e) => {
    if (!mode || walk?.blocked() || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) {
        if (mode === 'race') pause()
        else if (mode === 'pause') resume()
        else if (e.code === 'Escape') leave()
      }
      return
    }
    if (mode === 'race' && mapping[e.code]) {
      e.preventDefault()
      held.set(e.code, mapping[e.code])
      refresh()
    }
  })
  addEventListener('keyup', (e) => {
    if (held.delete(e.code)) refresh()
  })
  addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  function resize(width, height) {
    view.resize(width, height)
    if (mode === 'pause' || mode === 'finish') view.draw(run, 0, false, false)
  }
  function report(type) {
    if (type === 'finish') return finishTrip()
    const labels = {
      hit: 'Treff!',
      miss: 'Bom  +' + missCost + ' s',
      rock: 'Stein!',
      log: 'Drivtømmer!',
      bank: 'På grunn!',
      boost: 'Medstrøms!',
    }
    text('feedback', labels[type])
    $('feedback').style.color = type === 'boost' ? '#8bffff' : type === 'hit' ? '#fff9cd' : '#ffca72'
    note = 0.74
    sound.cue(type)
  }
  function hud() {
    text('count', countdown > 0 ? String(Math.ceil(countdown)) : run.seconds < 0.63 ? 'Padle!' : '')
    text('timer', timeText(Math.round(run.seconds * 100)))
    text('penalty', run.missed ? '+' + run.missed * missCost + ' s' : '')
    text('hits', run.tour ? 'Rolig tur' : run.hits + ' / ' + gates.length)
    const s = run.s
    $('fill').style.width = (s / finish) * 100 + '%'
    text('remaining', Math.ceil(finish - s) + ' m igjen')
    text('section', s < 66 ? 'Vuku' : s < 262 ? 'Verdalselva' : s < 363 ? 'Stiklestad' : 'Verdalsøra')
  }
  function frame(elapsed) {
    const dt = fresh ? 0 : Math.max(0, Math.min(0.16, elapsed))
    fresh = false
    if (mode === 'race') {
      const steer = Number($('right').classList.contains('on')) - Number($('left').classList.contains('on'))
      moving = $('paddle').classList.contains('on')
      const waiting = Math.min(countdown, dt)
      countdown -= waiting
      if (waiting > 0 && countdown === 0) sound.cue('go')
      if (note > 0 && (note -= dt) <= 0) text('feedback', '')
      lag += dt - waiting
      while (lag >= tick && !run.done) {
        advance(run, steer, moving, report)
        lag -= tick
      }
      hud()
      const stroke = view.draw(run, dt, false, moving)
      if (!run.done) sound.flow(run.speed, stroke)
    } else if (mode === 'menu') view.draw(run, dt, true, false)
  }
  return {
    open(width, height) {
      if (walk) {
        $('sound').disabled = walk.sound.disabled
        syncSound()
      }
      menu()
      resize(width, height)
      $('loading').hidden = true
      $('ui').hidden = false
    },
    get racing() {
      return mode === 'race'
    },
    frame,
    pause,
    resize,
  }
}
