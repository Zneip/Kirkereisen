import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground, zone, surface, navigable, roadMesh, distance } from './world.js'
import { inside } from './home-data.js'
import { waterKind, shoreDistance } from './hydrology.js'
import { waterHeight } from './water.js'
import { waterfallBed } from './verdalen.js'
import { wood } from './collection.js'

export function bridgeShape([x, z, u, v]) {
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const a = surface(x, z) + 0.087,
    b = surface(u, v) + 0.087
  let rise = 0.24
  for (let i = 0.05; i < 0.98; i += 0.05) {
    const r = x + i * (u - x),
      s = z + i * (v - z)
    const y = waterKind(r, s) ? waterHeight(r, s) + 0.22 : ground(r, s) + 0.032
    rise = Math.max(rise, (y - a - (b - a) * i) / (4 * i * (1 - i)))
  }
  const height = (t) => a + (b - a) * t + 4 * t * (1 - t) * rise
  const offset = (p, q) => ((p - x) * dx + (q - z) * dz) / length
  function gap(p, q) {
    const t = Math.min(1, Math.max(0, offset(p, q)))
    return Math.hypot(p - x - dx * length * t, q - z - dz * length * t)
  }
  function deck(p, q) {
    const t = offset(p, q)
    return t < 0 || t > 1 || Math.abs((q - z) * dx - (p - x) * dz) > 0.91 ? -Infinity : height(t)
  }
  return { x, z, dx, dz, length, height, deck, gap }
}

// Sample both banks. A strip of shore must be free to step on at either end.
// Prefer a short crossing in front of the player over diagonal shortcuts.
export function crossing(pos, heading, terrain, built = [], cabin = null) {
  const [x, z] = pos
  if (
    shoreDistance(x, z) < -1.18 ||
    waterKind(x, z) ||
    terrain.rails.some(([a, b]) => Math.hypot(a - x, b - z) < 12) ||
    built.some((b) => b.gap(x, z) < 12)
  )
    return
  let best,
    score = Infinity
  for (let i = 0; i < 28; i++) {
    const angle = heading + (i * Math.PI) / 14,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    if (Math.cos(angle - heading) < -0.06) continue
    let first = 0,
      last = 0
    for (let d = 0.2; d <= 40; d += 0.2) {
      const a = x + dx * d,
        b = z + dz * d,
        k = zone(a, b)
      if (waterfallBed(a, b)) break
      if (k === 3 && !Number.isFinite(roadMesh.deck(a, b))) {
        first ||= d
      } else if (k === 0 || k === 5) {
        if (first) {
          last = d
          break
        }
        if (d > 1.6) break
      } else break
    }
    if (!last || last - first < 1 || last > score) continue
    const start = Math.min(-0.13, first - 0.93),
      end = last + 0.94
    const coords = [x + dx * start, z + dz * start, x + dx * end, z + dz * end]
    if (
      terrain.rails.some(([a, b]) => Math.hypot(a - coords[2], b - coords[3]) < 9) ||
      built.some((b) => b.gap(coords[2], coords[3]) < 9)
    )
      continue
    let safe = true
    for (const step of [start, end, end + 0.55]) {
      for (const side of [-0.47, 0, 0.47]) {
        const a = x + dx * step - dz * side,
          b = z + dz * step + dx * side
        if (inside(cabin, a, b, .8) || waterKind(a, b) || !navigable(terrain.blocked, a, b)) safe = false
      }
    }
    if (!safe) continue
    const cost =
      last +
      2 * (1 - Math.cos(angle - heading)) +
      Math.abs(surface(...coords) - surface(coords[2], coords[3]))
    if (cost < score) {
      best = coords
      score = cost
    }
  }
  return best
}
function construct(scene, bridge) {
  const { x, z, dx, dz, length, height } = bridge
  const steps = Math.ceil(length / 0.36),
    pieces = []
  const dummy = new T.Object3D()
  function beam(a, y, d, w, h, len, c, pitch = 0) {
    dummy.position.set(a, y, d)
    dummy.scale.set(w, h, len)
    dummy.rotation.x = -pitch
    dummy.updateMatrix()
    const g = new T.BoxGeometry().applyMatrix4(dummy.matrix)
    const color = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3)
    for (let j = 0; j < colors.length; j += 3) color.toArray(colors, j)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(g)
  }
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps,
      y = height(t),
      l = length / steps
    beam(
      0,
      y - 0.071,
      t * length,
      2.29,
      0.142,
      l - 0.009,
      [0xbf8452, 0xd5a36c, 0xce915d][i % 3],
      Math.atan2(height((i + 1) / steps) - height(i / steps), l),
    )
  }
  const posts = Math.ceil(length / 1.83)
  for (const side of [-1, 1]) {
    const a = side * 1.053
    for (let i = 0; i <= posts; i++) {
      const t = i / posts,
        d = t * length,
        h = height(t)
      beam(a, h - 0.54, d, 0.132, 2.92, 0.145, 0x714635)
      beam(a, h + 0.95, d, 0.171, 0.094, 0.172, 0xf5deb4)
      if (i === posts) continue
      const end = height((i + 1) / posts),
        l = length / posts
      for (const e of [0.73, -0.16])
        beam(
          a,
          (h + end) / 2 + e,
          d + l / 2,
          0.129,
          e > 0 ? 0.109 : 0.23,
          Math.hypot(l, end - h) + 0.05,
          0x8c553c,
          Math.atan2(end - h, l),
        )
    }
  }
  const mesh = new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({ vertexColors: true }))
  mesh.name = 'Bygd bru'
  mesh.position.set(x, 0, z)
  mesh.rotation.y = Math.atan2(dx, dz)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}
