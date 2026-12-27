import * as T from 'three'

// One batch each for the rod sections, spray and the local water's surface life.
export function fishingEffects(group) {
  function batch(geometry, color, count) {
    const model = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ color }), count)
    model.frustumCulled = false
    group.add(model)
    return model
  }
  const drops = batch(new T.IcosahedronGeometry(1, 0), 0xdaffff, 25)
  const motes = batch(new T.IcosahedronGeometry(1, 0), 0xffe2a0, 32)
  const rod = batch(new T.CylinderGeometry(0.93, 1, 1, 9), 0x553828, 12)
  const dummy = new T.Object3D(), a = new T.Vector3(), b = new T.Vector3()
  const delta = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  const bursts = []
  function spray(x, z, time, power) {
    bursts.push({x, z, time, power})
    if (bursts.length > 2) bursts.shift()
  }
  function drawRod(base, end, tension, visible) {
    rod.visible = visible
    if (!visible) return
    a.copy(base)
    for (let i = 0; i < rod.count; i++) {
      const t = (i + 1) / rod.count
      b.lerpVectors(base, end, t)
      b.y += 1.18 * tension * t * (1 - t)
      delta.subVectors(b, a)
      const r = 0.054 - t * 0.036
      dummy.position.lerpVectors(a, b, 0.5)
      dummy.scale.set(r, delta.length() + 0.012, r)
      dummy.quaternion.setFromUnitVectors(up, delta.normalize())
      dummy.updateMatrix()
      rod.setMatrixAt(i, dummy.matrix)
      a.copy(b)
    }
    rod.instanceMatrix.needsUpdate = true
  }
  function drawWater(spot, time, flow) {
    drops.count = motes.count = 0
    dummy.rotation.set(0, 0, 0)
    for (const burst of bursts) {
      const age = time - burst.time
      if (age < 0 || age > 0.84) continue
      for (let i = 0; i < 12; i++) {
        const angle = i * 2.4, speed = burst.power * (1.15 + (i % 5) * 0.55)
        const y = age * (speed - 4.905 * age)
        if (y < 0) continue
        const r = (0.09 + age * (0.41 + 0.19 * (i % 4))) * burst.power
        dummy.position.set(burst.x + Math.cos(angle) * r, y, burst.z + Math.sin(angle) * r)
        dummy.scale.set(0.025, 0.055, 0.025).multiplyScalar(burst.power)
        dummy.updateMatrix()
        drops.setMatrixAt(drops.count++, dummy.matrix)
      }
    }
    const pond = spot.kind === 2 && spot.hectares < 100
    motes.material.color.setHex(pond ? 0x513921 : 0xd6ffff)
    const count = pond ? 7 : spot.rapids ? 32 : spot.kind === 3 ? 12 : 0
    for (let i = 0; i < count; i++) {
      const a = 23.1 * i
      if (pond) {
        dummy.position.set(1.75 * Math.sin(a + time * 0.71), 0.13 + 0.09 * Math.sin(time * 6 + a),
          -0.26 + 1.25 * Math.cos(a * 0.38 + time * 0.65))
        dummy.scale.set(0.019, 0.01, 0.012)
      } else {
        const s = ((time * (spot.rapids ? 1.3 : 0.59) + i * 0.79) % 4.8) - 2.4
        const w = Math.sin(a * 0.56) * 1.62
        dummy.position.set(s * Math.cos(flow) - w * Math.sin(flow), 0.008,
          s * Math.sin(flow) + w * Math.cos(flow))
        dummy.rotation.y = -flow
        dummy.scale.set(0.092, 0.012, 0.025).multiplyScalar(Math.min(1, 2.4 - Math.abs(s)))
      }
      dummy.updateMatrix()
      motes.setMatrixAt(motes.count++, dummy.matrix)
    }
    drops.instanceMatrix.needsUpdate = motes.instanceMatrix.needsUpdate = true
  }
  return { spray, drawRod, drawWater, clear() { bursts.length = 0 } }
}
