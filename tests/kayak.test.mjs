import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, PerspectiveCamera, Vector3, Triangle } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { at, finish, onWater, navigable, crossings, deckLevel, raceRoads } from '../src/kayak/course.js'
import { kayak } from '../src/kayak/model.js'
import { pose, follow } from '../src/kayak/river.js'
import {
  advance,
  gates,
  launch,
  missCost,
  obstacles,
  rapids,
  recordKayak,
  result,
  tick,
  timeText,
  wrap,
} from '../src/kayak/race.js'
import { roadMesh, walkable } from '../src/world.js'
import { byKayak, mooring, landingSpot } from '../src/kayak/vuku.js'
import { kayakTarget } from '../src/kayak/log.js'
import { waterKind } from '../src/hydrology.js'

test('Kajakken flyter i Verdalselva og nås fra brua ved Vuku, uten å dekke Peter', () => {
  for (const yaw of [1.79, 1.83, 1.87]) {
    for (let s = -1.21; s <= 1.21; s += 0.1) {
      for (const u of [-0.4, 0.4]) {
        const x = mooring[0] + Math.sin(yaw) * s + Math.cos(yaw) * u
        const z = mooring[1] + Math.cos(yaw) * s - Math.sin(yaw) * u
        assert.equal(waterKind(x, z), 3)
        assert.ok(navigable(x, z))
      }
    }
  }
  assert.ok(byKayak([564.65, -43.65]) && byKayak([564.8, -44.5]))
  const pin = [kayakTarget.x, kayakTarget.z]
  assert.ok(walkable(pin) && byKayak(pin))
  assert.ok(!byKayak([570.3, -40.65]) && !byKayak([571.75, -42.75]))
  const open = (x, z) => walkable([x, z])
  const bank = landingSpot(open)
  assert.ok(bank && walkable(bank))
  assert.ok(landingSpot((x, z) => x > bank[0] && open(x, z)))
  assert.equal(landingSpot(() => false), undefined)
})

test('Verdalselva fra Vuku til mål har vann under hele skroget, også langs kantene', () => {
  assert.ok(finish > 460 && finish < 470)
  for (let i = 0; i <= finish * 10; i++) {
    const s = i / 10,
      p = at(s)
    assert.ok(p.min < -0.42 && p.max > 0.42)
    assert.equal(waterKind(p.x, p.z), 3)
    for (const lane of [p.min, 0, p.max]) {
      const { x, z, dx, dz } = at(s, lane)
      for (let j = -8; j <= 8; j++)
        for (const w of [-0.4, 0.4]) {
          assert.ok(navigable(x + dx * j * 0.15 - dz * w, z + dz * j * 0.15 + dx * w), 'På land ved ' + s)
        }
    }
  }
})

test('To lave bruer i kajakkprøven. Vanlig vei beholder høyden', () => {
  const mesh = raceRoads()
  let spans = 0,
    under = false
  for (let i = 0; i <= finish * 10; i++) {
    const s = i / 10,
      p = onWater(s)
    const deck = roadMesh.deck(p.x, p.z)
    if (!Number.isFinite(deck)) {
      under = false
      continue
    }
    if (!under) spans++
    under = true
    assert.ok(deck - 0.24 - p.y < 1)
    const height = deckLevel({ ...p, y: deck }) - 0.24 - p.y
    assert.ok(height > 1.22 && height < 1.31)
  }
  assert.equal(spans, 2)
  for (const strip of mesh.strips) {
    const src = roadMesh.strips.find((q) => q.path === strip.path)
    for (const [i, row] of strip.rows.entries()) {
      for (const side of ['left', 'right']) {
        const q = src.rows[i][side]
        assert.equal(row[side].y, deckLevel(q))
      }
    }
  }
})
const targets = [
  ...gates,
  ...rapids,
  ...obstacles.map((o) => ({ ...o, offset: -Math.sign(o.offset) * 0.62 })),
].sort((a, b) => a.s - b.s)
// A test paddler reacts ten times a second. Only use left, right and paddle.
function aim(r) {
  const next = targets.find((t) => t.s > r.s)
  const ref = at(r.s + 2.5),
    here = at(r.s)
  const lateral = (next?.offset ?? 0) - r.offset
  const distance = (next?.s ?? finish) - r.s
  const track = Math.atan2(ref.dz, ref.dx)
  const yaw = track + Math.atan2(lateral, Math.max(1.1, distance * 0.62)) * 1.42
  const turn = wrap(yaw - r.angle - r.spin * 0.16)
  const bend = Math.abs(wrap(track - Math.atan2(here.dz, here.dx)))
  return [Math.abs(turn) < 0.07 ? 0 : Math.sign(turn), Math.abs(turn) < 0.43 && bend < 0.42]
}
function simulate(fps, steering = true, paddle = true, tour = false) {
  const r = launch(tour)
  let frames = 0,
    steps = 0,
    steer = 0
  while (!r.done && frames < fps * 300) {
    frames++
    while (steps < Math.floor(frames / (fps * tick)) && !r.done) {
      if (steps % 12 === 0 && steering) [steer, paddle] = aim(r)
      advance(r, steer, paddle)
      steps++
    }
  }
  assert.ok(r.done)
  return r
}

