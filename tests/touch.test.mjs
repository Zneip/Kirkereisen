import { sites, roads, landing, speed, start as origin } from '../src/world.js'
import { shops } from '../src/market.js'
import { rotateInput } from '../src/camera.js'
import { courses, runTime } from '../src/runs.js'
import { jobById } from '../src/jobs.js'
import { inventory } from '../src/collection.js'
import { complete, available } from '../src/daily.js'
import { launchCourse, stranded, mooring } from '../src/rowboat.js'
import { trials } from '../src/trials.js'
import { kayakControls } from '../src/kayak/controls.js'
import { wood } from '../src/timber.js'
import { bear, patches, mower, valley } from '../src/errand-sites.js'
import { yardPoint } from '../src/mule.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import * as THREE from 'three'

const beforeCoin = trials.flat().find(t => t.title === 'Første mynt').pos

// Exercise the game's event handlers and frame loop without a browser or a real player's save.
// Three.js still loads the GLB and builds the actual scenery. Only the renderer and UI are stubs.
class Element extends EventTarget {
  constructor(id) {
    super()
    this.id = id
  }
  prepend(node) {
    this.children = [node, ...(this.children || []).filter((el) => el !== node)]
  }
  append(node) {
    this.children ??= []
    this.children.push(node)
  }
  get childElementCount() {
    return this.children?.length ?? 0
  }
  get classList() {
    const names = new Set((this.className || '').split(' '))
    return {
      contains: (name) => names.has(name),
      toggle: (name, on) => {
        if (on) names.add(name)
        else names.delete(name)
        this.className = [...names].join(' ').trim()
      },
    }
  }
  getAttribute(name) {
    return this[name]
  }
  attachShadow() {
    const root = new Element()
    root.getElementById = (id) => root.children[0].get(id)
    return root
  }
  style = {}
  firstElementChild = {
    style: {},
    setAttribute(k, v) {
      this[k] = v
    },
  }
  clientWidth = 844
  clientHeight = 272
  offsetTop = 0
  offsetHeight = 17
  offsetWidth = 248
  offsetLeft = 0
  focus() {}
  remove() {}
  hasPointerCapture() {
    return false
  }
  open = false
  setAttribute(key, value) {
    this[key] = value
  }
  getBoundingClientRect() {
    return { width: 844, height: 390, left: 0, top: 0, right: 844 }
  }
  replaceChildren(...args) {
    this.children = args
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
    this.emit('close')
    this.onclose?.()
  }
  setPointerCapture() {}
  hasAttribute(name) {
    return Object.hasOwn(this, name)
  }
  toggleAttribute(name, value) {
    this[name] = value
  }
  emit(type, data) {
    this.dispatchEvent(Object.assign(new Event(type), data))
  }
}

async function startGame(
  visited = [], bag = {}, preferences = {}, spawn = null, checkpoint = null,
  { firstVisit = false, expectDesynchronized = false, preview, ...network } = {},
) {
  const saves = new Map([
    ['kirkereisen.sted.v1', JSON.stringify(checkpoint)],
    ['kirkereisen.local.v1', JSON.stringify(visited)],
    ['kirkereisen.samling.v1', JSON.stringify(bag)],
    ['kirkereisen.innstillinger.v1', JSON.stringify(preferences)],
  ])
  if (!firstVisit) saves.set('kirkereisen.spillehjelp.v1', '1')
  const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8')
  const elements = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => [id, new Element(id)]))
  const get = (id) => elements.get(id)
  let river
  const template = new Element('kayakUI')
  template.content = {
    cloneNode() {
      const ui = readFileSync('src/kayak/index.html', 'utf8')
      river = new Map([...ui.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => [id, new Element(id)]))
      river.get('sound').querySelector = () => new Element('use')
      return river
    },
  }
  elements.set('kayakUI', template)
  get('toast').hidden = true
  const pickups = get('pickups')
  pickups.getElementsByClassName = (name) => ({
    get length() {
      return (pickups.children ?? []).filter((b) => b.className.split(' ').includes(name)).length
    },
  })
  get('mapTools').getBoundingClientRect = () => ({
    width: 44,
    height: 188,
    left: 786,
    top: 94,
    right: 830,
  })
  const canvas = new Element()
  Object.defineProperties(canvas, {
    clientWidth: { get: () => context.innerWidth },
    clientHeight: { get: () => context.innerHeight },
  })
  const window = new Element()
  let frame,
    time = 0,
    renders = 0
  let player, machine, worldCamera
  const sizes = []
  class Renderer {
    domElement = canvas
    info = { programs: [], render: { calls: 4, triangles: 20 }, reset() {} }
    shadowMap = {}
    constructor(options) {
      assert.equal(options.antialias, preferences.graphics !== 'speed')
    }
    async compileAsync() {}
    compile() {}
    setRenderTarget() {}
    clearDepth() {}
    setDrawingBufferSize(width, height, ratio) {
      sizes.push([width, height, ratio])
    }
    render(scene, camera) {
      player ??= scene.getObjectByName('Vandrer')
      if (player?.parent === scene) worldCamera = camera
      machine ??= scene.getObjectByName('Mower')
      renders++
    }
  }
  const { outputFiles } = await build({
    ...(spawn
      ? {
          stdin: {
            contents: readFileSync('src/game.js', 'utf8').replace(
              'const pos = [...start]',
              'const pos = ' + JSON.stringify(spawn),
            ),
            resolveDir: process.cwd() + '/src',
          },
        }
      : { entryPoints: ['src/game.js'] }),
    loader: { '.glb': 'binary' },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['three'],
  })
  const require = createRequire(import.meta.url)
  const context = {
    ...network,
    module: { exports: {} },
    console,
    atob,
    btoa,
    ArrayBuffer,
    Uint8Array,
    TextEncoder,
    TextDecoder,
    URL,
    URLSearchParams,
    Blob,
    Buffer,
    devicePixelRatio: 1,
    innerWidth: 390,
    innerHeight: 844,
    addEventListener: window.addEventListener.bind(window),
    localStorage: {
      getItem: (k) => saves.get(k),
      setItem(k, v) {
        saves.set(k, v)
      },
    },
    document: {
      addEventListener: window.addEventListener.bind(window),
      createElement: (tag) =>
        tag === 'canvas' ? Object.assign(canvas, { getContext(type, config) {
          if (type === 'webgl2') {
            assert.equal(config.antialias, preferences.graphics !== 'speed')
            assert.equal(config.desynchronized, expectDesynchronized)
          }
          return null
        } }) : new Element(),
      body: { dataset: { preview }, prepend() {}, append() {} },
      getElementById: get,
    },
    requestAnimationFrame(cb) {
      frame = cb
    },
    setTimeout() {},
    clearTimeout() {},
    require: (name) => (name === 'three' ? { ...THREE, WebGLRenderer: Renderer } : require(name)),
  }
  runInNewContext(outputFiles[0].text, context)
  await context.module.exports.startup
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(typeof frame, 'function', get('toast').textContent)

  function tick(count, ms = 1000 / 60) {
    for (let i = 0; i < count; i++) frame((time += ms))
  }
  function rotate(width = context.innerHeight, height = context.innerWidth) {
    context.innerWidth = width
    context.innerHeight = height
    window.emit('resize')
    tick(1)
  }
  function point(type, clientX, clientY, pointerId = 1) {
    canvas.emit(type, { clientX, clientY, pointerId, pointerType: 'touch' })
  }
  function hold(x, y) {
    point('pointerdown', 160, 200)
    point('pointermove', 160 + x * 50, 200 + y * 50)
  }
  function walk(x, y, frames) {
    hold(x, y)
    tick(frames)
    point('lostpointercapture', 160, 200)
    tick(1)
  }
  // Drive to each waypoint using only relative joystick input, including turns.
  function driveMower(path) {
    const pos = player.position
    hold(0, 0)
    for (const [x, z] of path) {
      for (let n = 0; n < 600; n++) {
        const gap = Math.hypot(x - pos.x, z - pos.z)
        if (gap < .45 || get('lawnMeter').hidden && get('next').textContent !== 'Til Pers plen') break
        const target = Math.atan2(x - pos.x, z - pos.z)
        const diff = player.rotation.y - target
        const angle = Math.atan2(Math.sin(diff), Math.cos(diff))
        const side = Math.abs(angle) < .004 ? 0 : Math.sign(angle) * Math.min(1, .13 + Math.abs(angle) * 2.7)
        const ahead = Math.abs(angle) > .66 ? 0 : Math.min(1, .23 + gap * .45)
        point('pointermove', 160 + 34 * side, 200 - 34 * ahead)
        tick(1)
      }
    }
    point('pointerup', 160, 200)
    tick(14)
  }
  // Full speed except for the last fraction of a step at each corner.
  function follow(path, pace = speed, yaw = 0) {
    // A player can defer gifts without losing the option. Resume the same
    // direction after that modal, without advancing the simulated clock.
    const step = pace / 60
    for (let i = 1; i < path.length; i++) {
      const dx = path[i][0] - path[i - 1][0],
        dz = path[i][1] - path[i - 1][1]
      const length = Math.hypot(dx, dz),
        n = Math.ceil(length / step)
      if (!n) continue
      const direction = () => hold(...rotateInput((dx / (n * step)) * 0.68, (dz / (n * step)) * 0.68, -yaw))
      direction()
      for (let f = 0; f < n; f++) {
        if (get('firstCoin').open) {
          get('acceptQuest').onclick()
          direction()
        }
        if (get('firstSheep').open) {
          get('findFlock').onclick()
          direction()
        }
        if (get('offering').open) {
          get('later').onclick()
          direction()
        }
        tick(1)
      }
      point('lostpointercapture', 160, 200)
    }
  }
  return {
    get,
    kayak: (id) => river.get(id),
    tick,
    rotate,
    point,
    hold,
    driveMower,
    walk,
    follow,
    canvas,
    window,
    sizes,
    renders: () => renders,
    camera: () => worldCamera,
    deck: () => [machine.position.x, machine.position.z],
    pose: () => [player.position.x, player.position.z, player.rotation.y],
    key: (key, down) => window.emit(down ? 'keydown' : 'keyup', { key }),
    leave: () => window.emit('pagehide', {}),
    pointSaved: () => JSON.parse(saves.get('kirkereisen.sted.v1')),
    preferences: () => JSON.parse(saves.get('kirkereisen.innstillinger.v1')),
    helpSeen: () => saves.get('kirkereisen.spillehjelp.v1'),
    visits: () => JSON.parse(saves.get('kirkereisen.local.v1')),
    bag: () => JSON.parse(saves.get('kirkereisen.samling.v1')),
  }
}

test('Spillehjelp venter på landskapet, pauser styringen og viser berøringstips', async () => {
  const { get, tick, rotate, hold, pose, key, renders, helpSeen } = await startGame([], {}, {}, null, null, {
    firstVisit: true,
    location: { search: '?fps=1' },
    matchMedia: (q) => ({ matches: q === '(pointer: coarse)' }),
  })
  tick(3)
  const dialog = get('tutorial')
  assert.ok(get('rotate').open && !dialog.open)
  rotate()
  assert.ok(renders() > 0 && !dialog.open)
  tick(1)
  assert.ok(dialog.open)
  assert.match(get('tutorialTitle').textContent, /spillehjelp/)
  assert.match(get('tutorialProgress').textContent, /Berøringsskjerm/)
  const initial = pose(), frames = renders()
  key('w', true)
  key('m', true)
  hold(1, 0)
  tick(10)
  assert.equal(renders(), frames)
  assert.ok(!get('journal').open)
  get('tutorialNext').onclick()
  assert.match(get('tutorialText').textContent, /venstre side/)
  assert.match(get('tutorialTip').textContent, /høyre side/)
  rotate()
  assert.ok(dialog.open && get('rotate').open)
  rotate(568, 272)
  assert.equal(renders(), frames + 1, 'Tegn bakgrunnen på nytt når lerretet endrer størrelse')
  tick(3)
  assert.equal(renders(), frames + 1, 'Spillet skal fortsatt stå på pause')
  get('tutorialNext').onclick()
  assert.match(get('tutorialTitle').textContent, /gule pila/)
  get('tutorialNext').onclick()
  assert.match(get('tutorialText').textContent, /Levanger kirke/)
  assert.match(get('tutorialText').textContent, /portrettet/)
  assert.match(get('tutorialTip').textContent, /mynten/)
  get('tutorialBack').onclick()
  assert.match(get('tutorialProgress').textContent, /2 av 3/)
  get('tutorialClose').onclick()
  assert.equal(helpSeen(), '1')
  tick(10)
  assert.ok(!dialog.open && renders() > frames + 1)
  assert.deepEqual(pose(), initial)
})

test('iPhone beholder berøringstips ved museklikk fra Vis meg og Innstillinger', async () => {
  const { get, tick, rotate } = await startGame([], {}, {}, null, null, {
    firstVisit: true,
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X)', maxTouchPoints: 5 },
    matchMedia: q => ({ matches: q === '(pointer: fine)' || q === '(any-hover: hover)' }),
  })
  rotate(844, 390)
  tick(2)
  assert.match(get('tutorialProgress').textContent, /Berøringsskjerm/)
  const click = { pointerType: 'mouse' }
  get('tutorialNext').onclick(click)
  assert.ok(get('tutorial')['data-touch'])
  assert.match(get('tutorialText').textContent, /finger/)
  assert.match(get('tutorialTip').textContent, /høyre side/)
  get('tutorialNext').onclick(click)
  assert.match(get('tutorialTip').textContent, /kartet øverst til høyre/)
  get('tutorialNext').onclick(click)
  assert.match(get('tutorialText').textContent, /Trykk på portrettet/)
  assert.match(get('tutorialTip').textContent, /mynten/)
  get('tutorialClose').onclick()
  get('gear').onclick()
  get('tutorialOpen').onclick(click)
  assert.match(get('tutorialProgress').textContent, /Berøringsskjerm/)
  assert.match(get('tutorialText').textContent, /finger/)
})

test('Spillehjelp kan hoppes over og åpnes igjen med valgt styring og inndata', async () => {
  const { get, rotate, tick, helpSeen } = await startGame([], {}, {}, null, null, { firstVisit: true })
  rotate()
  tick(1)
  assert.match(get('tutorialProgress').textContent, /Tastatur og mus/)
  get('tutorialBack').onclick()
  assert.equal(helpSeen(), '1')
  tick(2)
  assert.ok(!get('tutorial').open)
  get('gear').onclick()
  get('tutorialOpen').onclick({ pointerType: 'mouse' })
  assert.match(get('tutorialText').textContent, /piltastene/)
  assert.match(get('tutorialTip').textContent, /museknappen/)
  get('tutorialClose').onclick()
  assert.ok(get('settings').open)
  get('turnAround').onchange()
  get('tutorialOpen').onclick({ pointerType: 'touch' })
  assert.match(get('tutorialText').textContent, /Dra til siden for å svinge/)
  get('tutorialClose').onclick()
  get('tutorialOpen').onclick({ pointerType: 'mouse' })
  assert.match(get('tutorialText').textContent, /Sving med A og D/)
  get('tutorialNext').onclick()
  assert.match(get('tutorialTip').textContent, /med M/)
  get('tutorialNext').onclick()
  assert.match(get('tutorialText').textContent, /Trykk E/)
  get('tutorialNext').onclick()
  assert.ok(!get('tutorial').open && !get('settings').open)
})

test('Kallenavn eller reisekode før start, deretter spillehjelp og Solgunn uten ny registrering', async () => {
  const reports = []
  const { get, rotate, tick, follow, key, walk, bag } = await startGame([], {}, {}, null, null, {
    firstVisit: true,
    location: { protocol: 'https:', origin: 'https://reise.kirkepass.no' },
    crypto: globalThis.crypto,
    fetch: async (url, opts) => {
      assert.ok(url.endsWith('/activity'))
      reports.push(JSON.parse(opts.body))
      return { ok: true }
    },
  })
  rotate()
  tick(2)
  assert.ok(get('welcome').open && !get('tutorial').open)
  assert.equal(get('welcomeShare').checked, true)
  get('welcomeShare').checked = false
  get('welcomeLoad').onclick()
  assert.ok(get('myJourney').open)
  get('journeyClose').onclick()
  assert.ok(get('welcome').open)
  const register = () => get('welcomeForm').onsubmit({ preventDefault() {} })
  get('welcomeNick').value = 'Bo'
  await register()
  assert.match(get('welcomeError').textContent, /3–16/)
  assert.ok(get('welcome').open)
  assert.equal(get('welcomeShare').checked, false)
  assert.equal(reports.length, 0)
  get('welcomeNick').value = 'Bodil'
  await register()
  assert.ok(!get('welcome').open, get('welcomeError').textContent)
  assert.equal(reports.length, 0)
  tick(1)
  tick(1)
  assert.ok(get('tutorial').open)
  for (let i = 0; i < 4; i++) get('tutorialNext').onclick()
  const path = [origin, [-3.6, 19], [0, 8], [-6, 8]]
  follow(path)
  tick(25)
  key('e', true)
  key('e', false)
  assert.ok(get('errand').open)
  assert.match(get('errandFrom').textContent, /Gudrun/)
  get('questYes').onclick()
  follow([[-6, 8], [-8, 8], [-8, 5]])
  for (const z of [5, -6]) {
    if (z < 0) follow([[-8, 5], [-8, z]])
    assert.equal(get('localTitle').textContent, 'Hent salmebok')
    get('localIcon').onclick()
  }
  follow([[-8, -6], [-8, 8], ...path.toReversed()])
  assert.equal(bag().jobs.gudrun.found.length, 2)
  assert.deepEqual(bag().coins, [])
  assert.deepEqual(bag().sheep, [])
  follow([origin, [-3.6, 30], [-8, 34], [-14, 38], [-20, 38], [-27, 45]])
  walk(-1, 1, 35)
  assert.ok(get('firstCoin').open)
  assert.equal(get('welcome').open, false)
  assert.ok(reports.length && reports[0].named)
  assert.ok(!JSON.stringify(reports).includes('Bodil'))
  assert.deepEqual(bag().coins, [0])
})

