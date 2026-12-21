// Build continuous ribbons independently of the terrain's triangle grid.
// Shared cross sections keep both sides at exactly the same height, including at bends.
export function gradeRoads({ roads, sites, terrain, heights, ground, zone, water, spatial }) {
  const { x0, z0, w } = terrain
  const strips = [],
    joins = []
  const mix = (a, b, f) => a + (b - a) * f
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const lerp = (a, b, f) => ({ x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) })
  const halfWidth = (main) => (main ? 1.53 : 1.22)
  const angle = (p, q) => Math.atan2(q.z - p.z, q.x - p.x)
  const maxStep = Math.PI / 24

  // Routes are itineraries, not separate pavements. Markabygd, for example,
  // retraces several bends on the way back from the church. Count each
  // physical branch once, even when one route covers only part of an edge.
  const nodesByPoint = new Map()
  function node([x, z]) {
    const key = x + ',' + z
    if (!nodesByPoint.has(key)) nodesByPoint.set(key, { x, z, edges: new Map(), exits: [] })
    return nodesByPoint.get(key)
  }
  const paths = roads.map((r) => r.map(node))
  function connect(a, b, main) {
    if (a === b || a.edges.has(b)) return
    // The main road is inserted first and owns the shared width.
    const link = { main, used: false }
    a.edges.set(b, link)
    b.edges.set(a, link)
  }
  const lookup = spatial(),
    segments = []
  for (const path of paths)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      if (a === b) continue
      const segment = { a, b, main: path === paths[0], inner: [] }
      segments.push(segment)
      lookup.add(segment, a.x, a.z, b.x, b.z, 0)
    }
  for (const p of nodesByPoint.values())
    for (const { a, b, inner } of lookup.at(p.x, p.z)) {
      if (p === a || p === b) continue
      const dx = b.x - a.x,
        dz = b.z - a.z,
        u = p.x - a.x,
        v = p.z - a.z
      const along = u * dx + v * dz
      if (along > 0 && along < dx * dx + dz * dz && Math.abs(u * dz - v * dx) < 1e-6) inner.push(p)
    }
  for (const { a, b, main, inner } of segments) {
    let prev = a
    for (const p of inner.sort((p, q) => dist(a, p) - dist(a, q))) {
      connect(prev, p, main)
      prev = p
    }
    connect(prev, b, main)
  }

  // A circular arc replaces each bend. Reserve space for both adjacent
  // bends on short links. The two shoulders follow concentric circles.
  for (const p of nodesByPoint.values()) {
    if (p.edges.size !== 2) continue
    const [[a, first], [b, second]] = p.edges
    if (first.main !== second.main) continue
    const delta = angle(p, b) - angle(a, p)
    const turn = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)))
    if (turn > Math.PI * 0.66) continue
    p.tangent = Math.tan(turn / 2)
    p.radius = halfWidth(first.main)
  }
  for (const p of nodesByPoint.values()) {
    if (p.tangent === undefined) continue
    const secant = Math.hypot(1, p.tangent)
    let r = Math.min(5, (0.68 * p.radius) / (secant - 1))
    for (const q of p.edges.keys()) {
      r = Math.min(r, (0.96 * dist(p, q)) / (p.tangent + (q.tangent || 0)))
    }
    // Very tight reversals use a round end instead of folding the inner edge.
    if (r > p.radius + 0.05) p.bend = r
  }
  function fillets(path, radius) {
    const corners = []
    function add(x, z, heading) {
      const dx = -Math.sin(heading) * radius,
        dz = Math.cos(heading) * radius
      corners.push({ x, z, left: { x: x + dx, z: z + dz }, right: { x: x - dx, z: z - dz } })
    }
    for (let i = 0; i < path.length; i++) {
      const p = path[i]
      const incoming = i ? angle(path[i - 1], p) : angle(p, path[1])
      if (i === 0 || i === path.length - 1 || p.tangent < 1e-6) {
        add(p.x, p.z, incoming)
        continue
      }
      const delta = angle(p, path[i + 1]) - incoming
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      const trim = p.bend * p.tangent,
        signed = p.bend * Math.sign(turn)
      const cx = p.x - trim * Math.cos(incoming) - signed * Math.sin(incoming)
      const cz = p.z - trim * Math.sin(incoming) + signed * Math.cos(incoming)
      const count = Math.ceil(Math.abs(turn) / maxStep)
      for (let j = 0; j <= count; j++) {
        const heading = incoming + (turn * j) / count
        add(cx + signed * Math.sin(heading), cz - signed * Math.cos(heading), heading)
      }
    }
    return corners
  }
  // Shore distance is linear inside each one-unit triangle. Check every
  // crossed edge for a wet sliver between two otherwise dry road samples.
  function crossesWater(a, b) {
    for (const [u, v] of [[a.x,b.x],[a.z,b.z],[a.x+a.z,b.x+b.z]]) {
      const edge = Math.ceil(Math.min(u,v))
      if (edge >= Math.max(u,v)) continue
      const p = lerp(a,b,(edge-u)/(v-u))
      if (water(zone(p.x,p.z))) return true
    }
    return false
  }
  function strip(path, main) {
    const radius = halfWidth(main)
    const corners = fillets(path, radius)
    const rows = []
    for (let j = 1; j < corners.length; j++) {
      const a = corners[j - 1],
        b = corners[j],
        n = Math.ceil(dist(a, b) / 0.62)
      for (let i = j === 1 ? 0 : 1; i <= n; i++) {
        const t = i / n,
          p = i === n ? { x: b.x, z: b.z } : lerp(a, b, t)
        const prev = rows.at(-1)
        const bridge = water(zone(p.x, p.z)) || !!(prev && !prev.bridge && crossesWater(prev, p))
        rows.push({
          ...p,
          left: lerp(a.left, b.left, t),
          right: lerp(a.right, b.right, t),
          raw: ground(p.x, p.z) + (bridge ? 0.53 : 0.068),
          bridge,
        })
      }
    }
    strips.push({ rows, radius, main, path: corners.map((p) => [p.x, p.z]) })
    path[0].exits.push({
      row: rows[0],
      heading: angle(path[0], path[1]),
      left: rows[0].left,
      right: rows[0].right,
      radius,
    })
    const end = rows.at(-1)
    path
      .at(-1)
      .exits.push({
        row: end,
        heading: angle(path.at(-1), path.at(-2)),
        left: end.right,
        right: end.left,
        radius,
      })
  }
  function trace(p, q, link) {
    const path = [p],
      main = link.main
    while (!link.used) {
      link.used = true
      path.push(q)
      if (!q.bend) break
      const next = [...q.edges.keys()].find((v) => v !== p)
      p = q
      q = next
      link = p.edges.get(q)
    }
    strip(path, main)
  }
  // First walk out from ends and junctions, then handle closed loops.
  for (const p of nodesByPoint.values())
    if (!p.bend) for (const [q, link] of p.edges) if (!link.used) trace(p, q, link)
  for (const p of nodesByPoint.values())
    for (const [q, link] of p.edges) if (!link.used) trace(p, q, link)

  // A low-pass profile removes the little steps at raster boundaries. Flatten the
  // meeting points of branches together, then limit changes in grade on each side.
  // All intersecting road ends and overlapping branches share one level.
  // This includes junctions where a minor road ends halfway along a longer one.
  const nodes = spatial()
  function root(p) {
    if (p.parent !== p) p.parent = root(p.parent)
    return p.parent
  }
  function link(a, b) {
    const ra = root(a),
      rb = root(b)
    if (ra !== rb) rb.parent = ra
  }
  for (const { rows, radius } of strips) {
    for (let i = 0; i < rows.length; i++) {
      const p = rows[i]
      let total = 0,
        weight = 0
      for (let k = Math.max(0, i - 6); k <= Math.min(i + 6, rows.length - 1); k++) {
        const q = rows[k],
          v = Math.exp(-(dist(p, q) ** 2) / 5)
        total += q.raw * v
        weight += v
      }
      p.y = total / weight
      p.parent = p
      p.radius = radius
      for (const q of nodes.at(p.x, p.z)) if (dist(p, q) < radius + q.radius + 0.45) link(p, q)
    }
    for (const p of rows) nodes.add(p, p.x, p.z, p.x, p.z, 4)
  }
  const joints = new Map()
  for (const { rows } of strips)
    for (const p of rows) {
      const r = root(p)
      if (!joints.has(r)) joints.set(r, { sum: 0, count: 0 })
      const joint = joints.get(r)
      joint.sum += p.y
      joint.count++
      p.joint = joint
      const site = sites.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < 5.85)
      if (site) joint.target = ground(site.x, site.z) + 0.068
    }
  // Propagate two height envelopes along the network, first uphill from fixed
  // entrances and then downhill from every possible source of a steep step.
  const limit = 0.18
  const links = []
  for (const { rows } of strips)
    for (let i = 1; i < rows.length; i++) {
      const p = rows[i - 1],
        q = rows[i]
      if (p.joint !== q.joint) links.push([p.joint, q.joint, limit * dist(p, q)])
    }
  function relax() {
    let changed
    do {
      changed = false
      for (const dir of [1, -1])
        for (let i = 0; i < links.length; i++) {
          const [a, b, rise] = links[dir === 1 ? i : links.length - 1 - i]
          if (a.y > b.y + rise + 0.000001) {
            a.y = b.y + rise
            changed = true
          }
          if (b.y > a.y + rise + 0.000001) {
            b.y = a.y + rise
            changed = true
          }
        }
    } while (changed)
  }
  for (const j of joints.values()) j.y = j.target === undefined ? Infinity : -j.target
  relax()
  for (const j of joints.values()) j.y = j.target ?? Math.max(-j.y, j.sum / j.count)
  relax()
  for (const { rows } of strips)
    for (const p of rows) {
      p.y = p.joint.y
      delete p.joint
      delete p.parent
    }

  // Grade the banks, then cut away just enough of each underlying grid triangle
  // to prevent clipping. The walking surface below uses the very same triangles as the GPU.
  const samples = new Map()
  for (const { rows } of strips)
    for (const p of rows) {
      for (let x = Math.ceil((p.x - 4.4) / 2) * 2; x < p.x + 4.4; x += 2)
        for (let z = Math.ceil((p.z - 4.4) / 2) * 2; z < p.z + 4.4; z += 2) {
          const d = Math.hypot(p.x - x, p.z - z)
          if (
            d >= 4.4 ||
            water(zone(x, z)) ||
            sites.some((s) => Math.abs(s.x - x) < 2 && Math.abs(s.z - z) < 2)
          )
            continue
          const i = (x - x0) / 2 + (w * (z - z0)) / 2
          if (!samples.has(i) || d < samples.get(i).d) samples.set(i, { d, y: p.y })
        }
    }
  for (const [i, { d, y }] of samples) {
    const t = Math.max(0, Math.min(1, (4.4 - d) / 2.5))
    heights[i] = mix(heights[i], y - 0.068, t * t * (3 - 2 * t))
  }
  const cuts = new Map()
  function cut(x, z, y) {
    const gx = (x - x0) / 2,
      gz = (z - z0) / 2,
      c = Math.floor(gx),
      r = Math.floor(gz)
    const i = c + r * w,
      a = gx - c,
      b = gz - r
    const v = a + b <= 1 ? i : i + w + 1
    const excess = ground(x, z) - y + 0.024
    if (excess <= 0) return
    for (const n of [v, i + 1, i + w]) cuts.set(n, Math.max(cuts.get(n) || 0, excess))
  }
  // A linear height difference reaches its maximum at a vertex of the overlay.
  // These are the crossed grid edges, deck corners and enclosed grid nodes.
  function intersectEdges(p, q) {
    const dx = q.x - p.x,
      dz = q.z - p.z
    cut(p.x, p.z, p.y)
    for (const [a, step] of [
      [p.x, dx],
      [p.z, dz],
      [p.x + p.z, dx + dz],
    ]) {
      const end = a + step
      for (let v = Math.ceil(Math.min(a, end) / 2) * 2; v < Math.max(a, end); v += 2) {
        const t = (v - a) / step
        cut(p.x + t * dx, p.z + t * dz, mix(p.y, q.y, t))
      }
    }
  }
  const faces = spatial()
  function triangle(a, b, c) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      ex = c.x - a.x,
      ez = c.z - a.z
    const det = dx * ez - dz * ex
    if (Math.abs(det) < 1e-8) return
    const xmin = Math.min(a.x, b.x, c.x),
      xmax = Math.max(a.x, b.x, c.x)
    const zmin = Math.min(a.z, b.z, c.z),
      zmax = Math.max(a.z, b.z, c.z)
    const plane = (x, z) => {
      if (x < xmin - 1e-6 || x > xmax + 1e-6 || z < zmin - 1e-6 || z > zmax + 1e-6) return -Infinity
      const u = ((x - a.x) * ez - (z - a.z) * ex) / det,
        v = (dx * (z - a.z) - dz * (x - a.x)) / det
      if (u < -0.000001 || v < -0.000001 || u + v > 1.000001) return -Infinity
      return a.y + (b.y - a.y) * u + (c.y - a.y) * v
    }
    faces.add(plane, xmin, zmin, xmax, zmax, 0.001)
    for (let x = Math.ceil(xmin / 2) * 2; x <= xmax; x += 2)
      for (let z = Math.ceil(zmin / 2) * 2; z <= zmax; z += 2) {
        const y = plane(x, z)
        if (isFinite(y)) cut(x, z, y)
      }
  }
  for (const { rows } of strips) {
    let last
    for (const p of rows) {
      p.left.y = p.right.y = p.y
      intersectEdges(p.left, p.right)
      cut(p.right.x, p.right.z, p.y)
      if (last) {
        intersectEdges(last.left, p.left)
        intersectEdges(last.right, p.right)
        intersectEdges(last.right, p.left)
        triangle(last.left, last.right, p.left)
        triangle(last.right, p.right, p.left)
      }
      last = p
    }
  }
  // Only the gap between outward-facing edges needs a fan. Its end
  // vertices are the actual strip corners, shared by the mesh and deck.
  for (const { exits } of nodesByPoint.values()) {
    if (exits.length < 2) continue
    exits.sort((a, b) => a.heading - b.heading)
    for (let i = 0; i < exits.length; i++) {
      const a = exits[i],
        b = exits[(i + 1) % exits.length]
      const gap = b.heading - a.heading + (i === exits.length - 1 ? 2 * Math.PI : 0) - Math.PI
      if (gap <= 1e-6) continue
      const center = a.row,
        rim = [a.left],
        count = Math.max(2, Math.ceil(gap / maxStep))
      for (let j = 1; j < count; j++) {
        const t = j / count,
          theta = a.heading + Math.PI / 2 + gap * t
        const r = mix(a.radius, b.radius, t * t * (3 - 2 * t))
        rim.push({ x: center.x + r * Math.cos(theta), z: center.z + r * Math.sin(theta), y: center.y })
      }
      rim.push(b.right)
      for (let j = 1; j < rim.length; j++) {
        intersectEdges(center, rim[j])
        intersectEdges(rim[j - 1], rim[j])
        triangle(center, rim[j - 1], rim[j])
      }
      joins.push({ center, rim })
    }
  }
  for (const [i, d] of cuts) heights[i] -= d
  function deck(x, z) {
    let y = -Infinity
    for (const plane of faces.at(x, z)) y = Math.max(y, plane(x, z))
    return y
  }
  return { strips, joins, deck }
}
