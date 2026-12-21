import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { graphics, resolution } from '../src/graphics.js'
import { sightTest } from '../src/occlusion.js'
import { terrainView } from '../src/terrain.js'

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
test('Mobil beholder profilen ved 30 FPS. Grafikkvalgene overstyrer automatikk og begrenser bare 3D-oppløsningen', () => {
  const g = graphics(true),
    full = g.current
  for (let i = 0; i < 20; i++) g.sample(30)
  assert.equal(g.current, full)
  for (const mode of ['speed', 'quality']) {
    g.select(mode)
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
