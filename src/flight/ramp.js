import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface } from '../world.js'
import { courses } from './courses.js'

// Lateral and aft coordinates in world units, measured from the lip.
export function fromRamp(c, right, back) {
  const { x, z, yaw } = c.start
  return [x + right * Math.cos(yaw) - back * Math.sin(yaw), z + right * Math.sin(yaw) + back * Math.cos(yaw)]
}
export function trailStart(c) {
  return fromRamp(c, 0, c.ramp.length + (c.peak.id === 'hermann' ? 2.55 : 3))
}
export function onRamp(c, x, z) {
  const a = x - c.start.x,
    b = z - c.start.z
  const co = Math.cos(c.start.yaw),
    si = Math.sin(c.start.yaw)
  return [co * a + si * b, co * b - si * a]
}

const halfWidth = 1.55
// Called after each boulder has received its stable placement, before batching.
export function clearRamp(x, z, radius) {
  return courses.some((c) => {
    if (Math.abs(x - c.summit.x) > 22 || Math.abs(z - c.summit.z) > 22) return false
    const [r, b] = onRamp(c, x, z)
    return Math.abs(r) < halfWidth + radius + 0.32 && b > -radius && b < c.ramp.length + 0.5 + radius
  })
}
export const deckLevel = (c, b) => c.ramp.entrance - (c.ramp.length - b) * c.ramp.slope
export function rampHeight(c, x, z) {
  const [r, b] = onRamp(c, x, z)
  if (Math.abs(r) > halfWidth || b < -0.001 || b > c.ramp.length + 0.42) return -Infinity
  return b > c.ramp.length + 0.001 ? c.ramp.entrance - 0.16 : deckLevel(c, b)
}

// Approach from the mountain end. Stop just behind the control bar and
// avoid stepping off the sides or snapping up onto the deck from below.
export function canStep(c, pos, x, z) {
  const [r, b] = onRamp(c, x, z)
  const ahead = Math.abs(r) <= halfWidth && b >= 0 && b < c.ramp.length
  const [pr, pb] = onRamp(c, ...pos)
  const aboard = Math.abs(pr) <= halfWidth && pb >= 0 && pb < c.ramp.length
  if (!aboard && !ahead) return true
  if (!ahead) return b >= c.ramp.length
  if (!aboard && pb < c.ramp.length) return false
  return b >= 2.9 && Math.abs(r) < 1.27
}

export function supports(c) {
  const rowCount = Math.ceil(c.ramp.length / 2.5)
  return Array.from({ length: rowCount }, (_, i) => {
    const b = 0.62 + (i * (c.ramp.length - 1.65)) / (rowCount - 1)
    const level = deckLevel(c, b)
    const feet = [-1.23, 1.23].map((r) => ({ r, ground: surface(...fromRamp(c, r, b)) }))
    return { b, level, feet }
  })
}

