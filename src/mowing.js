import * as T from 'three'
import { lawnCenter } from './lawn.js'
import { surface } from './world.js'

// Measure from the walker's feet to the deck centre. The handle is tilted on slopes.
export function deckReach(x, z, yaw) {
  const rear = 0.8 * 1.65
  const flat = rear + 0.43
  const rise = surface(x + Math.sin(yaw) * flat, z + Math.cos(yaw) * flat) - surface(x, z)
  const grade = T.MathUtils.clamp(Math.atan2(rise, flat), -0.32, 0.32)
  return { grade, reach: 0.43 + rear * Math.cos(grade) + 1.441 * 0.8 * Math.sin(grade) }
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
