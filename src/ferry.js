import * as T from 'three'

const white = 0xf5f8f6,
  shade = 0xc2d0d5,
  steel = 0x748795,
  navy = 0x192f55,
  rubber = 0x111e2c,
  glass = 0x183346,
  safety = 0xffb32d,
  orange = 0xf05a29

export const halfLength = 6.32
export const rampLength = 0.82
export const carDeck = 0.095
export const rampPhase = 0.04

// Local +Z faces Levanger. The hull keeps its orientation on the return trip.
export function buildFerry(boat, { mesh, part, batch, group }) {
  boat.name = 'Ferje'
  const box = (...args) => part(boat, ...args)
  const up = new T.Vector3(0, 1, 0)
  function beam(color, a, b, width) {
    const delta = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid = new T.Vector3(...a).addScaledVector(delta, 0.5)
    const m = box(color, ...mid, width, delta.length() + width, width)
    m.quaternion.setFromUnitVectors(up, delta.normalize())
  }
  function rail(x, y, z, dx, dz, n, height = 0.25) {
    for (const h of [height, height / 2])
      beam(white, [x, y + h, z], [x + dx, y + h, z + dz], h === height ? 0.024 : 0.016)
    for (let i = 0; i <= n; i++)
      box(shade, x + (dx * i) / n, y + height / 2, z + (dz * i) / n, 0.023, height, 0.023)
  }

  // Join octagonal waterlines. The same loft makes the splayed wheelhouse
  // windows and the narrow bevelled eaves above them.
  function loft(color, levels) {
    const points = [],
      faces = []
    for (const [y, w, l, a, b = a] of levels) {
      points.push(-w + a, y, l, w - a, y, l)
      points.push(w, y, l - b, w, y, -l + b)
      points.push(w - a, y, -l, -w + a, y, -l)
      points.push(-w, y, -l + b, -w, y, l - b)
    }
    const top = 8 * (levels.length - 1)
    for (let i = 0; i < top; i++) {
      const j = i % 8 === 7 ? i - 7 : i + 1
      faces.push(i, j, j + 8, i, j + 8, i + 8)
    }
    for (let i = 1; i < 7; i++) faces.push(0, i + 1, i, top, top + i, top + i + 1)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    return mesh(boat, g, color, 0, 0, 0)
  }

  // Side elevations in (distance along the deck, height). Cut right through
  // the steel so the open bows can be seen from either side of the fjord.
  function plate(color, x, width, outline, opening) {
    const path = (pts) => pts.map(([z, y]) => new T.Vector2(z, y))
    const shape = new T.Shape(path(outline))
    if (opening) shape.holes.push(new T.Path(path(opening)))
    const g = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
    g.rotateY(-Math.PI / 2)
    mesh(boat, g, color, x + width / 2, 0, 0)
  }

  loft(navy, [
    [-0.85, 1.75, 6.03, 0.27, 0.83],
    [-0.29, 1.93, 6.22, 0.23, 0.76],
    [0.07, 1.99, halfLength, 0.2, 0.42],
  ])
  loft(rubber, [
    [-0.39, 1.985, 6.29, 0.26, 0.78],
    [-0.26, 2.02, 6.33, 0.27, 0.78],
  ])
  loft(0x53636a, [
    [0.069, 1.86, 6.31, 0.23, 0.4],
    [carDeck, 1.86, 6.31, 0.23, 0.4],
  ])
  for (const s of [-1, 1]) {
    box(safety, s * 1.2, 0.098, 0, 0.032, 0.005, 12.37)
    box(navy, s * 1.81, 0.187, 0, 0.36, 0.269, 11.91)
    box(white, s * 1.71, 0.84, 0, 0.52, 1.09, 5.96)
    box(shade, s * 1.43, 0.71, 0, 0.07, 1.23, 5.88)
    for (let j = -2; j <= 2; j++) {
      box(0x96a7af, s * 1.388, 0.69, j * 1.3, 0.06, 1.19, 0.086)
      if (j) {
        const z = j * 2.63
        box(steel, s * 1.985, 0.056, z, 0.042, 0.109, 0.308)
        box(rubber, s * 2.01, 0.056, z, 0.018, 0.062, 0.238)
      }
    }
  }
  for (let j = -7; j <= 7; j++) box(white, 0, 0.098, j * 0.82, 0.028, 0.005, 0.38)

  // Covered car lanes below the saloon, with an outside landing at each end.
  loft(shade, [
    [1.244, 1.95, 2.98, 0.14],
    [1.37, 1.98, 3.02, 0.17],
  ])
  loft(white, [
    [1.36, 1.965, 2.19, 0.18],
    [2.002, 1.965, 2.19, 0.18],
  ])
  loft(white, [
    [2, 2.012, 2.26, 0.22],
    [2.07, 2.012, 2.26, 0.22],
    [2.14, 1.82, 2.1, 0.2],
  ])
  for (const s of [-1, 1]) {
    box(steel, s * 1.971, 1.393, 0, 0.016, 0.028, 4.01)
    for (const end of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = end * (0.414 + 0.349 * i)
        box(glass, s * 1.971, 1.689, z, 0.024, 0.391, 0.285)
        box(0x355463, s * 1.984, 1.817, z, 0.005, 0.101, 0.286)
      }
    }
    box(shade, 1.971 * s, 1.68, 0, 0.032, 0.56, 0.163)
    for (let i = 0; i < 5; i++) box(steel, 1.994 * s, 1.49 + i * 0.098, 0, 0.018, 0.033, 0.152)
    rail(s * 1.58, 2.14, -1.96, 0, 3.92, 9, 0.21)
  }

  for (const end of [-1, 1]) {
    const bow = (pts) => pts.map(([z, y]) => [z * end, y])
    for (const s of [-1, 1]) {
      const wall = bow([
        [2.91, 0.3],
        [5.94, 0.3],
        [6.26, 0.68],
        [6.17, 0.83],
        [5.85, 0.98],
        [5.38, 1.12],
        [4.84, 1.24],
        [4.21, 1.32],
        [2.91, 1.38],
      ])
      const port = bow([
        [4.62, 0.83],
        [4.77, 0.72],
        [5.71, 0.72],
        [5.74, 0.825],
        [5.33, 0.984],
        [4.65, 1.116],
      ])
      plate(white, s * 1.875, 0.19, wall, port)
      for (const z of [2.58, 3.019]) {
        box(shade, s * 1.973, 0.87, end * z, 0.014, 1.078, 0.013)
        for (const y of [0.48, 1.219]) box(steel, s * 1.989, y, end * z, 0.025, 0.065, 0.024)
      }
      box(white, s * 1.77, 0.867, end * 3.45, 0.345, 1.093, 1.04)
      box(navy, s * 1.591, 0.9, end * 3.28, 0.034, 0.79, 0.393)
      // Mooring fairleads and a short black bollard inside the opening.
      box(steel, s * 1.972, 0.526, end * 5.35, 0.029, 0.105, 0.418)
      box(rubber, s * 1.993, 0.526, end * 5.35, 0.02, 0.064, 0.373)
      box(rubber, s * 1.641, 0.386, end * 5.41, 0.114, 0.57, 0.114)
      box(steel, s * 1.641, 0.679, end * 5.41, 0.17, 0.042, 0.17)
      box(navy, s * 1.637, 0.18, end * 6.082, 0.366, 0.473, 0.389)
      beam(white, [s * 1.855, 0.712, end * 6.16], [s * 1.48, 0.3, end * 6.27], 0.154)
      rail(s * 1.87, 1.37, end * 2.2, 0, end * 0.72, 2)
      mesh(
        boat,
        new T.TorusGeometry(0.072, 0.019, 4, 10),
        shade,
        s * 1.988,
        0.125,
        end * 5.612,
      ).rotation.y = Math.PI / 2
      box(white, s * 1.962, 0.237, end * 5.612, 0.043, 0.121, 0.038)
    }
    // The exhaust trunks and outside stairs are diagonally opposite.
    const x = -1.735 * end
    plate(
      white,
      x,
      0.394,
      bow([
        [3.64, 1.28],
        [4.55, 1.24],
        [4.27, 1.992],
        [3.68, 1.992],
      ]),
    )
    plate(
      rubber,
      x,
      0.396,
      bow([
        [3.68, 1.985],
        [4.27, 1.985],
        [4.13, 2.432],
        [3.72, 2.5],
      ]),
    )
    box(orange, x, 2.035, end * 3.966, 0.404, 0.042, 0.559)
    box(white, x, 2.097, end * 3.956, 0.404, 0.035, 0.531)
    for (const z of [3.84, 4.002]) beam(rubber, [x, 2.4, end * z], [x, 2.563, end * (z + 0.035)], 0.071)
    for (let j = 0; j < 10; j++) {
      box(shade, end * 1.31, 1.286 - 0.124 * j, end * (3.09 + j * 0.157), 0.47, 0.083, 0.164)
      box(safety, end * 1.31, 1.322 - 0.124 * j, end * (3.166 + j * 0.157), 0.47, 0.026, 0.035)
    }
    for (const side of [1.08, 1.54]) {
      const start = [end * side, 1.348, end * 3.005],
        foot = [end * side, 0.128, end * 4.58]
      beam(steel, start, foot, 0.054)
      for (const v of [start, foot]) {
        v[1] += 0.29
        box(white, v[0], v[1] - 0.145, v[2], 0.026, 0.29, 0.026)
      }
      beam(white, start, foot, 0.031)
    }
    rail(-1.82 * end, 1.371, end * 2.98, 2.89 * end, 0, 7)
    for (let j = -4; j <= 4; j++) box(glass, j * 0.388, 1.7, 2.197 * end, 0.317, 0.348, 0.02)
    box(shade, 1.16 * end, 1.68, 2.213 * end, 0.364, 0.615, 0.029)
    box(glass, 1.16 * end, 1.764, 2.232 * end, 0.248, 0.268, 0.018)
    for (const x of [-1.24, 0.65]) {
      mesh(boat, new T.TorusGeometry(0.125, 0.044, 5, 16), orange, x * end, 1.588, 3.012 * end)
      for (const s of [-1, 1]) box(white, x * end, 1.588 + s * 0.125, 3.013 * end, 0.045, 0.093, 0.094)
    }
  }

  // Raised pilothouse with sloping panes, corner posts and a wraparound walkway.
  loft(white, [
    [2.135, 0.964, 0.82, 0.2],
    [2.566, 1.063, 0.885, 0.2],
  ])
  loft(shade, [
    [2.4, 1.46, 1.27, 0.32],
    [2.468, 1.46, 1.27, 0.32],
  ])
  loft(glass, [
    [2.566, 1.066, 0.89, 0.2],
    [3.055, 1.176, 1, 0.245],
  ])
  loft(0x345465, [
    [2.895, 1.146, 0.969, 0.229],
    [3.016, 1.174, 0.997, 0.24],
  ])
  loft(white, [
    [3.05, 1.295, 1.12, 0.254],
    [3.104, 1.295, 1.12, 0.254],
    [3.327, 1.09, 0.916, 0.23],
  ])
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      for (const u of [0.5, 1]) {
        beam(shade, [s * 1.064, 2.564, t * 0.69 * u], [s * 1.178, 3.06, t * 0.755 * u], 0.035)
        beam(shade, [s * 0.866 * u, 2.564, t * 0.89], [s * 0.931 * u, 3.06, t], 0.035)
      }
      beam(white, [s * 1.438, 2.69, t * 0.941], [s * 1.12, 2.69, t * 1.251], 0.024)
    }
    beam(white, [s * 1.064, 2.564, 0], [s * 1.178, 3.06, 0], 0.034)
    beam(white, [0, 2.564, s * 0.89], [0, 3.06, s], 0.034)
    rail(s * 1.438, 2.46, -0.941, 0, 1.882, 5, 0.23)
    rail(-1.12, 2.46, s * 1.251, 2.24, 0, 6, 0.23)
    box(s < 0 ? 0xc6261c : 0x008b6e, s * 1.434, 2.565, 0, 0.116, 0.136, 0.207)
    beam(white, [s * 0.193, 3.32, 0], [0, 4.505, 0], 0.039)
    beam(shade, [0, 3.32, s * 0.269], [0, 4.505, 0], 0.029)
    box(white, 0, 3.62, s * 0.629, 0.066, 0.593, 0.066)
    box(steel, 0, 3.966, s * 0.629, 0.02, s < 0 ? 0.423 : 0.18, 0.02)
    box(white, 0, 3.653, s * 0.629, 0.314, 0.039, 0.04)
    box(steel, 0.65 * s, 3.65, 0.36, 0.019, 0.67, 0.019)
    box(white, -0.41, 3.41, s * 0.58, 0.246, 0.172, 0.26)
  }
  box(white, 0, 4.036, 0, 0.064, 1.422, 0.064)
  box(steel, 0, 4.853, 0, 0.028, 0.307, 0.028)
  for (const y of [3.823, 4.218, 4.55]) {
    const span = 1.025 - (y - 3.82) * 0.73
    box(white, 0, y, 0, span, 0.039, 0.043)
    box(shade, 0, y, 0, 0.036, 0.033, span * 0.695)
    for (const s of [-1, 1]) {
      box(rubber, (s * span) / 2, y + 0.056, 0, 0.053, 0.088, 0.053)
      box(s < 0 ? rubber : orange, 0, y + 0.048, s * span * 0.332, 0.043, 0.074, 0.044)
    }
  }
  box(orange, 0, 4.774, 0, 0.087, 0.089, 0.087)
  box(steel, 0.627, 3.474, -0.428, 0.094, 0.296, 0.094)
  box(white, 0.627, 3.66, -0.428, 0.77, 0.082, 0.104)
  batch(boat)

  // Only the two hinged aprons move independently of the hull.
  const ramps = [1, -1].map((end) => {
    const ramp = group(boat, 0, carDeck, 0)
    part(ramp, navy, 0, -0.059, rampLength / 2, 2.91, 0.118, rampLength)
    for (let j = -6; j <= 6; j++) part(ramp, 0x294569, j * 0.222, -0.135, 0.414, 0.046, 0.042, 0.731)
    for (const s of [-1, 1]) {
      part(ramp, safety, 1.403 * s, 0.006, 0.41, 0.074, 0.016, 0.82)
      part(ramp, rubber, 1.459 * s, -0.069, 0.18, 0.087, 0.16, 0.356)
    }
    for (let j = -6; j <= 6; j++)
      part(ramp, j % 2 ? rubber : safety, j * 0.22, -0.059, 0.81, 0.219, 0.13, 0.037)
    batch(ramp)
    ramp.position.z = end * halfLength
    ramp.rotation.set(0, end < 0 ? Math.PI : 0, 0, 'YXZ')
    return ramp
  })
  boat.setCrossing = (progress) => {
    ramps[0].rotation.x = (-Math.PI / 2) * T.MathUtils.smoothstep(progress, 0, rampPhase)
    ramps[1].rotation.x = (-Math.PI / 2) * T.MathUtils.smoothstep(1 - progress, 0, rampPhase)
  }
  boat.setCrossing(0)
  return boat
}
