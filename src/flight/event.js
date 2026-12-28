import { surface, zone } from '../world.js'
import { clamp, glideStep, launch } from './glide.js'
import { defaults, payout } from './courses.js'

export const limits = { coins: [0, 25], bonus: [0, 10], timeAdjust: [-15, 45] }
export function tuning(raw) {
  const out = {}
  for (const [key, [low, high]] of Object.entries(limits))
    out[key] = Number.isInteger(raw?.[key]) ? clamp(raw[key], low, high) : defaults[key]
  return out
}
const step = 1 / 120
// Crown radius tapers towards the top. The unmodified world grid also
// stores cut and hidden trees, which must not block a flight.
export function inTree(blocked, s) {
  for (const item of blocked.at(s.x, s.z)) {
    if (!item.tree || item.cut || item.retired) continue
    const [x, z, r, h, canopy] = item
    const d = (s.x - x) ** 2 + (s.z - z) ** 2
    if (d > (canopy + 0.28) ** 2) continue
    const height = s.y - surface(x, z)
    if (height < h && d < (0.28 + Math.max(r, canopy * Math.min(1, 2 * (1 - height / h)))) ** 2) return true
  }
  return false
}
export function race(course, settings, report = () => {}, blocked, practice = false) {
  const config = tuning(settings)
  const { gates } = course
  const s = launch(course)
  const stats = {
    free: false,
    practice,
    next: 0,
    hits: 0,
    coins: 0,
    elapsed: 0,
    status: 'flying',
    left: course.seconds + config.timeAdjust,
    clearance: s.y - surface(s.x, s.z),
  }
  let remainder = 0
  const end = (status) => {
    if (stats.status !== 'flying') return
    stats.status = status
    if (status === 'finish' && !practice) stats.coins = payout(course, stats.hits, config.coins)
    report(status, stats)
  }
  function tick(dt, side, pull) {
    const g = gates[stats.next]
    const x = s.x,
      z = s.z,
      y = s.y
    glideStep(s, side, pull, dt)
    stats.elapsed += dt
    if (!stats.free) stats.left -= dt
    stats.clearance = s.y - surface(s.x, s.z)
    if (!Number.isFinite(stats.clearance) || zone(s.x, s.z) === 4) return end('outside')
    if (stats.clearance <= 0.72) return end('ground')
    if (stats.clearance < 10) {
      if (blocked && inTree(blocked, s)) return end('tree')
      for (const side of [-1, 1]) {
        const x = s.x + side * 4 * Math.cos(s.yaw) * Math.cos(s.bank)
        const z = s.z + side * 4 * Math.sin(s.yaw) * Math.cos(s.bank)
        if (s.y + 1 - side * 4 * Math.sin(s.bank) < surface(x, z)) return end('ground')
      }
    }
    if (stats.free) return
    // Intersect the swept pilot path with the gate plane. The heading of the
    // plane is fixed by the course. A reverse crossing never pays twice.
    const n = g.normal
    const before = (x - g.x) * n.x + (y - g.y) * n.y + (z - g.z) * n.z
    const after = (s.x - g.x) * n.x + (s.y - g.y) * n.y + (s.z - g.z) * n.z
    // A very wide miss can put the pilot beyond the following tilted plane.
    if (before >= 0) {
      if (stats.left <= 0) return end('timeout')
      if (g.end) return end('wide')
      stats.next++
      report('miss', stats)
      return
    }
    if (after >= 0) {
      const t = -before / (after - before)
      if (stats.left + (1 - t) * dt < 0) return end('timeout')
      const rx = x + (s.x - x) * t - g.x,
        ry = y + (s.y - y) * t - g.y,
        rz = z + (s.z - z) * t - g.z
      const horizontal = rx * g.right.x + rz * g.right.z
      const vertical = rx * g.up.x + ry * g.up.y + rz * g.up.z
      if (g.end) {
        stats.elapsed -= (1 - t) * dt
        stats.left += (1 - t) * dt
        return end(
          Math.abs(horizontal) <= g.radius && Math.abs(vertical) <= g.radius * 0.84 ? 'finish' : 'wide',
        )
      }
      stats.next++
      if (Math.hypot(horizontal, vertical) <= g.radius) {
        stats.hits++
        stats.left += config.bonus
        report('ring', stats)
      } else report('miss', stats)
    }
    if (stats.left <= 0) end('timeout')
  }
  function advance(seconds, side, pull) {
    remainder += seconds
    while (remainder + 1e-10 >= step && stats.status === 'flying') {
      tick(step, side, pull)
      remainder -= step
    }
  }
  // Continue with exactly the velocity, pitch, bank and height at the gate.
  // Leave the course clock and rewards untouched from here on.
  function flyFree() {
    if (stats.free || (stats.status !== 'finish' && !(stats.status === 'flying' && stats.elapsed === 0)))
      return false
    remainder = 0
    stats.free = true
    stats.status = 'flying'
    return true
  }
  return { stats, s, advance, config, flyFree }
}
