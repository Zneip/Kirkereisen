import * as T from 'three'
import { surface } from './world.js'
import { pickaxe } from './actions.js'

// All meshed parts have their Blender origins at their own joints.
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const impact = 1.02,
  interval = 0.77
export function explorer(scene, library) {
  const root = new T.Group(),
    body = new T.Group()
  root.name = 'Vandrer'
  root.add(body)
  scene.add(root)
  for (const name of ['Torso', 'ThighR', 'ThighL']) body.add(library.getObjectByName(name).clone())
  const part = (name) => body.getObjectByName(name)
  const torso = part('Torso'),
    head = part('Head')
  const limbs = ['R', 'L'].map((side) => ({
    arm: part('Arm' + side),
    elbow: part('Forearm' + side),
    leg: part('Thigh' + side),
    knee: part('Boot' + side),
  }))
  const axe = library.getObjectByName('Axe').clone()
  const pick = pickaxe()
  limbs[0].elbow.add(axe, pick)
  pick.position.set(0, -0.266, 0.04)
  pick.visible = false
  axe.position.set(0, -0.266, 0.04)
  axe.visible = false
  body.traverse((m) => {
    if (m.isMesh) m.castShadow = true
  })
  const chips = new T.InstancedMesh(
    new T.BoxGeometry(0.043, 0.053, 0.13),
    new T.MeshStandardMaterial({ color: 0xffc16f }),
    10,
  )
  const chip = new T.Object3D()
  chips.visible = false
  chips.frustumCulled = false
  scene.add(chips)
  let chop = null,
    phase = 0,
    stride = 0
  function begin(tree, done, viewYaw = 0, knock = () => {}, contact = null) {
    if (chop) return
    const dx = tree[0] - root.position.x,
      dz = tree[1] - root.position.z
    const distance = Math.hypot(dx, dz)
    const target = Math.atan2(dx, dz),
      delta = target - root.rotation.y
    // Step into reach and step back afterwards. Keep the navigation position
    // fixed across the short animation, including while a dialog is open.
    // Use the arm nearest the viewer, mirroring the entire swing with it.
    const side = Math.sin(target + viewYaw) >= 0 ? 1 : -1
    const tool = contact ? pick : axe
    const reach = contact
      ? Math.hypot(contact.x - root.position.x, contact.z - root.position.z)
      : distance
    const advance = reach - (contact ? 1.29 : 1.26)
    const rise = contact
      ? surface(
          root.position.x + Math.sin(target) * advance,
          root.position.z + Math.cos(target) * advance,
        ) +
        0.025 -
        root.position.y
      : 0
    const height = contact
      ? T.MathUtils.clamp((contact.y - root.position.y - rise + 0.02) / 0.95, 0.32, 1.5)
      : 0
    limbs[side === 1 ? 0 : 1].elbow.add(tool)
    chop = {
      tool,
      contact,
      height,
      t: 0,
      done,
      tree,
      side,
      turn: Math.atan2(Math.sin(delta), Math.cos(delta)),
      yaw: root.rotation.y,
      advance,
      rise,
      hits: 0,
      knock,
    }
  }
  function cancel() {
    chop = null
    chips.visible = pick.visible = axe.visible = false
    body.position.set(0, 0, 0)
    body.rotation.y = 0
  }
  function walking(t, speed) {
    body.rotation.y = 0
    body.position.z = 0
    const wave = Math.sin(phase) * speed
    torso.rotation.set(0.057 * speed, -wave * 0.094, Math.sin(phase) * 0.04 * speed)
    head.rotation.set(
      -0.035 * speed + 0.021 * Math.sin(2 * t),
      wave * 0.07 + 0.05 * Math.sin(t * 1.5) * (1 - speed),
      0.024 * Math.sin(t * 1.95),
    )
    limbs.forEach(({ leg, knee, arm, elbow }, i) => {
      const swing = i ? -wave : wave
      const bend = Math.max(0, Math.cos(phase) * (i ? -1 : 1)) * speed * 0.62
      leg.rotation.x = swing * 0.64 - bend * 0.4
      knee.rotation.x = bend
      arm.rotation.set(-swing * 0.56 + 0.074, 0, (i ? 1 : -1) * (0.05 + 0.035 * speed))
      elbow.rotation.x = -0.22 - 0.21 * speed + 0.144 * swing
    })
    body.position.y = 0.005 * Math.sin(t * 3) + 0.07 * Math.abs(wave)
  }
  // Both arms follow the actual Blender handle. Solve the shoulder/elbow triangle
  // in the walker's local vertical plane after updating the walking legs.
  const grip = new T.Vector3()
  function push(machine) {
    body.position.y *= 0.34
    torso.rotation.set(0.07, 0, 0)
    head.rotation.set(-0.11, 0, 0)
    machine.localToWorld(grip.set(0, 1.441, -1.65))
    reachHandles()
  }
  function seated(hull) {
    root.position.y = hull.position.y - 0.079
    for (const { leg, knee } of limbs) {
      leg.rotation.x = -1.45
      knee.rotation.x = 1.35
    }
  }
  function bail(hull, bucket, phase) {
    // Sit across the thwart while the boat is still stranded. Attach the handle
    // to the right hand, dipping the pail and then tipping it over the gunwale.
    seated(hull)
    const across = 0.15 - 0.19 * ease(phase, 0.36, 0.57) * (1 - ease(phase, 0.74, 0.89))
    const yaw = hull.rotation.y
    root.position.x = hull.position.x + Math.cos(yaw) * across - Math.sin(yaw) * 0.15
    root.position.z = hull.position.z - Math.sin(yaw) * across - Math.cos(yaw) * 0.15
    root.rotation.y = yaw - Math.PI / 2
    const lift = ease(phase, 0.13, 0.5) - ease(phase, 0.78, 1)
    const pour = ease(phase, 0.37, 0.65) - ease(phase, 0.71, 0.96)
    torso.rotation.set(0.32 + 0.12 * lift, -0.05, 0.09)
    head.rotation.set(-0.54 + 0.25 * lift, -0.29, -0.1)
    const [{ arm, elbow }, left] = limbs
    arm.rotation.set(-0.83 - 1.19 * lift, 0, -0.17)
    elbow.rotation.x = -0.26 - 0.14 * lift
    left.arm.rotation.set(-0.78, 0, 0.31)
    left.elbow.rotation.x = -0.33
    elbow.localToWorld(grip.set(0, -0.26, 0.014))
    hull.worldToLocal(grip)
    bucket.rotation.set(0, Math.PI / 2, 1.98 * pour, 'ZXY')
    bucket.position.set(0, -0.285, 0).applyQuaternion(bucket.quaternion).add(grip)
    bucket.position.x -= 0.25 * pour
  }
  function row(hull, oar, sweep) {
    // Sit on the middle thwart facing the stern. Both blades mirror the same stroke.
    seated(hull)
    body.rotation.y = Math.PI
    body.position.set(0, 0, 0.15)
    torso.rotation.set(0.06 - 0.19 * sweep, 0, 0)
    head.rotation.set(-0.06 + 0.1 * sweep, 0, 0)
    oar.localToWorld(grip.set(-0.37, 0, 0))
    reachHandles()
  }
  function reachHandles() {
    torso.worldToLocal(grip)
    for (const { arm, elbow } of limbs) {
      const y = grip.y - arm.position.y,
        z = grip.z - arm.position.z
      const a = 0.243,
        b = Math.hypot(0.26, 0.014)
      const bend = -Math.acos(T.MathUtils.clamp((y * y + z * z - a * a - b * b) / (2 * a * b), -1, 1))
      const shoulder = Math.atan2(-z, -y) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend))
      arm.rotation.set(shoulder, 0, 0)
      elbow.rotation.set(bend + Math.atan2(0.014, 0.26), 0, 0)
    }
  }
  function swing(dt) {
    const c = chop
    const strikes = c.contact ? 5 : 3,
      lastHit = impact + interval * (strikes - 1),
      duration = lastHit + 0.49
    c.t += dt
    const t = c.t
    // Step in once, recoil after each impact and step back only on the last.
    const step = ease(t, 0, 0.4) - ease(t, lastHit + 0.2, duration)
    let lift = ease(t, 0.19, 0.72),
      hit = 0
    for (let i = 0; i < strikes; i++) {
      const beat = impact + i * interval
      const down = ease(t, beat - 0.29, beat)
      const up = ease(t, beat + 0.09, i === strikes - 1 ? duration : beat + interval - 0.31)
      lift -= down
      if (i < strikes - 1) lift += up
      hit += down - up
    }
    const s = c.side
    body.rotation.y = c.turn * ease(t, 0, 0.28) + s * (0.21 * step + 0.169 * hit)
    body.position.set(
      Math.sin(c.turn) * c.advance * step,
      c.rise * step + 0.04 * Math.sin(step * Math.PI) - 0.067 * hit,
      Math.cos(c.turn) * c.advance * step,
    )
    torso.rotation.set(
      -0.18 * lift + (c.contact ? 0.44 - 0.16 * c.height : 0.28) * hit,
      s * (0.32 * lift - 0.105 * hit),
      s * (-0.085 * lift + 0.09 * hit),
    )
    head.rotation.set(0.15 * lift + 0.076 * hit, -s * (0.24 * lift + 0.14 * step), s * 0.07 * lift)
    const [swinging, balancing] = s === 1 ? limbs : [limbs[1], limbs[0]]
    swinging.arm.rotation.set(
      -1.92 * lift - (1.12 + 0.32 * c.height) * hit,
      -s * 0.08 * lift,
      s * (-0.16 - 0.44 * lift + 0.21 * hit),
    )
    swinging.elbow.rotation.x = -0.22 - 0.56 * lift - 0.2 * hit
    balancing.arm.rotation.set(-0.6 * lift + 0.58 * hit, 0, s * (0.11 + 0.31 * hit))
    balancing.elbow.rotation.x = -0.24 - 0.29 * lift
    const gait = Math.sin(step * Math.PI * 2) * Math.min(0.56, Math.abs(c.advance))
    swinging.leg.rotation.x = 0.23 * step - 0.25 * hit + gait
    balancing.leg.rotation.x = -0.29 * step - 0.24 * hit - gait
    swinging.knee.rotation.x = 0.11 * step + 0.36 * hit
    balancing.knee.rotation.x = 0.44 * hit
    c.tool.visible = t > 0.14 && t < lastHit + 0.41
    c.tool.rotation.x = 1.95 + 0.33 * lift + (0.9 - 0.55 * c.height) * hit
    c.tool.scale.setScalar(ease(t, 0.14, 0.35) - ease(t, lastHit + 0.22, lastHit + 0.41))
    while (c.hits < strikes && t >= impact + c.hits * interval) {
      c.knock(++c.hits, c.contact)
      if (c.hits === strikes) c.done()
    }
    const age = c.hits ? t - impact - (c.hits - 1) * interval : -1
    chips.visible = !c.contact && age >= 0 && age < 0.47
    if (chips.visible) {
      for (let i = 0; i < chips.count; i++) {
        const a = i * 2.4 + c.hits * 0.71
        const r = 0.06 + age * (1.2 + 0.25 * (i % 4))
        chip.position.set(
          c.tree[0] + Math.cos(a) * r,
          root.position.y + 0.54 + age * (1.49 + i * 0.18) - 5.6 * age ** 2,
          c.tree[1] + Math.sin(a) * r,
        )
        chip.rotation.set(a + age * 8, age * 11, a)
        chip.scale.setScalar(1 - ease(age, 0.25, 0.47))
        chip.updateMatrix()
        chips.setMatrixAt(i, chip.matrix)
      }
      chips.instanceMatrix.needsUpdate = true
    }
    if (t >= duration) {
      root.rotation.y = c.yaw + c.turn
      cancel()
      walking(t, 0)
    }
  }
  function update(t, dt, moving, backing = false, gait = 1) {
    stride = T.MathUtils.damp(stride, moving ? 1 : 0, 18, dt)
    const previous = Math.floor(phase / Math.PI + 0.5)
    phase += dt * (backing ? -12 : 12) * stride * gait
    if (chop) swing(dt)
    else walking(t, stride)
    // The feet exchange weight at the two extrema of the leg swing.
    return moving && !chop && previous !== Math.floor(phase / Math.PI + 0.5)
  }
  return {
    root,
    head,
    begin,
    cancel,
    update,
    push,
    bail,
    row,
    sit([x,z], floor, yaw) {
      root.position.set(x, floor, z)
      root.rotation.y = yaw
      seated({ position: { y: floor + .19 } })
    },
    get busy() {
      return !!chop
    },
  }
}
