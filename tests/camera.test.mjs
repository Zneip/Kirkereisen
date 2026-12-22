import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Scene, Group, Mesh, InstancedMesh, MeshStandardMaterial, BoxGeometry, Matrix4 } from 'three'
import { cameraFade } from '../src/occlusion.js'
import { followCamera, rotateInput } from '../src/camera.js'
import { start, spatial } from '../src/world.js'

const pointer = (clientX, clientY = 180, pointerId = 1) => ({ pointerId, clientX, clientY })

test('Dra mot høyre ser østover, dra mot venstre ser vestover fra nord', () => {
  for (const direction of [1, -1]) {
    const rig = followCamera(spatial())
    rig.update(start, 1 / 60, false)
    rig.start(pointer(400))
    rig.drag(pointer(400 + direction * 314))
    rig.end(1)
    for (let i = 0; i < 30; i++) rig.update(start, 1 / 60, false)
    const cam = rig.update(start, 1 / 60, false)
    const sight = cam.getWorldDirection(new Vector3())
    const [dx, dz] = rotateInput(0, -1, rig.heading)
    assert.ok(sight.x * direction > 0.99)
    assert.ok(dx * direction > 0.99 && Math.abs(dz) < 0.002)
  }
})

test('Bare fingeren som styrer kameraet kan snu det, og slipp avbryter draget', () => {
  const rig = followCamera(spatial())
  rig.start(pointer(500))
  rig.drag(pointer(200, 100, 2))
  rig.end(2)
  rig.drag(pointer(600))
  rig.end()
  rig.drag(pointer(400))
  rig.update(start, 1 / 60, false)
  assert.equal(rig.heading, 0.5)
})

test('Sving med spak og piltaster styrer figuren og begge kameraer i samme retning', () => {
  for (const high of [false, true])
    for (const dir of [-1, 1]) {
      const rig = followCamera(spatial())
      if (high) rig.toggle()
      rig.setSteering(true)
      rig.update(start, 1 / 60, false)
      for (let i = 0; i < 60; i++) {
        const [dx, dz] = rig.walkInput(dir, 0.08, Math.PI / 2 / 2.2 / 60)
        assert.ok(Math.hypot(dx, dz) === 0)
        rig.update(start, 1 / 60, false)
      }
      const [x, z] = rig.walkInput(0.08, -1, 1 / 60)
      assert.ok(x * dir > 0.9999 && Math.abs(z) < 1e-6)
      assert.ok(Math.abs(Math.sin(rig.facing) - dir) < 1e-6)
      const sight = rig.update(start, 1, false).getWorldDirection(new Vector3())
      assert.ok(sight.x * dir > 0.7 && Math.abs(sight.z) < 1e-6)
      assert.ok(Math.abs(rig.heading - (dir * Math.PI) / 2) < 1e-6)
      rig.setSteering(false)
      if (high) assert.equal(rig.heading, 0)
    }
})

test('Hindringer endrer verken høyde eller avstand. Bare riktig forekomst toner ut og inn', () => {
  const scene = new Scene(),
    fade = cameraFade(scene)
  const shared = new MeshStandardMaterial()
  const mesh = new InstancedMesh(new BoxGeometry(1, 4, 1), shared, 2)
  const pillar = new Matrix4().makeTranslation(0, 2, 3)
  const other = new Matrix4().makeTranslation(3, 2, 3)
  mesh.setMatrixAt(0, pillar)
  mesh.setMatrixAt(1, other)
  const a = fade.track(mesh, 0, pillar)
  fade.track(mesh, 1, other)
  scene.add(mesh)
  const obstacles = spatial()
  obstacles.add([0, 3, 0.55, 5, 1.5], 0, 3)
  const rig = followCamera(obstacles)
  const pos = [0, 0],
    dt = 1 / 60
  const frame = () => {
    const cam = rig.update(pos, dt, false, 0)
    fade.update(cam, pos, 0, dt)
    return cam
  }
  const cam = frame()
  assert.ok(Math.abs(cam.position.y - (1.62 + 5.05 * Math.sin(0.018))) < 1e-6)
  assert.ok(Math.abs(cam.position.z - 5.05 * Math.cos(0.018)) < 1e-6)
  const ghost = scene.getObjectByName('Kameragjennomsiktighet')
  assert.ok(ghost.material.transparent && ghost.material.opacity > 0 && ghost.material.opacity < 1)
  for (let i = 0; i < 12; i++) frame()
  const m = new Matrix4()
  mesh.getMatrixAt(0, m)
  assert.equal(m.elements[0], 0)
  mesh.getMatrixAt(1, m)
  assert.ok(other.equals(m))
  assert.equal(shared.opacity, 1)
  assert.ok(ghost.material.opacity < 0.15)
  rig.face(Math.PI)
  frame()
  assert.ok(ghost.material.opacity > 0.15 && ghost.material.opacity < 1)
  for (let i = 0; i < 30; i++) frame()
  mesh.getMatrixAt(0, m)
  assert.ok(pillar.equals(m))
  assert.equal(ghost.parent, null)
  rig.face(0)
  frame()
  fade.cut(a, true)
  for (let i = 0; i < 30; i++) frame()
  mesh.getMatrixAt(0, m)
  assert.equal(m.elements[0], 0)
  assert.equal(ghost.parent, null)
  fade.cut(a, false)
  mesh.getMatrixAt(0, m)
  assert.ok(pillar.equals(m))
})
test('En vegg ved linsen slipper sikten fri. En vegg helt bak kameraet og skiltteksten gjenopprettes', () => {
  const scene = new Scene(),
    fade = cameraFade(scene),
    rig = followCamera()
  const front = new Mesh(new BoxGeometry(3, 4, 0.5), new MeshStandardMaterial())
  front.position.set(0, 2, 5.1)
  const rear = front.clone()
  rear.position.z = 6.8
  scene.add(front, rear)
  let label = true
  fade.track(front, undefined, undefined, (v) => (label = v), true)
  fade.track(rear, undefined, undefined, undefined, true)
  const cam = rig.update([0, 0], 0.1, false, 0)
  fade.update(cam, [0, 0], 0, 0.1)
  assert.ok(!front.visible && rear.visible && !label)
  fade.clear()
  assert.ok(front.visible && rear.visible && label)
})
test('En frakoblet husgruppe tar med seg spøkelset og kan tones ut på nytt etter retur', () => {
  const scene = new Scene(), root = new Group(), fade = cameraFade(scene)
  const wall = new Mesh(new BoxGeometry(3, 4, .5), new MeshStandardMaterial())
  root.position.set(0, 2, 3)
  root.add(wall)
  scene.add(root)
  let label = true
  fade.track(wall, undefined, undefined, v => label = v, true, null, root)
  const camera = followCamera().update([0, 0], .1, false, 0)
  const update = () => fade.update(camera, [0, 0], 0, .1)
  update()
  assert.ok(!wall.visible && !label)
  root.removeFromParent()
  update()
  assert.ok(wall.visible && label && wall.parent === root)
  assert.equal(scene.getObjectByName('Kameragjennomsiktighet'), undefined)
  scene.add(root)
  update()
  assert.ok(!wall.visible && !label)
})
