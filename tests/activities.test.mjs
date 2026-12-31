import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { fromMule, fromMarkabygd } from '../src/tomtvatnet.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Color, Scene, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pilgrims } from '../src/pilgrims.js'
import { escort } from '../src/escort.js'
import { factories, peaks, summitTarget } from '../src/landmarks.js'
import { atDoor, doorstep, houseSign, yardPoint } from '../src/mule.js'
import { district } from '../src/journey.js'
import {
  per,
  perRange,
  intercept,
  escapeFrom,
  mowerAt,
  lapSeconds,
  patches,
} from '../src/errand-sites.js'
import { seeds, sow } from '../src/timber.js'
import { fruitClock, harvestSites } from '../src/fruit.js'
import { shops } from '../src/market.js'
import { goldHunt, deposits } from '../src/gold.js'
import { explorer } from '../src/explorer.js'
import { landscape } from '../src/art.js'
import { followCamera } from '../src/camera.js'
import {
  roads,
  roadMesh,
  approach,
  near,
  surface,
  terrain,
  start,
  summit,
  sites,
  ground,
  navigable,
  roadDistance,
  distance,
  routeLength,
  islandAt,
  zone,
} from '../src/world.js'
import { shoreDistance, waterKind } from '../src/hydrology.js'
import { waterHeight } from '../src/water.js'
import { crossing, forestry } from '../src/bridges.js'
import { newCast, stage } from '../src/angling.js'
import { catchFish, fishIds } from '../src/species.js'
import { findCast, framing, nearJump, makeSpot, lakeAt } from '../src/fishing-spots.js'
import basins from '../src/fiskevann.json' with { type: 'json' }
import {
  collection,
  sheepKind,
  inventory,
  giftsReady,
  totalCoins,
  wood,
  record,
  formatWeight,
  give,
} from '../src/collection.js'
import places from '../src/funn.json' with { type: 'json' }
import dailySpots from '../src/daily-spots.json' with { type: 'json' }
const load = async (name) =>
  (
    await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('blender/' + name + '.glb')).buffer,
      '',
    )
  ).scene
const scene = new Scene()
const scenery = landscape(
  scene,
  await load('klokketarn'),
  await load('levanger'),
  await load('verdalsora'),
  await load('kirker'),
  await load('kirkegard'),
  await load('landemerker'),
  await load('mule'),
  await load('lokale'),
)
const { trees, rails, blocked, signs } = scenery
const free = (x, z) => navigable(blocked, x, z)

test('Alle seilbryggene har fri gangvei fra vannkanten forbi trær og gjerder', async () => {
  const { harbors } = await import('../src/regatta/harbors.js')
  for (const p of harbors)
    for (let i = 0; i <= 2; i += 0.25)
      assert.ok(free(p.x - p.dx * i, p.z - p.dz * i), p.name)
})

test('Ni bortkomne pilegrimer på fri fjellgrunn, tre per mål, med engangslønn i ankomstrekkefølge', async () => {
  const library = await load('folge')
  const world = new Scene(), camera = new PerspectiveCamera(), pos = [0,0]
  const s = inventory(), payments = [], dialog = { open: false }
  const pack = { s, save() {}, rewardAtDialog(n) { payments.push(n) } }
  let text, accept, target
  const party = escort(world, library, pack, { navigate(t) { target = t } }, pos,
    (_, title, words, yes, action) => { text = words; accept = action }, dialog)
  let time = 0
  const tick = () => party.update(time += .05, .05, camera, true, false)
  assert.equal(pilgrims.length, 9)
  assert.equal(new Set(pilgrims.map(p => p.goal)).size, 3)
  for (const { goal, at, rest } of pilgrims) {
    assert.equal(pilgrims.filter(p => p.goal === goal).length, 3)
    assert.ok(free(...at) && ground(...at) * 18 > 500)
    assert.ok(roads.flat().every(p => distance(p, at) > 50))
    assert.ok(rest ? free(...rest) : free(...goal.point))
  }
  for (const id of [8,0,7,3,2,6,4,5,1]) {
    const { name, at, goal, rest } = pilgrims[id]
    pos.splice(0, 2, ...at)
    tick().run()
    assert.ok(text.includes(goal.name))
    accept()
    assert.equal(target.name, goal.name)
    const actor = world.getObjectByName('Pilegrim · ' + name)
    for (let i = 0; i < 22; i++) {
      pos[0] += .13
      tick()
    }
    assert.ok(actor.visible && actor.position.x > at[0] && actor.position.x < pos[0] - 1)
    assert.equal(payments.length, s.pilgrims.safe.length)
    pos.splice(0, 2, ...(rest ?? goal.point))
    tick()
    assert.equal(payments.at(-1), 25 + (payments.length - 1) * 5)
    assert.match(text, payments.length < 9 ? /lete videre/ : /alle ni trygt framme/)
    for (let i = 0; i < 60; i++) tick()
    assert.equal(actor.visible, !!rest)
    if (rest) {
      pos[0] += 30
      tick()
      pos[0] -= 30
      tick()
      assert.ok(!actor.visible)
    }
    pos.splice(0,2,...at)
    assert.equal(tick(), undefined)
    assert.equal(actor.visible, false)
    assert.equal(totalCoins(inventory(s)), payments.reduce((a,b) => a + b))
  }
  assert.deepEqual(payments, [25,30,35,40,45,50,55,60,65])
  assert.equal(totalCoins(s), 405)
  assert.deepEqual(s.daily, {})
  assert.deepEqual(s.pilgrims.following, [])
})

import { bjornCenter, onLawn } from '../src/lawn.js'
import { openGround } from '../src/planting.js'
import { buyer, jobs, secondMower, talkRange, vehicleAt } from '../src/jobs.js'
import { trials } from '../src/trials.js'
import { atMemorial, memorial } from '../src/stiklestad.js'
import { scent } from '../src/ricky.js'
import { cabins } from '../src/cabins.js'
import { afloat, landing as shore, mooring, rowStep, stranded } from '../src/rowboat.js'
import { stonePath, pathAt } from '../src/wash.js'

test('Stiklestad har fri adkomst til monumentet på høyre side, uten hindring på den gamle plassen', () => {
  const church = sites.find(s => s.id === 'stiklestad')
  const { x, z } = scenery.monument.parent.position
  assert.deepEqual([x, z], memorial)
  assert.ok(x > church.x + 7 && z < church.z && z > church.z - 4)
  assert.ok(!free(x, z))
  const old = [church.x - 4.52, church.z + 7.47]
  assert.ok(free(...old) && !atMemorial(old))
  const { pos } = trials.flat().find(t => t.title === 'Stiklestad 2030')
  assert.ok(atMemorial(pos) && !near(pos, church))
  for (let dz = 0; dz < 9; dz += 0.1) assert.ok(free(pos[0], pos[1] + dz))
})

test('Åtte hytter har tørt fundament og en fri sti ut mot vannet', () => {
  const lakes = new Set()
  for (const [model, x, z, face] of cabins) {
    assert.ok(scene.getObjectByName(model).geometry.attributes.color)
    assert.ok(!free(x, z))
    assert.ok(roadDistance(x, z) > 8)
    for (let u = -3; u <= 3; u++)
      for (let v = -1.5; v <= 1.5; v++) assert.equal(zone(x + u, z + v), 0)
    assert.ok(free(x, z + 3.35 * face))
    const lake = lakeAt(x, z + 7 * face)
    assert.ok(lake, model + ' ved ' + [x, z])
    lakes.add(lake[0])
  }
  assert.equal(cabins.length, 8)
  assert.equal(lakes.size, 6)
  assert.deepEqual(cabins[0].slice(1, 3), [-160.65, 458.55])
  for (let z = 456; z < 462; z += 0.1) assert.ok(free(-164.4, z), 'Passasjen vest for hytta')
  assert.ok(free(...shore))
})

test('Båten blir på Hovatnet og kan ikke ro opp på land', () => {
  assert.ok(afloat(...stranded) && afloat(...mooring))
  assert.ok(!afloat(...shore))
  assert.equal(lakeAt(...stranded)[0], 'Hovatnet')
  assert.ok(stranded[0] < -241 && free(-244, stranded[1]))
  const boat = [...stranded]
  for (let i = 0; i < 200; i++) rowStep(boat, -1, 0, 1 / 40)
  assert.ok(afloat(...boat))
  assert.ok(distance(stranded, boat) < 1)
  for (let i = 0; i < 20; i++) rowStep(boat, 1, 0, 1 / 40)
  assert.ok(boat[0] > stranded[0] + 1)
})

test('Det er gangbart langs sørbredden og videre forbi begge ender av Hovatnet', () => {
  for (let x = -250; x <= -146; x += 0.5)
    for (let z = 485; z <= 489; z += 0.5) assert.ok(free(x, z), [x, z].join(','))
  assert.equal(zone(-205, 505), 4)
  assert.equal(zone(-360, 500), 4)
})

test('Nordenden av Leksdalsvatnet har en åpen passasje mellom begge breddene', () => {
  const path = [
    [393, -334], [397, -355], [403, -373], [410, -376],
    [421, -375], [426, -364], [428, -351], [434, -337],
  ]
  assert.equal(zone(...path[0], true), 0)
  assert.equal(zone(...path.at(-1), true), 0)
  assert.equal(zone(413, -375, true), 4)
  assert.equal(lakeAt(414, -360)[0], 'Leksdalsvatnet')
  assert.ok(!free(414, -360))
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], [u, v] = path[i]
    const len = distance(path[i - 1], path[i])
    const dx = (u - a) / len, dz = (v - b) / len
    for (let t = 0; t <= len; t += 0.2)
      for (let w = -1.5; w <= 1.5; w += 0.5) {
        const x = a + t * dx + w * dz, z = b + t * dz - w * dx
        assert.ok(free(x, z) && zone(x, z) === 0, [x, z].join(','))
      }
  }
})

test('Kast fra lånebåten blir i Hovatnet og gir plass til båt og fiskekamera', () => {
  let n = 0
  for (let x = -243; x < -104; x++)
    for (let z = 442; z < 483; z++) {
      if (!afloat(x, z)) continue
      const cast = findCast([x, z], x + z, undefined, true)
      assert.equal(cast?.name, 'Hovatnet')
      assert.ok(distance(cast.bank, cast.float) - framing(cast).scale * 3.64 >= 2.19)
      n++
    }
  assert.ok(n > 900)
})

test('Kultursenteret og langhusene beholder fargene i spillscenen. Det er ledig jord utenfor tunet', () => {
  for (const [name, x, z] of [
    ['Kulturhus', 314, -137.5],
    ['Langhus', 329, -143.5],
    ['Gildehall', 338, -148],
  ]) {
    const mesh = scene.getObjectByName(name)
    const colors = mesh.geometry.attributes.color
    assert.ok(mesh.material.vertexColors && new Set(colors.array).size > 10, name)
    assert.ok(!free(x, z))
  }
  assert.ok(free(...buyer.at))
  const forest = { built: [] }
  for (const p of [buyer.at, [319, -129], jobs.find((j) => j.id === 'sunniva').items[0], roads[4][3], bjornCenter])
    assert.ok(!openGround(scenery, forest, ...p))
  assert.ok(openGround(scenery, forest, 316.07, -125.96))
})

