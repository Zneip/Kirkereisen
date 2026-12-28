import { peaks } from '../landmarks.js'
import { surface } from '../world.js'
import { scale, trimSpeed, trimSlope } from './glide.js'

// Each row follows a valley in the game terrain. Offsets are relative to the launch
// bearing. The last point is a finish gate, deliberately separate from rings.
const plans = [
  ['haar', 'Lett', -12, 32, 6.3, [0, 2, 9, 11, 5, -8, -10, -2, 3]],
  ['haervola', 'Middels', -147, 27, 5.6, [0, -4, -13, -15, -4, 8, 13, 8, -7]],
  [
    'havren',
    'Middels',
    -35,
    32,
    5.3,
    [0, 5, 17, 21, 10, -5, -11, -2, 12, 18],
    [0, 0, -2, -4, -4, -2, -1, -1, 0, 0],
  ],
  [
    'hermann',
    'Krevende',
    -26,
    34,
    4.9,
    [0, -6, -20, -22, -9, 8, 17, 12, -4, -17, -12, 4, 17],
    [0, 1, 1, -3, -5, -5, -4, -3, -5, -6, -4, -3, -3],
  ],
]
export const defaults = { coins: 5, bonus: 3, timeAdjust: 0 }
export const courses = plans.map(([id, level, bearing, spacing, radius, offsets, profile]) => {
  const peak = peaks.find((p) => p.id === id)
  const [x, z] = peak.point,
    yaw = (bearing * Math.PI) / 180
  const start = { x, y: surface(x, z) + 3.6, z, yaw }
  const dx = Math.sin(yaw),
    dz = -Math.cos(yaw)
  let dist = 0
  const gates = offsets.map((across, i) => {
    const along = (i + 1) * spacing
    dist += Math.hypot(spacing, across - (offsets[i - 1] ?? 0))
    const end = i === offsets.length - 1
    const y = start.y + trimSlope * dist + (profile?.[i] ?? 0) + (i ? 0.85 * Math.sin(i * 1.3) - i * 0.12 : 0)
    return {
      x: x + along * dx - across * dz,
      z: z + along * dz + across * dx,
      y,
      radius: end ? 9 : radius,
      yaw,
      end,
    }
  })
  const rings = gates.length - 1
  // Timed playtests: a shallow line on Hårskallen, two speed-building
  // descents on Hermannssnasa. Budget for two missed bonuses on each course.
  const margin = { haar: 3, hermann: -1, haervola: 4, havren: 2 }[id]
  const seconds =
    Math.ceil((dist * Math.hypot(1, trimSlope)) / (trimSpeed * scale)) - (rings - 2) * defaults.bonus + margin
  return { peak, level, start, gates, rings, seconds, dist }
})
