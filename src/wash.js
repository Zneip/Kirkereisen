import * as T from 'three'
import points from './bilvask.json' with { type: 'json' }
import { surface, distance } from './world.js'
import { vehicleAt } from './jobs.js'

export const pathAt = [287, -66.94]
const names = ['Front', 'Høyre', 'Bak', 'Venstre']
const noise = (i) => 0.5 + 0.5 * Math.sin(492.41 * i + 13 * Math.cos(i * 6.1))
const up = new T.Vector3(0, 1, 0)
export const washSeconds = 46

export function carDirt() {
  return points.map(([x, y, z, u, v, w, side]) => ({
    p: new T.Vector3(x, y, z),
    n: new T.Vector3(u, v, w),
    side,
  }))
}

// The path behind Vinne connects to a shorter one on the west side.
// Lay them out side by side in the washer. Both views share stable mark IDs.
export function stonePath(outdoors = false) {
  const group = new T.Group(),
    marks = []
  const tile = new T.BoxGeometry(0.56, 0.105, 0.44)
  const stones = new T.InstancedMesh(tile, new T.MeshLambertMaterial(), 25 * 4 + 14 * 3)
  const obj = new T.Object3D(),
    tone = new T.Color()
  let index = 0
  const height = (x, z) => surface(pathAt[0] + x, pathAt[1] + z) - surface(...pathAt)
  for (const west of [false, true]) {
    const rows = west ? 14 : 25,
      columns = west ? 3 : 4
    for (let i = 0; i < rows; i++) {
      const u = (i - (rows - 1) / 2) * 0.566,
        bend = west ? 0.185 : 0.49
      const z = bend * Math.sin(u * 0.7),
        angle = Math.atan(bend * 0.7 * Math.cos(u * 0.7))
      for (let j = 0; j < columns; j++) {
        const v = (j - (columns - 1) / 2) * (west ? 0.392 : 0.454)
        let x = u - v * Math.sin(angle),
          y = z + v * Math.cos(angle)
        if (!outdoors) y += west ? 1.27 : -0.9
        else if (west) [x, y] = [-4.24 + y, 4.61 + x]
        obj.scale.z = west ? 0.86 : 1
        obj.position.set(x, 0.039 + (outdoors ? height(x, y) : 0), y)
        obj.rotation.y = outdoors && west ? angle - Math.PI / 2 : -angle
        obj.updateMatrix()
        if (outdoors) {
          // Shear each flagstone along the local slope, including its moss.
          const m = obj.matrix.elements,
            dx = (height(x + 0.2, y) - height(x - 0.2, y)) / 0.4,
            dz = (height(x, y + 0.2) - height(x, y - 0.2)) / 0.4
          m[1] = m[0] * dx + m[2] * dz
          m[9] = m[8] * dx + m[10] * dz
        }
        stones.setMatrixAt(index, obj.matrix)
        stones.setColorAt(
          index++,
          tone.setHex([0xd7c4a3, 0xe9d7b0, 0xc6b899, 0xdccda9][(3 * i + j * 3) % 4]),
        )
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 2; b++) {
            const p = new T.Vector3((a - 1) * 0.179, 0.063, (b - 0.5) * 0.208).applyMatrix4(obj.matrix)
            marks.push({ p, n: up, side: west ? 1 : 0 })
          }
      }
    }
  }
  group.add(stones)
  return { group, marks }
}

function grime(marks, car) {
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    car ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial({ flatShading: true }),
    marks.length,
  )
  const stamp = new T.Object3D(),
    color = new T.Color()
  const shades = car
    ? [0x956342, 0x9b6a45, 0xb38158, 0x895b40]
    : [0x537326, 0x709429, 0x406735, 0x9da729]
  const matrices = marks.map(({ p, n }, i) => {
    const size = car
      ? (0.047 + 0.114 * noise(i)) * (1.16 - 0.22 * p.y)
      : 0.176 * (0.68 + 0.52 * noise(i))
    stamp.position.copy(p)
    stamp.quaternion.setFromUnitVectors(up, n)
    stamp.rotateY(i * 2.4)
    stamp.scale.set(size, car ? 0.009 : 0.067, size * (0.64 + noise(i + 7) * 0.59))
    stamp.updateMatrix()
    mesh.setColorAt(i, color.setHex(shades[Math.floor(noise(i + 6) * 3.99)]))
    return stamp.matrix.clone()
  })
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  mesh.frustumCulled = false
  function restore(row) {
    const clean = new Set(row?.cleaned)
    for (let i = 0; i < marks.length; i++) mesh.setMatrixAt(i, clean.has(i) ? hidden : matrices[i])
    mesh.visible = row?.stage !== 'paid'
    mesh.instanceMatrix.needsUpdate = true
  }
  function clear(i) {
    mesh.setMatrixAt(i, hidden)
    mesh.instanceMatrix.needsUpdate = true
  }
  restore()
  return { mesh, clear, restore }
}

