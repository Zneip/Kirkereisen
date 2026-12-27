import * as T from 'three'
import { inPool, waterfallBed } from './verdalen.js'
import { pickSpecies, fishIds, lakeScale } from './species.js'
import { findCast, lakeAt, nearJump } from './fishing-spots.js'
import { bearing, channel, node, shoreDistance } from './hydrology.js'
import { waterHeight } from './water.js'
import { roadDistance, piers, atFerry, ground } from './world.js'

// Select a short open reach near the walker. Both ends and the approach
// below the surface need clearance from shoals, crossings and moorings.
export function jumpSpot([x, z], camera, random = Math.random) {
  camera.updateMatrixWorld()
  const projected = new T.Vector3()
  let best = Infinity,
    chosen = null
  for (let u = Math.round(x) - 16; u <= x + 16; u++)
    for (let v = Math.round(z) - 16; v <= z + 16; v++) {
      const i = node(u, v),
        kind = channel(i)
      if (!kind || shoreDistance(u, v) < 1.28 || waterfallBed(u, v)) continue
      const dist = Math.hypot(u - x, v - z)
      if (dist < 4.3 || dist > 16) continue
      const y = waterHeight(u, v)
      projected.set(u, y + 0.68, v).project(camera)
      if (Math.abs(projected.x) > 0.79 || Math.abs(projected.y) > 0.62 || Math.abs(projected.z) > 1)
        continue
      const score =
        Math.abs(dist - 7.2) * 0.62 +
        Math.abs(Math.abs(projected.x) - 0.39) * 6 +
        random() * 3.4 -
        (inPool(u, v) ? 6 : 0)
      if (score >= best) continue
      if (atFerry(u, v, 2.7) || piers.some(([a, b]) => Math.hypot(a - u, b - v) < 4.7)) continue
      const angle =
        kind === 3
          ? bearing(i) + Math.PI
          : Math.atan2(camera.matrixWorld.elements[2], camera.matrixWorld.elements[0]) +
            (random() < 0.5 ? Math.PI : 0)
      const dx = Math.cos(angle),
        dz = Math.sin(angle)
      let clear = true
      for (let j = -5; j <= 5; j++) {
        const a = u + dx * j * 0.45,
          b = v + dz * j * 0.45
        if (
          waterfallBed(a, b) ||
          shoreDistance(a, b) < 0.96 ||
          roadDistance(a, b) < 2.26 ||
          Math.abs(waterHeight(a, b) - y) > 0.25
        ) {
          clear = false
          break
        }
      }
      if (!clear) continue
      for (let j = 1; j < 10; j++) {
        const t = j * 0.1,
          c = camera.position
        if (ground(c.x + (u - c.x) * t, c.z + (v - c.z) * t) > c.y + (y + 0.55 - c.y) * t) {
          clear = false
          break
        }
      }
      if (!clear) continue
      chosen = { x: u, z: v, dx, dz, kind }
      best = score
    }
  return chosen
}
export function jumpPath(spot, rng = Math.random) {
  const { x, z, dx, dz, kind } = spot
  const length = 2.55 + 0.54 * rng(),
    rise = 1.23 + 0.56 * rng()
  const duration = Math.sqrt((8 * rise) / 9.81)
  const start = [x - (dx * length) / 2, z - (dz * length) / 2],
    end = [x + (dx * length) / 2, z + (dz * length) / 2]
  const low = waterHeight(...start),
    high = waterHeight(...end)
  const rapids = kind === 3 && inPool(x, z)
  const species = pickSpecies(kind, rng, rapids)
  const size = kind === 2 ? lakeScale(lakeAt(x, z)?.[1]) : 1
  const scale =
    (species === 'Laks' || species === 'Torsk' ? 0.76 : 0.63) *
    (0.93 + 0.18 * rng()) *
    Math.sqrt(size) *
    (rapids ? 1.21 : 1)
  return {
    start,
    end,
    duration,
    species,
    scale,
    pose(t) {
      const f = t / duration
      return {
        x: start[0] + f * length * dx,
        z: start[1] + f * length * dz,
        y: low + (high - low) * f + 4 * rise * f * (1 - f),
        pitch: Math.atan2(high - low + 4 * rise * (1 - 2 * f), length),
        yaw: Math.atan2(-dz, dx),
        roll: Math.sin(f * 2 * Math.PI) * 0.27,
      }
    },
  }
}

// Each reusable fish is a single mesh. Bend the body behind the gill plates
// with a travelling wave. The head follows the tangent of the ballistic arc.
export function swimmer(model) {
  const fish = model.clone()
  fish.geometry = model.geometry.clone()
  const p = fish.geometry.attributes.position
  const original = p.array.slice(),
    weights = new Float32Array(original.length)
  p.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < original.length; i += 3) {
    const x = original[i],
      k = Math.max(0, (0.56 - x) / 1.55)
    weights[i] = k * k
    weights[i + 1] = 0.264 * k * k * Math.sin(5 * x)
    weights[i + 2] = 0.264 * k * k * Math.cos(5 * x)
  }
  fish.castShadow = true
  fish.frustumCulled = false
  fish.visible = false
  return {
    fish,
    bend(phase, arch) {
      const sin = Math.sin(phase),
        cos = Math.cos(phase)
      for (let i = 0; i < original.length; i += 3) {
        const sway = weights[i + 1] * cos + weights[i + 2] * sin
        p.array[i] = original[i] + 0.6 * sway * sway
        p.array[i + 1] = original[i + 1] - weights[i] * arch
        p.array[i + 2] = original[i + 2] + sway
      }
      p.needsUpdate = true
    },
  }
}