test('Ricky får ferten fra veien og alle seks kjeksene har fri adkomst gjennom terrenget', () => {
  const { items } = jobs.find((j) => j.id === 'sunniva')
  const state = { stage: 'active', found: [] }
  const path = roads[4].slice(1).flatMap(([a, b], i) => {
    const [x, z] = roads[4][i]
    const steps = Math.ceil(Math.hypot(a - x, b - z) * 2)
    return Array.from({ length: steps }, (_, s) => [
      x + ((a - x) * s) / steps,
      z + ((b - z) * s) / steps,
    ])
  })
  for (const [i, p] of items.entries()) {
    const d = roadDistance(...p)
    assert.ok(d >= 7.5 && d <= 10, 'Avstand til veien ved kjeks ' + i)
    const start = path.reduce((best, q) => (distance(q, p) < distance(best, p) ? q : best))
    const trail = scent(state, start)
    assert.ok(trail.near && trail.point === p, 'Fert ved kjeks ' + i)
    const [x, z] = start,
      [a, b] = p
    for (let s = 0; s <= 50; s++)
      assert.ok(free(x + ((a - x) * s) / 50, z + ((b - z) * s) / 50), 'Adkomst til kjeks ' + i)
    state.found.push(i)
  }
})

test('Nye oppdrag ligger utenfor veibanen og kan nås i den faktiske spillverdenen', async () => {
  const { worldField } = await import('../src/farm-world.js')
  const fleet = await load('traktor')
  for (const j of jobs) {
    assert.ok(roadDistance(...j.at) > 1.1, j.name)
    if (j.kind === 'tractor') {
      // The body of a parked tractor is solid. All four approaches must
      // be walkable and within reach of the drive prompt.
      const field = worldField(new Scene(), fleet, { jobs: {} }, {}, j)
      assert.ok(free(...j.at) && field.blocks(...j.at), j.name)
      for (let a = 0; a < 2*Math.PI; a += Math.PI/2) {
        const p = [j.at[0] + 2.65*Math.sin(a), j.at[1] + 2.65*Math.cos(a)]
        assert.ok(free(...p) && !field.blocks(...p) && distance(p, j.at) < talkRange, j.name)
      }
    } else for (const p of [j.at, ...(j.items ?? [])]) assert.ok(free(...p), j.name + ' ' + p)
  }
  for (const { item } of trees.values()) assert.ok(item.retired || !onLawn(item, 4, bjornCenter))
  for (const trial of trials.at(-1)) assert.ok(free(...trial.pos), trial.title)
  for (let t = 0; t < lapSeconds; t += 0.2) assert.ok(free(...mowerAt(t, [], secondMower)))
  for (let x = 211; x <= 219; x++) for (let z = 57; z <= 72; z += 0.25) assert.ok(free(x, z))
  for (const { p } of stonePath(true).marks) assert.ok(free(pathAt[0] + p.x, pathAt[1] + p.z))
})

test('Alle kirketjenere står utenfor både besøksområdet og veien fra reisepunktet til kirka', () => {
  const people = jobs.filter((j) => !j.role).map((j) => ({ ...j, range: talkRange }))
  people.push({ name: 'Møt Per', place: 'Verdalsøra kapell', at: per, range: perRange })
  assert.equal(people.length, 9)
  for (const { name, place, at, range } of people) {
    const site = sites.find((s) => s.name === place)
    const center = [site.x, site.z]
    assert.ok(distance(center, at) > site.radius + range, name + ' ved døra')
    const [x, z] = approach(site, free)
    const dx = x - site.x,
      dz = z - site.z
    const side = Math.abs(dx * (at[1] - site.z) - dz * (at[0] - site.x)) / Math.hypot(dx, dz)
    assert.ok(side > range, name + ' i adkomsten')
    assert.ok(free(...at) && roadDistance(...at) > 1.1, name)
    const { pos } = trials.flat().find((t) => t.title === name)
    assert.ok(!places.coins.some((p) => distance(pos, p) <= 1.61), name + ' starter på en mynt')
    assert.ok(free(...pos) && !near(pos, site) && distance(pos, at) < range, name + ' i prøvemenyen')
    assert.ok(
      Math.abs(pos[0] - vehicleAt[0]) > 1.21 || Math.abs(pos[1] - vehicleAt[1]) > 2.61,
      name + ' i bilen',
    )
  }
})

test('Frukt gir ti sekunder om gangen, med maks 30 sekunder og samme gangfart', () => {
  const fruit = fruitClock(),
    apple = { tree: { cut: false } },
    berry = {}
  assert.equal(fruit.multiplier(1), 1)
  assert.equal(fruit.fraction, 0)
  assert.ok(fruit.pick(apple))
  assert.equal(fruit.fraction, 1 / 3)
  assert.equal(fruit.multiplier(1), 1.5)
  fruit.advance(7)
  assert.ok(!fruit.pick(apple))
  assert.equal(fruit.left, 3)
  const journey = fruit.snapshot()
  fruit.restore()
  assert.equal(fruit.left, 0)
  assert.ok(fruit.pick(berry))
  fruit.restore(journey)
  assert.equal(fruit.left, 3)
  assert.ok(fruit.pick(berry))
  assert.equal(fruit.left, 13)
  assert.ok(fruit.pick({}))
  assert.equal(fruit.left, 23)
  assert.ok(fruit.pick({}))
  assert.equal(fruit.left, 30)
  assert.equal(fruit.fraction, 1)
  assert.equal(fruit.multiplier(1), 1.5)
  fruit.advance(4.25)
  const before = fruit.seconds
  assert.equal(before, 26)
  assert.ok(fruit.pick({}))
  assert.equal(fruit.seconds - before, 4)
  assert.equal(fruit.left, 30)
  fruit.advance(29.5)
  assert.equal(fruit.multiplier(1), 1.25)
  fruit.advance(1)
  assert.equal(fruit.multiplier(1), 1)
  assert.equal(fruit.left, 0)
  assert.equal(fruit.fraction, 0)
  assert.ok(!fruit.available(berry))
  fruit.advance(20)
  assert.ok(fruit.available(apple))
  assert.ok(!fruit.available(berry))
  fruit.advance(6)
  assert.ok(fruit.available(berry))
  assert.ok(fruit.pick(berry))
  fruit.advance(61, false)
  assert.equal(fruit.left, 10)
  apple.tree.cut = true
  assert.ok(!fruit.pick(apple))
})

test('Epler og bringebær er tilgjengelige, med tettere veikanter opp til Vera', () => {
  const spots = harvestSites(scenery)
  const road = spots.filter((s) => s.trailDistance)
  assert.ok(road.length >= 18 && road[0].trailDistance < 45)
  assert.ok(road.at(-1).trailDistance > 880)
  for (const [i, s] of road.entries()) {
    if (i) assert.ok(s.trailDistance - road[i - 1].trailDistance <= 69)
    assert.ok(roadDistance(s.x, s.z) < 3.6)
    assert.ok(!s.tree && free(s.x, s.z))
  }
  assert.ok(spots.filter((s) => s.tree).length >= 90)
  assert.ok(spots.some((s) => islandAt([s.x, s.z])))
  for (const spot of spots) {
    assert.ok(!spot.tree?.retired)
    assert.ok(spot.fruits.length === 3)
    assert.ok(patches.every(([a, b]) => Math.hypot(a - spot.x, b - spot.z) >= 9))
  }
})

test('Alle seks butikkdører har plass til spilleren og veiviseren', () => {
  for (const { x, z, name } of shops) assert.ok(free(x, z), name)
})

test('Klipperen har klaring hele runden, og bjørnen finner farbar mark fra alle sider av dalen', () => {
  for (const p of patches) {
    assert.ok(free(...p) && roadDistance(...p) > 10)
    for (const item of blocked.at(...p))
      assert.ok(Math.hypot(p[0] - item[0], p[1] - item[1]) > item[2] + 1.2)
  }
  for (let k = 0; k < 120; k++) {
    const [x, z] = mowerAt((k * lapSeconds) / 120)
    assert.ok(free(x, z))
    for (const o of blocked.at(x, z)) assert.ok(Math.hypot(x - o[0], z - o[1]) > o[2] + 1.8)
  }
  let n = 0
  for (let i = 0; i < 720; i++) {
    const theta = (i * Math.PI) / 360,
      x = 1306 - 117.6 * Math.cos(theta),
      z = -126 + 176.4 * Math.sin(theta)
    if (!free(x, z)) continue
    n++
    const at = intercept([x, z], free)
    assert.ok(free(...at) && distance(at, [x, z]) < 5.35)
    const [start, end] = escapeFrom(at, Math.atan2(x - at[0], z - at[1]), free)
    assert.ok(distance(start, end) >= 4 && free(...end))
  }
  assert.ok(n > 500)
})

test('Huset på Mule ligger til venstre etter boligene, med fri gangvei til døra', () => {
  const [x, z] = roads[0][185],
    [a, b] = roads[0][186]
  const along = ([u, v]) => (u - x) * (a - x) + (v - z) * (b - z)
  const left = ([u, v]) => (u - x) * (b - z) > (v - z) * (a - x)
  const home = yardPoint(0, 0),
    garage = yardPoint(8.66, 2.65)
  assert.ok(scene.getObjectByName('Borge_hus') && scene.getObjectByName('Borge_garasje'))
  assert.equal(district(home), 'Mule')
  for (const p of [home, garage, houseSign, doorstep]) assert.ok(left(p))
  // All original village houses on the same side are behind us.
  for (const ob of blocked.at(...home))
    if (ob[2] === 2.24 && left(ob)) assert.ok(along(ob) < along(home))
  assert.ok(!free(...home) && !free(...garage) && !free(...yardPoint(0, 3.82)))
  assert.ok(!atDoor(houseSign) && !atDoor(yardPoint(8.66, 5.8)))
  assert.ok(atDoor(doorstep))
  for (let v = 4.35; v < 9; v += 0.1) {
    for (const u of [-0.65, -0.18, 0.3]) assert.ok(free(...yardPoint(u, v)))
  }
  assert.ok(roadDistance(...yardPoint(-0.18, 8.8)) < 0.15)
})

