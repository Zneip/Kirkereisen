import { currentJob, spots } from './daily-places.js'
import * as T from 'three'
import { distance, zone, roadMesh } from './world.js'
import { angle, berth, relative, unpack, pierLength, onPier } from './home-data.js'
import { shoreDistance } from './hydrology.js'
import { lakeAt } from './fishing-spots.js'
import { waterHeight } from './water.js'
import { buckets, jobById, jobStatus, talkRange } from './jobs.js'

// Parallel to the western shore, within reach from the grassy bank.
export const stranded = [-241.35, 477]
export const mooring = [-162.5, 464.85]
export const landing = [-161.09, 462.03]
const job = jobById.dagpetter
const range = 3.24
const scoopTime = 0.74

// Keep enough water around the centre to turn in place, even near the islands.
export const afloat = (x, z) => shoreDistance(x, z) >= 1.5 && lakeAt(x, z)?.[0] === 'Hovatnet'
// The journey stores the position. A loan never reopens the paid errand.
export const aboardAt = (stage, x, z) => (stage === 'found' || stage === 'paid') && afloat(x, z)

function openWater(x, z) {
  const kind = zone(x, z)
  return (kind === 1 || kind === 2) && shoreDistance(x, z) >= 1.5 && !Number.isFinite(roadMesh.deck(x, z))
}

// A relocated boat needs a clear first stretch, even on a narrow inlet.
// Prefer straight ahead, then try both sides. Keep older berths usable.
export function launchCourse(p) {
  const [x, z] = berth(p)
  for (const delta of [0, 1, -1, 2, -2]) {
    const a = angle({ turn: p.turn + delta })
    let d = 0
    for (; d <= 4; d += 0.125) {
      if (!openWater(x + d * Math.sin(a), z + d * Math.cos(a))) break
    }
    if (d > 4) return a
  }
  return null
}

export function rowStep(pos, dx, dz, dt, clear = afloat) {
  const length = Math.hypot(dx, dz)
  if (length < 0.1) return
  const pace = (dt * 4.9) / Math.max(1, length)
  dx *= pace
  dz *= pace
  const [x, z] = pos
  if (clear(x + dx, z + dz)) {
    pos[0] += dx
    pos[1] += dz
  } else {
    // Slide along a sloping bank when only part of the stroke meets land.
    const nx = shoreDistance(x + 0.25, z) - shoreDistance(x - 0.25, z)
    const nz = shoreDistance(x, z + 0.25) - shoreDistance(x, z - 0.25)
    const dot = Math.min(0, dx * nx + dz * nz) / (nx * nx + nz * nz || 1)
    const u = x + dx - nx * dot * 1.1
    const v = z + dz - nz * dot * 1.1
    if (clear(u, v)) {
      pos[0] = u
      pos[1] = v
    } else {
      if (clear(x + dx, z)) pos[0] += dx
      if (clear(pos[0], z + dz)) pos[1] += dz
    }
  }
}

