import * as T from 'three'
import { plaque } from './plaque.js'

// Facing the church from the road, just beyond the right-hand cemetery wall.
export const memorial = [342, -128]
export const atMemorial = ([x, z]) => (x - memorial[0]) ** 2 + (z - memorial[1]) ** 2 <= 3.6 ** 2

// Ground footprints in world coordinates. The overhangs are walkable.
const buildings = [
  ['Kulturhus', 314, -137.5, 9.1, 3.98, 1],
  ['Langhus', 329, -143.5, 2.74, 4.18, 1],
  ['Gildehall', 338, -148, 2.21, 3.39, 0.81],
  ['Langhus', 346, -143, 2.04, 3.12, 0.74],
  ['Vedstabel', 316, -130.25, 1, 1.66, 1],
  ['Vedstabel', 325, -137, 0.8, 1.35, 0.8],
  ['Vedstabel', 342, -136.5, 0.75, 1.26, 0.75],
]
export const onSet = (x, z) =>
  x > 302 &&
  x < 351 &&
  z > -154 &&
  z < -124.85 &&
  (buildings.some(([, a, b, w, d]) => Math.abs(a - x) < w + 1.25 && Math.abs(b - z) < d + 1.25) ||
    (x > 306 && x < 324 && z > -141 && z < -126) ||
    (x > 317 && x < 323 && z > -141) ||
    (x > 325 && z < -135))
export function cultureBlocked(x, z) {
  if (x < 304 || x > 350 || z < -153 || z > -128) return false
  return buildings.some(([, a, b, w, d]) => Math.abs(a - x) < w + 0.2 && Math.abs(b - z) < d + 0.2)
}
export function installCentre(library, separate, ground, surface, scene) {
  footpaths(scene, surface)
  for (const [name, x, z, , , scale] of buildings) {
    const labels = name === 'Kulturhus' && typeof document !== 'undefined' ? new T.Group() : null
    const g = separate(x, z, ground(x, z), labels)
    const m = library.getObjectByName(name).clone()
    m.scale.setScalar(scale)
    g.add(m)
    if (labels) {
      const title = plaque(labels, 'STIKLESTAD', 4.67, 0.698, '#fcf4d9', '#243834')
      const label = plaque(labels, 'NASJONALE KULTURSENTER', 4.65, 0.428, '#fcf4d9', '#243834')
      title?.position.set(x + 5.4, g.position.y + 3.19, z + 3.93)
      label?.position.set(x + 5.4, g.position.y + 2.652, z + 3.93)
    }
  }
}

// A gravel approach from the road and a narrower path past the timber stacks.
const paths = [
  [
    [319.2, -123],
    [319.35, -129.5],
    [319.35, -133.65],
  ],
  [
    [319.4, -130],
    [323.5, -132.1],
    [328.8, -135],
    [335, -138],
    [338, -140],
    [345.8, -139.6],
  ],
  [
    [328.8, -135],
    [329, -139.45],
  ],
  [
    [338, -140],
    [338, -144.7],
  ],
]
function footpaths(scene, surface) {
  const vertices = [],
    indices = []
  for (const [i, points] of paths.entries()) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
    const steps = Math.ceil(curve.getLength() * 2)
    for (let j = 0; j <= steps; j++) {
      const p = curve.getPointAt(j / steps),
        dir = curve.getTangentAt(j / steps)
      const w = i ? 0.78 : 1.1 + 1.08 * (j / steps) ** 3
      const k = vertices.length / 3
      for (const side of [-1, 0, 1]) {
        const x = p.x + side * w * dir.z,
          z = p.z - side * w * dir.x
        vertices.push(x, surface(x, z) + 0.042 + i * 0.004, z)
      }
      if (j) indices.push(k - 3, k, k - 2, k, k + 1, k - 2, k - 2, k + 1, k - 1, k + 1, k + 2, k - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const path = new T.Mesh(geo, new T.MeshLambertMaterial({ color: 0xd8ba88, side: T.DoubleSide }))
  path.receiveShadow = true
  scene.add(path)
}