test('Alle seks tretypene er tette foran spilleren og slipper bare gjennom kameraet på innsiden', () => {
  const tested = new Set(),
    camera = new PerspectiveCamera(),
    matrix = new Matrix4()
  for (const { index, batchCopy: copy, item } of trees.values()) {
    if (item.retired || tested.has(copy.geom)) continue
    tested.add(copy.geom)
    const entry = copy.slots[index],
      base = copy.matrices[index]
    const pos = new Vector3(0, 0, -1).applyMatrix4(base)
    scenery.updateScenery(pos.x, pos.z, false)
    assert.ok(entry.inside(new Vector3(0, 0.25, 0)))
    assert.ok(!entry.inside(new Vector3(0.81, 0.25, 0.6)))
    for (const [z, visible] of [
      [2, true],
      [0, false],
      [0.55, true],
    ]) {
      camera.position.set(0, 0.25, z).applyMatrix4(base)
      scenery.fade.update(camera, [pos.x, pos.z], pos.y, 0.1)
      copy.mesh.getMatrixAt(index, matrix)
      assert.equal(matrix.determinant() !== 0, visible)
    }
    scenery.fade.clear()
  }
  assert.equal(tested.size, 6)
})
test('Statiske bygg kobles fra og på med samme matrise, barn og objektidentitet', () => {
  const root = scenery.monument.parent
  const matrix = scenery.monument.matrixWorld.clone()
  scenery.updateScenery(...memorial, false)
  assert.equal(root.parent, scene)
  root.traverse(obj => assert.ok(!obj.matrixAutoUpdate && !obj.matrixWorldAutoUpdate))
  scenery.updateScenery(900, -125, false)
  assert.equal(root.parent, null)
  scenery.updateScenery(...memorial, false)
  assert.equal(root.parent, scene)
  assert.equal(scenery.monument.parent, root)
  assert.ok(matrix.equals(scenery.monument.matrixWorld))
})
test('Begge anlegg har gangvei fra nærmeste veibane og fri sikt fra hurtigreisen', () => {
  for (const s of factories) {
    const spawn = approach(s, free)
    scenery.updateScenery(...spawn, false)
    assert.ok(scene.getObjectByName(s.name + ' · ' + s.prefix + '_hall'))
    assert.equal(surface(s.x, s.z), s.base)
    assert.ok(free(...s.entry) && near(s.entry, s) && !near(spawn, s))
    for (let i = 0; i <= 55; i++)
      assert.ok(free(s.entry[0] + (s.angle ? i / 5 : 0), s.entry[1] + (s.angle ? 0 : i / 5)))
    const queue = [spawn],
      seen = new Set([spawn.join()])
    let reached = false
    for (const q of queue) {
      if (roadDistance(...q) < 1.2) {
        reached = true
        break
      }
      if (queue.length > 5000) break
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const e = [q[0] + i, q[1] + j]
        if (!seen.has(e.join()) && free(...e) && free(q[0] + i / 2, q[1] + j / 2)) {
          queue.push(e)
          seen.add(e.join())
        }
      }
    }
    assert.ok(reached, s.name)
  }
})
test('Alle vardene har åpen sikt uten usynlige trær, epler eller hogst i lysningen', () => {
  let removed = 0
  for (const peak of peaks) {
    for (const { item, index, batchCopy } of trees.values()) {
      const canopy = item[4]
      if (distance(item, peak.cairn) >= 16 + canopy) continue
      removed++
      assert.ok(item.retired && item.cut, peak.name)
      assert.equal(batchCopy.slots[index], undefined)
      assert.ok(!scenery.fell(item.tree, false))
      assert.ok(!scenery.fruitSpots.some(spot => spot.tree === item))
    }
  }
  assert.ok(removed > 0)
})

test('Tidligere planting ved en varde gir frøet tilbake én gang uten å endre tømmer eller mynter', () => {
  const plots = peaks.map(({ cairn: [x, z] }) => [x + 9, z, 123])
  const other = [12, 34, 456]
  const count = plots.length + 1
  const s = inventory({
    cut: [...trees.keys()].slice(0, count + 2),
    grove: { sold: count, harvested: 0, plots: [...plots, other] },
  })
  assert.deepEqual(s.grove.plots, [other])
  assert.equal(seeds(s), plots.length)
  assert.equal(totalCoins(s), count)
  assert.equal(wood(s), 2)
  for (const [x, z] of plots) assert.ok(!sow(s, x, z))
  assert.equal(seeds(inventory(s)), plots.length)
  assert.ok(sow(s, 28, 34, 789))
  assert.equal(seeds(inventory(s)), plots.length - 1)
})

test('Alle ti vardene har kollisjon, fri topp og bakoverkompatible toppminner', () => {
  assert.equal(peaks.length, 10)
  assert.equal(new Set(peaks.map(p => p.model)).size, 10)
  assert.equal(new Set(peaks.map(p => p.id)).size, 10)
  for (const s of peaks) {
    scenery.updateScenery(...s.point, false)
    assert.ok(scene.getObjectByName('Varde · ' + s.name))
    assert.ok(free(...s.point) && !free(...s.cairn))
    for (const sheep of [...places.sheep, peaks[0].sheep]) {
      assert.ok(distance(s.point, sheep) >= 8 && distance(s.cairn, sheep) >= 8, s.name)
    }
    if (s.sheep) {
      assert.ok(distance(s.point, s.sheep) < 12)
      for (let i = 0; i <= 40; i++)
        assert.ok(free(...s.point.map((v, j) => v + (s.sheep[j] - v) * i / 40)), s.name)
    }
  }
  assert.deepEqual(inventory({ sheep: [1] }).summits, ['haar'])
  assert.deepEqual(inventory({ diamond: true }).summits, ['hermann'])
  assert.deepEqual(inventory({ summits: [], sheep: [1], diamond: true }).summits, [])
  assert.deepEqual(inventory({ summits: ['haar', 'haar', 'annen'] }).summits, ['haar'])
})
test('Mule og Markabygd har farbar vei til samme kryss og 10 + 40 nye mynter', () => {
  assert.deepEqual(fromMule.at(-1), fromMarkabygd.at(-1))
  assert.deepEqual(places.coins.slice(400, 450), JSON.parse(readFileSync('kart/tomtvatnet-coins.json', 'utf8')))
  // Includes the ten relocated Levanger coins at their original save indices.
  assert.equal(createHash('sha256').update(JSON.stringify(places.coins.slice(0, 400))).digest('hex'),
    '5fb37cbe4febbbc24eeb8ffa51429de832d5546d993407534a2a2e5a42a06f7e')
  for (const [path, coins] of [[fromMule, places.coins.slice(400, 410)], [fromMarkabygd, places.coins.slice(410, 450)]]) {
    assert.ok(roads.includes(path))
    const samples = []
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [u, v] = path[i]
      const len = distance(path[i - 1], path[i])
      for (let t = 0; t <= len; t += 0.2) {
        const x = a + (u - a) * t / len, z = b + (v - b) * t / len
        assert.ok(free(x, z) && Number.isFinite(roadMesh.deck(x, z)), [x, z].join(','))
        samples.push([x, z])
      }
    }
    for (const p of coins) assert.ok(samples.some(q => distance(p, q) < 3.2), String(p))
  }
})

test('Starten og hele leteområdet til Gudrun er fritt for mynter og sauer', () => {
  const gudrun = jobs.find(j => j.id === 'gudrun')
  const search = [start, gudrun.at, ...gudrun.items, ...dailySpots.gudrun.flat()]
  const xs = search.map(p => p[0]), zs = search.map(p => p[1])
  for (const [x, z] of [...places.coins, ...places.sheep]) {
    const dx = Math.max(0, Math.min(...xs) - x, x - Math.max(...xs))
    const dz = Math.max(0, Math.min(...zs) - z, z - Math.max(...zs))
    assert.ok(Math.hypot(dx, dz) > 5, 'For nær leteområdet: ' + [x, z])
  }
  for (const id of [0, 1, 2, 3, 4, 5, 31, 138, 139, 140]) {
    assert.ok(roadDistance(...places.coins[id]) < 1.6, 'Mynt ' + id + ' må kunne plukkes opp på veien')
  }
  // Both sheep can be reached by walking straight from their respective approach roads.
  for (const [id, x, z] of [[12, -45.18, 52.14], [24, 70.16, -16.16]]) {
    const [a, b] = places.sheep[id]
    assert.ok(roadDistance(x, z) < 0.1 && distance([x, z], [a, b]) < 12)
    for (let i = 0; i <= 60; i++) assert.ok(free(x + (a - x) * i / 60, z + (b - z) * i / 60))
  }
})

