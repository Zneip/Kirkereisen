import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground, roadDistance, spatial, navigable } from './world.js'
import { patches } from './errand-sites.js'

export const duration = 10
export const maxDuration = 30
export const regrow = 60

// Fruit ripens in game time. The boost runs even at rest while on foot.
// Keep both counters with the journey while the player tries a trial.
function emptyState() {
  return { time: 0, left: 0, apple: false, picked: new Map() }
}
export function fruitClock() {
  let state = emptyState()
  return {
    get left() {
      return state.left
    },
    get apple() {
      return state.apple
    },
    get rested() { return state.rested },
    rest(seconds = 20) {
      if (state.left >= seconds) return
      state.rested = true
      state.left = Math.min(seconds, maxDuration)
    },
    get seconds() {
      return Math.ceil(state.left - 1e-8) || 0
    },
    get fraction() {
      return state.left / maxDuration
    },
    // On the last step only boost the part of the frame still covered.
    multiplier(dt) {
      return dt > 0 ? 1 + (0.5 * Math.min(dt, state.left)) / dt : 1
    },
    advance(dt, onFoot = true) {
      state.time += dt
      if (!onFoot || !state.left) return
      state.left -= dt
      if (state.left < 1e-8) state.left = 0
    },
    available(spot) {
      return !spot.tree?.cut && state.time >= (state.picked.get(spot) ?? 0)
    },
    pick(spot) {
      if (!this.available(spot)) return false
      state.picked.set(spot, state.time + regrow)
      state.apple = !!spot.tree
      state.rested = false
      state.left = Math.min(maxDuration, state.left + duration)
      return true
    },
    snapshot() {
      return state
    },
    restore(saved) {
      state = saved ?? emptyState()
    },
  }
}

export function harvestSites({ fruitSpots, blocked }) {
  const selected = [],
    occupied = spatial()
  // Roadside plantings have priority over the scattered woodland fruit.
  const roadside = [],
    woods = [],
    candidates = []
  for (const s of fruitSpots) {
    if (s.trailDistance || s.x === -8.21) candidates.push(s)
    else if (roadDistance(s.x, s.z) < 9) roadside.push(s)
    else woods.push(s)
  }
  candidates.push(...roadside, ...woods)
  for (const s of candidates) {
    const { x, z, tree, size, height, angle = 0 } = s
    if (tree?.retired || patches.some(([u, v]) => Math.hypot(u - x, v - z) < 9)) continue
    const clearance = s.trailDistance ? 6 : roadDistance(x, z) < 9 ? 39 : 24
    if (occupied.at(x, z).some((p) => Math.hypot(p.x - x, p.z - z) < clearance)) continue
    const radius = tree ? Math.max(2.08, tree[2] + 1.48) : s.trailDistance ? 2.28 : 1.72
    if (!tree && !navigable(blocked, x, z)) continue
    if (
      tree &&
      !Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).some((a) =>
        navigable(blocked, x + 1.45 * Math.cos(a), z + 1.45 * Math.sin(a)),
      )
    )
      continue
    const fruits = []
    const base = ground(x, z)
    for (let i = 0; i < 3; i++) {
      // Match the three outer branches of the actual rotated crown.
      const a = 0.32 + i * 2.094 - angle,
        r = size * (tree ? 1.01 : 0.48)
      const y = base + (tree ? (1.48 + 0.195 * i) * height : 0.78 * height + 0.12 + (i % 2) * 0.13)
      fruits.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r])
    }
    const spot = { ...s, radius, fruits }
    selected.push(spot)
    occupied.add(spot, x, z, x, z, 40)
  }
  return selected
}

