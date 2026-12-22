import * as T from 'three'
import { distance, roadDistance, surface, water, zone } from './world.js'

// The flat clearing east of Verdalsøra chapel. IDs are row-major in the save.
const step = 0.25,
  columns = 36,
  rows = 52
export const cells = columns * rows
export const lawnCenter = [273, -137.5]
export const bjornCenter = [215, 65]
export const mowerSpeed = 4.35
const radius = 0.61
const finish = Math.ceil(cells * 0.95) // Spare the player the last isolated tufts.
export const mownPercent = (n) => (n >= finish ? 100 : Math.floor((n * 100) / cells))
const point = (id, center) => [
  center[0] + ((id % columns) + 0.5 - columns / 2) * step,
  center[1] + (Math.floor(id / columns) + 0.5 - rows / 2) * step,
]
export const onLawn = ([x, z], margin = 0, center = lawnCenter) =>
  Math.abs(x - center[0]) < (columns * step) / 2 + margin &&
  Math.abs(z - center[1]) < (rows * step) / 2 + margin

export function lawnGuide(pos, center, title, count, hint) {
  const percent = mownPercent(count)
  const near = onLawn(pos, 3, center)
  return {
    point: !near ? center : percent >= 80 ? hint : null,
    title: title + ' · ' + percent + ' %',
    label: !near ? 'Til plenen' : percent >= 80 ? 'Siste gresstuster' : 'Klipp i striper',
    progress: percent,
  }
}

// Sweep the cutting deck, not the hiker. Revisiting a cell doesn't count twice.
export function cutting(saved, onCut = () => {}, center = lawnCenter) {
  const west = center[0] - (columns * step) / 2,
    north = center[1] - (rows * step) / 2
  const trimmed = new Set(saved)
  function sweep(a, b) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len2 = dx * dx + dz * dz
    const first = (u, v, origin) => Math.max(0, Math.floor((Math.min(u, v) - radius - origin) / step))
    const last = (u, v, origin, n) =>
      Math.min(n - 1, Math.floor((Math.max(u, v) + radius - origin) / step))
    const right = last(a[0], b[0], west, columns),
      bottom = last(a[1], b[1], north, rows)
    for (let j = first(a[1], b[1], north); j <= bottom; j++) {
      for (let i = first(a[0], b[0], west); i <= right; i++) {
        const id = j * columns + i
        if (trimmed.has(id)) continue
        const [x, z] = point(id, center)
        const t = len2 ? T.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1) : 0
        if ((x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2 > radius * radius) continue
        trimmed.add(id)
        saved.push(id)
        onCut(id)
      }
    }
    return trimmed.size >= finish
  }
  function nearest(pos) {
    let best = Infinity,
      aim = null
    for (let i = 0; i < cells; i++) {
      if (trimmed.has(i)) continue
      const p = point(i, center),
        d = distance(p, pos)
      if (d < best) {
        best = d
        aim = p
      }
    }
    return aim
  }
  return { sweep, nearest }
}

