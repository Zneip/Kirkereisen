import * as T from 'three'
import { sites, ground, water, zone, roadMesh, distance } from './world.js'
import { variation } from './vegetation.js'
import finds from './funn.json' with { type: 'json' }

// Site-local X and Z, positive Z towards the entrance. The first point on
// each wall is the gatepost. Leave the far end open as a second way out.
const plans = {
  levanger: {
    style: 2,
    path: [0.57, 5.09, 0.2, 7.34, 2.79],
    left: [
      [-2.35, 6.17],
      [-5.32, 6.17],
      [-6.36, 5.3],
      [-6.36, -5.92],
      [-2.52, -5.92],
    ],
    right: [
      [2.66, 6.1],
      [5.31, 6.1],
      [6.61, 5.11],
      [6.61, -5.89],
      [2, -5.89],
    ],
    rows: [-5.5, 5.56],
    first: 3.41,
  },
  kapell: {
    style: 1,
    path: [-0.42, 2.57, -0.02, 5.58, 1.76],
    left: [
      [-1.98, 4.68],
      [-5.97, 4.68],
      [-6.75, 3.96],
      [-6.75, -6.52],
      [-1.25, -6.52],
    ],
    right: [
      [1.23, 3.65],
      [5.48, 3.14],
      [5.48, -6.52],
      [1.25, -6.52],
    ],
    rows: [-5.83, -4.53, -3.25, 3.1, 4.46],
    first: 2.68,
    rear: -4.94,
    walk: [-0.45, 3.41, -2.34, 3.41, -2.34, -4.13],
  },
  ytteroy: {
    style: 1,
    path: [0, 2.82, 0.31, 5.13, 1.91],
    left: [
      [-1.72, 4.23],
      [-3.36, 5.16],
      [-5.53, 5.16],
      [-6.29, 4.5],
      [-6.29, -1.07],
      [-3.22, -4.36],
      [-1, -4.36],
    ],
    right: [
      [1.22, 2.87],
      [4.14, -0.11],
      [4.23, -1.34],
    ],
    rows: [-5.27, -4.05, 3.19],
    first: 2.71,
    walk: [-0.52, 2.57, -2.95, 2.57, -2.95, -2.13],
  },
  alstadhaug: {
    style: 0,
    path: [-2.01, 1.95, -0.08, 5.89, 1.76],
    left: [
      [-1.99, 5.63],
      [-3.53, 4.95],
      [-5.49, 2.51],
      [-5.49, -2.51],
      [-3.99, -4.19],
      [-1.06, -4.5],
    ],
    right: [
      [2.06, 5.63],
      [3.86, 5.16],
      [5.44, 2.42],
      [5.44, -2.42],
      [3.93, -4.36],
      [1.06, -4.5],
    ],
    rows: [-4.61, 4.62],
    first: 1.48,
    rear: -3.38,
    walk: [-1.56, 3.09, 3.67, 3.09, 4.34, 2.51],
  },
  ekne: {
    style: 1,
    path: [0, 2.74, -0.13, 4.68, 1.76],
    left: [
      [-1.55, 1.84],
      [-5.12, -1.55],
      [-5.12, -5.49],
      [-1.18, -5.49],
    ],
    right: [
      [1.59, 3.04],
      [3.21, 3.04],
      [4.58, 1.82],
      [4.58, -3.49],
      [2.18, -5.62],
      [1.11, -5.62],
    ],
    rows: [-3.12, -4.21, 3.38],
    first: 2.64,
    rear: -4.25,
  },
  asen: {
    style: 2,
    path: [0, 2.78, 0, 4.46, 1.92],
    left: [
      [-1.69, 2.94],
      [-2.65, 2.28],
      [-5.74, -0.79],
      [-5.74, -4.96],
      [-0.97, -4.96],
    ],
    right: [
      [1.69, 2.94],
      [2.68, 1.82],
      [2.97, 1.12],
      [2.97, -4.96],
      [0.97, -4.96],
    ],
    rows: [-4.57, -3.04],
    first: 1.52,
    rear: -4.04,
  },
  frosta: {
    style: 1,
    path: [0, 2.75, 0.06, 5.39, 1.88],
    left: [
      [-1.63, 1.95],
      [-5.39, -0.79],
      [-6.63, -1.81],
      [-6.63, -6.63],
      [-1.06, -6.63],
    ],
    right: [
      [1.74, 2.87],
      [2.36, 2.87],
      [3.12, -3.54],
      [3.48, -6.63],
      [1.06, -6.63],
    ],
    rows: [-5.53, -4.22, -3.1],
    first: 0.91,
    rear: -5.58,
    walk: [-5.48, -4.65, 2.06, -4.65],
  },
  markabygd: {
    style: 0,
    path: [0, 2.79, -0.11, 4.94, 1.79],
    left: [
      [-1.73, 2.01],
      [-3.42, 0.69],
      [-3.42, -5.54],
      [-1.02, -5.54],
    ],
    right: [
      [1.65, 3.31],
      [2.63, 4.76],
      [4.98, 4.76],
      [6.63, 3.41],
      [6.63, -5.54],
      [1.02, -5.54],
    ],
    rows: [3.03, 4.28, 5.56],
    first: 2.64,
    rear: -4.41,
    walk: [0.42, 2.53, 5.53, 2.53],
  },
  okkenhaug: {
    style: 2,
    path: [0, 2.74, 0, 4.51, 1.76],
    left: [
      [-1.79, 2.47],
      [-5.72, -1.67],
      [-5.72, -5.84],
      [-1, -5.84],
    ],
    right: [
      [1.79, 2.47],
      [5.72, -1.67],
      [5.72, -5.84],
      [1, -5.84],
    ],
    rows: [-4.49, -3.12, 3.12, 4.49],
    first: 1.24,
    rear: -4.56,
  },
  vinne: {
    style: 2,
    path: [0, 2.79, 0, 4.57, 1.87],
    left: [
      [-1.72, 2.16],
      [-4.65, 0.67],
      [-5.49, -0.38],
      [-5.49, -3.44],
      [-3.52, -5.77],
      [-1.1, -5.77],
    ],
    right: [
      [1.72, 3.11],
      [2.57, 2.37],
      [2.57, 0.42],
      [4.21, -1.25],
      [4.21, -4.1],
      [2.48, -5.77],
      [1.1, -5.77],
    ],
    rows: [-4.48, -3.1, 3.29],
    first: 0.99,
    rear: -4.52,
  },
  stiklestad: {
    style: 0,
    path: [0, 2.96, 0.035, 5.41, 1.94],
    left: [
      [-1.76, 3.74],
      [-5.5, 3.74],
      [-5.5, -4.1],
      [-3.94, -5.71],
      [-1.11, -5.71],
    ],
    right: [
      [1.76, 4.51],
      [4.69, 4.68],
      [5.5, 3.42],
      [5.5, -4.1],
      [3.94, -5.71],
      [1.11, -5.71],
    ],
    rows: [-4.17, -2.99, 2.99, 4.17],
    first: 2.19,
    rear: -4.64,
    walk: [0.47, 3.55, 4.4, 3.55],
  },
  vuku: {
    style: 0,
    path: [0.89, 3.01, -0.02, 4.68, 1.4],
    left: [
      [-1.82, 1.84],
      [-4.38, 0.05],
      [-5.16, -1.19],
      [-5.16, -4.71],
      [-1, -4.71],
    ],
    right: [
      [1.97, 3.49],
      [3.27, 3.49],
      [3.62, 2.21],
      [3.62, -4.71],
      [1, -4.71],
    ],
    rows: [-4.19, -3.01, 2.83],
    first: 1.01,
    rear: -3.88,
    walk: [0.91, 2.36, 1.36, 2.36, 1.36, 1.33, 0.96, 1.33],
  },
  vera: {
    style: 1,
    path: [0, 2.74, -0.21, 4.93, 1.5],
    left: [
      [-1.46, 2.32],
      [-4.84, 0.65],
      [-5.29, -0.48],
      [-4.86, -3.86],
      [-1.63, -4.92],
    ],
    right: [
      [1.49, 3.22],
      [3.71, 3.81],
      [4.54, 2.11],
      [4.57, -3.91],
      [1.52, -4.92],
    ],
    rows: [-3.6, 3.32],
    first: 2.53,
    rear: -3.81,
  },
  verdalsora: {
    style: 2,
    path: [-0.76, 3.54, -0.083, 5.9, 1.96],
    left: [
      [-2.32, 5.15],
      [-5.26, 5.15],
      [-6.59, 3.72],
      [-6.59, -5.51],
      [-1.13, -5.51],
    ],
    right: [
      [1.56, 5.15],
      [5.34, 5.15],
      [6.84, 3.96],
      [6.84, -5.51],
      [1.13, -5.51],
    ],
    rows: [-5.36, 5.05, 6.02],
    first: 3.23,
    rear: -4.17,
    walk: [-0.39, 4.16, 5.83, 4.16],
  },
  logtun: {
    style: 0,
    path: [0, 2.81, 0.18, 5.61, 1.78],
    left: [
      [-1.79, 3.98],
      [-2.85, 5.61],
      [-4.82, 5.61],
      [-6.48, 3.81],
      [-6.48, -3.68],
      [-4.98, -5.81],
      [-1, -5.81],
    ],
    right: [
      [1.54, 2.32],
      [4.73, -0.49],
      [4.73, -3.9],
      [3.14, -5.81],
      [1, -5.81],
    ],
    rows: [-5.48, -4.19, -2.94, 3.49],
    first: 3.64,
    rear: -4.69,
    walk: [-5.43, 2.45, -0.4, 2.45],
  },
}

