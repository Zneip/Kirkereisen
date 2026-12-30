import { CatmullRomCurve3, Vector3 } from 'three'
import line from '../verdalselva.json' with { type: 'json' }
import { roadMesh } from '../world.js'
import { shoreDistance } from '../hydrology.js'
import { waterHeight } from '../water.js'

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
// At each span the underside follows the local water plane. The road has a
// 24 cm fascia. Blend only the approaches back into the existing road.
export const crossings = [
  { x: 343, z: -99, s: 294.5, water: 0.717, grade: 0 },
  { x: 228.5, z: -114.5, s: 439.7, water: 0.505, grade: 0.016 },
]
const smooth = (t) => t * t * (3 - 2 * t)
export const headroom = 1.26
export function spanWeight(x, z) {
  const c = crossings[x > 280 ? 0 : 1]
  return smooth(clamp((11 - Math.hypot(x - c.x, z - c.z)) / 5, 0, 1))
}
export function deckLevel(p) {
  const c = crossings[p.x > 280 ? 0 : 1]
  const underside = c.water + c.grade * (p.x - c.x) + headroom
  return p.y + (underside + 0.24 - p.y) * spanWeight(p.x, p.z)
}
export function underBridge(s, camera = false) {
  const distance = Math.min(...crossings.map((c) => Math.abs(s - c.s - (camera ? 2 : 0))))
  const fade = camera ? 8 : 3
  return smooth(clamp(1 - (distance - (camera ? 6 : 5)) / fade, 0, 1))
}

// Keep the walking mesh, bridge colliders and fishing spots in the main game intact.
export function raceRoads() {
  const raised = (p) => ({ ...p, y: deckLevel(p) })
  const nearby = (p) => p.x > 85 && p.x < 686 && p.z > -262 && p.z < 77
  return {
    underside: true,
    strips: roadMesh.strips
      .filter((s) => s.rows.some(nearby))
      .map((s) => ({
        ...s,
        rows: s.rows.map((p) => ({
          ...raised(p),
          left: raised(p.left),
          right: raised(p.right),
          bridge:
            p.bridge ||
            spanWeight(p.x, p.z) > 0.07 ||
            [p.left, p.right].some((q) => shoreDistance(q.x, q.z) > -0.28),
        })),
      })),
    joins: roadMesh.joins
      .filter((s) => nearby(s.center))
      .map((s) => ({
        center: raised(s.center),
        rim: s.rim.map(raised),
      })),
  }
}

// Smoothed survey points from the widest connected channel of Verdalselva.
// Race distance follows the bends. Offsets are positive to the paddler's right.
const curve = new CatmullRomCurve3(line.map(([x, z]) => new Vector3(x, 0, z)))
curve.arcLengthDivisions = line.length * 16
export const length = curve.getLength()
export const finish = Math.floor(length) - 6
const count = Math.ceil(length * 8)
export const step = length / count
const samples = curve.getSpacedPoints(count)

export function navigable(x, z) {
  return shoreDistance(x, z) > 0 && (!Number.isFinite(roadMesh.deck(x, z)) || spanWeight(x, z) === 1)
}
function frame(p, i) {
  const a = samples[Math.max(0, i - 5)],
    b = samples[Math.min(count, i + 5)]
  const l = Math.hypot(b.x - a.x, b.z - a.z)
  const dx = (b.x - a.x) / l,
    dz = (b.z - a.z) / l
  const { x, z } = p
  function room(side) {
    let u = 0
    while (u < 5.6 && navigable(x - side * u * dz, z + side * u * dx)) u += 0.08
    return u - 0.08
  }
  return { x, z, dx, dz, left: room(-1), right: room(1) }
}
let frames
function limit(i, side) {
  // Keep room for the bow, stern and lean even where a road skirts the bank.
  let w = 4
  for (let j = Math.max(i - 11, 0); j <= Math.min(count, i + 11); j++) w = Math.min(w, frames[j][side])
  return Math.max(0, w - 0.79)
}
// Walking past the kayak should not survey both banks of the entire river.
function survey() {
  frames = samples.map(frame)
  frames.forEach((p, i) => {
    p.min = -limit(i, 'left')
    p.max = limit(i, 'right')
  })
}
export function at(s, offset = 0) {
  if (!frames) survey()
  const u = clamp(s / step, 0, count)
  const a = frames[Math.floor(u)],
    b = frames[Math.ceil(u)]
  const f = u % 1
  const mix = (key) => a[key] + (b[key] - a[key]) * f
  const dx = mix('dx'),
    dz = mix('dz')
  return {
    x: mix('x') - dz * offset,
    z: mix('z') + dx * offset,
    dx,
    dz,
    min: mix('min'),
    max: mix('max'),
    left: mix('left'),
    right: mix('right'),
  }
}
export function onWater(s, offset = 0) {
  const p = at(s, offset)
  return { ...p, y: waterHeight(p.x, p.z) }
}
