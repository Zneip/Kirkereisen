import * as T from 'three'
import { daylight } from '../daylight.js'
import { relief } from '../terrain.js'
import { waterHeight } from '../water.js'
import { at, onWater, finish, raceRoads, clamp, underBridge } from './course.js'
import { gates, obstacles, rapids, wrap } from './race.js'
import { kayak, bake, oval, box, part } from './model.js'
import { valley } from './banks.js'

const vanilla = 0xfff9db,
  red = 0xf03321,
  sun = 0xffbf04,
  dark = 0x133346
const heading = (p) => Math.atan2(-p.dx, -p.dz)
const yawOf = (r) => -Math.PI / 2 - r.angle

function gate(m) {
  const g = new T.Group()
  for (const side of [-1, 1]) {
    const x = m.radius * side
    oval(g, dark, x, 0.041, 0, 0.141, 0.083, 0.142)
    oval(g, sun, x, 0.139, 0, 0.124, 0.126, 0.124)
    for (let i = 0; i < 6; i++)
      part(g, new T.CylinderGeometry(0.045, 0.045, 0.237, 10), i % 2 ? red : vanilla, x, 0.297 + i * 0.236, 0)
    oval(g, red, x, 1.611, 0, 0.062)
    for (const dir of [-1, 1]) {
      const tilt = (-side * dir * Math.PI) / 4
      box(g, dark, x + side * 0.149, 1.31 + dir * 0.091, 0, 0.116, 0.346, 0.063).rotation.z = tilt
      box(g, sun, x + side * 0.149, 1.31 + dir * 0.091, 0.042, 0.087, 0.313, 0.04).rotation.z = tilt
    }
  }
  return bake(g)
}
function arch() {
  const g = new T.Group()
  for (const side of [-1, 1]) {
    box(g, sun, side * 4, 1.87, 0, 0.33, 3.98, 0.38)
    for (let i = 0; i < 11; i++)
      box(g, i % 2 ? vanilla : dark, side * 4, 0.28 + i * 0.306, 0.2, 0.318, 0.306, 0.036)
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++)
      box(g, (i + j) % 2 ? vanilla : dark, (i - 11.5) * 0.352, 3.4 + j * 0.352, 0, 0.353, 0.354, 0.27)
  return bake(g)
}
function hazard(m) {
  const g = new T.Group()
  if (m.type === 'rock') {
    const rock = part(g, new T.DodecahedronGeometry(0.54), 0x555867)
    rock.scale.set(0.934, 0.82, 1.13)
    rock.rotation.set(0.36, 0.18, 0.57)
    part(g, new T.DodecahedronGeometry(0.32), 0x85867d, -0.112, 0.098, 0.088)
  } else {
    part(g, new T.CylinderGeometry(0.167, 0.187, 1.29, 10), 0x864125, 0, 0.059, 0).rotation.z = Math.PI / 2
    for (const side of [-1, 1]) {
      part(g, new T.CylinderGeometry(0.138, 0.138, 0.023, 12), 0xf4c186, 0.65 * side, 0.059, 0).rotation.z =
        Math.PI / 2
      part(
        g,
        new T.CylinderGeometry(0.049, 0.086, 0.335, 7),
        0x693521,
        0.29 * side,
        0.245,
        0.029,
      ).rotation.z = side * 0.64
      box(g, 0x4e2c1c, side * 0.25, 0.12, 0.15, 0.486, 0.041, 0.025)
    }
  }
  return bake(g)
}
function chute() {
  const g = new T.Group()
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.52
      box(g, 0x00caf6, side * 0.253, 0.013, z, 0.666, 0.034, 0.303).rotation.y = -side * 0.562
      box(g, 0xc5ffff, side * 0.253, 0.039, z, 0.601, 0.033, 0.118).rotation.y = -side * 0.562
    }
  return bake(g)
}
function decorations(scene) {
  const items = [...gates, ...rapids, ...obstacles, { type: 'finish', offset: 0, s: finish }].map((m) => {
    const model =
      m.type === 'finish' ? arch() : m.type === 'rapid' ? chute() : m.type === 'gate' ? gate(m) : hazard(m)
    const p = onWater(m.s, m.offset)
    model.position.set(p.x, p.y, p.z)
    model.rotation.y = heading(p)
    scene.add(model)
    return { model, m, p }
  })
  return (r, time) => {
    for (const { model, m, p } of items) {
      const d = m.s - r.s
      model.visible = d > -0.56 && d < 64 && (!r.tour || m.type !== 'gate')
      if (!model.visible) continue
      if (m.type === 'rapid') model.position.y = p.y + 0.053 + 0.019 * Math.sin(5 * time)
      if (m.type === 'log') {
        model.rotation.z = 0.073 * Math.sin(2.47 * time)
        model.position.y = p.y + 0.03 * Math.cos(3.1 * time)
      }
    }
  }
}