// Low gravel ribbons follow the actual surface. A narrow darker border,
// a buried skirt and sparse light/dark stones keep edges legible on slopes.
function gravel(site, local, nodes, width, main, parent, mesh) {
  const base = ground(site.x, site.z)
  const colours = main
    ? [0xd6c2a2, 0xb5a083, 0xa59378, 0xf5e1bb]
    : [0xc9b391, 0xad9878, 0x998565, 0xebd9ae]
  const buckets = colours.map(() => [])
  function quad(i, a, b, c, d) {
    buckets[i].push(...a, ...b, ...c, ...c, ...b, ...d)
  }
  function pos(u, v) {
    const [x, z] = local(u, v)
    const h = ground(x, z)
    // Sample both sides of a join so a raised road cannot poke through
    // the middle of the last triangle of the gravel walk.
    const lip = main
      ? Math.max(
          roadMesh.deck(x, z),
          roadMesh.deck(x - 0.21, z),
          roadMesh.deck(x + 0.21, z),
          roadMesh.deck(x, z - 0.21),
          roadMesh.deck(x, z + 0.21),
        )
      : -Infinity
    const y = main ? Math.max(h + 0.044, base + 0.091, lip + 0.023) : h + 0.035
    return [x - site.x, y - base, z - site.z]
  }
  for (let k = 0; k < nodes.length - 2; k += 2) {
    const [x, z, a, b] = nodes.slice(k, k + 4)
    const L = Math.hypot(a - x, b - z)
    const dx = (a - x) / L,
      dz = (b - z) / L
    const N = Math.ceil(L / 0.24)
    function pick(t, s) {
      const along = t * L + (!main ? (t - 0.5) * width * 0.8 : 0)
      const span = width * 0.5 * (main ? 0.88 + 0.2 * t : 1)
      if (main) {
        const smooth = t * t * (3 - 2 * t)
        return pos(x + (a - x) * smooth - s * span, z + (b - z) * t)
      }
      return pos(x + dx * along - dz * s * span, z + dz * along + dx * s * span)
    }
    let previous
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const row = [-1, -0.89, -0.45, 0, 0.45, 0.89, 1].map((f) => pick(t, f))
      const below = ([x, y, z]) => [x, y - 0.17, z]
      row.push(below(row.at(-1)))
      row.unshift(below(row[0]))
      if (previous) {
        for (let i = 1; i < row.length; i++)
          quad(i <= 2 || i >= row.length - 2 ? 1 : 0, previous[i - 1], previous[i], row[i - 1], row[i])
      }
      if (j === 0 || j === N)
        for (let i = 2; i < row.length - 1; i++) {
          let a = row[i - 1],
            b = row[i]
          if (j === 0) [a, b] = [b, a]
          quad(1, a, b, below(a), below(b))
        }
      previous = row
    }
    for (let i = 0; i < L * width * 6; i++) {
      const v = variation(site.x + i + k, site.z)
      const [px, y, pz] = pick(0.04 + v * 0.92, variation(site.z + i, site.x + k) * 1.76 - 0.88)
      const r = 0.019 + variation(i, site.z) * 0.046,
        py = y + 0.009
      quad(
        i % 2 ? 2 : 3,
        [px - r, py, pz],
        [px, py, pz + r * 0.54],
        [px, py, pz - r * 0.55],
        [px + r, py, pz],
      )
    }
  }
  for (const [i, points] of buckets.entries()) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.computeVertexNormals()
    mesh(parent, g, colours[i], 0, 0, 0)
  }
}

