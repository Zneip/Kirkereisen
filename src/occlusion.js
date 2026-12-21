import * as T from 'three'
import { spatial } from './world.js'

// Keep one set of component volumes per tree or boulder model. A horizontal ray in
// each piece's own coordinates also works for open-ended, angled trunks.
// Counting each solid separately handles overlapping branches and crowns.
export function modelVolume(root) {
  root.updateMatrixWorld(true)
  const parts = []
  root.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    parts.push({
      inverse: m.matrixWorld.clone().invert(),
      box: g.boundingBox,
      positions: (g.index ? g.toNonIndexed() : g).attributes.position,
    })
  })
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(1, 0, 0.137).normalize())
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3()
  const crossings = []
  return (point) => {
    for (const part of parts) {
      ray.origin.copy(point).applyMatrix4(part.inverse)
      if (!part.box.containsPoint(ray.origin)) continue
      crossings.length = 0
      const p = part.positions
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i)
        b.fromBufferAttribute(p, i + 1)
        c.fromBufferAttribute(p, i + 2)
        if (
          ray.intersectTriangle(a, b, c, false, hit) &&
          !crossings.some((x) => Math.abs(x - hit.x) < 1e-6)
        )
          crossings.push(hit.x)
      }
      if (crossings.length % 2) return true
    }
    return false
  }
}

// Blender and our batching keep adjacent faces together. Bound short runs once,
// then intersect only runs touched by the finite camera segment. No hit lists,
// sorting or UV/normal interpolation are needed for a yes/no visibility test.
export function sightTest(geometry) {
  const {
    index,
    attributes: { position },
  } = geometry
  const vertex = (i) => (index ? index.getX(i) : i)
  const count = index?.count ?? position.count
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3()
  const runs = []
  for (let first = 0; first < count; first += 96) {
    const end = Math.min(first + 96, count),
      bounds = new T.Box3()
    for (let j = first; j < end; j++) bounds.expandByPoint(a.fromBufferAttribute(position, vertex(j)))
    runs.push({ bounds, first, end })
  }
  return (ray, lengthSq) => {
    for (const { bounds, first, end } of runs) {
      if (
        !bounds.containsPoint(ray.origin) &&
        (!ray.intersectBox(bounds, hit) || hit.distanceToSquared(ray.origin) > lengthSq)
      )
        continue
      for (let j = first; j < end; j += 3) {
        a.fromBufferAttribute(position, vertex(j))
        b.fromBufferAttribute(position, vertex(j + 1))
        c.fromBufferAttribute(position, vertex(j + 2))
        if (ray.intersectTriangle(a, b, c, false, hit) && hit.distanceToSquared(ray.origin) <= lengthSq)
          return true
      }
    }
    return false
  }
}

