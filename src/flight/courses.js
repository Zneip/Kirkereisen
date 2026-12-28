import { peaks } from '../landmarks.js'
import { surface } from '../world.js'
import { trimSlope } from './glide.js'

// One row per gate: forward step, lateral offset from launch bearing,
// vertical offset from the trim glide path. The last row is the finish.
// Time limits are independent of the distance flown between ring centres.
const plans = [
  {
    id: 'haar',
    finishBonus: 2,
    level: 'Lett',
    bearing: -12,
    radius: 6.3,
    seconds: 22,
    revision: 1,
    line: [0, 2, 9, 11, 5, -8, -10, -2, 3].map((across, i) => [
      32,
      across,
      i ? 0.85 * Math.sin(i * 1.3) - i * 0.12 : 0,
    ]),
  },
  {
    id: 'haervola',
    finishBonus: 4,
    level: 'Middels',
    bearing: -148,
    radius: 5.6,
    seconds: 18,
    revision: 2,
    line: [
      [27, -2, 0],
      [25, -17, 0],
      [29, -21, -7],
      [27, -5, -1],
      [27, 13, -3],
      [24, 14, -7],
      [26, -2, -1],
      [33, -15, -7],
      [25, -4, -3],
    ],
  },
  {
    id: 'havren',
    finishBonus: 4,
    level: 'Middels',
    bearing: -26,
    radius: 5.3,
    seconds: 23,
    revision: 2,
    line: [
      [37, 0, 1],
      [24, 19, -7],
      [32, 30, -1],
      [33, 11, -3],
      [33, -10, -9],
      [26, -16, -1],
      [36, 13, -2],
      [28, 27, -9],
      [30, 14, -3],
      [24, -11, -2],
    ],
  },
  {
    id: 'hermann',
    finishBonus: 8,
    level: 'Krevende',
    bearing: -13,
    radius: 4.9,
    seconds: 27,
    revision: 2,
    line: [
      [33, -4, 0],
      [33, -25, -9],
      [33, -34, -1],
      [33, -12, -4],
      [33, 15, -9],
      [33, 11, -3],
      [34, -7, -6],
      [32, -22, -10],
      [33, -2, -5],
      [37, 27, -7],
      [24, 25, -11],
      [39, -7, -5],
      [30, -26, -7],
    ],
  },
]
export const defaults = { coins: 1, bonus: 3, timeAdjust: 0 }
export const payout = (course, hits, coins = defaults.coins) => hits * coins + course.finishBonus
export const courses = plans.map(({ id, finishBonus, level, bearing, radius, line, seconds, revision }) => {
  const peak = peaks.find((p) => p.id === id)
  const [x, z] = peak.point,
    yaw = (bearing * Math.PI) / 180
  const summit = { x, y: surface(x, z), z, yaw }
  const dx = Math.sin(yaw),
    dz = -Math.cos(yaw)
  // Distances along the bearing, measured from the surveyed summit. Keep
  // the first plank on the ridge and extend the lip out over the drop.
  const [foot, length, side, sockSide] = {
    haar: [0.3, 10.8, -1.25, -1],
    haervola: [1.2, 12.3, 0, 1],
    havren: [0.65, 10.2, 0.2, 1],
    hermann: [2.05, 9.6, 0, -1],
  }[id]
  const ramp = { length, sockSide, entrance: summit.y + 0.09, slope: 0.035 }
  const start = {
    x: x + dx * (foot + length) - dz * side,
    z: z + dz * (foot + length) + dx * side,
    y: ramp.entrance - length * ramp.slope + 0.83,
    yaw,
    speed: 14.2,
  }
  let dist = 0,
    along = 0
  const gates = line.map(([step, across, height], i) => {
    along += step
    dist += Math.hypot(step, across - (line[i - 1]?.[1] ?? 0))
    const end = i === line.length - 1
    return {
      x: x + along * dx - across * dz,
      z: z + along * dz + across * dx,
      y: summit.y + 3.6 + trimSlope * dist + height,
      radius: end ? 9 : radius,
      yaw,
      end,
    }
  })
  // A gate is fixed perpendicular to the incoming 3D segment. Its local
  // axes are shared by the rendered mesh, sight and swept collision test.
  let last = start
  for (const g of gates) {
    const dx = g.x - last.x,
      dy = g.y - last.y,
      dz = g.z - last.z
    g.yaw = Math.atan2(dx, -dz)
    g.pitch = Math.atan2(dy, Math.hypot(dx, dz))
    const sin = Math.sin(g.yaw),
      cos = Math.cos(g.yaw)
    const rise = Math.sin(g.pitch),
      run = Math.cos(g.pitch)
    g.normal = { x: sin * run, y: rise, z: -cos * run }
    g.right = { x: cos, y: 0, z: sin }
    g.up = { x: -sin * rise, y: run, z: cos * rise }
    last = g
  }
  // Keep the old scores on disk. Only compare times for the same geometry.
  const recordKey = revision === 1 ? id : id + '-v' + revision
  return {
    peak,
    level,
    finishBonus,
    summit,
    ramp,
    start,
    gates,
    rings: gates.length - 1,
    seconds,
    dist,
    recordKey,
    // A revised course gets its own column. Never mix different layouts.
    scoreField: 'fly' + recordKey.replace('-', ''),
  }
})
