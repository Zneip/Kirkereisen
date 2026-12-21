import * as T from 'three'
import { underground } from './verdalen.js'
import { ground, navigable, spatial, surface } from './world.js'

// A separate coordinate hash preserves the world generator's tree IDs and
// gives the same deposits on mobile and desktop, including after a reload.
export function goldChance(height) {
  return 0.018 + 0.069 * T.MathUtils.smoothstep(height, 5, 35)
}
export function deposits({ rocks, blocked }) {
  const result = []
  for (const { item, slot, galleryId } of rocks) {
    const [x, z, r] = item
    if (galleryId) {
      result.push({ id: galleryId, item, slot, gallery: true, phase: x + z })
      continue
    }
    const u = Math.round(100 * x),
      v = Math.round(100 * z)
    let h = Math.imul(u, 73856093) ^ Math.imul(v, 19349663) ^ 19
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
    const roll = ((h ^ (h >>> 16)) >>> 0) / 4294967296
    if (roll >= goldChance(ground(x, z))) continue
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      if (!navigable(blocked, x + Math.sin(a) * (r + 1), z + Math.cos(a) * (r + 1))) continue
      result.push({ id: u + ',' + v, item, slot, phase: roll * 240 })
      break
    }
  }
  return result
}

// Cast in model space, so the strike and the gold both sit on the actual facets.
function surfacePoint(geometry, ray) {
  const p = geometry.attributes.position
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    if (
      ray.intersectTriangle(
        a.fromBufferAttribute(p, i),
        b.fromBufferAttribute(p, i + 1),
        c.fromBufferAttribute(p, i + 2),
        true,
        hit,
      )
    )
      return hit
  }
  throw new Error('Treffpunktet ligger utenfor steinen')
}

function strikePoint({ slot: { batchCopy, index } }, [x, z]) {
  const matrix = batchCopy.matrices[index]
  const eye = new T.Vector3(x, 0, z).applyMatrix4(matrix.clone().invert())
  // Aim at the upper shoulder on the side facing the player.
  eye.y = 0
  if (eye.lengthSq() < 0.0001) eye.z = 1
  const direction = eye.normalize().negate()
  // Shift the contact up or down the rock to keep the stroke within reach on slopes.
  const shoulder = surface(x, z) + 0.025 - matrix.elements[13]
  const scale = matrix.elements[5]
  const y = T.MathUtils.clamp(
    T.MathUtils.clamp(0.68 * scale, shoulder + 0.5, shoulder + 1.2) / scale,
    0.37,
    0.9,
  )
  const start = new T.Vector3(0, y, 0).addScaledVector(direction, -2)
  return surfacePoint(batchCopy.geom, new T.Ray(start, direction)).applyMatrix4(matrix)
}

function vein(geometry) {
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0))
  return [
    [0.14, 0.21, 0.111],
    [0.249, 0.14, 0.066],
    [0.059, 0.278, 0.054],
    [-0.23, -0.18, 0.088],
    [-0.156, -0.26, 0.055],
  ].map(([x, z, r]) => {
    ray.origin.set(x, 2, z)
    const hit = surfacePoint(geometry, ray)
    return new T.Matrix4().makeScale(r, r * 0.87, r * 0.95).setPosition(hit)
  })
}
function gleam() {
  const vertices = []
  for (let i = 0; i < 8; i++) {
    for (const j of [i, i + 1]) {
      const angle = (j * Math.PI) / 4,
        r = j % 2 ? 0.21 : 1
      vertices.push(0.8 * r * Math.cos(angle), r * Math.sin(angle), 0)
    }
    vertices.push(0, 0, 0)
  }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
}

// Only one pick can swing at a time. Reuse both particle batches across all strikes.
function miningEffects(scene) {
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
    21,
  )
  const fragments = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({
      color: 0xffffff,
      flatShading: true,
    }),
    15,
  )
  sparks.name = 'Gnister'
  fragments.name = 'Steinsplinter'
  const ember = new T.Color(0xff7811),
    stamp = new T.Object3D(),
    tint = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    velocity = new T.Vector3()
  for (const mesh of [sparks, fragments]) {
    mesh.layers.enable(1)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  for (let i = 0; i < fragments.count; i++)
    fragments.setColorAt(i, tint.setHex([0x858779, 0xb9b8a1, 0x696c5e, 0xa3a696][i % 4]))
  let point, stone, beat, start
  function strike(at, rock, n) {
    point = at
    stone = rock
    beat = n
    start = null
  }
  function clear() {
    point = null
    sparks.visible = fragments.visible = false
  }
  function update(now) {
    if (!point) return
    start ??= now
    const t = now - start
    const [x, z, r] = stone.item
    const bearing = Math.atan2(point.z - z, point.x - x)
    sparks.visible = t < 0.37
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const angle = bearing + Math.sin(2.4 * i + beat * 0.9) * 1.52
        const speed = 1.9 + (i % 6) * 0.48
        const vy = 0.7 + ((i * 5 + beat) % 11) * 0.35
        const age = t + 0.014,
          life = 0.2 + (i % 5) * 0.041
        const fade = 1 - T.MathUtils.smoothstep(t, life * 0.42, life)
        velocity.set(Math.cos(angle) * speed, vy - 8.6 * age, Math.sin(angle) * speed)
        stamp.position.copy(point).addScaledVector(velocity, age)
        velocity.y -= 8.6 * age
        stamp.quaternion.setFromUnitVectors(up, velocity.normalize())
        const width = (i % 3 === 0 ? 0.031 : 0.019) * fade
        stamp.scale.set(width, 0.14 * fade, width)
        stamp.updateMatrix()
        sparks.setMatrixAt(i, stamp.matrix)
        tint.setHex(i % 3 === 0 ? 0xffcb43 : 0xfffee4).lerp(ember, 1 - fade)
        sparks.setColorAt(i, tint)
      }
      sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true
    }
    fragments.visible = !!stone.item.cut && t < 0.69
    if (fragments.visible) {
      const scale = stone.slot.height
      for (let i = 0; i < fragments.count; i++) {
        const a = i * 2.4 + bearing
        const radius = r * (0.23 + 0.14 * (i % 5)) + t * (0.9 + 0.28 * (i % 4))
        const u = x + Math.cos(a) * radius,
          v = z + Math.sin(a) * radius
        const size =
          (0.13 + 0.029 * (i % 5)) * scale * (1 - T.MathUtils.smoothstep(t, 0.31 + 0.04 * (i % 4), 0.68))
        const y = stone.top.y - scale * (0.32 + 0.19 * (i % 4)) + t * (1.2 + 0.38 * (i % 6)) - 10 * t * t
        stamp.position.set(u, Math.max(ground(u, v) + size * 0.47, y), v)
        stamp.rotation.set(a + 6 * t, t * 9, i - 5 * t)
        stamp.scale.set(size, size * 0.66, size * 1.15)
        stamp.updateMatrix()
        fragments.setMatrixAt(i, stamp.matrix)
      }
      fragments.instanceMatrix.needsUpdate = true
    } else if (!sparks.visible) clear()
  }
  return { strike, update, clear }
}

