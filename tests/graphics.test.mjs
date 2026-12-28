import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { graphics, resolution, shadowSchedule } from '../src/graphics.js'
import { visibility, bindVisibility } from '../src/visibility.js'
import { sightTest } from '../src/occlusion.js'
import { relief, terrainView } from '../src/terrain.js'
import { lawn, cells, lawnCenter, bjornCenter } from '../src/lawn.js'
import { warmShaders } from '../src/shaders.js'
import { displaySync } from '../src/settings.js'

test('Sikt utvider horisont, trær og hus. Lavere grafikk trumfer lange avstander', () => {
  const quality = graphics()
  for (const flying of [true, false]) {
    const [normal, long, wide] = ['normal', 'long', 'wide'].map(mode => visibility(mode, quality.current, flying))
    for (const key of ['near', 'far', 'solid', 'fixed']) {
      assert.ok(normal[key] < long[key] && long[key] < wide[key])
    }
    assert.equal(normal.far, flying ? 284 : 137)
    assert.deepEqual(visibility('ukjent', quality.current, flying), normal)
  }
  quality.select('speed')
  assert.deepEqual(visibility('wide', quality.current), { near:32, far:83, solid:55, fixed:165 })
  quality.select('auto')
  assert.equal(visibility('wide', quality.current).far, 280)
  quality.sample(19)
  quality.sample(19)
  assert.equal(visibility('wide', quality.current).far, 83)
})

test('Sikt huskes i nettleseren og virker også med sperret lagring', t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    else delete globalThis.localStorage
  })
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    setItem: (k,v) => storage.set(k,v), getItem: k => storage.get(k),
  }})
  const first = {}, second = {}
  let refresh = 0
  bindVisibility(first, () => refresh++)
  assert.equal(first.value, 'normal')
  first.value = 'wide'
  first.onchange()
  bindVisibility(second, () => {})
  assert.equal(second.value, 'wide')
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, get() { throw Error('Sperret') }})
  bindVisibility(first, () => refresh++)
  assert.equal(first.value, 'normal')
  first.value = 'long'
  first.onchange()
  assert.equal(refresh, 2)
})

test('Bildevisningen følger nettleserens lagrede valg uten å gjette på telefonmodell', () => {
  for (const graphics of ['auto', 'quality', 'speed']) {
    for (const search of ['', '?fps=1', '?sync=0']) {
      assert.equal(displaySync(true, { graphics }, search).active, true)
      assert.equal(displaySync(true, { graphics, sync: false }, search).active, false)
      assert.equal(displaySync(true, { graphics, sync: true }, search).active, true)
      assert.equal(displaySync(false, { graphics, sync: false }, search).active, true)
    }
    assert.equal(displaySync(true, { graphics, sync: 'false' }, '').active, true)
    const values = { graphics }
    assert.deepEqual(displaySync(true, values, '?fps=1&sync=1'), { touch: true, active: true, trial: true })
    assert.deepEqual(values, { graphics })
  }
})

test('Gress, berg og grus har normaler for skyggeoppslaget på alle terrengfliser', () => {
  const scene = new T.Scene()
  relief(scene)
  const types = new Set()
  for (const mesh of scene.children) {
    if (!mesh.material.isMeshLambertMaterial) continue
    types.add(mesh.material.flatShading)
    assert.ok(mesh.receiveShadow)
    const { normal, position } = mesh.geometry.attributes
    assert.equal(normal.count, position.count)
    for (const i of mesh.geometry.index.array) {
      if (!Number.isFinite(normal.getY(i))) assert.fail('Ugyldig normal')
      // The two-sided vertical banks at the waterline face horizontally.
      if (mesh.material.flatShading && normal.getY(i) < 0) assert.fail('Bakken vender feil vei')
    }
  }
  assert.deepEqual(types, new Set([true, false]))
})

