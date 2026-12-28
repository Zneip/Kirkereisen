import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
const graphite = 0x173448,
  metal = 0xb6d1d7,
  vanilla = 0xfff5d2
const tangerine = 0xff7824,
  mango = 0xffc12d,
  ocean = 0x087286,
  red = 0xd53e20
const up = V(0, 1, 0)

// Local axes are right, up, aft. Both halves use the same stations and a
// curved airfoil. Twist increases toward the tips, battens follow the cloth.
function station(sign, span, chord) {
  const edge = -1.84 + span * 2.65
  const depth = 2.78 - 1.88 * span + 0.16 * Math.sin(Math.PI * span)
  const camber = Math.sin(Math.PI * Math.pow(chord, 0.76)) * (0.27 - 0.17 * span)
  const billow = Math.sin(Math.PI * chord) * 0.018 * Math.cos(Math.PI * span * 20)
  return V(
    sign * 4.08 * span,
    0.93 + camber + billow + 0.15 * span * span + chord * (0.22 * span - 0.105),
    edge + depth * chord,
  )
}

export function wing(assets) {
  const root = new T.Group()
  const parts = [],
    color = new T.Color()
  const add = (shape, c) => {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    const rgb = new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    color.set(c)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, color.r, color.g, color.b)
    g.setAttribute('color', rgb)
    parts.push(g)
  }
  function tube(a, b, r, c) {
    const v = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5)
    const g = new T.CylinderGeometry(r, r, v.length(), 7)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v.normalize()))
    add(g.translate(mid.x, mid.y, mid.z), c)
  }
  function panel(a, b, c, d, paint) {
    const g = new T.BufferGeometry().setFromPoints([a, b, c, c, d, a])
    g.computeVertexNormals()
    add(g, paint)
  }
  for (const side of [-1, 1]) {
    const at = (u, t) => station(side, u, t)
    const cuts = [0, 0.06, 0.14, 0.28, 0.4, 0.54, 0.62, 0.72, 0.78, 0.86, 0.94, 1]
    for (let i = 0; i < 40; i++) {
      const a = i / 40,
        b = (i + 1) / 40
      for (let j = 1; j < cuts.length; j++) {
        const c = cuts[j - 1],
          d = cuts[j]
        const paint =
          d <= 0.06
            ? red
            : d <= 0.14
              ? tangerine
              : d > 0.94
                ? graphite
                : a >= 0.925
                  ? red
                  : a >= 0.85
                    ? mango
                    : a >= 0.8
                      ? vanilla
                      : d <= 0.54
                        ? a < 0.125
                          ? mango
                          : tangerine
                        : d <= 0.62
                          ? mango
                          : d <= 0.72
                            ? vanilla
                            : d <= 0.78
                              ? ocean
                              : graphite
        panel(at(a, c), at(b, c), at(b, d), at(a, d), paint)
      }
      tube(at(a, 0), at(b, 0), 0.047, tangerine)
      tube(at(a, 1), at(b, 1), 0.018, graphite)
    }
    for (let i = 1; i <= 10; i++)
      for (let k = 1; k < cuts.length; k++)
        tube(at(i / 10, cuts[k - 1]), at(i / 10, cuts[k]), 0.008, i === 10 ? vanilla : 0xb75526)
    const grip = V(side * 0.84, -0.48, -0.1)
    tube(V(0, 0.93, -0.08), grip, 0.035, metal)
    tube(grip, V(side * 0.23, -0.49, -0.1), 0.042, graphite)
    tube(grip, at(0.77, 0.11), 0.009, graphite)
    tube(grip, V(0, 0.95, -1.8), 0.008, metal)
    tube(grip, V(0, 0.87, 1.27), 0.008, metal)
    tube(V(0, 1.91, 0.04), at(0.74, 0.17), 0.008, metal)
    tube(V(side * 0.18, 0.96, 0.02), V(side * 0.21, 0.03, 0.25), 0.031, graphite)
    tube(V(side * 0.18, 0.96, 0.02), V(side * 0.21, 0.07, -0.18), 0.021, graphite)
  }
  tube(V(-0.27, -0.49, -0.1), V(0.27, -0.49, -0.1), 0.034, metal)
  tube(V(0, 0.95, -1.85), V(0, 0.87, 1.32), 0.042, graphite)
  tube(V(0, 0.91, 0.08), V(0, 1.91, 0.04), 0.024, graphite)
  tube(V(0, 1.91, 0.04), V(0, 0.95, -1.84), 0.009, metal)
  tube(V(0, 1.91, 0.04), V(0, 0.86, 1.32), 0.009, metal)
  const sail = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 }),
  )
  root.add(sail)
  if (!assets) return { root }
  const rider = new T.Group()
  rider.rotation.set(1.32, Math.PI, 0, 'YXZ')
  rider.position.set(0, -0.25, 1.04)
  for (const name of ['Torso', 'ThighR', 'ThighL']) rider.add(assets.getObjectByName(name).clone())
  rider.getObjectByName('Head').rotation.x = -0.92
  for (const side of ['R', 'L']) {
    rider.getObjectByName('Arm' + side).rotation.x = -1.04
    rider.getObjectByName('Forearm' + side).rotation.x = -0.72
    rider.getObjectByName('Boot' + side).rotation.x = 0.17
  }
  root.add(rider)
  return { root, rider }
}