test('Berøring fra Levanger til Ytterøy og tilbake med skjermrotasjon underveis', async () => {
  const { get, tick, rotate, point, hold, follow, renders } = await startGame()
  tick(120)
  assert.ok(get('rotate').open)
  assert.equal(renders(), 0)
  rotate()
  assert.equal(get('next').textContent, 'Levanger kirke')
  tick(2)
  assert.ok(!get('tutorial').open, 'Ikke gjenta tilbudet når nettleseren har husket det')

  // Look right with the right thumb, then turn back towards the church.
  point('pointerdown', 500, 160, 2)
  point('pointermove', 814, 160, 2)
  tick(30)
  assert.ok(get('arrow').style.transform.startsWith('rotate(-'))
  // North stays on the red tip and all four letters share the same radius.
  function checkCompass(yaw) {
    const needle = Number(get('northDial').transform.match(/^rotate\((\S+) 40 40\)$/)[1])
    assert.ok(Math.abs(needle + (yaw * 180) / Math.PI) < 0.1)
    for (const [i, name] of ['N', 'E', 'S', 'W'].entries()) {
      const letter = get('dial' + name)
      const angle = (i * Math.PI) / 2 + (needle * Math.PI) / 180
      assert.ok(Math.abs(letter.x - (40 + 29.5 * Math.sin(angle))) < 1e-6)
      assert.ok(Math.abs(letter.y - (40 - 29.5 * Math.cos(angle))) < 1e-6)
    }
  }
  checkCompass(1.57)
  for (const dx of [628, 942, 1257, -157]) {
    point('pointermove', 500 + dx, 160, 2)
    tick(40)
    checkCompass(dx * 0.005)
  }
  point('pointermove', 500, 160, 2)
  point('lostpointercapture', 500, 160, 2)
  tick(80)

  hold(0, -1)
  tick(12)
  rotate()
  tick(100)
  rotate()
  tick(130)
  assert.equal(get('pad').style.display, 'none')
  assert.equal(get('mainCount').textContent, '0 / 14')

  follow([
    [origin[0], origin[1] - (12 * speed) / 60],
    [-3.6, 19],
    [0, 8],
  ])
  assert.equal(get('mainCount').textContent, '1 / 14')
  const church = get('pickups').children.find((b) => b.innerHTML.includes('#found-mainCount'))
  assert.equal(church['aria-label'], 'Du har funnet Levanger kirke')
  assert.match(church.innerHTML, /<small>Du har funnet<\/small><strong>Levanger kirke<\/strong>/)
  assert.doesNotMatch(church.innerHTML, /\+1/)
  assert.equal(get('toast').textContent, undefined)
  let removed = false
  church.remove = () => (removed = true)
  church.onanimationend({ target: church, pseudoElement: '::before' })
  church.onanimationend({ target: church.firstElementChild })
  assert.equal(removed, false)
  church.onanimationend({ target: church, pseudoElement: '' })
  assert.equal(removed, true)
  follow([
    [0, 8],
    [9, 8],
    [26, 8],
    [42, 8],
  ])
  assert.equal(get('mainCount').textContent, '2 / 14')
  follow([[42, 8], [26, 8], [9, 8], [-8, 8], landing(0)])
  assert.match(get('pack')['aria-label'], /Kollektpenger 0 av 500, 0 sølvmynter, 0 av 56 sauer/)
  const ferry = get('ferryIcon')
  assert.equal(get('action'), undefined)
  assert.ok(ferry.hidden)
  tick(23)
  assert.ok(!get('tools').hidden && !ferry.hidden)
  assert.equal(get('ferryTitle').textContent, 'Ta ferja')
  assert.equal(get('ferryDetail').textContent, 'Til Ytterøy · E')
  ferry.onclick()
  assert.ok(ferry.hidden && get('tools').hidden)
  tick(75)
  assert.equal(get('direction').textContent, 'På fjorden')
  assert.ok(get('arrow').hidden)
  get('open').onclick()
  assert.ok(get('journal').open && get('endHike').hidden && get('jump').hidden)
  get('tabBook').onclick()
  get('churchList').children[0].onclick()
  assert.ok(get('jump').hidden && get('jump').disabled)
  get('jump').onclick()
  assert.ok(get('journal').open)
  tick(600)
  get('close').onclick()

  // Stay in portrait longer than an entire crossing, then resume the remaining 12.75 seconds.
  rotate()
  const paused = renders()
  tick(400)
  assert.equal(renders(), paused)
  rotate()
  tick(757)
  assert.equal(get('direction').textContent, 'På fjorden')
  tick(12)
  assert.equal(get('next').textContent, 'Ytterøy kirke')
  assert.equal(get('arrow').hidden, false)

  get('view').onclick()
  await get('openRanks').onclick()
  get('rankTab7').onclick()
  get('regattaRoute').onclick()
  tick(3)
  assert.equal(get('next').textContent, 'Seilbåt på Ytterøy')
  const regattaDock = trials.flat().find(t => t.title === 'Ytterøy rundt').pos
  const shore = [landing(1), [-149, -158.5], [-158, -158.5], regattaDock]
  follow(shore)
  tick(23)
  assert.equal(get('localTitle').textContent, 'Ytterøy rundt')
  assert.ok(ferry.hidden && !get('localIcon').hidden)
  follow(shore.reverse())
  const path = [landing(1), ...roads[7]]
  follow(path)
  assert.equal(get('mainCount').textContent, '3 / 14')
  follow(path.reverse())
  tick(23)
  assert.equal(ferry.hidden, false)
  assert.equal(get('ferryDetail').textContent, 'Til Levanger · E')
  ferry.onclick()
  tick(850)
  assert.equal(get('toast').textContent, 'Tilbake i Levanger')
  assert.equal(get('mainCount').textContent, '3 / 14')
  get('count').onclick()
  get('churchList').children[2].onclick()
  assert.equal(get('jump').disabled, false)
  get('jump').onclick()
  tick(1)
  assert.equal(get('area').textContent, 'Ytterøy')
  assert.equal(get('next').textContent, 'Ytterøy kirke')
  assert.ok(
    get('pickups').children.some((b) => b['aria-label'] === 'Velkommen tilbake til Ytterøy kirke'),
  )
  assert.equal(get('mainCount').textContent, '3 / 14')
})

test('Kartet etter besøk på Tautra lar spilleren velge Vera uten å bli flyttet', async () => {
  const { get, rotate, tick, pose } = await startGame(['tautra-ruin'])
  rotate()
  const before = pose().slice(0, 2)
  get('open').onclick()
  assert.equal(get('hike'), undefined)
  assert.ok(get('endHike').hidden)
  get('tabBook').onclick()
  get('churchList').children[12].onclick()
  assert.equal(get('title').textContent, 'Vera kirke')
  assert.ok(get('jump').hidden)
  get('choose').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Vera kirke')
  assert.deepEqual(pose().slice(0, 2), before)
})

test('Rundt nordenden av Leksdalsvatnet med styrespak i begge retninger', async () => {
  const path = [
    [393, -334], [397, -355], [403, -373], [410, -376],
    [421, -375], [426, -364], [428, -351], [434, -337],
  ]
  const { rotate, tick, follow, pose } = await startGame([], { coins: [0] }, {}, path[0])
  rotate()
  tick(2)
  for (const turn of [path, path.toReversed()]) {
    follow(turn)
    const [x, z] = turn.at(-1)
    assert.ok(Math.hypot(pose()[0] - x, pose()[1] - z) < 0.15, 'Stoppet ved ' + pose())
  }
})

test('Løp med styrespak fra Stiklestad til Okkenhaug, uten hurtigreise, og klar for retur', async () => {
  const [start, finish] = courses[0].ends
  const spawn = [start.point[0] + 2, start.point[1]]
  const { get, rotate, tick, follow, pose, bag, key } = await startGame(['levanger'], { coins: [0] }, {}, spawn)
  rotate()
  tick(50)
  assert.ok(!get('tools').hidden && !get('localIcon').hidden)
  assert.equal(get('localTitle').textContent, 'Start løp')
  assert.equal(get('localDetail').textContent, 'Til Okkenhaug · E')
  get('localIcon').onclick()
  tick(2)
  assert.ok(get('tools').hidden && !get('runTimer').hidden)
  assert.equal(get('runTime').textContent, '0:00,00')
  follow([spawn, start.point])
  tick(10)
  assert.equal(get('next').textContent, 'Okkenhaug')
  assert.match(get('distance').textContent, /km$/)
  assert.notEqual(get('runTime').textContent, '0:00,00')
  get('count').onclick()
  get('churchList').children[sites.findIndex(s => s.id === 'levanger')].onclick()
  assert.ok(get('jump').hidden && get('jump').disabled)
  assert.match(get('status').textContent, /løpet/)
  get('jump').onclick()
  assert.ok(get('journal').open)
  get('close').onclick()
  const back = roads[5].toReversed()
  const route = [start.point, ...roads[6].slice(1), ...back.slice(1, back.findIndex(p => p[0] === 202)), finish.point]
  follow(route)
  tick(2)
  assert.ok(get('runTimer').hidden, 'Stoppet ved ' + pose())
  assert.ok(bag().runs.runstiklestad > 2000)
  assert.match(get('toast').textContent, /Ny personlig rekord/)
  tick(50)
  assert.ok(!get('tools').hidden && !get('localIcon').hidden)
  assert.equal(get('localTitle').textContent, 'Start løp')
  assert.equal(get('localDetail').textContent, 'Til Stiklestad · E')
  key('e', true)
  key('e', false)
  tick(2)
  assert.ok(!get('runTimer').hidden)
  assert.equal(get('next').textContent, 'Stiklestad')
  get('cancelRun').onclick()
  assert.ok(get('runTimer').hidden)
})

test('Fra Mule til Markabygd via Okkenhaug med styrespak og gammel myntsamling', async () => {
  const { fromMule, fromMarkabygd } = await import('../src/tomtvatnet.js')
  const path = [...fromMule, ...fromMarkabygd.toReversed().slice(1)]
  const { rotate, tick, follow, pose, bag } = await startGame([], { coins: [0] }, {}, path[0])
  rotate()
  tick(2)
  for (let i = 1; i < path.length; i++) {
    follow(path.slice(i - 1, i + 1))
    assert.ok(Math.hypot(pose()[0] - path[i][0], pose()[1] - path[i][1]) < 0.2, 'Stoppet ved ' + pose() + ' mot ' + path[i])
  }
  assert.equal(bag().coins.filter(id => id >= 400 && id < 410).length, 8)
  assert.equal(bag().coins.filter(id => id >= 410).length, 30)
  assert.ok(bag().coins.includes(0))
})

test('Hele turen Tautra–Vera med styrespak uten hopp eller økt fart', async () => {
  const checkpoint = {
    pos: roads[0][0],
    rotation: Math.PI,
    target: null,
    trail: 1,
    view: { yaw: 0, tilt: 0.018, distance: 5.05, overhead: false },
  }
  const { get, rotate, follow, renders, tick, pose, bag } =
    await startGame(['tautra-ruin'], {}, {}, null, checkpoint)
  rotate()
  assert.match(get('next').textContent, /^Vera · /)
  get('open').onclick()
  assert.equal(get('hike'), undefined)
  assert.equal(get('endHike').hidden, false)
  get('close').onclick()
  get('view').onclick()
  const start = renders()
  const atBear = roads[0].findIndex(([x, z]) => x === bear[0] && Math.abs(z - bear[1]) < 2)
  follow(roads[0].slice(0, atBear + 1))
  assert.ok(get('errand').open)
  assert.match(get('errandTitle').textContent, /bjørn/)
  assert.equal(bag().bear, 'search')
  get('questYes').onclick()
  tick(1)
  assert.ok(!get('bearIcon').hidden && !get('tools').hidden)
  assert.equal(get('bearTitle').textContent, 'Hva vil bjørnen?')
  get('bearIcon').onclick()
  assert.ok(get('errand').open)
  get('questYes').onclick()
  const here = () => pose().slice(0, 2)
  follow([here(), [1196, -126]])
  assert.ok(here()[0] < 1190.1 && valley(...here()) > 1)
  // Try leaving the road to get behind him.
  follow([here(), [1189, -129], [1195, -129]])
  assert.ok(valley(...here()) > 1)
  assert.ok(here()[0] < 1190.2)
  const detour = [[1187, -126], [1179.5, -122], [1179.5, -113], [1177, -110.5], [1177, -105], patches[0]]
  follow([here(), ...detour])
  assert.ok(get('bearIcon').hidden && !get('berriesIcon').hidden)
  assert.match(get('berriesTitle').textContent, /Plukk/)
  get('berriesIcon').onclick()
  assert.equal(bag().bear, 'carrying')
  follow([...detour].reverse())
  assert.match(get('berriesTitle').textContent, /Gi blåbær/)
  get('berriesIcon').onclick()
  assert.equal(bag().bear, 'fed')
  tick(85)
  follow([here(), ...roads[0].slice(atBear)])
  const seconds = (renders() - start) / 60
  assert.ok(seconds >= 300 && seconds <= 600)
  assert.match(get('toast').textContent, /turen er fullført/)
  console.log('Tautra–Vera med simulert gange, sekunder', seconds.toFixed(1))
})

