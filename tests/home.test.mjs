import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { phase, daylight, cycleSeconds, daylightSeconds } from '../src/daylight.js'
import { buildPrice, movePrice, inside, relative, readCabin, cabinName, stepLevel, pierLength } from '../src/home-data.js'
import { siteProblem } from '../src/home-site.js'
import { inventory } from '../src/collection.js'
import { sellTimber, wood } from '../src/timber.js'
import { mergeJourneys } from '../src/merge-journey.js'
import { unbox, resume, waypoint } from '../src/checkpoint.js'
import { trials } from '../src/trials.js'
import { stranded } from '../src/rowboat.js'
import { sites, surface } from '../src/world.js'
import { openGround } from '../src/planting.js'
import { cabinModel } from '../src/home-model.js'
import { yardModel } from '../src/yard-model.js'
import { optionsFor, placementError, yardDeck, gangway, front } from '../src/yard-sites.js'
import { waterHeight } from '../src/water.js'

const trial = trials.flat().find((t) => t.title === 'Natt på hytta')
const { cabin, cut } = trial.bag
const point = {
  pos: trial.pos,
  view: { yaw: trial.yaw, tilt: 0.2, distance: 5 },
  rotation: 0,
  daytime: trial.daytime,
}
const saved = (bag) => ({ version: 1, visits: [], point, bag: inventory(bag) })

test('Tilbehør følger reisekoden, slås sammen én gang og pakkes ved flytting', () => {
  const { cut } = trials.flat().find(t => t.title === 'Hyttetun').bag
  const fire = [-160, 479.3, 0]
  const a = saved({cut,cabin:{...cabin,extras:{fire,terrace:true}}})
  const b = saved({cut,cabin:{...cabin,extras:{fire,annex:[-166,480,1]}}})
  const merged = mergeJourneys(a,b)
  assert.equal(wood(merged.bag),cut.length-30)
  assert.deepEqual(merged.bag.cabin.extras, {fire,terrace:true,annex:true})
  assert.deepEqual(mergeJourneys(merged,b).bag.cabin,merged.bag.cabin)
  const moved = saved({cut,cabin:{...cabin,moves:1,z:479}})
  assert.deepEqual(mergeJourneys(merged,moved).bag.cabin.extras,{fire:true,terrace:true,annex:true})
  const safe = readCabin({...cabin,extras:{boat:true,annex:[1,2,3],shed:[0,0,NaN],fire,terrace:true}},15)
  assert.deepEqual(safe.extras,{terrace:true})
})

test('Både gammel gran og nye treslag overlever normalisering og sammenslåing', () => {
  const plots = [[2,3,90],[10,3,100,1],[19,3,103,2],[29,3,108,3],[42,3,109,4]]
  const a = saved({cut,grove:{sold:5,plots}})
  const b = saved({cut,grove:{sold:5,plots:plots.slice(0,1)}})
  assert.deepEqual(mergeJourneys(b,a).bag.grove.plots,plots)
  assert.deepEqual(inventory(a.bag).grove.plots,plots)
})

test('Hytteprisen følger lagringen og kan aldri brukes om igjen ved salg eller flytting', () => {
  assert.equal(buildPrice, 10)
  assert.equal(movePrice, 5)
  const s = inventory({ cut, cabin })
  assert.equal(wood(s), 5)
  assert.equal(sellTimber(s, 6), false)
  assert.ok(sellTimber(s, 5))
  assert.equal(wood(inventory(s)), 0)
  const moved = { ...cabin, moves: 1 }
  assert.equal(readCabin(moved, 14), null)
  assert.equal(readCabin(cabin, 9), null)
  assert.equal(wood(inventory({ cut, cabin: moved })), 0)
  for (const bad of [{ moves: -1 }, { turn: 9 }, { style: -1 }, { x: Infinity }, { z: NaN }])
    assert.equal(readCabin({ ...cabin, ...bad }, 20), null)
  assert.equal(cabinName('  <Gløtt>  ved   vannet ', 0), 'Gløtt ved vannet')
  assert.equal(cabinName('', 2), 'Skogshytta')
  assert.equal(inventory({}).cabin, null)
})