test('Alle de 500 myntene, 56 sauene, diamantsauen og fiskeplassene er forskjellige og tilgjengelige på land', () => {
  const { coins, sheep, fishing } = places
  assert.equal(coins.length, 500)
  assert.equal(sheep.length, 56)
  const targets = [...coins, ...sheep, peaks[0].sheep, ...fishing.map((s) => s.bank)]
  for (const [i, p] of targets.entries()) {
    assert.ok(free(...p) && shoreDistance(...p) < -0.42, String(p))
    for (const other of targets.slice(0, i)) assert.ok(distance(p, other) > 5)
  }
  assert.ok(coins.filter((p) => roadDistance(...p) < 1.65).length >= 150)
  // The new road west of Logtun passes one of the 50 remote coins.
  // Leave its saved ID and position intact, still a walk off the road.
  const west = coins.find(([x,z]) => x === -802 && z === 463)
  assert.ok(roadDistance(...west) > 10 && roadDistance(...west) < 27)
  assert.ok(coins.filter((p) => p !== west && roadDistance(...p) > 27).length >= 49)
  for (const p of sheep.slice(3)) assert.ok(roadDistance(...p) > 8)
  for (const p of sheep.slice(18, 24)) assert.ok(roadDistance(...p) > 32)
  for (const s of sites.filter((s) => !s.poi || s.id === 'logtun')) {
    if (s.id === 'levanger') continue // Its two sheep now flank the approach roads.
    assert.ok(
      sheep.some(
        (p) =>
          distance(p, [s.x, s.z]) >= 16 &&
          distance(p, [s.x, s.z]) <= 27 &&
          islandAt(p) === (s.id === 'ytteroy'),
      ),
      s.name,
    )
  }
  assert.deepEqual(
    [0, 1, 2].map((k) => sheep.filter((_, i) => sheepKind(i) === k).length),
    [11, 18, 27],
  )
  assert.equal(ground(...summit) * 18, 1035)
  for (const [i, y] of terrain.heights.entries()) {
    if (terrain.grid[i] >> 12 !== 4) assert.ok(y <= ground(...summit))
  }
  assert.ok(islandAt(sheep[0]) && sheep[0][1] > -22)
  assert.deepEqual(sheep[1], peaks[1].sheep)
  assert.ok(ground(...sheep[1]) * 18 > 660)
  const vera = sites.find((s) => s.id === 'vera')
  assert.equal(vera.name, 'Vera kirke')
  assert.ok(distance(sheep[2], [vera.x, vera.z]) < 10)
})
test('Gullkanten, motivet og ansiktet har egne farger ved eksport fra Blender', async () => {
  const assets = await load('funn')
  const colors = new Map()
  assets.traverse((m) => {
    if (m.isMesh) colors.set(m.material.name, m.material.color.getHexString())
  })
  assert.ok(assets.getObjectByName('Kollekt') && assets.getObjectByName('Sau'))
  assert.equal(colors.get('Myntflate'), 'ffb61f')
  assert.notEqual(colors.get('Kors'), colors.get('Myntflate'))
  assert.equal(colors.get('Snute'), '714c37')
})
test('Ekne og Frosta deler kryss med hovedveiene og har skilt begge veier', () => {
  const link = roads[13]
  assert.deepEqual(link[0], roads[3][16])
  assert.deepEqual(link.at(-1), roads[0][12])
  assert.ok(routeLength(link) > 515 && routeLength(link) < 555)
  for (const [end, id] of [[link[0], 'frosta'], [link.at(-1), 'ekne']]) {
    const post = signs.find((s) => s.panels && Math.hypot(s.x - end[0], s.z - end[1]) < 10)
    assert.ok(post.panels.some((p) => p.faces.every((f) => f.id === id)))
  }
  assert.ok(signs.filter((s) => s.route === 13 && s.faces.length === 2).length >= 6)
  const chapel = sites[1]
  assert.ok(roads[0][182][1] < chapel.z && roads[0][182][0] === chapel.x)
  assert.ok(roads[0][183][0] > chapel.x && chapel.x > 38)
})
test('Kryssing krever tre ulike trær og lagres med ganghøyde etter omlasting', () => {
  const s = inventory(),
    sounds = [],
    messages = [],
    pops = [],
    ui = {
      note: (text) => messages.push(text),
      cue: (name) => sounds.push(name),
      pop: (kind) => pops.push(kind),
    }
  let saved
  const pack = {
    s,
    save() {
      saved = JSON.stringify(s)
    },
  }
  const woodlot = forestry(scene, scenery, pack, ui)
  const bank = [515, -54]
  assert.ok(woodlot.prompt(bank, Math.PI).hint)
  assert.equal(crossing([-4, -13], 0, scenery), undefined)
  const nearest = [...trees.values()].sort((a, b) => distance(bank, a.item) - distance(bank, b.item))
  for (const { item, batchCopy, index } of nearest.slice(0, 3)) {
    const pos = [item[0], item[1] - 1.1]
    assert.ok(free(...pos))
    const action = woodlot.nearbyTree(pos)
    const before = wood(s)
    action.run()
    action.run()
    assert.equal(wood(s), before + 1)
    assert.ok(item.cut && free(item[0], item[1]))
    const m = new Matrix4()
    batchCopy.mesh.getMatrixAt(index, m)
    assert.equal(m.determinant(), 0)
    if (wood(s) < 3) assert.ok(!woodlot.prompt(bank, Math.PI).run)
  }
  assert.deepEqual(pops, ['timber', 'timber', 'timber'])
  assert.deepEqual(messages, [])
  woodlot.prompt(bank, Math.PI).run()
  assert.deepEqual(messages, ['Brua er klar!'])
  assert.deepEqual(sounds, ['wood', 'wood', 'wood', 'bridge'])
  assert.equal(wood(s), 0)
  assert.equal(s.bridges.length, 1)
  assert.equal(woodlot.prompt(bank, Math.PI), undefined)
  const reload = inventory(JSON.parse(saved))
  const [x, z, u, v] = s.bridges[0]
  woodlot.reset()
  assert.ok(!nearest[0].item.cut)
  const again = forestry(scene, scenery, { s: reload, save() {} }, ui)
  assert.ok(nearest[0].item.cut)
  assert.ok(free(x, z) && free(u, v))
  for (let j = 1; j < 100; j++) {
    const a = x + ((u - x) * j) / 100,
      b = z + ((v - z) * j) / 100
    assert.ok(Number.isFinite(again.deck(a, b)))
    if (zone(a, b) === 3) assert.ok(again.deck(a, b) > waterHeight(a, b))
  }
  assert.equal(crossing([u, v], 0, scenery, again.built), undefined)
  assert.ok(rails.length > 20)
  again.reset()
})
test('Fiskeplassene har åpent vann også etter utvidelsen', () => {
  const { fishing } = places
  assert.equal(fishing.length, 11)
  assert.equal(new Set(fishing.map((s) => s.kind)).size, 3)
  for (const spot of fishing) {
    assert.equal(waterKind(...spot.float), spot.kind)
    assert.ok(shoreDistance(...spot.float) > 1.2 && free(...spot.bank))
  }
})
test('Tilfeldig ventetid etter landing og hvert blindnapp. Tidlig og sent gir ingen fangst', () => {
  for (const hot of [false, true])
    for (const r of [0, 0.12, 0.35, 0.82, 0.999999]) {
      const cast = newCast(() => r, hot)
      assert.equal(stage(cast, 0.12), 'cast')
      let settled = 0.74
      for (const t of cast.tugs) {
        assert.ok(Math.abs(t - settled - (4 + r * (hot ? 3 : 8))) < 1e-8)
        assert.equal(stage(cast, t - 0.01), 'wait')
        assert.equal(stage(cast, t + 0.11), 'tug')
        assert.equal(stage(cast, t + 0.41), 'wait')
        settled = t + 0.38
      }
      assert.equal(stage(cast, cast.strike - 0.01), 'wait')
      assert.equal(stage(cast, cast.strike + 0.02), 'bite')
      assert.equal(stage(cast, cast.escape + 0.001), 'gone')
    }
  const draws = [0, 0.15, 0.99, 0.8, 0.1, 0.2]
  const cast = newCast(() => draws.shift())
  assert.equal(cast.tugs.length, 2)
  for (let t = 5.2; t < 17; t += 0.05) assert.equal(stage(cast, t), 'wait')
  assert.equal(newCast(() => 0.12, true).tugs.length, 1)
  assert.equal(newCast(() => 0).tugs.length, 3)
})
test('Fisk fra uskilta bredder. Fangststed svarer til vannflaten, uten kast oppå brua', () => {
  for (const [x, z, name] of [
    [515, -54, 'Verdalselva'],
    [15, 27, 'Levangerelva'],
    [297, 418, 'Forra'],
    [498, 306, 'Glunka'],
    [897, -218, 'Helgåa'],
    [585, -59, 'Inna'],
    [-727, 390, 'Asklundvatnet'],
    [-295, 230, 'Hibergtjønna'],
    [1285, -179, 'Flåtjønna'],
    [158, 250, 'Tomtvatnet'],
    [-649, 358, 'Liavatnet'],
    [411, -367, 'Leksdalsvatnet'],
  ]) {
    const spot = findCast([x, z])
    assert.equal(spot.title, name)
    assert.equal(spot.name, name)
    assert.equal(spot.kind, waterKind(...spot.float))
    const { yaw, scale } = framing(spot)
    assert.ok(
      shoreDistance(
        spot.float[0] + Math.sin(yaw) * 3.35 * scale,
        spot.float[1] + Math.cos(yaw) * 3.35 * scale,
      ) > 0,
    )
  }
  assert.equal(findCast([0, 20]), null)
  assert.equal(
    findCast([515, -54], 0, () => 0),
    null,
  )
  const river = findCast([515, -54])
  assert.equal(nearJump(river, { kind: 3, x: 512, z: -57 }), true)
  assert.equal(nearJump(river, { kind: 3, x: 460, z: -57 }), false)
  assert.equal(nearJump(river, { kind: 2, x: 512, z: -57 }), false)
  assert.ok(basins.lakes.filter(([name]) => name).length >= 208)
  assert.ok(basins.rivers.filter(Boolean).length >= 26)
  for (const s of places.fishing.filter((s) => s.kind === 2)) {
    assert.equal(makeSpot(s.bank, s.float).title, s.title)
    assert.ok(lakeAt(...s.float)[1] > 500)
  }
})
test('Hver innsjø har en farbar bredd der dupp og kamera er over åpent vann', () => {
  const sampled = new Set()
  const { x0, z0, w, h } = terrain
  for (let z = z0 + 1; z < z0 + 2 * (h - 1); z++)
    for (let x = x0 + 1; x < x0 + 2 * (w - 1); x++) {
      const d = shoreDistance(x, z)
      if (d >= 0 || d < -1.35 || !free(x, z)) continue
      const s = findCast([x, z])
      if (!s) continue
      assert.equal(waterKind(...s.float), s.kind)
      const { yaw, scale } = framing(s)
      const eye = [s.float[0] + Math.sin(yaw) * 3.35 * scale, s.float[1] + Math.cos(yaw) * 3.35 * scale]
      assert.ok(
        shoreDistance(...eye) > 0 && waterHeight(...eye) < waterHeight(...s.float) + 1.63 * scale,
        [x, z].join(','),
      )
      if (s.lake) sampled.add(s.lake)
    }
  assert.equal(sampled.size, basins.lakes.length)
})
test('Åtte arter, større fisk ved vak og mindre fisk i små vann. Behold eldre rekorder', () => {
  const old = { count: 5, length: 88, weight: 5390 }
  const book = inventory({ fish: { Laks: old, Orret: old } })
  assert.deepEqual(book.fish.Laks, old)
  assert.deepEqual(book.fish.Orret, old)
  assert.equal(book.fish.Roye.count, 0)
  assert.equal(Object.keys(book.fish).length, 8)
  for (const [kind, ids] of [
    [1, ['Torsk', 'Sei', 'Sjoorret', 'Hyse']],
    [2, ['Orret', 'Roye', 'Abbor']],
    [3, ['Laks', 'Sjoorret']],
  ]) {
    const observed = new Set()
    for (let i = 0; i < 200; i++) {
      const rng = () => (i + 0.5) / 200
      const normal = catchFish(kind, rng)
      const big = catchFish(kind, rng, true)
      observed.add(normal.species)
      assert.ok(big.length > normal.length && big.weight >= normal.weight)
      if (kind === 2) {
        const small = catchFish(kind, rng, true, 6)
        assert.ok(small.length < big.length && small.length <= 40)
      }
      record(book, big)
    }
    assert.deepEqual(observed, new Set(ids))
  }
  const copy = inventory(JSON.parse(JSON.stringify(book)))
  for (const id of fishIds) assert.ok(copy.fish[id].count > 0)
})
test('Fisk med samme art og lengde varierer lite i vekt, også ved de letteste fangstene', () => {
  for (const [kind, selection, id, cm, minGrams, maxGrams] of [
    [1, 0.1, 'Torsk', 80, 5300, 5900],
    [1, 0.3, 'Sei', 80, 4600, 5150],
    [1, 0.6, 'Sjoorret', 60, 2150, 2400],
    [1, 0.9, 'Hyse', 50, 1180, 1320],
    [2, 0.1, 'Orret', 50, 1270, 1430],
    [2, 0.5, 'Roye', 40, 620, 700],
    [2, 0.9, 'Abbor', 40, 890, 1000],
    [2, 0.9, 'Abbor', 10, 14, 16],
    [3, 0.1, 'Laks', 80, 5000, 5350],
  ]) {
    const weights = new Set()
    for (let i = 0; i < 1000; i++) {
      for (const condition of [0, 0.999999]) {
        const draws = [selection, i / 1000, condition]
        const fish = catchFish(kind, () => draws.shift())
        if (fish.length !== cm) continue
        assert.equal(fish.species, id)
        assert.ok(fish.weight >= minGrams && fish.weight <= maxGrams, JSON.stringify(fish))
        weights.add(fish.weight)
      }
    }
    assert.equal(weights.size, 2, id)
  }
  assert.equal(formatWeight(14), '14 g')
  assert.equal(formatWeight(999), '999 g')
  assert.equal(formatWeight(1000), '1,00 kg')
  assert.equal(formatWeight(5020), '5,02 kg')
})
test('Store fisker er sjeldne. Lengst og tyngst lagres uavhengig for hver art', () => {
  const salmon = Array.from({ length: 1000 }, (_, i) => {
    const draws = [0.1, (i + 0.5) / 1000, 0.7]
    return catchFish(3, () => draws.shift())
  })
  const rare = salmon.filter((f) => f.length >= 110)
  assert.ok(rare.length > 0 && rare.length < 100)
  assert.ok(salmon.filter((f) => f.length < 60).length > 500)
  const s = inventory()
  for (const f of [
    { species: 'Laks', length: 74, weight: 4100 },
    { species: 'Laks', length: 72, weight: 4290 },
    catchFish(2, () => 0.2),
  ])
    record(s, f)
  const { fish } = inventory(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(fish.Laks, { length: 74, weight: 4290, count: 2 })
  assert.equal(fish.Orret.count, 1)
})
test('500 unike kollektmynter gir nøyaktig ti gaver, også om alle utsettes', () => {
  let s = inventory()
  for (let i = 0; i < 500; i++) {
    s.coins.push(i, i)
    s = inventory(s)
    assert.equal(giftsReady(s), Math.floor((i + 1) / 50))
  }
  assert.ok(!give(s, 99))
  for (let i = 0; i < 10; i++) assert.ok(give(s, i % 4))
  assert.ok(!give(s, 2))
  const saved = inventory(JSON.parse(JSON.stringify(s)))
  assert.equal(saved.gifts.length, 10)
  assert.ok(saved.gifts.every((g) => g.amount === 50))
  assert.equal(saved.coins.length, 500)
  assert.equal(giftsReady(saved), 0)
})

test('520 mynter gir ti gaver og 20 til overs, også etter omlasting', () => {
  const coins = places.coins.map((_, id) => id)
  const bag = inventory({ coins, borge: true })
  assert.equal(totalCoins(bag), 520)
  assert.equal(giftsReady(bag), 10)
  for (let i = 0; i < 10; i++) assert.ok(give(bag, 1))
  assert.ok(!give(bag, 1))
  assert.deepEqual(inventory(JSON.parse(JSON.stringify(bag))), bag)
  assert.deepEqual(bag.coins, coins)
  assert.equal(totalCoins(inventory({ coins, borge: 'false' })), 500)
})

test('0.12 beholder alle funn, medaljer og valgte gaver', () => {
  const base = JSON.parse(readFileSync('kart/funn-012.json', 'utf8'))
  const moved = base.coins.flatMap((p, i) => distance(p, places.coins[i]) > 0 ? [i] : [])
  assert.deepEqual(moved, [0, 1, 2, 3, 4, 5, 31])
  assert.deepEqual(places.sheep.slice(0, 18),
    base.sheep.with(1, peaks[1].sheep).with(6, [324, -144]).with(12, [-43, 60]))
  assert.deepEqual(places.fishing, base.fishing)
  const old = inventory({
    coins: base.coins.map((_, i) => i),
    sheep: base.sheep.map((_, i) => i),
    gifts: [0, 2, 2, 1],
  })
  assert.deepEqual(
    [0, 1, 2].map((k) => old.sheep.filter((id) => sheepKind(id) === k).length),
    [3, 6, 9],
  )
  assert.equal(giftsReady(old), 1)
  assert.deepEqual(
    old.gifts.map((g) => g.recipient),
    [0, 2, 2, 1],
  )
  assert.ok(old.gifts.every((g) => g.amount === 10))
  assert.ok(give(old, 2))
  assert.equal(giftsReady(old), 0)
  assert.deepEqual(inventory(JSON.parse(JSON.stringify(old))), old)
  assert.equal(old.diamond, false)
  assert.equal(inventory({ diamond: 'false', sheep: [54] }).diamond, false)
})

async function testPack(t, initial = {}) {
  const assets = await load('funn')
  const cam = new PerspectiveCamera()
  const fields = new Map()
  class Element extends EventTarget {
    hidden = false
    open = false
    replaceChildren(...nodes) {
      this.nodes = nodes
    }
    setAttribute(k, v) {
      this[k] = v
    }
    showModal() {
      this.open = true
    }
    close() {
      this.open = false
      this.onclose?.()
    }
  }
  const $ = (id) => {
    if (!fields.has(id)) fields.set(id, new Element())
    return fields.get(id)
  }
  const msg = []
  const pops = []
  const sounds = []
  const ui = {
    $,
    note: (v) => msg.push(v),
    release() {},
    cue: (name) => sounds.push(name),
    pop: (kind) => pops.push(kind),
  }
  const saved = new Map([['kirkereisen.samling.v1', JSON.stringify(initial)]])
  const prior = ['document', 'localStorage'].map((k) => [
    k,
    Object.getOwnPropertyDescriptor(globalThis, k),
  ])
  t.after(() => {
    for (const [k, d] of prior)
      if (d) Object.defineProperty(globalThis, k, d)
      else delete globalThis[k]
  })
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => new Element() },
  })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) },
  })
  const view = new Scene()
  const loadBag = () => collection(view, assets, ui)
  return { $, loadBag, view, cam, msg, pops, sounds, ui }
}