test('Klokketårnet får navn ved første besøk og én velkomst ved hurtigreise', async () => {
  const { get, rotate, follow, tick, pose } = await startGame(['tautra-ruin'], {}, {}, roads[0][0])
  rotate()
  const before = pose()
  get('open').onclick()
  assert.equal(get('hike'), undefined)
  assert.ok(get('endHike').hidden)
  get('endHike').onclick()
  assert.ok(get('journal').open)
  get('close').onclick()
  assert.deepEqual(pose(), before)
  get('view').onclick()
  follow([...roads[0].slice(0, 2), ...roads[1]])
  tick(90)
  const messages = () => get('pickups').children.filter((b) => b.innerHTML.includes('Klokketårnet'))
  assert.equal(messages().length, 1)
  assert.equal(messages()[0]['aria-label'], 'Du har funnet Klokketårnet på Tautra')
  assert.match(messages()[0].innerHTML, /#found-poiCount/)
  assert.equal(get('poiCount').textContent, '2 / 7')
  get('count').onclick()
  get('otherList').children[3].onclick()
  get('jump').onclick()
  tick(90)
  assert.equal(messages().length, 2)
  assert.equal(messages()[1]['aria-label'], 'Velkommen tilbake til Klokketårnet på Tautra')
  assert.equal(get('poiCount').textContent, '2 / 7')
})

test('To fingre endrer bare kartet. Rotasjon og retur bevarer størrelsen og målet', async () => {
  const { get, tick, rotate, sizes, canvas, renders } = await startGame()
  rotate()
  const map = get('map')
  const bounds = () => map === get('map') && get('land').firstElementChild.viewBox.split(' ').map(Number)
  get('open').onclick()
  const previous = renders(),
    before = bounds()[2]
  function point(type, id, x, y) {
    map.emit('pointer' + type, { pointerId: id, button: 0, clientX: x, clientY: y })
  }
  point('down', 1, 300, 120)
  point('down', 2, 500, 120)
  point('move', 1, 190, 115)
  point('move', 2, 590, 125)
  assert.ok(bounds()[2] < before * 0.51)
  point('up', 1, 190, 115)
  const x = bounds()[0]
  point('move', 2, 635, 135)
  assert.ok(bounds()[0] < x)
  point('cancel', 2, 635, 135)
  map.emit('click', { clientX: 635, clientY: 135, pointerType: 'touch', detail: 1 })
  assert.ok(get('choice').hidden)
  const after = bounds()
  point('move', 2, 705, 145)
  assert.deepEqual(bounds(), after)
  assert.deepEqual(sizes, [[844, 390, 1]])
  tick(20)
  assert.equal(previous, renders())
  rotate()
  assert.ok(get('rotate').open && get('journal').open)
  rotate()
  assert.ok(!get('rotate').open && get('journal').open)
  get('fit').onclick()
  assert.equal(bounds()[2], before)
  get('tabBook').onclick()
  assert.equal(get('churchList').children.length, 14)
  assert.equal(get('otherList').children.length, 7)
  get('showDone').onclick()
  assert.equal(get('otherList').children.length, 0)
  get('showNew').onclick()
  get('otherList').children[2].onclick()
  assert.equal(get('title').textContent, 'Munkeby klosterruin')
  assert.ok(get('book').hidden)
  get('choose').onclick()
  tick(3)
  assert.ok(!get('journal').open)
  assert.equal(get('next').textContent, 'Munkeby klosterruin')
  assert.deepEqual(sizes.at(-1), [844, 390, 1])
  assert.equal(canvas.style.width, undefined)
  assert.equal(canvas.style.height, undefined)
  get('count').onclick()
  assert.ok(!get('book').hidden && get('mapScreen').hidden)
  get('churchList').children[6].onclick()
  assert.ok(get('jump').disabled)
  get('jump').onclick()
  assert.ok(get('journal').open)
  get('choose').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Frosta kirke')
  assert.equal(get('mainCount').textContent, '0 / 14')
})

test('Eget kartpunkt følger kartet, viser retning og fullføres uten å registrere besøk', async () => {
  const { get, rotate, tick, follow, pose } = await startGame()
  rotate()
  get('open').onclick()
  const map = get('map')
  const tap = (clientX, clientY) => {
    const data = { clientX, clientY, button: 0, pointerId: 1, pointerType: 'touch' }
    map.emit('pointerdown', data)
    map.emit('pointerup', data)
    map.emit('click', { ...data, detail: 1 })
  }
  get('locate').onclick()
  const [x, z, width] = get('land').firstElementChild.viewBox.split(' ').map(Number)
  const scale = map.getBoundingClientRect().width / width
  const goal = [origin[0], origin[1] - 10]
  const u = (goal[0] - x) * scale,
    v = (goal[1] - z) * scale
  tap(u, v)
  assert.equal(get('title').textContent, 'Kartpunkt')
  assert.equal(get('status').textContent, '400 m i luftlinje')
  assert.ok(!get('choice').hidden && !get('waypoint').hidden)
  assert.match(get('choice').className, /^popup (above|below|left|right)$/)
  assert.ok(parseFloat(get('choice').style.top) >= 0)
  assert.ok(parseFloat(get('choice').style.left) + get('choice').offsetWidth < 786)
  assert.ok(Math.abs(parseFloat(get('waypoint').style.left) - u) < 1e-6)
  assert.ok(Math.abs(parseFloat(get('waypoint').style.top) - v) < 1e-6)
  assert.ok(get('jump').hidden && get('jump').disabled)
  get('jump').onclick()
  assert.ok(get('journal').open)
  get('plus').onclick()
  assert.ok(parseFloat(get('waypoint').style.top) < v)
  get('choose').onclick()
  tick(1)
  assert.ok(!get('journal').open && !get('arrow').hidden)
  assert.equal(get('next').textContent, 'Kartpunkt')
  assert.deepEqual(pose().slice(0, 2), origin)
  get('open').onclick()
  assert.ok(get('choice').hidden && get('waypoint').hidden)
  assert.equal(get('distance').textContent, '400 m')
  tap(20, 22)
  get('close').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Kartpunkt')
  follow([origin, goal])
  tick(1)
  assert.equal(get('toast').textContent, 'Du er framme ved kartpunktet')
  assert.equal(get('next').textContent, 'Levanger kirke')
  assert.equal(get('mainCount').textContent, '0 / 14')
  assert.equal(get('poiCount').textContent, '0 / 7')
  get('open').onclick()
  assert.ok(get('choice').hidden && get('waypoint').hidden)
})

test('Alle seks butikkmerkene kan velges på kartet uten å gi besøk eller hurtigreise', async () => {
  const { get, rotate, tick, visits } = await startGame()
  rotate()
  for (const shop of shops) {
    get('open').onclick()
    const pin = get('pins').children.find((p) => p['aria-label'] === shop.name)
    assert.equal(pin?.hidden, false, shop.name)
    pin.onclick()
    assert.equal(get('title').textContent, shop.name)
    assert.ok(get('jump').hidden && get('jump').disabled && get('waypoint').hidden)
    get('choose').onclick()
    tick(2)
    assert.equal(get('next').textContent, shop.name)
    assert.deepEqual(visits(), [])
  }
})

test('Første besøk låser opp bare riktig sted. Ruinen bruker vanlige kartvalg', async () => {
  const { get, rotate, tick, follow } = await startGame()
  rotate()
  get('count').onclick()
  for (const list of ['churchList', 'otherList']) {
    for (const entry of get(list).children) {
      entry.onclick()
      assert.ok(get('jump').hidden && get('jump').disabled)
      get('jump').onclick()
      assert.ok(get('journal').open)
      get('tabBook').onclick()
    }
  }
  assert.ok(get('endHike').hidden)
  get('endHike').onclick()
  assert.ok(get('journal').open && !get('book').hidden)
  get('otherList').children[1].onclick()
  assert.equal(get('title').textContent, 'Tautra klosterruin')
  assert.match(get('status').textContent, /^Ikke besøkt · /)
  assert.ok(get('jump').disabled)
  get('choose').onclick()
  tick(1)
  assert.equal(get('area').textContent, 'Levanger')
  assert.equal(get('next').textContent, 'Tautra klosterruin')
  assert.equal(get('poiCount').textContent, '0 / 7')
  follow([origin, [-3.6, 19], [0, 8]])
  get('open').onclick()
  get('locate').onclick()
  const pins = get('pins').children
  pins.find((p) => p['aria-label'] === 'Levanger kirke · Besøkt').onclick()
  assert.ok(!get('jump').hidden && !get('jump').disabled)
  assert.ok(get('waypoint').hidden)
  pins.find((p) => p['aria-label'] === 'Levanger kapell · Ikke besøkt').onclick()
  assert.ok(get('jump').hidden && get('jump').disabled)
  get('tabBook').onclick()
  get('churchList').children[1].onclick()
  assert.equal(get('jump').disabled, true)
  get('tabBook').onclick()
  get('churchList').children[0].onclick()
  get('jump').onclick()
  tick(1)
  assert.ok(!get('journal').open)
  assert.equal(get('next').textContent, 'Levanger kirke')
  assert.equal(get('mainCount').textContent, '1 / 14')
  get('count').onclick()
  get('clear').onclick()
  get('again').onclick()
  get('count').onclick()
  get('churchList').children[0].onclick()
  assert.equal(get('jump').disabled, true)
})

test('Lagrede besøk åpner hurtigreise til egne interessepunkter og ingen andre', async () => {
  const { get, rotate, tick } = await startGame(['gevik', 'aker'])
  rotate()
  get('count').onclick()
  get('otherList').children[4].onclick()
  assert.equal(get('jump').disabled, false)
  get('jump').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Klokketårnet på Gevik')
  assert.equal(get('poiCount').textContent, '2 / 7')
  get('count').onclick()
  get('otherList').children[6].onclick()
  assert.equal(get('title').textContent, 'Norske Skog Skogn')
  assert.ok(get('jump').disabled)
  get('tabBook').onclick()
  get('otherList').children[5].onclick()
  assert.equal(get('jump').disabled, false)
  get('jump').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Aker Solutions Verdal')
  get('open').onclick()
  assert.ok(get('endHike').hidden)
  get('endHike').onclick()
  assert.ok(get('journal').open && get('jump').hidden && get('choice').hidden)
  get('close').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Aker Solutions Verdal')
})

test('Et pass fra 0.4 beholder 18 funn og får to nye industribesøk i tillegg til kapellet', async () => {
  const original = sites.filter((s) => s.id !== 'verdalsora').map((s) => s.id)
  const { get, tick, rotate, follow, pose, bag, driveMower } = await startGame(original)
  rotate()
  get('count').onclick()
  assert.equal(get('progress').textContent, '18 av 21 besøkt')
  assert.equal(get('mainCount').textContent, '13 / 14')
  get('churchList').children[13].onclick()
  assert.ok(get('jump').disabled)
  get('choose').onclick()
  tick(1)
  assert.equal(get('next').textContent, 'Verdalsøra kapell')
  const selected = get('toast').textContent
  get('view').onclick()
  follow([
    origin,
    ...roads[0].slice(178, 191),
    roads[6][10],
    ...roads[6].slice(4, 10).reverse(),
    roads[12][1],
  ])
  tick(1)
  assert.equal(get('mainCount').textContent, '14 / 14')
  assert.equal(get('toast').textContent, selected)
  assert.ok(get('pickups').children.some((b) => b['aria-label'] === 'Du har funnet Verdalsøra kapell'))
  assert.equal(get('next').textContent, 'Aker Solutions Verdal')
  get('count').onclick()
  assert.equal(get('progress').textContent, '19 av 21 besøkt')
  get('churchList').children[13].onclick()
  assert.equal(get('jump').disabled, false)
  get('tabBook').onclick()
  get('churchList').children[12].onclick()
  assert.ok(get('jump').hidden && get('jump').disabled)
  assert.match(get('status').textContent, /bjørnen/)
  get('jump').onclick()
  assert.ok(get('journal').open)
  get('close').onclick()
  tick(180)
  assert.ok(!get('errand').open && get('perIcon').hidden, 'Fri inngang til kapellet')
  follow([pose().slice(0, 2), [255.65, -130.3]])
  tick(180)
  assert.ok(get('errand').open)
  assert.match(get('errandFrom').textContent, /Per kirketjener/)
  get('questLater').onclick()
  tick(190)
  assert.ok(!get('errand').open)
  assert.ok(!get('perIcon').hidden)
  assert.equal(get('perTitle').textContent, 'Snakk med Per')
  get('perIcon').onclick()
  get('questYes').onclick()
  assert.equal(bag().per, 'search')
  const trip = [
    pose().slice(0, 2),
    [255, -131],
    [263, -131],
    [269, -136],
    [272, -149],
    [274, -160],
    [274, -170],
    [277, -178],
    [mower[0] - 3.2, mower[1]],
  ]
  follow(trip.slice(0, 5))
  assert.equal(get('perIcon').hidden, true)
  follow(trip.slice(4))
  for (let i = 0; i < 610 && get('mowerIcon').hidden; i++) tick(1)
  assert.ok(!get('mowerIcon').hidden)
  assert.equal(get('mowerTitle').textContent, 'Hent gressklipperen')
  get('mowerIcon').onclick()
  assert.equal(bag().per, 'found')
  assert.equal(get('purse').textContent, bag().coins.length + ' / 500')
  assert.equal(get('silver').textContent, '20')
  tick(2)
  assert.equal(get('next').textContent, 'Til Pers plen')
  driveMower(trip.slice(3, -1).reverse())
  assert.equal(bag().per, 'mowing')
  assert.ok(!get('errand').open && get('lawnMeter').value > 0)
  assert.ok(get('perIcon').hidden && get('mowerIcon').hidden)
  get('count').onclick()
  get('clear').onclick()
  get('again').onclick()
  assert.equal(bag().per, 'idle')
  assert.equal(bag().bear, 'waiting')
})

test('Fra Levanger til Mule. Bank én gang, få 20 mynter og passér 50 før gavevalget', async () => {
  const { get, tick, rotate, follow, key, bag } = await startGame([], {
    coins: Array.from({ length: 32 }, (_, i) => 200 + i),
  })
  rotate()
  const road = yardPoint(-0.18, 8.8)
  follow([origin, ...roads[0].slice(178, 186), road])
  tick(30)
  assert.equal(get('area').textContent, 'Mule')
  assert.ok(get('knockIcon').hidden)
  follow([road, yardPoint(-0.18, 5.2)])
  tick(30)
  assert.ok(!get('knockIcon').hidden)
  assert.equal(get('knockTitle').textContent, 'Bank på døra')
  const before = bag().coins
  assert.ok(before.length >= 30 && before.length < 50)
  key('e', true)
  assert.ok(get('borgeReward').open && !get('offering').open)
  assert.match(get('borgeRewardPops').children[0].innerHTML, /found-silver.*\+20/)
  assert.deepEqual(bag().coins, before)
  assert.ok(bag().borge)
  get('thankBorge').onclick()
  assert.ok(get('offering').open)
  get('causes').children[1].onclick()
  assert.equal(get('giver').textContent, '50')
  assert.equal(get('balance').textContent, String(before.length - 30))
  assert.ok(get('donate').hidden)
  tick(30)
  assert.ok(get('knockIcon').hidden)
  get('knockIcon').onclick()
  assert.ok(!get('borgeReward').open)
  assert.equal(get('purse').textContent, before.length + ' / 500')
  assert.equal(get('silver').textContent, '20')
  get('count').onclick()
  get('clear').onclick()
  get('again').onclick()
  assert.equal(bag().borge, false)
  assert.equal(get('purse').textContent, '0 / 500')
})

test('Reiseboka viser én aktiv fane og lukker hele boka fra topplisten', async () => {
  const { get } = await startGame()
  const nav = ['tabMap', 'tabBook', 'seePack', 'openRanks']
  get('open').onclick()
  for (const [i, page] of [[0,'journal'],[1,'journal'],[2,'satchel'],[3,'ranks'],[1,'journal'],[2,'satchel'],[0,'journal'],[3,'ranks']]) {
    get(nav[i]).onclick()
    assert.deepEqual(['journal','satchel','ranks'].filter(id=>get(id).open), [page])
    assert.deepEqual(nav.filter(id=>get(id)['aria-pressed']==='true'), [nav[i]])
  }
  get('rankClose').onclick()
  assert.ok(!get('satchel').open && !get('journal').open && !get('ranks').open)
})

test('Mynt 50, utsatt gave, fiskelykke ved kaia og full nullstilling på mobil', async () => {
  const { get, tick, rotate, follow, walk, bag, key, pose } = await startGame([], {
    coins: Array.from({ length: 49 }, (_, i) => 21 + i),
  }, {}, beforeCoin)
  rotate()
  walk(0, -1, 41)
  assert.ok(get('offering').open)
  assert.match(get('offeringPops').children[0].innerHTML, /found-purse/)
  assert.equal(get('firstCoin').open, false)
  assert.match(get('giftTitle').textContent, /Gi 50 mynter i kollekt/)
  assert.equal(get('giftLeft').textContent, '50 mynter i pungen')
  assert.ok(get('giftPicker').hidden)
  get('later').onclick()
  get('pack').onclick()
  assert.ok(get('satchel').open && !get('donate').hidden)
  assert.equal(get('donate').textContent, 'Gi 50 mynter i kollekt')
  get('donate').onclick()
  get('causes').children[2].onclick()
  assert.equal(get('wallet').textContent, '50 / 500')
  assert.equal(get('giver').textContent, '50')
  assert.equal(get('balance').textContent, '0')
  assert.ok(get('donate').hidden && get('giftDot').hidden)
  assert.equal(get('giftList').children[2].innerHTML, 'Kirkens SOS<b>50</b>')
  assert.equal(get('toast').textContent, 'Kollekt · 50 mynter til Kirkens SOS')
  assert.deepEqual(bag().gifts, [{ recipient: 2, amount: 50 }])
  get('packClose').onclick()
  follow([
    pose().slice(0, 2),
    [-30, 48], [-20, 38], [-14, 38], [-8, 34], [-3.6, 30],
    [-3.6, 19],
    [0, 8],
    [-8, 8],
    [-8, -11],
    [-4, -11],
  ])
  tick(1)
  assert.equal(get('cast'), undefined)
  assert.equal(get('castIcon').hidden, true)
  tick(24)
  assert.equal(get('castIcon').hidden, false)
  assert.equal(get('waterName').textContent, 'Trondheimsfjorden')
  assert.equal(get('castDetail').textContent, 'Kast ut snøret')
  assert.equal(get('rise'), undefined)
  get('castIcon').onclick()
  assert.equal(get('fishPlace').textContent, 'Trondheimsfjorden')
  assert.ok(get('tools').hidden)
  tick(6)
  get('reel').onclick()
  assert.equal(get('fishMessage').textContent, 'For tidlig!')
  assert.equal(get('fishShare').hidden, true)
  tick(40)
  get('reel').onclick()
  for (let j = 0; j < 2700 && get('fishMessage').textContent !== 'Fisken slapp unna'; j++) tick(1)
  assert.equal(get('fishMessage').textContent, 'Fisken slapp unna')
  tick(40)
  get('reel').onclick()
  tick(90)
  assert.equal(get('fishJerk').hidden, false)
  get('fishJerk').onclick()
  tick(2)
  assert.equal(get('fishMessage').textContent, 'Du lokker med agnet')
  key('r', true)
  key('r', false)
  tick(2)
  assert.equal(get('fishMessage').textContent, 'Fisken skvatt!')
  rotate()
  tick(800)
  rotate()
  const reel = get('reel')
  function waitForBite() {
    for (let j = 0; j < 2700 && get('fishMessage').textContent !== 'Dra inn nå!'; j++) tick(1)
    assert.equal(get('fishMessage').textContent, 'Dra inn nå!')
  }
  const total = () => Object.values(bag().fish).reduce((a, b) => a + b.count, 0)
  waitForBite()
  reel.emit('pointerdown', { button: 0, pointerId: 3, pointerType: 'mouse' })
  tick(210)
  reel.emit('pointerup', { pointerId: 3 })
  reel.onclick({ detail: 1 })
  assert.equal(get('fishMessage').textContent, 'Snøret røk!')
  assert.equal(get('lineMeter').hidden, true)
  assert.equal(total(), 0)
  key('e', true)
  key('e', false)
  waitForBite()
  const press = () => reel.emit('pointerdown', { button: 0, pointerId: 1, pointerType: 'touch' })
  press()
  tick(25)
  assert.equal(total(), 0)
  assert.equal(get('lineMeter').hidden, false)
  assert.match(get('lineLeft').textContent, /m igjen/)
  const tension = () => parseFloat(get('lineNeedle').style.left)
  const level = tension()
  reel.emit('pointerup', { pointerId: 2 })
  tick(5)
  assert.ok(tension() > level)
  reel.emit('pointercancel', { pointerId: 1 })
  tick(15)
  assert.ok(tension() < level)
  key(' ', true)
  tick(20)
  rotate()
  const paused = tension()
  tick(180)
  assert.equal(tension(), paused)
  rotate()
  tick(10)
  assert.ok(tension() < paused)
  key(' ', false)
  for (let i = 0; i < 25 && !get('lineMeter').hidden; i++) {
    const k = i % 3 === 1 ? 'e' : ' '
    if (i % 3 === 0) press()
    else key(k, true)
    for (let j = 0; j < 140 && !get('lineMeter').hidden && tension() < 64; j++) tick(1)
    if (!get('lineMeter').hidden) assert.equal(get('fishMessage').textContent, 'Slipp nå!')
    if (i % 3 === 0) reel.emit('pointerup', { pointerId: 1 })
    else key(k, false)
    tick(37)
  }
  assert.equal(total(), 1)
  const { length, weight } = Object.values(bag().fish).find((fish) => fish.count)
  const label = weight < 1000 ? weight + ' g' : (weight / 1000).toFixed(2).replace('.', ',') + ' kg'
  const [name, size] = get('fishMessage').textContent.split('\n')
  assert.match(name, /^(Torsk|Sei|Hyse|Sjøørret)$/)
  assert.equal(size.replaceAll('\u00a0', ' '), `${length} cm · ${label}`)
  assert.ok(get('fishList').children.some((row) => row.innerHTML.includes(`<td>${label}</td>`)))
  assert.ok(get('pickups').children.some((b) => b.innerHTML.includes('#found-fish')))
  assert.equal(get('caughtTypes').textContent, '1 / 8')
  assert.equal(bag().fish.Orret.count, 0)
  assert.equal(get('fishShare').hidden, false)
  get('fishQuit').onclick()
  assert.equal(get('fishShare').hidden, true)
  get('count').onclick()
  get('clear').onclick()
  get('again').onclick()
  assert.equal(total(), 0)
  assert.deepEqual(bag().coins, [])
  assert.deepEqual(bag().gifts, [])
  follow([origin, [-3.6, 30], [-8, 34], [-14, 38], [-20, 38], [-27, 45]])
  assert.deepEqual(bag().coins, [])
  walk(-1, 1, 35)
  assert.ok(get('firstCoin').open)
  assert.ok(!get('welcome').open)
})

test('Bygg bru uten tre viser hogsttipset over spilleren mens fiskeknappen er synlig', async () => {
  const bank = trials.flat().find(t => t.title === 'Bygg bru').pos
  const { get, rotate, tick } = await startGame([], {}, {}, bank)
  rotate(568, 272)
  tick(30)
  assert.ok(!get('bridgeIcon').hidden && !get('castIcon').hidden)
  get('bridgeIcon').onclick()
  tick(2)
  const toast = get('toast')
  assert.ok(!toast.hidden)
  assert.match(toast.textContent, /Hogg tre.*0 av 3/)
  const bottom = parseInt(toast.style.top) + toast.offsetHeight
  const [, y] = get('tools').style.transform.match(/-?[\d.]+/g).map(Number)
  assert.ok(bottom < 272 * 0.41 && bottom < y)
})

test('Stans ved treet, trykk på øksa og vent på treff. Skjermrotasjon pauser hogsten', async () => {
  const { rotate, follow, get, tick, bag, walk } = await startGame()
  rotate()
  follow([origin, [-3.6, 32.21], [-14.7, 32.21]])
  assert.ok(get('tools').hidden && get('workIcon').hidden)
  tick(24)
  assert.ok(!get('workIcon').hidden)
  assert.equal(get('workTitle').textContent, 'Hogg tre')
  assert.equal(get('workDetail').textContent, '')
  walk(1, 0, 3)
  assert.ok(get('workIcon').hidden && get('tools').hidden)
  tick(24)
  get('workIcon').onclick()
  get('workIcon').onclick()
  tick(40)
  assert.ok(get('tools').hidden)
  assert.ok(!bag().cut?.length)
  rotate()
  tick(180)
  assert.ok(!bag().cut?.length)
  rotate()
  tick(28)
  assert.ok(!bag().cut?.length)
  tick(46)
  assert.ok(!bag().cut?.length)
  tick(46)
  assert.deepEqual(bag().cut, ['-1633,3221'])
  assert.ok(get('pickups').children.some((b) => b.innerHTML.includes('#found-timber')))
  tick(80)
  assert.ok(get('workIcon').hidden)
  assert.equal(bag().cut.length, 1)
})

test('Styrespaken slipper på åpen mark uten lostpointercapture og tar imot neste finger', async () => {
  const { get, rotate, tick, hold, pose, point, window } = await startGame([], { coins: [0] })
  rotate()
  const pad = get('pad')
  const start = pose()
  hold(0.54, -0.84)
  tick(5)
  assert.ok(pose()[0] > start[0] && pose()[1] < start[1])
  assert.equal(pad.style.display, 'flex')
  // Finger two adjusts the view and lifts. Finger one must keep moving.
  point('pointerdown', 515, 190, 2)
  point('pointermove', 530, 190, 2)
  window.emit('pointerup', { pointerId: 2 })
  window.emit('touchend', { touches: [{}] })
  const moving = pose()
  tick(3)
  assert.notDeepEqual(pose(), moving)
  assert.equal(pad.style.display, 'flex')
  // Simulate only the release, without the browser's separate capture-loss notification.
  window.emit('pointerup', { pointerId: 1 })
  const stopped = pose()
  tick(6)
  assert.deepEqual(pose(), stopped)
  assert.equal(pad.style.display, 'none')
  assert.equal(pad.firstElementChild.style.transform, '')
  point('pointerdown', 93, 251, 3)
  point('pointermove', 55, 251, 3)
  point('lostpointercapture', 198, 151, 1)
  tick(6)
  assert.equal(pad.style.left, '93px')
  assert.ok(pose()[0] < stopped[0])
  window.emit('pointercancel', { pointerId: 3 })
  assert.equal(pad.style.display, 'none')
  const cancelled = pose()
  tick(5)
  assert.deepEqual(pose(), cancelled)
})

test('Tapt berøring, nye fingre og lange trykk på styrespaken', async () => {
  const { get, rotate, tick, canvas, window, point, pose, leave } = await startGame(
    [],
    { coins: [0] },
    {},
    [315, -124],
  )
  rotate()
  const pad = get('pad')
  const captured = new Set()
  canvas.setPointerCapture = (id) => captured.add(id)
  canvas.hasPointerCapture = (id) => captured.has(id)
  const press = (id, x = 140) => {
    canvas.emit('pointerdown', {
      pointerType: 'touch',
      pointerId: id,
      clientX: x,
      clientY: 238,
      isPrimary: true,
    })
    point('pointermove', x + 7, 238, id)
  }

  // A long steady hold has no intermediate move events.
  const x = pose()[0]
  press(8)
  tick(300)
  assert.ok(pose()[0] > x + 5)
  assert.equal(pad.style.display, 'flex')

  // No up/cancel or lostcapture event arrived, but capture itself was revoked.
  captured.delete(8)
  const beforeLoss = pose()
  tick(4)
  assert.deepEqual(pose(), beforeLoss)
  assert.equal(pad.style.display, 'none')

  // A second simultaneous contact cannot steal the stick. A new primary
  // touch can recover it even when the old capture still looks active.
  press(9)
  point('pointerdown', 55, 230, 10)
  assert.equal(pad.style.left, '140px')
  press(11, 70)
  assert.equal(pad.style.left, '70px')
  window.emit('pointercancel', { pointerId: 9 })
  assert.equal(pad.style.display, 'flex')
  window.emit('touchcancel', { touches: [] })
  assert.equal(pad.style.display, 'none')
  press(12)
  window.emit('touchend', { touches: [] })
  assert.equal(pad.style.display, 'none')
  press(13)
  press(13, 123)
  assert.equal(pad.style.left, '123px')
  window.emit('blur', {})
  assert.equal(pad.style.display, 'none')
  press(14)
  leave()
  assert.equal(pad.style.display, 'none')
})

test('Synkronisert bildevisning er valgfri på mobil og huskes uavhengig av Høy kvalitet', async () => {
  let reloads = 0
  const phone = {
    location: { search: '', reload() { reloads++ } },
    matchMedia: q => ({ matches: q === '(pointer: coarse)' }),
  }
  const a = await startGame([], {}, { graphics: 'quality', sync: false }, null, null, {
    ...phone, expectDesynchronized: true,
  })
  a.rotate()
  a.get('gear').onclick()
  assert.equal(a.get('syncRow').hidden, false)
  assert.equal(a.get('syncDisplay').checked, false)
  assert.equal(a.get('syncAction').hidden, true)
  a.get('syncDisplay').checked = true
  a.get('syncDisplay').onchange()
  assert.deepEqual(a.preferences(), { graphics: 'quality', sync: true })
  assert.equal(a.get('syncAction').hidden, false)
  assert.equal(reloads, 0)
  a.get('syncAction').onclick()
  assert.equal(reloads, 1)
  const b = await startGame([], {}, a.preferences(), null, null, phone)
  b.rotate()
  b.get('gear').onclick()
  assert.equal(b.get('graphics').value, 'quality')
  assert.equal(b.get('syncDisplay').checked, true)
  assert.equal(b.get('syncAction').hidden, true)
  b.get('syncDisplay').checked = false
  b.get('syncDisplay').onchange()
  assert.deepEqual(b.preferences(), { graphics: 'quality', sync: false })
  assert.equal(b.get('syncAction').hidden, false)
})

test('Tannhjul, sving på stedet, diagonal sving og bytte tilbake til fri bevegelse', async () => {
  const { rotate, get, pose, hold, tick, walk, key, preferences, renders } = await startGame([], {}, {}, null, null, {
    location: { search: '?fps=1&sync=1' },
    matchMedia: q => ({ matches: q === '(pointer: coarse)' }),
  })
  rotate()
  assert.ok(get('walkSideways').checked)
  const initial = pose()
  hold(1, 0)
  get('gear').onclick()
  assert.equal(get('pad').style.display, 'none')
  const frames = renders()
  key('m', true)
  key('w', true)
  tick(30)
  assert.ok(get('settings').open && !get('journal').open)
  assert.equal(renders(), frames)
  get('turnAround').onchange()
  assert.deepEqual(preferences(), { steering: 'turn' })
  assert.equal(get('graphics').value, 'auto')
  get('graphics').value = 'speed'
  get('graphics').onchange()
  assert.equal(get('antialiasNote').hidden, false)
  assert.deepEqual(preferences(), { steering: 'turn', graphics: 'speed' })
  assert.equal(get('syncDisplay').checked, true)
  assert.equal(get('syncAction').hidden, true)
  assert.deepEqual(preferences(), { steering: 'turn', graphics: 'speed' })
  rotate()
  rotate()
  assert.ok(get('settings').open)
  get('settingsClose').onclick()
  tick(6)
  assert.deepEqual(pose(), initial)
  get('performance').hidden = true
  key('F3', true)
  tick(90)
  assert.equal(get('performance').hidden, false)
  assert.match(get('performance').textContent, /60 bilder\/s · nivå 3/)
  assert.match(get('performance').textContent, /Median 16.7 · p95 16.7 · p99 16.7 · maks 16.7 ms/)
  assert.match(get('performance').textContent, /4 kall · 20 trekanter · 0 programmer/)
  key('F3', true)
  assert.equal(get('performance').hidden, true)
  // A horizontal drag reaches the same full turn rate as a held key.
  walk(1, 0, 30)
  assert.deepEqual(pose().slice(0, 2), origin)
  assert.ok(Math.abs(pose()[2] - Math.PI + 1.1) < 1e-6)
  key('a', true)
  tick(30)
  key('a', false)
  assert.ok(Math.abs(pose()[2] - Math.PI) < 1e-6)
  key('ArrowRight', true)
  key('ArrowUp', true)
  tick(15)
  key('ArrowRight', false)
  key('ArrowUp', false)
  const [x, z, yaw] = pose()
  assert.ok(x > origin[0] && z < origin[1] && yaw < Math.PI)
  walk(-0.6, -0.8, 12)
  assert.ok(pose()[2] > yaw && pose()[1] < z)
  get('gear').onclick()
  get('walkSideways').onchange()
  get('settingsClose').onclick()
  assert.equal(preferences().steering, 'free')
  assert.equal(preferences().graphics, 'speed')
  get('view').onclick()
  const before = pose()
  walk(-1, 0, 8)
  assert.ok(pose()[0] < before[0])
  assert.equal(pose()[1], before[1])
})

test('Lagret styring, første kollektmynt og pause til spilleren svarer Solgunn', async () => {
  const { get, rotate, pose, hold, key, tick, bag, renders, walk } = await startGame(
    [],
    {},
    { steering: 'turn', graphics: 'speed' },
    beforeCoin,
  )
  rotate()
  assert.equal(get('graphics').value, 'speed')
  get('graphics').value = 'quality'
  get('graphics').onchange()
  assert.equal(get('antialiasNote').hidden, false)
  get('graphics').value = 'speed'
  get('graphics').onchange()
  assert.equal(get('antialiasNote').hidden, true)
  assert.ok(get('turnAround').checked)
  hold(0, -1)
  tick(45)
  assert.ok(get('firstCoin').open && !get('offering').open)
  assert.match(get('firstCoinPops').children[0].innerHTML, /found-purse/)
  assert.equal(bag().coins.length, 1)
  assert.equal(get('pad').style.display, 'none')
  assert.match(get('pack')['aria-label'], /Kollektpenger 1 av 500/)
  const first = pose(),
    frames = renders()
  key('ArrowLeft', true)
  key('c', true)
  tick(90)
  assert.equal(frames, renders())
  assert.ok(!get('satchel').open)
  rotate()
  rotate()
  assert.ok(get('firstCoin').open)
  get('acceptQuest').onclick()
  tick(30)
  assert.deepEqual(pose(), first)
  walk(0, 1, 10)
  assert.ok(pose()[1] > first[1] && pose()[2] === first[2])
  walk(0, -1, 15)
  assert.ok(!get('firstCoin').open)
  assert.equal(bag().coins.length, 1)
  get('count').onclick()
  get('clear').onclick()
  get('again').onclick()
  assert.ok(get('turnAround').checked)
  walk(0, -1, 40)
  assert.ok(!get('firstCoin').open)
  assert.deepEqual(bag().coins, [])
})

test('Julepakken ved Levanger åpnes på berøring og gir bare ti mynter ved dobbelttrykk', async () => {
  const { churchTrees } = await import('../src/christmas.js')
  const { gift } = churchTrees.find(p => p.id === 'levanger')
  let clock = Date.parse('2026-12-24T12:00:00Z')
  const Christmas = class extends Date { static now() { return clock } }
  const { get, rotate, tick, bag, key } = await startGame(['levanger'],
    { coins: Array.from({ length: 40 }, (_, i) => i) }, {}, gift, null, { Date: Christmas })
  rotate()
  tick(50)
  assert.equal(get('localTitle').textContent, 'Åpne julegave')
  assert.doesNotMatch(get('localDetail').textContent, /\d|mynt/i)
  assert.ok(!get('localIcon').hidden)
  get('localIcon').onclick()
  get('localIcon').onclick()
  assert.equal(get('purse').textContent, '40 / 500')
  assert.equal(get('silver').textContent, '10')
  clock += 400
  tick(2)
  assert.ok(!get('offering').open)
  clock += 900
  tick(2)
  assert.ok(get('offering').open)
  get('later').onclick()
  tick(45)
  key('e', true)
  key('e', false)
  assert.deepEqual(bag().presents, ['levanger'])
  assert.equal(get('purse').textContent, '40 / 500')
  assert.equal(get('silver').textContent, '10')
  assert.ok(get('localIcon').hidden)
})

test('Gjenbesøk viser navnet én gang per ankomst, også med lagret kirkefunn', async () => {
  const { get, rotate, follow, tick } = await startGame(['levanger'], { coins: [0] })
  rotate()
  const count = () =>
    (get('pickups').children ?? []).filter(
      (b) => b['aria-label'] === 'Velkommen tilbake til Levanger kirke',
    ).length
  follow([origin, [-3.6, 19], [0, 8]])
  assert.equal(count(), 1)
  tick(210)
  follow([
    [0, 8],
    [0, 8.75],
    [0, 8],
  ])
  assert.equal(count(), 1)
  follow([
    [0, 8],
    [0, 13],
    [0, 8],
  ])
  assert.equal(count(), 2)
  assert.equal(get('mainCount').textContent, '1 / 14')
  assert.equal(get('toast').textContent, undefined)
})

test('Gullsteinen forklares én gang, veksles hos gullsmeden og kan ikke tømmes på nytt', async () => {
  const at = [72.6, 57.38]
  const { get, tick, rotate, bag } = await startGame(
    [],
    { coins: Array.from({ length: 48 }, (_, i) => i) },
    {},
    at,
  )
  rotate()
  tick(25)
  assert.ok(get('goldStory').open && bag().goldIntro)
  get('goldOk').onclick()
  tick(1)
  assert.ok(!get('pickIcon').hidden && get('workIcon').hidden)
  get('pickIcon').onclick()
  tick(30)
  assert.deepEqual(bag().gold, {})
  // First four impacts leave the stone intact. Presses while busy cannot speed it up.
  tick(35)
  for (let strike = 1; strike <= 4; strike++) {
    assert.deepEqual(bag().gold, {})
    assert.ok(get('pickIcon').hidden)
    get('pickIcon').onclick()
    if (strike < 4) tick(46)
  }
  tick(39)
  assert.deepEqual(bag().gold, {})
  tick(6)
  const values = Object.values(bag().gold)
  assert.equal(values.length, 1)
  const [award] = values
  assert.ok(award >= 5 && award <= 25)
  const goldBadges = get('pickups').children.filter((el) => el.innerHTML.includes('#found-gold'))
  assert.equal(goldBadges.length, 1)
  assert.equal(goldBadges[0]['aria-label'], 'Gullklumper +' + award)
  assert.ok(goldBadges[0].innerHTML.includes('</svg>+' + award + '</span>'))
  assert.doesNotMatch(get('toast').textContent ?? '', /gull|verdt/i)
  assert.equal(get('gold').textContent, award + ' i sekken')
  assert.ok(!get('offering').open)
  tick(35)
  assert.ok(!get('offering').open)
  assert.equal(get('purse').textContent, '48 / 500')
  assert.deepEqual(bag().ore, Object.keys(bag().gold))
  tick(80)
  assert.ok(get('pickIcon').hidden)
  const after = await startGame([], bag(), {}, at)
  after.rotate()
  after.tick(45)
  assert.ok(!after.get('goldStory').open && after.get('pickIcon').hidden)
  assert.deepEqual(after.bag().gold, bag().gold)
  const shop = await startGame([], after.bag(), {}, [31.7, 6.65])
  shop.rotate()
  shop.tick(50)
  assert.equal(shop.get('smithIcon').hidden, false)
  shop.get('smithIcon').onclick()
  assert.ok(shop.get('market').open)
  assert.equal(shop.get('marketRate').textContent, '1 mynt per gullklump')
  assert.equal(shop.get('marketTotal').textContent, award + ' gullklumper')
  assert.equal(shop.get('sell').textContent, 'Selg alt for ' + award + ' mynter')
  shop.get('sell').onclick()
  shop.tick(10)
  assert.ok(shop.get('offering').open)
  assert.equal(shop.get('gold').textContent, '0 i sekken')
  assert.equal(shop.get('goldSold').textContent, 'Solgt for ' + award + ' mynter')
  assert.equal(shop.get('purse').textContent, '48 / 500')
  assert.equal(shop.get('silver').textContent, String(award))
  assert.deepEqual(shop.bag().ore, [])
  shop.get('later').onclick()
  shop.get('sell').onclick()
  assert.equal(shop.get('purse').textContent, '48 / 500')
  assert.equal(shop.get('silver').textContent, String(award))
  const next = await startGame([], bag(), {}, [-241.13749, 263.7])
  next.rotate()
  next.tick(45)
  assert.ok(!next.get('goldStory').open && !next.get('pickIcon').hidden)
})

test('Pers plen klippes med gass og styring. Funnet og klippingen gir 20 mynter hver', async () => {
  const { get, tick, rotate, bag, follow, pose, camera, driveMower } = await startGame(
    [],
    { per: 'done', coins: [0] },
    {},
    [255, -130.9],
  )
  rotate()
  tick(2)
  assert.ok(!get('lawnIcon').hidden)
  assert.equal(get('lawnTitle').textContent, 'Spør om plenjobben')
  get('lawnIcon').onclick()
  assert.match(get('errandText').textContent, /20 mynter/)
  get('questYes').onclick()
  tick(1)
  assert.equal(bag().per, 'mowing')
  assert.equal(get('lawnMeter').hidden, false)
  assert.ok(camera().isPerspectiveCamera)
  assert.equal(get('view')['aria-label'], 'Vis hele plenen')
  assert.equal(get('view')['data-wide'], false)
  get('view').onclick()
  tick(2)
  assert.ok(camera().isOrthographicCamera)
  const here = () => pose().slice(0, 2)
  driveMower([[263, -131], [267, -129.5], [268.4, -128.5]])
  for (let j = 0; j < 9 && bag().per === 'mowing'; j++) {
    const x = 269 + j, end = j % 2 ? -128.5 : -146.5
    driveMower([[x, end]])
    if (j === 2) assert.ok(get('lawnMeter').value > 20 && get('lawnMeter').value < 55)
  }
  assert.equal(bag().per, 'finished', 'Klippet ' + get('lawnMeter').value + ' % ved ' + here())
  assert.equal(get('purse').textContent, bag().coins.length + ' / 500')
  assert.equal(get('silver').textContent, '20')
  assert.deepEqual(bag().lawn, [])
  if (camera().isPerspectiveCamera) get('view').onclick()
  tick(2)
  follow([here(), [270, -138], [269, -136], [263, -131], [255, -131]])
  tick(3)
  assert.ok(!get('payIcon').hidden)
  assert.equal(get('payTitle').textContent, 'Hent 20 mynter')
  get('payIcon').onclick()
  assert.equal(bag().per, 'paid')
  assert.equal(get('purse').textContent, bag().coins.length + ' / 500')
  assert.equal(get('silver').textContent, '40')
  get('questYes').onclick()
  tick(30)
  assert.ok(get('payIcon').hidden && get('lawnMeter').hidden)
  get('payIcon').onclick()
  assert.equal(get('purse').textContent, bag().coins.length + ' / 500')
  assert.equal(get('silver').textContent, '40')
})

test('Prøvemenyen krever kode, styrer klipperen relativt til kjøreretningen og bevarer reisen', async () => {
  const attempts = [], opened = []
  const { get, tick, rotate, pose, deck, walk, bag, visits, camera } = await startGame(
    ['levanger'],
    { coins: [1, 8, 18], sheep: [2], per: 'search' },
    { steering: 'turn' },
    null, null, {
      location: { origin: 'https://reise.kirkepass.no' }, AbortController,
      fetch: async (url, opts) => {
        if (url.startsWith('./.herenow/data/')) return Response.json({ records: [] })
        if (url.endsWith('/drives')) {
          const { id, index } = JSON.parse(opts.body)
          opened.push([id, index])
          return Response.json({rev:null,plan:null})
        }
        assert.ok(url.endsWith('/admin'))
        const { pin, op, token } = JSON.parse(opts.body)
        if (op === 'statistics') {
          assert.ok(token)
          return Response.json({ total: 5, named: 4, day: 1, week: 3, churches: 2, average: 750, tasks: [1,3] })
        }
        attempts.push(pin)
        return pin === '246813' ? Response.json({ token: crypto.randomUUID() }) : new Response(null, { status: 401 })
      },
    },
  )
  rotate()
  tick(4)
  const home = pose(),
    original = bag(),
    originalVisits = visits()
  const click = (id) => get(id).onclick()
  const enter = async (digits) => {
    for (const n of digits) await get('pinKeys').children[Number(n) - 1].onclick()
  }
  click('trialOpen')
  await enter('5859')
  assert.equal(get('pinDots').textContent, '●●●●○○')
  assert.deepEqual(attempts, [])
  await enter('11')
  assert.ok(get('trialSelect').hidden)
  click('trialRanks')
  assert.ok(get('trialAdmin').hidden)
  assert.match(get('pinStatus').textContent, /Feil/)
  await enter('246813')
  assert.equal(get('trialSelect').hidden, false)
  click('trialStats')
  await new Promise(r => setImmediate(r))
  assert.equal(get('trialReport').hidden, false)
  assert.equal(get('reportTotals').children.length, 7)
  assert.equal(get('reportTasks').children[0].children[0].textContent, 'Blåbær til bjørnen')
  click('trialRanks')
  assert.equal(get('trialReport').hidden, true)
  assert.equal(get('reportTotals').children.length, 0)
  assert.equal(get('trialAdmin').hidden, false)
  assert.ok(get('trialCards').hidden)
  assert.deepEqual(bag(), original)
  click('trialTab5')
  assert.equal(get('trialMachines').hidden, false)
  assert.equal(get('trialCards').hidden, true)
  assert.equal(get('trialMachines').children.length, 2)
  let previous
  for (const [group, id] of ['selmar', 'kaare'].entries()) {
    const [title, ...buttons] = get('trialMachines').children[group].children
    const name = group ? 'Kåre' : 'Selmar'
    assert.ok(title.innerHTML.includes(name))
    assert.equal(buttons.length, 41)
    for (const [i, button] of buttons.entries()) {
      const label = 'Brett ' + (i + 1)
      assert.equal(button.textContent, String(i + 1))
      assert.equal(button['aria-label'], name + ' · ' + label)
      button.onclick()
      assert.equal(button['aria-current'], 'true')
      if (previous) assert.equal(previous['aria-current'], 'false')
      previous = button
      assert.ok(get('repair').open && get('trials').open)
      await new Promise(r => setImmediate(r))
      assert.deepEqual(opened.shift(), [id, i])
      assert.equal(get('driveEdit').hidden, false)
      assert.equal(get('repairTitle').textContent, group ? 'Papirmaskin 1' : 'Selmars drivverk')
      assert.equal(get('repairLevel').textContent, label)
      click('driveEdit')
      assert.equal(get('repair')['data-editor'], 'true')
      assert.equal(get('repairLevel').textContent, label)
      click('repairClose')
      assert.equal(get('repairLevel').textContent, label)
      click('driveSolution')
      click('driveTest')
      assert.equal(get('mechanicFinish').hidden, false)
      tick(1)
      click('repairClose')
      assert.ok(get('trials').open)
    }
  }
  assert.equal(opened.length, 0)
  assert.deepEqual(bag(), original)
  function choose(i, j) {
    if (!get('trials').open) click('trialOpen')
    assert.ok(get('trials').open)
    click('trialTab' + i)
    assert.equal(get('trialMachines').hidden, true)
    assert.equal(get('trialCards').hidden, false)
    assert.equal(get('trialCards').children.length, trials[i].length)
    get('trialCards').children[j].onclick()
    tick(30)
  }
  choose(0, 0)
  assert.ok(get('hud')['data-lawn'])
  assert.ok(camera().isPerspectiveCamera)
  const start = deck()
  walk(0.11, -1, 90)
  assert.ok(Math.abs(deck()[0] - start[0]) < 0.01 && deck()[1] < start[1] - 2.9)
  assert.equal(get('view')['aria-label'], 'Vis hele plenen')
  assert.equal(get('view')['data-wide'], false)
  click('view')
  tick(2)
  assert.equal(get('view')['aria-label'], 'Vis spillkamera')
  assert.equal(get('view')['data-wide'], true)
  assert.ok(camera().isOrthographicCamera)
  const forwardEnd = deck()
  walk(0, 1, 90)
  tick(8)
  assert.ok(Math.abs(deck()[0] - start[0]) < .01)
  assert.ok(deck()[1] > forwardEnd[1] + 2.9 && deck()[1] < start[1])
  click('view')
  tick(2)
  assert.ok(camera().isPerspectiveCamera)
  const [x, z, beforeTurn] = pose()
  walk(1, 0, 30)
  assert.ok(Math.abs(pose()[2] - beforeTurn) > 0.7)
  const turnDistance = Math.hypot(pose()[0] - x, pose()[1] - z)
  assert.ok(turnDistance > .3 && turnDistance < .9)
  assert.ok(Math.hypot(deck()[0] - start[0], deck()[1] - start[1]) > 1)
  for (let i = 0; i < 3; i++)
    for (let j = Number(i === 0); j < 6; j++) {
      const trips = ['Finn gull', 'Ta ferja', 'Fisk i fjorden', 'Hogg tre', 'Bygg bru', 'Bank på døra']
      choose(i, i === 1 ? trials[i].findIndex(t => t.title === trips[j]) : j)
      if ((i === 0 && j === 3) || (i === 2 && j < 3)) walk(0, -1, 50)
      const expected = [
        ['', 'Tydelig motordur', 'perIcon', 'errand', 'berriesIcon', 'berriesIcon'],
        ['goldStory', 'ferryIcon', 'castIcon', 'workIcon', 'bridgeIcon', 'knockIcon'],
        ['firstCoin', 'offering', 'firstSheep', 'onSummit', 'onSummit', 'journal'],
      ][i][j]
      if (i === 0 && j === 1) assert.equal(get('next').textContent, expected)
      else if (expected.endsWith('Icon')) assert.equal(get(expected).hidden, false, expected)
      else {
        assert.ok(get(expected).open, expected)
        get(expected).close()
      }
      if (i === 1 && j === 4) {
        click('bridgeIcon')
        assert.equal(get('toast').textContent, 'Brua er klar!')
        tick(2)
      }
      assert.deepEqual(bag(), original)
      assert.deepEqual(visits(), originalVisits)
    }
  choose(1, trials[1].findIndex(t => t.title === 'Seil fritt'))
  assert.equal(get('sailHeadline').textContent, 'Fri seiling')
  assert.ok(!get('sailIntroActions').hidden && !get('sailFree').hidden)
  click('sailFree')
  tick(3)
  assert.ok(!get('sailOpenMap').hidden)
  click('sailPause')
  click('sailBack')
  tick(24)
  assert.deepEqual(bag(), original)
  choose(1, trials[1].findIndex(t => t.title === 'Seil fra Levanger'))
  assert.deepEqual(pose().slice(0, 2), [8, -16])
  assert.equal(get('localTitle').textContent, 'Seilbåt')
  click('localIcon')
  assert.equal(get('sailStart').textContent, 'Seil regatta')
  assert.match(get('sailSubtitle').textContent, /Fra Levanger/)
  click('sailFree')
  tick(4)
  assert.equal(get('sailFreeCount').textContent, '1/8')
  assert.ok(!get('sailLook').hidden)
  click('sailPause')
  click('sailBack')
  tick(24)
  assert.equal(get('localTitle').textContent, 'Seil videre')
  assert.deepEqual(bag(), original)
  choose(1, trials[1].findIndex(t => t.title === 'Skjækerfossen'))
  assert.equal(get('castIcon').hidden, false)
  choose(1, trials[1].findIndex(t => t.title === 'Gruvegangen'))
  walk(0, -1, 84)
  tick(35)
  assert.ok(get('goldStory').open)
  get('goldStory').close()
  tick(4)
  assert.equal(get('pickIcon').hidden, false)
  assert.deepEqual(bag(), original)
  for (let j = 0; j < 6; j++) {
    choose(3, j)
    const icon = j < 3 ? 'tradeIcon' : 'smithIcon'
    assert.equal(get(icon).hidden, false, 'shop ' + j)
    click(icon)
    assert.ok(get('market').open)
    assert.match(get('sell').textContent, j < 3 ? /8 mynter/ : /25 mynter/)
    click('sell')
    tick(32)
    assert.equal(get('purse').textContent, '1 / 500')
    assert.equal(get('silver').textContent, j < 3 ? '8' : '25')
    click(icon)
    assert.ok(get('sell').hidden)
    click('marketClose')
    assert.deepEqual(bag(), original)
  }
  for (const [i, kind] of ['Eple', 'Bringebær'].entries()) {
    choose(2, 6 + i)
    assert.ok(get('strideBoost').hidden)
    walk(0, -1, i === 1 ? 44 : 28)
    assert.equal(get('strideBoost').hidden, false, kind)
    assert.equal(get('boostName').textContent, kind)
    const badge = get('pickups').children.at(-1)
    assert.equal(badge['aria-label'], kind + ' +10 sek')
    assert.ok(badge.innerHTML.includes(i ? '#ripe-berry' : '#ripe-apple'))
    const pausedFill = get('boostMeter').style.transform
    assert.equal(get('boostTime').textContent, '10 s')
    click('open')
    tick(90)
    assert.equal(get('boostTime').textContent, '10 s')
    assert.equal(get('boostMeter').style.transform, pausedFill)
    click('close')
    const from = pose()
    walk(0, 1, 10)
    const to = pose()
    assert.ok(Math.abs(Math.hypot(to[0] - from[0], to[1] - from[1]) - (speed * 1.5) / 6) < 0.03, kind)
    const meter = get('boostMeter').style.transform
    const underFoot = get('strideBoost').style.top
    assert.match(underFoot, /^min\(\d+px/)
    tick(120)
    assert.equal(get('strideBoost').hidden, false)
    assert.equal(get('boostTime').textContent, '8 s')
    assert.notEqual(get('boostMeter').style.transform, meter)
    click('view')
    tick(4)
    assert.notEqual(get('strideBoost').style.top, underFoot)
    click('view')
    tick(480)
    assert.equal(get('strideBoost').hidden, true)
    assert.deepEqual(bag(), original)
  }
  choose(2, trials[2].findIndex((t) => t.title === 'Kollektmester'))
  walk(0, -1, 50)
  assert.ok(get('coinMaster').open && !get('offering').open)
  assert.equal(get('purse').textContent, '500 / 500')
  assert.equal(get('silver').textContent, '0')
  click('masterClose')
  assert.ok(get('offering').open && !get('giftPicker').hidden)
  click('giftMax')
  assert.equal(get('giftTitle').textContent, 'Gi 500 mynter i kollekt')
  get('causes').children[0].onclick()
  assert.equal(get('giver').textContent, '500')
  assert.equal(get('coinScore').textContent, '500')
  assert.deepEqual(bag(), original)
  choose(2, trials[2].findIndex((t) => t.title === 'Ti på topp'))
  assert.ok(get('onSummit').open && !get('victory').hidden && !get('useScope').hidden)
  assert.equal(get('purse').textContent, '0 / 500')
  assert.equal(get('silver').textContent, '200')
  assert.ok(!get('offering').open)
  click('leaveSummit')
  assert.ok(get('offering').open)
  click('later')
  tick(45)
  assert.ok(!get('localIcon').hidden && get('workIcon').hidden)
  assert.equal(get('localTitle').textContent, 'Se i kikkerten')
  assert.deepEqual(bag(), original)
  click('trialOpen')
  click('trialRanks')
  assert.equal(get('trialPin').hidden, false)
  assert.equal(get('trialAdmin').hidden, true)
  click('trialClose')
  click('trialOpen')
  click('trialBack')
  tick(5)
  assert.deepEqual(pose(), home)
  assert.deepEqual(bag(), original)
  assert.deepEqual(visits(), originalVisits)
  assert.equal(get('purse').textContent, '3 / 500')
  click('trialOpen')
  assert.equal(get('trialPin').hidden, false)
})

test('Bringebær og eple gir samlet tid som også telles ned ved en trestamme', async () => {
  // Straight south through the edge of a berry bush and into the apple tree.
  const { get, rotate, walk, pose } = await startGame([], { coins: [0] }, {}, [-539.55, 240.95])
  rotate()
  walk(0, 1, 40)
  assert.equal(get('boostName').textContent, 'Bringebær')
  assert.equal(get('boostTime').textContent, '10 s')
  walk(0, 1, 170)
  assert.equal(get('boostName').textContent, 'Eple')
  assert.equal(get('boostTime').textContent, '17 s')
  const atTree = pose()
  const fill = get('boostMeter').style.transform
  walk(0, 1, 24)
  assert.ok(get('workIcon').hidden)
  // A browser removes each badge at the end of its CSS animation.
  get('pickups').replaceChildren()
  walk(0, 1, 96)
  assert.equal(get('workIcon').hidden, false)
  assert.deepEqual(pose(), atTree)
  assert.notEqual(get('boostMeter').style.transform, fill)
  assert.equal(get('boostTime').textContent, '15 s')
  walk(0, -1, 60)
  assert.equal(get('boostTime').textContent, '14 s')
  assert.ok(Math.abs(pose()[1] - atTree[1] + speed * 1.5) < 0.01)
})

test('En lokal reise fortsetter der spilleren var og Min reise stopper tastaturstyring', async () => {
  const original = { coins: [4], sheep: [2] }
  const first = await startGame(['levanger'], original)
  first.rotate()
  first.walk(0, -1, 23)
  assert.equal(first.get('view')['aria-label'], 'Vis oversikt')
  first.get('view').onclick()
  assert.equal(first.get('view')['data-wide'], true)
  first.tick(2)
  first.leave()
  const point = first.pointSaved()
  assert.deepEqual(point.pos, first.pose().slice(0, 2))
  assert.equal(point.view.overhead, true)
  assert.deepEqual(first.bag(), original)
  const second = await startGame(['levanger'], original, {}, null, point)
  second.rotate()
  second.tick(2)
  assert.deepEqual(second.pose().slice(0, 2), point.pos)
  assert.ok(second.camera().isOrthographicCamera)
  assert.equal(second.get('view')['aria-label'], 'Vis nærbilde')
  assert.equal(second.get('view')['data-wide'], true)
  second.key('v', true)
  second.key('v', false)
  second.tick(2)
  assert.ok(second.camera().isPerspectiveCamera)
  assert.equal(second.get('view')['aria-label'], 'Vis oversikt')
  assert.equal(second.get('view')['data-wide'], false)
  second.get('gear').onclick()
  second.get('journeyOpen').onclick()
  assert.ok(second.get('myJourney').open)
  assert.match(second.get('journeyStats').textContent, /1 mynt/)
  second.key('m', true)
  assert.equal(second.get('journal').open, false)
  second.get('journeyClose').onclick()
  second.get('settingsClose').onclick()
  second.tick(1)
  assert.deepEqual(second.pose().slice(0, 2), point.pos)
})

test('Fri seiling · mobillenken venter på liggende skjerm og lar turen starte med ett trykk', async () => {
  const { get, tick, rotate, bag } = await startGame([], { coins: [2], harbors: ['ekne'] }, {}, null, null, {
    preview: 'Seil fritt',
    location: { protocol: 'https:', origin: 'https://supple-cipher-24yp.here.now' },
    matchMedia: q => ({ matches: q === '(pointer: coarse)' }),
  })
  tick(3)
  assert.ok(get('rotate').open)
  rotate(740, 360)
  tick(4)
  assert.ok(!get('sailIntro').hidden && !get('welcome').open && !get('trials').open)
  assert.equal(get('sailHeadline').textContent, 'Fri seiling')
  assert.match(get('sailTips').textContent, /venstre side/)
  assert.equal(get('sailPortCount').textContent, '0/8 brygger')
  get('sailFree').onclick()
  tick(4)
  get('sailOpenMap').onclick()
  assert.equal(get('sailPorts').children.length, 9)
  get('sailPorts').children[1].onclick()
  tick(2)
  assert.equal(get('sailTarget').textContent, 'Ytterøy øst')
  get('sailPause').onclick()
  get('sailBack').onclick()
  tick(24)
  get('localIcon').onclick()
  assert.equal(get('sailHeadline').textContent, 'Ytterøy rundt')
  assert.ok(!get('sailIntroActions').hidden)
  assert.deepEqual(bag().harbors, ['ekne'])
})

test('Fri seiling · se rundt med høyre tommel, behold kursen og styr samtidig', async () => {
  const { get, tick, rotate, camera, window } = await startGame([], { coins: [0] }, {}, null, null, { preview: 'Seil fra Levanger' })
  rotate(844, 390)
  tick(24)
  get('localIcon').onclick()
  get('sailFree').onclick()
  tick(10)
  const look = get('sailLook'), helm = get('sailHelm'), reset = get('sailRecenter')
  const view = camera().quaternion.clone()
  const heading = () => get('sailLocalBoat').getAttribute('transform').split('rotate(')[1]
  const initial = heading()
  const right = { pointerId: 27, clientX: 490, clientY: 160, preventDefault() {} }
  const left = { ...right, pointerId: 5, clientX: 90 }
  look.onpointerdown(right)
  look.onpointermove({ ...right, clientX: 770, clientY: 218 })
  look.onpointerup(right)
  tick(32)
  assert.ok(camera().quaternion.angleTo(view) > 1.5 && !reset.hidden)
  assert.equal(heading(), initial)
  assert.equal(helm.getAttribute('aria-valuenow'), '0')
  reset.onclick()
  tick(35)
  assert.ok(camera().quaternion.angleTo(view) < 0.02 && reset.hidden)
  helm.onpointerdown(left)
  helm.onpointermove({ ...left, clientX: 120 })
  look.onpointerdown(right)
  look.onpointermove({ ...right, clientX: 605 })
  look.onpointercancel(right)
  tick(10)
  assert.ok(!reset.hidden && Number(helm.getAttribute('aria-valuenow')) > 0)
  assert.notEqual(heading(), initial)
  helm.onpointerup(left)
  get('sailOpenMap').onclick()
  get('sailMapClose').onclick()
  window.emit('keydown', { key: 'c', code: 'KeyC' })
  window.emit('keyup', { key: 'c', code: 'KeyC' })
  tick(30)
  assert.ok(reset.hidden)
})

test('Fri seiling · velg brygge, legg til og seil hjem i vanlig reise', () => visitHarbor(false))
test('Fri seiling · bryggene du finner i prøven lagres bare i prøven', () => visitHarbor(true))

async function visitHarbor(trial) {
  const { pos } = trials.flat().find(t => t.title === 'Ytterøy rundt')
  const { get, tick, rotate, pose, bag } = await startGame([], { coins: [0], regatta: 13179, regattaManual: 14800 },
    {}, pos, null, trial ? { preview: 'Seil fritt' } : {})
  rotate()
  tick(24)
  if (!trial) get('localIcon').onclick()
  get('sailFree').onclick()
  tick(3)
  assert.ok(get('sailChart').hidden && !get('sailOpenMap').hidden && get('sailLand').hidden)
  assert.equal(get('sailTarget').textContent, 'Fri seiling')
  get('sailPause').onclick()
  assert.ok(get('sailRestart').hidden && get('sailFinishRanks').hidden)
  get('sailResume').onclick()
  tick(2)
  get('sailChoose').onclick()
  assert.ok(!get('sailAtlas').hidden && get('sailHud').hidden)
  get('sailPorts').children[2].onclick()
  tick(1)
  assert.equal(get('sailTarget').textContent, 'Ytterøy vest')
  get('sailOpenMap').onclick()
  get('sailClearCourse').onclick()
  tick(1)
  assert.equal(get('sailTarget').textContent, 'Fri seiling')
  function visit(i, title) {
    get('sailOpenMap').onclick()
    const before = get('sailSeaBoat').getAttribute('transform')
    tick(20)
    get('sailMapClose').onclick()
    get('sailOpenMap').onclick()
    assert.equal(get('sailSeaBoat').getAttribute('transform'), before)
    get('sailPorts').children[i].onclick()
    tick(1)
    const helm = get('sailHelm')
    const finger = { pointerId: 8, clientX: 100, clientY: 300, preventDefault() {} }
    helm.onpointerdown(finger)
    for (let j = 0; j < 400 && get('sailLand').hidden; j++) {
      const angle = parseFloat(get('sailArrow').style.transform.slice(7))
      const turn = Math.min(1, Math.abs(angle) * 1.5)
      const dx = Math.sign(angle) * (4 + 38 * (Math.sqrt(0.25 + 2 * turn) - 0.5))
      helm.onpointermove({ ...finger, clientX: finger.clientX + dx })
      tick(1, 150)
    }
    assert.ok(!get('sailLand').hidden)
    assert.equal(get('sailPierName').textContent, title)
    get('sailLand').onclick()
    tick(24)
    assert.ok(!get('hud').hidden && get('regatta').hidden)
    assert.equal(bag().regatta, 13179)
    assert.equal(bag().regattaManual, 14800)
    assert.deepEqual(bag().harbors ?? [], trial ? [] : ['east'])
  }
  visit(1, 'Ytterøy øst · Ny brygge')
  assert.equal(get('localTitle').textContent, 'Seil videre')
  const east = pose()
  assert.deepEqual(east.slice(0, 2), [-98, -152])
  get('open').onclick()
  const piers = get('labels').children.filter(el => el.className === 'landmark pierPin')
  assert.equal(piers.filter(el => !el.hidden).length, 0)
  const eastern = piers.find(el => el.textContent === 'Brygge · Ytterøy øst')
  get('locate').onclick()
  get('plus').onclick()
  assert.ok(!eastern.hidden)
  eastern.onclick()
  assert.match(get('status').textContent, /Regatta eller fri seiling/)
  get('close').onclick()
  tick(24)
  get('localIcon').onclick()
  assert.match(get('sailSubtitle').textContent, /Fra Ytterøy øst/)
  get('sailStart').onclick()
  tick(4)
  assert.equal(get('sailTarget').textContent, 'Regattastart')
  get('sailPause').onclick()
  get('sailBack').onclick()
  tick(24)
  assert.deepEqual(pose(), east)
  get('localIcon').onclick()
  get('sailFree').onclick()
  tick(3)
  visit(0, 'Ytterøy')
  assert.equal(get('localTitle').textContent, 'Ytterøy rundt')
  get('localIcon').onclick()
  assert.equal(get('sailPortCount').textContent, '1/8 brygger')
  get('sailStart').onclick()
  tick(2)
  assert.ok(!get('sailChart').hidden && get('sailOpenMap').hidden && get('sailLand').hidden)
  assert.equal(get('sailTarget').textContent, 'Port 1/15')
}

function finishRegatta(get, tick) {
  const helm = get('sailHelm')
  const finger = { pointerId: 8, clientX: 100, clientY: 300, preventDefault() {} }
  helm.onpointerdown(finger)
  // Follow the on-screen arrow, without moving the boat directly.
  for (let j = 0; j < 1900 && get('sailVeil').hidden; j++) {
    const angle = parseFloat(get('sailArrow').style.transform.slice(7))
    const turn = Math.min(1, Math.abs(angle) * 1.5)
    const dx = Math.sign(angle) * (4 + 38 * (Math.sqrt(0.25 + 2 * turn) - 0.5))
    helm.onpointermove({ ...finger, clientX: finger.clientX + dx })
    tick(1, 150)
  }
  assert.match(get('sailStage').textContent, /15 av 15/)
}

test('Ytterøy rundt · Auto fra Levanger til start og manuell regatta til mål', async () => {
  const { get, tick, rotate, pose, bag } = await startGame([], { coins: [0], regatta: 13500 }, {}, null, null,
    { preview: 'Seil fra Levanger' })
  rotate(740, 360)
  tick(24)
  const shore = pose()
  get('localIcon').onclick()
  tick(3)
  assert.ok(!get('sailFree').hidden && !get('sailIntroActions').hidden)
  get('sailStart').onclick()
  tick(4)
  assert.ok(get('sailChart').hidden && get('sailRestart').hidden)
  assert.equal(get('sailTarget').textContent, 'Regattastart')
  assert.equal(get('sailCountdown').textContent, '')
  assert.match(get('sailLocalBoat').getAttribute('transform'), /^translate\(8 -25/)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'false')
  get('sailAuto').onclick()
  tick(3)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'true')
  assert.doesNotMatch(get('sailSignal').textContent, /Autoseil-lista/)
  get('sailPause').onclick()
  assert.equal(get('sailStage').textContent, 'Til regattastart · Fra Levanger')
  assert.match(get('sailResult').textContent, /Auto slås av ved startlinja/)
  get('sailRestart').onclick()
  assert.ok(!get('sailVeil').hidden && get('sailChart').hidden)
  get('sailResume').onclick()
  tick(2)
  get('sailOpenMap').onclick()
  assert.equal(get('sailRaceCourse').getAttribute('aria-pressed'), 'true')
  assert.match(get('sailSeaRoute').getAttribute('d'), /L-142 -128$/)
  get('sailClearCourse').onclick()
  tick(2)
  assert.equal(get('sailTarget').textContent, 'Fri seiling')
  get('sailOpenMap').onclick()
  get('sailRaceCourse').onclick()
  tick(2)
  assert.equal(get('sailTarget').textContent, 'Regattastart')
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'true')
  const helm = get('sailHelm')
  const finger = { pointerId: 7, clientX: 100, clientY: 200, preventDefault() {} }
  helm.onpointerdown(finger)
  let frames = 0
  while (get('sailChart').hidden && frames++ < 700) {
    const angle = parseFloat(get('sailArrow').style.transform.slice(7))
    const turn = Math.min(1, Math.abs(angle) * 1.5)
    const dx = Math.sign(angle) * (4 + 38 * (Math.sqrt(0.25 + 2 * turn) - 0.5))
    helm.onpointermove({ ...finger, clientX: finger.clientX + dx })
    tick(1, 150)
  }
  assert.ok(frames > 100 && !get('sailChart').hidden && get('sailOpenMap').hidden)
  assert.equal(get('sailTarget').textContent, 'Port 1/15')
  assert.equal(get('sailCountdown').textContent, '3')
  assert.equal(get('sailClass').textContent, 'Manuell')
  assert.match(get('sailSignal').textContent, /Auto slått av/)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'false')
  assert.equal(get('sailTime').textContent, '0:00,00')
  assert.equal(helm.getAttribute('aria-valuenow'), '0')
  tick(12, 150)
  assert.equal(get('sailTime').textContent, '0:00,00')
  tick(24, 150)
  assert.match(get('sailTime').textContent, /^0:0[12],/)
  assert.equal(get('sailClass').textContent, 'Manuell')
  assert.doesNotMatch(get('sailSignal').textContent, /Autoseil-lista/)
  finishRegatta(get, tick)
  assert.match(get('sailStage').textContent, /^Manuell/)
  await get('sailFinishRanks').onclick()
  assert.equal(get('regattaManual').getAttribute('aria-pressed'), 'true')
  assert.ok(get('regattaBest').textContent.includes(get('sailTitle').textContent))
  get('rankClose').onclick()
  assert.equal(get('sailBack').textContent, 'Tilbake til Levanger')
  get('sailBack').onclick()
  tick(24)
  assert.deepEqual(pose(), shore)
  assert.equal(bag().regatta, 13500)
})

