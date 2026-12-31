import { shoreDistance, waterKind } from '../hydrology.js'
import { atFerry, roadMesh } from '../world.js'
import { cycleSeconds } from '../daylight.js'
import { base } from './harbors.js'

// Coordinates on the same fjord as the ferry. x is east, z is south.
// Start and finish outside the harbour, away from the ferry ramp.
export const berth = base.berth
export const dock = [base.x, base.z]
export const nearYacht = ([x, z]) => Math.hypot(x - berth[0], z - berth[1]) < 4.6
export const course = [
  [-142, -128],
  [-98, -131],
  [-54, -172],
  [-64, -222],
  [-130, -226],
  [-192, -191],
  [-252, -179],
  [-301, -182],
  [-329, -131],
  [-350, -75],
  [-375, -24],
  [-349, 10],
  [-292, -10],
  [-238, -48],
  [-192, -90],
]
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
export const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const leg = (i) => {
  const [x, z] = course[i]
  const [a, b] = course[(i + 1) % course.length]
  return Math.atan2(b - z, a - x)
}
export const gates = course.map(([x, z], i) => {
  const incoming = leg((i + course.length - 1) % course.length)
  const angle = incoming + wrap(leg(i) - incoming) / 2
  return { x, z, dx: Math.cos(angle), dz: Math.sin(angle), radius: 8.5 }
})
export const step = 1 / 60
export const names = ['Du', 'Bris', 'Svale']
export const target = (boat) => gates[boat.passed % gates.length]
export const range = (b) => Math.hypot(target(b).x - b.x, target(b).z - b.z)
export const bearing = (b) => Math.atan2(target(b).z - b.z, target(b).x - b.x)
export const finished = (b) => b.passed > gates.length
export function openWater(x, z) {
  return (
    x > -421 &&
    x < -22 &&
    z > -255 &&
    z < 47 &&
    clearSea(x, z)
  )
}
export function clearSea(x, z) {
  return (
    waterKind(x, z) === 1 &&
    shoreDistance(x, z) > 2.56 &&
    !Number.isFinite(roadMesh.deck(x, z)) &&
    !atFerry(x, z, 2.6)
  )
}

export function launch(id = 0, startTime = 0) {
  const lane = [0, -4.6, 4.6][id]
  const g = gates[0]
  return {
    id,
    startTime,
    x: g.x - g.dz * lane,
    z: g.z + g.dx * lane,
    angle: leg(0),
    speed: 0,
    turn: 0,
    heel: 0,
    boom: 0,
    sail: 32,
    auto: id !== 0,
    usedAuto: false,
    autoNoticeUntil: 0,
    passed: 1,
    seconds: 0,
    grounded: 0,
    hits: 0,
  }
}

// The sea breeze builds in the afternoon. Local gusts, the western
// sound and the lee of the island reward learning the course.
export function windAt(x, z, t, startTime = 0) {
  const day = ((startTime + t - 480) * 2 * Math.PI) / cycleSeconds
  const gust = Math.sin(t * 0.37 + x * 0.073 + z * 0.04)
  const sound = Math.exp(-(((x + 345) / 36) ** 2 + ((z + 85) / 72) ** 2))
  const lee = Math.exp(-(((x + 189) / 49) ** 2 + ((z + 184) / 21) ** 2))
  return {
    from: 0.76 + 0.08 * Math.sin(day) + 0.24 * Math.sin(t * 0.083) + 0.12 * Math.sin(z * 0.052 + t * 0.127),
    speed: 8.8 + 0.85 * Math.cos(day) + 1.18 * gust + 2.3 * sound - 2.2 * lee,
  }
}
export function trim(b) {
  const wind = windAt(b.x, b.z, b.seconds, b.startTime)
  const relative = wrap(wind.from - b.angle)
  // Combine the true wind with the headwind created by the yacht's motion.
  const apparent = Math.atan2(
    wind.speed * Math.sin(relative),
    wind.speed * Math.cos(relative) + 0.46 * b.speed,
  )
  const ideal = clamp(Math.abs(apparent) * 33 - 10, 8, 82)
  return { ...wind, relative, apparent, ideal }
}
export function restartLeg(b) {
  const g = gates[b.passed - 1]
  Object.assign(b, { x: g.x, z: g.z, angle: leg(b.passed - 1), speed: 0, turn: 0, heel: 0, grounded: 0 })
}
export function pilot(b) {
  const g = target(b)
  const side = [0, -3.3, 3.3][b.id]
  const aim = Math.atan2(g.z + g.dx * side - b.z, g.x - g.dz * side - b.x)
  return clamp(1.7 * wrap(aim - b.angle) - b.turn * 0.2, -1, 1)
}

// Both modes use exactly the same rudder, wind, trim and inertia.
export function driveBoat(b, steer, adjust) {
  b.seconds += step
  const { speed, relative, apparent, ideal } = trim(b)
  const windAngle = Math.abs(relative)
  if (adjust) b.auto = false
  b.sail = b.auto ? ideal : clamp(b.sail + adjust * 46 * step, 8, 82)
  // The automatic sheet is forgiving. Accurate manual trimming wins a little speed.
  const efficiency = b.auto ? 0.92 : 1 - 0.6 * Math.min(1, Math.abs(b.sail - ideal) / 48) ** 1.35
  const drive = clamp((windAngle - 0.27) / 0.64, 0, 1)
  const polar = 0.13 + drive * (0.66 + 0.35 * Math.sin(windAngle - 0.47))
  const power = speed * polar * efficiency * [1, 0.91, 0.81][b.id]
  const side = -Math.sign(Math.sin(apparent))
  const ease = (rate) => 1 - Math.exp(-step * rate)
  b.boom += ((side * b.sail * Math.PI) / 180 - b.boom) * ease(3.6)
  b.heel += (side * Math.sin(windAngle) * power * 0.034 - b.heel) * ease(3)
  b.turn += (clamp(steer, -1, 1) * (1.4 - 0.038 * b.speed) - b.turn) * ease(6.5)
  b.angle = wrap(b.angle + b.turn * step)
  b.speed += (power * (1 - 0.14 * Math.abs(b.turn)) - b.speed) * ease(0.77)
  const dist = b.speed * step
  return [b.x + Math.cos(b.angle) * dist, b.z + Math.sin(b.angle) * dist]
}
export function advance(b, steer, adjust = 0) {
  if (finished(b)) return
  const [x, z] = driveBoat(b, steer, adjust)
  if (!openWater(x, z)) {
    if (!b.grounded) b.hits++
    b.grounded += step
    b.speed *= 0.68
    if (b.grounded > 1.5) restartLeg(b)
    return
  }
  b.grounded = 0
  const g = target(b)
  const before = (b.x - g.x) * g.dx + (b.z - g.z) * g.dz
  b.x = x
  b.z = z
  const along = (x - g.x) * g.dx + (z - g.z) * g.dz
  const across = (z - g.z) * g.dx - (x - g.x) * g.dz
  if (before * along <= 0 && Math.abs(across) < g.radius) b.passed++
}
export function place(boats) {
  const [me] = boats
  return (
    1 +
    boats.slice(1).filter((b) => {
      if (b.passed !== me.passed) return b.passed > me.passed
      return finished(b) ? b.seconds < me.seconds : range(b) < range(me)
    }).length
  )
}
