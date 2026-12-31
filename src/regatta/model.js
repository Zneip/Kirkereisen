import * as T from 'three'
import { bake, box, oval, part } from '../kayak/model.js'
import { gates } from './race.js'

const ink = 0x113552,
  white = 0xfffae8,
  gold = 0xffbc23
const colors = [0xff541c, 0x069d9c, 0x8b59e9]
function line(group, a, b, r = 0.013, color = ink) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const m = part(group, new T.CylinderGeometry(r, r, start.distanceTo(end), 6), color)
  m.position.copy(start).lerp(end, 0.5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
}
function panels() {
  const vertices = [],
    colors = []
  function face(color, ...points) {
    const c = new T.Color(color)
    for (const p of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      vertices.push(...points[p])
      colors.push(c.r, c.g, c.b)
    }
  }
  function mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return new T.Mesh(g, cloth)
  }
  return { face, mesh }
}
const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })

function hull(color) {
  const deck = new T.Group()
  const { face, mesh } = panels()
  const frames = [
    [-2.45, 0.018, 0.62],
    [-1.66, 0.52, 0.52],
    [-0.6, 0.86, 0.49],
    [0.55, 0.92, 0.46],
    [1.53, 0.8, 0.44],
    [2.06, 0.64, 0.47],
  ]
  for (const s of [-1, 1]) {
    let previous
    for (const [z, r, h] of frames) {
      const x = s * r
      const row = [
        [0, -0.28, z],
        [x * 0.82, -0.095, z],
        [x * 0.95, 0.17, z],
        [x, h - 0.12, z],
        [x, h - 0.06, z],
        [x, h, z],
        [x * 0.91, h + 0.01, z],
        [0, h, z],
      ]
      const palette = [ink, color, white, ink, white, 0xd8843d, 0xffdf9d]
      if (previous)
        for (let i = 0; i < palette.length; i++)
          face(palette[i], previous[i], row[i], row[i + 1], previous[i + 1])
      if (z === 2.06) for (let i = 0; i < 6; i++) face(i < 2 ? color : white, row[7], row[i], row[i + 1])
      previous = row
    }
    line(deck, [s * 0.78, 0.48, 0.2], [0, 4.8, -0.59])
    for (const [z, w, y] of [
      [-1.54, 0.52, 0.54],
      [1.7, 0.7, 0.46],
    ]) {
      line(deck, [s * w, y, z], [s * w, y + 0.27, z], 0.023, white)
      line(deck, [s * w, y + 0.27, z], [s * 0.86, 0.74, 0.14], 0.012, white)
    }
    line(deck, [s * 0.86, 0.46, 0.14], [s * 0.86, 0.74, 0.14], 0.021, white)
    oval(deck, white, s * 0.71, 0.37, 1.78, 0.09, 0.18, 0.09)
  }
  box(deck, ink, 0, 0.475, 0.97, 1.17, 0.05, 1.78)
  for (const z of [0.4, 1.48]) box(deck, 0xb66a2e, 0, 0.54, z, 1.46, 0.075, 0.24)
  box(deck, white, 0, 0.56, -0.24, 1.06, 0.2, 0.87)
  box(deck, 0x1f6c82, 0, 0.67, -0.24, 0.74, 0.03, 0.54)
  line(deck, [0, 0.5, -0.59], [0, 5.48, -0.59], 0.044, ink)
  line(deck, [0, 0.6, -2.43], [0, 4.95, -0.59])
  box(deck, ink, 0, 0.13, 2.15, 0.075, 0.76, 0.21)
  line(deck, [0, 0.49, 2.14], [0, 0.74, 0.93], 0.034, 0x8b4822)
  const ring = part(deck, new T.TorusGeometry(0.187, 0.052, 6, 20), color, 0.38, 0.323, 2.095)
  ring.rotation.z = 0.3
  const result = new T.Group()
  result.add(mesh(), bake(deck))
  return result
}

