import * as T from 'three'
import { vegetation, variation } from '../vegetation.js'
import { ground, roadDistance, sites } from '../world.js'
import { shoreDistance } from '../hydrology.js'
import { at, finish, spanWeight } from './course.js'
import { bake, box, part } from './model.js'

const icons = sites.filter((s) => ['vuku', 'stiklestad', 'verdalsora'].includes(s.id))
function cabin(i) {
  const root = new T.Group()
  const wall = [0xc1462c, 0xf1bb58, 0xffefca][i]
  box(root, 0x787879, 0, 0.036, 0, 3.16, 1.1, 2.34)
  box(root, wall, 0, 1.24, 0, 3.18, 2.14, 2.35)
  const roof = part(root, new T.CylinderGeometry(1.56, 1.56, 3.26, 4, 1), wall, 0, 2.06, 0)
  roof.rotation.z = Math.PI / 2
  roof.scale.set(0.59, 1, 0.75)
  for (const side of [-1, 1]) {
    box(root, 0x334454, 0, 2.401, side * 0.704, 3.62, 0.161, 1.746).rotation.x = side * 0.66
    box(root, 0xfff6dd, 0, 1.83, side * 1.417, 3.66, 0.108, 0.138)
    for (const x of [-1.48, 1.48]) box(root, 0xfff3d6, x, 1.105, 1.19 * side, 0.141, 1.99, 0.097)
    for (const x of [-0.962, 0.962]) {
      box(root, 0xfff8dd, x, 1.329, side * 1.19, 0.714, 0.869, 0.07)
      box(root, 0x3a6877, x, 1.329, side * 1.21, 0.571, 0.694, 0.059)
      box(root, 0xfff3d4, x, 1.329, side * 1.242, 0.048, 0.751, 0.046)
    }
    box(root, 0x2a494a, 0, 0.959, 1.21 * side, 0.696, 1.57, 0.12)
    box(root, 0xfef4cc, 0, 1.781, 1.23 * side, 0.855, 0.119, 0.21)
  }
  box(root, 0x745852, -1, 2.84, 0.39, 0.341, 1.135, 0.343)
  return bake(root)
}
function foliage() {
  const make = vegetation(part)
  return [
    'spruce',
    'spruce',
    'tree',
    'tree',
    'tree',
    'shrub',
    'shrub',
    'shrub',
    'wildflowers',
    'wildflowers',
    'wildflowers',
  ].map((name, i) => {
    const g = new T.Group()
    make[name](g, [0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2][i])
    return bake(g)
  })
}