test('Bare én hytte ved sammenslåing, siste flytting vinner og natta blir med', () => {
  const target = { ...cabin, cabin: true, custom: true }
  const marked = waypoint(point.pos, point.view, 0, target)
  assert.deepEqual(resume(marked, () => true, target).focus, target)
  assert.equal(resume(marked, () => true).focus, null)
  const a = saved({ cut, cabin, grove: { sold: 5 } })
  const b = saved({ cut, cabin: { ...cabin, moves: 1, z: 475 } })
  for (const merged of [mergeJourneys(a, b), mergeJourneys(b, a)]) {
    assert.deepEqual(merged.bag.cabin, b.bag.cabin)
    assert.equal(wood(merged.bag), 0)
    assert.equal(merged.bag.grove.sold, 0)
    assert.equal(resume(unbox(merged).point, () => true).daytime, 930)
    assert.deepEqual(mergeJourneys(merged, a), merged)
  }
  const older = saved({ cut, grove: { sold: 3, plots: [[cabin.x, cabin.z, 1]] } })
  const merged = mergeJourneys(older, saved({ cut, cabin }))
  assert.equal(merged.bag.grove.plots.length, 0)
  assert.equal(wood(merged.bag), 2)
})

// Real slopes, with the loose vegetation cleared from each test plot.
const clearing = { blocked: { at: () => [] } }
const forest = { built: [] }
const hillside = (x, z) => ({ ...cabin, x, z, turn: 1 })
function grounded(root, p, u, v) {
  const [x, z] = relative(p, u, v)
  const ground = surface(x, z)
  root.updateMatrixWorld(true)
  const ray = new T.Raycaster(new T.Vector3(x, ground - 8, z), new T.Vector3(0, 1, 0))
  const hit = ray.intersectObject(root)[0]
  assert.ok(hit && hit.point.y < ground, 'Fundamentet må nå ned i bakken')
}

test('Alle hyttestiler tåler skråning, med samme krav ved flytting. Trær og stup har egne grenser', () => {
  const c = hillside(547, -5)
  const scene = new T.Scene()
  const s = inventory()
  assert.equal(openGround(clearing, forest, c.x, c.z), false)
  assert.equal(siteProblem(c, clearing, forest, s), '')
  assert.equal(siteProblem(c, clearing, forest, { ...s, cabin }), '')
  assert.match(siteProblem(hillside(-350, 301), clearing, forest, s), /bratt/)
  for (let style = 0; style < 3; style++) {
    const model = cabinModel(scene, { ...c, style }, true)
    const base = model.root.position.y
    assert.ok(base - surface(...relative(c, 0, 5)) > 1.5)
    for (const x of [-2.56, 2.56]) {
      for (const z of [-1.95, 1.95, 3.15]) {
        assert.ok(base + 0.3 > surface(...relative(c, x, z)))
        grounded(model.root, c, x, z)
      }
    }
    const step = (v) => stepLevel(c, ...relative(c, 0, v), base)
    assert.ok(step(3.8) > step(4.3))
    assert.equal(step(6), -Infinity)
    model.dispose()
  }
})

test('Påbygg og flyttbart tilbehør har vannrett gulv og støtte på den lave siden', () => {
  const scene = new T.Scene()
  const c = hillside(-327, -73)
  const s = { ...inventory(), cabin: c }
  assert.equal(optionsFor('terrace', clearing, forest, s).length, 1)
  const home = cabinModel(scene, c, true)
  const before = home.root.position.y
  home.setPose(c, true, true)
  const base = home.root.position.y
  assert.ok(base > before + 0.4)
  const extended = { ...c, extras: { terrace: true } }
  assert.equal(siteProblem(extended, clearing, forest, inventory()), '')
  const deck = yardModel(scene, extended, 'terrace', extended, base)
  for (const x of [-2.77, 2.77]) {
    grounded(deck.root, c, x, 4.92)
    assert.equal(yardDeck(extended, ...relative(c, x, 4.92), base), base + 0.39)
  }
  home.setPose(c, true)
  assert.equal(home.root.position.y, before)
  deck.dispose()
  home.dispose()
  for (const [key, house, x, z, turn, w, d] of [
    ['shed', hillside(-350, 454), -350, 445.4, 0, 1.15, 0.71],
    ['fire', hillside(-350, 454), -356.08, 460.08, 3, 0.48, 0.48],
    ['annex', hillside(-327, 420), -335.6, 420, 2, 1.7, 1.25],
  ]) {
    const p = { x, z, turn }
    const bag = { ...s, cabin: house }
    const pos = [house.x, house.z]
    assert.equal(placementError(key, p, clearing, forest, bag, pos), '')
    assert.ok(placementError(key, p, clearing, forest, bag, [x, z]))
    const model = yardModel(scene, house, key, p)
    assert.ok(model.root.position.y > surface(x, z) + (key === 'fire' ? 0.2 : 0.45))
    for (const u of [-w, w]) for (const v of [-d, d]) grounded(model.root, p, u, v)
    model.dispose()
  }
})