test('Et styretrykk dreier baugen først. Farten følger etter, også når knappen slippes', () => {
  for (const direction of [-1, 1]) {
    const run = launch()
    for (let i = 0; i < 30; i++) advance(run, 0, true)
    const start = run.angle
    for (let i = 0; i < 18; i++) advance(run, direction, true)
    assert.ok(direction * wrap(run.angle - start) > 0.11)
    assert.ok(Math.abs(run.offset) < 0.05)
    const first = run.angle
    for (let i = 0; i < 40; i++) advance(run, 0, true)
    assert.ok(direction * wrap(run.angle - first) > 0.05)
    assert.ok(direction * run.offset > 0.21)
    assert.ok(direction * wrap(Math.atan2(run.vz, run.vx) - start) > 0.09)
    assert.ok(Math.abs(run.spin) < 0.2)
  }
})
test('Strømmen overtar ikke styringen på vei inn i første sving', () => {
  const r = launch(),
    initial = r.angle
  while (r.s < 12) advance(r, 0, true)
  const tangent = at(r.s)
  assert.ok(Math.abs(wrap(r.angle - initial)) < 0.15)
  assert.ok(Math.abs(wrap(r.angle - Math.atan2(tangent.dz, tangent.dx))) > 0.36)
})
test('Med vanlige venstre- og høyretrykk er alle porter og stryk oppnåelige ved 15–120 bilder/s', () => {
  const first = simulate(15)
  assert.equal(first.hits, gates.length)
  assert.equal(first.boosts, rapids.length)
  assert.equal(first.missed + first.bumps, 0)
  for (const hz of [24, 30, 59, 60, 90, 120]) assert.deepEqual(simulate(hz), first)
})
test('Bare elveløp med alle portene gir topplistetid, uavhengig av rekorden med tillegg', () => {
  const run = simulate(60)
  const bag = {}
  const unchanged = { best: false, perfectBest: false }
  for (const partial of [launch(), { ...run, done: false }, { ...run, tour: true }])
    assert.deepEqual(recordKayak(bag, partial), unchanged)
  assert.deepEqual(bag, {})
  const missed = { ...run, hits: gates.length - 1, missed: 1, seconds: run.seconds - 3 }
  assert.deepEqual(recordKayak(bag, missed), { best: true, perfectBest: false })
  assert.equal(bag.kayak, result(missed))
  assert.ok(!bag.kayakPerfect)
  assert.deepEqual(recordKayak(bag, run), { best: false, perfectBest: true })
  assert.equal(bag.kayakPerfect, result(run))
  assert.deepEqual(recordKayak(bag, run), unchanged)
  assert.deepEqual(recordKayak(bag, { ...run, seconds: run.seconds + 1 }), unchanged)
  const faster = { ...run, seconds: run.seconds - 2 }
  assert.deepEqual(recordKayak(bag, faster), { best: true, perfectBest: true })
  assert.equal(bag.kayak, result(faster))
  assert.equal(bag.kayakPerfect, result(faster))
})
test('Kajakken kan svinge langs begge bredder uten å gå på land eller sette seg fast', () => {
  for (const input of [() => 1, () => -1, (s) => Math.sin(s * 0.73)]) {
    const r = launch()
    let step = 0
    while (!r.done && step < 36000) {
      advance(r, input(r.s), true)
      if (step++ % 5) continue
      const p = at(r.s, r.offset),
        dx = Math.cos(r.angle),
        dz = Math.sin(r.angle)
      for (const [a, b] of [
        [1.2, 0.021],
        [1.04, 0.136],
        [0.75, 0.274],
        [0.39, 0.376],
        [0, 0.4],
      ]) {
        for (const u of [-a, a])
          for (const v of [-b, b])
            assert.ok(navigable(p.x + dx * u - dz * v, p.z + dz * u + dx * v), 'Skroget ved ' + r.s)
      }
    }
    assert.ok(r.done)
  }
})

