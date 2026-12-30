import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFileSync } from 'node:fs'

const { farms, farmDrive, depot } = await import('../src/farms.js')
const { fieldSites } = await import('../src/farm-sites.js')
const { steerMower, steerTractor } = await import('../src/drive-controls.js')
const { landscape } = await import('../src/art.js')
const { followCamera } = await import('../src/camera.js')
const { roadDistance, navigable, ground, walkable, surface } = await import('../src/world.js')
const { worldField, workedAtFarm } = await import('../src/farm-world.js')
const { inventory } = await import('../src/collection.js')
const { readJobs } = await import('../src/jobs.js')
const { complete } = await import('../src/daily.js')
const { lawnCenter, bjornCenter, cutting, mownPercent } = await import('../src/lawn.js')
const { deckReach } = await import('../src/mowing.js')
const load = async (name) =>
  (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('blender/' + name + '.glb')).buffer, ''))
    .scene

test('Tre gårder · fri innstigning, ryddede jorder og god avstand til veien', async () => {
  const { blocked } = landscape(
    new Scene(),
    ...(await Promise.all(
      ['klokketarn', 'levanger', 'verdalsora', 'kirker', 'kirkegard', 'landemerker', 'mule', 'lokale'].map(
        load,
      ),
    )),
  )
  for (const job of farms) {
    const [x, z] = job.at
    assert.ok(navigable(blocked, x, z + 2.65))
    const site = fieldSites[job.id]
    assert.deepEqual(job.at, site.onMap(...site.parking))
    for (let i = -21; i <= 21; i += 0.5)
      for (let j = -12; j <= 12; j += 0.5) {
        const p = site.onMap(i, j)
        assert.ok(roadDistance(...p) > 2.25 && walkable(p) && navigable(blocked, ...p), job.id + ' ' + p)
      }
  }
})

const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a))
for (const job of farms.slice(0, 2))
  test(job.name + ' · kjør, gå av midt i arbeidet, fortsett, parker og vent til ny dag', async () => {
    const models = await load('traktor')
    const hay = job.id === 'rundball'
    const site = fieldSites[job.id]
    for (const hz of [12, 30, 60]) {
      const scene = new Scene(),
        s = inventory()
      const ui = {
        enterField() {},
        leaveField() {},
        drawField(cam, p) {
          assert.ok(cam.position.y > ground(cam.position.x, cam.position.z))
          assert.deepEqual(p, site.onMap(d.tractor.x, d.tractor.z))
        },
      }
      s.jobs = readJobs({ [job.id]: { stage: 'active' } })
      const field = worldField(scene, models, s, ui, job)
      field.walk(job.at)
      const crop = scene.getObjectByName(job.id + '-avling')
      const mount = () => farmDrive(job, s.jobs[job.id], 0, steerTractor)
      let d = mount(),
        v = d.tractor,
        view = field.mount(d, {}),
        resumed = false,
        loads = 0,
        ticks = 0
      assert.deepEqual([v.x, v.z, v.angle], site.parkedPose)
      function push(side, throttle) {
        ticks++
        const event = d.step(0.86 / hz, side, throttle)
        if (event) {
          view.refresh()
          if (event === 'unload') loads++
          assert.equal(crop.count, job.total - (hay ? d.row.load.length : d.done.size))
          if (hay) assert.ok(d.row.load.length <= 2 && !d.row.load.some((i) => d.done.has(i)))
        }
        view.draw(null, 844, 390, 1 / hz, false)
        if (!resumed && (hay ? d.row.load.length === 2 : d.done.size === 12)) {
          const p = [...field.spot]
          view.dispose()
          s.jobs = readJobs(s.jobs)
          field.walk(p)
          assert.ok(field.blocks(...p))
          d = mount()
          v = d.tractor
          assert.deepEqual(site.onMap(v.x, v.z), p)
          view = field.mount(d, {})
          resumed = true
        }
      }
      function approach([x, z]) {
        const a = delta(v.angle - Math.atan2(x - v.x, z - v.z))
        push(Math.max(-1, Math.min(1, 2.6 * a)), Math.abs(a) > 1.1 ? 0 : -1)
      }
      if (hay) {
        for (let i = 0; i < hz * 160 && d.done.size < job.total; i++) {
          const next = d.cells.find((_, k) => !d.done.has(k) && !d.row.load.includes(k))
          approach(d.full() ? depot : next)
        }
        assert.equal(loads, 5)
      } else {
        for (let row = 0; row < job.rows; row++) {
          const dir = row % 2 ? -1 : 1
          const target = d.cells[row * job.cols][1]
          for (let n = 0; n < 11 * hz && v.x * dir < 15.6; n++) {
            const a = delta(v.angle - Math.atan2(dir * 5, target - v.z))
            push(Math.abs(a) < 0.008 ? 0 : Math.sign(a) * Math.min(0.65, 0.13 + Math.abs(a) * 3), -1)
          }
          assert.equal(d.done.size, (row + 1) * job.cols)
          if (row + 1 === job.rows) break
          const angle = v.angle - dir * Math.PI
          for (let n = 0; n < 3 * hz && (v.angle - angle) * dir > 0.045; n++) push(dir, 0)
        }
      }
      assert.ok(resumed)
      assert.equal(d.done.size, job.total)
      for (let n = 0; n < 18 * hz && !view.parked; n++) approach(site.parking)
      assert.ok(view.parked)
      assert.ok(ticks / hz < 150)
      view.dispose()
      assert.deepEqual(field.spot, job.at)
      assert.ok(complete(s, job.id))
      s.jobs[job.id] = { stage: 'paid' }
      field.walk(job.at)
      assert.equal(workedAtFarm(s, job).length, job.total)
      s.gameDay++
      field.walk(job.at)
      assert.equal(workedAtFarm(s, job).length, 0)
      assert.equal(crop.count, job.total)
    }
  })