// One vertex-coloured mesh per fruit type, instanced only near the walker.
function model(apple) {
  const parts = []
  function shape(color, x, y, z, w, h, d, tilt = 0, geom = new T.IcosahedronGeometry(1, 0)) {
    if (geom.index) geom = geom.toNonIndexed()
    geom.deleteAttribute('uv')
    geom.scale(w, h, d).rotateZ(tilt).translate(x, y, z)
    const count = geom.attributes.position.count
    const colors = new Float32Array(count * 3)
    const c = new T.Color(color)
    for (let n = 0; n < count; n++) c.toArray(colors, n * 3)
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(geom)
  }
  if (apple) {
    for (const side of [-1, 1])
      shape(
        side === 1 ? 0xf43820 : 0xe81b17,
        side * 0.086,
        0.014,
        0,
        0.22,
        0.267,
        0.254,
        -side * 0.24,
        new T.IcosahedronGeometry(1, 1),
      )
    shape(0x843811, 0.02, 0.314, 0, 0.027, 0.21, 0.027, -0.22, new T.CylinderGeometry(0.75, 1, 1, 5))
    shape(0xffb86a, -0.136, 0.14, 0.208, 0.045, 0.073, 0.02, -0.6)
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      shape(
        i % 2 ? 0xff3857 : 0xe81547,
        0.157 * Math.cos(a),
        0.045,
        0.157 * Math.sin(a),
        0.135,
        0.139,
        0.135,
      )
      shape(
        i % 2 ? 0xc31546 : 0xf22649,
        0.107 * Math.cos(a + 0.46),
        -0.108,
        0.107 * Math.sin(a + 0.46),
        0.112,
        0.117,
        0.112,
      )
    }
    shape(0xbd1044, 0, -0.206, 0, 0.105, 0.1, 0.105)
  }
  for (const side of [-1, 1])
    shape(
      side === 1 ? 0xb8ee36 : 0x68b42c,
      side * 0.153,
      apple ? 0.352 : 0.202,
      0,
      0.208,
      0.072,
      0.105,
      side * (apple ? 0.48 : 0.25),
    )
  const result = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return result
}
export function orchard(scene, terrain, { $, cue, pop }) {
  const sites = harvestSites(terrain),
    index = spatial(),
    clock = fruitClock()
  for (const s of sites) index.add(s, s.x, s.z, s.x, s.z, 36)
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    emissive: 0x421310,
    flatShading: true,
  })
  const stars = new T.MeshBasicMaterial({ color: 0xfff9ad })
  const mesh = (name, geometry, material) => {
    const m = new T.InstancedMesh(geometry, material, 96)
    m.name = name
    m.count = 0
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
    return m
  }
  const apples = mesh('Epler', model(true), mat),
    berries = mesh('Bringebær', model(false), mat)
  const sparkle = mesh('Fruktglimt', new T.OctahedronGeometry(1), stars)
  const meshes = [apples, berries, sparkle]
  const dummy = new T.Object3D()
  function put(m, x, y, z, w, h, d, a = 0) {
    if (m.count >= m.instanceMatrix.count) return
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.y = a
    dummy.updateMatrix()
    m.setMatrixAt(m.count++, dummy.matrix)
  }
  const badge = $('strideBoost')
  const foot = new T.Vector3(),
    bar = $('boostMeter')
  let last = '',
    lastY = -1,
    lastFill = -1
  function display(camera, feet, height, visible) {
    const show = visible && clock.left > 0
    const hidden = !show
    if (badge.hidden !== hidden) badge.hidden = hidden
    if (!show) return
    // Position in CSS pixels. This also follows the hiker in overview mode.
    foot.copy(feet).project(camera)
    const y = Math.round((height * (1 - foot.y)) / 2) + Math.round(Math.min(14, height * 0.02))
    if (y !== lastY) {
      badge.style.top =
        'min(' + y + 'px, calc(100% - var(--boost-height) - max(6px, env(safe-area-inset-bottom))))'
      lastY = y
    }
    const fill = Math.round(clock.fraction * 1000) / 1000
    if (fill !== lastFill) {
      bar.style.transform = 'scaleX(' + fill + ')'
      lastFill = fill
    }
    const seconds = clock.seconds
    const key = seconds + (clock.rested ? 'r' : clock.apple ? 'a' : 'b')
    if (key === last) return
    last = key
    $('boostHome').hidden = !clock.rested
    $('boostApple').hidden = !!clock.rested || !clock.apple
    $('boostBerry').hidden = !!clock.rested || clock.apple
    $('boostTime').textContent = seconds + ' s'
    $('boostName').textContent = clock.rested ? 'Uthvilt' : clock.apple ? 'Eple' : 'Bringebær'
  }
  // A player waiting by one bush needs to leave and approach it again.
  let standingAt = null
  function update([x, z], now, canPick) {
    if (standingAt && Math.hypot(x - standingAt.x, z - standingAt.z) > standingAt.radius + 0.25)
      standingAt = null
    for (const m of meshes) m.count = 0
    for (const s of index.at(x, z)) {
      const d = (x - s.x) ** 2 + (z - s.z) ** 2
      if (d > 36 ** 2 || !clock.available(s)) continue
      if (canPick && standingAt !== s && d < s.radius ** 2) {
        const before = clock.seconds
        if (!clock.pick(s)) continue
        standingAt = s
        // Match the whole seconds on the meter, including the last partial refill.
        pop(s.tree ? 'apple' : 'berry', s.tree ? 'Eple' : 'Bringebær', clock.seconds - before)
        cue('fruit')
        continue
      }
      const phase = now * 2.9 + s.x
      const size = (s.tree ? 1.04 : 0.91) * (1 + 0.038 * Math.sin(phase))
      for (const [a, y, b] of s.fruits)
        put(s.tree ? apples : berries, a, y, b, size, size, size, phase * 0.54)
      for (let j = 0; j < 2; j++) {
        const [a, h, b] = s.fruits[j]
        const w = Math.max(0, Math.sin(phase * 1.68 + j * 3.14)) ** 3 * 0.18
        if (w < 0.01) continue
        const y = h + 0.43 + Math.sin(phase + j) * 0.11
        put(sparkle, a, y, b, w * 0.28, w, w * 0.28)
        put(sparkle, a, y, b, w * 0.88, w * 0.22, w * 0.88)
      }
    }
    for (const m of meshes) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
  return {
    update,
    display,
    multiplier: clock.multiplier,
    rest: clock.rest,
    advance: clock.advance,
    snapshot: () => ({ clock: clock.snapshot(), standingAt }),
    restore(saved) {
      clock.restore(saved?.clock)
      standingAt = saved?.standingAt ?? null
      badge.hidden = true
    },
  }
}
