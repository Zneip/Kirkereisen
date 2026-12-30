import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visibility } from '../src/visibility.js'
import { surface, navigable } from '../src/world.js'
import { courses, defaults } from '../src/flight/courses.js'
import { landingTrack } from '../src/flight/landing.js'
import { alreadyPaid, flightLog, flightCoins, recordFlight } from '../src/flight/log.js'
import { race, tuning } from '../src/flight/event.js'
import { launch, glideStep, scale, trimSpeed, trimSlope, turn, clamp } from '../src/flight/glide.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Scene, Vector3 } from 'three'
import { gates } from '../src/flight/sky.js'
import { trials } from '../src/trials.js'
import {
  trailStart,
  fromRamp,
  onRamp,
  rampHeight,
  deckLevel,
  canStep,
  supports,
  launchRamp,
  clearRamp,
} from '../src/flight/ramp.js'
import { readFileSync } from 'node:fs'
import { landscape } from '../src/art.js'
const names = ['klokketarn', 'levanger', 'verdalsora', 'kirker', 'kirkegard', 'landemerker', 'mule', 'lokale']
const scene = new Scene()
const world = landscape(
  scene,
  ...(await Promise.all(
    names.map(
      async (name) =>
        (
          await new GLTFLoader().parseAsync(
            Uint8Array.from(readFileSync('blender/' + name + '.glb')).buffer,
            '',
          )
        ).scene,
    ),
  )),
  clearRamp,
)

test('Fjernere skog tegnes og fjernes igjen uten å flytte spilleren', () => {
  const { x, z } = courses[0].start
  function instances(mode, flying) {
    world.updateScenery(x, z, false, visibility(mode, null, flying))
    const batches = []
    scene.traverseVisible((obj) => {
      if (obj.isInstancedMesh) batches.push(obj.id)
    })
    return batches.sort((a, b) => a - b)
  }
  for (const flying of [false, true]) {
    const original = instances('normal', flying)
    const long = instances('long', flying)
    const wide = instances('wide', flying)
    assert.ok(original.length < long.length && long.length < wide.length)
    assert.deepEqual(instances('normal', flying), original)
  }
})

// Test pilot uses stick inputs only, aiming off-centre on selected rings.
function run(c, skip = [], hz = 60, steer = true, practice = false) {
  const hits = []
  const f = race(
    c,
    defaults,
    (type, n) => {
      if (type === 'ring') hits.push(n.next - 1)
    },
    world.blocked,
    practice,
  )
  while (f.stats.status === 'flying') {
    const { s, stats } = f
    const g = c.gates[stats.next],
      x = g.x - s.x,
      z = g.z - s.z
    const shift = skip.includes(stats.next) ? g.radius + 1.9 : 0
    const error = turn(Math.atan2(x + shift * g.right.x, -z - shift * g.right.z) - s.yaw)
    const side = clamp(error * 2.5 - s.bank * 0.4, -1, 1)
    const pull = clamp((g.y - s.y - trimSlope * Math.hypot(x, z)) * 0.18, -0.8, 0.75)

    f.advance(1 / hz, steer ? side : 0, steer ? pull : 0)
  }
  return { hits, f }
}

test('Hårskallen beholder de samme ringplasseringene. De tre andre krever slalåm og gjentatte opptrekk', () => {
  const [easy, ...challengers] = courses
  assert.equal(easy.recordKey, 'haar')
  assert.equal(easy.seconds, 22)
  assert.deepEqual(
    easy.gates.map((g) => +g.y.toFixed(4)),
    [41.7661, 39.7928, 36.5616, 32.7465, 29.7464, 27.6813, 25.5548, 22.108, 18.3136],
  )
  const lateral = (c) =>
    c.gates.map(
      (g) =>
        Math.round((g.x - c.summit.x) * Math.cos(c.start.yaw) + (g.z - c.summit.z) * Math.sin(c.start.yaw)) ||
        0,
    )
  assert.deepEqual(lateral(easy), [0, 2, 9, 11, 5, -8, -10, -2, 3])
  for (const c of challengers) {
    assert.notEqual(c.recordKey, c.peak.id)
    const xs = lateral(c).slice(0, -1)
    assert.ok(Math.max(...xs) - Math.min(...xs) >= 35)
    const dy = c.gates.slice(1, -1).map((g, i) => g.y - c.gates[i].y)
    assert.ok(dy.filter((v) => v > 1.5).length >= 2)
    assert.ok(dy.filter((v) => v < -6).length >= 2)
  }
})