test('Oppvarming bruker begge lysprofiler og slipper gruve og foss før første bilde', async () => {
  for (const enabled of [true, false]) {
    const world = new T.Scene(), samples = new T.Group(), mine = new T.Group()
    const sun = new T.DirectionalLight()
    sun.castShadow = enabled
    world.add(sun)
    samples.add(mine)
    let target = null, icons = false
    const profiles = []
    const renderer = {
      shadowMap: { enabled },
      setRenderTarget(value) { target = value },
      async compileAsync(source, camera, scene) {
        assert.ok(camera.isPerspectiveCamera)
        if (source === world) profiles.push(sun.castShadow)
        if (source === samples) {
          assert.equal(scene, world)
          assert.ok(source.children.some(m => m.isInstancedMesh && m.instanceColor))
          assert.ok(source.children.some(m => m.isInstancedMesh && !m.instanceColor))
          assert.equal(mine.parent, samples)
        }
        if (target) assert.ok(source.children.every(m => m.material.isMeshDepthMaterial))
      },
    }
    await warmShaders(renderer, world, sun, { warm() { icons = true } }, samples)
    assert.deepEqual(profiles, [!enabled, enabled])
    assert.equal(renderer.shadowMap.enabled, enabled)
    assert.equal(sun.castShadow, enabled)
    assert.ok(icons && !target && !mine.parent && !samples.children.length)
  }
})