test('Plenklipper · knivhuset synes foran capsen på brede og små skjermer', () => {
  for (const [w, h] of [
    [844, 390],
    [667, 310],
  ]) {
    const rig = followCamera()
    rig.resize(w, h)
    for (const center of [lawnCenter, bjornCenter]) {
      const floor = surface(...center)
      const cam = rig.update(center, 1 / 60, false, floor, true)
      cam.updateMatrixWorld()
      const projected = (offset, up) => new Vector3(center[0], floor + up, center[1] - offset).project(cam).y
      assert.ok(projected(1.75, 0.5) > projected(0, 2.4) + 0.08)
      assert.ok(projected(0, 0) > -0.85 && projected(2.35, 0.5) < 0.75)
    }
  }
})
test('Plenklipper · sving, rygg og stans uten automatisk oppretting', () => {
  for (const side of [-1, 1]) {
    const v = { speed: 0, angle: Math.PI }
    for (let i = 0; i < 25; i++) steerMower(v, 1 / 60, side, 0)
    assert.ok((Math.PI - v.angle) * side > 0.75)
    const angle = v.angle
    for (let i = 0; i < 90; i++) steerMower(v, 1 / 60, 0, 1)
    assert.equal(v.angle, angle)
    assert.ok(v.speed < 0)
    steerMower(v, 1 / 60, side, 1)
    assert.ok((v.angle - angle) * side > 0)
    for (let i = 0; i < 30; i++) steerMower(v, 1 / 60, 0, 0)
    assert.equal(v.speed, 0)
  }
})
test('Per og Bjørn · hele plenen kan klippes med spaken uten å endre kameravinkel', () => {
  for (const center of [lawnCenter, bjornCenter]) {
    const [cx, cz] = center,
      v = { speed: 0, angle: Math.PI },
      saved = []
    const cut = cutting(saved, () => {}, center)
    let x = cx - 4,
      z = cz + 8,
      last
    function step(side, throttle) {
      const [dx, dz] = steerMower(v, 1 / 60, side, throttle)
      x += dx
      z += dz
      const { reach } = deckReach(x, z, v.angle)
      const deck = [x + reach * Math.sin(v.angle), z + reach * Math.cos(v.angle)]
      cut.sweep(last ?? deck, deck)
      last = deck
    }
    for (let r = 0; r < 8; r++) {
      const dir = r % 2 ? -1 : 1
      for (let n = 0; n < 360 && (z - cz) * dir > -6.8; n++) {
        const err = delta(v.angle - Math.atan2(cx - 4 + r * 1.13 - x, -dir * 3))
        step(Math.abs(err) < 0.002 ? 0 : Math.sign(err) * Math.min(0.7, 0.13 + Math.abs(err) * 4), -1)
      }
      const end = v.angle - dir * Math.PI
      for (let n = 0; n < 120 && (v.angle - end) * dir > 0.026; n++) step(dir, 0)
    }
    assert.equal(mownPercent(saved.length), 100)
  }
})
