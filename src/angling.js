import * as T from 'three'
import { distance } from './world.js'
import places from './funn.json' with { type: 'json' }
import { waterHeight } from './water.js'
import { cruise, fishShadow, swimmer } from './fish.js'
import { record, formatWeight } from './collection.js'
import { hookFish, reelStep } from './reeling.js'
import { species, fishIds, catchFish } from './species.js'
import { findCast, framing, makeSpot, openWater } from './fishing-spots.js'

const flightTime = 0.74,
  tugTime = 0.38
export function newCast(rng = Math.random, hot = false) {
  // The next wait begins when the float settles, never during the cast or
  // the preceding twitch. Limit consecutive false alarms for young players.
  const tugs = []
  let settled = flightTime
  for (let i = 0; i < 3; i++) {
    const first = settled + 4 + rng() * (hot ? 3 : 8)
    tugs.push(first)
    if (i === 2 || rng() >= (hot ? 0.1 : 0.3)) break
    settled = first + tugTime
  }
  const strike = tugs.at(-1) + 0.91 + rng() * 1.19
  return { tugs, strike, escape: strike + 0.81 + rng() * 0.22 }
}
export function stage(cast, t) {
  if (t < flightTime) return 'cast'
  if (t >= cast.escape) return 'gone'
  if (t >= cast.strike) return 'bite'
  if (cast.tugs.some((q) => t >= q && t < q + tugTime)) return 'tug'
  return 'wait'
}
function piece(parent, geometry, color) {
  const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, flatShading: true }))
  parent.add(m)
  return m
}
export function angling(scene, library, water, pack, ui, deck, hasRise) {
  const { $, release, cue = () => {} } = ui
  const group = new T.Group(),
    camera = new T.PerspectiveCamera(44, 1, 0.035, 135)
  scene.add(group)
  group.visible = false
  const cork = new T.Group()
  group.add(cork)
  function floatPart(geo, c, y) {
    piece(cork, geo, c).position.y = y
  }
  floatPart(new T.CylinderGeometry(0.048, 0.049, 0.56, 10), 0x253946, 0.155)
  floatPart(new T.SphereGeometry(0.142, 16, 10), 0xfff3c5, 0.074)
  floatPart(new T.CylinderGeometry(0.132, 0.14, 0.134, 16), 0xe43616, 0.143)
  floatPart(new T.CylinderGeometry(0.044, 0.044, 0.27, 10), 0xff4919, 0.334)
  floatPart(new T.SphereGeometry(0.063, 12, 6), 0xffec7a, 0.478)
  const pole = piece(group, new T.CylinderGeometry(0.018, 0.053, 1, 9), 0x633825)
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints(Array.from({ length: 17 }, () => new T.Vector3())),
    new T.LineBasicMaterial({ color: 0xfff5cd, transparent: true, opacity: 0.84 }),
  )
  line.frustumCulled = false
  group.add(line)
  const ring = piece(group, new T.RingGeometry(0.96, 1, 48), 0xe8fff9)
  ring.rotation.x = -Math.PI / 2
  ring.material = new T.MeshBasicMaterial({ color: 0xdefff4, transparent: true, side: T.DoubleSide })
  const catchModels = {}
  for (const id of fishIds) {
    const model = swimmer(library.getObjectByName(id))
    catchModels[id] = model
    group.add(model.fish)
  }
  let spot,
    cast,
    fight = null,
    heldBy = null,
    ripple = 0,
    time = 0,
    result = null,
    previousPhase,
    finished = 0,
    waterY
  const button = $('reel'),
    title = $('fishMessage'),
    caption = $('fishDetail'),
    meter = $('lineMeter'),
    needle = $('lineNeedle'),
    remaining = $('lineLeft')
  function letGo(source = heldBy) {
    if (source === heldBy) heldBy = null
  }
  function resetFight() {
    fight = null
    letGo()
    meter.hidden = true
    $('fishPlace').hidden = caption.hidden = false
    button.setAttribute('data-bite', 'false')
    button.setAttribute('data-reeling', '')
    title.setAttribute('data-warn', 'false')
  }
  function stop() {
    resetFight()
    spot = null
    group.visible = false
    $('angling').hidden = true
    $('hud').hidden = false
    release()
  }
  function start(p) {
    release()
    resetFight()
    spot = p
    previousPhase = 'cast'
    cue('cast')
    $('angling').hidden = false
    $('hud').hidden = true
    group.visible = true
    time = 0
    ripple = 0
    const hot = spot.rapids || hasRise(spot)
    cast = { ...newCast(Math.random, hot), hot }
    result = null
    $('fishPlace').textContent = spot.aboard ? spot.title + ' · Fra båten' : spot.title
    title.textContent = 'Følg med på duppen'
    caption.textContent = 'Vent til hele duppen går under vann.'
    button.textContent = 'Dra inn'
    button.disabled = false
    for (const f of Object.values(catchModels)) f.fish.visible = false
    const [x, z] = p.float
    waterY = waterHeight(x, z)
    group.position.set(x, waterY, z)
    const { yaw, scale } = framing(p, deck)
    group.rotation.y = yaw
    group.scale.setScalar(scale)
  }
  function resolve(outcome) {
    result = outcome === 'landed' ? fight.fish : {}
    resetFight()
    finished = time
    if (result.species) {
      const improved = record(pack.s, result)
      pack.save()
      ui.pop('fish', species[result.species].name)
      title.textContent =
        species[result.species].name + ' · ' + result.length + ' cm · ' + formatWeight(result.weight)
      caption.textContent = improved ? 'Ny personlig rekord!' : ''
      cue(improved ? 'record' : 'caught')
    } else {
      cue('miss')
      if (outcome === 'broken') {
        title.textContent = 'Snøret røk!'
        caption.textContent = 'Slipp når måleren går i rødt. Sveiv igjen på grønt.'
      } else {
        title.textContent = outcome === 'late' ? 'Fisken slapp unna' : 'For tidlig!'
        caption.textContent =
          outcome === 'late'
            ? 'Dra inn med en gang duppen forsvinner.'
            : 'Små rykk betyr at fisken napper. Vent til duppen er borte.'
      }
    }
    button.textContent = 'Kast igjen'
  }
  function reel(source) {
    if (!spot || $('rotate').open || document.hidden || heldBy !== null) return
    if (result) {
      if (time - finished > 0.33) start(spot)
      return
    }
    if (!fight) {
      if (stage(cast, time) !== 'bite') return resolve('early')
      fight = hookFish(catchFish(spot.kind, Math.random, cast.hot, spot.hectares, spot.rapids))
      meter.hidden = false
      $('fishPlace').hidden = caption.hidden = true
      button.textContent = 'Sveiv inn'
      cue('splash', 0.5)
    }
    heldBy = source
  }
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || heldBy !== null) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    reel(e.pointerId)
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    button.addEventListener(event, (e) => letGo(e.pointerId))
  button.oncontextmenu = (e) => e.preventDefault()
  // Pointer presses already acted on down. A delayed click after landing must not recast.
  button.onclick = (e) => {
    if (e?.detail) return
    reel('click')
    letGo('click')
  }
  $('fishQuit').onclick = stop

  function updateFight(dt) {
    const held = heldBy !== null
    const warned = fight.warning
    const outcome = reelStep(fight, held, dt)
    if (outcome) return resolve(outcome)
    if (!warned && fight.warning) cue('tug')
    const message = fight.warning
      ? held
        ? 'Slipp nå!'
        : 'Vent litt …'
      : held
        ? 'Sveiv til rødt, så slipp'
        : 'Hold inne for å sveive'
    if (title.textContent !== message) {
      title.textContent = message
      title.setAttribute('data-warn', String(fight.warning))
      button.setAttribute('data-reeling', fight.warning ? 'warn' : held ? 'held' : '')
    }
    const meters = distance(spot.bank, spot.float) * (1 - fight.progress)
    const label = Math.max(0.1, meters).toFixed(1).replace('.', ',') + ' m igjen'
    if (remaining.textContent !== label) remaining.textContent = label
    needle.style.left = fight.tension * 100 + '%'
  }
  const end = new T.Vector3(),
    base = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function view(dt, aspect) {
    time += dt
    if (fight) updateFight(dt)
    const phase = fight ? 'reel' : stage(cast, time)
    if (!result && phase !== previousPhase) {
      if (previousPhase === 'cast') cue('float')
      if (phase === 'tug' || phase === 'bite') cue(phase)
      previousPhase = phase
    }
    if (!result && phase === 'gone') resolve('late')
    const flying = phase === 'cast',
      bite = phase === 'bite',
      tug = phase === 'tug'
    if (!result && !fight) {
      title.textContent = bite
        ? 'Dra inn nå!'
        : tug
          ? 'Det napper …'
          : flying
            ? 'Kaster ut …'
            : 'Følg med på duppen'
      caption.textContent = bite
        ? 'Hold inne knappen, E eller mellomrom.'
        : 'Vent til hele duppen går under vann.'
    }
    button.setAttribute('data-bite', String(!result && bite))
    const flight = Math.min(1, time / flightTime)
    const pull = Math.max(0, Math.min(1, (time - finished) / 0.49))
    let y =
      flight < 1
        ? 1.36 * (1 - flight) + 4.8 * flight * (1 - flight)
        : bite
          ? -0.97
          : tug
            ? -0.2 + 0.068 * Math.sin(time * 35)
            : Math.sin(time * 4) * 0.036
    cork.position.set(
      0.04 * Math.sin(5 * time) + (tug ? 0.068 * Math.sin(30 * time) : 0),
      y,
      (1 - flight) * 3.1,
    )
    cork.rotation.z = 0.087 * Math.sin(time * 2.8) + (tug ? 0.33 * Math.sin(time * 25) : 0)
    cork.visible = !result && !bite && !fight
    const { x, z } = group.position
    const yaw = group.rotation.y,
      scale = group.scale.x
    const tension = fight?.tension ?? 0
    if (!result) {
      cruise(water, time, x, z, yaw, scale)
      // One shadow approaches the float before the bite and stays on the line.
      const approach = T.MathUtils.smoothstep(time, cast.strike - 2.6, cast.strike)
      if (approach > 0) {
        let u = -2.3 + 1.97 * approach,
          v = -0.55 * (1 - approach),
          angle = 0.25
        let length = 0.86
        if (fight) {
          const run = fight.elapsed * 2.1
          const dx = Math.sin(run) * (0.74 - 0.35 * fight.progress)
          const dz = 0.75 * fight.progress - 0.18 * fight.pull
          y = 0
          cork.position.set(dx, y, dz)
          angle = Math.atan2(0.36, Math.cos(run))
          length += 0.5 * fight.strength
          u = dx - 0.38 * length * Math.cos(angle)
          v = dz - 0.38 * length * Math.sin(angle)
        }
        const c = Math.cos(yaw),
          s = Math.sin(yaw)
        fishShadow(
          water,
          2,
          x + scale * (u * c + v * s),
          z + scale * (v * c - u * s),
          angle - yaw,
          scale * length,
          0.91 * approach,
        )
      }
    }
    const rhythm = fight ? 1.9 + fight.pull * 1.7 : tug || bite ? 3.2 : 1.13
    ring.visible = !result && !flying
    ring.position.set(cork.position.x, 0.028, cork.position.z)
    ripple = (ripple + dt * rhythm) % 1
    ring.scale.setScalar(0.225 + ripple * 0.564)
    ring.material.opacity = 0.83 * (1 - ripple)
    const caught = result?.species
    if (caught) {
      const m = catchModels[caught]
      m.fish.visible = true
      m.fish.position.set(0, -0.34 + pull * 1.02 + 0.052 * Math.sin(time * 4), 0.05)
      m.fish.rotation.set(0, 0.15 * Math.sin(time * 2), 0.33 * (1 - pull) + 0.045 * Math.sin(time * 2))
      m.fish.scale.setScalar(Math.min(1.27, aspect * 0.8) * (0.84 + result.length / 350))
      m.bend(time * 7, 0.035)
    }
    base.set(1.05, 0.23, 3.57)
    end.set(0.916, 1.12 + (1 - flight) * 0.73 + (caught ? 0.52 : 0), 1.43)
    if (fight) {
      end.x += cork.position.x * 0.22 - 0.16
      end.y += 0.23 - 0.49 * tension + Math.sin(time * 13) * fight.pull * 0.06
    }
    line.material.color.setHex(fight?.warning ? 0xff5025 : 0xfff5cd)
    pole.position.lerpVectors(base, end, 0.5)
    pole.scale.y = base.distanceTo(end)
    pole.quaternion.setFromUnitVectors(up, end.clone().sub(base).normalize())
    pole.visible = line.visible = !result
    const attr = line.geometry.attributes.position
    for (let i = 0; i < 17; i++) {
      const v = i / 16
      attr.setXYZ(
        i,
        end.x * (1 - v) + cork.position.x * v,
        end.y * (1 - v) + (y + 0.03) * v - 0.45 * (1 - tension) * v * (1 - v),
        end.z * (1 - v) + cork.position.z * v,
      )
    }
    attr.needsUpdate = true
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    group.updateMatrixWorld()
    camera.position.set(0, 1.63, 3.35).applyMatrix4(group.matrixWorld)
    camera.lookAt(group.position.x, waterY + group.scale.y * (caught ? 0.72 : 0.24), group.position.z)
    return camera
  }
  let last = null,
    angle = 0,
    where = null,
    previousBridges = -1,
    fromBoat = false
  function nearby(pos, heading, aboard = false) {
    if (
      !last ||
      fromBoat !== aboard ||
      distance(last, pos) > 0.18 ||
      Math.abs(angle - heading) > 0.2 ||
      previousBridges !== pack.s.bridges.length
    ) {
      last = [...pos]
      fromBoat = aboard
      angle = heading
      previousBridges = pack.s.bridges.length
      let closest = 3.45
      where = null
      // Keep the hand-picked casting angles at these banks, without boards.
      if (!aboard) for (const p of places.fishing) {
        const d = distance(p.bank, pos)
        if (d < closest && openWater(...p.float, deck)) {
          where = makeSpot([...pos], p.float)
          closest = d
        }
      }
      where ??= findCast(pos, heading, deck, aboard)
    }
    if (!where) return
    const hot = where.rapids || hasRise(where)
    return {
      text: aboard ? 'Fisk fra båten' : where.title,
      detail: aboard ? 'Kast ut · F' : 'Kast ut snøret',
      waterName: where.name,
      hot,
      run: () => start(where),
    }
  }
  return {
    get active() {
      return !!spot
    },
    nearby,
    view,
    stop,
    reel,
    letGo,
  }
}
