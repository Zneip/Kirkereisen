import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { steerAssistedPlough, chaseCamera } from '../src/plough-camera.js'
import { readJobs } from '../src/jobs.js'
import { farmDrive, farms, depot } from '../src/farms.js'
import { inventory, totalCoins } from '../src/collection.js'
import { mergeJourneys } from '../src/merge-journey.js'
import { available, changeRound, complete } from '../src/daily.js'
import { waypoint } from '../src/checkpoint.js'
import { start } from '../src/world.js'

const fresh = (job) => readJobs({ [job.id]: { stage: 'active' } })[job.id]
const reload = (bag) => inventory(JSON.parse(JSON.stringify(bag)))

for (const job of farms)
  test('Traktorkjøring fra start til mål · ' + job.name, () => {
    for (const [hz, day] of [
      [30, 0],
      [60, 100002],
      [12, 100003],
    ]) {
      const d = farmDrive(job, fresh(job), day)
      const t = d.tractor
      let steps = 0,
        loads = 0
      // Simulate steering towards the end of each row, including the headlands.
      function go(x, z, limit) {
        for (let n = 0; n < hz * 12 && d.done.size < job.total; n++) {
          const dx = x - t.x,
            dz = z - t.z,
            len = Math.hypot(dx, dz)
          if (len < limit) break
          const scale = Math.max(3, len)
          const action = d.step(1 / hz, dx / scale, dz / scale)
          steps++
          if (action === 'unload') loads++
          assert.ok(Math.abs(t.x) <= 18.65 && Math.abs(t.z) <= 9.75)
          if (d.row.load) {
            assert.ok(d.row.load.length <= 2)
            assert.ok(!d.row.load.some((id) => d.done.has(id)))
            assert.ok(t.x <= 10.65 || t.z >= -3.12)
          }
        }
      }
      if (job.id === 'rundball') {
        for (let i = 0; i < 20 && d.done.size < job.total; i++) {
          const target = d.full() ? depot : d.cells.find((p, k) => !d.done.has(k) && !d.row.load.includes(k))
          go(...target, 1.5)
        }
        assert.ok(loads >= 5)
        assert.deepEqual(d.row.load, [])
      } else
        for (let r = 0; r < job.rows; r++) {
          const side = r % 2 ? -1 : 1,
            z = d.cells[job.cols * r][1]
          if (r) go(-side * 17, z, 0.75)
          go(side * 17, z, 0.9)
        }
      assert.equal(d.done.size, job.total, job.name + ' ' + hz)
      assert.equal(d.row.worked.length, job.total)
      assert.ok(steps / hz > 30 && steps / hz < 100)
    }
  })

test('Følgekamera på Vinne · alle furer i begge retninger med hele plogen i bildet', () => {
  const job = farms.find((f) => f.id === 'plog')
  for (const hz of [12, 30, 60, 90]) {
    const drive = farmDrive(job, fresh(job), 0, steerAssistedPlough)
    const v = drive.tractor
    const follow = chaseCamera(v)
    const point = new Vector3()
    let steps = 0
    function push(x, z) {
      drive.step(1 / hz, x, z)
      steps++
      const camera = follow(1 / hz, 844, 390, steps > 9 * hz && steps < 30 * hz)
      camera.updateMatrixWorld()
      for (const s of [-1, 1]) {
        // Lower outer corners of FarmPlough in the tractor's frame.
        const side = s * 1.6
        point
          .set(
            v.x - 3 * Math.sin(v.angle) + side * Math.cos(v.angle),
            0.08,
            v.z - 3 * Math.cos(v.angle) - side * Math.sin(v.angle),
          )
          .project(camera)
        assert.ok(Math.abs(point.x) < 0.8 && Math.abs(point.y) < 0.9 && Math.abs(point.z) < 1)
      }
    }
    for (let i = 0; i < job.rows; i++) {
      const dir = i % 2 ? -1 : 1
      for (let n = 0; n < 10 * hz && v.x * dir < 16.08; n++) push(0, -1)
      if (i === job.rows - 1) break
      const target = v.angle - dir * Math.PI
      for (let n = 0; n < 3 * hz && (v.angle - target) * dir > 0.045; n++) push(dir, 0)
    }
    assert.equal(drive.done.size, job.total, 'Fullføring ved ' + hz + ' Hz')
    assert.equal(drive.row.worked.length, job.total)
    assert.ok(steps / hz > 30 && steps / hz < 100)
  }
})

test('Følgekamera · rygging snur styreutslaget og traktoren stanser ved slipp', () => {
  const job = farms.find((f) => f.id === 'plog')
  const drive = farmDrive(job, fresh(job), 0, steerAssistedPlough)
  const v = drive.tractor
  const start = { ...v }
  drive.step(0.28, 0.5, 1)
  assert.ok(v.x < start.x && v.speed < 0 && v.angle > start.angle)
  drive.step(0.3, 0, 0)
  assert.equal(v.speed, 0)
  const pose = [...drive.row.pose]
  drive.step(0.4, 0, 0)
  assert.deepEqual(drive.row.pose, pose)
  drive.step(0.28, 0.5, -1)
  assert.ok(v.speed > 0 && v.angle < pose[2])
})

test('Rundballer, parkering og utbetaling tåler pause, ny spillmorgen og synk', () => {
  const trip = (bag) => ({
    version: 1,
    visits: [],
    bag,
    profile: null,
    point: waypoint(start, { yaw: 0, tilt: 0.3, distance: 4.75 }, 0),
  })
  const merge = (a, b) => mergeJourneys(trip(a), trip(b)).bag
  const id = 'rundball',
    s = inventory()
  const job = farms.find((j) => j.id === id)
  s.jobs[id] = { stage: 'active', worked: [0, 0, 3, -1, 12], load: [0, 4, 1, 2], pose: [-8, 4, 0.28] }
  const a = reload(s)
  assert.deepEqual(a.jobs[id].load, [4, 1])
  const d = farmDrive(job, a.jobs[id])
  assert.equal(d.tractor.x, -8)
  assert.deepEqual(d.row.worked, [0, 3])
  const b = reload(a)
  b.jobs[id].worked.push(...b.jobs[id].load)
  b.jobs[id].load = []
  const c = merge(a, b)
  assert.deepEqual(c.jobs[id].load, [])
  assert.equal(c.jobs[id].worked.length, 4)
  assert.ok(complete(a, id))
  assert.ok(complete(b, id))
  const paid = merge(a, b)
  assert.equal(totalCoins(paid), 20)
  assert.ok(!available(paid, id))
  paid.gameDay++
  assert.ok(changeRound(paid, id, 'start'))
  paid.jobs[id].load.push(2)
  assert.ok(changeRound(paid, id, 'pause'))
  const held = reload(paid)
  assert.ok(changeRound(held, id, 'resume'))
  assert.deepEqual(held.jobs[id].load, [2])
  assert.ok(changeRound(held, id, 'abandon'))
  assert.equal(totalCoins(held), 20)
})
