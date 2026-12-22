import * as T from 'three'
import { ground } from './world.js'
import { gate, galleryLevel, galleryLength, underground } from './verdalen.js'

// Bake the lantern pools into the facets instead of adding a light per frame.
function facets(parent) {
  const positions = [],
    colors = []
  function face(color, ...points) {
    const c = new T.Color(color)
    for (const i of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      positions.push(...points[i])
      colors.push(c.r, c.g, c.b)
    }
  }
  function mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    parent.add(m)
    return m
  }
  return { face, mesh }
}

export function gallery(scene, library, hero, samples) {
  const [x0, z0] = gate
  const group = new T.Group()
  group.name = 'Gruvegangen'
  group.position.set(x0, 0, z0)
  const shell = new T.Group(),
    interior = new T.Group()
  group.add(shell, interior)
  const beams = [4.42, 9.7, 14.98, 20.26, 25.54]
  const walls = [],
    outer = facets(shell)
  const point = (x, y, d) => [x, galleryLevel(d) + y, d]
  const noise = (a, b) => 0.5 + 0.5 * Math.sin(a * 15.39 + b * 47.1 + Math.cos(a + b))
  const sides = [-1, 1]
  const floor = facets(interior),
    ceiling = facets(interior),
    rear = facets(interior)
  const cuts = 32
  function shade(d, i, factor = 1) {
    const bright = 0.5 + 0.5 * Math.cos(((d - beams[0]) * Math.PI * 2) / 5.28)
    return new T.Color(0x343344)
      .lerp(new T.Color(0xb07048), factor * 0.75 * bright ** 1.35)
      .multiplyScalar(0.61 + 0.67 * noise(d, i))
  }
  for (const side of sides) {
    const wall = facets(interior)
    let inside, hill
    for (let d = 0; d <= cuts; d++) {
      const y = galleryLevel(d)
      const at = (x, h) => point(x * side, h, d)
      const n = noise(d, side)
      const cut = [
        at(3.08 + 0.32 * n, -0.27),
        at(3.15 + 0.46 * noise(d, side * 3), 1.34 + n),
        at(3.19 + 0.48 * n, 3.68 + 0.41 * n),
        at(2.35 + 0.39 * n, 4.51 + 0.39 * n),
        at(0, 4.91 + 0.33 * noise(d, 0)),
      ]
      // Meet the natural hillside beyond the trench, including the high ground at the back.
      const rim = (x) => ground(x0 + x * side, z0 + d) - y
      const top = Math.max(5.7 + 0.29 * noise(d, 0), rim(6) + 0.54)
      const shoulder = [
        at(6.38, rim(6.38) - 0.38),
        at(5.52, Math.max(rim(6), 2.3 + 0.81 * n)),
        at(3.63 + n * 0.49, top - 0.42 - 0.42 * n),
        at(0, top),
      ]
      if (d > 0) {
        for (let i = 0; i < 4; i++) {
          const pane = i === 3 ? ceiling : wall
          const warm = side === 1 ? 0.95 : 0.57
          pane.face(shade(d - 0.65, i, warm), inside[i], cut[i], inside[i + 1])
          pane.face(shade(d - 0.3, i + 1, warm), inside[i + 1], cut[i], cut[i + 1])
        }
        for (let i = 0; i < 3; i++) {
          const stone = i === 2 ? (n > 0.42 ? 0x789742 : 0x849e48) : i === 0 ? 0x656255 : 0x696963
          const tint = new T.Color(stone).multiplyScalar(0.69 + 0.54 * n)
          outer.face(tint, hill[i], shoulder[i], hill[i + 1])
          outer.face(tint.multiplyScalar(0.93), hill[i + 1], shoulder[i], shoulder[i + 1])
        }
      } else {
        // Leave the passage through the headwall open at the portal.
        const edge = [at(6.38, -0.4), at(6.38, 1.2), at(4.29, 4.5), at(3.2, 5.11), at(0, top)]
        const rim = [at(2, -0.4), at(2, 1.46), at(2, 3.45), at(1.54, 3.55), at(0, 3.55)]
        for (let i = 0; i < 4; i++) {
          outer.face(i % 2 ? 0x595452 : 0x605c58, rim[i], rim[i + 1], edge[i + 1], edge[i])
          outer.face(0x37333a, rim[i], cut[i], cut[i + 1], rim[i + 1])
        }
        outer.face(0x69625d, shoulder[0], shoulder[1], edge[1], edge[0])
        outer.face(0x666158, shoulder[1], shoulder[2], edge[2], edge[1])
        outer.face(0x666158, shoulder[2], shoulder[3], edge[3], edge[2])
      }
      if (d === galleryLength) {
        for (let i = 0; i < 4; i++) rear.face(shade(d, i), at(0, 0), cut[i], cut[i + 1])
        rear.face(0x4c4044, at(0, 0), cut[0], at(0, -0.26))
      }
      if (d === cuts)
        for (let i = 0; i < 3; i++) outer.face(0x77705e, at(0, -0.5), shoulder[i], shoulder[i + 1])
      if (d > 0)
        for (let k = 0; k < 3; k++) {
          const x = k * 1.23 * side,
            w = side * 1.23
          floor.face(
            shade(d - 0.5, k * side, 0.7),
            point(x, 0.03, d - 1),
            point(x + w, 0.03, d - 1),
            at((k + 1) * 1.23, 0.03),
            at(k * 1.23, 0.03),
          )
        }
      inside = cut
      hill = shoulder
    }
    walls.push(wall.mesh())
  }
  outer.mesh()
  floor.mesh()
  const roof = ceiling.mesh(),
    end = rear.mesh()

  // Scatter broken slabs around the cut and loose tailings along the rails.
  function slabs(parent, count, place) {
    const rocks = new T.InstancedMesh(
      new T.DodecahedronGeometry(1),
      new T.MeshStandardMaterial({ flatShading: true }),
      count,
    )
    const o = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const u = noise(i, 1),
        v = noise(i, 0),
        side = i % 2 ? 1 : -1
      const [x, y, z, s, c] = place(u, v, side, i)
      o.position.set(x, y, z)
      o.scale.set(s, s * (0.57 + noise(i, 8)), s * (0.77 + 0.41 * v))
      o.rotation.set(0.32 * u, i * 0.32, 0.66 * (v - 0.5))
      o.updateMatrix()
      rocks.setMatrixAt(i, o.matrix)
      rocks.setColorAt(i, new T.Color(c).multiplyScalar(0.62 + 0.53 * u))
    }
    parent.add(rocks)
  }
  slabs(shell, 42, (u, v, sign, i) => {
    const s = 0.63 + 0.61 * u
    const h = i < 8 ? 4.58 + 0.17 * v : 3.73 * v
    const x = i < 8 ? sign * 0.46 * (i + 0.5) : sign * (2.38 + s + (2 - 0.32 * h) * u)
    return [...point(x, h, -0.14 + 0.31 * u), i < 8 ? 0.78 : s, i < 8 ? 0x626052 : 0x555354]
  })
  slabs(interior, 144, (u, v, side, i) => [
    ...point(side * (1.09 + u * 1.95), 0.03, v * 30),
    0.037 + 0.14 * noise(i, 12),
    0x69564a,
  ])
  function model(name, d, side = 1) {
    const part = library.getObjectByName(name).clone()
    part.position.set(...point(0, 0, d))
    part.scale.x = side
    interior.add(part)
    return part
  }
  const frames = beams.map((d, i) => model('Ramme', d, i % 2 ? -1 : 1))
  const portal = model('Portal', -0.2)
  const glow = new T.MeshBasicMaterial({ color: 0xffdf76 })
  for (const frame of [portal, ...frames]) {
    const bulb = new T.Mesh(new T.CylinderGeometry(0.141, 0.141, 0.31, 8), glow)
    bulb.position.set(frame === portal ? 1.33 : 2.16, frame === portal ? 2.74 : 3.24, 0)
    frame.add(bulb)
  }
  for (let i = 0; i < 6; i++) model('Spor', 2.5 + 5 * i).rotation.x = Math.atan(0.035)
  const wagon = model('Vogn', 29.16)
  interior.traverse((o) => o.layers.enable(1))
  hero.traverse((o) => o.layers.enable(1))
  scene.children.forEach((o) => {
    if (o.isLight) o.layers.enable(1)
  })
  const dark = new T.Color(0x21202b)
  samples?.add(group)
  // When orbiting the hiker behind the rock face, show a cutaway. Restore
  // the ordinary camera layer before the action icons and the next frame.
  return function draw(renderer, camera, [x, z]) {
    const close = Math.abs(x - x0) < 91 && Math.abs(z - z0 - 15) < 105
    if (!close) {
      if (group.parent) group.removeFromParent()
      renderer.render(scene, camera)
      return
    }
    if (!group.parent) scene.add(group)
    const inside = underground(x, z)
    const eye = camera.position,
      side = eye.x - x0,
      d = eye.z - z0,
      depth = z - z0
    const height = eye.y - galleryLevel(d)
    const over = height > 4.12
    const lookingIn = depth > d
    const cutaway = inside && (over || Math.abs(side) > 2.84 || d > 29.55)
    shell.visible =
      !inside && !(Math.abs(side) < 5.6 && d > -0.5 && d < 32 && height < 5.63 && depth < 0)
    portal.visible = shell.visible || (inside && d > 0 && depth > 1.1)
    roof.visible = !(inside && over)
    end.visible = !(inside && d >= 29.55)
    wagon.visible = !(inside && d > 28 && depth < 29.3)
    walls.forEach((w, i) => (w.visible = !inside || sides[i] * side < 2.84))
    frames.forEach((f, i) => {
      const at = beams[i]
      f.visible = !(
        inside &&
        (over || (lookingIn ? at > d - 0.5 && at < depth + 0.22 : at < d + 0.5 && at > depth - 0.22))
      )
    })
    if (!cutaway) {
      renderer.render(scene, camera)
      return
    }
    const sky = scene.background,
      mask = camera.layers.mask
    camera.layers.set(1)
    scene.background = dark
    renderer.render(scene, camera)
    camera.layers.mask = mask
    scene.background = sky
  }
}