export function valley(scene, network, churches, chapel) {
  for (const site of icons) {
    const m = (site.id === 'verdalsora' ? chapel : churches.getObjectByName(site.id)).clone()
    m.position.set(site.x, ground(site.x, site.z), site.buildingZ)
    m.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true
    })
    scene.add(m)
  }
  const models = foliage()
  models.push(...[0, 1, 2].map(cabin))
  const stone = new T.Group()
  part(stone, new T.DodecahedronGeometry(1), 0x8b8982)
  models.push(bake(stone))
  const chunks = new Map(),
    pivot = new T.Object3D()
  function plant(id, x, y, z, angle, w, h = w, depth = w) {
    const key = id + ':' + Math.floor(x / 44) + ':' + Math.floor(z / 44)
    if (!chunks.has(key)) chunks.set(key, { model: models[id], poses: [] })
    pivot.position.set(x, y, z)
    pivot.scale.set(w, h, depth)
    pivot.rotation.y = angle
    pivot.updateMatrix()
    chunks.get(key).poses.push(pivot.matrix.clone())
  }
  const reserved = icons.map((s) => [s.x, s.z, 6])
  // Keep the start camera clear when rotating to a narrow screen.
  reserved.push([555.4, -35.65, 1.7])
  function clear(x, z, r) {
    return (
      roadDistance(x, z) > r + 1.6 &&
      shoreDistance(x, z) < -r &&
      reserved.every(([a, b, w]) => (x - a) ** 2 + (z - b) ** 2 > (r + w) ** 2)
    )
  }
  // Farmsteads face the river. Dense stands of spruce give way to the estuary.
  for (let i = 0; i < finish; i += 3.8) {
    const side = variation(i, 18) > 0.5 ? 1 : -1
    const { x, z, dx, dz } = at(i, side * (7 + variation(i, 43) * 14))
    if (!clear(x, z, 2.8) || (i < 330 && variation(x, z) < 0.64)) continue
    reserved.push([x, z, 3])
    plant(
      11 + Math.floor(variation(i, 26) * 3),
      x,
      ground(x, z),
      z,
      Math.atan2(dz * side, -dx * side),
      0.78 + variation(x, z) * 0.47,
    )
  }
  for (let x = 158; x < 619; x += 2.74)
    for (let z = -206; z < 28; z += 2.72) {
      const chance = variation(x, z)
      if (chance > (x < 298 ? 0.11 : 0.25) + 0.16 * Math.sin(x * 0.138 + z * 0.229)) continue
      const a = x + variation(z, x) * 2,
        b = z + variation(x, 3 * z) * 2
      if (!clear(a, b, 1.31)) continue
      const kind = variation(z * 2, x)
      plant(
        kind < 0.46 ? 0 : Math.floor(variation(x, z + 4) * 4) + 1,
        a,
        ground(a, b),
        b,
        variation(b, a) * 6,
        0.64 + variation(a, b) * 0.78,
      )
    }
  for (let s = 0; s < finish + 6; s += 0.41)
    for (const side of [-1, 1]) {
      const p = at(s),
        edge = side < 0 ? p.left : p.right
      const r = variation(s, side)
      const { x, z } = at(s, side * (edge + 0.25 + 2.64 * r * r))
      if (!clear(x, z, 0.035)) continue
      const k = variation(s, side * 3),
        y = ground(x, z)
      if (k < 0.24) {
        const scale = 0.163 + 0.43 * variation(z, x)
        plant(14, x, y - 0.07, z, 4 * r, scale, 0.72 * scale, 0.84 * scale)
      } else if (k < 0.468) plant(5 + Math.floor(r * 3), x, y, z, r * 6, 0.38 + 0.62 * r)
      else if (k < 0.712) plant(8 + Math.floor(r * 3), x, y, z, r * 6, 0.59 + 0.43 * r)
    }
  for (const { model, poses } of chunks.values()) {
    const m = new T.InstancedMesh(model.geometry, model.material, poses.length)
    m.castShadow = m.receiveShadow = true
    poses.forEach((pose, i) => m.setMatrixAt(i, pose))
    scene.add(m)
  }
  for (const { rows } of network.strips) {
    const group = new T.Group()
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i]
      if (!a.bridge && !b.bridge) continue
      const span = spanWeight(a.x, a.z) > 0.07
      for (const side of ['left', 'right']) {
        const p = a[side],
          q = b[side]
        if (!span && shoreDistance(p.x, p.z) < -0.35) continue
        const dx = q.x - p.x,
          dz = q.z - p.z,
          dy = q.y - p.y
        for (const height of [-0.144, 0.59]) {
          const rail = box(
            group,
            height < 0 ? 0x724433 : 0xb0472a,
            (p.x + q.x) / 2,
            (p.y + q.y) / 2 + height,
            (p.z + q.z) / 2,
            0.154,
            height < 0 ? 0.18 : 0.088,
            Math.hypot(dx, dz, dy) + 0.045,
          )
          rail.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ')
        }
        if (i % 3 === 0) {
          box(group, 0xffefd1, p.x, p.y + 0.323, p.z, 0.117, 0.71, 0.117)
          if (shoreDistance(p.x, p.z) < -0.38) box(group, 0x795844, p.x, p.y - 0.96, p.z, 0.234, 1.85, 0.234)
          else if (!span) box(group, 0x795844, p.x, p.y - 0.7, p.z, 0.159, 1.51, 0.159)
        }
      }
    }
    if (group.children.length) {
      const m = bake(group)
      m.castShadow = true
      scene.add(m)
    }
  }
}