test('Grafikken reagerer på vedvarende lav FPS. Ingen pendling etter et mislykket forsøk på høyere kvalitet', () => {
  const g = graphics(),
    full = g.current
  g.sample(14)
  g.sample(59)
  g.sample(37)
  assert.equal(g.current, full)
  g.restart()
  assert.equal(g.sample(36), false)
  assert.equal(g.sample(38), true)
  const middle = g.current
  assert.ok(middle.shadows && middle.pixels < full.pixels)
  for (let i = 0; i < 8; i++) g.sample(58)
  assert.equal(g.current, middle)
  assert.equal(g.sample(58), true)
  assert.equal(g.current, full)
  g.sample(46)
  g.sample(40)
  for (let i = 0; i < 40; i++) g.sample(60)
  assert.equal(g.current, middle)
  g.select('auto')
  assert.equal(g.current, full)
  g.sample(18)
  g.sample(18)
  assert.ok(!g.current.shadows)
})
test('Mobil prøver ett trinn, går tilbake ved 30 Hz-tak og slutter å endre oppløsning', () => {
  const g = graphics(true),
    full = g.current
  assert.equal(g.sample(30), false)
  assert.equal(g.sample(30), true)
  assert.equal(g.level, 1)
  assert.equal(g.current.horizon, full.horizon)
  assert.ok(g.current.shadows)
  assert.equal(g.sample(31), false)
  assert.equal(g.sample(30), true)
  for (let i = 0; i < 20; i++) assert.equal(g.sample(30), false)
  assert.equal(g.current, full)
  g.select('auto')
  for (const fps of [45, 45, 44, 45]) assert.equal(g.sample(fps), false)
  g.sample(38)
  assert.equal(g.sample(38), true)
  for (let i = 0; i < 8; i++) g.sample(50)
  assert.equal(g.level, 1)
})
test('Mobil øker flyten i små trinn før den endrer skygger og sikt', () => {
  const g = graphics(true)
  let last = 1
  for (const [fps, level, pixels] of [[18, 1, 1350000], [25, 1, 1080000], [33, 2, 1080000], [40, 3, 690000]]) {
    if (g.level > 0) {
      assert.equal(g.sample(fps), false)
      assert.equal(g.sample(fps), false)
    }
    assert.equal(g.sample(fps), false)
    assert.equal(g.sample(fps), true)
    assert.equal(g.level, level)
    assert.equal(g.current.pixels, pixels)
    const ratio = resolution(g.current, 1280, 720, 1)
    assert.ok(ratio <= last)
    last = ratio
  }
})
test('Manuelle grafikkvalg låser kvaliteten. Flyt velger laveste budsjett', () => {
  const g = graphics(true), full = g.current
  for (const mode of ['speed', 'quality']) {
    g.select(mode)
    assert.equal(g.current.pixels, mode === 'speed' ? 690000 : 1750000)
    for (let i = 0; i < 24; i++) g.sample(i < 10 ? 16 : 120)
    assert.equal(g.current.shadows, mode === 'quality')
    for (const [w, h, d] of [
      [5120, 1440, 1],
      [2560, 1600, 1.25],
      [844, 390, 3],
    ]) {
      const r = resolution(g.current, w, h, d)
      assert.ok(r <= d && r <= g.current.ratio && w * h * r * r <= g.current.pixels + 1e-6)
    }
  }
  assert.equal(resolution(full, 844, 390, 3), 1.45)
})
test('Skygger følger reise, tid, hytte, tre og profil umiddelbart, med full takt ved 30 Hz', () => {
  const map = { enabled: true }, run = shadowSchedule(map)
  const bag = {cut: []}
  const frame = (dt = 16, x = 0, time = 3) => {
    run(dt, [x,4], bag, time)
    const update = map.needsUpdate
    map.needsUpdate = false // WebGLShadowMap.render
    return update
  }
  assert.equal(map.autoUpdate, false)
  assert.deepEqual([frame(), frame(), frame()], [true, false, true])
  bag.cut.push(3)
  assert.ok(frame())
  bag.cabin = {x:1}
  assert.ok(frame())
  assert.ok(frame(16, 120))
  assert.ok(frame(16, 120, 50))
  assert.ok(frame(33) && frame(33) && frame(33))
  map.enabled = false
  assert.equal(frame(), false)
  map.enabled = true
  assert.ok(frame())
})
test('Begge plener beholder celle-ID, avgrenser flisene og sender bare endrede strå', () => {
  for (const center of [lawnCenter, bjornCenter]) {
    const scene = new T.Scene(), bag = { per: 'mowing', lawn: [0] }
    const grass = lawn(scene, bag, () => {}, center)
    grass.update(0, center)
    const tiles = scene.children[0].children.filter(m => m.isInstancedMesh)
    assert.equal(tiles.length, 4)
    assert.equal(tiles.reduce((n,t) => n + t.count, 0), cells)
    assert.ok(tiles.every(t => t.frustumCulled && t.boundingSphere.radius < 8))
    const m = new T.Matrix4()
    tiles[0].getMatrixAt(0, m)
    assert.ok(m.elements[5] < .06)
    const deck = [center[0]-2, center[1]-3]
    grass.update(1, deck, deck)
    assert.ok(bag.lawn.length > 1)
    for (const key of ['instanceMatrix', 'instanceColor']) {
      const changed = tiles.filter(t => t[key].updateRanges.length)
      assert.deepEqual(changed, [tiles[0]])
      assert.equal(changed[0][key].updateRanges.length, bag.lawn.length - 1)
    }
    grass.update(2, [center[0]+40, center[1]])
    assert.ok(tiles.every(t => t.geometry.drawRange.count === 42))
    grass.update(3, center)
    assert.ok(tiles.every(t => t.geometry.drawRange.count === Infinity))
  }
})
test('Terreng følger kameraet etter vending, bytte til oversikt og hurtigreise over regiongrenser', () => {
  const scene = new T.Scene()
  function tile(x, z) {
    const g = new T.BoxGeometry(5, 0.1, 5).translate(x, 0, z)
    const obj = new T.Mesh(g)
    scene.add(obj)
    return obj
  }
  const a = tile(0, -8),
    b = tile(0, 8),
    c = tile(-810, 20)
  const other = new T.Group()
  scene.add(other)
  const prepare = terrainView(scene, [a, b, c])
  const eye = new T.PerspectiveCamera(55, 16 / 9, 0.05, 138)
  eye.position.set(0, 1, 0)
  prepare(eye)
  assert.ok(a.parent && !b.parent && !c.parent)
  eye.lookAt(0, 0, 8)
  prepare(eye)
  assert.ok(!a.parent && b.parent && !c.parent)
  const high = new T.OrthographicCamera(-18, 18, 15, -15, 0.1, 155)
  high.position.set(-810, 22, 23)
  high.lookAt(-810, 0, 20)
  prepare(high)
  assert.ok(!a.parent && !b.parent && c.parent)
  prepare(eye)
  assert.ok(b.parent && !c.parent && other.parent)
})
test('Sikttesten er lik trekanttesten i Three.js for sammenhengende, indekserte og uindekserte flater', () => {
  const base = new T.TorusGeometry(2, 0.7, 12, 18)
  for (const geometry of [base, base.toNonIndexed()]) {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const cast = new T.Raycaster(),
      check = sightTest(geometry)
    for (let i = 0; i < 180; i++) {
      const from = new T.Vector3(3 * Math.sin(i * 2.11), 2.8 * Math.cos(i * 0.5), i % 3 === 0 ? -4 : 3)
      const to = new T.Vector3(Math.sin(i * 0.34) * 2.6, Math.cos(i * 4) * 2, Math.sin(i * 0.73) * 1.5)
      cast.set(from, to.clone().sub(from).normalize())
      cast.far = from.distanceTo(to)
      assert.equal(check(cast.ray, cast.far ** 2), cast.intersectObject(mesh).length > 0)
    }
  }
})