for (const c of courses) {
  test(c.peak.name + ' · fra stien til rampa og første ring', () => {
    const trial = trials[1].find((t) => t.title === 'Fly fra ' + c.peak.name)
    assert.deepEqual(trial.pos, trailStart(c))
    assert.equal(trial.yaw, c.start.yaw)
    const [offset, start] = onRamp(c, ...trailStart(c))
    const { length } = c.ramp
    assert.ok(start > length && length >= 9)
    assert.ok(new Vector3(...fromRamp(c, 0, length), 0).distanceTo(new Vector3(...c.peak.cairn, 0)) > 3.9)
    for (const {
      item: [x, z, r],
    } of world.rocks) {
      const [right, b] = onRamp(c, x, z)
      if (b >= 0 && b <= length) assert.ok(Math.abs(right) > 1.6 + r, 'stein i rampen')
    }
    const model = launchRamp(c)
    assert.ok(model.group.children[0].geometry.attributes.position.array.every(Number.isFinite))
    for (const row of supports(c))
      for (const { r, ground } of row.feet) {
        assert.equal(ground, surface(...fromRamp(c, r, row.b)))
        if (row.b < 1) assert.ok(row.level - ground > 1.6)
      }
    for (let i = 0; i <= 100; i++) {
      const b = (start * i) / 100
      const pos = fromRamp(c, offset, b)
      const [r, back] = onRamp(c, ...pos)
      assert.ok(Math.abs(r - offset) < 1e-8 && Math.abs(b - back) < 1e-8)
      if (b > length) assert.ok(navigable(world.blocked, ...pos), 'gangsti ' + b)
      if (b <= length) {
        for (const j of [-1.45, 0, 1.45]) {
          const p = fromRamp(c, j, b)
          assert.ok(rampHeight(c, ...p) >= surface(...p), 'rampe ' + b)
        }
      }
      if (b >= 2.9) assert.ok(canStep(c, fromRamp(c, 0, b + 0.13), ...pos), 'tilgang ' + b)
    }
    assert.equal(rampHeight(c, ...fromRamp(c, 2, 1)), -Infinity)
    assert.ok(!canStep(c, fromRamp(c, 1.24, 5), ...fromRamp(c, 1.4, 5)))
    assert.ok(!canStep(c, fromRamp(c, 1.65, 5), ...fromRamp(c, 1.4, 5)))
    assert.ok(!canStep(c, fromRamp(c, 0, 3), ...fromRamp(c, 0, 2.87)))
    assert.ok(canStep(c, fromRamp(c, 0, length - 0.06), ...fromRamp(c, 0, length + 0.06)))
    assert.ok(c.start.y > deckLevel(c, 0) && c.start.y < deckLevel(c, 0) + 1)
  })
  test(c.peak.name + ' · portene står vinkelrett på innflygingen og treffplanet følger modellen', () => {
    const models = gates(c).children
    let last = c.start
    for (const [i, g] of c.gates.entries()) {
      const q = models[i].quaternion
      const dir = new Vector3().subVectors(g, last).normalize()
      assert.ok(dir.distanceTo(g.normal) < 1e-9)
      assert.ok(new Vector3(0, 0, -1).applyQuaternion(q).distanceTo(dir) < 1e-9)
      assert.ok(new Vector3(1, 0, 0).applyQuaternion(q).distanceTo(g.right) < 1e-9)
      assert.ok(new Vector3(0, 1, 0).applyQuaternion(q).distanceTo(g.up) < 1e-9)
      for (const fraction of [0.98, 1.02]) {
        const f = race(c)
        f.stats.next = i
        const entry = new Vector3(g.radius * fraction, 0, 0.004).applyQuaternion(q).add(g)
        Object.assign(f.s, entry, { yaw: g.yaw, gamma: g.pitch })
        f.advance(1 / 120, 0, 0)
        if (g.end) assert.equal(f.stats.status, fraction < 1 ? 'finish' : 'wide')
        else {
          assert.equal(f.stats.next, i + 1)
          assert.equal(f.stats.hits, Number(fraction < 1))
        }
      }
      last = g
    }
  })
  test(c.peak.name + ' · ringene og målporten har klaring over terreng og trær', () => {
    for (const g of c.gates) {
      for (let i = -100; i <= 100; i++) {
        const k = i / 100,
          r = g.radius * k,
          bottom = g.radius * (g.end ? 0.84 : Math.sqrt(1 - k * k))
        const x = g.x + g.right.x * r - g.up.x * bottom
        const z = g.z + g.right.z * r - g.up.z * bottom
        const y = g.y - g.up.y * bottom
        assert.ok(y > surface(x, z) + 2)
        for (const tree of world.blocked.at(x, z)) {
          if (tree.tree && !tree.retired && Math.hypot(tree[0] - x, tree[1] - z) < tree[4] + 0.35)
            assert.ok(y > surface(tree[0], tree[1]) + tree[3])
        }
      }
    }
  })
  test(c.peak.name + ' · fullfør med 0–2 bom, også ved 15 bilder/s', () => {
    assert.equal(run(c, [], 60, false).f.stats.status, 'timeout')
    const misses = c.peak.id === 'haervola' ? [3, 6] : [2, 5]
    for (const hz of [15, 20, 24, 30, 60, 120])
      for (const skip of [[], misses.slice(0, 1), misses]) {
        const { f, hits } = run(c, skip, hz)
        const { stats } = f
        assert.equal(stats.status, 'finish')
        assert.deepEqual(
          hits,
          Array.from({ length: c.rings }, (_, i) => i).filter((i) => !skip.includes(i)),
        )
        assert.equal(stats.hits, hits.length)
        assert.equal(stats.coins, c.finishBonus + hits.length)
        assert.ok(stats.left > 0 && Math.abs(stats.left + stats.elapsed - c.seconds - hits.length * 3) < 1e-6)
        const before = { ...stats }
        f.advance(1, 0, 0)
        assert.deepEqual(stats, before)
      }
  })
}
for (const c of courses) {
  for (const fromFinish of [false, true]) {
    test(c.peak.name + (fromFinish ? ' · fly videre gjennom mål' : ' · fly fritt fra rampa'), () => {
      const f = fromFinish ? run(c).f : race(c, defaults, undefined, world.blocked)
      const { s, stats } = f
      const pilot = { ...s }
      const score = () => [stats.hits, stats.next, stats.coins, stats.left]
      const before = score()
      assert.equal(stats.status, fromFinish ? 'finish' : 'flying')
      assert.equal(f.flyFree(), true)
      assert.deepEqual(s, pilot)
      assert.equal(f.flyFree(), false)
      assert.equal(stats.status, 'flying')
      const valid = (x, z) => navigable(world.blocked, x, z) && !clearRamp(x, z, 0.3)
      const track = landingTrack(valid)
      let frames = 0
      while (stats.status === 'flying' && frames++ < 9000) {
        track.follow(s)
        f.advance(1 / 60, 0, 0)
      }
      assert.ok(['ground', 'tree', 'outside'].includes(stats.status))
      assert.ok(frames > 60)
      if (!fromFinish) assert.ok(frames / 60 > c.seconds)
      assert.deepEqual(score(), before)
      const landing = track.land(s, stats.status)
      assert.equal(landing.yaw, s.yaw)
      assert.ok(valid(...landing.point))
      if (valid(s.x, s.z)) assert.deepEqual(landing.point, [s.x, s.z])
      assert.equal(f.flyFree(), false)
    })
  }
}