test('Ytterøy rundt · manuell runde, kort bruk av Auto og hel runde med Auto', async () => {
  const { pos } = trials.flat().find(t => t.title === 'Ytterøy rundt')
  const { get, tick, rotate, pose, key, bag, window } = await startGame([], { coins: [0] }, {}, pos)
  rotate()
  tick(24)
  assert.equal(get('localTitle').textContent,'Ytterøy rundt')
  const dock = pose()
  get('localIcon').onclick()
  tick(2)
  assert.ok(get('hud').hidden && !get('sailIntro').hidden)
  assert.ok(!get('sailFree').hidden)
  await get('sailLeaderboard').onclick()
  assert.ok(get('ranks').open && !get('regattaRanks').hidden && get('regattaRoute').hidden)
  assert.equal(get('regattaManual').getAttribute('aria-pressed'), 'true')
  get('rankClose').onclick()
  assert.ok(!get('ranks').open && !get('sailIntro').hidden)
  get('sailStart').onclick()
  tick(3)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'false')
  assert.equal(get('sailClass').textContent, 'Manuell')
  const helm = get('sailHelm')
  const finger = { pointerId: 8, clientX: 100, clientY: 300, preventDefault() {} }
  helm.onpointerdown(finger)
  helm.onpointermove({ ...finger, clientX: 122 })
  get('sailSheet').value = '68'
  get('sailSheet').oninput()
  tick(2)
  assert.ok(Number(helm.getAttribute('aria-valuenow'))>0)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'),'false')
  assert.equal(get('sailTrimLabel').textContent,'Seil 68°')
  helm.onlostpointercapture(finger)
  get('sailAuto').onclick()
  tick(96, 150)
  assert.equal(helm.getAttribute('aria-valuenow'),'0')
  assert.equal(get('sailAuto').getAttribute('aria-pressed'),'true')
  assert.equal(get('sailClass').textContent, 'Autoseil')
  assert.doesNotMatch(get('sailSignal').textContent, /Autoseil-lista/)
  assert.equal(get('sailTarget').textContent,'Port 2/15')
  rotate(390,844)
  rotate(844,390)
  assert.equal(get('sailTitle').textContent,'Pause')
  get('sailResume').onclick()
  tick(3)
  get('sailPause').onclick()
  get('sailRestart').onclick()
  tick(2)
  assert.equal(get('sailTarget').textContent,'Port 1/15')
  assert.equal(get('sailClass').textContent, 'Manuell')
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'false')
  get('sailPause').onclick()
  get('sailBack').onclick()
  tick(24)
  assert.deepEqual(pose(),dock)
  assert.ok(get('regatta').hidden && !get('hud').hidden && !bag().regatta)
  key('e',true)
  key('e',false)
  tick(2)
  assert.ok(!get('sailIntro').hidden)
  get('sailStart').onclick()
  // Trying Auto during the countdown is reversible before the gun.
  get('sailAuto').onclick()
  tick(4, 150)
  assert.match(get('sailSignal').textContent, /Auto ved start/)
  get('sailAuto').onclick()
  tick(2)
  assert.equal(get('sailClass').textContent, 'Manuell')
  finishRegatta(get, tick)
  assert.match(get('sailStage').textContent, /^Manuell/)
  const manual = bag().regattaManual
  assert.ok(manual > 7000 && !bag().regatta)
  const time = get('sailTitle').textContent
  assert.equal(get('sailFinishRanks').hidden, false)
  await get('sailFinishRanks').onclick()
  assert.ok(get('ranks').open && get('regattaBest').textContent.includes(time))
  assert.equal(get('regattaManual').getAttribute('aria-pressed'), 'true')
  get('rankClose').onclick()
  assert.ok(!get('sailVeil').hidden && !get('ranks').open)
  get('sailRestart').onclick()
  tick(30, 150)
  get('sailAuto').onclick()
  get('sailSheet').oninput()
  tick(1)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'false')
  assert.equal(get('sailClass').textContent, 'Autoseil')
  assert.equal(get('sailSignal').textContent, 'Runden teller på Autoseil-lista')
  get('sailPause').onclick()
  assert.match(get('sailStage').textContent, /Autoseil/)
  get('sailResume').onclick()
  tick(16, 150)
  assert.match(get('sailSignal').textContent, /Autoseil-lista/)
  finishRegatta(get, tick)
  assert.match(get('sailStage').textContent, /^Autoseil/)
  assert.equal(bag().regattaManual, manual)
  assert.ok(bag().regatta > 7000)
  await get('sailFinishRanks').onclick()
  assert.equal(get('regattaAuto').getAttribute('aria-pressed'), 'true')
  assert.ok(get('regattaBest').textContent.includes(get('sailTitle').textContent))
  get('rankClose').onclick()
  const partial = bag().regatta
  get('sailRestart').onclick()
  window.emit('keydown', { key: ' ', code: 'Space' })
  window.emit('keyup', { key: ' ', code: 'Space' })
  tick(2)
  assert.equal(get('sailAuto').getAttribute('aria-pressed'), 'true')
  assert.doesNotMatch(get('sailSignal').textContent, /Autoseil-lista/)
  tick(24, 150)
  assert.match(get('sailSignal').textContent, /Autoseil-lista/)
  finishRegatta(get, tick)
  assert.match(get('sailStage').textContent, /^Autoseil/)
  assert.equal(bag().regattaManual, manual)
  assert.ok(bag().regatta <= partial)
  await get('sailFinishRanks').onclick()
  assert.equal(get('regattaAuto').getAttribute('aria-pressed'), 'true')
  assert.ok(get('regattaBest').textContent.includes(runTime(bag().regatta)))
  get('rankClose').onclick()
  get('sailBack').onclick()
  tick(24)
  assert.deepEqual(pose(), dock)
  get('localIcon').onclick()
  tick(2)
  assert.ok(get('sailBest').textContent.includes(time))
  assert.ok(get('sailBest').textContent.includes('Autoseil ' + runTime(bag().regatta)))
  get('sailExit').onclick()
})