// Tile only the render data. The mower and saved cuts still use row-major IDs.
function meadow(scene, center) {
  const west = center[0] - (columns * step) / 2,
    north = center[1] - (rows * step) / 2
  const vertices = [],
    colors = []
  function tri(a, b, c, r, g, b2) {
    vertices.push(...a, ...b, ...c)
    for (const v of [r, g, b2]) colors.push(v, v, v)
  }
  const e = step * 0.505
  tri([-e, 0, -e], [e, 0, e], [e, 0, -e], 0.83, 0.83, 0.83)
  tri([e, 0, e], [-e, 0, -e], [-e, 0, e], 0.83, 0.83, 0.83)
  for (let k = 0; k < 8; k++) {
    const a = k * 2.4,
      x = Math.cos(a) * 0.041 * Math.sqrt(k),
      z = Math.sin(a) * 0.041 * Math.sqrt(k)
    const dx = Math.sin(a) * 0.038,
      dz = Math.cos(a) * 0.038,
      h = 0.33 + 0.045 * (k % 5)
    const left = [x - dx, 0, z - dz],
      right = [x + dx, 0, z + dz]
    const u = [x - dx * 0.8 + 0.023, h * 0.6, z - dz * 0.8],
      v = [x + dx * 0.8 + 0.023, h * 0.6, z + dz * 0.8]
    tri(left, right, u, 0.39, 0.38, 1)
    tri(right, v, u, 0.39, 1, 1)
    tri(u, v, [x + 0.085 + dz, h, z - dx], 1, 1, 1.8)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const far = geo.clone()
  far.setDrawRange(0, (2 + 4 * 3) * 3) // floor and four blades instead of eight
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const tiles = Array.from({ length: 4 }, () => {
    const field = new T.InstancedMesh(geo, material, cells / 4)
    field.name = center === lawnCenter ? 'Pers plen' : 'Bjørns plen'
    field.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return field
  })
  const dirty = new Set()
  const m = new T.Object3D(),
    color = new T.Color()
  function change(i, short) {
    const [x, z] = point(i, center),
      seed = (Math.sin(i * 37.9) * 7326.2) % 1
    m.position.set(x, surface(x, z) + 0.018, z)
    m.rotation.y = Math.PI * 0.5 * (i % 4)
    m.scale.y = short ? 0.055 : 0.96 + seed * 0.26
    m.updateMatrix()
    const row = Math.floor(i / columns), col = i % columns
    const field = tiles[Number(col >= columns / 2) + 2 * Number(row >= rows / 2)]
    const slot = (row % (rows / 2)) * (columns / 2) + col % (columns / 2)
    field.setMatrixAt(slot, m.matrix)
    field.setColorAt(
      slot,
      color
        .setHex(short ? (Math.floor((i % columns) / 4) % 2 ? 0xbde45f : 0xb2dd57) : 0x80b63e)
        .multiplyScalar(1 + seed * (short ? 0.035 : 0.18)),
    )
    dirty.add(field)
    // Three merges adjacent ranges on upload. Preserve pending writes on culled tiles.
    if (field.boundingSphere) {
      field.instanceMatrix.addUpdateRange(slot * 16, 16)
      field.instanceColor.addUpdateRange(slot * 3, 3)
    }
  }
  function flush() {
    for (const field of dirty) {
      if (!field.boundingSphere) {
        field.instanceColor.setUsage(T.DynamicDrawUsage)
        field.computeBoundingSphere()
        field.boundingSphere.radius += .7 // allow a saved, short lawn to grow back
      }
      field.instanceMatrix.needsUpdate = true
      field.instanceColor.needsUpdate = true
    }
    dirty.clear()
  }
  function detail([x,z]) {
    for (const field of tiles) {
      const c = field.boundingSphere.center
      const d2 = (x - c.x) ** 2 + (z - c.z) ** 2
      if (d2 > 34 ** 2) field.geometry = far
      else if (d2 < 31 ** 2) field.geometry = geo
    }
  }
  const plot = new T.Group()
  plot.add(...tiles)
  scene.add(plot)
  // Small white-tipped stakes mark the four corners without blocking turns.
  const post = new T.BoxGeometry(0.085, 0.58, 0.085),
    tip = new T.BoxGeometry(0.096, 0.14, 0.096)
  const wood = new T.MeshLambertMaterial({ color: 0xb17641 }),
    paint = new T.MeshLambertMaterial({ color: 0xfff4d6 })
  for (const x of [west - 0.08, west + columns * step + 0.08])
    for (const z of [north - 0.08, north + rows * step + 0.08]) {
      const stick = new T.Mesh(post, wood),
        cap = new T.Mesh(tip, paint)
      stick.position.set(x, surface(x, z) + 0.29, z)
      cap.position.copy(stick.position)
      cap.position.y += 0.22
      plot.add(stick, cap)
    }
  return { change, flush, detail, plot }
}

// A bounded strip of freshly mown grass for the drive back. Leave paths and water intact.
function track(scene, center) {
  const count = 850
  const xyz = new T.BufferAttribute(new Float32Array(count * 18), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(count * 18), 3)
  const edge = new T.Color(0x97c74d),
    centre = new T.Color(0xbce769)
  for (let i = 0; i < colors.count; i++) {
    const c = i % 6 === 1 || i % 6 === 4 ? centre : edge
    colors.setXYZ(i, c.r, c.g, c.b)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', xyz)
  geo.setAttribute('color', colors)
  const indices = []
  for (let i = 0; i < count * 6; i += 6)
    indices.push(i, i + 3, i + 1, i + 1, i + 3, i + 4, i + 1, i + 4, i + 2, i + 2, i + 4, i + 5)
  geo.setIndex(indices)
  const ribbon = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -1,
    }),
  )
  ribbon.frustumCulled = false
  ribbon.name = 'Klippespor'
  scene.add(ribbon)
  let total = 0,
    previous = null,
    lastNormal = null
  function reset() {
    total = 0
    previous = lastNormal = null
    geo.setDrawRange(0, 0)
    ribbon.visible = false
  }
  reset()
  function add(p) {
    if (!p) {
      previous = lastNormal = null
      return
    }
    const [x, z] = p
    const len = previous ? distance(p, previous) : Infinity
    if (len < 0.155) return
    if (onLawn(p, 0.1, center) || roadDistance(x, z) < 2 || water(zone(x, z))) {
      previous = lastNormal = null
      return
    }
    if (len < 1.4) {
      const normal = [((z - previous[1]) * 0.51) / len, ((previous[0] - x) * 0.51) / len]
      let index = (total % count) * 6
      for (const [u, v, n] of [
        [...previous, lastNormal ?? normal],
        [x, z, normal],
      ]) {
        for (let j = -1; j <= 1; j++) {
          const a = u + j * n[0],
            b = v + j * n[1]
          xyz.setXYZ(index++, a, surface(a, b) + 0.024, b)
        }
      }
      lastNormal = normal
      total++
      xyz.needsUpdate = true
      geo.setDrawRange(0, 12 * Math.min(total, count))
      ribbon.visible = true
    } else lastNormal = null
    previous = [x, z]
  }
  return { add, reset }
}