// Triangular panels with a curved chord. The headsail pivots along its
// sloping forestay. Both sails change tack as the wind crosses the bow.
function canvas(color, jib) {
  const { face, mesh } = panels()
  function point(u, v) {
    const w = (jib ? 1.52 : 2.48) * (1 - 0.965 * v)
    return [0.135 * w * Math.sin(Math.PI * u), v * (jib ? 4.47 : 4.03) + u * w * 0.05, w * u]
  }
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const v = i / 12,
        u = j / 8
      const c = jib
        ? i === 1 || i === 9
          ? color
          : white
        : i === 0 || i === 8
          ? ink
          : i === 1 || i === 9
            ? gold
            : i > 9 || i === 2 || i === 3 || j === 0
              ? color
              : white
      face(c, point(u, v), point(u + 1 / 8, v), point(u + 1 / 8, v + 1 / 12), point(u, v + 1 / 12))
    }
  return mesh()
}
export function yacht(id, explorer) {
  const color = colors[id],
    root = hull(color)
  const main = new T.Group(),
    luff = new T.Group(),
    jib = new T.Group()
  main.position.set(0, 1.3, -0.59)
  main.add(canvas(color, false))
  line(main, [0, 0, 0], [0, 0.12, 2.51], 0.035)
  luff.position.set(0, 0.66, -2.39)
  luff.rotation.x = 0.395
  luff.add(jib)
  jib.add(canvas(color, true))
  const flag = panels()
  flag.face(color, [0, 0, 0], [0, 0.21, 0], [0, 0.11, 0.65])
  const pennant = flag.mesh()
  pennant.position.set(0, 5.29, -0.59)
  root.add(main, luff, pennant)
  const jacket = new T.Group()
  oval(jacket, ink, 0, 0.04, 0, 0.26, 0.15, 0.17)
  oval(jacket, gold, 0, 0.26, 0, 0.246, 0.283, 0.168)
  for (const sign of [-1, 1]) {
    box(jacket, ink, sign * 0.138, 0.28, 0.01, 0.052, 0.328, 0.29)
    line(jacket, [sign * 0.21, 0.37, 0], [sign * 0.18, 0.16, -0.27], 0.072, ink)
    oval(jacket, 0xffb589, sign * 0.18, 0.16, -0.27, 0.075)
  }
  const crew = new T.Group()
  const head = explorer.getObjectByName('Head').clone()
  head.scale.setScalar(0.64)
  head.rotation.y = Math.PI
  head.position.set(0, 0.47, -0.01)
  crew.add(head, bake(jacket))
  crew.position.set(0, 0.57, 1.48)
  root.add(crew)
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  function pose(b, windFrom, t) {
    const phase = t * 2.6 + id * 2
    root.position.set(b.x, -0.54 + 0.047 * Math.sin(phase), b.z)
    root.rotation.set(
      0.035 * Math.sin(phase + 1),
      -Math.PI / 2 - b.angle,
      -b.heel + 0.024 * Math.sin(t * 1.73 + id),
      'YXZ',
    )
    for (const sail of [main, jib]) {
      sail.rotation.y = b.boom * (sail === main ? 1 : 0.8) + Math.sin(phase * 1.31) * 0.018
      sail.scale.x = Math.tanh(b.boom * 6)
    }
    crew.position.x = -Math.tanh(b.boom * 5) * 0.41
    crew.rotation.z = b.heel * 1.42
    pennant.rotation.y = b.angle - windFrom + 0.12 * Math.sin(phase * 4)
  }
  // Only the sailing boat carries the player. Copies share the hull and sail meshes.
  function mooring() {
    pose({ x: 0, z: 0, angle: 0, heel: 0, boom: 0.19 }, 1.1, 0)
    const boat = new T.Group()
    for (const part of root.children) if (part !== crew) boat.add(part.clone())
    return boat
  }
  return { root, pose, mooring }
}

