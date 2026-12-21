import { distance, surface } from './world.js'
import { exclamation } from './errand-figures.js'
import { talkRange } from './jobs.js'
import { pilgrims, pilgrimTarget, reward } from './pilgrims.js'

function walker(library, p) {
  const body = library.getObjectByName('Hiker').clone()
  body.name = 'Pilegrim · ' + p.name
  const parts = Object.fromEntries(body.children.map(part => [part.name, part]))
  for (let i = 0; i < 3; i++) if (i !== p.face) body.remove(parts['Face' + i])
  const cloth = body.material.clone(), mantle = cloth.clone()
  mantle.color.setHex(p.dye)
  body.traverse(m => {
    m.material = m === parts.Mantle ? mantle : cloth
    m.castShadow = m.receiveShadow = true
  })
  return { body, parts, materials: [cloth, mantle], phase: 0, stride: 0 }
}

// Walk to alternating sides of the trail, staying single file at obstacles.
function besideTrail(trail, rank, free) {
  const i = (rank + 1) * 9, center = trail[i]
  if (!center) return
  const ahead = trail[i - 4], behind = trail[i + 4] ?? center
  const len = distance(ahead, behind)
  if (len < .35) return center
  const side = (rank % 2 ? -1.19 : 1.19) / len
  const dx = (ahead[1] - behind[1]) * side, dz = (behind[0] - ahead[0]) * side
  const point = [center[0] + dx, center[1] + dz]
  if (free && (!free(...point) || !free(center[0] + dx / 2, center[1] + dz / 2))) return center
  return point
}

// A camera turn or a narrow crossing can put a hat between the player and the lens.
function clearView(actor, camera, pos, height) {
  const eye = camera.position, p = actor.body.position
  const dx = eye.x - pos[0], dz = eye.z - pos[1], length = dx * dx + dz * dz
  const t = ((p.x - pos[0]) * dx + (p.z - pos[1]) * dz) / (length || 1)
  const y = height + 1.36 + t * (eye.y - height - 1.36)
  const obscured = t > 0 && t < 1.1 && y > p.y - .4 && y < p.y + 2.65 &&
    Math.hypot(p.x - pos[0] - t * dx, p.z - pos[1] - t * dz) < .8
  fade(actor, obscured)
}

function fade(actor, obscured) {
  for (const mat of actor.materials) {
    if (mat.transparent === obscured) continue
    mat.transparent = obscured
    mat.opacity = obscured ? .12 : 1
    mat.needsUpdate = true
  }
}

function step(actor, target, speed, dt, floor, face) {
  const { body, parts } = actor
  const [x,z] = actor.at
  const gap = distance(target, actor.at)
  const advance = Math.min(gap, dt * speed)
  if (advance > 0) {
    actor.at[0] += (target[0] - x) * advance / gap
    actor.at[1] += (target[1] - z) * advance / gap
    actor.phase += advance * 3.6
  }
  const turn = gap > .08 ? target : face
  if (turn) {
    const angle = Math.atan2(turn[0] - x, turn[1] - z) - body.rotation.y
    body.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 10))
  }
  actor.stride += (Math.min(1, advance / Math.max(.001, dt * 2)) - actor.stride) * (1 - Math.exp(-dt * 14))
  const swing = Math.sin(actor.phase) * actor.stride
  parts.BootL.rotation.x = .54 * swing
  parts.BootR.rotation.x = parts.ArmL.rotation.x = -.54 * swing
  // The hand holding the walking stick moves through a shorter arc.
  parts.ArmR.rotation.x = .17 * swing
  body.position.set(actor.at[0], floor(...actor.at) + .046 * Math.abs(swing), actor.at[1])
  return gap - advance < .04
}