export function lawn(scene, s, save, center = lawnCenter) {
  let turf,
    trail,
    cut,
    last = null,
    changed = false,
    checkpoint = 0
  function reset() {
    cut = null
    last = null
    changed = false
    checkpoint = 0
    if (turf) turf.plot.visible = false
    trail?.reset()
  }
  function begin() {
    // The meadow can have loaded before the player picked up the mower.
    cut = null
    s.per = 'mowing'
    save()
  }
  function update(time, pos, deck) {
    if (deck) {
      if (s.per === 'found' && onLawn(deck, radius, center)) begin()
      trail ??= track(scene, center)
      trail.add(deck)
    } else trail?.add(null)
    if (!onLawn(pos, 42, center)) {
      if (turf) turf.plot.visible = false
      last = null
      return false
    }
    if (!cut) {
      turf ??= meadow(scene, center)
      const finished = ['finished', 'paid'].includes(s.per)
      const done = new Set(s.lawn)
      for (let i = 0; i < cells; i++) turf.change(i, finished || done.has(i))
      turf.flush()
      cut = cutting(
        s.lawn,
        (i) => {
          turf.change(i, true)
          changed = true
        },
        center,
      )
    }
    turf.plot.visible = true
    turf.detail(pos)
    if (!deck || s.per !== 'mowing') {
      last = null
      return false
    }
    if (onLawn(deck, 1, center) && cut.sweep(!last || distance(deck, last) > 1.4 ? deck : last, deck)) {
      for (let i = 0; i < cells; i++) turf.change(i, true)
      turf.flush()
      last = null
      return true
    }
    if (changed) {
      turf.flush()
      changed = false
      if (time >= checkpoint) {
        save(false)
        checkpoint = time + 0.6
      }
    }
    last ??= [0, 0]
    last[0] = deck[0]
    last[1] = deck[1]
    return false
  }
  return { update, reset, begin, nearest: (pos) => cut?.nearest(pos) }
}
