import * as T from 'three'
import { construction, palette } from './home-model.js'
import { angle, offset, pierLength, berth } from './home-data.js'
import { gangway, padLevel } from './yard-sites.js'
import { waterHeight } from './water.js'

const half = Math.PI / 2
export function yardModel(scene, c, key, p, base, library) {
  const { root, box, pole, piece, foundation, stairs, finish, wood, glass, tint } = construction()
  const [log, grain, trim, roof, dark] = palette[c.style]
  const effects = []
  root.name = 'Hyttetun · ' + key
  root.position.set(p.x, padLevel(key, p), p.z)
  root.rotation.y = angle(p)
  const plank = (i) => ['#bc8050', '#d29961', '#c48850'][i % 3]
  function pot(x, y, z) {
    piece(new T.CylinderGeometry(0.205, 0.14, 0.29, 8), '#b24e32', x, y + 0.14, z)
    pole('#ed8453', x, y + 0.28, z, 0.218, 0.078)
    for (let i = -1; i <= 1; i++) {
      pole('#4e8548', x + i * 0.105, y + 0.37, z, 0.033, 0.25)
      piece(
        new T.DodecahedronGeometry(0.106, 0),
        i ? '#ee7168' : '#ffc347',
        x + i * 0.113,
        y + 0.51 - 0.04 * i,
        z,
        0.32 * i,
      )
    }
  }
  if (key === 'terrace') {
    root.position.set(c.x, base, c.z)
    for (let i = 0; i < 10; i++) box(plank(i), 0, 0.317, 3.51 + 0.16 * i, 5.73, 0.143, 0.152)
    for (const side of [-1, 1]) {
      for (const z of [3.6, 4.32, 4.92]) box(dark, side * 2.77, -1.7, z, 0.15, 5.5, 0.15)
      box(trim, side * 2.77, 1.09, 4.17, 0.19, 0.102, 1.68)
      box(grain, side * 2.77, 0.72, 4.17, 0.08, 0.09, 1.68)
      for (const x of [1.28, 2.63]) box(dark, x * side, -2.19, 4.9, 0.18, 5, 0.19)
      pot(side * 2.38, 0.395, 4.61)
    }
    box(dark, 0, 0.194, 4.96, 5.76, 0.18, 0.12)
    stairs(true, grain)
    // A small outdoor breakfast table, enamel coffee pot and two mugs.
    pole(dark, 1.62, 0.69, 4.13, 0.095, 0.64)
    pole(trim, 1.62, 1.03, 4.13, 0.52, 0.086)
    pole('#285355', 1.7, 1.23, 4.14, 0.132, 0.31)
    pole('#ffcb58', 1.7, 1.401, 4.14, 0.14, 0.046)
    pole('#285355', 1.55, 1.247, 4.14, 0.048, 0.257, 0, 0.74)
    for (const side of [-1, 1]) pole('#fff8d8', 1.54, 1.155, 4.14 + side * 0.26, 0.085, 0.16)
    finish(0)
  } else if (key === 'fire') {
    pole('#756458', 0, -0.83, 0, 0.87, 1.8)
    for (let row = 0; row < 4; row++) {
      const radius = 0.88 + 0.022 * row
      piece(new T.CylinderGeometry(radius, radius + 0.02, 0.212, 10),
        row % 2 ? '#847b6b' : '#968b78', 0, -0.06 - row * 0.22, 0)
    }
    pole('#6e5041', 0, 0.075, 0, 0.87, 0.09)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      piece(
        new T.DodecahedronGeometry(0.245, 0),
        j % 2 ? '#8d8980' : '#b6aa95',
        0.765 * Math.sin(a),
        0.155,
        0.765 * Math.cos(a),
        a,
        a / 2,
      )
    }
    for (const i of [-1, 1]) {
      pole('#573421', 0, 0.23, 0.184 * i, 0.12, 1, 0, half)
      pole('#844327', 0.186 * i, 0.39, 0, 0.11, 0.93, half)
      pole(dark, i * 0.76, -0.555, -1.32, 0.14, 2.2)
    }
    pole(grain, 0, 0.53, -1.32, 0.19, 2.18, 0, half)
    for (const i of [-1, 1]) pole(trim, i * 1.095, 0.53, -1.32, 0.15, 0.024, 0, half)
    finish(0)
    glass.color.setHex(0xffffff)
    glass.vertexColors = true
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = i ? 0.263 : 0
      piece(
        new T.ConeGeometry(i ? 0.19 : 0.245, i ? 0.57 : 0.93, 5),
        i % 2 ? '#ffad22' : '#ff6728',
        Math.cos(a) * r,
        0.57,
        Math.sin(a) * r,
        0.23 * Math.sin(a),
        0.14 * Math.cos(a),
      )
    }
    const fire = finish(0, glass)
    const core = new T.MeshBasicMaterial({ color: 0xffed89 })
    piece(new T.ConeGeometry(0.23, 0.55, 5), '#fff', 0.04, 0.55, 0.21, -0.29, -0.11)
    for (let j = 0; j < 7; j++)
      pole('#fff', Math.sin(j * 2) * 0.37, 1.07 + 0.046 * j, Math.cos(j * 2) * 0.33, 0.021, 0.063)
    const sparks = finish(0, core)
    effects.push((now) => {
      fire.scale.y = 1 + 0.084 * Math.sin(now * 11) + 0.041 * Math.cos(now * 17)
      sparks.scale.y = 1 + 0.17 * Math.cos(now * 7)
      sparks.rotation.y = now * 1.8
    })
  } else if (key === 'pier') {
    const bottom = root.position.y
    const level = gangway(p)
    const dy = (d) => level(d) - bottom
    const run = pierLength / 21
    let from = dy(0)
    for (let i = 0; i < 21; i++) {
      const to = dy((i + 1) * run)
      const pitch = Math.atan2(from - to, run)
      const slab = new T.BoxGeometry(2.04, 0.18, Math.hypot(run, from - to) - 0.004)
      slab.translate(0, -0.09, 0)
      piece(slab, plank(i), 0, (from + to) / 2, (i + 0.5) * run, pitch)
      from = to
    }
    for (const side of [-1, 1]) {
      for (const d of [0.21, 1.39, 2.71, 3.93]) {
        const y = dy(d)
        pole('#634334', side * 0.95, y - 1.75, d, 0.093, 4.2)
        pole('#f6dfae', side * 0.95, y + 0.36, d, 0.099, 0.045)
        pole('#b38957', side * 0.95, y + 0.247, d, 0.101, 0.067)
      }
      for (let j = 0; j < 3; j++) {
        const d = 3.76 + j * 0.073
        pole('#f4cf96', side * 0.68, dy(d) + 0.04, 3.76, 0.15 - j * 0.014, 0.032 + j * 0.012)
      }
    }
    finish(0)
  } else if (key === 'boat') {
    const [x, z] = berth(p)
    root.position.set(x, waterHeight(x, z), z)
    root.rotation.y += half
    root.add(library.getObjectByName('Robaat').clone())
  } else {
    const shed = key === 'shed',
      w = shed ? 1.19 : 1.74,
      d = shed ? 0.74 : 1.28,
      top = shed ? 1.85 : 2.22
    foundation(2 * w, 2 * d, 0.25)
    box(grain, 0, 0.23, 0, 2 * w + 0.18, 0.13, 2 * d + 0.16)
    for (const side of [-1, 1]) {
      for (let i = 0; i < (shed ? 8 : 10); i++) {
        const y = 0.36 + 0.199 * i
        pole(i % 2 ? grain : log, side * w, y, 0, 0.113, 2 * d + 0.3, half)
        pole(trim, side * w, y, d + 0.157, 0.089, 0.02, half)
        if (side < 0 || !shed) pole(i % 2 ? log : grain, 0, y, side * d, 0.114, 2 * w + 0.37, 0, half)
      }
      for (let i = 0; i < 6; i++)
        box(log, 0, top + i * 0.133, side * d, 2 * w * (1 - i / 6), 0.149, 0.16)
      const pitch = -side * Math.atan(0.78 / w)
      box(dark, side * (w / 2 + 0.06), top + 0.43, 0, w + 0.45, 0.17, d * 2 + 0.59, pitch)
      box(roof, side * (w / 2 + 0.06), top + 0.54, 0, w + 0.45, 0.17, d * 2 + 0.6, pitch)
      box(trim, side * (w / 2 + 0.06), top + 0.46, d + 0.32, w + 0.52, 0.16, 0.094, pitch)
    }
    pole(dark, 0, top + 0.96, 0, 0.084, 2 * d + 0.69, half)
    if (shed) {
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 9 - (j % 2); i++) {
          const x = (i - 4 + (j % 2) * 0.5) * 0.229,
            y = 0.421 + j * 0.214
          pole(dark, x, y, 0, 0.117, 1.31, half)
          pole(plank(i + j), x, y, 0.665, 0.097, 0.035, half)
          pole('#915632', x, y, 0.685, 0.037, 0.012, half)
        }
      box(trim, 0, 1.71, d + 0.04, 2.42, 0.138, 0.177)
    } else {
      box(trim, -0.68, 1.176, d + 0.134, 1.086, 1.8, 0.075)
      box(dark, -0.68, 1.125, d + 0.179, 0.9, 1.7, 0.036)
      box('#ffd970', -0.38, 1.08, d + 0.245, 0.139, 0.07, 0.08)
      box('#766f62', -0.68, -1.45, d + 0.3, 1.04, 3, 0.48)
      box(grain, -0.68, 0.141, d + 0.31, 1.1, 0.24, 0.52)
      box(trim, 0.74, 1.35, d + 0.17, 1.11, 1.12, 0.07)
      box(trim, 0.74, 0.78, d + 0.23, 1.24, 0.09, 0.18)
      box(trim, 0.74, 1.35, d + 0.233, 0.054, 1, 0.052)
      box(trim, 0.74, 1.35, d + 0.233, 1, 0.054, 0.052)
      pot(1.44, 0.26, d + 0.15)
    }
    finish(0)
    if (!shed) {
      box('#fff', 0.74, 1.35, d + 0.213, 0.93, 0.94, 0.022)
      finish(0, glass)
    }
  }
  scene.add(root)
  return {
    root,
    update(now, camera) {
      if (!root.visible) return
      for (const fn of effects) fn(now)
      if (!camera || (key !== 'annex' && key !== 'shed')) return
      const [x, z] = offset(p, camera.position.x, camera.position.z)
      const w = key === 'annex' ? 1.89 : 1.35
      const inside =
        Math.abs(x) < w &&
        Math.abs(z) < w - 0.37 &&
        camera.position.y - root.position.y < (key === 'annex' ? 3.25 : 2.9) - Math.abs(x) * 0.43
      for (const material of [wood, glass]) {
        if (inside === material.transparent) continue
        material.transparent = inside
        material.depthWrite = !inside
        material.opacity = inside ? 0.15 : 1
        material.needsUpdate = true
      }
    },
    dispose() {
      root.removeFromParent()
      const materials = new Set([wood, glass, tint])
      if (key !== 'boat')
        root.traverse((o) => {
          if (o.isMesh) {
            o.geometry.dispose()
            materials.add(o.material)
          }
        })
      for (const m of materials) m.dispose()
    },
  }
}