test('Større gaver kan justeres, utsettes og gis én gang, med riktig rest etter omlasting', async (t) => {
  const { $, loadBag } = await testPack(t, {
    coins: Array.from({ length: 240 }, (_, i) => i),
    borge: true, gifts: [0, { recipient: 2, amount: 50 }],
  })
  const bag = loadBag()
  for (const n of [0, -50, 10, 51, 150.5, '50', NaN, 250]) assert.ok(!give(bag.s, 2, n))
  assert.ok(!give(bag.s, '0', 100))
  $('donate').onclick()
  const slider = $('giftRange')
  assert.equal(slider.value, '50')
  assert.ok($('giftMinus').disabled && !$('giftPicker').hidden)
  slider.value = '150'
  slider.oninput()
  assert.equal($('giftTitle').textContent, 'Gi 150 mynter i kollekt')
  $('giftMinus').onclick()
  assert.equal(slider.value, '100')
  $('giftPlus').onclick()
  assert.equal(slider.value, '150')
  $('giftMax').onclick()
  assert.ok($('giftPlus').disabled && $('giftMax').disabled)
  assert.equal(slider.value, '200')
  $('later').onclick()
  $('donate').onclick()
  assert.equal(slider.value, '50')
  $('giftPlus').onclick()
  $('causes').nodes[2].onclick()
  $('causes').nodes[2].onclick()
  const restored = loadBag()
  assert.equal(totalCoins(restored.s), 260)
  assert.equal($('giver').textContent, '160')
  assert.equal($('balance').textContent, '100')
  assert.equal($('giftList').nodes[2].innerHTML, 'Kirkens SOS<b>150</b>')
  assert.deepEqual(restored.s.gifts.map(g => g.amount), [10, 50, 100])
})

test('Tidligere Kollektmestere får én hilsen, samme poeng og beholder medaljen etter omlasting', async t => {
  const { $, loadBag, cam } = await testPack(t, { coins: places.coins.map((_, i) => i) })
  const bag = loadBag()
  bag.update(0, places.coins[0], cam, true)
  assert.ok($('coinMaster').open && !$('masterBadge').hidden)
  $('masterClose').onclick()
  assert.ok(!$('offering').open)
  const restored = loadBag()
  restored.update(1, places.coins[0], cam, true)
  assert.ok(!$('coinMaster').open && !$('masterBadge').hidden)
  assert.equal(totalCoins(restored.s), 500)
  restored.reset()
  assert.ok($('masterBadge').hidden && !restored.s.masterSeen)
})

test('Gamle og nye gaver til samme mottaker summeres med riktig beløp', async (t) => {
  const { $, loadBag } = await testPack(t, {
    coins: Array.from({ length: 100 }, (_, i) => i),
    gifts: [0, 2, 2, 1],
  })
  loadBag()
  assert.equal($('giver').textContent, '40')
  assert.equal($('balance').textContent, '60')
  $('donate').onclick()
  $('causes').nodes[2].onclick()
  const restored = loadBag()
  assert.equal($('giver').textContent, '90')
  assert.equal($('balance').textContent, '10')
  assert.equal($('giftList').nodes[2].innerHTML, 'Kirkens SOS<b>70</b>')
  assert.ok($('donate').hidden && !give(restored.s, 2))
})

test('Sau og varde gir egne meldinger i begge rekkefølger, også etter omlasting', async (t) => {
  const { $, loadBag, view, cam, pops, sounds } = await testPack(t)
  const bag = loadBag()
  assert.equal($('wool').textContent, '0 / 56')
  assert.doesNotMatch($('pack')['aria-label'], /57|diamant/i)
  const [x,z] = summit
  cam.position.set(x, ground(...summit) + 2, z - 9)
  bag.update(0, [x,z-4], cam, true)
  assert.ok(view.getObjectByName('Diamantsau').visible)
  bag.update(0.1, summit, cam, true)
  assert.ok(!bag.s.diamond && $('onSummit').open && !$('firstSheep').open)
  assert.deepEqual(pops, ['silver'])
  assert.match($('summitPlace').textContent, /Hermannssnasa.*1 035/)
  assert.equal($('flockList').nodes.length, 3)
  $('leaveSummit').onclick()
  bag.update(0.2, peaks[0].sheep, cam, true)
  assert.ok(bag.s.diamond && $('firstSheep').open && !$('onSummit').open)
  assert.deepEqual(sounds, ['summit','sheep'])
  assert.deepEqual(pops, ['silver','wool'])
  assert.equal($('wool').textContent, '1 / 57')
  assert.match($('flockList').nodes[3].innerHTML, /Diamant.*1 \/ 1/)
  assert.equal(view.getObjectByName('Diamantsau'), undefined)
  $('findFlock').onclick()
  const other = loadBag()
  other.update(0.3, summit, cam, true)
  assert.ok(other.s.diamond && !other.paused)
  assert.equal(totalCoins(other.s), 10)
  other.reset()
  assert.ok(!other.s.diamond && $('summitMedal').hidden)
  assert.equal($('flock').textContent, '0 / 56')
  other.update(0.4, places.sheep[1], cam, true)
  assert.ok($('firstSheep').open && !$('onSummit').open)
  $('findFlock').onclick()
  const restored = loadBag()
  assert.equal(totalCoins(restored.s), 0)
  assert.deepEqual(restored.s.summits, [])
  restored.update(0.5, peaks[1].point, cam, true)
  assert.ok($('onSummit').open && !$('firstSheep').open)
  assert.match($('summitTitle').textContent, /Hårskallen/)
  assert.equal(totalCoins(restored.s), 10)
})

test('Gjenbesøk på varden uten veiviser gir én velkomst per ankomst og ingen ny belønning', async t => {
  const peak = peaks.find(p => p.id === 'stokk')
  const { ui, loadBag, cam, $ } = await testPack(t, { summits: [peak.id] })
  const greetings = []
  ui.pop = (...args) => greetings.push(args)
  const pack = loadBag()
  const enter = pos => pack.update(1, pos, cam, true)
  enter(peak.point)
  enter(peak.cairn)
  enter([peak.point[0]+3, peak.point[1]])
  enter(peak.point)
  assert.deepEqual(greetings, [['poiCount', peak.name, 0]])
  enter([peak.point[0]+9, peak.point[1]])
  enter(peak.point)
  assert.equal(greetings.length, 2)
  assert.ok(!$('onSummit').open)
})