function kayakJoystick(width) {
  const zone = new Element(), paddle = new Element(), stick = new Element()
  stick.getBoundingClientRect = () => ({ width })
  const ui = { steering: zone, paddle, stick, knob: new Element() }
  const input = kayakControls((id) => ui[id], () => true)
  return { zone, paddle, stick, knob: ui.knob, input }
}

test('Kajakkspaken gir gradvis utslag og virker uavhengig av padletommelen', () => {
  const { zone, paddle, stick, input } = kayakJoystick(110)
  const finger = {
    pointerType: 'touch', pointerId: 2, isPrimary: false, button: 0,
    clientX: 170, clientY: 282, preventDefault() {},
  }
  paddle.onpointerdown({ ...finger, pointerId: 1, isPrimary: true })
  zone.onpointerdown(finger)
  assert.equal(stick.style.left, '170px')
  zone.onpointermove({ ...finger, clientX: 173, clientY: 150 })
  assert.equal(input.steer, 0)
  zone.onpointermove({ ...finger, clientX: 190 })
  const gentle = input.steer
  assert.ok(gentle > 0 && gentle < 0.5)
  zone.onpointerdown({ ...finger, pointerId: 3, clientX: 50 })
  zone.onpointermove({ ...finger, pointerId: 3, clientX: 10 })
  zone.onpointerup({ pointerId: 3 })
  assert.equal(input.steer, gentle)
  zone.onpointermove({ ...finger, clientX: 150 })
  assert.equal(input.steer, -gentle)
  zone.onpointermove({ ...finger, clientX: 30 })
  assert.equal(input.steer, -1)
  zone.onpointerup(finger)
  assert.equal(input.steer, 0)
  assert.equal(stick.style.left, '')
  assert.ok(input.moving)
  zone.onpointerdown(finger)
  zone.onpointermove({ ...finger, clientX: 470 })
  paddle.onpointercancel({ pointerId: 1 })
  assert.equal(input.steer, 1)
  assert.ok(!input.moving)
  zone.onlostpointercapture(finger)
  assert.equal(input.steer, 0)
  input.press({ code: 'KeyA', preventDefault() {} })
  assert.equal(input.steer, -1)
  input.release('KeyA')
  assert.equal(input.steer, 0)
})

