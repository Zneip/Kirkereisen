import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFileSync } from 'node:fs'

// These are build-time constants in the standalone mobile page.
globalThis.VINNE_TRIAL = globalThis.PLOUGH_TRIAL = true
const { farms, farmDrive } = await import('../src/farms.js')
const { steerTractor } = await import('../src/plough-camera.js')
const { worldField, workedAtFarm } = await import('../src/farm-world.js')
const { fieldSites, inField, sheepByField } = await import('../src/farm-sites.js')
const { ground, roadDistance, walkable, navigable } = await import('../src/world.js')
const { landscape } = await import('../src/art.js')
const { inventory, totalCoins } = await import('../src/collection.js')
const { complete, available } = await import('../src/daily.js')
const { tractorJob } = await import('../src/tractor.js')
const job = farms.find((j) => j.id === 'plog')
const { parking, onMap } = fieldSites.plog
const load = async (name) =>
  (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('blender/' + name + '.glb')).buffer, ''))
    .scene

test('Vinne · åker og vendeteig ligger på land og er fri for veikryss og hindringer', async () => {
  const scene = new Scene()
  const { blocked } = landscape(
    scene,
    ...(await Promise.all(
      ['klokketarn', 'levanger', 'verdalsora', 'kirker', 'kirkegard', 'landemerker', 'mule', 'lokale'].map(
        load,
      ),
    )),
  )
  assert.deepEqual(job.at, onMap(...parking))
  for (let i = -21; i <= 21; i += 0.5)
    for (let j = -12; j <= 12; j += 0.5) {
      const [x, z] = onMap(i, j)
      assert.ok(roadDistance(x, z) > 2.25 && navigable(blocked, x, z))
    }
  for (const p of sheepByField.values()) {
    assert.ok(!inField(...p) && navigable(blocked, ...p) && roadDistance(...p) > 2)
  }
})

test('Vinne · traktoren holder valgt kurs uten sideutslag, også tett på en rad', () => {
  for (const dir of [-1, 1]) {
    for (const delta of [0, 0.045, -0.12, 0.22]) {
      const angle = (dir * Math.PI) / 2 + delta
      const drive = farmDrive(job, { worked: [], pose: [-dir * 6, 0.32, angle] }, 0, steerTractor)
      const v = drive.tractor
      for (const dz of [-1, 0, 1]) {
        for (let i = 0; i < 60; i++) drive.step(1 / 60, 0, dz)
        assert.equal(v.angle, angle)
        assert.ok(Math.abs((v.x + dir * 6) * Math.cos(angle) - (v.z - 0.32) * Math.sin(angle)) < 1e-9)
      }
    }
  }
})

test('Vinne · sju hele rader og retur til P i ulike bildefrekvenser', () => {
  for (const hz of [12, 30, 60, 90]) {
    const d = farmDrive(job, { worked: [] }, 0, steerTractor),
      v = d.tractor
    let t = 0
    function push(x, z) {
      d.step(0.86 / hz, x, z)
      t += 1 / hz
      const p = onMap(v.x, v.z)
      assert.ok(walkable(p) && roadDistance(...p) > 2.5)
    }
    for (let i = 0; i < job.rows; i++) {
      const dir = i % 2 ? -1 : 1
      // The test driver must now steer along each row, including small
      // corrections after a turn. Use the same stick range as the player.
      const rowZ = d.cells[i * job.cols][1]
      for (let n = 0; n < 11 * hz && v.x * dir < 16.1; n++) {
        const aim = Math.atan2(dir * 5, rowZ - v.z)
        const error = Math.atan2(Math.sin(v.angle - aim), Math.cos(v.angle - aim))
        const side =
          Math.abs(error) < 0.008 ? 0 : Math.sign(error) * Math.min(0.65, 0.13 + Math.abs(error) * 3)
        push(side, -1)
      }
      assert.equal(d.done.size, (i + 1) * job.cols, 'Rad ' + (i + 1) + ' ved ' + hz + ' Hz')
      if (i === job.rows - 1) break
      const a = v.angle - dir * Math.PI
      for (let n = 0; n < 3 * hz && (v.angle - a) * dir > 0.045; n++) push(dir, 0)
    }
    assert.equal(d.done.size, 119)
    assert.ok(t > 50 && t < 80)
    const distance = () => Math.hypot(v.x - parking[0], v.z - parking[1])
    for (let n = 0; n < 14 * hz && distance() > 3.55; n++) {
      const angle = Math.atan2(parking[0] - v.x, parking[1] - v.z) - v.angle
      const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
      push(Math.min(1, Math.max(-1, -delta * 2.5)), Math.abs(delta) > 1.1 ? 0 : -1)
    }
    assert.ok(distance() <= 3.55)
    assert.equal(d.row.worked.length, 119)
  }
})

