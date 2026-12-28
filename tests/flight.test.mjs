import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visibility } from '../src/visibility.js'
import { surface } from '../src/world.js'
import { courses, defaults } from '../src/flight/courses.js'
import { race, tuning } from '../src/flight/event.js'
import { launch, glideStep, scale, trimSpeed, trimSlope, turn, clamp } from '../src/flight/glide.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Scene } from 'three'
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
function run(c, skip = [], hz = 60, steer = true) {
  const hits = []
  const f = race(
    c,
    defaults,
    (type, n) => {
      if (type === 'ring') hits.push(n.next - 1)
    },
    world.blocked,
  )
  while (f.stats.status === 'flying') {
    const { s, stats } = f
    const g = c.gates[stats.next],
      x = g.x - s.x,
      z = g.z - s.z
    const shift = skip.includes(stats.next) ? g.radius + 1.9 : 0
    const error = turn(Math.atan2(x + shift * Math.cos(g.yaw), -z - shift * Math.sin(g.yaw)) - s.yaw)
    const side = clamp(error * 2.5 - s.bank * 0.4, -1, 1)
    const pull = clamp((g.y - s.y - trimSlope * Math.hypot(x, z)) * 0.18, -0.8, 0.75)

    f.advance(1 / hz, steer ? side : 0, steer ? pull : 0)
  }
  return { hits, f }
}

test('Hårskallen er uendret. De tre andre krever slalåm og gjentatte opptrekk', () => {
  const [easy, ...challengers] = courses
  assert.equal(easy.recordKey, 'haar')
  assert.equal(easy.seconds, 22)
  assert.deepEqual(
    easy.gates.map((g) => +g.y.toFixed(4)),
    [41.7661, 39.7928, 36.5616, 32.7465, 29.7464, 27.6813, 25.5548, 22.108, 18.3136],
  )
  const lateral = (c) =>
    c.gates.map(
      (g) => Math.round((g.x - c.start.x) * Math.cos(g.yaw) + (g.z - c.start.z) * Math.sin(g.yaw)) || 0,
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
  test(c.peak.name + ' · ringene og målporten har klaring over terreng og trær', () => {
    for (const g of c.gates) {
      for (let i = -20; i <= 20; i++) {
        const k = i / 20,
          r = g.radius * k,
          x = g.x + Math.cos(g.yaw) * r,
          z = g.z + Math.sin(g.yaw) * r
        const y = g.y - g.radius * (g.end ? 0.84 : Math.sqrt(1 - k * k))
        assert.ok(y > surface(x, z) + 2)
        for (const tree of world.blocked.at(x, z)) {
          if (tree.tree && !tree.retired && Math.hypot(tree[0] - x, tree[1] - z) < tree[4])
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
        assert.equal(stats.coins, 5 * hits.length)
        assert.ok(stats.left > 0 && Math.abs(stats.left + stats.elapsed - c.seconds - hits.length * 3) < 1e-6)
        const before = { ...stats }
        f.advance(1, 0, 0)
        assert.deepEqual(stats, before)
      }
  })
}
test('Stikka styrer nese og krenging, stup gir fart, opptrekk bruker fart', () => {
  const c = courses[0],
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
test('Egne belønninger, engangsutbetaling og tidsavbrudd', () => {
  assert.deepEqual(tuning({ bonus: 90, coins: -1, timeAdjust: null }), { bonus: 10, coins: 0, timeAdjust: 0 })
  const c = courses[0],
    f = race(c, { coins: 7, bonus: 4, timeAdjust: 1 })
  f.advance(5, 0, 0)
  assert.equal(f.stats.coins, 7)
  assert.ok(Math.abs(f.stats.left - c.seconds) < 1e-6)
  Object.assign(f.s, launch(c))
  f.advance(5, 0, 0)
  assert.equal(f.stats.coins, 7)
  const short = race(c, { timeAdjust: -15, bonus: 0 })
  short.advance(30, 0, 0)
  assert.equal(short.stats.status, 'timeout')
  assert.equal(short.stats.coins, 5)
})
