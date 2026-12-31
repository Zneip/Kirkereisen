import * as T from 'three'
import { bake, box, part } from '../kayak/model.js'
import { surface } from '../world.js'
import { base, harbors, jettyAt } from './harbors.js'

const atHeight = (p, u) =>
  -0.05 + (surface(p.x, p.z) + 0.14) * Math.max(0, 1 - Math.max(0, u) / (p.length - 1))

export function pierDeck(x, z) {
  const p = jettyAt(x, z)
  return p ? atHeight(p, (x - p.x) * p.dx + (z - p.z) * p.dz) : -Infinity
}

// The inclined gangway follows shore height. One baked mesh per landing.
function pier(p, i) {
  const g = new T.Group()
  const timber = 0x71482f, cream = 0xfff5d5, blue = 0x0b4054, orange = 0xff5824
  const end = p.length, boards = Math.ceil((end + 0.3) / 0.25), size = (end + 0.3) / boards
  for (let j = 0; j < boards; j++) {
    const z = (j + 0.5) * size - 0.3
    const plank = box(g, [0xe3aa66, 0xd59a5d, 0xeab877][j % 3], 0, atHeight(p, z) - 0.09, z,
      z > end - 1.1 ? 2.65 : 1.98, 0.18, size - 0.012)
    plank.rotation.x = Math.atan((atHeight(p,z - size / 2) - atHeight(p,z + size / 2)) / size)
  }
  for (const s of [-1, 1]) {
    for (const z of [0.18, end - 1.16, end - 0.22]) {
      const x = s * (z > end - 0.5 ? 1.14 : 0.92), top = atHeight(p, z) + 0.38
      box(g, timber, x, top - 1.05, z, 0.19, 2.1, 0.19)
      box(g, cream, x, top, z, 0.21, 0.11, 0.21)
    }
    box(g, timber, s * 0.71, -0.31, end - 0.57, 0.2, 0.24, 1.26)
    box(g, blue, s * 0.83, -0.26, end, 0.45, 0.29, 0.19)
  }
  const z = end - 0.35
  box(g, cream, -1.16, 1.85, z, 0.083, 3.9, 0.083)
  box(g, [0x058590, 0xe44d2c, 0x2862b1][i % 3], -0.46, 3.22, z, 1.43, 0.88, 0.055)
  box(g, cream, -0.57, 3.22, z, 0.19, 0.88, 0.07)
  box(g, cream, -0.46, 3.22, z, 1.43, 0.18, 0.07)
  box(g, blue, -1.16, 3.89, z, 0.26, 0.16, 0.26)
  box(g, 0xffc848, -1.16, 4.1, z, 0.22, 0.3, 0.22)
  box(g, blue, -1.16, 4.3, z, 0.28, 0.1, 0.28)
  const ring = part(g, new T.TorusGeometry(0.37, 0.094, 7, 24), orange, -1.16, 0.92, z + 0.15)
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI / 2
    const stripe = box(g, cream, ring.position.x + 0.37 * Math.cos(a), 0.92 + 0.37 * Math.sin(a), z + 0.15, 0.2, 0.13, 0.2)
    stripe.rotation.z = a
  }
  const mesh = bake(g)
  mesh.rotation.y = Math.atan2(p.dx, p.dz)
  mesh.position.set(p.x, 0, p.z)
  mesh.receiveShadow = mesh.castShadow = true
  return mesh
}

export function jetties(scene, template) {
  const models = harbors.map(p => {
    const boat = template.clone()
    boat.position.set(p.berth[0], -0.54, p.berth[1])
    boat.rotation.set(0, -Math.PI - p.angle, 0, 'YXZ')
    boat.visible = false
    scene.add(boat)
    return { p, boat, dock: null }
  })
  return (x, z, t, ashore, enabled) => {
    for (let i = 0; i < models.length; i++) {
      const m = models[i], { p, boat } = m
      const near = Math.hypot(p.x - x, p.z - z) < 155
      if (near && enabled && !m.dock) {
        m.dock = pier(p, i)
        scene.add(m.dock)
      }
      if (m.dock) m.dock.visible = near && enabled
      boat.visible = near && ashore && (enabled || p === base)
      if (!boat.visible) continue
      const phase = t * 2.6 + i
      boat.position.y = -0.54 + 0.047 * Math.sin(phase)
      boat.rotation.x = 0.035 * Math.sin(phase + 1)
      boat.rotation.z = 0.024 * Math.sin(t * 1.73 + i)
    }
  }
}
