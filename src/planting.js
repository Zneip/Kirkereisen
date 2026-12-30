import { reservedForJob } from './daily-places.js'
import { inside } from './home-data.js'
import * as T from 'three'
import { nursery } from './art.js'
import { churchChristmas } from './church-christmas.js'
import { species, christmas, canSow, clockSeconds, growthSeconds, harvest, seeds, sow } from './timber.js'
import { inField, worldFarms, sheepByField } from './farm-sites.js'
import { destinations, distance, navigable, roadDistance, surface, zone } from './world.js'
import { waterKind } from './hydrology.js'
import { onSet } from './stiklestad.js'
import { cabinWall } from './cabins.js'
import { stranded } from './rowboat.js'
import { bjornCenter, onLawn } from './lawn.js'
import { residents } from './jobs.js'
import { per, patches } from './errand-sites.js'
import { underground } from './verdalen.js'
import { shops } from './market.js'
import places from './funn.json' with { type: 'json' }
import { peaks, inSummitClearing } from './landmarks.js'
import { byTing } from './frosta.js'
import { lines } from './runs.js'

const protectedPoints = [
  stranded,
  per,
  ...patches,
  ...residents.flatMap((j) => [j.at, ...(j.items ?? [])]),
  ...shops.map((j) => [j.x, j.z]),
  ...places.coins,
  ...(worldFarms ? places.sheep.map((p,id)=>sheepByField.get(id) ?? p) : places.sheep),
  peaks[0].sheep,
  ...peaks.flatMap((p) => [p.point, p.cairn]),
]
// A level foundation can bridge small rises where a sapling would be too steep.
export const buildingGround = (terrain, forest, x, z) => openGround(terrain, forest, x, z, 0.95)

export function openGround(terrain, forest, x, z, maxStep = 0.52) {
  const p = [x, z]
  return (
    [0, 5].includes(zone(x, z)) &&
    !waterKind(x, z) &&
    !underground(x, z) &&
    !(worldFarms && inField(x,z,1.4)) &&
    roadDistance(x, z) > 2.3 &&
    !byTing(x, z) &&
    !lines.some(({ point }) => distance(p, point) < 4.5) &&
    !onSet(x, z) &&
    !cabinWall(x, z, 1.45) &&
    !onLawn(p, 2) &&
    !onLawn(p, 2, bjornCenter) &&
    !destinations.some((j) => Math.hypot(x - j.x, z - j.z) < j.radius + 2) &&
    !forest.built.some((b) => b.gap(x, z) < 2) &&
    navigable(terrain.blocked, x, z) &&
    terrain.blocked.at(x, z).every((o) => o.cut || distance(o, p) > o[2] + 1.38) &&
    !protectedPoints.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 2.35 ** 2) &&
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].every(
      ([a, b]) => !waterKind(x + a, z + b) && Math.abs(surface(x + a, z + b) - surface(x, z)) < maxStep,
    )
  )
}