function spray(scene) {
  const particles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xe2ffff }),
    120,
  )
  particles.frustumCulled = false
  scene.add(particles)
  const dummy = new T.Object3D()
  return (r, time, phase) => {
    let n = 0
    function drop(x, y, z, w, h, d) {
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.updateMatrix()
      particles.setMatrixAt(n++, dummy.matrix)
    }
    for (const m of [...rapids, ...obstacles]) {
      const dist = m.s - r.s
      if (dist < -4 || dist > 23) continue
      const fast = m.type === 'rapid'
      for (let i = 0; i < 18; i++) {
        const age = (i * 0.381 + time * (fast ? 1.58 : 1.18)) % 1
        const u = fast ? (i % 2 ? 1 : -1) * (0.49 + 0.183 * Math.sin(i * 5)) : Math.sin(i * 5) * 0.535
        const p = onWater(m.s + (age - 0.5) * (fast ? 3.2 : 1.36), m.offset + u)
        const w = 0.027 + 0.035 * (1 - age)
        drop(p.x, p.y + 0.014 + Math.sin(age * 3.14) * 0.044, p.z, w, 0.023, w)
      }
    }
    const rider = at(r.s, r.offset),
      dx = Math.cos(r.angle),
      dz = Math.sin(r.angle)
    if (r.speed > 1)
      for (let i = 0; i < 40; i++) {
        const side = i % 2 ? 1 : -1,
          age = (i * 0.3754 + time * 1.53) % 1
        const power = r.boost > 0 || r.bump > 0.7 ? 1.52 : 1
        const stroke = side * Math.sin(phase - age * 3) < -0.72 && i % 3 === 0
        const off = side * (stroke ? 0.91 : 0.36 + age * 0.24) + 0.059 * Math.cos(i)
        const along = 0.46 - age * 2.79
        const x = rider.x + dx * along - dz * off,
          z = rider.z + dz * along + dx * off
        const w = (0.018 + 0.039 * (1 - age)) * power
        drop(
          x,
          waterHeight(x, z) + 0.015 + Math.sin(age * Math.PI) * (stroke ? 0.29 : 0.094) * power,
          z,
          w,
          w * 0.88,
          w,
        )
      }
    particles.count = n
    particles.instanceMatrix.needsUpdate = true
  }
}

export function pose(rig, r, p, time, phase, tilt) {
  // Feather the blade and bring the hull upright, keeping the same stroke
  // cadence and propulsion. The top of the cap is the limiting point.
  const low = underBridge(r.s)
  const power = tilt * (1 - 0.52 * low)
  const lean = r.lean * (1 - 0.81 * low)
  const bob = Math.sin(time * 3.6 + r.s) * 0.014 * (1 - 0.55 * low)
  const ripple = r.boost > 0 ? 0.04 * Math.sin(time * 19) * (1 - low) : 0
  rig.boat.position.set(p.x, p.y + bob + ripple, p.z)
  const dx = Math.cos(r.angle),
    dz = Math.sin(r.angle)
  const fore = waterHeight(p.x + dx * 0.84, p.z + dz * 0.84)
  const aft = waterHeight(p.x - dx * 0.84, p.z - dz * 0.84)
  const pitch =
    (clamp((fore - aft) * 0.53, -0.14, 0.14) + 0.019 * Math.sin(phase)) * (1 - 0.74 * low) + ripple
  rig.boat.rotation.set(pitch, yawOf(r), lean + Math.sin(phase) * power * 0.044, 'YXZ')
  rig.stroke(phase, power, lean)
}

export function follow(camera, r, p, yaw) {
  // Lower the camera before the bow reaches the bridge. Keep it down until
  // the camera itself clears the far edge, including the diagonal span.
  const low = underBridge(r.s, true)
  const dist = camera.aspect <= 1 ? 4.65 : 4.22
  const lag = r.offset * 0.43
  const x = p.x + Math.sin(yaw) * dist + p.dz * lag,
    z = p.z + Math.cos(yaw) * dist - p.dx * lag
  const height = 2.59 + Math.min(0.4, r.speed * 0.042)
  const stern = onWater(r.s - dist, r.offset * 0.48)
  const aim = Math.atan2(stern.x - p.x, stern.z - p.z)
  camera.position.set(x, p.y + height, z)
  camera.position.lerp({ x: stern.x, y: stern.y + 1.06, z: stern.z }, low)
  camera.rotation.set(-0.397 + 0.337 * low, yaw + wrap(aim - yaw) * low * 0.8, r.lean * 0.093, 'YXZ')
}