test('Brygga følger høy og skrå strandkant uten å stenge for robåten', () => {
  const p = { x: -336.83, z: 206.17, turn: 5 }
  const c = hillside(-327, 216)
  const s = { ...inventory(), cabin: c }
  assert.equal(placementError('pier', p, clearing, forest, s, [c.x, c.z]), '')
  assert.ok(surface(p.x, p.z) - waterHeight(...front(p)) > 2.5)
  const pier = yardModel(new T.Scene(), c, 'pier', p)
  pier.root.updateMatrixWorld(true)
  const level = gangway(p)
  const oblique = { x: -240.89, z: -91.79, turn: 0 }
  const side = gangway(oblique)
  for (let i = 0; i < 21; i++) {
    const d = (i + 0.5) * pierLength / 21
    const [x, z] = relative(p, 0, d)
    const ray = new T.Raycaster(new T.Vector3(x, level(d) + 2, z), new T.Vector3(0, -1, 0))
    assert.ok(Math.abs(ray.intersectObject(pier.root)[0].point.y - level(d)) < 0.05)
    for (const u of [-1, 0, 1]) assert.ok(side(d) > surface(...relative(oblique, u, d)))
  }
  pier.dispose()
})

test('Tomt og adkomst må være ledige i valgt vinkel', () => {
  const terrain = { blocked: { at: () => [] } },
    forest = { built: [] },
    s = inventory()
  const check = (c) => siteProblem(c, terrain, forest, s)
  assert.equal(check(cabin), '')
  for (let turn = 0; turn < 8; turn++) {
    const c = { ...cabin, turn }
    assert.ok(inside(c, ...relative(c, 2.7, 3.2)))
    assert.ok(!inside(c, ...relative(c, 0, 5)))
    terrain.blocked.at = () => [[...relative(c, 0, 5), 0.5]]
    assert.ok(check(c))
  }
  terrain.blocked.at = () => []
  assert.ok(check({ ...cabin, x: sites[0].x, z: sites[0].z }))
  assert.ok(check({ ...cabin, x: stranded[0], z: stranded[1] }))
  s.grove.plots.push([...relative(cabin, 2, 2), 0])
  assert.ok(check(cabin))
})

test('15 minutter dag og 5 minutter lys natt med automatisk morgengry og valgfri søvn', () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    ambient = new T.HemisphereLight()
  scene.fog = new T.Fog(0, 30, 130)
  scene.background = new T.Color()
  const water = { uniforms: { dayTint: { value: new T.Color() } } }
  let mornings = 0
  const clock = daylight(scene, sun, ambient, water, count => { mornings += count })
  const tick = (seconds) => clock.update(seconds, [0, 0], 0, new T.PerspectiveCamera())
  assert.equal(daylightSeconds, 900)
  assert.equal(cycleSeconds, 1200)
  tick(0)
  const morning = scene.fog.color.clone()
  tick(828)
  assert.equal(phase(clock.time), 'Solnedgang')
  assert.ok(scene.fog.color.r > scene.fog.color.b)
  tick(72)
  assert.equal(mornings, 0)
  assert.equal(phase(clock.time), 'Natt')
  assert.ok(scene.fog.color.b > scene.fog.color.r)
  for (let i = 0; i < 300; i++) {
    assert.ok(ambient.intensity >= 1.4 && sun.intensity > 0.8)
    assert.ok(Math.min(...ambient.color.toArray()) > 0.36)
    assert.ok(water.uniforms.dayTint.value.b > 0.45)
    tick(1)
  }
  assert.equal(clock.time, 0)
  assert.ok(scene.fog.color.equals(morning))
  assert.equal(mornings, 1)
  clock.restore(941)
  assert.equal(mornings, 1)
  assert.equal(phase(clock.time), 'Natt')
  clock.morning()
  tick(0)
  assert.equal(mornings, 2)
  assert.equal(phase(clock.time), 'Morgen')
  assert.ok(scene.fog.color.equals(morning))
  for (const invalid of [undefined, -1, null, NaN, Infinity, 1200]) {
    clock.restore(invalid)
    assert.equal(clock.time, 0)
  }
  assert.equal(mornings, 2)
  tick(2 * cycleSeconds + 7)
  assert.equal(mornings, 4)
  assert.equal(clock.time, 7)
})