export function planting(scene, terrain, pack, ui, forest, pos, canPlant) {
  const { $, note } = ui,
    { s } = pack
  const models = nursery()
  const holiday = churchChristmas(scene, models[christmas], pack, pos)
  let type = 0
  const marker = new T.Group()
  const ring = new T.Mesh(
    new T.RingGeometry(0.66, 0.8, 36),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  )
  ring.rotation.x = -Math.PI / 2
  marker.add(ring)
  for (const [i, model] of models.entries()) {
    const sample = model.clone()
    sample.scale.setScalar(i === christmas ? 0.34 : i < 2 ? 0.235 : 0.37)
    sample.visible = i === 0
    marker.add(sample)
    const button = $('plantType' + i)
    button.onclick = () => select(i)
  }
  const previewStar = marker.getObjectByName('Julestjerne')
  function select(i) {
    type = i
    previous = null
    species.forEach((_, j) => {
      marker.children[j + 1].visible = i === j
      $('plantType' + j).setAttribute('aria-pressed', String(i === j))
    })
  }
  marker.visible = false
  scene.add(marker)
  let previous
  const visible = new Map()
  const toggle = $('plantToggle')
  function setActive(active) {
    marker.visible = active
    previous = null
    $('plantTypes').hidden = !active
    if (active) select(type)
    $('plantCancel').hidden = !active
    toggle.setAttribute('aria-pressed', String(active))
    toggle.title = active ? 'Avslutt planting' : 'Så trefrø'
  }
  function cancel() {
    setActive(false)
  }
  function begin() {
    if (!seeds(s)) return
    ui.release()
    if (!canPlant()) return note('Stå til fots på land for å plante.')
    setActive(true)
    note('Velg treslag. Trykk på spiren når ringen er grønn.')
  }
  toggle.onclick = () => (marker.visible ? cancel() : begin())
  $('plantCancel').onclick = cancel
  $('plantStart').onclick = () => {
    $('satchel').close()
    begin()
  }
  function allowed(x, z) {
    return (
      canSow(s, x, z) &&
      !inside(s.cabin, x, z, 2.35) &&
      openGround(terrain, forest, x, z) &&
      !reservedForJob(s, (a, b, pad) => Math.hypot(x - a, z - b) < pad)
    )
  }
  function preview(yaw) {
    // Project to one side of the backpack, so the player can see the seed.
    const x = Math.round((pos[0] + 2.23 * Math.sin(yaw + 0.5)) * 100) / 100
    const z = Math.round((pos[1] - 2.23 * Math.cos(yaw + 0.5)) * 100) / 100
    if (previous && previous.x === x && previous.z === z && previous.n === seeds(s))
      return previous.action
    const ok = allowed(x, z)
    ring.material.color.setHex(ok ? 0x6aff68 : 0xff553e)
    ring.rotation.y = Math.atan((surface(x + 0.65, z) - surface(x - 0.65, z)) / 1.3)
    ring.rotation.x = -Math.PI / 2 - Math.atan((surface(x, z + 0.65) - surface(x, z - 0.65)) / 1.3)
    marker.position.set(x, surface(x, z) + 0.1, z)
    const action = {
      model: 'Spire',
      text: ok ? 'Så trefrø' : 'Finn ledig jord',
      detail: species[type] + ' · ' + seeds(s) + ' frø igjen',
      hint:
        !ok &&
        (inSummitClearing(x, z)
          ? 'Gå litt lenger ned fra varden for å plante.'
          : 'Gå litt unna veier, vann, trær og bygninger.'),
      run() {
        if (
          !marker.visible ||
          !canPlant() ||
          !allowed(x, z) ||
          distance(pos, [x, z]) > 2.5 ||
          !sow(s, x, z, clockSeconds(), type)
        )
          return
        pack.save()
        ui.cue('site')
        note(species[type] + ' plantet · utvokst om 2 min')
        if (!seeds(s)) cancel()
      },
    }
    previous = { x, z, n: seeds(s), action }
    return action
  }
  function remove(plot) {
    const row = visible.get(plot)
    if (!row) return
    scene.remove(row.tree)
    visible.delete(plot)
  }
  let young
  function update(camera) {
    holiday.update(camera)
    if (marker.visible && (!canPlant() || !seeds(s))) cancel()
    if (marker.visible && type === christmas)
      previewStar.rotation.y = Math.atan2(camera.position.x - marker.position.x, camera.position.z - marker.position.z)
    if (!s.grove.plots.length && !visible.size) return
    const now = clockSeconds()
    young = null
    for (const p of visible.keys()) if (distance(p, pos) > 85) remove(p)
    for (const p of s.grove.plots) {
      const d = distance(p, pos)
      if (d > 80 && !visible.has(p)) continue
      const [x, z, t] = p
      let row = visible.get(p)
      if (!row) {
        const tree = models[p[3] ?? 0].clone()
        tree.position.set(x, surface(x, z), z)
        tree.rotation.y = x + z
        tree.traverse((o) => {
          if (o.isMesh) o.castShadow = true
        })
        row = { tree, star: tree.getObjectByName('Julestjerne') }
        visible.set(p, row)
        scene.add(tree)
      }
      const a = T.MathUtils.clamp((now - t) / growthSeconds, 0, 1)
      const scale = 0.125 + 0.875 * a
      row.tree.scale.setScalar(scale)
      if (row.star)
        row.star.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) - row.tree.rotation.y
      row.tree.visible = !(
        Math.hypot(camera.position.x - x, camera.position.z - z) < 1.4 * scale &&
        camera.position.y < row.tree.position.y + (row.star ? 4.38 : p[3] >= 2 ? 3.75 : 6.3) * scale
      )
      row.mature = a === 1
      if (!row.mature && d < 2.48 && (!young || d < distance(pos, young))) young = p
    }
  }
  function nearbyTree(work) {
    let plot = work?.tree,
      closest = plot ? distance(plot, pos) : 2.42
    for (const [p, row] of visible) {
      const d = distance(p, pos)
      if (row.mature && d < closest && !waterKind((pos[0] + p[0]) * 0.5, (pos[1] + p[1]) * 0.5)) {
        plot = p
        closest = d
      }
    }
    if (!plot || plot === work?.tree) return work
    return {
      tree: plot,
      text: 'Hogg ' + species[plot[3] ?? 0].toLowerCase(),
      detail: 'Plantet tre',
      run() {
        if (distance(pos, plot) > 2.48 || !harvest(s, plot)) return
        remove(plot)
        pack.save()
        ui.pop('timber', 'Trevirke')
        ui.cue('wood')
      },
    }
  }
  return {
    update,
    get present() { return holiday.prompt },
    nearbyTree,
    cancel,
    preview,
    get active() {
      return marker.visible
    },
    blocks(x, z) {
      for (const [[a, b], row] of visible) {
        if (
          row.mature &&
          (x - a) ** 2 + (z - b) ** 2 < 0.45 ** 2 &&
          (x - a) ** 2 + (z - b) ** 2 < (pos[0] - a) ** 2 + (pos[1] - b) ** 2
        )
          return true
      }
      return false
    },
    growthInfo() {
      if (young && !marker.visible)
        return {
          title: young[3] === christmas ? 'Lite juletre' : 'Ung ' + species[young[3] ?? 0].toLowerCase(),
          label: 'Klar om ' + Math.max(0, young[2] + growthSeconds - clockSeconds()) + ' sek',
        }
    },
    reset() {
      holiday.clear()
      cancel()
      type = 0
      for (const p of visible.keys()) remove(p)
      young = null
    },
  }
}
