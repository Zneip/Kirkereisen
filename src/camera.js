import * as T from 'three'
import { ground, surface } from './world.js'

// Yaw is clockwise from north. Movement and compass use the same reference.
export function rotateInput(dx, dz, yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return [dx * c - dz * s, dx * s + dz * c]
}

// Suppress thumb drift on each axis separately so turning in place and
// walking straight don't require a perfectly horizontal or vertical swipe.
function axis(value) {
  const magnitude = Math.max(0, Math.min(1, (Math.abs(value) - 0.13) / 0.87))
  return Math.sign(value) * magnitude
}

export function followCamera() {
  const low = new T.PerspectiveCamera(54, 1, 0.05, 168)
  const high = new T.OrthographicCamera(-14, 14, 10, -10, 0.1, 155)
  let yaw = 0,
    tilt = 0.018,
    distance = 5.05,
    overhead = false,
    steering = false,
    headroom = 0,
    lift = 0,
    shoulder = 0,
    arm = distance
  let look = null,
    snap = true,
    azimuth = 0
  function resize(width = innerWidth, height = innerHeight) {
    const aspect = width / height
    // Reserve room for the floating actions below the HUD on short phones.
    headroom = T.MathUtils.clamp((333 - height) * 0.006, 0, 0.43)
    high.left = -10 * aspect
    high.right = 10 * aspect
    high.updateProjectionMatrix()
    low.aspect = aspect
    low.updateProjectionMatrix()
  }
  // Scenery fades independently. Only the ground can limit the camera height.
  function update([x, z], dt, sailing, floor = surface(x, z), pushing = false, rowing = false) {
    const smooth = (k) => (snap ? 1 : 1 - Math.exp(-k * dt))
    azimuth += (yaw - azimuth) * smooth(18)
    const sx = -Math.sin(azimuth),
      sz = Math.cos(azimuth)
    if (overhead) {
      const ox = steering ? sx : 0,
        oz = steering ? sz : 1
      high.position.set(x + 29 * ox, floor + 23, z + 29 * oz)
      high.lookAt(x - 1.7 * ox, floor + 1.6, z - 1.7 * oz)
      snap = false
      return high
    }
    // Keep the full length of the double-ended ferry in frame on narrow screens.
    const reach = distance * (sailing ? 2.52 * Math.max(1, 1.56 / low.aspect) : rowing ? 1.47 : pushing ? 1.34 : 1)
    const target = floor + (sailing ? 1.31 : rowing ? 0.9 : 1.62 + headroom)
    // Leave room for the mower while preserving the hiker's normal viewing angle.
    lift += ((sailing || rowing ? 0.27 : 0) - lift) * smooth(8)
    arm += (reach - arm) * smooth(9)
    const pitch = Math.min(1.35, tilt + lift)
    const horizontal = arm * Math.cos(pitch)
    // Look just past the backpack so the red deck stays visible down a straight row.
    shoulder += ((pushing && !sailing ? 0.47 : 0) - shoulder) * smooth(9)
    const offset = horizontal * shoulder
    low.position.set(
      x + sx * horizontal + sz * offset,
      target + arm * Math.sin(pitch),
      z + sz * horizontal - sx * offset,
    )
    low.position.y = Math.max(low.position.y, ground(low.position.x, low.position.z) + 0.42)
    const aim = offset * Math.min(0.45, low.aspect * 0.23)
    low.lookAt(x + sz * aim, target, z - sx * aim)
    snap = false
    return low
  }
  return {
    update,
    resize,
    snapshot() {
      return { yaw, tilt, distance, overhead }
    },
    restore(view) {
      yaw = azimuth = view.yaw
      tilt = view.tilt
      distance = view.distance
      overhead = view.overhead
      look = null
      snap = true
    },
    get heading() {
      return overhead && !steering ? 0 : azimuth
    },
    setSteering(enabled) {
      if (enabled && !steering && overhead) yaw = azimuth = 0
      steering = enabled
    },
    get steering() {
      return steering
    },
    get facing() {
      return Math.PI - yaw
    },
    walkInput(dx, dz, dt) {
      if (!steering) return rotateInput(dx, dz, this.heading)
      const turn = axis(dx)
      yaw += turn * (0.6 + 0.4 * Math.abs(turn)) * dt * 2.2
      // Follow the actual heading even while the camera is catching up.
      return rotateInput(0, axis(dz), yaw)
    },
    get overview() {
      return overhead
    },
    toggle() {
      overhead = !overhead
      look = null
      snap = true
      return overhead
    },
    turn(v) {
      if (!overhead || steering) yaw += v
    },
    face(angle, elevation = 0.018) {
      yaw = angle
      tilt = elevation
      distance = 5.05
      snap = true
    },
    zoom(delta) {
      distance = T.MathUtils.clamp(distance * Math.exp(delta * 0.001), 3.65, 8.5)
    },
    start(e) {
      look = { id: e.pointerId, x: e.clientX, y: e.clientY }
    },
    drag(e) {
      if (!look || e.pointerId !== look.id) return
      yaw += (e.clientX - look.x) * 0.005
      tilt = T.MathUtils.clamp(tilt + (e.clientY - look.y) * 0.004, -0.105, 1.06)
      look.x = e.clientX
      look.y = e.clientY
    },
    end(id) {
      if (id === undefined || look?.id === id) look = null
    },
  }
}