// The water shader uses the heading divided by length to scale its silhouette.
export function fishShadow(water, index, x, z, angle, length, opacity) {
  const depth = shoreDistance(x, z)
  water.uniforms.shoal.value[index].set(x, z, Math.cos(angle) / length, Math.sin(angle) / length)
  const opacityVector = index < 3 ? water.uniforms.fishOpacity : water.uniforms.extraFish
  opacityVector.value.setComponent(
    index % 3,
    opacity * T.MathUtils.smoothstep(depth, 0, length * 0.48),
  )
}

// Swim along two different paths. The heading follows the tangent through each turn.
export function cruise(water, time, x, z, yaw, scale) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  for (let i = 0; i < 2; i++) {
    const t = i ? time * 0.51 + 2.8 : time * 0.64
    const rx = i ? 1.86 : 1.58,
      rz = i ? 0.83 : 1.16
    const u = rx * Math.sin(t),
      v = rz * Math.cos(t) - (i ? 0.68 : 0.22)
    const heading = Math.atan2(-rz * Math.sin(t), rx * Math.cos(t))
    fishShadow(
      water,
      i,
      x + scale * (u * c + v * s),
      z + scale * (v * c - u * s),
      heading - yaw,
      scale * (i ? 0.67 : 0.94),
      0.64 + 0.14 * Math.sin(t * 1.7),
    )
  }
}

export function wildlife(scene, library, water, rng = Math.random, cue = () => {}) {
  const fish = {}
  for (const name of fishIds) {
    fish[name] = swimmer(library.getObjectByName(name))
    scene.add(fish[name].fish)
  }
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xd7fff8 }),
    18,
  )
  spray.frustumCulled = false
  spray.visible = false
  scene.add(spray)
  const dummy = new T.Object3D()
  function splash(point, elapsed, size, uniform) {
    uniform.value.set(point[0], point[1], elapsed, size)
    if (elapsed < 0 || elapsed > 0.9) return
    const y = waterHeight(...point)
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        t = elapsed - 0.018 * (j % 4)
      const h = t * (size * (2.24 + 1.74 * Math.abs(Math.sin(5.1 * j))) - 4.905 * t)
      if (t < 0 || h < 0) continue
      const radius = (0.13 + t * (0.32 + 0.7 * Math.cos(a * 3) ** 2)) * size
      const r = 0.048 * size * (1 - t) * (0.56 + (j % 3) * 0.25)
      dummy.position.set(point[0] + Math.cos(a) * radius, y + h, point[1] + Math.sin(a) * radius)
      dummy.scale.set(r, r * 1.78, r)
      dummy.updateMatrix()
      spray.setMatrixAt(spray.count++, dummy.matrix)
    }
  }
  let school = null,
    scan = 0,
    next = 1.7,
    active = null
  const jumps = []
  function update(time, pos, camera) {
    water.uniforms.fishOpacity.value.setScalar(0)
    water.uniforms.extraFish.value.setScalar(0)
    if (!pos) {
      if (active) fish[active.species].fish.visible = false
      spray.visible = false
      water.uniforms.takeoff.value.z = water.uniforms.landing.value.z = 4
      active = null
      next = time + 1.7
      return
    }
    // Stay anchored in the water while the player moves or turns on the bank.
    if (school && Math.hypot(pos[0] - school.x, pos[1] - school.z) > 10) school = null
    if (!school && time >= scan) {
      scan = time + 0.65
      const target = findCast(pos, Math.atan2(pos[0] - camera.position.x, pos[1] - camera.position.z))
      if (target) school = { x: target.float[0], z: target.float[1] }
    }
    if (!active && time >= next) {
      next = time + 0.58
      const spot = jumpSpot(pos, camera, rng)
      if (spot) active = { ...jumpPath(spot, rng), spot, startTime: time + 0.14 }
    }
    const area = school ?? active?.spot
    if (area) {
      const scale = T.MathUtils.clamp(shoreDistance(area.x, area.z) * 0.53, 0.24, 1.55)
      cruise(water, time, area.x, area.z, 0, scale)
    }
    if (!active) return
    const { startTime, start, end, duration, species, pose, scale } = active
    const t = time - startTime
    if (t >= 0 && !active.launched) {
      active.launched = true
      if (t < duration) cue('leap', loudness(start))
    }
    if (t >= duration && !active.landed) {
      active.landed = true
      if (t - duration < 0.45) cue('splash', loudness(end))
    }
    function loudness([x, z]) {
      return Math.max(0, 1 - Math.hypot(x - pos[0], z - pos[1]) / 23) * Math.min(1.25, scale * 1.6)
    }
    if (t >= 0 && t <= duration && jumps.at(-1)?.spot !== active.spot) {
      while (jumps.length && jumps[0].until <= time) jumps.shift()
      jumps.push({ spot: active.spot, until: time + 30 })
    }
    const { fish: mesh, bend } = fish[species]
    mesh.visible = t <= duration + 0.14
    if (mesh.visible) {
      const { x, y, z, pitch, yaw, roll } = pose(t)
      mesh.position.set(x, y, z)
      mesh.rotation.set(roll, yaw, pitch, 'YZX')
      mesh.scale.setScalar(scale)
      bend(t * 15, 0.13 * Math.sin((Math.PI * t) / duration))
    }
    spray.count = 0
    splash(start, t, 0.82, water.uniforms.takeoff)
    splash(end, t - duration + 0.055, 1.09, water.uniforms.landing)
    spray.visible = spray.count > 0
    if (spray.visible) spray.instanceMatrix.needsUpdate = true
    if (t > duration + 1.9) {
      next = time + (inPool(active.spot.x, active.spot.z) ? 1.3 + 2.6 * rng() : 4.8 + 7.5 * rng())
      active = null
    }
  }
  update.hasRise = (time, where) => jumps.some((j) => time < j.until && nearJump(where, j.spot))
  return update
}
