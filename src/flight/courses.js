import { peaks } from '../landmarks.js'
import { surface } from '../world.js'
import { trimSlope } from './glide.js'

// One row per gate: forward step, lateral offset from launch bearing,
// vertical offset from the trim glide path. The last row is the finish.
// Time limits are independent of the distance flown between ring centres.
const plans = [
  {
    id: 'haar',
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
    level: 'Middels',
    bearing: -148,
    radius: 5.6,
    seconds: 18,
    revision: 2,
    line: [
      [27, -2, 0],
      [26, -17, 0],
      [28, -21, -7],
      [27, -5, -1],
      [27, 13, -3],
      [24, 14, -7],
      [26, -2, -1],
      [33, -15, -7],
      [25, -3, -3],
    ],
  },
  {
    id: 'havren',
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
      [31, -10, -9],
      [28, -16, -1],
      [37, 14, -2],
      [26, 27, -9],
      [31, 14, -3],
      [24, -11, -3],
    ],
  },
  {
    id: 'hermann',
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
      [35, 26, -7],
      [26, 25, -11],
      [39, -7, -6],
      [30, -25, -7],
    ],
  },
]
export const defaults = { coins: 5, bonus: 3, timeAdjust: 0 }
export const courses = plans.map(({ id, level, bearing, radius, line, seconds, revision }) => {
  const peak = peaks.find((p) => p.id === id)
  const [x, z] = peak.point,
    yaw = (bearing * Math.PI) / 180
  const start = { x, y: surface(x, z) + 3.6, z, yaw }
  const dx = Math.sin(yaw),
    dz = -Math.cos(yaw)
  let dist = 0,
    along = 0
  const gates = line.map(([step, across, height], i) => {
    along += step
    dist += Math.hypot(step, across - (line[i - 1]?.[1] ?? 0))
    const end = i === line.length - 1
    return {
      x: x + along * dx - across * dz,
      z: z + along * dz + across * dx,
      y: start.y + trimSlope * dist + height,
      radius: end ? 9 : radius,
      yaw,
      end,
    }
  })
  // Keep the old scores on disk. Only compare times for the same geometry.
  const recordKey = revision === 1 ? id : id + '-v' + revision
  return { peak, level, start, gates, rings: gates.length - 1, seconds, dist, recordKey }
})