function inside(plot, x, z) {
  let result = false
  for (let j = 0, k = plot.length - 1; j < plot.length; k = j++) {
    const [u, v] = plot[j],
      [a, b] = plot[k]
    if (v > z !== b > z && x < u + ((z - v) * (a - u)) / (b - v)) result = !result
  }
  return result
}
function nearPath(nodes, u, v, r) {
  for (let k = 0; k < nodes.length - 2; k += 2) {
    const [x, z, a, b] = nodes.slice(k, k + 4)
    const dx = a - x,
      dz = b - z,
      t = T.MathUtils.clamp(((u - x) * dx + (v - z) * dz) / (dx * dx + dz * dz), 0, 1)
    if (Math.hypot(u - x - t * dx, v - z - t * dz) < r) return true
  }
  return false
}

// Signs are placed before the walls. Reserve the actual plot, including
// the gate and its approach, so the road verge beside it stays usable.
for (const site of sites) {
  const plan = plans[site.id]
  if (!plan) continue
  plan.f = site.id === 'kapell' ? -1 : 1
  plan.entry = plan.path.slice(0, 4)
  plan.entry[1] += plan.f * (site.buildingZ - site.z)
  plan.plot = [...plan.left, ...[...plan.right].reverse()]
  plan.outline = [...plan.plot, plan.plot[0]].flat()
}
export function nearChurchyard(site, x, z) {
  const plan = plans[site.id]
  if (!plan || Math.abs(x - site.x) > 8 || Math.abs(z - site.z) > 8) return false
  const u = (x - site.x) * plan.f,
    v = (z - site.z) * plan.f
  return (
    inside(plan.plot, u, v) ||
    nearPath(plan.outline, u, v, 0.56) ||
    nearPath(plan.entry, u, v, plan.path[4] / 2 + 0.35)
  )
}