// Work is distance-limited and time-limited. No progress for merely holding
// the trigger over clean paving or for spraying the hidden side of the van.
export function washMeter(marks, row) {
  const clean = new Set(row.cleaned.filter((i) => i < marks.length))
  const totals = [0, 0, 0, 0],
    counts = [0, 0, 0, 0]
  marks.forEach(({ side }, i) => {
    totals[side]++
    if (clean.has(i)) counts[side]++
  })
  const remaining = (i) => Math.max(0, Math.ceil(totals[i] * 0.945) - counts[i])
  const total = totals.reduce((n, v) => n + Math.ceil(v * 0.945), 0)
  let credit = 0
  return {
    remaining,
    clean,
    get percent() {
      return Math.floor(((total - [0, 1, 2, 3].reduce((s, i) => s + remaining(i), 0)) * 100) / total)
    },
    spray(dt, targets, remove) {
      credit = Math.min(credit + (dt * total) / washSeconds, Math.ceil((total * 0.16) / washSeconds))
      for (const i of targets) {
        if (credit < 1) break
        const side = marks[i].side
        if (clean.has(i) || !remaining(side)) continue
        credit--
        clean.add(i)
        row.cleaned.push(i)
        remove(i)
        counts[side]++
        if (!remaining(side)) {
          marks.forEach((m, k) => {
            if (m.side === side && !clean.has(k)) {
              clean.add(k)
              row.cleaned.push(k)
              remove(k)
            }
          })
        }
      }
      if (!targets.length) credit = 0
    },
  }
}

