import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { fishingSchool, habits, flightTime } from '../src/shoal.js'
import { hookFish, reelStep } from '../src/reeling.js'
import { fishScale, trophyView } from '../src/landing-fish.js'
import { swimmer, fishShadow } from '../src/fish.js'
import { fishIds } from '../src/species.js'
import { waterMaterial } from '../src/water.js'

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
}

test('Alle fisk i stimen kan bite og duppen følger den samme munnen fra napp til tilslag', () => {
  const rng = random(2931)
  const slots = new Set(), ids = new Set(), counts = new Set(), directions = new Set()
  let rivals = 0, circles = 0, rushes = 0, falseStarts = 0
  for (let i = 0; i < 560; i++) {
    const spot = { kind: 1 + i % 3, rapids: i % 12 === 5, aboard: i % 8 === 4 }
    const shoal = fishingSchool(spot, !!spot.rapids, i % 2 ? 930 : 22, rng() * 6, rng)
    const { fish, cork } = shoal
    counts.add(fish.length)
    const dt = [1/60, 0.1, 0.15, 1/30][i % 4]
    let last, stage
    for (let t = 0; t < 44; t += dt) {
      stage = shoal.update(t, dt)
      if (stage !== 'tug' && stage !== 'bite') continue
      const f = shoal.visitor
      assert.ok(fish.includes(f) && f !== shoal.rival)
      assert.equal(f.x, cork.x)
      assert.equal(f.z, cork.z)
      if (stage === 'tug') {
        assert.ok(cork.y > -0.5)
        last = f
      } else {
        assert.ok(cork.y < -0.55)
        assert.equal(last, f)
        assert.equal(hookFish(f.catchData, rng).fish, f.catchData)
        slots.add(fish.indexOf(f))
        ids.add(f.catchData.species)
        directions.add(Math.sign(Math.cos(f.angle)))
        if (shoal.rival) rivals++
        if (f.path.circle) circles++
        if (f.path.rush) rushes++
        if (shoal.cast.tugs.length > 1) falseStarts++
        break
      }
    }
    assert.equal(stage, 'bite')
  }
  assert.equal(counts.size, 5)
  assert.equal(slots.size, 5)
  assert.deepEqual(ids, new Set(fishIds))
  assert.equal(directions.size, 2)
  assert.ok(rivals && circles && rushes && falseStarts)
})

test('Lokking sparer ventetid. To kjappe rykk skremmer fisken, men nytt napp er mulig', () => {
  const s = fishingSchool({kind: 2}, false, 300, 0, () => 0.85)
  const initial = s.cast.tugs[0]
  assert.equal(s.jerk(), undefined)
  s.update(1, 0.1)
  assert.equal(s.jerk(), 'lure')
  assert.ok(s.cast.tugs[0] < initial && s.cast.tugs[0] >= flightTime + 4)
  s.update(1.1, 0.1)
  assert.ok(s.visitor)
  const sooner = s.cast.tugs[0]
  assert.equal(s.jerk(), 'scared')
  assert.equal(s.visitor, null)
  assert.ok(s.cast.tugs[0] > sooner && s.fish.every(f => f.scared > 1.1))
  let bite = false
  for (let t = 1.2; t < 20; t += 0.1) {
    if (s.update(t, 0.1) === 'bite') {
      assert.equal(s.jerk(), undefined)
      bite = true
      break
    }
  }
  assert.ok(bite)
})

test('Døgn, båt, vak og strøm påvirker fisket. Små vann beholder mindre fisk.', () => {
  const spot = {kind: 2}
  const wait = (area, hot, day) => fishingSchool(area, hot, day, 0, () => 0.91).cast.tugs[0]
  assert.ok(wait(spot, false, 775) < wait(spot, false, 300))
  assert.ok(wait(spot, true, 300) < wait(spot, false, 300))
  assert.ok(wait({...spot,aboard:true}, false, 300) < wait(spot, false, 300))
  const size = hectares => fishingSchool({...spot, hectares}, true, 400, 0, () => 0.9).fish[0].size
  assert.ok(size(4) < size(300))
  for (const flow of [0, Math.PI, Math.PI / 2]) {
    const s = fishingSchool({kind:3}, false, 320, flow, () => 0.75)
    s.update(3, 0.1)
    assert.ok(s.cork.x * Math.cos(flow) + s.cork.z * Math.sin(flow) > 0.14)
    assert.ok(s.fish.every(f => Math.cos(f.angle - flow) < 0))
  }
})

test('Utras kan ta snøre, laksefisk hopper og småfisk er raske å lande', () => {
  assert.deepEqual(new Set(Object.keys(habits)), new Set(fishIds))
  const rng = random(59)
  const jumping = new Set()
  let runs = 0
  for (const species of fishIds) {
    for (const weight of [14, 1500, 22000]) {
      const f = hookFish({species, weight}, rng)
      let outcome, held
      for (let i = 0; i < 40 * 60 && !outcome; i++) {
        if (i % 13 === 0) held = !f.warning
        const before = f.progress
        outcome = reelStep(f, held, 1/60)
        if (held && f.progress < before) runs++
        if (f.jump > 0) jumping.add(species)
      }
      assert.equal(outcome, 'landed')
      if (weight === 14) assert.ok(f.elapsed < 3.4)
      if (weight === 22000) assert.ok(f.elapsed > 18 && f.elapsed < 34)
    }
  }
  assert.ok(runs > 0)
  assert.deepEqual(jumping, new Set(['Laks','Orret','Sjoorret']))
})

test('Fem uavhengige skygger og større fangst i hendene på alle åtte Blender-modellene', async () => {
  const water = waterMaterial()
  for (let i = 0; i < 5; i++) fishShadow(water, i, -2, -18, i, 0.8, (i + 1) / 5)
  const { fishOpacity, extraFish } = water.uniforms
  assert.deepEqual([...fishOpacity.value.toArray(), ...extraFish.value.toArray()], [0.2,0.4,0.6,0.8,1])
  async function load(name) {
    const bytes = readFileSync('blender/' + name + '.glb')
    return (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene
  }
  const library = await load('fisk')
  const portrait = trophyView(await load('vandrer'))
  for (const id of fishIds) {
    const model = swimmer(library.getObjectByName(id))
    // All species use the same ruler. Check the hand switch and the 50 cm
    // transition, including a 44 cm sea trout and the largest cod.
    for (const [length, shown] of [[10, 20], [35, 70], [36, 72], [44, 88], [50, 100], [51, 101], [70, 120], [130, 180], [131, 181]]) {
      portrait.pose(model, { length }, 1, 2.1, true)
      const { min, max } = model.fish.geometry.boundingBox
      const width = model.fish.scale.x * (max.x - min.x)
      assert.ok(Math.abs(width * 100 - shown) < 0.001)
      assert.ok(Math.abs(fishScale(model.fish, length) * (max.x - min.x) * 100 - length) < 0.001)
      assert.equal(model.fish.position.x !== 0, length < 36)
      for (const aspect of [4/3, 16/9, 844/390]) {
        portrait.pose(model, { length }, 1, aspect, false)
        portrait.draw({
          clearDepth() {},
          render(scene, camera) {
            scene.updateMatrixWorld()
            const { min, max } = new Box3().setFromObject(model.fish, true)
            const cardEdge = camera.left + 0.38 * (camera.right - camera.left)
            assert.ok(min.x > cardEdge && max.x < camera.right, id + ' ' + length)
            assert.ok(min.y > camera.bottom && max.y < camera.top)
          },
        })
      }
    }
  }
})