export function launchRamp(c) {
  const group = new T.Group()
  group.name = 'Startrampe · ' + c.peak.name
  group.position.set(c.start.x, c.summit.y, c.start.z)
  group.rotation.y = -c.start.yaw
  const { length, slope, sockSide: side } = c.ramp
  const deck = (b) => deckLevel(c, b) - c.summit.y
  const parts = []
  const add = (shape, paint) => {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    const rgb = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    const col = new T.Color(paint)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, col.r, col.g, col.b)
    g.setAttribute('color', rgb)
    parts.push(g)
  }
  const box = (x, y, z, w, h, d, paint, turn = 0, pitch = 0) =>
    add(new T.BoxGeometry(w, h, d).rotateY(turn).rotateX(pitch).translate(x, y, z), paint)
  const beam = (a, b, w, paint) => {
    const dir = new T.Vector3().subVectors(b, a)
    const mid = a.clone().lerp(b, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
    add(new T.BoxGeometry(w, dir.length(), w).applyQuaternion(q).translate(mid.x, mid.y, mid.z), paint)
  }
  const dark = 0x633d29,
    oak = 0x945639,
    light = 0xbb7948,
    iron = 0x24494a,
    yellow = 0xffbb32
  const pitch = -Math.atan(slope)
  const boards = [0xe9b374, 0xda9957, 0xe3a260, 0xd18f50, 0xe6ad6c]
  const n = Math.round(length / 0.3)
  for (let i = 0; i < n; i++) {
    const b = ((i + 0.5) * length) / n
    box(0, deck(b) - 0.065, b, 3.24, 0.13, length / n - 0.008, boards[i % boards.length], 0, pitch)
  }
  // One low step blends the planking into the uneven crest.
  box(0, deck(length) - 0.39, length + 0.22, 3.14, 0.46, 0.45, light)
  const rows = supports(c)
  for (const [i, row] of rows.entries()) {
    const { b, feet } = row
    const top = deck(b) - 0.31
    box(0, top - 0.1, b, 3.35, 0.2, 0.26, oak, 0, pitch)
    const low = Math.max(...feet.map((f) => f.ground)) - c.summit.y
    for (const [j, { r, ground }] of feet.entries()) {
      const groundY = ground - c.summit.y
      const h = top - groundY
      if (h < 0.02) continue
      box(r, groundY + (h - 0.35) * 0.5, b, 0.265, h + 0.35, 0.265, oak)
      if (h > 0.56) {
        box(r, groundY - 0.12, b, 0.51, 0.65, 0.51, 0x827d70)
        box(r, groundY + 0.22, b, 0.3, 0.12, 0.3, iron)
        box(r, top - 0.16, b, 0.3, 0.13, 0.3, iron)
      }
      // The cross-braces sit on opposite faces of the post pairs.
      if (top - low > 1.08) {
        const z = b + Math.sign(r) * 0.18
        beam(new T.Vector3(r, low + 0.25, z), new T.Vector3(-r, top - 0.16, z), 0.144, light)
      }
      const prev = rows[i - 1]
      if (prev && h > 0.35) {
        const prevY = prev.feet[j].ground - c.summit.y
        const x = r + Math.sign(r) * 0.17
        beam(new T.Vector3(x, prevY + 0.24, prev.b), new T.Vector3(x, top - 0.1, b), 0.14, light)
        if (h > 1.25)
          beam(new T.Vector3(r, groundY + 0.22, b), new T.Vector3(r, deck(prev.b) - 0.43, prev.b), 0.13, dark)
      }
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * halfWidth
    for (const r of [1.23, 0.46])
      box(r * sign, deck(length / 2) - 0.24, length / 2, 0.185, 0.25, length, dark, 0, pitch)
    box(x, deck(length / 2) + 0.03, length / 2, 0.14, 0.21, length, iron, 0, pitch)
    for (let b = 0.26; b < length; b += 1.15) box(x, deck(b) + 0.04, b, 0.148, 0.21, 0.34, yellow, 0, pitch)
    // Low handrails along the approach, ending well behind the wing.
    const end = 4.35,
      span = length - end
    for (let i = 0; i <= 3; i++) {
      const b = end + (span * i) / 3
      box(x, deck(b) + 0.31, b, 0.13, 0.74, 0.13, oak)
      box(x, deck(b) + 0.69, b, 0.155, 0.095, 0.155, yellow)
    }
    for (const h of [0.34, 0.64])
      box(x, deck(end + span / 2) + h, end + span / 2, 0.107, 0.1, span, iron, 0, pitch)
    for (const b of [3.48, 4.32, length - 1.35, length - 0.51])
      box(sign * 0.29, deck(b) + 0.017, b, 0.17, 0.024, 0.81, 0xfff6d6, sign * 0.87, pitch)
  }
  box(0, deck(0) - 0.145, 0.04, 3.25, 0.285, 0.11, iron)
  for (let i = -3; i <= 3; i++) box(i * 0.44, deck(0) - 0.145, -0.023, 0.22, 0.26, 0.022, yellow)
  // Keep the wind indicator on the shoulder of the mountain.
  const x = side * 2.36,
    b = length - 0.53
  const base = surface(...fromRamp(c, x, b)) - c.summit.y
  box(x, base - 0.08, b, 0.42, 0.46, 0.42, 0x63615b)
  box(x, (base + 2.55) / 2, b, 0.076, 2.55 - base, 0.076, 0xeee6cc)
  box(x, 2.55, b, 0.145, 0.15, 0.145, yellow)
  const timber = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
  timber.receiveShadow = timber.castShadow = true
  const sock = new T.Group()
  sock.position.set(x, 2.49, b)
  for (let i = 0; i < 6; i++) {
    const part = new T.Mesh(
      new T.CylinderGeometry(0.21 - i * 0.022, 0.232 - i * 0.022, 0.29, 10, 1, true),
      new T.MeshLambertMaterial({ color: i % 2 ? 0xfff2cf : 0xf44015, side: T.DoubleSide }),
    )
    part.rotation.z = -Math.PI * 0.5
    part.position.x = 0.15 + i * 0.285
    sock.add(part)
  }
  group.add(timber, sock)
  function wind(t) {
    sock.rotation.set(
      0,
      (side === 1 ? 0 : Math.PI) - 0.32 + 0.12 * Math.sin(t * 1.7),
      -0.18 + 0.075 * Math.sin(t * 4),
      'YXZ',
    )
  }
  wind(0)
  return { group, wind }
}
