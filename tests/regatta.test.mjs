import test from 'node:test'
import assert from 'node:assert/strict'
import { waterKind } from '../src/hydrology.js'
import { atFerry, dockIndex, islandAt, landing, piers, sites, walkable } from '../src/world.js'
import { targetFor } from '../src/atlas.js'
import { regattaTarget } from '../src/regatta/log.js'
import {
  launch,
  finished,
  pilot,
  advance,
  berth,
  dock,
  nearYacht,
  openWater,
  gates,
  trim,
  windAt,
  place,
  wrap,
  step,
} from '../src/regatta/race.js'

test('Seilbåten ligger i vannet ved odden vest for ferja og kan nås fra land', () => {
  assert.ok(berth[0] <= piers[1][0] - 9)
  assert.deepEqual(dock, [regattaTarget.x, regattaTarget.z])
  assert.ok(walkable(dock) && nearYacht(dock))
  assert.ok(islandAt(dock) && dockIndex(dock) === -1)
  assert.ok(nearYacht([-158.5, -157]))
  for (let x = -2.4; x <= 2.2; x += 0.2)
    for (let z = -0.94; z <= 0.94; z += 0.2) {
      assert.equal(waterKind(berth[0] + x, berth[1] + z), 1)
      assert.ok(!atFerry(berth[0] + x, berth[1] + z, 4))
    }
  assert.ok(!nearYacht(landing(1)))
  assert.deepEqual(targetFor(regattaTarget, landing(0)), { point: piers[0], label: 'Ferje til Ytterøy' })
  assert.deepEqual(targetFor(regattaTarget, landing(1)), { point: dock, label: regattaTarget.name })
})

test('Ytterøy rundt har 15 porter i fjorden og én hel runde om kirka', () => {
  assert.equal(gates.length, 15)
  const church = sites.find((s) => s.id === 'ytteroy')
  const angle = (p) => Math.atan2(p.z - church.z, p.x - church.x)
  let sum = 0
  for (const [i, g] of gates.entries()) {
    const next = gates[(i + 1) % gates.length]
    sum += wrap(angle(next) - angle(g))
    for (let j = -g.radius; j <= g.radius; j += 0.25)
      assert.ok(openWater(g.x - g.dz * j, g.z + g.dx * j), 'Port ' + i)
    for (let j = 0; j <= 150; j++)
      assert.ok(openWater(g.x + ((next.x - g.x) * j) / 150, g.z + ((next.z - g.z) * j) / 150))
  }
  assert.ok(Math.abs(sum + Math.PI * 2) < 1e-6)
})

test('Tre seilbåter klarer hele runden uten grunnstøting. Ferdige båter beholder plass og tid', () => {
  const fleet = [0, 1, 2].map((id) => launch(id))
  for (const b of fleet) {
    let previous = 1
    for (let i = 0; i < 240 / step && !finished(b); i++) {
      advance(b, pilot(b))
      assert.ok(b.passed === previous || b.passed === previous + 1)
      assert.ok(openWater(b.x, b.z))
      previous = b.passed
    }
    assert.equal(b.passed, 16)
    assert.equal(b.hits, 0)
    const saved = { ...b }
    advance(b, 1, 1)
    assert.deepEqual(b, saved)
  }
  assert.equal(place(fleet), 1)
  assert.equal(place(fleet.toReversed()), 3)
})

test('Sjøbrisen følger spilldøgnet og alle båtene møter samme vind på samme sted', () => {
  const afternoon = launch(0, 480)
  const rival = launch(1, 480)
  Object.assign(rival, { x: afternoon.x, z: afternoon.z })
  assert.deepEqual(trim(afternoon), trim(rival))
  assert.ok(trim(afternoon).speed > trim(launch(0, 1080)).speed)
  assert.notEqual(trim(afternoon).from, trim(launch(0, 780)).from)
})

test('Vind, kurs og seiltrim påvirker fart. Begge halser og manuell justering virker', () => {
  const sails = (angle, manual) => {
    const b = launch()
    b.angle = windAt(b.x, b.z, 0).from + angle
    for (let t = 0; t < 110; t++) {
      b.auto = !manual
      if (manual) b.sail = manual === 'good' ? trim(b).ideal : 82
      advance(b, 0)
    }
    return b
  }
  const reach = sails(1.4)
  assert.ok(reach.speed > sails(0).speed * 2)
  assert.ok(reach.speed > sails(1.4, 'bad').speed)
  assert.ok(reach.speed < sails(1.4, 'good').speed)
  assert.ok(reach.heel * sails(-1.4).heel < 0)
  advance(reach, 0, -1)
  assert.ok(!reach.auto)
  assert.notDeepEqual(windAt(-340, -75, 5), windAt(-340, -75, 80))
})

test('Feil port teller ikke. En båt som sitter fast, kommer tilbake til siste port med klokka i gang', () => {
  const b = launch()
  Object.assign(b, { x: gates[6].x, z: gates[6].z })
  advance(b, 0)
  assert.equal(b.passed, 1)
  Object.assign(b, { x: -140, z: -156.3 })
  for (let j = 0; j < 96; j++) advance(b, 0)
  assert.ok(b.seconds > 1.5 && !b.grounded && b.hits === 1)
  assert.equal(b.passed, 1)
  assert.ok(Math.hypot(gates[0].x - b.x, gates[0].z - b.z) < 0.2)
})
