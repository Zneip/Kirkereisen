import * as T from 'three'
import { distance } from './world.js'
import places from './funn.json' with { type: 'json' }
import { waterHeight } from './water.js'
import { fishShadow, swimmer } from './fish.js'
import { record, formatWeight } from './collection.js'
import { hookFish, reelStep } from './reeling.js'
import { bearing, wetNode } from './hydrology.js'
import { flightTime, stage, fishingSchool } from './shoal.js'
import { fishingEffects } from './fishing-effects.js'
import { fishScale, trophyView } from './landing-fish.js'
import { catchSharing } from './fish-share.js'
import { species, fishIds } from './species.js'
import { findCast, framing, makeSpot, openWater } from './fishing-spots.js'

export { newCast, stage } from './shoal.js'
function piece(parent, geometry, color) {
  const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, flatShading: true }))
  parent.add(m)
  return m
}
export function angling(scene, library, water, pack, ui, deck, hasRise, explorerLibrary, clock) {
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
  const effects = fishingEffects(group)
  let trophy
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
    school, flow, improved, notice, noticeUntil, nextClick,
    fight = null,
    heldBy = null,
    ripple = 0,
    time = 0,
    result = null,
    previousPhase,
    finished = 0,
    waterY
  const button = $('reel'),
    lure = $('fishJerk'),
    title = $('fishMessage'),
    caption = $('fishDetail'),
    meter = $('lineMeter'),
    needle = $('lineNeedle'),
    remaining = $('lineLeft')
  const photo = catchSharing($('fishShare'), $('shareText'))
  function letGo(source = heldBy) {
    if (source === heldBy) heldBy = null
  }
  function resetFight() {
    photo.reset()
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
    nextClick = noticeUntil = 0
    effects.clear()
    $('angling').setAttribute('data-caught', 'false')
    lure.hidden = true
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
    flow = spot.kind === 3 ? bearing(wetNode(x, z)) + yaw : 0
    school = fishingSchool(spot, hot, clock.time, flow)
  }
  function resolve(outcome) {
    result = outcome === 'landed' ? fight.fish : {}
    resetFight()
    finished = time
    if (result.species) {
      trophy ??= trophyView(explorerLibrary)
      $('angling').setAttribute('data-caught', 'true')
      improved = record(pack.s, result)
      pack.save()
      const name = species[result.species].name, weight = formatWeight(result.weight)
      ui.pop('fish', name)
      title.textContent = name + '\n' + result.length + ' cm · ' + weight.replace(' ', ' ')
      photo.show({ name, length: result.length, weight, place: spot.title, record: improved })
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
    for (const m of Object.values(catchModels)) m.fish.visible = false
    lure.hidden = true
    button.textContent = 'Kast igjen'
  }
  function reel(source) {
    if (!spot || $('rotate').open || document.hidden || heldBy !== null) return
    if (result) {
      if (time - finished > 0.33) start(spot)
      return
    }
    if (!fight) {
      if (stage(school.cast, time) !== 'bite') return resolve('early')
      fight = hookFish(school.visitor.catchData)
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

  function jerk() {
    if (!spot || result || fight || $('rotate').open || document.hidden) return
    const reaction = school.jerk()
    if (!reaction) return
    cue(reaction === 'scared' ? 'splash' : 'tug', 0.38)
    notice = reaction === 'scared' ? 'Fisken skvatt!' : 'Du lokker med agnet'
    noticeUntil = time + 1.4
    effects.spray(school.cork.x, school.cork.z, time, 0.48)
  }
  lure.onclick = jerk

  function updateFight(dt) {
    const held = heldBy !== null
    const warned = fight.warning
    const airborne = fight.jump > 0
    const outcome = reelStep(fight, held, dt)
    if (outcome) return resolve(outcome)
    if (airborne !== (fight.jump > 0)) {
      const { x, z } = cork.position
      const power = 0.68 + 0.48 * fight.strength
      effects.spray(x, z, time, power)
      cue(airborne ? 'splash' : 'leap', power)
      ripple = 0
    }
    if (time >= nextClick && (held || fight.pull > 0.38)) {
      cue('reel', Math.min(1, fight.pull + 0.25 * fight.tension))
      nextClick = time + (held ? 0.15 : 0.115)
    }
    if (!warned && fight.warning) cue('tug')
    const message = fight.warning
      ? held ? 'Slipp nå!' : 'Vent litt …'
      : held ? fight.pull > 0.52 ? 'Fisken drar ut!' : 'Sveiv til rødt, så slipp'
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
  const end = new T.Vector3(), base = new T.Vector3()
  function shadow(index, f, opacity) {
    const yaw = group.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw)
    const { x, z } = group.position, scale = group.scale.x
    const dx = f.x - 0.49 * f.size * Math.cos(f.angle)
    const dz = f.z - 0.49 * f.size * Math.sin(f.angle)
    fishShadow(water, index, x + scale * (dx * c + dz * s),
      z + scale * (dz * c - dx * s), f.angle - yaw, scale * f.size, opacity)
  }
  function onLine(dt) {
    const f = school.visitor, { jump, pull, progress, phase, strength } = fight
    const dx = Math.sin(phase) * (0.43 + strength * 0.48) * (1 - 0.57 * progress)
    const dz = 0.79 * progress - pull * 0.34
    const target = Math.atan2(0.45 - pull, Math.cos(phase) * fight.heading)
    const step = 1 - Math.exp(-dt * 9)
    f.angle += Math.atan2(Math.sin(target - f.angle), Math.cos(target - f.angle)) * step
    f.x += (dx - f.x) * step
    f.z += (dz - f.z) * step
    const y = jump * (0.53 + 0.41 * strength)
    cork.position.set(f.x, y, f.z)
    const id = fight.fish.species
    const m = catchModels[id]
    if (jump > 0) {
      if (m.fish.parent !== group) group.add(m.fish)
      const pitch = (0.5 - (fight.elapsed - fight.start) / fight.duration) * 2.4
      const r = 0.49 * f.size * Math.cos(pitch)
      m.fish.position.set(f.x - r * Math.cos(f.angle), y - 0.49 * f.size * Math.sin(pitch),
        f.z - r * Math.sin(f.angle))
      m.fish.rotation.set(0, -f.angle, pitch, 'YXZ')
      m.fish.scale.setScalar(fishScale(m.fish, f.size * 100))
      m.bend(time * 24, 0.16)
    }
    m.fish.visible = jump > 0
    const dive = id === 'Torsk' || id === 'Roye'
    shadow(school.fish.indexOf(f), f, (1 - jump) * (0.94 - (dive ? 0.54 : 0.2) * pull))
    if (fight.elapsed < 0.93) {
      for (let i = 0; i < school.fish.length; i++) {
        const other = school.fish[i]
        if (other === f) continue
        other.x += dt * Math.cos(other.angle) * 1.76
        other.z += dt * Math.sin(other.angle) * 1.76
        shadow(i, other, other.opacity * (1 - fight.elapsed / 0.93))
      }
    }
  }
  function view(dt, aspect) {
    time += dt
    if (fight) updateFight(dt)
    const phase = result ? 'done' : fight ? 'reel' : school.update(time, dt)
    if (!result && phase !== previousPhase) {
      if (previousPhase === 'cast') {
        cue('float')
        effects.spray(0, 0, time, 0.58)
      }
      if (phase === 'tug' || phase === 'bite') {
        cue(phase)
        ripple = 0
        if (phase === 'bite') effects.spray(school.cork.x, school.cork.z, time, 0.62)
      }
      previousPhase = phase
    }
    if (!result && phase === 'gone') resolve('late')
    const flying = phase === 'cast', bite = phase === 'bite', tug = phase === 'tug'
    lure.hidden = phase !== 'wait' || !school.canJerk || !!result
    if (!result && !fight) {
      title.textContent = bite ? 'Dra inn nå!' : tug ? 'Det napper …' : flying ? 'Kaster ut …'
        : time < noticeUntil ? notice : 'Følg med på duppen'
      caption.textContent = bite ? 'Hold inne knappen, E eller mellomrom.'
        : time < noticeUntil && !tug ? 'Gi fisken litt ro før neste rykk.'
        : 'Vent til hele duppen går under vann.'
    }
    button.setAttribute('data-bite', String(!result && bite))
    const flight = Math.min(1, time / flightTime)
    if (!fight && !result) {
      const p = school.cork
      cork.position.set(p.x, flying ? (1 - flight) * (1.36 + 4.8 * flight) : p.y, p.z + (1 - flight) * 3.1)
      cork.rotation.z = p.tilt
      for (let i = 0; i < school.fish.length; i++) {
        const f = school.fish[i]
        shadow(i, f, f.opacity)
      }
    }
    cork.visible = !result && !bite && !fight
    if (fight) onLine(dt)
    effects.drawWater(spot, time, flow)
    const tension = fight?.tension ?? 0
    const rhythm = fight ? 1.9 + fight.pull * 1.7 : tug || bite ? 3.2 : 1.13
    ring.visible = !result && !flying && !fight?.jump
    ring.position.set(cork.position.x, 0.028, cork.position.z)
    ripple = (ripple + dt * rhythm) % 1
    ring.scale.setScalar(0.15 + ripple * (fight ? 0.88 : spot.kind === 2 ? 0.42 : 0.56))
    ring.material.opacity = 0.83 * (1 - ripple)
    const caught = result?.species
    if (caught) trophy.pose(catchModels[caught], result, time - finished, aspect, improved)
    base.set(1.05, 0.23, 3.57)
    end.set(0.916, 1.12 + (1 - flight) * 0.73, 1.43)
    if (fight) {
      end.x += cork.position.x * 0.34 - 0.16
      end.y += 0.23 - 0.49 * tension + Math.sin(time * 13) * fight.pull * 0.06
    } else end.y += Math.max(0, school.cork.z) * 0.47
    line.material.color.setHex(fight?.warning ? 0xff5025 : 0xfff5cd)
    effects.drawRod(base, end, tension, !result)
    line.visible = !result
    const attr = line.geometry.attributes.position
    for (let i = 0; i < 17; i++) {
      const v = i / 16
      attr.setXYZ(
        i,
        end.x * (1 - v) + cork.position.x * v,
        end.y * (1 - v) + (cork.position.y + 0.03) * v - 0.45 * (1 - tension) * v * (1 - v),
        end.z * (1 - v) + cork.position.z * v,
      )
    }
    attr.needsUpdate = true
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    group.updateMatrixWorld()
    camera.position.set(0, 1.63, 3.35).applyMatrix4(group.matrixWorld)
    camera.lookAt(group.position.x, waterY + group.scale.y * (caught ? 0.72 : fight ? 0.42 : 0.24), group.position.z)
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
    jerk,
    drawCatch(renderer) {
      if (!result?.species) return
      trophy.draw(renderer)
      if (time - finished >= 0.6) photo.capture(renderer.domElement)
    },
    stop,
    reel,
    letGo,
  }
}
