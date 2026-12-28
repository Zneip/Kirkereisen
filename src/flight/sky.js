import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { daylight } from '../daylight.js'
import { surface } from '../world.js'
import { wing } from './wing.js'
import { launchRamp, fromRamp, deckLevel } from './ramp.js'
import { scale, clamp, turn } from './glide.js'

const pi = Math.PI
function mesh(g, c) {
  return new T.Mesh(g, new T.MeshBasicMaterial({ color: c }))
}
export function gates(course) {
  const root = new T.Group()
  for (const g of course.gates) {
    const m = new T.Group(),
      r = g.radius
    m.position.set(g.x, g.y, g.z)
    m.rotation.set(g.pitch, -g.yaw, 0, 'YXZ')
    if (g.end) {
      // A chequered rectangle identifies the finish even without colour.
      const bars = [[], []]
      for (const side of [-1, 1])
        for (let i = 0; i < 20; i++) {
          bars[i % 2].push(
            new T.BoxGeometry(r * 0.101, 0.62, 0.56).translate((i - 9.5) * r * 0.1, side * r * 0.84, 0),
          )
          bars[1 - (i % 2)].push(
            new T.BoxGeometry(0.64, r * 0.085, 0.56).translate(side * r, (i - 9.5) * r * 0.084, 0),
          )
        }
      bars.forEach((list, i) => m.add(mesh(mergeGeometries(list), i ? 0xfffbdd : 0x102d3a)))
      m.add(
        mesh(new T.BoxGeometry(0.95, 2 * r * 0.84, 0.27).translate(r, 0, -0.24), 0xffb123),
        mesh(new T.BoxGeometry(0.95, 2 * r * 0.84, 0.27).translate(-r, 0, -0.24), 0xffb123),
      )
    } else {
      const rim = mesh(new T.TorusGeometry(r, 0.32, 8, 80), 0xff9908)
      const ticks = [],
        lining = []
      for (let i = 0; i < 8; i++) {
        ticks.push(new T.TorusGeometry(r, 0.34, 7, 5, 0.19).rotateZ((pi * i) / 4 - 0.095))
        if (i % 2 === 0)
          lining.push(new T.TorusGeometry(r + 0.62, 0.08, 6, 14, 0.85).rotateZ((pi * i) / 4 - 0.425))
      }
      m.add(rim, mesh(mergeGeometries(ticks), 0xfffbe2), mesh(mergeGeometries(lining), 0xffda56))
      m.add(mesh(new T.TorusGeometry(r - 0.31, 0.077, 5, 72), 0x8f3b12))
    }
    root.add(m)
  }
  return root
}

function skyBanks() {
  const pieces = []
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      x = 190 * Math.sin(a),
      z = 190 * Math.cos(a),
      y = 15 + ((i * 43) % 32)
    for (let j = 0; j < 7; j++) {
      const h = 1 + 3 * Math.sin(j * 0.51)
      const m = new T.IcosahedronGeometry(1, 0)
      m.scale(h * 2.6, h * 1.3, h * 2).translate(
        x + (j - 3) * 4,
        y + Math.sin(j * i) * 2,
        z + Math.cos(j * i) * 6,
      )
      pieces.push(m)
    }
  }
  return mesh(mergeGeometries(pieces), 0xfffbef)
}

