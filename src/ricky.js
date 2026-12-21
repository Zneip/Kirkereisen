import { distance, surface } from './world.js'
import { spots } from './daily-places.js'
import { jobById } from './jobs.js'

const route = jobById.sunniva
export const onTrail = ([x, z]) => x > -174 && x < -19 && z > 79 && z < 325
export function scent(state, pos, items = route.items) {
  let point,
    gap = Infinity
  if (state?.stage === 'active')
    items.forEach((p, i) => {
      if (state.found.includes(i)) return
      const d = distance(pos, p)
      if (d < gap) {
        gap = d
        point = p
      }
    })
  return point && { point, gap, near: gap < 12 }
}

const turn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const blend = (rate, dt) => 1 - Math.exp(-rate * dt)
const limit = (value, max) => Math.max(-max, Math.min(max, value))
const clearance = 1.85
const home = [route.at[0] - 1.27, route.at[1] + 0.26]
const offsets = [
  [2.05, 1.85],
  [0, 2.85],
  [-2.05, 1.85],
  [2.1, 0],
  [-2.1, 0],
  [0, -2.45],
]

export function companion(scene, library, bag, pos, ui) {
  const dog = library.getObjectByName('Ricky').clone()
  const head = dog.getObjectByName('RickyHead'),
    tail = dog.getObjectByName('RickyTail')
  const legs = ['FrontL', 'FrontR', 'BackL', 'BackR'].map((k) => dog.getObjectByName(k))
  const hips = legs.map((leg) => leg.position.y)
  dog.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  scene.add(dog)
  const at = dog.position
  const free = (x, z) => ui.dogStep?.(x, z) ?? true
  let lastX, lastZ, heading, side, backing, detour
  let alerted, barkTime, stride, run, sniff, wag
  function reset() {
    at.set(home[0], 0, home[1])
    lastX = lastZ = alerted = undefined
    barkTime = -Infinity
    heading = backing = detour = stride = run = sniff = wag = 0
    side = 1
    head.rotation.y = 0
  }
  reset()

  // Prefer the same shoulder through bends. Leave the biscuit visible and
  // use the path ahead when a tree or a narrow bridge blocks the verge.
  function destination(point) {
    const fx = Math.sin(heading),
      fz = Math.cos(heading)
    for (const [across, ahead] of offsets) {
      const lead = ahead > 0 && across ? ahead - backing : ahead
      const x = pos[0] + fx * lead + side * fz * across
      const z = pos[1] + fz * lead - side * fx * across
      if (point && Math.hypot(point[0] - x, point[1] - z) < 1.3) continue
      if (free(x, z)) return [x, z]
    }
    // The player is on walkable ground even when all the offsets are blocked.
    return pos
  }

  // If the direct step hits a trunk, slide around it. Keep turning the
  // same way until the path clears, even for a head-on approach.
  function step(dx, dz) {
    if (free(at.x + dx, at.z + dz)) {
      at.x += dx
      at.z += dz
      detour = 0
      return true
    }
    const bias = detour || -side
    const minGap = Math.min(clearance, Math.hypot(at.x - pos[0], at.z - pos[1]))
    for (const angle of [0.65, 1.15, 1.57]) {
      for (const sign of [bias, -bias]) {
        const sin = sign * Math.sin(angle),
          cos = Math.cos(angle)
        const x = at.x + cos * dx + sin * dz,
          z = at.z + cos * dz - sin * dx
        if (Math.hypot(x - pos[0], z - pos[1]) < minGap || !free(x, z)) continue
        at.x = x
        at.z = z
        detour = sign
        return true
      }
    }
    return false
  }

  function follow(dt, facing, point, camera) {
    const [px, pz] = pos
    const gap = Math.hypot(at.x - px, at.z - pz)
    const starting = lastX === undefined
    const place = gap > (starting ? 6 : 10)
    // Use actual travel, including backwards steps. Rotating the camera
    // alone must never make Ricky circle a stationary player.
    if (starting || place || Math.hypot(px - lastX, pz - lastZ) > 0.08 * dt) {
      const yaw = starting || place ? facing : Math.atan2(px - lastX, pz - lastZ)
      const change = turn(yaw - heading)
      const lateral = (at.x - px) * Math.cos(yaw) - (at.z - pz) * Math.sin(yaw)
      // When crossing the screen, take the far side so the paws stay in frame.
      const view = camera?.isPerspectiveCamera
        ? Math.atan2(px - camera.position.x, pz - camera.position.z) - yaw
        : 0
      const across = Math.sin(view)
      backing = Math.max(0, -Math.cos(view))
      // On sharp turns keep whichever shoulder is already closest.
      let next = side
      if (!place && (starting || Math.abs(change) > 1.2) && Math.abs(lateral) > 0.6)
        next = Math.sign(lateral)
      if (Math.abs(across) > 0.8) next = Math.sign(across)
      if (starting || place || next !== side || Math.abs(change) > 2.2) heading = yaw
      else heading += change * blend(12, dt)
      side = next
    }
    lastX = px
    lastZ = pz
    const [tx, tz] = destination(point)
    if (place) {
      at.set(tx, 0, tz)
      dog.rotation.y = heading
      run = 0
      return 0
    }

    // Damp both axes together. Bend the step around the walker on tight turns.
    const gain = blend(8, dt)
    let sx = (tx - at.x) * gain,
      sz = (tz - at.z) * gain
    const rx = at.x + sx - px,
      rz = at.z + sz - pz
    const radius = Math.hypot(rx, rz)
    if (radius < clearance && radius > 0) {
      sx += rx * (clearance / radius - 1)
      sz += rz * (clearance / radius - 1)
    }
    const length = Math.hypot(sx, sz)
    if (length < 0.001 || !dt) return 0
    const travel = Math.min(length, 12.5 * dt)
    const steps = Math.ceil(travel / 0.2)
    sx *= travel / (length * steps)
    sz *= travel / (length * steps)
    let taken = 0
    while (taken < steps && step(sx, sz)) taken++
    return (travel * taken) / steps
  }

  function update(time, dt, facing = 0, camera) {
    const state = bag.jobs.sunniva
    const active = state?.stage === 'active' && onTrail(pos)
    if (!active && lastX !== undefined) reset()
    dog.visible = active || distance(home, pos) < 51
    if (!dog.visible) return
    const nose = active && scent(state, pos, spots(bag, 'sunniva'))
    const point = nose?.near && nose.point
    // Re-arm only after leaving the scent, never on each frame at its edge.
    if (!nose || nose.gap > 14) alerted = undefined
    if (point && alerted !== point) {
      alerted = point
      barkTime = time
      ui.cue('bark')
    }
    const { x, z } = at
    const moved = active ? follow(dt, facing, point, camera) : 0
    const dx = at.x - x,
      dz = at.z - z
    const speed = dt ? moved / dt : 0
    run += (Math.min(1, speed / 5) - run) * blend(13, dt)
    sniff += (Number(!!point) - sniff) * blend(9, dt)

    // Keep the paws travelling forwards. Look towards the scent with the
    // neck while trotting, then point the whole body at it when stopped.
    const look = point || pos
    const yaw = Math.atan2(look[0] - at.x, look[1] - at.z)
    const aim = speed > 0.3 ? Math.atan2(dx, dz) : point || !active ? yaw : heading
    dog.rotation.y += limit(turn(aim - dog.rotation.y) * blend(10, dt), 8 * dt)
    const glance = point ? limit(turn(yaw - dog.rotation.y), 1.05) : 0
    head.rotation.y += limit((glance - head.rotation.y) * blend(12, dt), 7 * dt)

    // Diagonal pairs alternate. Lift only the returning paws and soften
    // the transition back to standing without restarting the stride.
    stride += Math.min((speed * 2.48) / Math.max(0.35, run), 19) * dt
    const wave = Math.sin(stride) * run
    const lift = Math.cos(stride) * run
    at.y = Math.max(surface(at.x, at.z), ui.deck?.(at.x, at.z) ?? -Infinity) - 0.036 * wave * wave
    legs.forEach((leg, i) => {
      const pair = i === 0 || i === 3 ? 1 : -1
      leg.rotation.x = pair * 0.48 * wave
      leg.position.y = hips[i] + 0.065 * Math.max(0, -pair * lift) ** 2
    })
    const bark = Math.sin(Math.PI * Math.min(1, (time - barkTime) / 0.24))
    head.rotation.set(
      -0.08 +
        0.04 * Math.sin(2.9 * time) +
        sniff * (0.46 + 0.065 * Math.sin(9 * time)) -
        0.22 * bark,
      head.rotation.y,
      active ? 0 : 0.125 * Math.sin(time * 1.43),
      'YXZ',
    )
    wag += (6 + 9 * sniff) * dt
    tail.rotation.y = Math.sin(wag) * (0.38 + 0.42 * sniff)
  }
  return { update, reset }
}