test('Vinne · gå av og på, hold tilbake lønnen til parkering og behold furene til neste morgen', async () => {
  const scene = new Scene(),
    library = await load('traktor'),
    s = inventory(),
    mark = { visible: true }
  const ctx = new Proxy({}, { get: () => () => {} })
  class Element extends EventTarget {
    style = {}
    showModal() {}
    close() {}
    getContext() {
      return ctx
    }
    hasPointerCapture() {
      return true
    }
    setPointerCapture() {}
  }
  globalThis.document = { createElement: () => new Element() }
  const nodes = new Map(),
    $ = (id) => {
      if (!nodes.has(id)) nodes.set(id, new Element())
      return nodes.get(id)
    }
  let mounts = 0,
    exits = 0,
    paid = 0
  const ui = {
    $,
    release() {},
    cue() {},
    note() {},
    enterField() {
      mounts++
      const cam = new PerspectiveCamera()
      cam.position.set(job.at[0], 4, job.at[1] + 7)
      return cam
    },
    drawField(cam, p) {
      assert.ok(cam.isPerspectiveCamera)
      assert.ok(cam.position.y > ground(cam.position.x, cam.position.z))
      assert.ok(ui.fields.plog.vehicle.parent === scene)
      assert.ok(cam.position.length() > 200)
      assert.ok(Math.abs(ui.fields.plog.vehicle.position.y - ground(...p)) < 0.2)
    },
    leaveField() {
      exits++
    },
  }
  const field = worldField(scene, library, s, ui, job)
  ui.fields = { plog: field }
  const game = tractorJob(library, { s, save() {} }, ui, (j) => {
    assert.ok(complete(s, j.id))
    paid++
  })
  const drive = () => game.start({ ...job, mark }, s.jobs.plog)
  const frame = () =>
    game.frame(1 / 30, 844, 390, {
      render() {
        assert.fail('Separat scene')
      },
    })
  s.jobs.plog = { stage: 'active', worked: [] }
  field.walk(job.at)
  drive()
  const finger = { button: 0, isPrimary: true, pointerId: 1, clientX: 100, clientY: 184, preventDefault() {} }
  $('farmPad').onpointerdown(finger)
  $('farmPad').onpointermove({ ...finger, clientY: 100 })
  for (let i = 0; i < 95; i++) frame()
  // Make a small correction by thumb, then keep driving straight.
  $('farmPad').onpointermove({ ...finger, clientX: 135, clientY: 100 })
  for (let i = 0; i < 5; i++) frame()
  const heading = s.jobs.plog.pose[2]
  assert.ok(heading < Math.PI / 2 && heading > Math.PI / 2 - 0.13)
  $('farmPad').onpointermove({ ...finger, clientY: 100 })
  for (let i = 0; i < 30; i++) frame()
  assert.equal(s.jobs.plog.pose[2], heading)
  $('farmPad').onpointerup(finger)
  for (let i = 0; i < 15; i++) frame()
  assert.equal(s.jobs.plog.pose[2], heading)
  const count = s.jobs.plog.worked.length
  assert.ok(count > 0 && count < 17)
  $('farmClose').onclick()
  const at = [...field.spot]
  field.walk(at)
  assert.ok(field.blocks(...at))
  assert.equal(workedAtFarm(s, job).length, count)
  drive()
  frame()
  assert.deepEqual(field.spot, at)
  assert.ok(!mark.visible)
  $('farmClose').onclick()
  // Approach the bay after all patches are clear.
  s.jobs.plog = {
    stage: 'active',
    worked: Array.from({ length: 119 }, (_, i) => i),
    pose: [0, -7.2, -Math.PI / 2],
  }
  field.walk(at)
  drive()
  for (let i = 0; i < 40; i++) frame()
  assert.equal(paid, 0)
  assert.match($('farmHint').textContent, /blå P/)
  $('farm').onkeydown({ key: 'w', preventDefault() {} })
  for (let i = 0; i < 180 && game.open; i++) frame()
  assert.equal(exits, mounts)
  assert.equal(paid, 1)
  assert.equal(totalCoins(s), 20)
  assert.deepEqual(field.spot, job.at)
  assert.equal(workedAtFarm(s, job).length, 119)
  assert.ok(!available(s, 'plog'))
  s.gameDay++
  field.walk(job.at)
  assert.equal(workedAtFarm(s, job).length, 0)
  assert.ok(available(s, 'plog'))
  delete globalThis.document
})