// The camera and the walker have independent collisions. Query only props
// near the sightline, including the part that contains the lens itself.
export function cameraFade(scene) {
  const cells = spatial(),
    active = new Map(),
    pool = []
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  const box = new T.Box3(),
    point = new T.Vector3(),
    inverse = new T.Matrix4()
  const ray = new T.Ray(),
    hit = new T.Vector3()
  const tests = new WeakMap()
  function preciseTest(geometry) {
    if (!tests.has(geometry)) tests.set(geometry, sightTest(geometry))
    return tests.get(geometry)
  }
  const lines = Array.from({ length: 3 }, () => new T.Vector3())
  let frame = 0
  const moving = new Set()
  // Boats move, and player-built bridges can be removed on reset.
  function follow(mesh) {
    mesh.updateWorldMatrix(true, false)
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const e = { mesh, matrix: mesh.matrixWorld, test: preciseTest(mesh.geometry) }
    moving.add(e)
    return () => {
      if (active.has(e)) finish(e, active.get(e))
      moving.delete(e)
    }
  }

  function track(mesh, index, matrix, label, precise = false, inside = null) {
    if (!matrix) {
      mesh.updateWorldMatrix(true, false)
      matrix = mesh.matrixWorld
    }
    const geom = mesh.geometry
    if (!geom.boundingBox) geom.computeBoundingBox()
    box.copy(geom.boundingBox).applyMatrix4(matrix)
    if (box.max.y - box.min.y < 0.46) return
    const entry = {
      mesh,
      index,
      matrix,
      label,
      test: precise ? preciseTest(geom) : null,
      inside,
      cut: false,
      seen: 0,
    }
    cells.add(entry, box.min.x, box.min.z, box.max.x, box.max.z, 4.5)
    return entry
  }

  // A segment in local space works for rotated, scaled houses and individual
  // trees. Use the actual faces on landmarks with projecting roofs and porches.
  function crosses(e, eye) {
    const geom = e.mesh.geometry
    inverse.copy(e.matrix).invert()
    ray.origin.copy(eye).applyMatrix4(inverse)
    if (e.inside) return geom.boundingBox.containsPoint(ray.origin) && e.inside(ray.origin)
    box.copy(geom.boundingBox).expandByScalar(0.055)
    if (box.containsPoint(ray.origin) && !e.test) return true
    for (const target of lines) {
      point.copy(target).applyMatrix4(inverse)
      ray.direction.subVectors(point, ray.origin).normalize()
      if (
        !box.containsPoint(ray.origin) &&
        (!ray.intersectBox(box, hit) ||
          hit.distanceToSquared(ray.origin) > point.distanceToSquared(ray.origin))
      )
        continue
      if (!e.test || e.test(ray, point.distanceToSquared(ray.origin))) return true
    }
    return false
  }

  function setInstance(e, matrix) {
    e.mesh.setMatrixAt(e.index, matrix)
    e.mesh.instanceMatrix.needsUpdate = true
  }
  // InstancedMesh material and geometry are shared. Detach only the affected
  // slot and render it with a pooled translucent mesh until sight is clear.
  function begin(e) {
    if (e.index !== undefined) setInstance(e, hidden)
    else e.mesh.visible = false
    const ghost =
      pool.pop() ||
      new T.Mesh(
        e.mesh.geometry,
        new T.MeshLambertMaterial({
          vertexColors: true,
          flatShading: true,
          transparent: true,
          depthWrite: true,
        }),
      )
    ghost.name = 'Kameragjennomsiktighet'
    ghost.matrixAutoUpdate = false
    ghost.matrix.copy(e.matrix)
    ghost.matrixWorldNeedsUpdate = true
    ghost.geometry = e.mesh.geometry
    ghost.castShadow = e.mesh.castShadow
    ghost.receiveShadow = e.mesh.receiveShadow
    ghost.renderOrder = 3
    ghost.material.opacity = 1
    if (e.mesh.instanceColor) e.mesh.getColorAt(e.index, ghost.material.color)
    else ghost.material.color.copy(e.mesh.material.color)
    scene.add(ghost)
    active.set(e, ghost)
  }
  function finish(e, ghost) {
    ghost.removeFromParent()
    pool.push(ghost)
    active.delete(e)
    if (e.index === undefined) e.mesh.visible = true
    else if (!e.cut) setInstance(e, e.matrix)
    if (e.label) e.label(true)
  }
  function cut(e, value) {
    e.cut = value
    if (active.has(e)) finish(e, active.get(e))
    setInstance(e, value ? hidden : e.matrix)
  }
  function update(camera, [x, z], floor, dt) {
    frame++
    const eye = camera.position,
      dx = eye.x - x,
      dz = eye.z - z
    const length = Math.hypot(dx, dz) || 1
    const sx = dx / length,
      sz = dz / length
    lines[0].set(x + sx * 0.09, floor + 1.46, z + sz * 0.09)
    for (let i = 1; i <= 2; i++) {
      const q = i === 1 ? 0.26 : -0.26
      lines[i].set(x + sx * 0.13 + q * sz, floor + 0.76, z + sz * 0.13 - q * sx)
    }
    const steps = Math.ceil(length / 7)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      for (const e of cells.at(x + t * dx, z + t * dz)) {
        if (e.cut || e.seen === frame || !e.mesh.parent) continue
        e.seen = frame
        if (!crosses(e, eye)) continue
        if (!active.has(e)) begin(e)
        if (e.label) e.label(false)
        e.hit = frame
      }
    }
    for (const e of moving) {
      e.mesh.updateWorldMatrix(true, false)
      if (crosses(e, eye)) {
        if (!active.has(e)) begin(e)
        e.hit = frame
      }
      const ghost = active.get(e)
      if (ghost) {
        ghost.matrix.copy(e.matrix)
        ghost.matrixWorldNeedsUpdate = true
      }
    }
    for (const [e, ghost] of active) {
      const obstructs = e.hit === frame
      if (!obstructs && (e.inside || !e.mesh.parent || ghost.material.opacity >= 0.985)) {
        finish(e, ghost)
        continue
      }
      const target = obstructs ? 0.105 : 1
      ghost.material.opacity +=
        (target - ghost.material.opacity) * (1 - Math.exp(-dt * (obstructs ? 36 : 17)))
    }
  }
  function clear() {
    for (const [e, ghost] of active) finish(e, ghost)
  }
  return { track, follow, cut, update, clear }
}
