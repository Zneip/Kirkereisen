import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { ferry } from '../src/art.js'
import { followCamera } from '../src/camera.js'
import { carDeck, halfLength, rampPhase } from '../src/ferry.js'
import { findCast, framing } from '../src/fishing-spots.js'
import { atFerry, ferryPosition, home, piers, zone } from '../src/world.js'

test('Bare rampen mot kaia ligger nede, og begge er oppe under overfarten', () => {
  const boat = ferry(new Scene())
  const [, levanger, ytteroy] = boat.children
  const ramps = [levanger, ytteroy]
  for (const i of [0, 1]) {
    boat.setCrossing(i)
    const [x, z] = home(i)
    boat.position.set(x, 0, z)
    boat.updateMatrixWorld()
    const down = new Box3().setFromObject(ramps[i], true)
    const up = new Box3().setFromObject(ramps[1 - i], true)
    const tip = i === 0 ? down.max.z : down.min.z
    assert.ok(Math.abs(tip - piers[i][1]) < 1.49)
    assert.ok(Math.abs(down.max.y - 0.103) < 0.02 && up.max.y > 0.9)
    assert.ok(Math.abs(ferryPosition(i)[2]) < 1e-6)
  }
  for (const fraction of [rampPhase, 0.5, 1 - rampPhase]) {
    boat.setCrossing(fraction)
    for (const ramp of ramps) assert.ok(new Box3().setFromObject(ramp, true).max.y > 0.9)
  }
})

test('Dupp og siktlinje fra fiskekamera går klar av ferja ved begge kaier', () => {
  for (const [x, z] of piers)
    for (const offset of [-1, 0, 0.5, 1]) {
      const spot = findCast([x + offset, z], 2.68)
      const { yaw, scale } = framing(spot)
      const [u, v] = spot.float
      for (let t = 0; t <= 3.35 * scale; t += 0.1)
        assert.ok(!atFerry(u + t * Math.sin(yaw), v + t * Math.cos(yaw), 0.82))
    }
})

test('Sammenhengende bildekk under salongen og klaring for begge ender langs leia', () => {
  const boat = ferry(new Scene())
  boat.setCrossing(0.5)
  boat.updateMatrixWorld()
  const hull = boat.children[0]
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, 1))
  for (const x of [-0.86, 0, 0.86]) {
    ray.ray.origin.set(x, 1, -halfLength)
    assert.equal(ray.intersectObject(hull).length, 0)
  }
  for (let j = 0; j <= 500; j++) {
    const [x, z, a] = ferryPosition(j / 500)
    for (const u of [-2, 2])
      for (const v of [-halfLength, 0, halfLength])
        assert.equal(zone(x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v), 1)
  }
})

test('Hele ferja fra vannlinjen til mastetoppen er synlig på mobil og PC', () => {
  const boat = ferry(new Scene())
  const rig = followCamera()
  const [x, z, angle] = ferryPosition(0.5)
  boat.position.set(x, 0, z)
  boat.rotation.y = angle
  boat.setCrossing(0.5)
  boat.updateMatrixWorld()
  for (const size of [
    [568, 320],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    rig.resize(...size)
    for (const from of [0, 1]) {
      rig.face(1.07 - angle + from * Math.PI)
      const camera = rig.update([x, z], 1 / 60, true, carDeck)
      camera.updateMatrixWorld()
      const v = new Vector3()
      boat.traverse((part) => {
        if (!part.isMesh) return
        const vertices = part.geometry.attributes.position
        for (let i = 0; i < vertices.count; i++) {
          v.fromBufferAttribute(vertices, i)
          v.y = Math.max(v.y, -0.57)
          v.applyMatrix4(part.matrixWorld).project(camera)
          assert.ok(Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.8)
        }
      })
    }
  }
})
