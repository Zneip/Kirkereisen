import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { followCamera } from '../src/camera.js'
import { waterHeight, waterMaterial } from '../src/water.js'
import { node, bearing, shoreDistance, waterKind } from '../src/hydrology.js'
import { roadDistance, spatial } from '../src/world.js'
import { fishIds } from '../src/species.js'
import { cruise, jumpPath, jumpSpot, swimmer, wildlife } from '../src/fish.js'

const bytes = readFileSync(new URL('../blender/fisk.glb', import.meta.url))
const { scene: fish } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
const view = (x, z, a) => {
  const rig = followCamera(spatial())
  rig.resize(844, 390)
  rig.face(a, 0.26)
  return rig.update([x, z], 1 / 60, false)
}

test('Alle artene har separate modeller med farger, bøyelig hale og stabilt hode', () => {
  for (const name of fishIds) {
    const model = fish.getObjectByName(name)
    const box = new Box3().setFromObject(model, true)
    assert.ok(box.min.x < -0.96 && box.max.x > 0.96)
    assert.ok(model.material.vertexColors && model.geometry.attributes.color.count > 900)
    const f = swimmer(model)
    f.bend(2, 0.1)
    const a = model.geometry.attributes.position,
      b = f.fish.geometry.attributes.position
    assert.notEqual(a, b)
    let tail = 0
    for (let i = 0; i < a.count; i++) {
      if (a.getX(i) > 0.57) assert.ok(a.getZ(i) === b.getZ(i))
      if (a.getX(i) < -0.7) tail = Math.max(tail, Math.abs(a.getZ(i) - b.getZ(i)))
    }
    assert.ok(tail > 0.1)
  }
})
test('Strømmen svinger nedover Verdalselva, hoppet går mot strømmen', () => {
  assert.ok(Math.cos(bearing(node(519, -57))) < -0.85)
  assert.ok(Math.sin(bearing(node(543, -49))) < -0.75)
  for (const [x, z, a, kind] of [
    [526, -60.5, -1.97, 3],
    [550, -54, -1.37, 3],
    [-815, 414, 0, 1],
    [-8, -12, 0, 1],
  ]) {
    const camera = view(x, z, a)
    for (const n of [0.14, 0.79]) {
      const spot = jumpSpot([x, z], camera, () => n)
      assert.equal(spot.kind, kind)
      if (kind === 3) {
        const angle = bearing(node(spot.x, spot.z))
        assert.ok(spot.dx * Math.cos(angle) + spot.dz * Math.sin(angle) < -0.99)
      }
      const { pose, duration, start, end } = jumpPath(spot, () => n)
      assert.equal(pose(0).y, waterHeight(...start))
      assert.equal(pose(duration).y, waterHeight(...end))
      assert.ok(pose(0).pitch > 0 && pose(duration).pitch < 0)
      assert.ok(pose(duration / 2).y - pose(0).y > 1)
      for (let i = 0; i <= 50; i++) {
        const p = pose((duration * i) / 50)
        assert.equal(waterKind(p.x, p.z), kind)
        assert.ok(shoreDistance(p.x, p.z) > 0.6 && roadDistance(p.x, p.z) > 1.9)
      }
    }
  }
})
test('Skyggene svømmer i vannet, vender med banen og forsvinner på land', () => {
  const mat = waterMaterial()
  const { shoal, fishOpacity } = mat.uniforms
  cruise(mat, 0, -2, -18, 0.4, 1)
  const before = shoal.value.map((p) => p.clone())
  cruise(mat, 0.01, -2, -18, 0.4, 1)
  for (let i = 0; i < 2; i++) {
    const p = shoal.value[i]
    assert.ok(fishOpacity.value.getComponent(i) > 0)
    assert.ok((p.x - before[i].x) * p.z + (p.y - before[i].y) * p.w > 0)
  }
  cruise(mat, 1, 0, 20, 0, 1)
  assert.equal(fishOpacity.value.length(), 0)
})
test('Hopp, sprut og to bølgeringer aktiveres i rekkefølge med pause mellom hopp', () => {
  const scene = new Scene(),
    water = waterMaterial(),
    pos = [528, -60]
  const camera = view(...pos, Math.PI)
  const events = []
  const update = wildlife(
    scene,
    fish,
    water,
    () => 0.79,
    (name, gain) => events.push({ name, gain }),
  )
  assert.equal(jumpSpot([0, 20], view(0, 20, 0)), null)
  const visible = () => scene.children.filter((o) => o.visible)
  update(1, pos, camera)
  assert.equal(visible().length, 0)
  update(2, pos, camera)
  update(2.43, pos, camera)
  assert.ok(scene.getObjectByName('Sjoorret').visible)
  const point = jumpSpot(pos, camera, () => 0.79)
  const casting = { kind: 3, float: [point.x, point.z] }
  assert.equal(update.hasRise(2.43, casting), true)
  assert.equal(update.hasRise(33, casting), false)
  assert.ok(visible().some((o) => o.isInstancedMesh))
  assert.ok(water.uniforms.takeoff.value.z > 0 && water.uniforms.landing.value.z < 0)
  update(3.56, pos, camera)
  assert.ok(water.uniforms.landing.value.z > 0)
  assert.ok(visible().some((o) => o.isInstancedMesh))
  update(6, pos, camera)
  update(9, pos, camera)
  assert.deepEqual(
    events.map((e) => e.name),
    ['leap', 'splash'],
  )
  assert.ok(events.every((e) => e.gain > 0 && e.gain <= 1.25))
  assert.equal(visible().length, 0)
})