test('Ti på topp betaler én gang, bevarer trimboka og viser kollekt etter siste toppminne', async (t) => {
  const { $, loadBag, cam } = await testPack(t)
  const bag = loadBag()
  assert.equal($('summitList').nodes.length, 10)
  for (const [i, p] of peaks.entries()) {
    bag.update(i, p.point, cam, true)
    assert.equal(totalCoins(bag.s), i === 9 ? 200 : (i + 1) * 10)
    assert.ok($('onSummit').open && !$('offering').open)
    assert.equal($('victory').hidden, i !== 9)
    assert.equal($('useScope').hidden, p.id !== 'stokk')
    assert.equal($('summitCount').textContent, i + 1 + ' / 10')
    assert.equal($('summitStory').textContent, p.story)
    assert.ok(bag.s.summitDates[p.id])
    $('leaveSummit').onclick()
    assert.equal($('offering').open, i === 4 || i === 9)
    if ($('offering').open) $('later').onclick()
    bag.update(i + 0.5, p.point, cam, true)
    assert.ok(!bag.paused)
  }
  assert.equal(giftsReady(bag.s), 4)
  for (let i = 0; i < 4; i++) assert.ok(give(bag.s, 1))
  bag.save()
  const restored = loadBag()
  assert.equal(giftsReady(restored.s), 0)
  assert.equal(restored.s.gifts.length, 4)
  assert.equal(totalCoins(restored.s), 200)
  assert.ok(!$('summitMedal').hidden)
  assert.deepEqual(restored.s.summitDates, bag.s.summitDates)
  for (const row of $('summitList').nodes) {
    row.nodes[0].onclick()
    assert.ok($('onSummit').open && $('peakPrize').hidden && $('victory').hidden)
    $('leaveSummit').onclick()
    assert.ok(!restored.paused)
  }
  assert.equal(totalCoins(restored.s), 200)
  restored.reset()
  assert.equal(totalCoins(restored.s), 0)
  assert.ok($('summitMedal').hidden)
})

test('Sett kurs velger den synlige toppen fra Stokkvola og lukker bare åpne vinduer', async (t) => {
  const { $, loadBag, cam, ui } = await testPack(t)
  const routes = []
  ui.navigate = (target) => routes.push(target)
  const bag = loadBag()
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: () => ({ width: 100 }),
    beginPath() {}, ellipse() {}, fill() {}, fillText() {}, fillRect() {}, arc() {}, drawImage() {},
  }
  const panorama = $('panorama')
  panorama.getContext = () => ctx
  panorama.clientWidth = 960
  panorama.setPointerCapture = () => {}
  const create = document.createElement
  document.createElement = (tag) => tag === 'canvas' ? { getContext: () => ctx } : create(tag)
  const stokk = peaks.find(p => p.id === 'stokk')
  bag.update(0, stokk.point, cam, true)
  $('useScope').onclick()
  assert.match($('scopeDirection').textContent, /Korshylla/)
  $('closeScope').onclick()
  assert.ok($('onSummit').open && !routes.length)
  $('useScope').onclick()
  $('scopeNext').onclick()
  assert.match($('scopeDirection').textContent, /Bølåskammen/)
  $('scopeRoute').onclick()
  assert.ok(!$('scope').open && !$('onSummit').open && !bag.paused)
  assert.deepEqual(routes, [summitTarget(peaks.find(p => p.id === 'bolaas'))])

  $('satchel').showModal()
  $('summitList').nodes.find(row => row.nodes[0].innerHTML.includes('Stokkvola')).nodes[0].onclick()
  $('useScope').onclick()
  panorama.onpointerdown({ isPrimary: true, pointerId: 1, clientX: 800 })
  panorama.onpointermove({ pointerId: 1, clientX: 800 + 150 * 16 })
  assert.ok($('scopeRoute').disabled)
  $('scopeRoute').onclick()
  assert.equal(routes.length, 1)
  $('scopePrev').onclick()
  const goal = peaks.find(p => $('scopeDirection').textContent.includes(p.name))
  assert.ok(goal && !$('scopeRoute').disabled)
  $('scopeRoute').onclick()
  assert.deepEqual(routes[1], summitTarget(goal))
  assert.ok(!$('scope').open && !$('onSummit').open && !$('satchel').open)
  assert.equal(totalCoins(bag.s), 10)
})

test('Tømmer som passerer 50 gir først gavevalg når kvitteringen er lukket', async (t) => {
  const { loadBag, $ } = await testPack(t, {
    cut: ['51034,-4968'],
    coins: Array.from({ length: 49 }, (_, i) => i),
  })
  const pack = loadBag()
  const dialog = $('errand')
  dialog.showModal()
  assert.equal(pack.tradeWood(1, dialog), true)
  assert.equal(pack.tradeWood(1, dialog), false)
  dialog.dispatchEvent(new Event('close'))
  assert.equal($('offering').open, false)
  dialog.close()
  dialog.dispatchEvent(new Event('close'))
  assert.equal($('offering').open, true)
  assert.equal(totalCoins(loadBag().s), 50)
})

test('Lønn for hvert lokalt oppdrag utbetales én gang og følger lagringen', async (t) => {
  const { loadBag, $, pops } = await testPack(t)
  const pack = loadBag()
  for (const j of jobs) {
    pack.s.jobs[j.id] = { stage: 'active' }
    if (['row', 'camp', 'mow'].includes(j.kind)) {
      pack.payJob(j.id, $('errand'))
      assert.equal(pack.s.jobs[j.id].stage, 'active')
      if (j.kind === 'mow') {
        pack.pickupMower(j.id)
        pack.payJob(j.id, $('errand'))
        assert.equal(pack.s.jobs[j.id].stage, 'found')
      }
      pack.s.jobs[j.id].stage = 'finished'
    }
    pack.payJob(j.id, $('errand'))
    pack.payJob(j.id, $('errand'))
  }
  const restored = loadBag()
  for (const j of jobs) restored.payJob(j.id, $('errand'))
  assert.equal(totalCoins(restored.s), 300)
  assert.equal(pops.length, 15)
  assert.equal(giftsReady(restored.s), 6)
})

test('Finnerlønn utløser kollekt og kan ikke hentes to ganger før eller etter omlasting', async (t) => {
  const { loadBag, $, pops } = await testPack(t, { coins: Array.from({ length: 30 }, (_, i) => i) })
  const pack = loadBag()
  pack.pickupMower('per')
  assert.ok($('offering').open)
  $('later').onclick()
  pack.pickupMower('per')
  pack.payPer($('errand'))
  const restored = loadBag()
  restored.pickupMower('per')
  assert.equal(totalCoins(restored.s), 50)
  assert.deepEqual(pops, ['silver'])
  restored.s.per = 'finished'
  restored.payPer($('errand'))
  restored.payPer($('errand'))
  assert.equal(totalCoins(loadBag().s), 70)
  assert.deepEqual(pops, ['silver', 'silver'])
})

test('Mule-bonusen kan bare hentes én gang per spill, også etter omlasting', async (t) => {
  const { $, loadBag, pops } = await testPack(t)
  const bag = loadBag()
  bag.knock()
  assert.equal(totalCoins(bag.s), 20)
  $('thankBorge').onclick()
  assert.ok(!$('offering').open)
  const reload = loadBag()
  reload.knock()
  assert.equal(totalCoins(reload.s), 20)
  assert.deepEqual(pops, ['silver'])
  assert.ok(!reload.paused)
  reload.reset()
  assert.equal(totalCoins(reload.s), 0)
  reload.knock()
  assert.ok(reload.paused)
  assert.equal(totalCoins(reload.s), 20)
})

test('Etter introduksjonene gir mynt og sau ett merke hver uten ny pause', async (t) => {
  const { loadBag, cam, pops, sounds, msg } = await testPack(t, { coins: [0], sheep: [0] })
  const bag = loadBag()
  for (const point of [places.coins[1], places.sheep[2]]) {
    bag.update(0.1, point, cam, true)
    bag.update(0.2, point, cam, true)
    assert.equal(bag.paused, false)
  }
  assert.deepEqual(pops, ['purse', 'wool'])
  assert.deepEqual(sounds, ['coin', 'sheep'])
  assert.deepEqual(msg, [])
})

test('Gavevalget åpnes automatisk bare for hver 50. mynt, også etter en manuell gave', async (t) => {
  const { $, loadBag, cam, pops, msg } = await testPack(t)
  const bag = loadBag()
  for (const [i, point] of places.coins.entries()) {
    bag.update(i, point, cam, true)
    if (!i) $('acceptQuest').onclick()
    assert.equal($('masterBadge').hidden, i < 499)
    if (i === 499) {
      assert.ok($('coinMaster').open && !$('offering').open && bag.paused)
      $('masterClose').onclick()
    }
    assert.equal($('offering').open, (i + 1) % 50 === 0, 'mynt ' + (i + 1))
    if ($('offering').open) $('later').onclick()
    if (i === 9 || i === 48) {
      assert.ok(!give(bag.s, 1))
      assert.ok($('donate').hidden && $('giftDot').hidden)
    }
    if (i === 49) assert.ok(give(bag.s, 1))
  }
  assert.equal(totalCoins(bag.s), 500)
  assert.equal(pops.filter((kind) => kind === 'purse').length, 500)
  assert.deepEqual(msg, [])
})

test('Bonus før første mynt beholder Solgunns oppdrag og teller mot alle gavegrensene', async (t) => {
  const { $, loadBag, cam } = await testPack(t)
  const bag = loadBag()
  bag.knock()
  $('thankBorge').onclick()
  for (const [i, point] of places.coins.entries()) {
    bag.update(i, point, cam, true)
    assert.equal($('firstCoin').open, i === 0)
    if (i === 0) $('acceptQuest').onclick()
    assert.equal($('offering').open, (i + 21) % 50 === 0, 'mynt ' + (i + 21))
    if ($('offering').open) $('later').onclick()
  }
  assert.equal($('wallet').textContent, '500 / 500')
  assert.equal($('purse').textContent, '500 / 500')
  assert.equal($('silver').textContent, '20')
  assert.ok($('coinMaster').open)
  $('masterClose').onclick()
  assert.ok(!$('offering').open)
  assert.equal($('giver').textContent, '0')
  assert.equal($('balance').textContent, '520')
})