test('Kajakken padler og svinger med én tommel uten at skrått utslag svekker svingen', () => {
  for (const width of [108, 120, 140]) {
    const { zone, paddle, knob, input } = kayakJoystick(width)
    const finger = { pointerId: 1, clientX: 125, clientY: 230, preventDefault() {} }
    function drag(dx, up) {
      zone.onpointermove({ ...finger, clientX: 125 + dx, clientY: 230 - up })
    }
    zone.onpointerdown(finger)
    drag(20, 8)
    const gentle = input.steer
    assert.ok(!input.moving && gentle > 0)
    drag(20, 30)
    assert.equal(input.steer, gentle)
    assert.ok(input.moving && paddle.classList.contains('on'))
    drag(2, 80)
    assert.equal(input.steer, 0)
    assert.ok(input.moving)
    drag(-80, 80)
    assert.equal(input.steer, -1)
    drag(80, 10)
    assert.ok(input.moving && input.steer === 1)
    drag(80, 0)
    assert.ok(!input.moving && input.steer === 1)
    drag(0, -35)
    assert.ok(!input.moving && !input.steer)
    drag(0, 40)
    paddle.onpointerdown({ ...finger, pointerId: 2 })
    paddle.onpointerup({ pointerId: 2 })
    assert.ok(input.moving)
    zone.onpointerup(finger)
    assert.ok(!input.moving && !input.steer)
    assert.equal(knob.style.transform, '')
    zone.onpointerdown(finger)
    drag(20, 40)
    zone.onpointercancel(finger)
    assert.ok(!input.moving && !input.steer)
  }
})

