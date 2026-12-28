import { test } from 'node:test'
import assert from 'node:assert/strict'
import { surface } from '../src/world.js'
import { courses, defaults } from '../src/flight/courses.js'
import { race, tuning } from '../src/flight/event.js'
import { launch, glideStep, scale, trimSpeed, trimSlope, turn, clamp } from '../src/flight/glide.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Scene } from 'three'
import { readFileSync } from 'node:fs'
import { landscape } from '../src/art.js'
const names = ['klokketarn', 'levanger', 'verdalsora', 'kirker', 'kirkegard', 'landemerker', 'mule', 'lokale']
const world = landscape(
  new Scene(),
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
    for (const hz of [15, 20, 24, 30, 60, 120])
      for (const skip of [[], [2], [2, 5]]) {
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