export function goldHunt(scene, terrain, pack, ui) {
  const { s } = pack,
    { $, release } = ui
  const story = $('goldStory')
  $('goldOk').onclick = () => story.close()
  const all = deposits(terrain)
  const effects = miningEffects(scene)
  const index = spatial()
  function setBroken({ item, slot }, broken) {
    item.cut = broken
    terrain.fade.cut(slot.batchCopy.slots[slot.index], broken)
  }
  function reset() {
    effects.clear()
    near = null
    for (const stone of all) if (stone.item.cut) setBroken(stone, false)
  }
  const cluster = all.length ? vein(all[0].slot.batchCopy.geom) : []
  if (all.length) all[0].slot.batchCopy.geom.computeBoundingBox()
  for (const stone of all) {
    const {
      slot: { batchCopy, index: i },
      item: [x, z],
    } = stone
    const matrix = batchCopy.matrices[i]
    stone.nuggets = cluster.map((local) => new T.Matrix4().multiplyMatrices(matrix, local))
    stone.top = new T.Vector3(0, batchCopy.geom.boundingBox.max.y, 0).applyMatrix4(matrix)
    index.add(stone, x, z, x, z, 42)
  }
  const pieces = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0xffb000,
      emissive: 0x8a4600,
      roughness: 0.31,
      metalness: 0.33,
      flatShading: true,
    }),
    all.length * cluster.length,
  )
  const stars = new T.InstancedMesh(
    gleam(),
    new T.MeshBasicMaterial({ color: 0xfff3a9, depthWrite: false }),
    all.length,
  )
  pieces.name = 'Gullårer'
  stars.name = 'Gullglimt'
  scene.add(pieces, stars)
  for (const m of [pieces, stars]) {
    m.layers.enable(1)
    m.frustumCulled = false
    m.count = 0
  }
  const stamp = new T.Object3D()
  let near = null
  function update(time, [x, z], camera) {
    near = null
    effects.update(time)
    let best = 1.65
    pieces.count = stars.count = 0
    const below = underground(x, z)
    for (const stone of index.at(x, z)) {
      if (s.gold[stone.id] || !!stone.gallery !== below) continue
      const [u, v, r] = stone.item,
        d = Math.hypot(x - u, z - v)
      if (d > 42) continue
      if (d - r < best) {
        near = stone
        best = d - r
      }
      if (d < 16) for (const mat of stone.nuggets) pieces.setMatrixAt(pieces.count++, mat)
      if (d < 2.8) continue
      const cycle = time * 2.56 + stone.phase
      const flash = Math.max(0, Math.cos(cycle)) ** 5
      const strength =
        flash * T.MathUtils.smoothstep(d, 2.8, 5) * (1 - T.MathUtils.smoothstep(d, 35, 42))
      if (strength < 0.015) continue
      stamp.position.copy(stone.top)
      stamp.position.y += 0.16 + 0.12 * flash
      stamp.quaternion.copy(camera.quaternion)
      stamp.rotateZ(0.35 * Math.sin(cycle))
      stamp.scale.setScalar((0.22 + d * 0.012) * strength)
      stamp.updateMatrix()
      stars.setMatrixAt(stars.count++, stamp.matrix)
    }
    for (const m of [pieces, stars]) {
      m.visible = m.count > 0
      if (m.visible) {
        m.instanceMatrix.clearUpdateRanges()
        m.instanceMatrix.addUpdateRange(0, m.count * 16)
        m.instanceMatrix.needsUpdate = true
      }
    }
  }
  function prompt() {
    if (!near) return null
    if (!s.goldIntro) {
      s.goldIntro = true
      pack.save()
      release()
      story.showModal()
    }
    const stone = near
    const { item, id } = stone
    return {
      text: '',
      detail: '',
      rock: item,
      contact: (pos) => strikePoint(stone, pos),
      strike(n, at) {
        effects.strike(at, stone, n)
      },
      run() {
        if (item.cut) return
        setBroken(stone, true)
        pack.mineGold(id)
      },
    }
  }
  function restore() {
    for (const stone of all) if (s.gold[stone.id]) setBroken(stone, true)
  }
  restore()
  return { update, prompt, reset, restore }
}
