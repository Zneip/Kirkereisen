import * as T from 'three'
import { bjornCenter, lawnCenter, mowerSpeed, onLawn } from './lawn.js'
import { surface } from './world.js'

// Measure from the walker's feet to the deck centre. The handle is tilted on slopes.
export function deckReach(x, z, yaw) {
  const rear = 0.8 * 1.65
  const flat = rear + 0.43
  const rise = surface(x + Math.sin(yaw) * flat, z + Math.cos(yaw) * flat) - surface(x, z)
  const grade = T.MathUtils.clamp(Math.atan2(rise, flat), -0.32, 0.32)
  return { grade, reach: 0.43 + rear * Math.cos(grade) + 1.441 * 0.8 * Math.sin(grade) }
}

// The joystick drives the cutting deck. Walk around the handle in a corner,
// or pull the mower backwards when reversing instead of swinging it across the lawn.
export function mowStep(pos, root, side, forward, dt, free, facing = null) {
  const magnitude = Math.hypot(side, forward)
  if (magnitude < 0.12 && facing === null) return false
  const length = Math.min(1, magnitude)
  // Ignore small sideways drift on long straight passes.
  const snap = facing === null && (onLawn(pos, 2) || onLawn(pos, 2, bjornCenter)) ? 0.22 * magnitude : 0
  if (Math.abs(side) < snap) side = 0
  if (Math.abs(forward) < snap) forward = 0
  const travel = Math.atan2(side, forward)
  const initial = root.rotation.y
  const error = travel - initial
  const reverse = Math.cos(error) < -0.25
  const target = facing ?? (reverse ? travel + Math.PI : travel)
  const delta = Math.atan2(Math.sin(target - initial), Math.cos(target - initial))
  const turn = T.MathUtils.clamp(delta, -4.8 * dt, 4.8 * dt)
  const stride = mowerSpeed * dt * length
  const [x, z] = pos
  const { reach } = deckReach(x, z, initial)
  const dx = Math.sin(travel) * stride,
    dz = Math.cos(travel) * stride
  const angle = initial + turn
  const nx = x + dx + reach * (Math.sin(initial) - Math.sin(angle))
  const nz = z + dz + reach * (Math.cos(initial) - Math.cos(angle))
  if (free(nx, nz)) {
    root.rotation.y = angle
    pos[0] = nx
    pos[1] = nz
  } else {
    // Near a tree the walker can sidestep until there is room for a pivot.
    if (dx && free(x + dx, z)) pos[0] += dx
    if (dz && free(pos[0], z + dz)) pos[1] += dz
  }
  return magnitude > 0 && reverse
}

export function lawnCamera() {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 105)
  let wide = false,
    aspect = 1,
    snap = true
  const target = new T.Vector3()
  const aim = new T.Vector3()
  const half = 9.75
  return {
    get wide() {
      return wide
    },
    resize(ratio) {
      aspect = ratio
      camera.left = -half * aspect
      camera.right = half * aspect
      camera.top = half
      camera.bottom = -half
      camera.updateProjectionMatrix()
    },
    setWide(value) {
      wide = value
      snap = true
    },
    update([x, z], yaw, dt, center = lawnCenter) {
      // Park on the whole lawn and follow only on the approach from the chapel.
      const [cx, cz] = center,
        floor = surface(cx, cz)
      const u = x + 0.85 * Math.sin(yaw),
        v = z + 0.85 * Math.cos(yaw)
      const halfWidth = Math.max(6.2, half * aspect * 0.5)
      const a = u - T.MathUtils.clamp(u - cx, -halfWidth, halfWidth)
      const b = v - T.MathUtils.clamp(v - cz, -7.95, 7.95)
      aim.set(a, floor, b)
      target.lerp(aim, snap ? 1 : 1 - Math.exp(-dt * 9))
      snap = false
      camera.position.copy(target)
      camera.position.y += 32
      camera.position.z += 10
      camera.lookAt(target)
      return camera
    },
  }
}
