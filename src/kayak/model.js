import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const materials = new Map()
export function part(parent, shape, color, x = 0, y = 0, z = 0) {
  if (!materials.has(color))
    materials.set(color, new T.MeshLambertMaterial({ color, flatShading: true, side: T.DoubleSide }))
  const m = new T.Mesh(shape, materials.get(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 14, 10)
export function box(parent, c, x, y, z, w, h, d) {
  const m = part(parent, cube, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function oval(parent, c, x, y, z, w, h = w, d = w) {
  const m = part(parent, sphere, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
const paint = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
// Bake the small fixed pieces of a boat, gate or tree down to one draw call.
export function bake(group) {
  const pieces = []
  group.updateMatrixWorld(true)
  group.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(m.matrixWorld)
    g.deleteAttribute('uv')
    const color = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    const c = m.material.color
    for (let i = 0; i < color.count; i++) color.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', color)
    pieces.push(g)
  })
  return new T.Mesh(mergeGeometries(pieces), paint)
}

const ink = 0x102e42,
  cream = 0xfff5ce,
  orange = 0xff6618,
  gold = 0xffc122,
  blue = 0x1074a0
const vec = (...args) => new T.Vector3(...args)
const up = vec(0, 1, 0)
function link(mesh, a, b) {
  const d = b.clone().sub(a)
  mesh.scale.y = d.length()
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.quaternion.setFromUnitVectors(up, d.normalize())
  return mesh
}
function rod(root, c, r, a, b) {
  return link(part(root, new T.CylinderGeometry(r, r, 1, 10), c), vec(...a), vec(...b))
}

export function hull() {
  const g = new T.Group()
  // Cross-sections from raised bow to stern. Separate deck, rail, seam and keel.
  const steps = [
    [-1.21, 0.022, 0.163],
    [-1.01, 0.149, 0.076],
    [-0.67, 0.286, 0.016],
    [-0.32, 0.37, 0],
    [0, 0.4, 0],
    [0.39, 0.376, 0],
    [0.75, 0.274, 0.014],
    [1.04, 0.136, 0.079],
    [1.2, 0.021, 0.123],
  ]
  for (const side of [-1, 1]) {
    let last
    for (const [z, w, h] of steps) {
      const row = [
        [0, 0.195],
        [0.57, 0.17],
        [0.88, 0.144],
        [1, 0.104],
        [0.993, 0.063],
        [0.957, 0.038],
        [0.74, -0.102],
        [0, -0.158],
      ].map(([u, y]) => vec(side * w * u, y + h, z))
      const colors = [z < -0.3 ? gold : orange, orange, 0xff4121, cream, ink, 0xeb3c19, 0x7c261f]
      if (last)
        for (let j = 0; j < colors.length; j++) {
          const shape = new T.BufferGeometry().setFromPoints([
            last[j],
            last[j + 1],
            row[j],
            row[j],
            last[j + 1],
            row[j + 1],
          ])
          shape.computeVertexNormals()
          part(g, shape, colors[j])
        }
      last = row
    }
    for (const z of [-0.91, 0.61]) {
      rod(g, ink, 0.012, [side * 0.14, 0.213, z], [-side * 0.19, 0.207, z + 0.21])
      for (const end of [0, 0.21]) oval(g, ink, side * (end ? 0.19 : 0.14), 0.201, z + end, 0.026)
    }
    rod(g, cream, 0.018, [side * 0.057, 0.285, 1.058], [side * 0.096, 0.24, 0.929])
  }
  oval(g, ink, 0, 0.18, 0.035, 0.328, 0.095, 0.496)
  oval(g, 0x284859, 0, 0.216, 0.035, 0.294, 0.071, 0.438)
  rod(g, ink, 0.019, [-0.064, 0.296, 1.054], [0.064, 0.296, 1.054])
  return bake(g)
}

export function paddle() {
  const shaft = new T.Group()
  rod(shaft, ink, 0.024, [-1, 0, 0], [1, 0, 0])
  for (const side of [-1, 1]) {
    rod(shaft, cream, 0.025, [side * 0.68, 0, 0], [side * 0.78, 0, 0])
    oval(shaft, 0xff7413, side * 1.028, 0, 0, 0.259, 0.119, 0.03)
    oval(shaft, gold, side * 1.074, 0, 0.016, 0.202, 0.094, 0.022)
    oval(shaft, 0xff701b, side * 0.994, 0, 0.039, 0.206, 0.014, 0.016)
  }
  return bake(shaft)
}

export function kayak(explorer) {
  const boat = new T.Group(),
    body = new T.Group(),
    jacket = new T.Group()
  boat.add(hull(), body)
  body.position.set(0, 0.23, 0.1)
  oval(jacket, blue, 0, 0.197, 0, 0.253, 0.265, 0.164)
  oval(jacket, orange, 0, 0.229, 0, 0.274, 0.224, 0.192)
  for (const side of [-1, 1]) {
    box(jacket, ink, side * 0.139, 0.28, 0, 0.053, 0.32, 0.334).rotation.z = -0.1 * side
    box(jacket, cream, side * 0.139, 0.35, 0.173, 0.052, 0.083, 0.012)
    oval(jacket, orange, side * 0.176, 0.381, 0, 0.092, 0.066, 0.149)
  }
  oval(jacket, ink, 0, 0.162, 0, 0.277, 0.047, 0.194)
  box(jacket, cream, 0, 0.263, 0.191, 0.169, 0.044, 0.017)
  body.add(bake(jacket))
  const head = explorer.getObjectByName('Head').clone()
  head.rotation.y = Math.PI
  head.scale.setScalar(0.635)
  head.position.set(0, 0.407, -0.026)
  body.add(head)
  const rig = new T.Group()
  const arms = []
  for (const side of [-1, 1]) {
    const hand = oval(rig, 0xffbc80, side * 0.393, 0, 0, 0.077, 0.072, 0.069)
    const arm = part(body, new T.CylinderGeometry(0.081, 0.088, 1, 10), blue)
    const joint = oval(body, blue, 0, 0, 0, 0.087)
    const fore = part(body, new T.CylinderGeometry(0.081, 0.064, 1, 10), 0x164b72)
    arms.push({ side, arm, joint, fore, hand })
  }
  rig.add(paddle())
  body.add(rig)
  function stroke(phase, power, lean) {
    const roll = Math.sin(phase) * power,
      sweep = Math.cos(phase) * power
    body.rotation.set(-0.07 - 0.045 * sweep * sweep, -sweep * 0.23, roll * 0.06 - lean * 0.44, 'YXZ')
    head.rotation.y = Math.PI + sweep * 0.23
    rig.position.set(0, 0.306 - 0.054 * Math.abs(roll), -0.34)
    rig.rotation.set(0, 0.17 * sweep, 0.58 * roll, 'YXZ')
    rig.updateMatrix()
    for (const { side, arm, joint, fore, hand } of arms) {
      const wrist = hand.position.clone().applyMatrix4(rig.matrix)
      const shoulder = vec(side * 0.221, 0.328, 0)
      const axis = wrist.clone().sub(shoulder)
      const span = axis.length()
      axis.normalize()
      const out = vec(side * 0.5, -1, 0.19)
      out.addScaledVector(axis, -axis.dot(out)).normalize()
      const elbow = joint.position
        .copy(shoulder)
        .lerp(wrist, 0.5)
        .addScaledVector(out, Math.sqrt(Math.max(0.003, 0.26 ** 2 - span ** 2 / 4)))
      link(arm, elbow, shoulder)
      link(fore, wrist, elbow)
    }
  }
  return { boat, stroke }
}