test('Kajakk ved Vuku · start, pause, retur, ny tur, målgang og videre til fots', async () => {
  const { pos } = trials.flat().find(t => t.title === 'Padle kajakk')
  const { get, tick, rotate, pose, key, bag, kayak, walk } = await startGame([], { coins: [0] }, {}, pos, null, {
    matchMedia: (query) => ({ matches: query === '(pointer: coarse)' }),
  })
  rotate()
  tick(24)
  assert.equal(get('localTitle').textContent, 'Padle kajakk')
  const before = pose()
  key('e', true)
  key('e', false)
  tick(2)
  assert.ok(get('hud').hidden && !kayak('menu').hidden && !kayak('exit').hidden)
  assert.match(kayak('tips').textContent, /Dra opp på venstre side for å padle/)
  assert.ok(!kayak('leaderboard').hidden)
  await kayak('leaderboard').onclick()
  assert.ok(get('ranks').open && !get('kayakRanks').hidden && get('kayakRoute').hidden)
  get('rankClose').onclick()
  assert.ok(!get('ranks').open && !kayak('menu').hidden)
  kayak('tour').onclick()
  assert.ok(kayak('leaderboard').hidden)
  tick(30, 150)
  assert.ok(kayak('watch').hidden)
  const zone = kayak('steering')
  kayak('stick').getBoundingClientRect = () => ({ width: 110 })
  const turn = () => Number(zone.getAttribute('aria-valuenow'))
  const finger = { pointerId: 2, clientX: 170, clientY: 282, preventDefault() {} }
  zone.onpointerdown(finger)
  zone.onpointermove({ ...finger, clientX: 190, clientY: 250 })
  const paddling = () => kayak('paddle').classList.contains('on')
  assert.ok(paddling())
  const gentle = turn()
  assert.ok(gentle > 0 && gentle < 50)
  tick(3)
  key('m', true)
  key('m', false)
  assert.ok(!get('journal').open)
  rotate(390, 844)
  rotate(844, 390)
  assert.equal(kayak('title').textContent, 'Pause')
  assert.equal(turn(), 0)
  assert.ok(!paddling())
  assert.match(kayak('summary').textContent, /Dra opp på venstre side for å padle/)
  kayak('exit').onclick()
  tick(24)
  assert.ok(!get('hud').hidden && !bag().kayak)
  assert.deepEqual(pose(), before)
  get('localIcon').onclick()
  tick(2)
  kayak('race').onclick()
  assert.ok(!kayak('watch').hidden)
  zone.onpointerdown(finger)
  zone.onpointermove({ ...finger, clientX: 190 })
  assert.equal(turn(), gentle)
  assert.ok(!paddling())
  zone.onpointermove({ ...finger, clientY: 250 })
  assert.ok(paddling())
  assert.equal(turn(), 0)
  for (let i = 0; i < 1200 && kayak('veil').hidden; i++) tick(1, 150)
  assert.ok(!kayak('veil').hidden && !kayak('land').hidden)
  assert.ok(!paddling())
  assert.ok(bag().kayak > 5000 && bag().kayak < 22000)
  assert.ok(!bag().kayakPerfect)
  await kayak('leaderboard').onclick()
  assert.ok(get('ranks').open)
  assert.equal(get('kayakBest').textContent, 'Din beste tid · ' + runTime(bag().kayak))
  get('rankClose').onclick()
  assert.ok(!kayak('veil').hidden && !kayak('land').hidden)
  assert.deepEqual(pose(), before)
  kayak('land').onclick()
  tick(2)
  assert.ok(!get('hud').hidden)
  const [x, z] = pose()
  assert.ok(x >= 233 && x <= 236 && Math.abs(z + 138.35) < 2)
  walk(0, -1, 10)
  assert.ok(pose()[0] > x)
  await get('openRanks').onclick()
  get('rankTab6').onclick()
  assert.ok(!get('kayakRoute').hidden)
  get('kayakRoute').onclick()
  tick(3)
  assert.ok(!get('ranks').open)
  assert.equal(get('next').textContent, 'Kajakk ved Vuku kirke')
})

test('Fra Peter over brua til den store nøkkelen og tilbake med alle tre', async () => {
  const entry = [564.65, -43.65],
    start = [570.3, -40.65],
    shed = [551, -46.5],
    vestry = [558, -66],
    church = [543, -34]
  const { get, tick, rotate, follow, pose, bag } = await startGame([], { coins: [0] }, {}, entry)
  rotate()
  tick(2)
  const name = get('pickups').children.find((b) => b['aria-label'] === 'Du har funnet Vuku kirke')
  assert.ok(name.hasAttribute('data-church') && !name['data-docked'])
  assert.ok(get('localIcon').hidden)
  follow([entry, start])
  tick(2)
  assert.ok(
    !name['data-docked'] && !get('localIcon').hidden,
    'Kirkenavnet blir stående over spilleren når Peter kan snakkes med',
  )
  const click = (id) => get(id).onclick()
  function collect(path, index) {
    follow(path)
    tick(14)
    assert.equal(get('localIcon').hidden, false, 'ved ' + pose())
    click('localIcon')
    assert.equal(bag().jobs.peter.found.length, index + 1)
  }
  assert.equal(get('localTitle').textContent, 'Snakk med Peter')
  click('localIcon')
  assert.equal(get('jobPortrait')['aria-label'], 'Peter')
  click('questYes')
  tick(3)
  collect([start, entry, shed], 0)
  collect([shed, vestry], 1)
  tick(3)
  assert.equal(get('next').textContent, 'Over brua i sør, så vestover')
  collect([vestry, [559, -48.5], [566, -41.5], [566, -34], church], 2)
  assert.ok(get('errand').open)
  assert.equal(get('jobPortrait')['aria-label'], 'Kirkenøkkelen til Vuku kirke')
  click('questYes')
  tick(3)
  assert.equal(get('next').textContent, 'Tilbake til Peter')
  follow([church, [558.5, -34], [566, -41.5], start])
  tick(10)
  assert.equal(get('payIcon').hidden, false, 'ved ' + pose())
  click('payIcon')
  assert.match(get('errandText').textContent, /20 mynter/)
  assert.equal(get('jobPortrait')['aria-label'], 'Peter')
  click('questYes')
  tick(10)
  assert.equal(bag().jobs.peter.stage, 'paid')
  assert.ok(get('payIcon').hidden)
})

test('Hytte på Hovatnet, fra tomt til natt, benk, hurtigreise og flytting', async () => {
  const { bag: logs, pos, yaw } = trials.flat().find(t => t.title === 'Bygg hytte')
  const point = { pos, view:{yaw,tilt:.21,distance:5.05},rotation: Math.PI-yaw,daytime:899 }
  const initial = inventory(logs)
  complete(initial, 'gudrun')
  const { get, rotate, tick, key, bag, walk, pose, leave, pointSaved } = await startGame([], initial, {}, null, point)
  const click = id => get(id).onclick()
  rotate()
  tick(5)
  assert.equal(get('cabinToggle').hidden,false)
  click('cabinToggle')
  assert.ok(get('cabinDesign').open)
  click('cabinStyle2')
  get('cabinName').value=' <Hovbu> '
  click('cabinPlace')
  assert.equal(get('cabinConfirm').disabled,false,get('cabinStatus').textContent)
  key('r',true)
  key('escape',true)
  assert.ok(get('cabinBar').hidden)
  assert.ok(!bag().cabin)
  click('cabinToggle')
  click('cabinPlace')
  key('e',true)
  tick(200)
  assert.deepEqual(bag().cabin,{x:-160,z:486,style:2,turn:2,moves:0,name:'Hovbu'})
  assert.equal(wood(bag()),5)
  click('cabinToggle')
  assert.match(get('cabinInfo').textContent,/Natt/)
  assert.equal(get('cabinStay').hidden,false)
  click('cabinRest')
  tick(125)
  assert.equal(get('boostName').textContent,'Uthvilt')
  assert.equal(bag().gameDay, 1)
  assert.ok(!available(bag(), 'gudrun'))
  click('cabinToggle')
  click('cabinSleep')
  tick(6)
  leave()
  assert.ok(pointSaved().daytime < 1)
  assert.equal(bag().gameDay, 2)
  assert.ok(available(bag(), 'gudrun'))
  walk(0,-1,65)
  assert.ok(pose()[0] > -156.4,'Kan ikke gå gjennom hytta')
  walk(0,1,50)
  click('open')
  const pin = get('pins').children.find(p=>p.title==='Hovbu')
  assert.ok(pin)
  pin.onclick()
  assert.ok(!get('jump').hidden)
  click('jump')
  tick(2)
  assert.ok(!get('journal').open)
  assert.deepEqual(pose().slice(0,2),[-155,486])
  walk(1,0,64)
  click('cabinToggle')
  click('cabinPlace')
  assert.equal(get('cabinConfirm').disabled,false,get('cabinStatus').textContent)
  click('cabinConfirm')
  tick(190)
  assert.equal(wood(bag()),0)
  assert.equal(bag().cabin.moves,1)
  assert.equal(bag().cabin.name,'Hovbu')
  click('cabinToggle')
  assert.equal(get('cabinPlace').disabled,true)
  click('cabinClose')
  leave()
  const resumed = await startGame([],bag(),{},null,pointSaved())
  resumed.rotate()
  resumed.tick(3)
  resumed.get('cabinToggle').onclick()
  assert.equal(resumed.get('cabinTitle').textContent,'Hovbu')
  assert.equal(resumed.bag().gameDay, 2)
  assert.ok(available(resumed.bag(), 'gudrun'))
  assert.match(resumed.get('cabinInfo').textContent,/Morgen/)
  assert.ok(resumed.get('cabinPlace').disabled)
})

test('Rundt Hovatnet, fem bøtter ved vestbredden og roturen hjem til Dag Petter', async () => {
  const path = [
    [-160.02, 462.34], [-156.52, 462], [-152.52, 459.34], [-152.52, 452.84], [-148.52, 437.34],
    [-145.02, 433.84], [-137.02, 428.34], [-104.52, 430.84], [-104.52, 459.84],
    [-106.52, 461.34], [-112, 476], [-125, 483], [-146, 483], [-170, 488],
    [-246, 488], [-244.1, 477],
  ]
  const { get, tick, rotate, follow, pose, bag, key, leave, pointSaved } =
    await startGame([], { coins: [0] }, {}, path[0])
  rotate()
  tick(2)
  assert.equal(get('localTitle').textContent, 'Snakk med Dag Petter')
  get('localIcon').onclick()
  assert.doesNotMatch(get('errandText').textContent, /sør|nord|øst|vest/i)
  get('questYes').onclick()
  tick(3)
  for (let i = 1; i < path.length; i++) {
    follow(path.slice(i - 1, i + 1))
    assert.ok(Math.hypot(pose()[0] - path[i][0], pose()[1] - path[i][1]) < 0.15, 'Gange ved ' + pose())
    assert.ok(get('arrow').hidden, 'Ingen letepil ved ' + pose())
  }
  const north = [path.at(-1), [-246, 463], [-207, 448], [-192, 441], [-168, 443],
    [-161, 448], [-164.4, 455], [-164.4, 462.55], path[0]]
  follow(north)
  tick(2)
  assert.equal(get('localTitle').textContent, 'Snakk med Dag Petter', 'ved ' + pose())
  follow(north.toReversed())
  tick(3)
  assert.equal(get('localTitle').textContent, 'Øs ut vann', 'ved ' + pose())
  for (let i = 0; i < 5; i++) {
    assert.equal(get('localDetail').textContent, i + ' / 5 bøtter · E')
    if (i % 2) key('e', true)
    else get('localIcon').onclick()
    tick(10)
    assert.ok(get('localIcon').hidden)
    tick(40)
    if (i < 4) assert.deepEqual(bag().jobs.dagpetter, { stage: 'active', emptied: i + 1 })
  }
  assert.equal(get('localTitle').textContent, 'Ta årene')
  get('localIcon').onclick()
  tick(4)
  assert.equal(get('arrow').hidden, false)
  assert.equal(get('next').textContent, 'Ro tilbake til hytta')
  const midway = [-187.5, 467.55]
  tick(30)
  assert.ok(get('castIcon').hidden)
  follow([stranded, [-227, 477], [-218, 478.6], [-204, 477], midway], 4.9, Math.PI / 2 + 0.055)
  leave()
  const saved = pointSaved()
  assert.ok(Math.hypot(saved.pos[0] - midway[0], saved.pos[1] - midway[1]) < 0.1)
  const next = await startGame([], bag(), {}, null, saved)
  next.rotate()
  next.tick(3)
  assert.deepEqual(next.pose().slice(0, 2), saved.pos)
  next.follow([midway, [-162.5, 466.05], mooring], 4.9, saved.view.yaw)
  next.tick(2)
  assert.equal(next.get('localTitle').textContent, 'Legg til', 'ved ' + next.pose())
  next.get('localIcon').onclick()
  next.tick(4)
  assert.equal(next.bag().jobs.dagpetter.stage, 'finished')
  next.get('payIcon').onclick()
  assert.match(next.get('errandText').textContent, /20 mynter/)
  assert.equal(next.get('questYes').textContent, 'Lån båten')
  next.get('questLater').onclick()
  next.tick(3)
  assert.equal(next.bag().jobs.dagpetter.stage, 'paid')
  assert.ok(next.get('payIcon').hidden)
  assert.equal(next.get('localTitle').textContent, 'Lån båten')
  next.get('localIcon').onclick()
  next.get('questYes').onclick()
  next.tick(30)
  assert.equal(next.get('localTitle').textContent, 'Legg til')
  assert.equal(next.get('castIcon').hidden, false)
})

test('Lån båten etter en tidligere fullført reise, fang fisk og lever tilbake uten ny lønn', async () => {
  const paid = { jobs: { dagpetter: { stage: 'paid' } } }
  const g = await startGame([], paid, {}, [-160.02, 462.34])
  g.rotate()
  g.tick(2)
  assert.equal(g.get('localTitle').textContent, 'Lån båten')
  g.get('localIcon').onclick()
  g.get('questYes').onclick()
  g.tick(4)
  const spot = [-175, 467.5]
  const outing = [mooring, [-167, 466.8], spot]
  g.follow(outing, 4.9, -Math.PI / 2 - 0.18)
  assert.ok(g.get('castIcon').hidden)
  g.tick(35)
  g.leave()
  const saved = g.pointSaved()
  assert.ok(Math.hypot(saved.pos[0] - spot[0], saved.pos[1] - spot[1]) < 0.1, 'Båt ved ' + saved.pos)
  const { get, tick, rotate, pose, bag, follow, key } = await startGame([], paid, {}, null, saved)
  rotate()
  tick(30)
  assert.deepEqual(pose().slice(0, 2), saved.pos)
  assert.equal(get('waterName').textContent, 'Fisk fra båten')
  key('f', true)
  key('f', false)
  assert.equal(get('fishPlace').textContent, 'Hovatnet · Fra båten')
  for (let i = 0; i < 2700 && get('fishMessage').textContent !== 'Dra inn nå!'; i++) tick(1)
  assert.equal(get('fishMessage').textContent, 'Dra inn nå!')
  for (let i = 0; i < 14; i++) {
    key('e', true)
    for (let j = 0; j < 160 && !get('lineMeter').hidden && parseFloat(get('lineNeedle').style.left || '0') < 64; j++) tick(1)
    key('e', false)
    if (get('lineMeter').hidden) break
    tick(37)
  }
  assert.equal(Object.values(bag().basket).reduce((n, entry) => n + entry.count, 0), 1)
  assert.equal(get('fishShare').hidden, false)
  tick(40)
  get('reel').onclick()
  assert.equal(get('fishShare').hidden, true)
  get('fishQuit').onclick()
  tick(30)
  assert.deepEqual(pose().slice(0, 2), saved.pos)
  get('castIcon').onclick()
  assert.equal(get('angling').hidden, false)
  get('fishQuit').onclick()
  follow(outing.toReversed(), 4.9, saved.view.yaw)
  tick(3)
  assert.equal(get('localTitle').textContent, 'Legg til')
  get('localIcon').onclick()
  tick(5)
  assert.equal(bag().jobs.dagpetter.stage, 'paid')
  assert.equal(get('purse').textContent, '0 / 500')
  assert.equal(get('silver').textContent, '20')
  assert.equal(get('localTitle').textContent, 'Lån båten')
  assert.ok(get('payIcon').hidden)
})