export function flightScene(scene, terrain, pilot, sharedClock) {
  const camera = new T.PerspectiveCamera(54, 2, 0.08, 292)
  const rig = wing(pilot)
  let clock = sharedClock
  if (!clock) {
    const sun = new T.DirectionalLight(),
      light = new T.HemisphereLight()
    clock = daylight(scene, sun, light, terrain.waterMat)
    scene.add(sun, sun.target, light)
  }
  const clouds = skyBanks()
  scene.add(rig.root, clouds)
  let route,
    course,
    previous,
    lastX = Infinity,
    lastZ = Infinity,
    time = 0,
    tail = 0
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(0.09),
    new T.MeshBasicMaterial({ color: 0xffdf73 }),
    40,
  )
  dust.frustumCulled = false
  dust.visible = false
  scene.add(dust)
  const dummy = new T.Object3D(),
    origin = new T.Vector3()
  let viewRange
  function setRange(range) {
    viewRange = range
    scene.fog.near = range.near
    scene.fog.far = range.far
    camera.far = range.far + 8
    // The pilot can be stationary in the course picker.
    lastX = Infinity
  }
  // The walking trial already owns these meshes. The quick-start menu
  // lazily creates only the ramps that the player actually visits.
  const platforms = new Map()
  let platform
  function select(c, existing) {
    if (!existing) {
      if (platform) platform.group.visible = false
      if (!platforms.has(c)) {
        const preview = launchRamp(c)
        platforms.set(c, preview)
        scene.add(preview.group)
      }
      platform = platforms.get(c)
    } else platform = existing
    platform.group.visible = true
    if (route) {
      scene.remove(route)
      route.traverse((m) => {
        m.geometry?.dispose()
        m.material?.dispose()
      })
    }
    course = c
    route = gates(c)
    scene.add(route)
    clouds.visible = rig.root.visible = true
    if (!sharedClock)
      clock.restore([76, 737, 130, 40][['haar', 'haervola', 'havren', 'hermann'].indexOf(c.peak.id)])
    reset()
  }
  function reset() {
    previous = null
    tail = 0
  }
  function spark(s) {
    origin.set(s.x, s.y, s.z)
    tail = 0.67
  }
  const v = new T.Vector3(),
    u = new T.Vector3(),
    point = new T.Vector3()
  function draw(renderer, race, dt, menu, pov, w, h, roll = 0) {
    const { stats } = race
    let s = race.s
    // Run the last part of the deck during the countdown. Match the
    // airborne speed at the lip without spending any of the race clock.
    if (menu || roll > 0) {
      const travel = course.ramp.length - 3
      const duration = (2 * travel) / (course.start.speed * scale)
      const t = Math.max(0, 1 - roll / duration)
      const b = menu ? 1.45 : travel * (1 - t * t)
      const [x, z] = fromRamp(course, 0, b)
      s = { ...s, x, z, y: deckLevel(course, b) + 0.83, speed: t * course.start.speed }
    }
    platform.wind(time)
    platform.group.visible = (s.x - course.start.x) ** 2 + (s.z - course.start.z) ** 2 < 110 ** 2
    time += dt
    const dx = Math.sin(s.yaw),
      dz = -Math.cos(s.yaw)
    const lean = Math.sin(s.bank)
    rig.root.position.set(s.x, s.y, s.z)
    rig.root.rotation.set(s.pitch, -s.yaw, -s.bank, 'YXZ')
    rig.rider.position.x = lean * 0.33
    rig.rider.position.z = 1.04 + 0.45 * s.pitch
    rig.rider.visible = !pov
    camera.aspect = w / h
    camera.fov = menu ? 49 : (pov ? 74 : 54) + clamp((s.speed - 12) * 0.76, 0, 9)
    camera.updateProjectionMatrix()
    if (menu) {
      const a = s.yaw + 1.18 + 0.095 * Math.sin(time * 0.22)
      const d = w / h < 1.72 ? 17.5 : 14.3
      camera.position.set(
        s.x - Math.sin(a) * d,
        s.y + 4.24 + 0.15 * Math.sin(time * 0.54),
        s.z + Math.cos(a) * d,
      )
      camera.rotation.set(-0.258, -a, 0, 'YXZ')
      camera.setViewOffset(w, h, w * (w / h < 1.72 ? -0.178 : -0.14), 0, w, h)
      previous = null
    } else {
      if (camera.view?.enabled) camera.clearViewOffset()
      const t = 1 - Math.exp(-dt * 6.4)
      const dir = previous == null ? s.yaw : previous + turn(s.yaw - previous) * t
      previous = dir
      if (pov) {
        camera.position.set(s.x + 0.47 * dx, s.y + 0.16, s.z + 0.47 * dz)
        camera.rotation.set(s.gamma * 0.63 + s.pitch * 0.37 - 0.036, -s.yaw, -0.78 * s.bank, 'YXZ')
      } else {
        const follow = 8.3,
          pitch = clamp(s.gamma, -0.6, 0.28)
        camera.position.set(
          s.x - Math.sin(dir) * follow,
          s.y + 3.86 - 6.5 * pitch,
          s.z + Math.cos(dir) * follow,
        )
        const floor = surface(camera.position.x, camera.position.z)
        if (Number.isFinite(floor)) camera.position.y = Math.max(camera.position.y, floor + 1.6)
        camera.rotation.set(pitch * 0.83 - 0.11, -dir, -s.bank * 0.15, 'YXZ')
      }
    }
    route.visible = !menu && !stats.free
    for (let i = 0; route.visible && i < route.children.length; i++) {
      const m = route.children[i],
        k = i - stats.next
      m.visible = k >= 0 && k <= 3
      if (!m.visible || course.gates[i].end) continue
      m.children[0].material.color.set(k === 0 ? 0xff9714 : k === 1 ? 0x34ddd2 : 0x8ecacc)
      m.children[2].visible = k === 0
      m.children[2].rotation.z = time * 0.78
      m.children[3].material.color.set(k === 0 ? 0xa84510 : 0x247477)
    }
    tail -= dt
    dust.visible = tail > 0
    if (tail > 0) {
      const age = 1 - tail / 0.67
      for (let i = 0; i < dust.count; i++) {
        const a = i * 2.4,
          r = 0.7 + age * (3 + (i % 4))
        dummy.position.set(
          origin.x - dz * Math.sin(a) * r,
          origin.y + Math.cos(a) * r - age * age,
          origin.z + dx * Math.sin(a) * r,
        )
        dummy.scale.setScalar((1 - age) * 1.55)
        dummy.updateMatrix()
        dust.setMatrixAt(i, dummy.matrix)
      }
      dust.instanceMatrix.needsUpdate = true
    }
    clouds.position.set(s.x, s.y, s.z)
    const pos = [s.x, s.z]
    if ((lastX - s.x) ** 2 + (lastZ - s.z) ** 2 > 16) {
      terrain.updateScenery(s.x, s.z, false, viewRange)
      lastX = s.x
      lastZ = s.z
    }
    terrain.waterMat.uniforms.time.value = time
    clock.update(0, pos, s.y, camera)
    terrain.prepareView(camera)
    renderer.render(scene, camera)
    const clearance = roll > 0 ? s.y - surface(s.x, s.z) : stats.clearance
    if (stats.free) return { speed: s.speed, clearance }
    const target = course.gates[stats.next]
    // Project the velocity vector, not the glider's nose. The pilot can see
    // the difference between where the wing points and where it will travel.
    const dist = Math.hypot(target.x - s.x, target.z - s.z)
    const n = target.normal
    const along = (target.x - s.x) * n.x + (target.y - s.y) * n.y + (target.z - s.z) * n.z
    const d = clamp(along / Math.max(0.1, dx * n.x + dz * n.z + Math.tan(s.gamma) * n.y), 2.4, 95)
    v.set(s.x + dx * d, s.y + Math.tan(s.gamma) * d, s.z + dz * d).project(camera)
    point.set(target.x, target.y, target.z)
    u.copy(point).project(camera)
    return {
      v,
      u,
      dist,
      behind: u.z > 1,
      speed: s.speed,
      clearance,
    }
  }
  function hide() {
    rig.root.visible = clouds.visible = dust.visible = route.visible = false
  }
  return { select, draw, spark, reset, setRange, hide }
}
