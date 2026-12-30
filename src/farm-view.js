import * as T from 'three'
import { farmModels, trailerLoad } from './farm-models.js'
import { chaseCamera, valley } from './plough-camera.js'
import { depot } from './farms.js'

export function buildTractor(library, job, working = false) {
  const body = new T.Group()
  body.name = job.id
  const metal = new T.MeshLambertMaterial({ vertexColors: true })
  const add = (name) => {
    const part = library.getObjectByName(name).clone()
    part.material = metal
    body.add(part)
    return part
  }
  add('TractorFrame')
  const paint = add('TractorPaint')
  paint.material = paint.material.clone()
  paint.material.color.setHex(job.color)
  for (const side of [-1, 1]) {
    add('RearTyre').position.set(side, 0.78, -1.03)
    add('FrontTyre').position.set(side * 0.9, 0.54, 1.19)
  }
  if (working) {
    add('TractorDriver')
    add(job.tool)
  }
  return body
}

// A close-up of the farm uses a separate scene in the existing renderer.
// Batch the buildings, fence and landscape, instance the individual crops.
export function fieldView(library, drive, following = false) {
  const { job, tractor, cells, done, row } = drive
  const hay = job.id === 'rundball',
    plough = job.id === 'plog'
  const follow = following && plough ? chaseCamera(tractor) : null
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-22, 22, 12, -12, 0.1, 180)
  const sun = new T.DirectionalLight(0xfff2cc, 2.28)
  sun.position.set(-8, 15, 7)
  scene.add(new T.HemisphereLight(0xfffdfa, 0xd6d3ed, 1.94), sun)
  scene.background = new T.Color(0x85c5db)
  const vehicle = buildTractor(library, job, true)
  const parts = vehicle.children
  const front = parts.filter((p) => p.name === 'FrontTyre')
  const rear = parts.filter((p) => p.name === 'RearTyre')
  const resources = []
  function own(obj) {
    resources.push(obj)
    return obj
  }
  own(vehicle.getObjectByName('TractorPaint').material)
  own(vehicle.getObjectByName('TractorFrame').material)
  const material = own(new T.MeshLambertMaterial({ vertexColors: true }))
  const { shapes, paint, box, round, batchGeometry, carrotModel, baleModel, crateModel } = farmModels()
  const tmp = new T.Object3D()
  function batch(count = 0) {
    const geometry = own(batchGeometry())
    const mesh = count ? own(new T.InstancedMesh(geometry, material, count)) : new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  function put(mesh, i, x, z, y = 0, angle = 0, size = 1) {
    tmp.position.set(x, y, z)
    tmp.rotation.y = angle
    tmp.scale.setScalar(size)
    tmp.updateMatrix()
    mesh.setMatrixAt(i, tmp.matrix)
    mesh.instanceMatrix.needsUpdate = true
  }
  const light = 0xffefce,
    red = 0xbc4630,
    slate = 0x344155
  box(0x8fb644, 0, -0.36, 0, 180, 0.5, 106)
  for (let i = -5; i <= 5; i++) box(i % 2 ? 0x9ec651 : 0xa7ca58, 0, -0.1, i * 2.05, 41, 0.16, 2.05)
  box(0xe0bb75, 0, -0.03, 14, 160, 0.12, 3.7)
  for (let i = -8; i <= 8; i++) box(i % 3 ? 0xd6af52 : 0xbcc555, i * 8, -0.01, 27, 7.98, 0.09, 21)
  for (let i = -9; i <= 9; i++) box(i % 3 ? 0x8ebb4b : 0xb9ce55, i * 7, -0.01, -24, 6.95, 0.05, 19)
  function barn(x, z, scale, yaw = 0) {
    const group = shapes.length
    box(red, 0, 2, 0, 8, 4, 6)
    for (let i = -9; i <= 9; i++) box(0x9f3928, i * 0.42, 2, 3.02, 0.048, 4, 0.03)
    for (let s of [-1, 1]) {
      box(slate, 0, 4.87, 1.77 * s, 9, 0.29, 4.22, s * 0.52)
      box(light, 0, 4.76, 1.83 * s, 9.05, 0.16, 4.17, s * 0.52)
      box(light, 3.95 * s, 2, 3.02, 0.16, 4, 0.21)
      box(light, 2.74 * s, 2.57, 3.08, 1.26, 1.42, 0.15)
      box(0x446277, 2.74 * s, 2.57, 3.17, 1.01, 1.18, 0.1)
      box(light, 2.74 * s, 2.57, 3.24, 0.09, 1.2, 0.1)
      box(light, 2.74 * s, 2.57, 3.24, 1.14, 0.095, 0.1)
      box(light, 1.58 * s, 1.6, 3.19, 0.15, 3.21, 0.22)
      box(light, 0, 1.59, 3.19, 0.14, 4.11, 0.1, 0, 0, s * 0.76)
    }
    box(0x80312b, 0, 1.6, 3.1, 3.04, 3.2, 0.1)
    box(light, 0, 3.25, 3.19, 3.42, 0.23, 0.22)
    for (let i = group; i < shapes.length; i++)
      shapes[i].scale(scale, scale, scale).rotateY(yaw).translate(x, 0, z)
  }
  if (follow) valley(scene, paint, box, barn)
  barn(hay ? depot[0] : -10, hay ? -7.4 : follow ? -24.5 : -15.1, hay ? 1 : 1.05)
  barn(5, follow ? -26 : -20.2, 0.83)
  for (let i = 0; i < 60; i++) {
    const x = ((i * 17) % 65) - 32,
      z = i < 35 ? -15 - ((i * 3) % 8) : ((i * 7) % 24) - 12
    if (Math.abs(x) < 23 && (z > -14 || Math.abs(x + 14) < 6 || Math.abs(x - 5) < 4)) continue
    if (follow && Math.abs(x) < 31 && Math.abs(z) < 22) continue
    const h = 2.3 + (i % 6) * 0.37
    round(0x854f30, x, 0.72, z, 0.23, 1.53)
    for (let t = 0; t < 2; t++)
      paint(
        new T.ConeGeometry(1.66 - t * 0.45, h * 0.85, 7),
        t ? 0x388052 : 0x235a42,
        x,
        1.8 + h * t * 0.45,
        z,
      )
  }
  for (const s of [-1, 1]) {
    for (let i = -10; i <= 10; i++) {
      if (s > 0 && Math.abs(i) < 2) continue
      const x = 2.12 * i,
        z = 11.9 * s
      box(0x805231, x, 0.62, z, 0.19, 1.27, 0.19)
      box(light, x, 1.24, z, 0.21, 0.15, 0.21)
      if (i < 10 && !(s > 0 && i === -2)) {
        for (const y of [0.4, 0.94]) box(0xc5935d, x + 1.06, y, z, 2.13, 0.12, 0.12)
      }
    }
    for (let i = -5; i <= 5; i++) box(0xac7446, s * 21.2, 0.65, 2.1 * i, 0.2, 1.3, 0.2)
    for (const y of [0.4, 0.94]) box(0xc5935d, s * 21.2, y, 0, 0.12, 0.12, 23.8)
  }
  for (let i = 0; i < 78; i++) {
    const x = ((i * 31.7) % 68) - 34,
      z = ((i * 9.7) % 24) - 12
    if (Math.abs(x) < 19.3 && Math.abs(z) < 10.7) continue
    box(0x638d3c, x, 0.23, z, 0.1, 0.49, 0.12)
    box(i % 3 ? 0xffda52 : light, x, 0.53, z, 0.27, 0.18, 0.26)
  }
  if (hay) {
    box(0xd6a657, depot[0], 0.005, 0, 6.4, 0.12, 8.75)
    for (const s of [-1, 1]) {
      box(0xffdb42, depot[0], 0.08, s * 3.37, 5.42, 0.04, 0.27)
      box(0xffdb42, depot[0] + 2.57 * s, 0.08, 0, 0.27, 0.04, 6.77)
      for (let n = -1; n <= 1; n++)
        box(light, depot[0] + s * 0.57, 0.08, n * 1.68, 0.29, 0.04, 1.54, 0, s * 0.87)
    }
  } else {
    for (let r = 0; r < job.rows; r++) {
      const [x, z] = cells[job.cols * r]
      box(
        r % 2 ? 0x905630 : 0x804626,
        x + (job.cols - 1) * 0.845,
        0.008,
        z,
        job.cols * 1.69,
        0.08,
        follow ? 2.4 : 2.41,
      )
      for (const s of [-1, 1])
        box(0x653a26, x + (job.cols - 1) * 0.845, 0.06, z + 0.68 * s, job.cols * 1.69, 0.05, 0.35)
      for (const s of [-1, 1]) box(0xffdb91, s * 15.26, 0.04, z, 0.59, 0.07, 0.24)
    }
  }
  batch()
  if (hay) {
    baleModel()
  } else if (plough) {
    if (follow) {
      for (const s of [-1, 1]) box(0xcca145, 0, 0.16, s * 0.95, 1.69, 0.02, 0.19)
    }
    box(0xdcad46, 0, 0.08, 0, 1.69, 0.16, 2.39)
    for (let i = 0; i < 9; i++)
      box(
        i % 2 ? 0xffd46b : 0xf0bd4b,
        (i % 3) * 0.53 - 0.53,
        0.32,
        Math.floor(i / 3) * 0.69 - 0.69,
        0.09,
        0.45,
        0.1,
        0.18,
      )
  } else {
    carrotModel()
  }
  const crop = batch(cells.length)
  let crates
  if (job.id === 'gulrot') {
    crateModel()
    crates = batch(job.rows)
  }
  const cargo = hay ? trailerLoad(vehicle, crop.geometry, material) : []
  function refresh() {
    let n = 0
    cells.forEach(([x, z], i) => {
      if (hay && done.has(i)) put(crop, n++, 19.67, -6.4 + (i % 5) * 1.6, Math.floor(i / 5) * 1.8)
      if (!done.has(i) && !row.load?.includes(i)) put(crop, n++, x, z)
    })
    crop.count = n
    if (crates) {
      crates.count = Math.floor(done.size / job.cols)
      for (let i = 0; i < crates.count; i++) put(crates, i, 19.86, -5 + i * 1.74, 0.04, Math.PI / 2)
    }
    cargo.forEach((b, i) => (b.visible = i < row.load.length))
  }
  refresh()
  const shade = new T.Mesh(
    own(new T.CircleGeometry(1, 16)),
    own(new T.MeshBasicMaterial({ color: 0x301d17, transparent: true, opacity: 0.27, depthWrite: false })),
  )
  shade.scale.set(1.58, 2.28, 1)
  shade.rotation.x = -Math.PI / 2
  shade.position.set(0.22, 0.2, -0.12)
  vehicle.add(shade)
  scene.add(vehicle)
  // A gently bobbing gold marker points to the barn or the last patches.
  const shape = new T.Shape()
  shape.moveTo(-0.31, 0.86)
  for (const [x, y] of [
    [0.31, 0.86],
    [0.31, 0.18],
    [0.89, 0.18],
    [0, -0.78],
    [-0.89, 0.18],
    [-0.31, 0.18],
  ])
    shape.lineTo(x, y)
  shape.closePath()
  const arrow = new T.Mesh(own(new T.ShapeGeometry(shape)), own(new T.MeshBasicMaterial({ color: 0xffcf39 })))
  const outline = new T.Mesh(arrow.geometry, own(new T.MeshBasicMaterial({ color: 0x60431e })))
  outline.scale.setScalar(1.23)
  outline.position.z = -0.04
  arrow.add(outline)
  scene.add(arrow)
  const dust = new T.InstancedMesh(
    own(new T.IcosahedronGeometry(0.15, 0)),
    own(new T.MeshLambertMaterial({ color: hay ? 0xffec93 : 0xeab77a })),
    12,
  )
  scene.add(own(dust))
  dust.frustumCulled = false
  let time = 0
  function draw(renderer, w, h, dt, near) {
    time += dt
    const { x, z, angle, roll, steering, speed } = tractor
    vehicle.rotation.y = angle
    vehicle.position.set(x, 0.085 + 0.018 * Math.sin(roll * 4), z)
    for (const p of front) p.rotation.set(roll / 0.54, steering, 0, 'YXZ')
    for (const p of rear) p.rotation.x = roll / 0.78
    const target = drive.full()
      ? depot
      : cells.length - done.size <= (hay ? 2 : 8) &&
        cells.find((p, i) => !done.has(i) && !row.load?.includes(i))
    arrow.visible = !!target
    if (target) arrow.position.set(target[0], (hay ? 3.25 : 2.1) + Math.sin(time * 4) * 0.24, target[1])
    dust.count = speed > 1.4 ? 12 : 0
    for (let i = 0; i < dust.count; i++) {
      const age = (time * 1.65 + i / 12) % 1,
        length = -1.22 - age * 1.7
      put(
        dust,
        i,
        x + Math.sin(angle) * length + Math.cos(i * 3) * 0.91,
        z + Math.cos(angle) * length + Math.sin(i * 3) * 0.83,
        0.28 + age * 0.86,
        i,
        1.24 - age,
      )
    }
    if (follow) {
      const behind = follow(dt, w, h, near)
      arrow.quaternion.copy(behind.quaternion)
      renderer.render(scene, behind)
      return
    }
    const span = near ? Math.max(13, (24 * h) / w) : Math.max(28.8, (51 * h) / w)
    camera.left = -(camera.right = (span * w) / h / 2)
    camera.bottom = -(camera.top = span / 2)
    const tx = near ? x : 0,
      tz = near ? z : 0
    camera.position.set(tx, near ? 20 : 34, tz + 25)
    camera.lookAt(tx, 0, tz)
    arrow.quaternion.copy(camera.quaternion)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return {
    draw,
    refresh,
    dispose() {
      for (const resource of resources) resource.dispose()
    },
  }
}
