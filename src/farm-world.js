import * as T from 'three'
import { farmModels, trailerLoad } from './farm-models.js'
import { ground } from './world.js'
import { buildTractor } from './farm-view.js'
import { chaseCamera } from './plough-camera.js'
import { depot, fieldPlan } from './farms.js'
import { fieldScale, fieldSites } from './farm-sites.js'
import { dayKey } from './daily.js'

const up = new T.Vector3(0, 1, 0)
const none = []
const all = new Map()
function currentRow(s, job) {
  return s.daily?.[job.id]?.run?.held ?? s.jobs[job.id]
}
// Plots stay worked on foot until the following game morning.
export function workedAtFarm(s, job) {
  const receipt = s.daily?.[job.id]
  const row = currentRow(s, job)
  if (row?.stage === 'active') return row.worked
  if (!receipt || (receipt.days.at(-1) ?? receipt.first) !== dayKey(s)) return none
  if (!all.has(job.id))
    all.set(
      job.id,
      Array.from({ length: job.total }, (_, i) => i),
    )
  return all.get(job.id)
}

function plot(scene, cells, job, site, height, vehicle) {
  const { parking } = site
  const hay = job.id === 'rundball',
    carrots = job.id === 'gulrot'
  const group = new T.Group()
  group.position.set(site.x, 0, site.z)
  group.rotation.y = site.yaw
  group.scale.setScalar(fieldScale)
  scene.add(group)
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const { box, batchGeometry: batch, baleModel, carrotModel, crateModel } = farmModels()
  // Make the yellow unloading area follow the actual terrain. Its painted
  // border has the same dimensions as the trigger in farmDrive.
  if (hay) {
    const [x, z] = depot
    for (let i = -2; i <= 2; i++)
      for (let k = -3; k <= 3; k++) {
        box((i + k) % 2 ? 0xeab044 : 0xf0bd4b, x + i, 0.01, z + k * 0.93, 1, 0.055, 0.94)
      }
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) box(0xfff3a1, x + i, 0.056, z + 3.22 * side, 0.85, 0.04, 0.18)
      for (let i = -3; i <= 3; i++) box(0xfff3a1, x + 2.46 * side, 0.056, z + i * 0.95, 0.18, 0.04, 0.78)
      for (let i = -1; i <= 1; i++)
        box(0xfff6bb, x + i * 1.25, 0.067, z + 0.52 * side, 0.34, 0.06, 1.43, 0, side * 0.67)
    }
  } else
    for (let r = 0; r < job.rows; r++) {
      const z = cells[job.cols * r][1]
      for (let i = 0; i < job.cols; i++) {
        const [x] = cells[job.cols * r + i]
        box(r % 2 ? 0x815036 : 0x714129, x, -0.083, z, 1.69, 0.3, 2.4)
        for (const side of [-1, 1]) {
          box(0x58321f, x, 0.057, z + side * 0.59, 1.69, 0.064, 0.27)
          box(0x95603c, x, 0.066, z + side * 0.59 + 0.22, 1.69, 0.095, 0.22)
        }
      }
      for (const side of [-1, 1]) {
        box(0xffeed1, 15.35 * side, 0.34, z, 0.11, 0.69, 0.11)
        box(0xc64d30, 15.35 * side, 0.63, z, 0.13, 0.23, 0.13)
        box(0xffdd83, 15.15 * side, 0.04, z, 0.6, 0.08, 0.26)
      }
    }
  // White corners and a blue P mark the starting bay.
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(0xfff5cf, parking[0] + 2.42 * s, 0.038, parking[1] + 1.87 * t, 1.15, 0.077, 0.15)
      box(0xfff5cf, parking[0] + 2.93 * s, 0.038, parking[1] + 1.5 * t, 0.15, 0.077, 0.89)
    }
  const bed = batch()
  const attr = bed.attributes.position
  for (let i = 0; i < attr.count; i++) attr.setY(i, attr.getY(i) + height(attr.getX(i), attr.getZ(i)))
  bed.computeVertexNormals()
  const soil = new T.Mesh(bed, material)
  soil.receiveShadow = true
  group.add(soil)
  let crates
  if (carrots) {
    crateModel()
    crates = new T.InstancedMesh(batch(), material, job.rows)
    for (let i = 0; i < job.rows; i++) {
      const x = 19.99,
        z = -4.5 + i * 1.8
      crates.setMatrixAt(i, new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, height(x, z), z))
    }
    crates.frustumCulled = false
    group.add(crates)
    carrotModel()
  } else if (hay) baleModel()
  else {
    box(0xd8a74b, 0, 0.082, 0, 1.69, 0.208, 2.395)
    for (const s of [-1, 1]) box(0xb88036, 0, 0.19, 0.97 * s, 1.69, 0.022, 0.17)
    for (let i = 0; i < 12; i++) {
      const x = ((i % 3) - 1) * 0.54 + 0.077 * Math.sin(i * 12)
      const z = (Math.floor(i / 3) - 1.5) * 0.56 + 0.083 * Math.cos(i * 4)
      box(
        [0xffdd72, 0xf5bb4b, 0xffcd57][i % 3],
        x,
        0.318,
        z,
        0.081,
        0.32 + 0.12 * Math.sin(i * 5),
        0.087,
        0,
        0,
        0.13 * Math.sin(i * 3.5),
      )
    }
  }
  const crop = new T.InstancedMesh(batch(), material, cells.length)
  crop.name = job.id + '-avling'
  // Match the slope matrix of each bale, including after unloading. The
  // contact shadows remain legible with dynamic shadows turned off on phones.
  let shadows
  if (hay) {
    const patch = new T.CircleGeometry(1, 16)
      .rotateX(-Math.PI / 2)
      .scale(1.06, 1, 0.89)
      .translate(0, 0.044, 0)
    shadows = new T.InstancedMesh(
      patch,
      new T.MeshBasicMaterial({
        color: 0x372617,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
      cells.length,
    )
    shadows.frustumCulled = false
    group.add(shadows)
    crop.castShadow = true
  }
  const cargo = hay ? trailerLoad(vehicle, crop.geometry, material) : []
  const delivered = hay
    ? cells.map((_, i) => {
        const x = 20,
          z = ((i % 5) - 2) * 1.68
        return new T.Matrix4().setPosition(x, height(x, z) + 1.8 * Math.floor(i / 5), z)
      })
    : []
  crop.receiveShadow = true
  crop.frustumCulled = false
  group.add(crop)
  const transforms = cells.map(([x, z]) => {
    const sx = (height(x + 0.845, z) - height(x - 0.845, z)) / 1.69
    const sz = (height(x, z + 1.2) - height(x, z - 1.2)) / 2.4
    return new T.Matrix4().set(1, 0, 0, x, sx, 1, sz, height(x, z), 0, 0, 1, z, 0, 0, 0, 1)
  })
  const sign = new T.Group()
  const sx = parking[0] - 2.9,
    sz = parking[1] - 3.15
  sign.position.set(sx, height(sx, sz), sz)
  sign.rotation.y = 0.32
  group.add(sign)
  box(0x53616a, 0, 1.12, 0, 0.11, 2.3, 0.11)
  box(0xfff9e2, 0, 2.42, 0, 0.12, 1.56, 1.44)
  for (const s of [-1, 1]) {
    box(0x1764a7, 0.07 * s, 2.42, 0, 0.047, 1.4, 1.29)
    box(0xfff9e2, 0.106 * s, 2.42, 0.26 * s, 0.035, 0.97, 0.17)
    box(0xfff9e2, 0.106 * s, 2.84, 0, 0.035, 0.16, 0.62)
    box(0xfff9e2, 0.106 * s, 2.36, 0, 0.035, 0.16, 0.62)
    box(0xfff9e2, 0.106 * s, 2.6, -0.24 * s, 0.035, 0.49, 0.16)
  }
  sign.add(new T.Mesh(batch(), material))
  const ring = new T.Mesh(
    new T.RingGeometry(2.17, 2.48, 40),
    new T.MeshBasicMaterial({ color: 0x72eaff, side: T.DoubleSide }),
  )
  ring.geometry.rotateX(-Math.PI / 2)
  const band = ring.geometry.attributes.position
  for (let i = 0; i < band.count; i++)
    band.setY(i, height(parking[0] + band.getX(i), parking[1] + band.getZ(i)) + 0.13)
  ring.position.set(parking[0], 0, parking[1])
  group.add(ring)
  const pointer = new T.Mesh(new T.ConeGeometry(0.61, 1.08, 6), new T.MeshBasicMaterial({ color: 0xffda55 }))
  pointer.rotation.z = Math.PI
  group.add(pointer)
  ring.visible = pointer.visible = false
  let prior,
    count = -1,
    lastLoad = -1
  function show(worked, load = none) {
    if (worked === prior && worked.length === count && load.length === lastLoad) return
    prior = worked
    count = worked.length
    lastLoad = load.length
    const absent = new Set([...worked, ...load])
    let j = 0
    for (let i = 0; i < cells.length; i++) if (!absent.has(i)) crop.setMatrixAt(j++, transforms[i])
    if (hay) for (let i = 0; i < count; i++) crop.setMatrixAt(j++, delivered[i])
    if (crates) crates.count = Math.floor(count / job.cols)
    cargo.forEach((b, i) => (b.visible = i < load.length))
    if (shadows) {
      const matrix = new T.Matrix4()
      shadows.count = j - Math.max(0, count - 5)
      for (let i = 0; i < shadows.count; i++) {
        crop.getMatrixAt(i, matrix)
        shadows.setMatrixAt(i, matrix)
      }
      shadows.instanceMatrix.needsUpdate = true
    }
    crop.count = j
    crop.instanceMatrix.needsUpdate = true
  }
  return { group, ring, pointer, show }
}

export function worldField(scene, library, state, ui, job) {
  const site = fieldSites[job.id]
  const { parking, parkedPose, onMap, yaw: fieldYaw } = site
  const hay = job.id === 'rundball',
    carrots = job.id === 'gulrot'
  const origin = new T.Vector3(site.x, 0, site.z)
  const rotation = new T.Quaternion().setFromAxisAngle(up, fieldYaw)
  const height = (x, z) => ground(...onMap(x, z)) / fieldScale
  const distToBay = (v) => Math.hypot(v.x - parking[0], v.z - parking[1])
  const cells = fieldPlan(job)
  const vehicle = buildTractor(library, job, true)
  const { group, ring, pointer, show } = plot(scene, cells, job, site, height, vehicle)
  vehicle.scale.setScalar(fieldScale)
  scene.add(vehicle)
  const driver = vehicle.getObjectByName('TractorDriver')
  driver.visible = false
  for (const p of vehicle.children) p.castShadow = p.receiveShadow = true
  const front = vehicle.children.filter((p) => p.name === 'FrontTyre')
  const rear = vehicle.children.filter((p) => p.name === 'RearTyre')
  const spot = [...job.at]
  const forward = new T.Vector3(),
    normal = new T.Vector3(),
    right = new T.Vector3(),
    basis = new T.Matrix4()
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({ color: 0x392617, transparent: true, opacity: 0.29, depthWrite: false }),
  )
  shadow.scale.set(1.54, 2.4, 1)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.19, -0.18)
  vehicle.add(shadow)
  const dust = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.13, 0),
    new T.MeshLambertMaterial({ color: 0xc4945b }),
    14,
  )
  const particle = new T.Object3D()
  dust.frustumCulled = false
  dust.visible = false
  group.add(dust)
  let heading = 0
  function place(x, z, angle, roll = 0, steering = 0) {
    const [a, b] = onMap(x, z)
    spot[0] = a
    spot[1] = b
    heading = angle + fieldYaw
    const sa = Math.sin(heading),
      ca = Math.cos(heading)
    const grade = (u, v) => (ground(a + 0.85 * u, b + 0.85 * v) - ground(a - 0.85 * u, b - 0.85 * v)) / 1.7
    forward.set(sa, grade(sa, ca), ca).normalize()
    right.set(ca, grade(ca, -sa), -sa).normalize()
    normal.crossVectors(forward, right).normalize()
    right.crossVectors(normal, forward)
    vehicle.quaternion.setFromRotationMatrix(basis.makeBasis(right, normal, forward))
    const rise = hay ? 0 : T.MathUtils.smoothstep(Math.min(14.9 - Math.abs(x), 8.96 - Math.abs(z)), 0, 1.25)
    vehicle.position.set(a, ground(a, b) + 0.023 + 0.096 * rise, b)
    for (const wheel of front) wheel.rotation.set(roll / 0.54, steering, 0, 'YXZ')
    for (const wheel of rear) wheel.rotation.x = roll / 0.78
  }
  place(...parkedPose)
  let pose
  function walk(pos) {
    const row = currentRow(state, job)
    if (pose !== row?.pose) {
      pose = row?.pose
      place(...(pose ?? parkedPose))
    }
    group.visible = Math.hypot(pos[0] - site.x, pos[1] - site.z) < 112
    if (group.visible) show(workedAtFarm(state, job), row?.load)
  }
  function mount(drive, mark) {
    const v = drive.tractor
    const follow = chaseCamera(v)
    const initial = ui.enterField()
    const eye = new T.Vector3(),
      target = new T.Vector3()
    let elapsed = 0
    driver.visible = true
    mark.visible = false
    vehicle.visible = group.visible = true
    function refresh() {
      const load = drive.row.load ?? none
      show(drive.row.worked, load)
      const left = cells.length - drive.done.size
      const unloading = drive.full()
      pointer.visible = hay ? unloading || left <= 2 : left <= 8
      ring.visible = left === 0
      if (pointer.visible) {
        const [x, z] = !left
          ? parking
          : unloading
            ? depot
            : cells.find((p, i) => !drive.done.has(i) && !load.includes(i))
        pointer.position.set(x, height(x, z) + 2.6, z)
        pointer.material.color.setHex(left ? 0xffda55 : 0x53e7ff)
      }
    }
    refresh()
    return {
      refresh,
      timeScale: 0.86,
      get parked() {
        return distToBay(v) < 3.55
      },
      draw(renderer, w, h, dt, near) {
        elapsed += dt
        const { x, z, angle, roll, steering, speed } = v
        place(x, z, angle, roll, steering)
        if (pointer.visible)
          pointer.position.y =
            height(pointer.position.x, pointer.position.z) + 2.6 + 0.25 * Math.sin(elapsed * 4)
        const toolOffset = carrots ? 2.42 : -2.45
        dust.visible =
          !hay &&
          Math.abs(speed) > 1 &&
          Math.abs(x + Math.sin(angle) * toolOffset) < 14.4 &&
          Math.abs(z + Math.cos(angle) * toolOffset) < 8.42
        if (dust.visible)
          for (let i = 0; i < 14; i++) {
            const age = (elapsed * 1.4 + i / 14) % 1
            const tail = toolOffset - age * 0.83,
              side = Math.cos(i * 3.27) * 1.17
            particle.position.set(
              x + Math.sin(angle) * tail + Math.cos(angle) * side,
              height(x, z) + 0.24 + age * 0.62,
              z + Math.cos(angle) * tail - Math.sin(angle) * side,
            )
            particle.scale.setScalar(1 - age)
            particle.updateMatrix()
            dust.setMatrixAt(i, particle.matrix)
            dust.instanceMatrix.needsUpdate = true
          }
        const camera = follow(dt, w, h, near)
        camera.position.multiplyScalar(fieldScale).applyQuaternion(rotation).add(origin)
        camera.position.y += ground(...spot)
        camera.quaternion.premultiply(rotation)
        // The eastern headland borders a tall barn. Look over the roof when
        // turning there, without tilting the horizon or losing the plough.
        const lift =
          2.3 *
          T.MathUtils.smoothstep(8 - Math.hypot(camera.position.x - 335.31, camera.position.z + 70.69), 0, 5)
        camera.position.y += lift
        camera.rotateX(-lift * 0.072)
        if (initial && elapsed < 0.76) {
          const t = T.MathUtils.smoothstep(elapsed, 0, 0.76)
          // Orbit the cab instead of cutting through it when entering
          // from the opposite side of the tractor.
          const start = eye.copy(initial.position).sub(vehicle.position)
          const a = Math.atan2(start.x, start.z)
          const radius = Math.hypot(start.x, start.z)
          camera
            .getWorldDirection(target)
            .multiplyScalar(camera.position.distanceTo(vehicle.position))
            .add(camera.position)
          const end = camera.position.sub(vehicle.position)
          const diff = Math.atan2(end.x, end.z) - a
          const yaw = a + Math.atan2(Math.sin(diff), Math.cos(diff)) * t
          const distance = T.MathUtils.lerp(radius, Math.hypot(end.x, end.z), t)
          const lift = T.MathUtils.lerp(start.y, end.y, t) + Math.sin(t * Math.PI) * 0.85
          camera.position.set(distance * Math.sin(yaw), lift, distance * Math.cos(yaw)).add(vehicle.position)
          initial.getWorldDirection(eye).multiplyScalar(radius).add(initial.position)
          camera.lookAt(eye.lerp(target, t))
        }
        ui.drawField(camera, spot, dt)
      },
      dispose() {
        driver.visible = dust.visible = pointer.visible = ring.visible = false
        pose = drive.row.pose
        if (drive.done.size === job.total && distToBay(v) < 3.55) {
          pose = undefined
          place(...parkedPose)
        }
        ui.leaveField(spot, heading)
      },
    }
  }
  return {
    vehicle,
    spot,
    walk,
    mount,
    blocks(x, z) {
      const a = x - spot[0],
        b = z - spot[1],
        c = Math.cos(heading),
        s = Math.sin(heading)
      const along = a * s + b * c
      return (
        Math.abs(a * c - b * s) < 1.08 &&
        along > (hay ? -3.48 : carrots ? -1.42 : -2.28) &&
        along < (carrots ? 2.45 : 1.45)
      )
    },
  }
}