test('Lille Krølle introduseres bare for første sau og kommer tilbake ved nullstilling', async (t) => {
  const { $, loadBag, cam, pops } = await testPack(t)
  const bag = loadBag()
  bag.update(0, places.sheep[4], cam, true)
  assert.ok($('firstSheep').open && bag.paused)
  assert.deepEqual(bag.s.sheep, [4])
  assert.equal($('firstCoin').open, false)
  $('findFlock').onclick()
  assert.equal(bag.paused, false)
  const other = loadBag()
  other.update(1, places.sheep[5], cam, true)
  assert.ok(!$('firstSheep').open && !other.paused)
  assert.deepEqual(other.s.sheep, [4, 5])
  other.update(1.5, peaks[0].sheep, cam, true)
  assert.ok(other.s.diamond && !other.paused)
  $('pickups').replaceChildren('Sauen glitrer fortsatt')
  other.update(2, summit, cam, true)
  assert.deepEqual($('pickups').nodes, [])
  assert.ok($('onSummit').open && !$('firstSheep').open)
  assert.deepEqual(pops, ['wool', 'wool', 'wool', 'silver'])
  $('leaveSummit').onclick()
  other.reset()
  other.update(3, places.sheep[9], cam, true)
  assert.ok($('firstSheep').open && other.paused)
})

test('Gullsteinene forblir synlige på nært hold med kameraet utenfor steinen', () => {
  const rig = followCamera()
  rig.resize(844, 390)
  const matrix = new Matrix4()
  const stones = deposits(scenery)
  assert.ok(stones.length)
  for (const {
    id,
    item: [x, z, radius],
    slot: { batchCopy, index },
  } of stones) {
    scenery.updateScenery(x, z, true)
    assert.ok(batchCopy.mesh.parent, id)
    const solid = () => {
      batchCopy.mesh.getMatrixAt(index, matrix)
      return matrix.determinant() > 0
    }
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8
      const pos = [x + (radius + 0.35) * Math.sin(angle), z + (radius + 0.35) * Math.cos(angle)]
      if (!free(...pos)) continue
      rig.face(-angle)
      const camera = rig.update(pos, 1, false)
      scenery.fade.update(camera, pos, surface(...pos), 0.12)
      assert.ok(solid(), 'Gullstein ' + id + ', retning ' + i)
    }
    // Move the lens through the rock and out through an empty corner of its bounding box.
    const camera = rig.update([x, z], 1, false)
    for (const [offset, visible] of [
      [0, false],
      [0.66, true],
    ]) {
      camera.position.set(offset, 0.24, offset).applyMatrix4(batchCopy.matrices[index])
      scenery.fade.update(camera, [x, z + 2], surface(x, z + 2), 0.1)
      assert.equal(solid(), visible, id)
    }
    scenery.fade.clear()
  }
})

test('Hakka treffer fem ganger. Modellen og kollisjonen forsvinner til neste nye reise', async () => {
  const pos = [72.6, 57.38],
    view = new PerspectiveCamera()
  const stone = deposits(scenery).find(({ id }) => id === '7343,5527')
  const {
    item,
    slot: { index, batchCopy },
  } = stone
  const effects = new Scene()
  const hero = explorer(effects, await load('vandrer'))
  hero.root.position.set(pos[0], surface(...pos) + 0.025, pos[1])
  const pack = {
    s: inventory({ goldIntro: true }),
    mineGold(id) {
      this.s.gold[id] = 8
    },
  }
  const ui = { $: () => ({}) }
  const mine = goldHunt(effects, scenery, pack, ui)
  const matrix = new Matrix4()
  function intact() {
    batchCopy.mesh.getMatrixAt(index, matrix)
    return matrix.determinant() > 0
  }
  const visible = (name) => effects.getObjectByName(name).visible
  mine.update(0, pos, view)
  const a = mine.prompt()
  const strikes = []
  const hit = (n, p) => {
    strikes.push(n)
    a.strike(n, p)
  }
  const point = a.contact(pos)
  hero.begin(a.rock, a.run, 0, hit, point)
  let last = 0
  for (let i = 1; i <= 5; i++) {
    const t = 1.03 + (i - 1) * 0.77
    hero.update(t, t - last, false)
    last = t
    mine.update(t, pos, view)
    const pick = hero.root.getObjectByName('Bergmannshakke')
    const tip = pick.localToWorld(new Vector3(0, 0.457, 0.46))
    assert.ok(tip.distanceTo(point) < 0.05)
    assert.ok(visible('Gnister'))
    assert.equal(visible('Steinsplinter'), i === 5)
    assert.equal(intact(), i !== 5)
    assert.equal(free(item[0], item[1]), i === 5)
    assert.equal(Object.keys(pack.s.gold).length, Number(i === 5))
    mine.update(t + 0.4, pos, view)
    assert.ok(!visible('Gnister'))
  }
  assert.deepEqual(strikes, [1, 2, 3, 4, 5])
  mine.update(5, pos, view)
  assert.ok(!visible('Steinsplinter') && !mine.prompt())
  mine.reset()
  assert.ok(intact())
  const reloaded = goldHunt(new Scene(), scenery, { s: inventory(pack.s) }, ui)
  assert.ok(!intact() && free(item[0], item[1]))
  reloaded.reset()
  assert.ok(intact() && !free(item[0], item[1]))
})

import { oreBeds, gate, fishingBank, inPool, waterfallBed } from '../src/verdalen.js'
import { jumpSpot, jumpPath } from '../src/fish.js'
import { gallery } from '../src/gruve.js'
import { waterfall } from '../src/skjaeker.js'

test('Ytterøy har 50 nye veimynter, to rundveier og to tun med fri adkomst', async () => {
  const { islandRoads, cottages, farms } = await import('../src/ytteroy.js')
  const coins = places.coins.slice(350, 400)
  assert.equal(coins.length, 50)
  assert.deepEqual(coins, JSON.parse(readFileSync('kart/ytteroy-coins.json', 'utf8')))
  for (const p of coins) assert.ok(islandAt(p) && free(...p) && roadDistance(...p) < 1, String(p))
  for (const i of [0, 2]) {
    const link = islandRoads[i], loop = islandRoads[i + 1]
    assert.ok(roads[7].some((p) => distance(p, link[0]) < 0.001))
    assert.deepEqual(link.at(-1), loop[0])
    assert.deepEqual(loop[0], loop.at(-1))
    const circuit = roadMesh.strips.find(({ path }) =>
      distance(path[0], loop[0]) < 0.01 && distance(path.at(-1), loop[0]) < 0.01)
    const along = coins.filter((p) => circuit.rows.some((q) => distance(p, [q.x, q.z]) < 1))
    assert.equal(along.length, i === 0 ? 34 : 12)
  }
  for (const { rows } of roadMesh.strips) {
    if (!islandAt([rows[0].x, rows[0].z])) continue
    for (const p of rows) {
      assert.ok(free(p.x, p.z))
      for (const edge of [p.left, p.right]) assert.ok(islandAt([edge.x, edge.z]))
    }
  }
  assert.equal(farms.length, 2)
  assert.equal(cottages.length, 12)
  for (const [x, z] of [...cottages, ...farms.flatMap((f) => [f.barn, f.tractor])])
    assert.ok(islandAt([x, z]) && !free(x, z) && roadDistance(x, z) > 3)
  for (const { lane } of farms) {
    assert.ok(roadDistance(...lane.at(-1)) < 1.3)
    for (let k = 1; k < lane.length; k++)
      for (let j = 1; j <= 20; j++) {
        const p = lane[k].map((x, i) => (j * x + (20 - j) * lane[k - 1][i]) / 20)
        assert.ok(free(...p), String(p))
      }
  }
})
test('Den nye gullsauen på Frosta kan nås til fots fra Logtun uten å røpe diamantsauen', async (t) => {
  const p = places.sheep[54]
  assert.ok(p[0] < -800 && p[1] >= 519 && !islandAt(p))
  assert.equal(sheepKind(54), 0)
  const old = inventory({ sheep: Array.from({ length: 54 }, (_, i) => i), diamond: true })
  assert.ok(old.diamond && !old.sheep.includes(54))
  const { loadBag, cam, $ } = await testPack(t)
  const bag = loadBag()
  bag.update(1, p, cam, true)
  assert.ok($('firstSheep').open)
  assert.deepEqual(bag.s.sheep, [54])
  assert.match($('flockList').nodes[0].innerHTML, /Gull.*1 \/ 11/)
  $('findFlock').onclick()
  const restored = loadBag()
  restored.update(2, p, cam, true)
  assert.deepEqual(restored.s.sheep, [54])
  assert.equal($('wool').textContent, '1 / 56')
  const queue = [[-765, 455]], seen = new Set()
  for (const [x, z] of queue) {
    if (distance([x, z], p) < 1) return
    for (const [u, v] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      if (u < -862 || u > -750 || v < 440 || v > 530 || seen.has([u, v].join())) continue
      if (!free(u, v) || !free((x + u) / 2, (z + v) / 2)) continue
      seen.add([u, v].join())
      queue.push([u, v])
    }
  }
  assert.fail('Ingen sammenhengende vei til gullsauen')
})
test('Vera har 40 nye veimynter og 10 små avstikkere', () => {
  const coins = places.coins.slice(300, 350)
  assert.deepEqual(coins, JSON.parse(readFileSync('kart/vera-coins.json', 'utf8')))
  assert.equal(coins.filter((p) => roadDistance(...p) < 1.7).length, 40)
  for (const p of coins) assert.ok(p[0] > 570 && free(...p))
})
test('Kulpen har plass til dupp og hopp. Begge artene har høyere minstevekt', () => {
  assert.ok(free(...fishingBank))
  for (let z = -220; z < -210; z++) assert.ok(waterHeight(914, z) >= waterHeight(914, z + 1))
  assert.ok(waterHeight(914, -218) - waterHeight(914, -211) > 4)
  assert.equal(district(fishingBank), 'Skjækerfossen')
  const spot = findCast(fishingBank)
  assert.equal(spot.name, 'Skjækerfossen')
  assert.ok(spot.rapids && framing(spot).scale > 0.5)
  const rig = followCamera()
  rig.resize(844, 390)
  rig.restore({ yaw: trials[1].find(t => t.title === 'Skjækerfossen').yaw, tilt: 0.21, distance: 5.05 })
  const view = rig.update(fishingBank, 0.1, false)
  for (const value of [0.1, 0.91]) {
    const rng = () => value
    const j = jumpSpot(fishingBank, view, rng)
    assert.ok(j && inPool(j.x, j.z) && nearJump(spot, j))
    const path = jumpPath(j, rng)
    assert.ok(!waterfallBed(...path.start) && !waterfallBed(...path.end))
    const id = value < 0.5 ? 'Laks' : 'Orret'
    assert.equal(path.species, id)
    const fish = catchFish(spot.kind, rng, true, spot.hectares, spot.rapids)
    assert.equal(fish.species, id)
    assert.ok(fish.length >= (id === 'Laks' ? 78 : 46))
  }
  const world = new Scene(),
    update = waterfall(world)
  update(1, fishingBank)
  assert.ok(world.getObjectByName('Skjækerfossen'))
  update(2, [0, 0])
  assert.equal(world.children.length, 0)
})