export function forestry(scene, terrain, pack, ui) {
  const { s, save } = pack,
    { note, cue = () => {} } = ui
  const built = [],
    models = []
  function place(p) {
    const b = bridgeShape(p)
    const mesh = construct(scene, b)
    models.push({ mesh, untrack: terrain.fade.follow(mesh) })
    built.push(b)
  }
  function restore() {
    for (const id of s.cut) terrain.fell(id)
    for (const p of s.bridges) place(p)
  }
  restore()
  function deck(x, z) {
    for (const b of built) {
      const y = b.deck(x, z)
      if (Number.isFinite(y)) return y
    }
    return -Infinity
  }
  let last = null,
    lastCabin = null,
    angle = 0,
    plan
  function prompt(pos, heading) {
    if (!last || lastCabin !== s.cabin || distance(last, pos) > 0.21 || Math.abs(heading - angle) > 0.18) {
      lastCabin = s.cabin
      last = [...pos]
      angle = heading
      plan = Number.isFinite(deck(...pos)) ? null : crossing(pos, heading, terrain, built, s.cabin)
    }
    if (
      !plan &&
      shoreDistance(...pos) > -0.56 &&
      shoreDistance(...pos) < 0 &&
      waterKind(pos[0] + Math.sin(heading) * 0.8, pos[1] + Math.cos(heading) * 0.8) === 3 &&
      !Number.isFinite(deck(...pos)) &&
      !Number.isFinite(roadMesh.deck(...pos)) &&
      !terrain.rails.some(([a, b]) => distance(pos, [a, b]) < 12) &&
      !built.some((b) => b.gap(...pos) < 12)
    ) {
      return {
        text: 'Bygg bru',
        detail: 'Finn fri bredd',
        hint:
          wood(s) < 3
            ? 'Hogg tre trær til ei bru. Finn en åpen elvebredd.'
            : 'Gå litt langs elva til du finner en fri plass for brua.',
      }
    }
    if (plan) {
      if (wood(s) < 3)
        return {
          text: 'Bygg bru',
          detail: wood(s) + ' / 3 tre',
          hint: 'Gå til et tre og velg «Hogg tre». Du har ' + wood(s) + ' av 3 til ei bru.',
        }
      return {
        text: 'Bygg bru',
        detail: '3 tre',
        run() {
          if (!plan || wood(s) < 3 || distance(pos, last) > 0.33) return
          place(plan)
          s.bridges.push(plan)
          last = plan = null
          save()
          note('Brua er klar!')
          cue('bridge')
        },
      }
    }
  }
  function nearbyTree(pos) {
    let tree,
      closest = 2.42
    for (const item of terrain.blocked.at(...pos)) {
      if (!item.tree || item.cut) continue
      const d = distance(item, pos)
      if (
        d < closest &&
        [0.3, 0.6, 0.9].every(
          (t) => !waterKind(pos[0] * (1 - t) + item[0] * t, pos[1] * (1 - t) + item[1] * t),
        )
      ) {
        tree = item
        closest = d
      }
    }
    if (!tree) return
    return {
      tree,
      text: 'Hogg tre',
      detail: '',
      run() {
        if (tree.cut || distance(tree, pos) > 2.48 || !terrain.fell(tree.tree)) return
        s.cut.push(tree.tree)
        save()
        ui.pop('timber', 'Trevirke')
        last = null
        cue('wood')
      },
    }
  }
  return {
    deck,
    nearbyTree,
    prompt,
    built,
    restore,
    reset() {
      for (const id of s.cut) terrain.fell(id, false)
      for (const { mesh: m, untrack } of models) {
        untrack()
        scene.remove(m)
        m.geometry.dispose()
        m.material.dispose()
      }
      models.length = built.length = 0
      last = plan = null
    },
  }
}
