import { fieldSites, worldFarms } from './farm-sites.js'

// Three of the existing roadside tractors. Keep their original collision
// reservations and the field generator's random sequence in art.js.
export const farms = [
  {
    id: 'gulrot',
    name: 'Gulrotopptak',
    place: 'Frosta',
    at: [-711.545, 406.998],
    color: 0x49a64b,
    tool: 'CarrotLifter',
    rows: 6,
    cols: 16,
    ask: 'Gulrøttene skal opp!',
    message:
      'Vi skal levere gulrøtter til torget. Kan du kjøre opptakeren langs radene og få opp hele avlingen?',
    hint: 'Kjør langs de grønne radene',
    thanks: 'Nå er alle kassene fulle! Disse gulrøttene blir nok populære på torget.',
  },
  {
    id: 'rundball',
    name: 'Rundballer',
    place: 'Skogn · Levanger',
    at: [-106.444, 107.172],
    color: 0xd94230,
    tool: 'BaleCarrier',
    rows: 2,
    cols: 5,
    ask: 'Få høyet i hus',
    message:
      'Det er meldt regn på Skogn. Henter du de ti rundballene? Du kan ta to om gangen. Kjør inn på det gule feltet ved låven for å losse.',
    hint: 'Hent to rundballer om gangen',
    thanks: 'Der kom siste lasset! Nå har vi tørt fôr til dyra i vinter.',
  },
  {
    id: 'plog',
    name: 'Pløying',
    place: 'Vinne · Verdal',
    at: [301.071, -52.343],
    color: 0x287bcb,
    tool: 'FarmPlough',
    rows: 7,
    cols: 17,
    ask: 'Klar for pløying?',
    message: worldFarms
      ? 'Vend den gule stubben på jordet ved Vinne kirke. Kjør forbi de røde pinnene før du snur, så får du med hele raden. Parker ved det blå skiltet når du er ferdig.'
      : 'Kornet er i hus. Kan du vende jorda på åkeren før frosten kommer? Plogen henger bak, så kjør litt forbi enden av hver rad før du snur.',
    hint: 'Vend all den gule stubben med plogen',
    thanks: 'Så fine, mørke plogfurer! Her skal vi så bygg til våren.',
  },
].map((j) => ({
  ...j,
  message:
    fieldSites[j.id] && j.id !== 'plog'
      ? j.message + ' Parker ved den blå P-en når du er ferdig.'
      : j.message,
  originalAt: j.at,
  at: fieldSites[j.id]?.onMap(...fieldSites[j.id].parking) ?? j.at,
  kind: 'tractor',
  role: 'Gårdsoppdrag',
  model: 'Tractor',
  total: j.rows * j.cols,
}))

export const farmAt = (x, z) =>
  farms.find((j) => {
    const [a, b] = j.originalAt
    return Math.hypot(a - x, b - z) < 0.01
  })
export const depot = [15.7, 0]
const clamp = (n, max) => Math.max(-max, Math.min(max, n))
const gap = 2.4

// Progress identifies individual crop patches or delivered bales. The layout
// stays fixed over a save/restore, even if the next game day has started.
export function fieldPlan(job, day = 0) {
  const cells = []
  const shift = day ? ((day % 3) - 1) * 0.55 : 0
  for (let r = 0; r < job.rows; r++) {
    for (let i = 0; i < job.cols; i++) {
      const index = cells.length
      if (job.id === 'rundball') {
        const a = (index + (day % 37)) * 13.75
        cells.push([-14 + i * 5.85 + Math.sin(a) * 1.56, (r ? 1 : -1) * (5.4 + Math.cos(a * 3) * 2.6)])
      } else {
        cells.push([(i - (job.cols - 1) / 2) * 1.69 + shift, (r - (job.rows - 1) / 2) * gap])
      }
    }
  }
  return cells
}

export function farmDrive(job, row, day, steer) {
  const cells = fieldPlan(job, day)
  const done = new Set(row.worked)
  const hay = job.id === 'rundball',
    plough = job.id === 'plog'
  const tractor = {
    x: hay ? 14 : -17,
    z: hay ? 0 : cells[0][1],
    angle: hay ? -Math.PI / 2 : Math.PI / 2,
    speed: 0,
    steering: 0,
    roll: 0,
  }
  const pose = row.pose ?? (steer && fieldSites[job.id]?.parkedPose)
  if (pose) [tractor.x, tractor.z, tractor.angle] = pose
  const full = () =>
    hay && row.load.length > 0 && (row.load.length === 2 || row.load.length + done.size === cells.length)
  function work() {
    const { x, z, angle } = tractor
    if (hay && row.load.length && Math.abs(x - depot[0]) < 2.55 && Math.abs(z) < 3.35) {
      for (const id of row.load) {
        done.add(id)
        row.worked.push(id)
      }
      row.load = []
      return 'unload'
    }
    if (full()) return
    // Check the actual working end, including the trailing plough.
    const offset = hay ? 1.85 : plough ? -2.37 : 2.42
    const fx = x + Math.sin(angle) * offset,
      fz = z + Math.cos(angle) * offset
    let hit = false
    for (let i = 0; i < cells.length; i++) {
      if (done.has(i) || (hay && row.load.includes(i))) continue
      const [cx, cz] = cells[i]
      if ((fx - cx) ** 2 + (fz - cz) ** 2 > (hay ? 2.1 : 1.66) ** 2) continue
      if (hay) {
        row.load.push(i)
        return 'pickup'
      }
      done.add(i)
      row.worked.push(i)
      hit = true
    }
    if (hit) return 'crop'
  }
  function step(seconds, horizontal, vertical) {
    const v = tractor
    const strength = Math.min(1, Math.hypot(horizontal, vertical))
    let change
    // Substep slow frames so neither a fast pass nor a turn skips produce.
    for (let dt; seconds > 0; seconds -= dt) {
      dt = Math.min(seconds, 1 / 60)
      if (steer) steer(v, dt, horizontal, vertical)
      else {
        const input = strength > 0.1
        const delta = input ? Math.atan2(horizontal, vertical) - v.angle : 0
        const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
        v.steering = clamp(turn, 0.48)
        v.angle += clamp(turn, dt * (3.25 - 0.15 * v.speed))
        const target = input ? (hay ? 7.1 : 5.35) * strength * Math.max(0.16, Math.cos(turn)) : 0
        v.speed += clamp(target - v.speed, dt * (target < v.speed ? 18 : 9))
      }
      if (!v.speed) continue
      let x = clamp(v.x + Math.sin(v.angle) * v.speed * dt, hay ? 17.25 : steer ? 18.05 : 18.65)
      let z = clamp(v.z + Math.cos(v.angle) * v.speed * dt, steer ? 8.84 : 9.75)
      // Keep the tractor out of the barn while allowing it to slide along the wall.
      if (hay && !steer && x > 10.65 && z < -3.12) {
        if (v.x > 10.65) z = -3.12
        else x = 10.65
      }
      v.roll += Math.sign(v.speed) * Math.hypot(x - v.x, z - v.z)
      v.x = x
      v.z = z
      change = work() ?? change
      // In the world the tractor can keep driving back to the parking bay.
      if (change && done.size === cells.length) break
    }
    row.pose = [v.x, v.z, v.angle]
    return change
  }
  return { tractor, step, full, done, cells, row, job }
}
