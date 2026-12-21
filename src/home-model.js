import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { plaque } from './plaque.js'
import { angle, relative, steps } from './home-data.js'
import { surface } from './world.js'

export const palette = [
  ['#603c30', '#784f39', '#e6b781', '#648340', '#412a26'],
  ['#a52f25', '#b83f2b', '#fff3d8', '#414851', '#75241d'],
  ['#bf813f', '#d59950', '#ffe1aa', '#225948', '#593c2a'],
]
const half = Math.PI / 2

// Batch each construction step separately so courses of logs can drop into place.
export function construction(preview = false) {
  const root = new T.Group()
  const wood = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const glass = new T.MeshBasicMaterial({ color: 0xffcd73 })
  const tint = new T.MeshLambertMaterial({ transparent: true, opacity: 0.49, depthWrite: false })
  const parts = [],
    layers = []
  function piece(geometry, paint, x, y, z, rx = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.rotateX(rx).rotateZ(rz).translate(x, y, z)
    const rgb = new T.Color(paint)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
    geometry.dispose()
  }
  function box(color, x, y, z, w, h, d, rz = 0) {
    piece(new T.BoxGeometry(w, h, d), color, x, y, z, 0, rz)
  }
  function pole(color, x, y, z, r, l, rx = 0, rz = 0) {
    piece(new T.CylinderGeometry(r, r, l, 10), color, x, y, z, rx, rz)
  }
  function finish(at, material = wood) {
    const mesh = new T.Mesh(mergeGeometries(parts), preview ? tint : material)
    parts.splice(0).forEach((g) => g.dispose())
    mesh.castShadow = !preview && material === wood
    mesh.receiveShadow = !preview
    root.add(mesh)
    layers.push({ mesh, at })
    return mesh
  }

  // A continuous core reaches below the lowest corner. Stagger the visible
  // stone courses so a steep hillside doesn't expose a single blank wall.
  function foundation(w, d, top) {
    box('#71675c', 0, top - 2, 0, w, 4, d)
    const stones = ['#827c71', '#948e86', '#938879', '#a39a8b']
    for (let row = 0; row < 6; row++) {
      const y = top - 0.19 - row * 0.37
      for (const side of [-1, 1]) {
        for (const front of [true, false]) {
          const length = front ? w : d
          const n = Math.round(length / 0.76) + row % 2
          const span = length / n
          for (let i = 0; i < n; i++) {
            const color = stones[(3 * i + row + side + 1) % stones.length]
            const center = (i + 0.5) * span - length / 2
            if (front) box(color, center, y, side * d / 2, span - 0.019, 0.35, 0.073)
            else box(color, side * w / 2, y, center, 0.073, 0.35, span - 0.019)
          }
        }
      }
    }
  }
  function stairs(terrace, grain) {
    for (const { width, start, end, top } of steps(terrace)) {
      const z = (start + end) / 2
      box('#71675c', 0, (top - 4.1) / 2, z, width - 0.09, top + 3.9, end - start)
      box(grain, 0, top - 0.06, z, width, 0.12, end - start + 0.02)
    }
  }
  return { root, box, pole, piece, foundation, stairs, finish, layers, wood, glass, tint }
}