function buoy(color) {
  const g = new T.Group()
  oval(g, ink, 0, 0.18, 0, 0.64, 0.39, 0.64)
  part(g, new T.CylinderGeometry(0.28, 0.55, 1.05, 12), color, 0, 0.82)
  part(g, new T.CylinderGeometry(0.38, 0.42, 0.19, 12), white, 0, 0.94)
  line(g, [0, 1, 0], [0, 3.33, 0], 0.058, ink)
  box(g, color, 0.64, 2.83, 0, 1.33, 0.91, 0.055)
  box(g, white, 0.6, 2.83, 0, 0.18, 0.92, 0.065)
  oval(g, gold, 0, 3.38, 0, 0.13)
  return bake(g)
}
export function markers(scene) {
  const marks = new T.Group()
  const models = [buoy(0xff471d), buoy(0x00b68a)]
  const dashes = new T.Group()
  for (let i = -7; i <= 7; i++) box(dashes, 0xffde63, i, 0.08, 0, 0.54, 0.058, 0.18)
  const stripe = bake(dashes)
  marks.add(stripe)
  const pointer = new T.Group()
  for (const s of [-1, 1]) {
    line(pointer, [s * 1.16, 1, 0], [0, 0, 0], 0.24, ink)
    line(pointer, [s * 1.16, 1, 0.16], [0, 0, 0.16], 0.2, gold)
  }
  const arrow = bake(pointer)
  marks.add(arrow)
  const pairs = gates.map((g) =>
    models.map((m, i) => {
      const obj = m.clone()
      const u = (i ? 1 : -1) * g.radius
      obj.position.set(g.x - g.dz * u, -0.54, g.z + g.dx * u)
      obj.rotation.y = Math.atan2(-g.dx, -g.dz) + (i ? 0 : Math.PI)
      marks.add(obj)
      return obj
    }),
  )
  scene.add(marks)
  return (x, z, t, current = -1, cruising = false) => {
    // Only the start gate is active on the untimed sail to the race.
    marks.visible = !cruising || current === 0
    if (!marks.visible) return
    arrow.visible = false
    for (const [i, g] of gates.entries()) {
      const distance = Math.hypot(x - g.x, z - g.z)
      const visible = (!cruising || i === current) && distance < (i === current ? 150 : 94)
      for (const obj of pairs[i]) {
        obj.visible = visible
        if (visible) obj.position.y = -0.53 + 0.06 * Math.sin(t * 2.6 + i)
      }
      if (i === current) {
        stripe.position.set(g.x, -0.54, g.z)
        stripe.rotation.y = Math.atan2(-g.dx, -g.dz)
        arrow.visible = distance > 9
        arrow.rotation.y = Math.atan2(x - g.x, z - g.z)
        arrow.position.set(g.x, 2.95 + 0.22 * Math.sin(t * 3), g.z)
        arrow.scale.setScalar(Math.min(1.55, distance / 32))
      }
    }
    stripe.visible = current >= 0
  }
}

// Keep the two rivals' wakes visible even when the ferry shader is tracking the player.
export function wakes(scene) {
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xd2f9ff }),
    108,
  )
  spray.frustumCulled = false
  scene.add(spray)
  const dot = new T.Object3D()
  return (boats, time) => {
    let count = 0
    for (const b of boats) {
      if (b.speed < 0.7) continue
      const dx = Math.cos(b.angle),
        dz = Math.sin(b.angle)
      const power = Math.min(1, b.speed / 7)
      for (let i = 0; i < 36; i++) {
        const age = (i * 0.381 + time * 0.95) % 1
        const trail = -0.8 + age * 7 * power
        const side = (i % 2 ? 1 : -1) * (0.77 + age * 1.22 + Math.sin(i * 15) * 0.14)
        dot.position.set(
          b.x - trail * dx - side * dz,
          -0.51 + 0.09 * (1 - age) * Math.abs(Math.sin(i)),
          b.z - trail * dz + side * dx,
        )
        dot.rotation.y = -b.angle
        const scale = (1 - age) * power
        dot.scale.set(0.28 * scale, 0.064 * scale, 0.098 * scale)
        dot.updateMatrix()
        spray.setMatrixAt(count++, dot.matrix)
      }
    }
    spray.count = count
    spray.visible = count > 0
    spray.instanceMatrix.needsUpdate = true
  }
}