test('Land ved nærmeste strand eller siste trygge grunn, aldri på et sperret felt', () => {
  const track = landingTrack((x, z) => x < 0 && z === 0)
  const p = { x: 1, z: 0, yaw: Math.PI / 2 }
  assert.equal(track.land({ ...p, x: 100 }, 'outside').point, null)
  track.follow({ x: -8, z: 0 })
  track.follow(p)
  assert.deepEqual(track.land({ ...p, x: 100 }, 'ground').point, [-8, 0])
  const shore = landingTrack((x) => x < 0).land(p, 'ground').point
  assert.ok(shore[0] < 0 && shore[0] > -0.5)
  const missed = run(courses[0], [], 60, false).f
  assert.notEqual(missed.stats.status, 'finish')
  assert.equal(missed.flyFree(), false)
})

test('Alle perfekte løp gir 55 sølv per spilldag. Trening gir bare bestetider.', () => {
  const s = { gameDay: 1, flight: flightLog(1) }
  for (const day of [1, 2]) {
    s.gameDay = day
    for (const [i, c] of courses.entries()) {
      const failed = run(c, [], 60, false).f
      assert.equal(failed.stats.status, 'timeout')
      assert.equal(recordFlight(s, c, failed.stats).coins, 0)
      assert.ok(!alreadyPaid(s, c))
      const { f } = run(c)
      const first = recordFlight(s, c, f.stats)
      assert.equal(first.coins, [10, 12, 13, 20][i])
      assert.ok(alreadyPaid(s, c))
      assert.equal(recordFlight(s, c, f.stats).coins, 0)
      assert.ok(f.flyFree())
      assert.equal(recordFlight(s, c, f.stats).coins, 0)
      const practice = run(c, [], 60, true, true).f
      assert.equal(practice.stats.status, 'finish')
      assert.equal(practice.stats.coins, 0)
      const faster = { ...practice.stats, elapsed: practice.stats.elapsed - day }
      assert.deepEqual(recordFlight(s, c, faster), { best: true, rankBest: true, perfectBest: true, coins: 0 })
      assert.equal(s.flight.records[c.recordKey], faster.elapsed)
    }
    s.flight = flightLog(day, JSON.parse(JSON.stringify(s.flight)))
    assert.equal(flightCoins(s.flight), day * 55)
  }
})