export function cabinModel(scene, c, preview = false) {
  const [log, grain, trim, roof, dark] = palette[c.style]
  const { root, box, pole, piece, foundation, stairs, finish, layers, wood, glass, tint } = construction(preview)
  const porch = c.style === 0
  const covered = c.style === 2
  foundation(5.38, 4.04, 0.315)
  const width = porch ? 5.85 : 5.52
  for (let j = 0; j < 9; j++) box(j % 2 ? grain : log, 0, 0.32, 1.91 + j * 0.17, width, 0.15, 0.16)
  for (const x of [-2.56, -0.82, 0.82, 2.56]) box(dark, x, -1.73, 3.15, 0.21, 4, 0.21)
  if (!c.extras?.terrace) stairs(false, grain)
  else if (preview) {
    box(grain, 0, 0.317, 4.21, 5.73, 0.143, 1.62)
    stairs(true, grain)
  }
  finish(0)
  for (let j = 0; j < 11; j++) {
    const y = 0.46 + j * 0.216
    for (const k of [-1, 1]) {
      pole(j % 2 ? log : grain, 0, y, k * 1.93, 0.131, 5.88, 0, half)
      pole(j % 2 ? grain : log, k * 2.63, y, 0, 0.13, 4.53, half)
      for (const sign of [-1, 1]) {
        pole(trim, sign * 2.946, y, k * 1.93, 0.094, 0.018, 0, half)
        pole(trim, k * 2.63, y, sign * 2.27, 0.096, 0.019, half)
      }
    }
    if (j % 2 || j === 10) finish(0.22 + j * 0.084)
  }
  // Gables, door, sash frames, and recessed panes.
  for (let j = 0; j < 7; j++)
    for (const k of [-1, 1])
      box(j % 2 ? log : grain, 0, 2.82 + 0.18 * j, 1.93 * k, 5.55 - 0.79 * j, 0.19, 0.17)
  box(dark, 0, 1.37, 2.061, 1.15, 1.99, 0.13)
  for (let i = -2; i <= 2; i++) box(log, i * 0.192, 1.33, 2.142, 0.18, 1.81, 0.056)
  box(trim, 0, 2.32, 2.168, 1.26, 0.12, 0.11)
  box('#fbc15e', 0.34, 1.29, 2.219, 0.13, 0.07, 0.06)
  for (const k of [-1, 1]) {
    box(trim, k * 0.53, 1.34, 2.154, 0.107, 1.89, 0.11)
    box(dark, k * 0.77, 1.85, 2.135, 0.12, 0.35, 0.13)
    for (const y of [1.73, 1.97]) box('#302b29', k * 0.77, y, 2.245, 0.19, 0.065, 0.2)
    for (const side of [-1, 1]) {
      const x = side * 1.67
      box(dark, x, 1.64, k * 2.06, 1.29, 1.21, 0.11)
      for (const dir of [-1, 1]) {
        box(trim, x + dir * 0.55, 1.64, k * 2.16, 0.086, 1.12, 0.115)
        box(trim, x, 1.64 + dir * 0.523, k * 2.17, 1.27, 0.092, 0.17)
      }
      box(trim, x, 1.64, k * 2.181, 0.047, 1.08, 0.064)
      box(trim, x, 1.64, k * 2.181, 1.08, 0.052, 0.064)
      box(trim, k * 2.78, 1.6, side * 0.49, 0.11, 1.11, 0.082)
      box(trim, k * 2.78, 1.6 + side * 0.51, 0, 0.11, 0.083, 1.18)
    }
    box(trim, k * 2.78, 1.6, 0, 0.12, 1.01, 0.044)
    box(trim, k * 2.78, 1.6, 0, 0.12, 0.046, 1.05)
  }
  finish(1.19)
  for (const k of [-1, 1]) {
    box('#fff', k * 0.77, 1.85, 2.245, 0.136, 0.195, 0.14)
    for (const dir of [-1, 1]) box('#fff', dir * 1.67, 1.64, k * 2.129, 1.085, 1.02, 0.02)
    box('#fff', k * 2.746, 1.6, 0, 0.033, 1, 1)
  }
  finish(1.22, glass)
  const eave = covered ? 3.46 : 2.53
  const depth = eave + 2.52,
    middle = eave - depth / 2
  for (const k of [-1, 1]) {
    const pitch = -0.426 * k
    box(dark, k * 1.566, 3.345, middle, 3.53, 0.16, depth, pitch)
    box(roof, k * 1.566, 3.49, middle, 3.51, 0.16, depth + 0.04, pitch)
    for (const z of [-2.55, eave + 0.02]) {
      box(dark, k * 1.56, 3.375, z, 3.59, 0.32, 0.15, pitch)
      box(trim, k * 1.56, 3.462, z + 0.017, 3.58, 0.08, 0.17, pitch)
    }
    if (porch) {
      for (let j = 0; j < 39; j++) {
        const x = 0.15 + ((j * 73) % 100) * 0.029
        box(
          j % 2 ? '#82984d' : '#60783d',
          k * x,
          4.29 - x * 0.455,
          -2.3 + ((j * 29) % 39) * 0.12,
          0.31,
          0.13,
          0.22,
          pitch,
        )
      }
    } else {
      for (let j = 0; j < 16; j++)
        box(roof, k * 1.574, 3.593, middle + (depth * (j - 7.5)) / 16, 3.48, 0.058, 0.046, pitch)
    }
    if (covered || porch) box(dark, k * 2.57, 1.66, 3.15, 0.15, 2.66, 0.15)
    if (porch) {
      box(dark, k * 1.77, 1.07, 3.27, 1.88, 0.104, 0.119)
      for (let j = 0; j < 8; j++) box(grain, k * (0.93 + j * 0.229), 0.72, 3.27, 0.092, 0.64, 0.085)
      box(dark, k * 2.65, 1.06, 2.73, 0.1, 0.1, 1.12)
    }
  }
  pole(dark, 0, 4.204, middle, 0.105, depth + 0.1, half)
  box('#77736d', 1.74, 3.94, -0.69, 0.51, 1.48, 0.54)
  box('#3c3b39', 1.74, 4.7, -0.69, 0.65, 0.135, 0.68)
  finish(1.49)
  // Bench, split logs and the flagstaff.
  for (const x of [-2.1, -1.02]) {
    box(dark, x, 0.64, 2.71, 0.135, 0.56, 0.38)
    box(dark, x, 1.05, 2.464, 0.11, 0.82, 0.09)
  }
  box(trim, -1.56, 1.31, 2.47, 1.55, 0.23, 0.08)
  box(trim, -1.56, 0.942, 2.71, 1.55, 0.105, 0.49)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5 - row; i++) {
      const x = 1.19 + i * 0.239 + row * 0.12
      pole(dark, x, 0.52 + 0.203 * row, 2.54, 0.119, 0.71, half)
      pole('#e7b679', x, 0.52 + 0.203 * row, 2.9, 0.099, 0.02, half)
    }
  pole('#fff5cf', 2.74, 2.89, 3.22, 0.046, 5.13)
  pole('#ffbf4b', 2.74, 5.49, 3.22, 0.078, 0.14)
  finish(1.75)

  let sign,
    flag,
    smoke = []
  if (!preview) {
    sign = plaque(root, c.name, 2.37, 0.455, '#fff3cf', '#593720', false, false)
    sign?.position.set(0, 2.866, 2.15)
    // The cross uses the 6:1:2:1:12 and 6:1:2:1:6 proportions.
    const edges = [0, 6, 7, 9, 10, 16]
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const x = edges[i],
          y = edges[j]
        const w = (i === 4 ? 22 : edges[i + 1]) - x,
          h = edges[j + 1] - y
        const color = i === 2 || j === 2 ? '#132c55' : i % 2 || j % 2 ? '#ffffff' : '#c51532'
        piece(
          new T.PlaneGeometry(0.064 * w, 0.064 * h, w, 1),
          color,
          (x + w / 2) * 0.064,
          -(y + h / 2) * 0.064,
          0,
        )
      }
    flag = finish(1.84, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    flag.position.set(2.79, 5.38, 3.22)
    const shape = new T.IcosahedronGeometry(0.18, 0)
    for (let i = 0; i < 4; i++) {
      const puff = new T.Mesh(
        shape,
        new T.MeshBasicMaterial({ color: 0xf3ede3, transparent: true, depthWrite: false }),
      )
      root.add(puff)
      smoke.push(puff)
    }
  }
  function setPose(p, valid, terrace = p.extras?.terrace) {
    // Keep the floor and the attached deck level across the entire uphill edge.
    let y = -Infinity
    for (const j of [-2, 0, 2, 3.34, ...(terrace ? [4.25, 5] : [])])
      for (const i of [-2.85, -1.43, 0, 1.43, 2.85])
        y = Math.max(y, surface(...relative(p, i, j)))
    root.position.set(p.x, Number.isFinite(y) ? y - 0.12 : 0, p.z)
    root.rotation.y = angle(p)
    tint.color.setHex(valid ? 0x53ff99 : 0xff5443)
    tint.emissive.copy(tint.color).multiplyScalar(0.42)
  }
  setPose(c, true)
  scene.add(root)
  function update(now, elapsed, obscured) {
    if (preview) return
    for (const { mesh, at } of layers) {
      mesh.visible = elapsed >= at
      mesh.position.y = 0.64 * (1 - T.MathUtils.smoothstep(elapsed, at, at + 0.26))
    }
    if (sign) sign.visible = elapsed >= 1.83
    flag.position.y = 1.6 + 3.78 * T.MathUtils.smoothstep(elapsed, 1.84, 2.95)
    const vertices = flag.geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i)
      vertices.setZ(i, 0.124 * x * Math.sin(x * 5 - now * 4))
    }
    vertices.needsUpdate = true
    smoke.forEach((p, i) => {
      const a = (i * 0.25 + now * 0.26) % 1
      p.visible = elapsed > 1.94 && !obscured
      p.material.opacity = 0.34 * (1 - a)
      p.position.set(1.74 + a * a * 1.8, 4.79 + a * 1.85, -0.69 + Math.sin(now + a) * 0.12)
      p.scale.setScalar(0.68 + a * 1.53)
    })
    for (const material of [wood, glass]) {
      if (material.transparent === obscured) continue
      material.transparent = obscured
      material.opacity = obscured ? 0.15 : 1
      material.depthWrite = !obscured
      material.needsUpdate = true
    }
    if (obscured && sign) sign.visible = false
  }
  function dispose() {
    root.removeFromParent()
    const materials = new Set([wood, glass, tint])
    root.traverse((o) => {
      if (!o.isMesh) return
      o.geometry.dispose()
      materials.add(o.material)
    })
    for (const m of materials) {
      m.map?.dispose()
      m.dispose()
    }
  }
  return { root, setPose, update, dispose }
}