test('Gangbar gruve, ti unike gullsteiner, utvinning og gjenopptak', async () => {
  const world = new Scene(),
    hero = new Scene(),
    view = new PerspectiveCamera()
  const draw = gallery(world, await load('gruve'), hero)
  const depositsHere = deposits(scenery).filter((rock) => rock.gallery)
  assert.deepEqual(
    depositsHere.map((s) => s.id),
    oreBeds.map((o) => o.id),
  )
  for (let d = -6; d <= 27; d += 0.1) assert.ok(free(gate[0], gate[1] + d))
  assert.ok(!free(gate[0] + 3, gate[1] + 7))
  const pack = {
    s: inventory({ goldIntro: true }),
    mineGold(id) {
      this.s.gold[id] = 14
    },
  }
  const ui = { $: () => ({}) }
  const mine = goldHunt(world, scenery, pack, ui)
  const matrix = new Matrix4()
  for (const { item, slot, id } of depositsHere) {
    const pos = [gate[0], item[1]]
    view.position.set(pos[0] + 5, 14, pos[1])
    draw(
      {
        render(scene, eye) {
          assert.equal(eye.layers.mask, 2)
        },
      },
      view,
      pos,
    )
    assert.equal(view.layers.mask, 1)
    mine.update(1, pos, view)
    const act = mine.prompt()
    assert.equal(act.rock, item)
    const hit = act.contact(pos)
    for (let n = 1; n <= 5; n++) act.strike(n, hit)
    act.run()
    assert.equal(pack.s.gold[id], 14)
    slot.batchCopy.mesh.getMatrixAt(slot.index, matrix)
    assert.equal(matrix.determinant(), 0)
    assert.ok(free(item[0], item[1]))
  }
  mine.reset()
  const saved = inventory(pack.s)
  assert.equal(Object.keys(saved.gold).length, 10)
  const resumed = goldHunt(world, scenery, { s: saved }, ui)
  for (const { item } of depositsHere) {
    resumed.update(1, [gate[0], item[1]], view)
    assert.ok(item.cut && !resumed.prompt())
  }
  resumed.reset()
})

import layouts from '../src/daily-spots.json' with { type: 'json' }

test('Begge bursdagsbarna og alle 130 gjemmestedene er tilgjengelige til fots ved Nesvatnet', () => {
  const j = jobs.find(j => j.id === 'birthday')
  const [x,z] = j.at
  assert.equal(lakeAt(x,z-4)?.[0], 'Nesvatnet')
  const trial = trials.flat().find(t => t.title === j.name)
  assert.equal(district(trial.pos), 'Nesvatnet')
  assert.ok(distance(trial.pos, j.at) < talkRange)
  assert.ok(free(x-.78,z) && free(x+.78,z))
  const route = [[-264,270]]
  const seen = new Set()
  for (const [a,b] of route) {
    if (a < -290 || a > -234 || b < 224 || b > 288 || seen.has(a+','+b) || !free(a,b)) continue
    seen.add(a+','+b)
    for (const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]])
      if (free(a+dx*.5, b+dz*.5)) route.push([a+dx,b+dz])
  }
  assert.ok(seen.has(x+','+(z+1.5)))
  const spots = [j.items, ...layouts.birthday].flat()
  assert.equal(new Set(spots.map(String)).size, 130)
  for (const p of spots) {
    assert.ok(seen.has(String(p)), 'Mangler adkomst til ' + p)
    assert.ok(shoreDistance(...p) < -1 && roadDistance(...p) > 1.6)
    assert.ok([...places.coins, ...places.sheep].every(other => distance(p,other) > 3))
  }
})

test('Alle letevariantene har ledig plass, kjørbare runder og robåt innen rekkevidde fra land', () => {
  assert.equal(Object.keys(layouts).length, 10)
  for (const [id, pool] of Object.entries(layouts)) {
    assert.equal(pool.length, 12)
    const job = jobs.find(j => j.id === id)
    for (const [i, row] of pool.entries()) {
      assert.equal(row.length, job?.items?.length ?? (id === 'bear' ? 3 : 1))
      for (const [x,z] of row) {
        assert.ok(!pool.slice(0,i).flat().some(p => !distance(p,[x,z])))
        if (id === 'dagpetter') {
          assert.ok(afloat(x,z))
          let beach = false
          for (let u=x-3; u<=x+3; u++) for (let v=z-3; v<=z+3; v++)
            if (Math.hypot(u-x,v-z)<3.2 && free(u,v)) beach = true
          assert.ok(beach)
          continue
        }
        assert.ok(free(x,z), id + ' ' + [x,z])
        if (id === 'per' || id === 'bjorn')
          for (let k=0; k<120; k++) assert.ok(free(...mowerAt(k * lapSeconds / 120, [], [x,z])))
        if (id === 'ole')
          for (let k=0; k<60; k++) assert.ok(free(x + 0.94*Math.cos(k), z + 0.94*Math.sin(k)))
      }
    }
  }
})

test('Dagslønn fra Per og bjørnen følger reisen og kan gis i kollekt', async t => {
  const {loadBag, $, pops} = await testPack(t, {per:'paid',bear:'fed'})
  let pack = loadBag()
  assert.equal(totalCoins(pack.s), 20)
  assert.ok(pack.round('per','start'))
  assert.ok(pack.round('bear','start'))
  pack.s.bear = 'carrying'
  pack.pickupMower('per')
  pack.s.per = 'finished'
  pack.payBear($('errand'))
  pack.payBear($('errand'))
  assert.ok(pack.round('per','pause'))
  pack = loadBag()
  assert.equal(totalCoins(pack.s), 60)
  assert.ok(pack.round('per','resume'))
  pack.payPer($('errand'))
  pack.payPer($('errand'))
  assert.equal(pops.length, 3)
  pack = loadBag()
  assert.equal(totalCoins(pack.s), 80)
  assert.equal(giftsReady(pack.s), 1)
  assert.ok(!pack.round('per','start'))
  assert.ok(!pack.round('bear','start'))
})

import reaches from '../src/elver.json' with { type: 'json' }
import { jamtland, toSpring, spring, hearth, stone, pilgrim } from '../src/sul.js'

test('Alle elveløpene henger sammen, fra sjø til elv og gjennom de smaleste svingene', () => {
  assert.equal(lakeAt(-530.7,241.4)[0], 'Skardstjønna')
  assert.equal(findCast([-536,241]).name, 'Skardstjønna')
  assert.equal(findCast([863,266]).name, 'Inna')
  for (const [lake,river] of [['Tverråsjøan','Tverråa'], ['Grønningen','Grønningselva']]) {
    assert.ok(reaches.paths.some(path => lakeAt(...path[0])?.[0] === lake &&
      makeSpot(null,path.at(-1))?.name === river), lake)
  }
  assert.ok(reaches.paths.length >= 74)
  for (const line of reaches.paths) for (let i=1; i<line.length; i++) {
    const [x,z] = line[i-1], [a,b] = line[i], n = Math.ceil(distance(line[i-1],line[i])*10)
    for (let j=0; j<=n; j++) {
      const u = x+(a-x)*j/n, v = z+(b-z)*j/n
      assert.ok(waterKind(u,v) && shoreDistance(u,v) > .2 && Number.isFinite(waterHeight(u,v)), 'Brudd ved '+[u,v])
    }
  }
})

test('Alle veikryssinger har sammenhengende kjørbart brudekke over vannflaten', () => {
  let crossings = 0, added = 0
  for (const { rows } of roadMesh.strips) {
    let wet = false, fresh = false
    for (let j=1; j<rows.length; j++) {
      const a=rows[j-1], b=rows[j], n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*16)
      for (let k=0; k<n; k++) {
        const t=k/n, x=a.x+(b.x-a.x)*t, z=a.z+(b.z-a.z)*t
        if (!waterKind(x,z)) {
          wet = fresh = false
          continue
        }
        if (!wet) crossings++
        wet = true
        if (!fresh && !waterKind(x,z,true)) {
          added++
          fresh = true
        }
        assert.ok(a.bridge || b.bridge, 'Mangler bru ved '+[x,z])
        assert.ok(free(x,z) && roadMesh.deck(x,z) > waterHeight(x,z)+.02, 'Ufarbar bru ved '+[x,z])
      }
    }
  }
  // The four branches at the Levanger intersection now share one upstream crossing.
  assert.ok(crossings >= 51 && added >= 10)
})

test('Ved blomsterbutikken i Levanger er krysset tørt med én bru vest for skiltet', () => {
  // Include the full width of the road between the flower shop and the river.
  for (let z = 4; z <= 18; z += .2)
    for (let x = 24.78; x <= 27.22; x += .2)
      assert.ok(!waterKind(x, z) && free(x, z), String([x,z]))
  const here = rails.filter(([x,z]) => x > 15 && x < 30 && z > 1 && z < 20)
  assert.equal(here.length, 1)
  const [[x,z,dx,dz,,span]] = here
  assert.ok(waterKind(x,z) && z === 8 && Math.abs(dx) === 1 && dz === 0)
  assert.ok(x + span / 2 < 24 && !waterKind(x - span / 2,z) && !waterKind(x + span / 2,z))
  for (let i = 16; i <= 30; i += .2) assert.ok(free(i, 8))
})

test('Ved Sul 28 ligger både korn og jord utenfor rv. 72', () => {
  scenery.updateScenery(305, -47, false)
  const wheat = new Color(0xeab545), soil = new Color(0xbe9844)
  const point = new Vector3(), transform = new Matrix4()
  let stalks = 0, corners = 0
  scene.updateMatrixWorld()
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { color, position } = mesh.geometry.attributes
    if (!color) return
    if (mesh.isInstancedMesh) {
      if (Math.abs(color.getX(0) - wheat.r) > 1e-6 || Math.abs(color.getY(0) - wheat.g) > 1e-6) return
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, transform)
        point.setFromMatrixPosition(transform)
        if (Math.hypot(point.x - 305, point.z + 47) > 10) continue
        stalks++
        assert.ok(roadDistance(point.x, point.z) >= 2.5)
      }
    } else {
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(color.getX(i) - soil.r) > 1e-6 || Math.abs(color.getY(i) - soil.g) > 1e-6) continue
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        if (Math.hypot(point.x - 305, point.z + 47) > 10) continue
        corners++
        assert.ok(!Number.isFinite(roadMesh.deck(point.x, point.z)))
      }
    }
  })
  // The northern part is now the playable field. Keep the remaining
  // wheat beside Sul 28, with the original soil and stalk road checks.
  assert.ok(stalks >= 45 && corners > 0)
})

test('Veien fra Vinne via Sul til Sverige og avstikkeren til Olskjelda er åpne', () => {
  for (const line of [jamtland,toSpring]) for (let i=1; i<line.length; i++) {
    const [a,b]=line[i-1], [u,v]=line[i], len=distance(line[i-1],line[i])
    for (let t=0;t<=len;t+=.18) {
      const x=a+(u-a)*t/len, z=b+(v-b)*t/len
      assert.ok(free(x,z) && Number.isFinite(roadMesh.deck(x,z)), String([x,z]))
    }
  }
  assert.equal(district(jamtland.at(-1)), 'Svenskegrensa')
  assert.ok(signs.some(s=>JSON.stringify(s).includes('Sverige')))
  assert.equal(sheepKind(55), 0)
  assert.ok(distance(places.sheep[55], jamtland.at(-1)) < 18)
  for (const p of [spring,stone,hearth,pilgrim]) assert.ok(free(p[0],p[1]+1.8))
})