export function river(renderer, explorer, churches, chapel) {
  const scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.Fog(0xafe0ed, 30, 97)
  const network = raceRoads()
  const world = relief(scene, network, (x, z) => x > 51 && x < 674 && z > -320 && z < 77)
  valley(scene, network, churches, chapel)
  const camera = new T.PerspectiveCamera(52, 1, 0.052, 110)
  const sunLight = new T.DirectionalLight(),
    ambient = new T.HemisphereLight()
  scene.add(sunLight, sunLight.target, ambient)
  const sky = daylight(scene, sunLight, ambient, world.water)
  sky.restore(163)
  const rig = kayak(explorer)
  const { boat } = rig
  scene.add(boat)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(1024, 1024)
  Object.assign(sunLight.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 })
  sunLight.shadow.camera.updateProjectionMatrix()
  sunLight.shadow.normalBias = 0.024
  sunLight.shadow.bias = -0.00031
  boat.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true
  })
  const course = decorations(scene),
    splash = spray(scene)
  const uniforms = world.water.uniforms
  world.water.defines = { ...world.water.defines, KAYAK: 1 }
  uniforms.hullScale.value = 0.184
  let time = 0,
    phase = 0,
    yaw,
    tilt = 0
  let width, height
  function resize(w, h) {
    width = w
    height = h
    camera.aspect = w / h
    camera.fov = w / h <= 1 ? 63 : 54
    camera.updateProjectionMatrix()
    yaw = undefined
  }
  function draw(r, dt, menu, paddling) {
    time += dt
    phase += dt * (paddling ? 8.26 : 1.4 + r.speed * 0.49)
    const p = onWater(r.s, r.offset),
      rot = heading(p)
    tilt += ((paddling || r.speed > 5 ? 0.98 : r.speed > 1 ? 0.71 : 0.14) - tilt) * (1 - Math.exp(-dt * 8))
    pose(rig, r, p, time, phase, tilt)
    uniforms.ferryPose.value.set(p.x, p.z, -Math.cos(r.angle), -Math.sin(r.angle))
    uniforms.time.value = time
    uniforms.wake.value = clamp(r.speed * 0.17, 0, 1)
    course(r, time)
    splash(r, time, phase)
    if (menu) {
      const portrait = camera.aspect <= 1
      const a = rot + 0.74 + 0.038 * Math.sin(time * 0.355)
      const range = portrait ? 3.73 : clamp(4.22 / camera.aspect, 3.05, 3.57)
      camera.fov = portrait
        ? Math.max(65, (Math.atan(0.32 / camera.aspect) * 360) / Math.PI)
        : Math.max(54, (Math.atan(0.64 / camera.aspect) * 360) / Math.PI)
      camera.position.set(
        p.x - Math.sin(a) * range,
        p.y + (portrait ? 1.75 : 1.33),
        p.z - Math.cos(a) * range,
      )
      camera.lookAt(p.x, p.y + (portrait ? 0.55 : 0.69), p.z)
      camera.setViewOffset(
        width,
        height,
        portrait ? 0 : -width * 0.187,
        portrait ? height * 0.213 : 0,
        width,
        height,
      )
      yaw = undefined
    } else {
      if (camera.view?.enabled) {
        camera.fov = camera.aspect <= 1 ? 63 : 54
        camera.clearViewOffset()
      }
      const before = at(r.s - 2.8),
        ahead = at(r.s + 4.8)
      const downstream = Math.atan2(before.x - ahead.x, before.z - ahead.z)
      const goal = downstream + clamp(wrap(yawOf(r) - downstream) * 0.28, -0.26, 0.26)
      yaw = yaw === undefined ? goal : yaw + wrap(goal - yaw) * (1 - Math.exp(-dt * 7.5))
      follow(camera, r, p, yaw)
    }
    sky.update(0, [p.x, p.z], p.y, camera)
    world.prepareView(camera)
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled
    renderer.render(scene, camera)
    return Math.sin(phase) * tilt
  }
  function reset() {
    yaw = undefined
    phase = 0
    tilt = 0
  }
  return { draw, resize, reset }
}
