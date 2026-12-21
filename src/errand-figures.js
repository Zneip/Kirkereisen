import * as T from 'three'
import { deckReach } from './mowing.js'
import { surface, distance } from './world.js'
import { available } from './daily.js'
import { spots } from './daily-places.js'
import { bear, patches, per, mower, dropoff, mowerAt, lapSeconds, escapeFrom } from './errand-sites.js'

// Tested for clearance against the same rocks, water and trunks as the player.
export const escapePath = [
  bear,
  [1192, -130],
  [1193, -134],
  [1192, -138],
  [1192, -143],
  [1195, -146],
  [1201, -146],
  [1205, -147],
]

export function exclamation(scene) {
  const mark = new T.Group()
  const gold = new T.MeshBasicMaterial({ color: 0xffce4b })
  const ink = new T.MeshBasicMaterial({ color: 0x153f37 })
  const inset = new T.MeshBasicMaterial({ color: 0xfff4be })
  for (const [r, z, m] of [
    [0.264, 0, ink],
    [0.237, 0.008, gold],
    [0.187, 0.014, inset],
  ]) {
    const disk = new T.Mesh(new T.CircleGeometry(r, 24), m)
    disk.position.z = z
    mark.add(disk)
  }
  const stroke = new T.Mesh(new T.CylinderGeometry(0.044, 0.025, 0.165, 8), ink)
  stroke.position.set(0, 0.05, 0.03)
  const dot = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), ink)
  dot.position.set(0, -0.102, 0.04)
  mark.add(stroke, dot)
  scene.add(mark)
  return mark
}