// Installed after signs and trees, preserving the historical placement sequence.
export function churchyards(library, blocked, add, mesh, stamp, shrub, wildflowers) {
  const records = []
  function piece(g, name) {
    g.add(library.getObjectByName(name).clone())
  }
  for (const site of sites) {
    const plan = plans[site.id]
    if (!plan) continue
    const { left, right, path, style, walk, plot, entry, f } = plan
    const local = (u, v) => [site.x + u * f, site.z + v * f]
    const layout = {
      id: site.id,
      gate: [],
      walls: [],
      graves: [],
      path: [local(entry[0], entry[1]), local(entry[2], entry[3])],
    }
    records.push(layout)
    const parent = add(site.x, site.z)
    gravel(site, local, entry, path[4], true, parent, mesh)
    if (walk) gravel(site, local, walk, 0.676, false, parent, mesh)
    const keepClear = [...finds.coins, ...finds.sheep, ...finds.fishing.map((i) => i.bank)].filter(
      (p) => distance(p, [site.x, site.z]) < 12,
    )
    function reserve(x, z, r, h) {
      const ob = [x, z, r, h]
      if (h > 1) ob.boundary = true
      blocked.add(ob, x, z, x, z, r + 0.68)
    }
    const open = (x, z, r) =>
      !water(zone(x, z)) &&
      !Number.isFinite(roadMesh.deck(x, z)) &&
      keepClear.every((p) => distance(p, [x, z]) > r + 0.79) &&
      blocked
        .at(x, z)
        .every((ob) => ob.cut || ob.boundary || Math.hypot(ob[0] - x, ob[1] - z) > r + ob[2])
    // Quarried stone, whitewashed posts or sandstone. The open leaves
    // stay alongside the walk so the entrance is usable from both sides.
    for (const [side, wall] of [
      [-1, left],
      [1, right],
    ]) {
      const [u, v] = wall[0]
      const [x, z] = local(u, v)
      layout.gate.push([x, z])
      stamp(piece, 'stolpe' + style, x, z, 0.89)
      reserve(x, z, 0.245, 1.46)
      // Where a diagonal road runs close to a side chapel, fold the
      // leaf back against the inside of the wall instead of into the nave.
      const tight = v < 2.9 || (site.id === 'kapell' && side > 0)
      const du = side * (tight ? 0.345 : -0.405),
        dv = tight ? -0.825 : -0.798
      const angle = Math.atan2(-dv * f, du * f)
      const hx = u - side * (tight ? 0.03 : 0.211),
        hz = v - (tight ? 0.219 : 0)
      const leaf = local(hx, hz)
      stamp(piece, 'grind' + style, ...leaf, 0.89, angle)
      for (let t of [0.31, 0.63, 0.91]) reserve(...local(hx + du * t, hz + dv * t), 0.087, 1.01)
      for (let j = 1; j < wall.length; j++) {
        const [a, b] = wall[j - 1],
          [c, d] = wall[j]
        const span = Math.hypot(c - a, d - b),
          n = Math.ceil(span / 1.13)
        const step = span / n
        const angle = Math.atan2((b - d) * f, (c - a) * f)
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n
          const [wx, wz] = local(a + (c - a) * t, b + (d - b) * t)
          const y = ground(wx, wz)
          const line = [-0.38, 0, 0.38].map((i) =>
            local(a + (c - a) * (t + i / n), b + (d - b) * (t + i / n)),
          )
          if (line.some(([p, q]) => !open(p, q, 0.175) || Math.abs(ground(p, q) - y) > 0.185)) continue
          stamp(piece, 'mur' + style, wx, wz, 1, angle, y, step + 0.006)
          layout.walls.push([wx, wz])
          for (const [p, q] of line) {
            const ob = [p, q, 0.197, 0.617]
            ob.boundary = true
            blocked.add(ob, p, q, p, q, 0.73)
          }
        }
      }
    }
    function grave(u, v, angle) {
      const [x, z] = local(u, v)
      if (Math.abs(x - site.x) < site.rx + 0.2 && Math.abs(z - site.buildingZ) < site.rz + 0.22) return
      if (
        !inside(plot, u, v) ||
        !open(x, z, 0.531) ||
        nearPath(entry, u, v, path[4] * 0.5 + 0.45) ||
        (walk && nearPath(walk, u, v, 0.71)) ||
        blocked.at(x, z).some((ob) => ob.boundary && Math.hypot(x - ob[0], z - ob[1]) < 0.776)
      )
        return
      const rand = variation(x, z),
        type = Math.floor(rand * 6)
      const size = 0.85 + variation(z, x) * 0.235
      stamp(piece, 'grav' + type, x, z, size, angle + (f < 0 ? Math.PI : 0) + (rand - 0.5) * 0.11)
      layout.graves.push([x, z, type])
      reserve(x, z, 0.312 * size, size * 0.893)
    }
    for (const u of plan.rows) {
      for (let v = plan.first; v >= -3.53; v -= 1.276)
        grave(u, v, -Math.sign(u) * (style === 2 ? 0.15 : 0.37))
    }
    if (plan.rear) for (const u of [-3.51, -2.34, -1.17, 1.17, 2.34, 3.51]) grave(u, plan.rear, 0)
    if (site.id === 'alstadhaug') {
      for (const u of [-3.16, 2.11, 3.28]) grave(u, 4.09, 0)
    }
    // Low flowering groups contain no obstacles. Keep the steps, grass
    // aisles and the sight line to every collectible clear.
    for (const wall of [left, right]) {
      for (let j = 1; j < wall.length; j++) {
        const [u, v] = wall[j]
        const sign = Math.sign(u)
        for (let i of [0, 1, 2]) {
          const a = u - sign * (0.71 + i * 0.37),
            b = v * 0.76
          const [x, z] = local(a, b)
          if (
            !inside(plot, a, b) ||
            !open(x, z, 0.38) ||
            nearPath(entry, a, b, path[4] / 2 + 0.57) ||
            (walk && nearPath(walk, a, b, 0.72)) ||
            (Math.abs(x - site.x) < site.rx + 0.2 && Math.abs(z - site.buildingZ) < site.rz + 0.25) ||
            blocked.at(x, z).some((ob) => ob.boundary && Math.hypot(ob[0] - x, ob[1] - z) < 0.615)
          )
            continue
          const r = variation(x, z)
          stamp(
            i === 0 ? shrub : wildflowers,
            Math.floor(r * (i === 0 ? 2 : 4)),
            x,
            z,
            0.64 + r * 0.19,
            r * 6.28,
          )
        }
      }
    }
  }
  return records
}