export function rowboat(scene, library, pack, ui, pos) {
  const launch = () => spots(pack.s, 'dagpetter')?.[0] ?? stranded
  const state = () => pack.s.jobs.dagpetter
  const cabin = () => pack.s.cabin
  const jetty = () => unpack(cabin(), 'pier')
  const owned = () => !!cabin()?.sailing && !!cabin().extras?.boat && !!jetty()
  const clear = (x, z) => {
    if (onPier(jetty(), x, z, 1)) return false
    return owned() ? openWater(x, z) : afloat(x, z)
  }
  const aboardHere = (x, z) =>
    owned() ? clear(x, z) : aboardAt(state()?.stage, x, z) && !onPier(jetty(), x, z)
  const rowing = () => aboardHere(...pos)
  const personal = library.getObjectByName('Robaat').clone()
  personal.castShadow = personal.receiveShadow = true
  personal.visible = false
  scene.add(personal)
  const waterName = () => lakeAt(...pos)?.[0] || (zone(...pos) === 1 ? 'Trondheimsfjorden' : 'Innsjø')
  const hull = library.getObjectByName('Robaat').clone()
  hull.castShadow = hull.receiveShadow = true
  scene.add(hull)
  function part(name) {
    const mesh = library.getObjectByName(name).clone()
    hull.add(mesh)
    return mesh
  }
  const water = part('Baatvann'),
    bucket = part('Boette')
  const blades = [-1, 1].map((side) => {
    const oar = part('Aare')
    oar.position.set(side * 0.738, 0.652, 0.174)
    oar.scale.x = side
    return oar
  })
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(0.038, 5, 4),
    new T.MeshBasicMaterial({ color: 0xbef5ff }),
    15,
  )
  spray.frustumCulled = false
  hull.add(spray)
  const droplet = new T.Object3D()
  let scoop = 0,
    phase = 0,
    effort = 0,
    closeUp = false

  function board(loan) {
    if (rowing()) return
    if (loan) {
      if (state()?.stage !== 'paid' || distance(pos, job.at) >= talkRange) return
    } else if (state()?.stage !== 'found' || distance(pos, launch()) >= range) return
    pos.splice(0, 2, ...(loan ? mooring : launch()))
    closeUp = false
    // Aim along the first clear reach so a forward stroke leaves either bank.
    ui.faceLake?.(loan ? -Math.PI / 2 - 0.18 : Math.PI / 2 + 0.055)
    ui.cue('splash', 0.6)
    ui.note(
      loan
        ? 'Stopp for å fiske. Legg til ved hytta når du er ferdig.'
        : 'Bruk styrespaken eller piltastene for å ro.',
    )
    ui.changed?.()
  }

  function guide() {
    if (owned() && rowing()) {
      const point = berth(jetty())
      return {
        title: waterName() + ' · Egen robåt',
        point,
        label: distance(pos, point) < range ? 'Legg til ved brygga' : 'Tilbake til brygga',
      }
    }
    const t = state()
    if (!t) return null
    if (rowing())
      return {
        title: t.stage === 'paid' ? 'Hovatnet · Lånt båt' : 'Hovatnet · Dag Petter',
        label:
          distance(pos, mooring) < range
            ? 'Legg til ved hytta'
            : t.stage === 'paid'
              ? 'Til hytta'
              : 'Ro tilbake til hytta',
        point: mooring,
      }
    if (t.stage === 'paid') return null
    // The full lake and the paths around both ends are in the search area.
    if (pos[0] < -270 || pos[0] > -91 || pos[1] < 424 || pos[1] > 502) return null
    const nearBoat = distance(pos, launch()) < range
    return {
      title: 'Dag Petter · Hovatnet',
      label:
        t.stage === 'active' && nearBoat
          ? 'Øs ut vannet · ' + t.emptied + ' / ' + buckets + ' bøtter'
          : t.stage === 'found'
            ? 'Gå om bord i båten'
            : jobStatus(pack.s, currentJob(pack.s, job)),
      point: t.stage === 'finished' ? job.at : t.stage === 'found' ? launch() : null,
    }
  }

  function prompt() {
    const p = jetty()
    if (p && cabin().extras.boat) {
      const sailing = owned(),
        moored = berth(p),
        landing = relative(p, 0, pierLength - 0.63)
      const target = sailing ? moored : landing
      const reach = sailing ? range : 2.4
      if ((sailing || !rowing()) && distance(pos, target) < reach)
        return {
          icon: 'local',
          model: 'Robaat',
          text: sailing ? 'Legg til' : 'Ta årene',
          detail: sailing ? 'Egen brygge · E' : 'Egen robåt · E',
          hot: true,
          run() {
            if (sailing !== owned() || distance(pos, target) >= reach || !cabin()?.extras?.boat) return
            if (sailing) delete cabin().sailing
            else cabin().sailing = true
            pos.splice(0, 2, ...(sailing ? landing : moored))
            ui.faceLake?.(sailing ? -angle(p) : Math.PI - (launchCourse(p) ?? angle(p)))
            ui.cue('splash', 0.65)
            ui.note(sailing ? 'Robåten er fortøyd.' : 'Stopp for å fiske. Følg pila tilbake til brygga.')
            ui.changed?.()
            pack.save()
          },
        }
      if (sailing) return null
    }
    const t = state()
    if (!t || scoop > 0) return null
    if (rowing()) {
      if (distance(pos, mooring) >= range) return null
      return {
        icon: 'local',
        model: 'Robaat',
        text: 'Legg til',
        detail: 'Ved hytta · E',
        hot: true,
        run() {
          if (state() !== t || !rowing() || distance(pos, mooring) >= range) return
          pos.splice(0, 2, ...landing)
          ui.faceLake?.(0)
          if (t.stage === 'paid') {
            ui.changed?.()
            ui.cue('splash', 0.5)
            ui.note('Båten er fortøyd. Du kan låne den igjen hos Dag Petter.')
            return
          }
          t.stage = 'finished'
          pack.save()
          ui.cue('milestone')
          ui.note('Båten er fortøyd! Snakk med Dag Petter.')
        },
      }
    }
    if (distance(pos, launch()) >= range) return null
    if (t.stage === 'found')
      return {
        icon: 'local',
        model: 'Robaat',
        text: 'Ta årene',
        detail: 'Ro tilbake · E',
        hot: true,
        run: () => board(false),
      }
    if (t.stage !== 'active') return null
    return {
      icon: 'local',
      model: 'Boette',
      text: 'Øs ut vann',
      detail: t.emptied + ' / ' + buckets + ' bøtter · E',
      hot: true,
      run() {
        if (state() !== t || t.stage !== 'active' || scoop > 0 || distance(pos, launch()) >= range)
          return
        scoop = scoopTime
        closeUp = true
        ui.cue('splash', 0.75)
      },
    }
  }

  function bail(t, dt) {
    const f = 1 - scoop / scoopTime
    for (let i = 0; i < spray.count; i++) {
      const a = Math.max(0, (f - 0.48 - (i % 5) * 0.036) * 2.6)
      droplet.position.set(
        -0.74 - a * (0.63 + i * 0.024),
        1.01 + 0.45 * a - 1.56 * a * a,
        -0.66 + 0.22 * a * Math.sin(i * 4),
      )
      droplet.scale.setScalar(a > 0 && a < 1 ? 1.2 - a * 0.5 : 0)
      droplet.updateMatrix()
      spray.setMatrixAt(i, droplet.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
    scoop = Math.max(0, scoop - dt)
    if (scoop === 0) {
      if (++t.emptied === buckets) {
        pack.s.jobs.dagpetter = { stage: 'found' }
        ui.cue('milestone')
        ui.note('Båten er tom. Ta årene og ro tilbake!')
      }
      pack.save()
    }
  }

  function update(time, dt, hero, moving) {
    const p = ui.dockPreview === undefined ? jetty() : ui.dockPreview
    personal.visible = !!p && !!cabin().extras.boat && !owned() && distance(pos, [p.x, p.z]) < 55
    if (personal.visible) {
      const [x, z] = berth(p)
      personal.position.set(x, waterHeight(x, z) + 0.018 * Math.sin(2 * time), z)
      personal.rotation.set(0, angle(p) + Math.PI / 2, 0.022 * Math.sin(time * 2), 'YXZ')
    }
    const t = owned() ? { stage: 'private' } : state()
    const home = t?.stage === 'paid' || t?.stage === 'finished'
    const aboard = rowing()
    const where = aboard ? pos : home ? mooring : launch()
    if (moving || distance(pos, launch()) >= range || aboard) closeUp = false
    hull.visible = !!t && distance(where, pos) < 47
    if (!hull.visible) return
    if (scoop > 0) bail(t, dt)
    spray.visible = scoop > 0
    bucket.visible = closeUp && t.stage === 'active'
    const remaining =
      t.stage === 'active' ? 1 - (t.emptied + (scoop ? 1 - scoop / scoopTime : 0)) / buckets : 0
    water.visible = remaining > 0
    water.position.y = 0.124 + 0.384 * remaining
    water.scale.x = 0.78 + 0.22 * remaining
    const y = waterHeight(...where) - 0.175 * remaining + 0.014 * Math.sin(time * 2.8)
    hull.position.set(where[0], y, where[1])
    const yaw = aboard ? hero.root.rotation.y + Math.PI : home ? -Math.PI / 2 : Math.PI
    hull.rotation.set(0, yaw, 0.019 * Math.sin(time * 2), 'YXZ')
    effort = T.MathUtils.damp(effort, moving && aboard ? 1 : 0, 7, dt)
    const previous = phase
    phase += effort * dt * 5.4
    if (aboard && Math.floor(phase / (2 * Math.PI)) !== Math.floor(previous / (2 * Math.PI)))
      ui.cue('splash', 0.28)
    const sweep = effort * Math.sin(phase)
    for (const blade of blades) {
      blade.visible = aboard
      const side = blade.scale.x
      const dip = 0.21 + effort * (0.19 + 0.23 * Math.cos(phase))
      blade.rotation.set(0, -side * 0.4 * sweep, -side * dip, 'YXZ')
    }
    if (aboard) hero.row(hull, blades[1], sweep)
    else if (closeUp) hero.bail(hull, bucket, 1 - scoop / scoopTime)
  }
  // Once the player starts bailing, look back from the lake. The backpack
  // would otherwise hide the bucket and the waterline behind the player.
  function frameBoat(camera, moving) {
    if (!closeUp || moving || !camera.isPerspectiveCamera || distance(pos, launch()) >= range) return
    const [x, z] = launch()
    const y = waterHeight(x, z)
    camera.position.set(x + 4.1, y + 3.29, z)
    camera.lookAt(x, y + 0.92, z)
    return -Math.PI / 2
  }
  function wake(uniforms) {
    if (!hull.visible) return
    const angle = hull.rotation.y
    uniforms.ferryPose.value.set(hull.position.x, hull.position.z, Math.sin(angle), Math.cos(angle))
    uniforms.wake.value = rowing() ? effort * 0.69 : 0
    uniforms.hullScale.value = 0.29
  }
  return {
    guide,
    prompt,
    update,
    frameBoat,
    wake,
    aboardHere,
    waterName,
    step: (dx, dz, dt) => rowStep(pos, dx, dz, dt, clear),
    get privateBoat() {
      return owned()
    },
    borrow: () => board(true),
    get borrowed() {
      return !owned() && state()?.stage === 'paid' && rowing()
    },
    get aboard() {
      return rowing()
    },
    get bailing() {
      return scoop > 0
    },
    reset() {
      hull.visible = personal.visible = false
      closeUp = false
      scoop = phase = effort = 0
    },
  }
}