export function moveMower(machine, location, center, parking, stage, time, pos, driveYaw) {
  const [x, z] = pos
  const pushing = driveYaw !== null
  const parked = ['done', 'mowing', 'finished', 'paid'].includes(stage) && !pushing
  const lot = parked ? parking : location
  if (pushing) {
    // Keep the grip 43 cm ahead of the avatar, including on slopes.
    const { grade, reach } = deckReach(x, z, driveYaw)
    lot[0] = x + Math.sin(driveYaw) * reach
    lot[1] = z + Math.cos(driveYaw) * reach
    machine.rotation.set(-grade, driveYaw, 0, 'YXZ')
  } else if (!parked) mowerAt(time, location, center)
  machine.visible = pushing || (stage !== 'found' && distance(pos, lot) < 56)
  if (machine.visible) {
    const running = !parked
    machine.scale.setScalar(pushing ? 0.8 : 0.88)
    machine.position.set(lot[0], surface(...lot) + (running ? 0.005 * Math.sin(51 * time) : 0), lot[1])
    if (!pushing) {
      const angle = parked ? -0.93 : (-time * 2 * Math.PI) / lapSeconds
      const dx = 0.415 * Math.sin(angle),
        dz = 0.415 * Math.cos(angle)
      const height = (u, v) => surface(lot[0] + u, lot[1] + v)
      machine.rotation.y = angle
      machine.rotation.x = -Math.atan2(height(dx, dz) - height(-dx, -dz), 0.83)
      machine.rotation.z = Math.atan2(height(dz, -dx) - height(-dz, dx), 0.83)
    }
  }
}
export function figures(scene, library, s, free) {
  function model(id, p) {
    const obj = library.getObjectByName(id)
    scene.add(obj)
    obj.position.set(p[0], surface(...p), p[1])
    obj.traverse((m) => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true
    })
    return obj
  }
  const caretaker = model('Per', per),
    machine = model('Mower', mower)
  const bush = model('Bilberry', patches[0]),
    fruit = model('Fruit', patches[0])
  // Share the GLB geometry and material, vary each plant's silhouette.
  const shrubs = patches.map((at, i) => {
    const plant = i ? bush.clone() : bush,
      berries = i ? fruit.clone() : fruit
    const scale = [1, 0.89, 1.12][i]
    for (const part of [plant, berries]) {
      part.rotation.y = i * 2.4
      part.scale.setScalar(scale)
      part.position.set(at[0], surface(...at), at[1])
      if (i) scene.add(part)
    }
    return { at, plant, berries }
  })
  const animal = model('Bear', bear),
    head = animal.getObjectByName('BearHead')
  const legs = ['ForeL', 'ForeR', 'HindL', 'HindR'].map((n) => animal.getObjectByName(n))
  const caretakerHead = caretaker.getObjectByName('PerHead')
  const marks = [exclamation(scene), exclamation(scene)]
  const location = mowerAt(0)
  const groundPoint = ([x, z]) => new T.Vector3(x, surface(x, z), z)
  const roadRun = new T.CatmullRomCurve3(escapePath.map(groundPoint))
  let guard = bear,
    facing = -Math.PI / 2,
    run = roadRun,
    duration = 3.46
  function place(at, [x, z]) {
    guard = at
    facing = at === bear ? -Math.PI / 2 : Math.atan2(x - at[0], z - at[1])
    run = roadRun
    duration = 3.46
  }
  machine.rotation.order = 'YXZ'
  const point = new T.Vector3(),
    direction = new T.Vector3()
  const mouth = new T.Vector3(),
    hand = new T.Vector3()
  const fur = animal.material.clone()
  animal.traverse((m) => {
    if (m.isMesh) m.material = fur
  })
  animal.rotation.order = 'YXZ'
  let elapsed = null
  function feed(pos) {
    if (guard !== bear) {
      const [start, end] = escapeFrom(guard, facing, free).map(groundPoint)
      run = new T.LineCurve3(start, end)
      duration = Math.max(0.55, run.getLength() / 8)
    }
    elapsed = 0
    hand.set(pos[0], surface(...pos) + 1.22, pos[1])
  }
  function showMark(i, obj, time, camera, height) {
    const m = marks[i]
    m.visible = true
    m.quaternion.copy(camera.quaternion)
    m.position.copy(obj.position)
    m.position.y += height + 0.077 * Math.sin(time * 3.4)
  }
  function update(time, dt, pos, camera, driveYaw = null) {
    const [x, z] = pos
    marks[0].visible = marks[1].visible = false
    caretaker.visible = distance(pos, per) < 54
    if (caretaker.visible) {
      const near = distance(pos, per) < 7
      const angle = near ? Math.atan2(x - per[0], z - per[1]) : -0.58
      const diff = angle - caretaker.rotation.y
      caretaker.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-7 * dt))
      caretakerHead.rotation.x = 0.12 + 0.05 * Math.sin(time * 2.1)
      caretakerHead.rotation.z = 0.04 * Math.sin(time * 1.13)
      if (available(s, 'per') || !['search', 'mowing', 'paid'].includes(s.per)) showMark(0, caretaker, time, camera, 3.06)
    }
    moveMower(machine, location, spots(s, 'per')?.[0] ?? mower, dropoff, s.per, time, pos, driveYaw)
    const bushes = spots(s, 'bear') ?? patches
    for (let i = 0; i < shrubs.length; i++) {
      const { plant, berries } = shrubs[i], at = bushes[i]
      if (plant.position.x !== at[0] || plant.position.z !== at[1])
        plant.position.set(at[0], surface(...at), at[1])
      const d = distance(pos, at)
      plant.visible = d < 35
      berries.visible = plant.visible && s.bear === 'search'
      if (berries.visible) {
        berries.position.copy(plant.position)
        berries.position.y += 0.02 * Math.sin(time * 3.7)
        berries.scale.copy(plant.scale)
        if (d < 3.25) showMark(1, plant, time, camera, 1.39 * plant.scale.y)
      }
    }
    if (elapsed !== null) {
      elapsed += dt
      if (elapsed > 1.06 + duration) elapsed = null
    }
    animal.visible = (s.bear !== 'fed' || elapsed !== null || available(s, 'bear')) && distance(pos, guard) < 75
    if (!animal.visible) return
    const t = elapsed ?? 0
    const progress = T.MathUtils.clamp((t - 1.06) / duration, 0, 1)
    if (elapsed === null) {
      point.set(guard[0], surface(...guard), guard[1])
      direction.set(0, 0, 1)
    } else {
      run.getPointAt(progress, point)
      run.getTangentAt(progress, direction)
    }
    const stride = progress * Math.round(duration * 4.35) * Math.PI
    const moving = T.MathUtils.smoothstep(progress, 0, 0.055)
    const turn = T.MathUtils.smoothstep(t, 0.65, 1.25)
    const turnAngle = Math.atan2(direction.x, direction.z) - facing
    const yaw = facing + turn * Math.atan2(Math.sin(turnAngle), Math.cos(turnAngle))
    const dx = 0.73 * Math.sin(facing),
      dz = 0.73 * Math.cos(facing)
    const pitch = -Math.atan2(
      surface(guard[0] + dx, guard[1] + dz) - surface(guard[0] - dx, guard[1] - dz),
      1.46,
    )
    animal.rotation.y = yaw
    animal.rotation.x =
      pitch * (1 - turn) - turn * Math.asin(direction.y) + 0.057 * moving * Math.sin(stride)
    animal.position.copy(point)
    animal.position.y =
      surface(point.x, point.z) + 0.023 + 0.195 * moving * Math.max(0, Math.sin(stride))
    head.rotation.x =
      0.081 + 0.05 * Math.sin(2.4 * time) + 0.38 * Math.sin(Math.PI * Math.min(1, t / 0.88))
    const offset = Math.atan2(x - guard[0], z - guard[1]) - facing
    head.rotation.y =
      (1 - turn) * T.MathUtils.clamp(Math.atan2(Math.sin(offset), Math.cos(offset)), -0.58, 0.58)
    head.rotation.z = 0.046 * Math.sin(1.87 * time)
    legs.forEach((leg, i) => {
      const phase = stride + (i > 1 ? Math.PI : 0) + (i % 2 ? 0.73 : 0)
      leg.rotation.x = moving * 0.57 * Math.sin(phase) - animal.rotation.x * 0.52
      leg.position.y = 1.139 + moving * (0.085 * Math.max(0, Math.cos(phase)) - 0.04)
    })
    if (elapsed === null && distance(pos, guard) < 16) showMark(1, animal, time, camera, 2.91)
    const fade = T.MathUtils.smoothstep(progress, 0.83, 1)
    if (fur.transparent !== fade > 0) {
      fur.transparent = fade > 0
      fur.depthWrite = !fur.transparent
      fur.needsUpdate = true
    }
    fur.opacity = 1 - fade
    if (elapsed !== null && t < 0.75) {
      const f = Math.min(t / 0.57, 1)
      head.localToWorld(mouth.set(0, -0.055, 1.19))
      fruit.visible = true
      fruit.scale.setScalar(0.31 * (1 - T.MathUtils.smoothstep(t, 0.51, 0.75)))
      fruit.position.lerpVectors(hand, mouth, f)
      fruit.position.y += 0.7 * Math.sin(Math.PI * f) - 0.16
    }
  }
  return {
    update,
    feed,
    place,
    machine,
    location,
    reset() {
      elapsed = null
      place(bear, bear)
    },
    get eating() {
      return elapsed !== null && elapsed < 1.22
    },
  }
}