test('Fri plassering på tunet med trykk, dra, piltast, rotasjon, angre og gratis flytting', async () => {
  const { bag: initial, pos } = trials.flat().find(t => t.title === 'Hyttetun')
  const g = await startGame([], initial, {}, pos)
  g.rotate()
  g.tick(5)
  const click = id => g.get(id).onclick()
  const choose = () => {
    click('cabinToggle')
    click('cabinExtras')
    click('yard-shed')
    g.tick(2)
    assert.ok(g.camera().isOrthographicCamera)
  }
  const plane = g.get('yardPlane')
  const confirm = g.get('cabinConfirm')
  const tap = (x, y) => {
    const e = { pointerId: 2, clientX: x, clientY: y }
    plane.onpointerdown(e)
    plane.onpointerup(e)
  }
  choose()
  const player = g.pose()
  tap(422, 195)
  assert.ok(confirm.disabled)
  click('cabinConfirm')
  assert.deepEqual(g.bag(), initial)
  tap(82, 170)
  assert.match(g.get('cabinStatus').textContent, /ringen/)
  tap(340, 193)
  assert.equal(confirm.disabled, false, g.get('cabinStatus').textContent)
  click('cabinConfirm')
  g.tick(4)
  const first = g.bag()
  assert.equal(wood(first), 46)
  assert.ok(first.cabin.extras.shed[0] < -169)
  assert.ok(plane.hidden)
  choose()
  assert.equal(confirm.textContent, 'Flytt gratis')
  const down = { pointerId: 3, clientX: 340, clientY: 193 }
  plane.onpointerdown(down)
  plane.onpointermove({ ...down, clientX: 480, clientY: 235 })
  plane.onlostpointercapture(down)
  plane.onpointermove({ ...down, clientX: 422, clientY: 195 })
  assert.equal(confirm.disabled, false, g.get('cabinStatus').textContent)
  click('yardZoom')
  click('cabinCancel')
  g.tick(3)
  assert.deepEqual(g.bag(), first)
  choose()
  click('cabinRotate')
  g.key('ArrowRight', true)
  g.key('ArrowRight', false)
  g.tick(3)
  assert.deepEqual(g.pose(), player)
  click('cabinConfirm')
  g.tick(3)
  const after = g.bag()
  const [x,z,turn] = first.cabin.extras.shed
  assert.deepEqual(after.cabin.extras.shed, [+(x + 0.25).toFixed(2), z, (turn + 1) % 8])
  assert.equal(wood(after), 46)
  assert.ok(g.camera().isPerspectiveCamera)
})

test('Hyttetun med seks tilbygg, egen robåt, fisking og lagret rotur', async () => {
  const { angle, relative, unpack, pierLength, berth } = await import('../src/home-data.js')
  const { bag: initial, pos } = trials.flat().find(t => t.title === 'Hyttetun')
  const g = await startGame([], initial, {}, pos)
  g.rotate()
  g.tick(5)
  const click = id => g.get(id).onclick()
  const choose = key => {
    click('cabinToggle')
    click('cabinExtras')
    click('yard-' + key)
  }
  choose('boat')
  assert.match(g.get('yardInfo').textContent, /brygge først/)
  click('cabinClose')
  choose('fire')
  click('cabinRotate')
  click('cabinCancel')
  assert.deepEqual(g.bag(), initial)
  for (const key of ['terrace', 'fire', 'shed', 'annex', 'pier', 'boat']) {
    choose(key)
    assert.equal(g.get('cabinBar').hidden, false, key+' · '+g.get('yardInfo').textContent)
    g.tick(3)
    click('cabinConfirm')
    g.tick(4)
    assert.ok(g.bag().cabin.extras[key])
  }
  assert.equal(wood(g.bag()), 6)
  const originalPier = g.bag().cabin.extras.pier
  choose('pier')
  click('yardSuggest')
  click('yardSuggest')
  g.tick(3)
  click('cabinConfirm')
  g.tick(3)
  assert.notDeepEqual(g.bag().cabin.extras.pier, originalPier)
  assert.ok(g.bag().cabin.extras.boat)
  assert.equal(wood(g.bag()), 6)
  const pier = unpack(g.bag().cabin, 'pier')
  const end = relative(pier, 0, pierLength - 0.63)
  const start = relative(pier, 0, -0.53)
  const dock = await startGame([], {...g.bag(), jobs:{dagpetter:{stage:'paid'}}}, {}, start)
  dock.rotate()
  dock.tick(3)
  dock.follow([start,end])
  dock.tick(31)
  assert.ok(Math.hypot(dock.pose()[0]-end[0],dock.pose()[1]-end[1])<.1)
  assert.equal(dock.get('localTitle').textContent, 'Ta årene')
  dock.get('localIcon').onclick()
  dock.tick(35)
  assert.ok(dock.bag().cabin.sailing)
  assert.equal(dock.get('waterName').textContent, 'Fisk fra båten')
  assert.deepEqual(dock.pose().slice(0,2), berth(pier))
  const [x,z] = berth(pier)
  const course = launchCourse(pier)
  assert.notEqual(course, null)
  const trip = [[x,z], [x + 4 * Math.sin(course), z + 4 * Math.cos(course)]]
  const yaw = Math.PI - course
  dock.follow(trip,4.9,yaw)
  dock.tick(33)
  assert.ok(Math.hypot(dock.pose()[0] - trip[1][0], dock.pose()[1] - trip[1][1]) < .1)
  dock.leave()
  const row = await startGame([], dock.bag(), {}, null, dock.pointSaved())
  row.rotate()
  row.tick(35)
  assert.ok(Math.hypot(row.pose()[0] - trip[1][0], row.pose()[1] - trip[1][1]) < .1)
  row.follow(trip.toReversed(),4.9,yaw)
  row.tick(35)
  assert.equal(row.get('localTitle').textContent, 'Legg til')
  assert.equal(row.get('waterName').textContent, 'Fisk fra båten')
  row.get('localIcon').onclick()
  row.tick(4)
  assert.deepEqual(row.pose().slice(0,2), end)
  row.follow([end,start],speed,-angle(pier))
  assert.ok(Math.hypot(row.pose()[0]-start[0],row.pose()[1]-start[1])<.1)
  assert.equal(row.bag().cabin.sailing, undefined)
  assert.equal(row.bag().jobs.dagpetter.stage,'paid')
  assert.equal(wood(row.bag()), 6)
})

test('Treknappen vises ved innlasting med frø og forsvinner idet siste frø plantes', async () => {
  const { get, tick, rotate, bag } = await startGame(
    [],
    { coins: [0], cut: ['51034,-4968'], grove: { sold: 1 } },
    {},
    [315, -124],
  )
  rotate()
  tick(5)
  const tree = get('plantToggle')
  assert.equal(tree.hidden, false)
  tree.onclick()
  get('plantType2').onclick()
  assert.equal(get('plantType2')['aria-pressed'], 'true')
  tick(3)
  assert.equal(get('localTitle').textContent, 'Så trefrø')
  get('localIcon').onclick()
  assert.equal(bag().grove.plots.length, 1)
  assert.equal(bag().grove.plots[0][3], 2)
  assert.equal(get('plantTypes').hidden, true)
  assert.equal(tree.hidden, true)
  assert.equal(get('plantStart').hidden, true)
  assert.equal(get('plantCancel').hidden, true)
  assert.equal(tree['aria-pressed'], 'false')
})

test('Juletre velges på mobil og er fremdeles et juletre ved gjenåpning', async () => {
  const pos = [315, -124]
  const first = await startGame([], { coins: [0], cut: ['51034,-4968'], grove: { sold: 1 } }, {}, pos)
  first.rotate()
  first.tick(5)
  first.get('plantToggle').onclick()
  first.get('plantType4').onclick()
  assert.equal(first.get('plantType4')['aria-pressed'], 'true')
  first.tick(3)
  first.get('localIcon').onclick()
  first.tick(5)
  const saved = first.bag()
  assert.equal(saved.grove.plots.length, 1)
  assert.equal(saved.grove.plots[0][3], 4)
  assert.equal(first.get('plantToggle').hidden, true)
  saved.grove.plots[0][2] -= 121
  const later = await startGame([], saved, {}, pos)
  later.rotate()
  later.tick(35)
  assert.equal(later.get('localTitle').textContent, 'Start løp')
  assert.ok(!later.get('workIcon').hidden && !later.get('localIcon').hidden)
  assert.equal(later.get('workTitle').textContent, 'Hogg juletre')
})

test('Tinghaugen kan leses på mobil og med E. Veien fra Logtun fører ut til gullsauen', async () => {
  const { frostaWest, ting } = await import('../src/frosta.js')
  const here = [ting[0]+1,ting[1]+2]
  const { get, rotate, tick, key, pose, follow, bag } = await startGame([], { coins:[0], sheep:[0] }, {}, here)
  rotate()
  tick(50)
  assert.equal(get('localTitle').textContent, 'Les om Frostatinget')
  get('localIcon').onclick()
  assert.ok(get('frostating').open)
  key('w', true)
  tick(10)
  key('w', false)
  assert.deepEqual(pose().slice(0,2), here)
  get('closeTing').onclick()
  tick(50)
  key('e', true)
  key('e', false)
  assert.ok(get('frostating').open)
  get('closeTing').onclick()
  follow([here, [-752,444], [-752,449], ...frostaWest, [-833.5,520]])
  assert.ok(bag().sheep.includes(54), 'Stoppet ved ' + pose())
})

test('Jubileet på Stiklestad åpnes på trykk eller E, pauser spillet og kan leses på nytt', async () => {
  const { pos } = trials.flat().find(t => t.title === 'Stiklestad 2030')
  const { get, rotate, tick, walk, key, pose } = await startGame([], { coins: [0] }, {}, pos)
  rotate()
  tick(40)
  const story = get('jubilee')
  assert.ok(!story.open && !get('localIcon').hidden)
  assert.equal(get('localTitle').textContent, 'Les om jubileet')
  get('localIcon').onclick()
  assert.ok(story.open && get('tools').hidden)
  const point = pose()
  key('m', true)
  key('w', true)
  tick(24)
  key('w', false)
  key('m', false)
  assert.deepEqual(pose(), point)
  assert.ok(!get('journal').open)
  get('jubileeClose').onclick()
  tick(40)
  key('e', true)
  key('e', false)
  assert.ok(story.open)
  get('jubileeClose').onclick()
  walk(0, 1, 30)
  tick(40)
  assert.ok(get('localIcon').hidden && !story.open)
})

test('Per Steinar kjøper stokkene. Spilleren kan plante, vente og hogge samme tre', async () => {
  const { get, tick, rotate, walk, bag, pose } = await startGame(
    [],
    {
      coins: [0],
      cut: ['51034,-4968', '51508,-4441', '50939,-4454'],
    },
    {},
    [318.05, -127.54],
  )
  rotate()
  tick(10)
  const tree = get('plantToggle')
  assert.equal(tree.hidden, true)
  assert.match(get('localTitle').textContent, /Per Steinar/)
  get('localIcon').onclick()
  const slider = get('woodAmount')
  assert.equal(slider.max, '3')
  slider.value = '2'
  slider.oninput()
  assert.equal(get('woodLeft').textContent, '1 igjen')
  get('questLater').onclick()
  tick(10)
  assert.equal(tree.hidden, true)
  get('localIcon').onclick()
  assert.equal(slider.value, '1')
  slider.value = slider.max
  slider.oninput()
  assert.equal(get('questYes').textContent, 'Selg 3 trær')
  get('questYes').onclick()
  assert.ok(get('woodTrade').hidden)
  assert.equal(bag().grove.sold, 3)
  assert.equal(tree.hidden, false)
  get('questYes').onclick()
  walk(0, 1, 31)
  walk(-1, 0, 26)
  tree.onclick()
  tick(3)
  assert.equal(get('satchel').open, false)
  assert.equal(tree['aria-pressed'], 'true')
  assert.equal(get('localTitle').textContent, 'Så trefrø')
  tree.onclick()
  tick(3)
  assert.equal(tree['aria-pressed'], 'false')
  assert.equal(get('plantCancel').hidden, true)
  assert.equal(bag().grove.plots.length, 0)
  get('pack').onclick()
  get('plantStart').onclick()
  tick(5)
  assert.equal(get('localTitle').textContent, 'Så trefrø', String(pose()))
  get('localIcon').onclick()
  tick(5)
  assert.equal(bag().grove.plots.length, 1)
  assert.equal(get('localTitle').textContent, 'Finn ledig jord')
  get('localIcon').onclick()
  assert.equal(bag().grove.plots.length, 1)
  assert.equal(tree.hidden, false)
  assert.equal(tree['aria-pressed'], 'true')
  get('plantCancel').onclick()
  assert.equal(tree['aria-pressed'], 'false')
  tick(5)
  assert.match(get('next').textContent, /Klar om/)
  const saved = bag()
  saved.grove.plots[0][2] -= 120
  const later = await startGame([], saved, {}, pose().slice(0, 2))
  later.rotate()
  later.tick(35)
  assert.equal(later.get('plantToggle').hidden, false)
  assert.equal(later.get('workTitle').textContent, 'Hogg gran')
  later.get('workIcon').onclick()
  later.tick(140)
  assert.equal(later.bag().grove.harvested, 0)
  later.tick(20)
  assert.equal(later.bag().grove.harvested, 1)
  assert.equal(later.bag().grove.plots.length, 0)
  assert.equal(Number(later.get('timber').textContent), 1)
})

test('Savnete pilegrimer på mobil kan vente, bli med og få kurs fra samlingen', async () => {
  const { pos } = trials.flat().find(t => t.title === 'Savnet pilegrim')
  const { get, rotate, tick, bag, walk } = await startGame([], {}, {}, pos)
  rotate(844, 390)
  tick(3)
  assert.equal(get('localTitle').textContent, 'Snakk med Ingrid')
  get('localIcon').onclick()
  assert.match(get('errandText').textContent, /Logtun kirke/)
  assert.match(get('errandText').textContent, /25 mynter/)
  get('questLater').onclick()
  tick(2)
  assert.equal(bag().pilgrims?.following?.length ?? 0, 0)
  get('localIcon').onclick()
  get('questYes').onclick()
  walk(.8, 0, 30)
  assert.deepEqual(bag().pilgrims, { safe: [], following: [0] })
  assert.equal(get('next').textContent, 'Logtun kirke')
  get('pack').onclick()
  const [info, routes] = get('pilgrimParty').children
  assert.match(info.children[0].textContent, /0 av 9/)
  routes.children[0].onclick()
  tick(2)
  assert.equal(get('satchel').open, false)
  assert.equal(get('next').textContent, 'Logtun kirke')
})

test('Tre pilegrimer ved Olskjelda utløser én kvittering, deretter kollekt, uten ny betaling', async () => {
  const trial = trials.flat().find(t => t.title === 'Ved Olskjelda')
  const { get, rotate, tick, bag, walk } = await startGame([], trial.bag, {}, trial.pos)
  rotate(844, 390)
  tick(3)
  walk(.6, -.5, 24)
  assert.equal(get('errand').open, true)
  assert.match(get('errandText').textContent, /25 \+ 30 \+ 35 = 90/)
  assert.equal(get('offering').open, false)
  assert.deepEqual(bag().pilgrims, { safe: [2,5,8], following: [] })
  get('questYes').onclick()
  assert.equal(get('offering').open, true)
  get('later').onclick()
  tick(100)
  assert.equal(get('errand').open, false)
  assert.equal(get('purse').textContent, '1 / 500')
  assert.equal(get('silver').textContent, '90')
})

test('Siste pilegrim følger med etter innlasting, får 65 mynter ved kirkeporten og avslutter letingen', async () => {
  const trial = trials.flat().find(t => t.title === 'Siste pilegrim')
  const { get, rotate, tick, walk, bag } = await startGame([], trial.bag, {}, trial.pos)
  rotate(844, 390)
  tick(3)
  assert.equal(get('next').textContent, 'Stiklestad kirke')
  assert.equal(get('purse').textContent, '1 / 500')
  assert.equal(get('silver').textContent, '340')
  walk(0, -1, 54)
  assert.equal(get('errand').open, true)
  assert.match(get('errandTitle').textContent, /Alle ni/)
  assert.match(get('errandText').textContent, /65 mynter/)
  assert.doesNotMatch(get('errandText').textContent, /lete/)
  assert.equal(bag().pilgrims.safe.length, 9)
  assert.equal(get('purse').textContent, '1 / 500')
  assert.equal(get('silver').textContent, '405')
})

test('Nesvatnet på mobil viser begge navnene, lar deg velge oppdraget og teller gaven', async () => {
  const { pos, bag: initial } = trials.flat().find(t => t.title === 'Sabine og Gudlaug')
  const { get, rotate, tick, follow, bag } = await startGame([], initial, {}, pos)
  rotate(844, 390)
  tick(3)
  assert.equal(get('area').textContent, 'Nesvatnet')
  assert.equal(get('localTitle').textContent, 'Sabine og Gudlaug')
  get('localIcon').onclick()
  assert.equal(get('jobPortrait')['aria-label'], 'Sabine og Gudlaug')
  get('questYes').onclick()
  tick(3)
  assert.match(get('direction').textContent, /0 \/ 10/)
  follow([pos, jobById.birthday.items[3]])
  tick(3)
  assert.equal(get('localTitle').textContent, 'Hent bursdagsgave')
  get('localIcon').onclick()
  tick(3)
  assert.deepEqual(bag().jobs.birthday.found, [3])
  assert.match(get('direction').textContent, /1 \/ 10/)
})

test('Dagsoppdrag på mobil fornyes når natta går over i morgen, men ikke i menyen', async () => {
  const { pos, yaw } = trials.flat().find(t => t.title === 'Bygg hytte')
  const point = { pos, view: { yaw, tilt: .21, distance: 5.05 }, rotation: Math.PI - yaw, daytime: 1199 }
  const initial = inventory({ gameDay: 7 })
  complete(initial, 'gudrun')
  const { get, tick, rotate, bag, pointSaved } = await startGame([], initial, {}, null, point)
  rotate(844,390)
  tick(5)
  const actions = () => get('dailyJobs').children[2].children[1].children
  get('pack').onclick()
  tick(90)
  assert.equal(bag().gameDay, 7)
  assert.match(actions()[0].textContent, /Ferdig i dag/)
  get('packClose').onclick()
  tick(64)
  assert.equal(bag().gameDay, 8)
  assert.equal(pointSaved().daytime, 0)
  get('pack').onclick()
  actions().find(b => b.textContent === 'Start').onclick()
  assert.equal(bag().jobs.gudrun.stage, 'active')
  assert.equal(get('silver').textContent, '20')
})

test('Dagsoppdrag på mobil kan startes, utsettes, gjenopptas og avbrytes uten mynttap', async () => {
  const { get, tick, rotate, bag } = await startGame([], { jobs: { gudrun: {stage:'paid'} } })
  rotate(844,390)
  tick(8)
  get('pack').onclick()
  const buttons = () => get('dailyJobs').children[2].children[1].children
  const click = (name) => buttons().find(b => b.textContent === name).onclick()
  assert.equal(get('dailyJobs').hidden, false)
  click('Start')
  assert.equal(bag().jobs.gudrun.stage, 'active')
  click('Utsett')
  assert.equal(bag().daily.gudrun.run.held.stage, 'active')
  click('Fortsett')
  assert.equal(bag().jobs.gudrun.stage, 'active')
  click('Gi opp')
  click('Nei')
  assert.equal(bag().jobs.gudrun.stage, 'active')
  click('Gi opp')
  click('Ja, gi opp')
  assert.equal(bag().jobs.gudrun.stage, 'paid')
  assert.equal(bag().daily.gudrun.run, undefined)
  assert.equal(get('silver').textContent, '20')
  click('Start')
  click('Sett kurs')
  assert.equal(get('satchel').open, false)
})