export function washStation(scene, library, bag, ui) {
  const { $, cue } = ui,
    panel = $('wash'),
    area = $('washArea'),
    jet = $('jet')
  const parked = library.getObjectByName('Doblo').clone()
  const setups = new Map()
  function build(car) {
    const id = car ? 'henning' : 'anne'
    if (setups.has(id)) return setups.get(id)
    const at = car ? vehicleAt : pathAt
    const { group: view, marks } = car ? { group: parked.clone(), marks: carDirt() } : stonePath()
    const field = car ? null : stonePath(true)
    const group = car ? parked : field.group
    const dirt = grime(marks, car)
    view.add(dirt.mesh)
    const roadside = new T.Group()
    roadside.position.set(at[0], surface(...at), at[1])
    roadside.add(group)
    scene.add(roadside)
    // Keep the workbench level while the outdoor pavers follow the ground.
    let outdoors
    if (!car) {
      outdoors = grime(field.marks, false)
    } else {
      const copy = dirt.mesh.clone()
      copy.instanceMatrix = dirt.mesh.instanceMatrix
      outdoors = {
        mesh: copy,
        restore: () => {
          copy.visible = dirt.mesh.visible
        },
      }
    }
    group.add(outdoors.mesh)
    const workshop = new T.Scene()
    const sun = new T.DirectionalLight(0xffe6bb, 2.28)
    sun.position.set(-4, 9, 6)
    workshop.add(new T.HemisphereLight(0xfffcf0, 0xb5d3d7, 1.96), sun, view)
    workshop.background = new T.Color(car ? 0x80cbc9 : 0x99bc62)
    function pad(w, d, y, color) {
      const plane = new T.Mesh(new T.BoxGeometry(w, 0.07, d), new T.MeshLambertMaterial({ color }))
      plane.position.y = y
      workshop.add(plane)
      return plane
    }
    pad(60, 60, -0.09, car ? 0x6eacaa : 0x98c466)
    if (car) {
      const base = new T.Mesh(
        new T.CylinderGeometry(3.34, 3.39, 0.08, 64),
        new T.MeshLambertMaterial({ color: 0xa1cccc }),
      )
      base.position.y = -0.058
      workshop.add(base)
      const rim = new T.Mesh(
        new T.RingGeometry(3.14, 3.18, 64),
        new T.MeshBasicMaterial({ color: 0xe5f5dd }),
      )
      rim.rotation.x = -Math.PI / 2
      rim.position.y = -0.016
      workshop.add(rim)
      const shadow = new T.Mesh(
        new T.CircleGeometry(1, 36),
        new T.MeshBasicMaterial({ color: 0x416565, opacity: 0.6, transparent: true }),
      )
      shadow.rotation.x = -Math.PI / 2
      shadow.position.y = -0.01
      shadow.scale.set(1.28, 2.76, 1)
      view.add(shadow)
    } else {
      const leaf = new T.IcosahedronGeometry(1)
      for (let i = 0; i < 60; i++) {
        const plant = new T.Mesh(
          leaf,
          new T.MeshLambertMaterial({ color: [0x618e43, 0x639853, 0x478554][i % 3] }),
        )
        plant.position.set((noise(i) - 0.5) * 21, 0, (i % 2 ? -1 : 1) * (2.9 + noise(i + 33) * 1.4))
        plant.scale.set(0.24 + noise(i) * 0.34, 0.43, 0.47)
        workshop.add(plant)
      }
    }
    const obj = {
      workshop,
      view,
      dirt,
      marks,
      roadside,
      at,
      car,
      id,
      restore() {
        dirt.restore(bag.jobs[id])
        outdoors.restore(bag.jobs[id])
      },
    }
    obj.restore()
    setups.set(id, obj)
    return obj
  }
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.01, 90)
  const p = new T.Vector3(),
    hits = [],
    delta = []
  let active,
    meter,
    yaw,
    target,
    trigger = null,
    done,
    save,
    last,
    seconds = 0,
    checkpoint = 0
  const directions = names.map((_, i) => $('washSide' + i))
  function turn(i) {
    if (!active?.car) return
    const angle = (-Math.PI * i) / 2 - yaw
    target = yaw + Math.atan2(Math.sin(angle), Math.cos(angle))
    stop()
  }
  directions.forEach((b, i) => (b.onclick = () => turn(i)))
  function stop() {
    trigger = null
    jet.hidden = true
  }
  function end() {
    stop()
    if (!active) return
    active.restore()
    active = null
    save()
  }
  $('washClose').onclick = () => {
    end()
    panel.close()
  }
  panel.addEventListener('cancel', end)
  area.onpointerdown = (e) => {
    if (trigger || !active) return
    e.preventDefault()
    area.setPointerCapture(e.pointerId)
    trigger = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  area.onpointermove = (e) => {
    if (trigger?.id !== e.pointerId) return
    trigger.x = e.clientX
    trigger.y = e.clientY
  }
  area.onlostpointercapture =
    area.onpointerup =
    area.onpointercancel =
      (e) => {
        if (trigger?.id === e.pointerId) stop()
      }
  area.oncontextmenu = (e) => e.preventDefault()
  function display() {
    if (last === meter.percent) return
    last = meter.percent
    $('washBar').value = last
    $('washPct').textContent = last + ' %'
    if (active.car) {
      directions.forEach((b, i) => {
        b.textContent = names[i] + (meter.remaining(i) ? '' : ' ✓')
      })
    }
  }
  function start(job, row, onSave, onDone) {
    active = build(job.id === 'henning')
    done = onDone
    save = onSave
    meter = washMeter(active.marks, row)
    yaw = target = active.car ? -0.48 : 0
    last = -1
    seconds = checkpoint = 0
    active.restore()
    $('washTitle').textContent = active.car ? 'Hennings Doblò' : 'Stiene på Vinne'
    $('washSides').hidden = !active.car
    $('washHint').textContent = active.car
      ? 'Hold og dra for å spyle. Velg side.'
      : 'Hold og dra strålen over begge stiene.'
    display()
    panel.showModal()
  }
  function frame(dt, w, h, renderer) {
    const { workshop, view, dirt, marks, car } = active
    seconds += dt
    yaw += (target - yaw) * (1 - Math.exp(-10 * dt))
    view.rotation.y = yaw
    if (car)
      directions.forEach((b, i) =>
        b.setAttribute('aria-pressed', String(Math.cos(target + (Math.PI * i) / 2) > 0.8)),
      )
    const span = car ? Math.max(4.86, (6.4 * h) / w) : Math.max(6.85, (15.7 * h) / w)
    camera.left = -(camera.right = (span * w) / h / 2)
    camera.bottom = -(camera.top = span / 2)
    camera.position.set(0, car ? 6 : 25, car ? 16 : 9)
    camera.lookAt(0, car ? 1.15 : 0.2, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    view.updateMatrixWorld()
    if (trigger) {
      const x = trigger.x,
        y = trigger.y
      jet.hidden = false
      jet.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      hits.length = 0
      const radius = car ? 0.63 : 1.06
      for (let i = 0; i < marks.length; i++) {
        if (meter.clean.has(i)) continue
        const { p: point, side } = marks[i]
        if (car && Math.cos(yaw + (side * Math.PI) / 2) < 0.46) continue
        p.copy(point).applyMatrix4(view.matrixWorld).project(camera)
        const d = ((p.x + 1) * w * 0.5 - x) ** 2 + ((1 - p.y) * h * 0.5 - y) ** 2
        if (d < ((h / span) * radius) ** 2) {
          hits.push(i)
          delta[i] = d
        }
      }
      hits.sort((a, b) => delta[a] - delta[b])
      meter.spray(dt, hits, dirt.clear)
      display()
      if (seconds >= checkpoint) {
        save(false)
        checkpoint = seconds + 1
      }
    }
    renderer.render(workshop, camera)
    if (meter.percent === 100) {
      end()
      panel.close()
      cue('milestone')
      done()
    }
  }
  function update(pos) {
    for (const [car, at] of [
      [true, vehicleAt],
      [false, pathAt],
    ]) {
      const near = distance(pos, at) < 48
      if (near) build(car)
      const obj = setups.get(car ? 'henning' : 'anne')
      if (obj) obj.roadside.visible = near
    }
  }
  return {
    start,
    frame,
    update,
    stop,
    get spraying() {
      return !!trigger
    },
    get open() {
      return !!active
    },
    reset() {
      for (const obj of setups.values()) obj.restore()
    },
  }
}