test('Stikka styrer nese og krenging, stup gir fart, opptrekk bruker fart', () => {
  const c = { start: courses[0].summit },
    dive = launch(c),
    pull = launch(c),
    left = launch(c),
    right = launch(c)
  for (let i = 0; i < 60; i++) {
    glideStep(dive, 0, -1, 1 / 120)
    glideStep(pull, 0, 1, 1 / 120)
    glideStep(left, -1, 0, 1 / 120)
    glideStep(right, 1, 0, 1 / 120)
  }
  assert.ok(dive.pitch < 0 && dive.speed > trimSpeed && dive.y < c.start.y)
  assert.ok(pull.pitch > 0 && pull.speed < trimSpeed && pull.y > c.start.y)
  assert.ok(left.yaw < c.start.yaw && right.yaw > c.start.yaw && left.bank < 0 && right.bank > 0)
  for (let i = 0; i < 120; i++) glideStep(pull, 0, 1, 1 / 120)
  assert.ok(pull.stall)
  for (let i = 0; i < 820; i++) glideStep(pull, 0, 0, 1 / 120)
  assert.ok(!pull.stall && Math.abs(pull.speed - trimSpeed) < 0.2)
})
test('Ingen gratis energi ved veksling mellom stup og opptrekk i stille luft', () => {
  const s = launch(courses[0])
  const energy = () => s.speed ** 2 / 2 + (9.81 * s.y) / scale
  for (let i = 0; i < 3600; i++) {
    const before = energy()
    glideStep(s, Math.sin(i / 80), Math.cos(i / 110), 1 / 120)
    assert.ok(energy() < before)
  }
})
test('Ringløp og trening teller med tre sekunder per bom på alle fire toppene', () => {
  for (const c of courses) {
    const s = { gameDay: 1, flight: flightLog(1, { records: { [c.recordKey]: 25 } }) }
    const key = c.scoreField
    const misses = c.peak.id === 'haervola' ? [3, 6] : [2, 5]
    for (const skip of [misses, misses.slice(0, 1)]) {
      const result = run(c, skip).f.stats
      assert.equal(result.status, 'finish')
      const previous = s.flight.ranked[key] ?? Infinity
      assert.ok(!recordFlight(s, c, result).perfectBest)
      const cs = Math.round(result.elapsed * 100) + skip.length * 300
      assert.equal(s.flight.ranked[key], Math.min(cs, previous))
      assert.deepEqual(s.flight.perfect, {})
    }
    const earned = flightCoins(s.flight)
    const { f } = run(c, [], 60, true, true)
    const elapsed = f.stats.elapsed
    assert.deepEqual(recordFlight(s, c, f.stats), { best: false, rankBest: true, perfectBest: true, coins: 0 })
    assert.equal(s.flight.records[c.recordKey], 25)
    assert.equal(s.flight.perfect[key], Math.round(elapsed * 100))
    assert.ok(!recordFlight(s, c, { ...f.stats, elapsed: elapsed + 0.1 }).perfectBest)
    assert.ok(!recordFlight(s, c, { ...f.stats, status: 'wide', elapsed: elapsed - 0.1 }).perfectBest)
    assert.ok(recordFlight(s, c, { ...f.stats, elapsed: elapsed - 0.2 }).perfectBest)
    assert.ok(f.flyFree())
    assert.ok(!recordFlight(s, c, f.stats).perfectBest)
    assert.equal(flightCoins(s.flight), earned)
    assert.deepEqual(flightLog(1, s.flight).perfect, { [key]: Math.round((elapsed - 0.2) * 100) })
  }
})

test('Treff gir tid, og kun en vellykket målgang gir sølv', () => {
  assert.deepEqual(tuning({ bonus: 90, coins: -1, timeAdjust: null }), { bonus: 10, coins: 0, timeAdjust: 0 })
  const c = courses[0],
    f = race(c, { coins: 7, bonus: 4, timeAdjust: 1 })
  f.advance(5, 0, 0)
  assert.equal(f.stats.hits, 1)
  assert.equal(f.stats.coins, 0)
  assert.ok(Math.abs(f.stats.left - c.seconds) < 1e-6)
  Object.assign(f.s, launch(c))
  f.advance(5, 0, 0)
  assert.equal(f.stats.hits, 1)
  assert.equal(f.stats.coins, 0)
  const short = race(c, { timeAdjust: -15, bonus: 0 })
  short.advance(30, 0, 0)
  assert.equal(short.stats.status, 'timeout')
  assert.equal(short.stats.hits, 2)
  assert.equal(short.stats.coins, 0)
})