// Use the same triangles as the deck renderer, including the skewed crossing.
function clearanceAt(network, bridge) {
  const faces = []
  const point = (p) => new Vector3(p.x, 0, p.z)
  for (const { rows } of network.strips)
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i]
      if (Math.hypot(a.x - bridge.x, a.z - bridge.z) > 8) continue
      for (const [p, q, r] of [
        [a.left, a.right, b.left],
        [a.right, b.right, b.left],
      ]) {
        const triangle = new Triangle(point(p), point(q), point(r))
        faces.push({ triangle, p, q, r })
      }
    }
  const v = new Vector3()
  return (pos) => {
    const at = point(pos)
    let gap = Infinity
    for (const { triangle, p, q, r } of faces) {
      if (!triangle.containsPoint(at)) continue
      triangle.getBarycoord(at, v)
      gap = Math.min(gap, v.x * p.y + v.y * q.y + v.z * r.y - 0.24 - pos.y)
    }
    return gap
  }
}
test('Lua og åra går så vidt under begge brudekkene, også ved fullt styreutslag', async () => {
  const bytes = readFileSync(new URL('../blender/vandrer.glb', import.meta.url))
  const asset = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const rig = kayak(asset.scene),
    network = raceRoads(),
    bounds = new Box3()
  const camera = new PerspectiveCamera()
  for (const bridge of crossings) {
    const gap = clearanceAt(network, bridge)
    let min = Infinity,
      max = 0,
      cameraGap = Infinity
    for (let i = -16; i <= 36; i++) {
      const s = bridge.s + i * 0.25,
        bank = at(s)
      for (const side of [-1, 0, 1]) {
        const offset = [bank.min, 0, bank.max][side + 1],
          p = onWater(s, offset)
        const r = {
          s,
          offset,
          angle: Math.atan2(p.dz, p.dx) + side * 0.52,
          lean: side * 0.38,
          speed: 11,
          boost: 1,
        }
        for (const aspect of [0.5, 2]) {
          camera.aspect = aspect
          follow(camera, r, p, Math.atan2(-p.dx, -p.dz))
          cameraGap = Math.min(cameraGap, gap(camera.position))
        }
        if (!Number.isFinite(gap(p))) continue
        for (const turn of [-1.38, -0.6, 0, 0.6, 1.38])
          for (let k = 0; k < 8; k++) {
            r.angle = Math.atan2(p.dz, p.dx) + turn
            const angle = (k * Math.PI) / 4
            pose(rig, r, p, (angle - s) / 3.6, angle, 1)
            const y = bounds.setFromObject(rig.boat, true).max.y
            const margin = gap({ ...p, y })
            min = Math.min(min, margin)
            max = Math.max(max, margin)
          }
      }
    }
    assert.ok(min > 0.015 && max < 0.155, 'Klaring ' + min + '–' + max)
    assert.ok(cameraGap > 0.09 && cameraGap < 0.26, 'Kamera ' + cameraGap)
  }
})

test('Bom gir bare ett tillegg per port og ingen nye hendelser etter målgang', () => {
  const r = simulate(60, false)
  assert.ok(r.missed > 0 && r.bumps > 0)
  assert.equal(r.missed + r.hits, gates.length)
  assert.equal(result(r), Math.round(100 * r.seconds) + 100 * missCost * r.missed)
  const copy = { ...r }
  advance(r, 1, true, () => assert.fail())
  assert.deepEqual(r, copy)
  assert.equal(timeText(6010), '1:00,10')
  assert.equal(timeText(99), '0:00,99')
})

test('Rolig tur følger strømmen til mål uten portkrav. Padling gir kortere tid', () => {
  const r = simulate(30, false, false, true)
  assert.equal(r.hits + r.missed, 0)
  assert.ok(simulate(30, false, true, true).seconds < r.seconds)
})

test('Stryk gir ekstra fart. Stein og drivtømmer bremser og avbryter fartsøkningen', () => {
  for (const m of [...obstacles, ...rapids]) {
    const r = launch()
    while (r.s < m.s - 0.25) advance(r, 0, true)
    const p = at(m.s)
    Object.assign(r, {
      s: m.s - 0.02,
      speed: 8,
      offset: m.offset,
      vx: p.dx * 8,
      vz: p.dz * 8,
      angle: Math.atan2(p.dz, p.dx),
      boost: 1,
    })
    const event = []
    advance(r, 0, true, (type) => event.push(type))
    if (m.type === 'rapid') {
      assert.deepEqual(event, ['boost'])
      assert.ok(r.boost > 1)
    } else {
      assert.deepEqual(event, [m.type])
      assert.ok(r.speed < 4)
      assert.equal(r.boost, 0)
    }
  }
})
