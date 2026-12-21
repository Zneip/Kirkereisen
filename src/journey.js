import reaches from './elver.json' with { type: 'json' }
import { falls } from './verdalen.js'
import { factories, peaks } from './landmarks.js'
import { roadMesh, roads, distance, speed, terrain, sailing, sites, near, towns } from './world.js'

const trail = roads[0]
const remaining = [0]
for (let i = trail.length - 2; i >= 0; i--)
  remaining.unshift(remaining[0] + distance(trail[i], trail[i + 1]))
export const trailStart = trail[0]
export const trailhead = sites.find((s) => s.id === 'tautra-ruin')
export const trailDuration = remaining[0] / speed

// Larger areas between the towns, plus lake centres from the local N50 layer.
const districts = [
  ['Tautra', -861, 405, 29],
  ['Tautramoloen', -827, 414, 24],
  ['Frosta', -695, 409, 135],
  ['Hammervatnet', -370, 336, 69],
  ['Nesvatnet', -266, 255, 35],
  ['Hoklingen', -213, 328, 82],
  ['Movatnet', -99, 339, 52],
  ['Markabygda', -43, 300, 42],
  ...peaks.map((p) => [p.name, ...p.point, p.id === 'haar' ? 59 : 21]),
  ...factories.map((s) => [s.name, s.x, s.z, 16]),
  ['Ytterøy', -178, -169, 95],
  ['Alstadhaug', -91, 54, 38],
  ['Eidsbotn', -36, 34, 32],
  ['Munkeby', 109, 47, 40],
  ['Okkenhaug', 190, 57, 42],
  ['Vinne', 290, -59, 40],
  ['Stiklestad', 334, -126, 38],
  ['Skjækerfossen', ...falls, 17],
  ['Verdalselva', 437, -54, 98],
  ['Veresvatnet', 1315, -57, 92],
  ['Sul', 869, 266, 33], ['Sandvika', 1166, 320, 32], ['Svenskegrensa', 1243, 222, 20],
  ...towns.map(([name, x, z]) => [name, x, z, 37]),
]
export function district([x, z]) {
  let name = '',
    best = Infinity
  for (const [label, a, b, r] of districts) {
    const d = (x - a) ** 2 + (z - b) ** 2
    if (d < r * r && d < best) {
      name = label
      best = d
    }
  }
  return name
}

// Guide to the next bend and catch up if the walker cuts a corner.
export function hike(saved = 1) {
  let index = Number.isInteger(saved) && saved >= 1 && saved < trail.length ? saved : 1
  const step = (pos) => {
    for (let next = index + 1; next < Math.min(index + 9, trail.length); next++) {
      const [x, z] = trail[next - 1],
        dx = trail[next][0] - x,
        dz = trail[next][1] - z
      const a = pos[0] - x,
        b = pos[1] - z
      const t = (a * dx + b * dz) / (dx * dx + dz * dz)
      if (t >= 0 && t <= 1 && Math.hypot(a - t * dx, b - t * dz) < 1.75) {
        index = next
        break
      }
    }
    while (index < trail.length - 1 && distance(pos, trail[index]) < 2.2) index++
    const left = remaining[index] + distance(pos, trail[index])
    if (
      index === trail.length - 1 &&
      near(
        pos,
        sites.find((s) => s.id === 'vera'),
      )
    )
      return null
    const seconds = Math.ceil(left / speed)
    return {
      point: trail[index],
      label: 'Vera · ' + Math.floor(seconds / 60) + ' min ' + (seconds % 60) + ' s',
    }
  }
  step.index = () => index
  return step
}

export function terrainMap() {
  const { w, h, x0, z0, map } = terrain
  const ribbons = (main, color, width) =>
    roadMesh.strips
      .filter((r) => r.main === main)
      .map((r) => line(r.path, color, width))
      .join('')
  const line = (road, stroke, width, dash = '') =>
    `<polyline fill="none" stroke="${stroke}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" stroke-width="${width}" stroke-dasharray="${dash}" points="${road.map((p) => p.join(',')).join(' ')}"/>`
  return (
    `<image href="data:image/png;base64,${map}" x="${x0}" y="${z0}" width="${2 * (w - 1)}" height="${2 * (h - 1)}"/>` +
    reaches.paths.map(p => line(p, '#68bcd1', 1.45)).join('') +
    ribbons(false, '#fff8d9', 2.4) +
    ribbons(true, '#95683e', 5) +
    ribbons(true, '#ffdb75', 3) +
    line(sailing, '#125268', 2.2, '5 5')
  )
}
