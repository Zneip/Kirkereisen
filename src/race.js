import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface } from './world.js'
import { plaque } from './plaque.js'
import { courses, halfDepth, halfWidth, lines, runTime, stopwatch } from './runs.js'

const cream = 0xfff5d6, pine = 0x113d36, gold = 0xf9b332
function coloredBoxes() {
  const parts = []
  const color = new T.Color()
  function box(w, h, d, x, y, z, paint) {
    const g = new T.BoxGeometry(w, h, d)
    const colors = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    color.set(paint)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, color.r, color.g, color.b)
    g.setAttribute('color', colors)
    g.translate(x, y, z)
    parts.push(g)
    return g.attributes.position
  }
  return { box, merge: () => mergeGeometries(parts) }
}

function raceFlag() {
  const { box, merge } = coloredBoxes()
  box(.09, 1.1, .09, 0, 0, 0, gold)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    box(.21, .21, .06, .15 + i*.21, .39 - j*.21, 0, (i+j)%2 ? 0x101c28 : cream)
  return new T.Mesh(merge().rotateZ(-.18), new T.MeshBasicMaterial({ vertexColors: true }))
}

function buildGate(end, fade) {
  const [x, z] = end.point, { u, v } = end
  const base = surface(x, z)
  const floor = (a, b) => surface(x + a*u - b*v, z + a*v + b*u) - base
  const root = new T.Group()
  root.position.set(x, base, z)
  root.rotation.y = -Math.atan2(v, u)
  const { box, merge } = coloredBoxes()
  const top = 2.84 + Math.max(0, floor(-halfWidth, 0), floor(halfWidth, 0))
  for (const side of [-1, 1]) {
    const a = side * (halfWidth + .07), low = floor(a, 0)
    box(.14, top-low+.28, .14, a, (top+low)/2+.04, 0, pine)
    box(.28, .36, .28, a, low+.11, 0, gold)
    for (let i = 0; i < 7; i++) box(.15, .16, .15, a, top-.15-i*.38, 0, cream)
    box(.2, .22, .2, a, top+.21, 0, gold)
  }
  box(halfWidth*2+.18, .15, .12, 0, top, 0, pine)
  // Give the camera's sight test the full area of the double-sided sign.
  box(2.45, .72, .14, 0, top, 0, pine)
  // Fit every square to the road crown or mountainside.
  const w = halfWidth * 2 / 16
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) {
    const p = box(w, .045, halfDepth, (i+.5)*w - halfWidth, .004,
      (j-.5)*halfDepth, (i+j)%2 ? cream : pine)
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + floor(p.getX(k), p.getZ(k)))
  }
  const frame = new T.Mesh(merge(), new T.MeshLambertMaterial({ vertexColors: true }))
  frame.receiveShadow = frame.castShadow = true
  root.add(frame)
  fade.track(frame, undefined, undefined, null, true, null, root)
  const signs = ['START', 'MÅL'].map((title, i) => {
    const sign = new T.Group()
    for (const reverse of [true, false]) {
      const face = plaque(sign, title, 2.45, .72, i ? '#fff9e3' : '#113d36', i ? '#b63e24' : '#ffcf55', reverse)
      if (face) face.position.set(0, top, reverse ? -.075 : .075)
    }
    frame.add(sign)
    return sign
  })
  return { root, signs }
}

export function races(scene, ui, pack, pos, canStart) {
  const { $, note } = ui
  const timer = $('runTimer'), time = $('runTime')
  const gates = new Map()
  let race = null, near = null, lastMs = 0, flag, prompt = null
  function cancel(message) {
    if (!race) return
    race = null
    timer.hidden = true
    if (message) note(message, 3800)
  }
  function offer(end) {
    if (near === end) return
    near = end
    prompt = null
    if (!near) return
    const course = courses.find(c => c.ends.includes(near))
    const finish = course.ends.find(e => e !== near)
    prompt = {
      model: 'RaceFlag',
      figure: flag ??= raceFlag(),
      text: 'Start løp',
      detail: 'Til ' + finish.name + ' · E',
      run: start,
    }
  }
  function start() {
    if (!near || race || !canStart()) return
    race = stopwatch(near, pos, lastMs)
    offer(null)
    timer.hidden = false
    time.textContent = runTime(0)
    if (race.target === race.start) note('Kryss startlinjen for å starte klokka')
    else note('Løp til ' + race.finish.name + '!', 1300)
  }
  $('cancelRun').onclick = () => cancel('Løpet er avbrutt')
  function update(ms, maxStep, onFoot) {
    lastMs = ms
    if (race) {
      const ready = race.target === race.start
      const result = race.advance(pos, ms, maxStep)
      if (!onFoot || result.cancelled) cancel('Løpet er avbrutt. Hele turen må tas til fots.')
      else if (result.done) {
        const id = race.course.id
        const best = pack.s.runs[id]
        const record = !best || result.time < best
        if (record) {
          pack.s.runs[id] = result.time
          pack.save()
        }
        ui.cue('milestone')
        cancel('I mål på ' + runTime(result.time) + (record ? ' · Ny personlig rekord!' : ' · Beste tid ' + runTime(best)))
      } else {
        if (ready && race.target === race.finish) note('Løp til ' + race.finish.name + '!', 1300)
        const value = runTime(result.time)
        if (time.textContent !== value) time.textContent = value
      }
    }
    let next = null
    for (const end of lines) {
      const d2 = (end.point[0] - pos[0]) ** 2 + (end.point[1] - pos[1]) ** 2
      let gate = gates.get(end)
      if (d2 > 105 ** 2) {
        if (gate?.root.parent) scene.remove(gate.root)
        continue
      }
      if (!gate) gates.set(end, gate = buildGate(end, ui.fade))
      if (!gate.root.parent) scene.add(gate.root)
      gate.signs[0].visible = end !== race?.finish
      gate.signs[1].visible = end === race?.finish
      if (!race && d2 < 4.5 ** 2 && canStart()) next = end
    }
    offer(next)
  }
  return {
    update, cancel,
    get prompt() { return prompt },
    get active() { return !!race },
    get guide() {
      if (!race) return null
      const end = race.target
      return { title: end === race.start ? 'Kryss startlinjen' : 'Til mål', label: end.name, point: end.point }
    },
  }
}
