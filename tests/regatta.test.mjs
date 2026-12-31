import test from 'node:test'
import assert from 'node:assert/strict'
import { waterKind } from '../src/hydrology.js'
import { atFerry, dockIndex, ferryPosition, islandAt, landing, piers, sites, walkable } from '../src/world.js'
import { halfLength, rampLength } from '../src/ferry.js'
import { targetFor } from '../src/atlas.js'
import { regattaTarget } from '../src/regatta/log.js'
import { base, boarding, harbors, jettyAt, portTarget } from '../src/regatta/harbors.js'
import { approach, atStartLine, castOff, fairway, navigatorFor, navigatorTo, nearbyPier, sail } from '../src/regatta/cruise.js'
import { jetties, pierDeck } from '../src/regatta/piers.js'
import { yacht } from '../src/regatta/model.js'
import { Group, Scene } from 'three'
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

test('Levanger har fri seilbrygge og utseiling øst for hele fergeleia', () => {
  const p = harbors.find(p => p.id === 'levanger')
  assert.equal(dockIndex([p.x, p.z]), -1)
  assert.equal(boarding(landing(0)), undefined)
  const b = castOff(p, 185)
  const path = [[p.x, p.z], p.berth, approach(p)]
  for (let i = 0; i < 6 / step; i++) {
    sail(b, 0)
    assert.ok(!b.grounded)
    if (i % 10 === 0) path.push([b.x, b.z])
  }
  assert.ok(b.z < p.z - 20)
  // Include room for the ferry to swing its bow and the yacht to lie broadside.
  const clearance = Math.hypot(halfLength + rampLength, 2.04) + 2.6 + 3
  for (let i = 0; i <= 1000; i++) {
    const [x, z] = ferryPosition(i / 1000)
    for (const [u, v] of path) assert.ok(Math.hypot(u - x, v - z) > clearance)
  }
})

test('Bryggene har farbart vann, sammenhengende dekke, gangbar strand og riktig øytilhørighet', () => {
  assert.equal(harbors.length, 9)
  for (const p of harbors) {
    const land = [p.x, p.z]
    assert.ok(walkable(land))
    assert.equal(boarding(land), p)
    assert.equal(waterKind(...p.berth), 1)
    assert.ok(!fairway(...p.berth))
    assert.ok(fairway(...approach(p)))
    assert.equal(nearbyPier(castOff(p)), p)
    assert.equal(islandAt(land), ['ytteroy','east','west'].includes(p.id))
    for (let d = 0; d < p.length; d += 0.125) {
      const x = p.x + p.dx * d, z = p.z + p.dz * d
      assert.equal(jettyAt(x,z), p)
      assert.ok(Number.isFinite(pierDeck(x, z)))
      assert.equal(islandAt([x,z]), islandAt(land))
    }
    assert.deepEqual(targetFor(portTarget(p), land).point, land)
  }
})

test('Én tom båt ved hver brygge til fots, også når to brygger er i sikte samtidig', () => {
  const scene = new Scene(), explorer = new Group(), head = new Group()
  head.name = 'Head'
  explorer.add(head)
  const model = yacht(0, explorer)
  const show = jetties(scene, model.mooring())
  const boats = scene.children.filter(o => o.isGroup)
  assert.equal(boats.length, harbors.length)
  assert.ok(model.root.getObjectByName('Head'))
  for (const p of harbors) {
    show(p.x, p.z, 1, true)
    const here = boats.filter(o => o.visible && o.position.x === p.berth[0] && o.position.z === p.berth[1])
    assert.equal(here.length, 1, p.name)
    assert.ok(!here[0].getObjectByName('Head'))
    assert.equal(here[0].children[0].geometry, model.root.children[0].geometry)
  }
  show(base.x, base.z, 2, true)
  assert.ok(boats.filter(b => b.visible).length >= 2)
  show(base.x, base.z, 3, false)
  assert.equal(boats.some(b => b.visible), false)
  show(base.x, base.z, 4, true)
  assert.ok(boats[0].visible && boats[1].visible)
})

test('Sjøkartet viser seilbar rute begge veier mellom alle ni brygger', () => {
  for (const end of harbors) {
    const guide = navigatorFor(end)
    for (const start of harbors) {
      if (start === end) continue
      const course = guide(castOff(start))
      assert.deepEqual(course.at(-1), approach(end))
      let [a, c] = approach(start)
      for (const [x, z] of course) {
        const n = Math.max(1, Math.ceil(Math.hypot(x - a, z - c) * 2))
        for (let i = 0; i <= n; i++)
          assert.ok(fairway(a + (x - a) * i / n, c + (z - c) * i / n), start.id + ' → ' + end.id)
        a = x
        c = z
      }
    }
  }
})

test('Regattastart krever ankomst mellom flaggene fra hver av de åtte andre bryggene', () => {
  const g = gates[0]
  const guide = navigatorTo([g.x, g.z])
  assert.ok(atStartLine(launch()))
  assert.ok(!atStartLine({ x: g.x - g.dz * 9, z: g.z + g.dx * 9 }))
  assert.ok(!atStartLine({ x: g.x + g.dx * 5, z: g.z + g.dz * 5 }))
  for (const p of harbors.slice(1)) {
    const b = castOff(p, 185)
    assert.ok(!atStartLine(b))
    let route = [], last
    for (let i = 0; i < 600 / step && !atStartLine(b); i++) {
      const near = point => Math.hypot(point[0] - b.x, point[1] - b.z)
      if (!last || near(last) > 5 || (route.length > 1 && near(route[0]) < 3)) {
        last = [b.x, b.z]
        route = guide(b)
        if (route.length > 1 && near(route[0]) < 2) route.shift()
      }
      assert.ok(route.length, p.name)
      const [x, z] = route[0]
      sail(b, 1.5 * wrap(Math.atan2(z - b.z, x - b.x) - b.angle))
      assert.ok(!b.grounded, p.name)
    }
    assert.ok(atStartLine(b), p.name)
    assert.equal(b.passed, 1)
  }
})

test('Seiling utenfor regattabanen teller ingen porter og en grunnstøting setter båten ut i eget kjølvann', () => {
  const b = castOff(harbors.find(p => p.id === 'frosta'))
  assert.ok(!openWater(b.x,b.z))
  for (let i = 0; i < 5000 && !b.grounded; i++) sail(b, 0)
  assert.ok(b.grounded && !nearbyPier(b))
  const back = b.trail[0]
  for (let i = 0; i < 130 && b.grounded; i++) sail(b, 0)
  assert.equal(b.grounded, 0)
  assert.deepEqual([b.x,b.z], back)
  assert.ok(fairway(b.x,b.z) && b.passed === 1 && !finished(b))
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
  assert.deepEqual(fleet.map(b => b.auto), [false, true, true])
  for (const p of harbors) assert.equal(castOff(p).auto, false)
  for (const b of fleet) {
    let previous = 1
    for (let i = 0; i < 240 / step && !finished(b); i++) {
      if (!b.auto) b.sail = trim(b).ideal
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