export function escort(scene, library, pack, ui, pos, show, dialog) {
  const actors = new Map()
  const trail = []
  function reset() {
    trail.length = 0
    for (const a of actors.values()) {
      fade(a, false)
      a.stride = 0
      a.arrival = null
      a.at = null
      a.body.visible = a.mark.visible = false
    }
  }
  function talk(id) {
    const p = pilgrims[id], { safe, following } = pack.s.pilgrims
    if (distance(p.at, pos) >= talkRange || following.includes(id) || safe.includes(id)) return
    const last = safe.length + following.length === pilgrims.length - 1
    const more = last ? 'Vi var ni i følget. Nå har du funnet den siste av oss!' :
      'Vi var ni i følget. Vil du lete etter de andre også?'
    const greeting = ['Jeg har gått meg bort', 'Hvor ble det av stien?', 'Godt å se folk igjen!'][p.face]
    show({ ...p, role: 'Pilegrim', place: 'Til fjells' }, greeting,
      'Kan du vise meg veien til ' + p.goal.name + '? ' + more +
      ' Du får ' + reward(safe.length) + ' mynter for den neste som kommer trygt fram.',
      'Vis vei', () => {
        following.push(id)
        if (following.length === 1) trail.length = 0
        ui.navigate(pilgrimTarget(p.goal))
        pack.save()
      })
  }

  function arrive(group, goal, time) {
    const state = pack.s.pilgrims
    const paid = group.map((id, i) => reward(state.safe.length + i))
    state.safe.push(...group)
    state.following = state.following.filter(id => !group.includes(id))
    const names = group.map(id => pilgrims[id].name)
    const total = paid.reduce((a,b) => a + b, 0)
    const done = state.safe.length === pilgrims.length
    const more = done ? 'Nå er alle ni trygt framme. Takk for at du hjalp hele følget!' :
      state.safe.length + state.following.length === pilgrims.length
        ? 'Vi var ni i følget. Nå har du funnet alle! Hjelp resten helt fram også.' :
        'Vi var ni i følget. Vil du lete videre etter de andre i fjellet?'
    for (const [i, id] of group.entries()) {
      const actor = actors.get(id)
      actor.arrival = { start: time + .38 * i, gate: !!goal.door }
    }
    const name = names.length === 1 ? names[0] : names.slice(0,-1).join(', ') + ' og ' + names.at(-1)
    const receipt = group.length === 1 ? total : paid.join(' + ') + ' = ' + total
    show({ ...pilgrims[group[0]], name, place: goal.name, role: group.length === 1 ? 'Pilegrim' : 'Pilegrimer' },
      done ? 'Alle ni er framme!' : 'Trygt framme · ' + state.safe.length + ' av 9',
      'Takk for at du viste ' + (group.length === 1 ? 'meg' : 'oss') + ' veien! ' + more +
      ' Du får ' + receipt + ' mynter.', done ? 'God tur videre!' : 'Fortsett reisen')
    pack.rewardAtDialog(total, dialog)
  }

  function update(time, dt, camera, playing, aboard) {
    const { safe, following } = pack.s.pilgrims
    const floor = ui.walkFloor ?? surface
    // Sample the path actually walked, including turns on narrow bridges.
    if (aboard || !following.length || (trail.length && distance(pos, trail[0]) > 3)) trail.length = 0
    if (following.length && !aboard) {
      if (!trail.length) trail.push([...pos])
      // Equal spacing even when framerate or walking speed changes.
      let gap = distance(pos, trail[0])
      while (gap >= .2) {
        const [x,z] = trail[0]
        trail.unshift([x + .2 * (pos[0]-x) / gap, z + .2 * (pos[1]-z) / gap])
        gap -= .2
      }
      if (trail.length > 82) trail.length = 82
    }
    let prompt, destination
    for (const [id, p] of pilgrims.entries()) {
      let actor = actors.get(id)
      const rank = following.indexOf(id)
      const d = distance(p.at, pos)
      if (actor?.arrival && distance(pos, p.goal.point) > 22) actor.arrival = null
      if (aboard || (rank < 0 && !actor?.arrival && (safe.includes(id) || d > 55))) {
        if (actor) actor.body.visible = actor.mark.visible = false
        continue
      }
      if (!actor) {
        actor = walker(library, p)
        scene.add(actor.body)
        actor.mark = exclamation(scene)
        actors.set(id, actor)
      }
      const { body, mark, arrival } = actor
      body.visible = true
      mark.visible = false
      if (arrival) {
        if (time < arrival.start) continue
        const target = arrival.gate ? p.goal.point : p.rest ?? p.goal.door
        if (step(actor, target, 3.4, dt, floor, pos)) {
          if (arrival.gate) arrival.gate = false
          else if (!p.rest) {
            body.visible = false
            actor.arrival = null
          }
        }
      } else if (rank >= 0) {
        const target = besideTrail(trail, rank, ui.dogStep)
        if (!actor.at || distance(actor.at, pos) > 23) {
          // Restoring a save or leaving the ferry starts a fresh trail.
          for (let i = 0; i < 20; i++) {
            const angle = 2.4 * rank + i * .31, r = 1.55 + Math.floor(rank/4) * 1.18
            actor.at = [pos[0] + r * Math.cos(angle), pos[1] + r * Math.sin(angle)]
            if (!ui.dogStep || ui.dogStep(...actor.at)) break
          }
        }
        step(actor, target ?? actor.at, target ? Math.min(16, 1 + 9 * distance(target, actor.at)) : 0, dt, floor, pos)
        if (playing && distance(pos, p.goal.point) <= p.goal.radius) destination = p.goal
      } else {
        actor.at ??= [...p.at]
        step(actor, p.at, 0, dt, floor, d < 10 ? pos : null)
        mark.visible = d >= talkRange
        mark.position.copy(body.position)
        mark.position.y += 2.84 + .08 * Math.sin(time * 3)
        mark.quaternion.copy(camera.quaternion)
        if (playing && d < talkRange) prompt = {
          icon: 'local', model: body.name, figure: body, speaker: p.at, text: 'Snakk med ' + p.name,
          detail: 'Pilegrim · E', run: () => talk(id),
        }
      }
      if (rank >= 0 || arrival) clearView(actor, camera, pos, floor(...pos))
    }
    if (destination) arrive(following.filter(id => pilgrims[id].goal === destination), destination, time)
    return prompt
  }
  return { update, reset }
}
