import { reservedForJob } from './daily-places.js'
import { buildingGround } from './planting.js'
import { inside, relative } from './home-data.js'
import { distance, surface, start, piers } from './world.js'
import { peaks } from './landmarks.js'
import { bear, mower, valley } from './errand-sites.js'
import { gate, fishingBank } from './verdalen.js'
import { waterKind } from './hydrology.js'

const reserved = [start, bear, mower, gate, fishingBank, ...piers, ...peaks.map((p) => p.point)]
// Sample the footprint and the walk up to the front steps. buildingGround includes
// a clearance around each sample for trees, roads, jobs and the shoreline.
export function siteProblem(c, terrain, forest, s) {
  if (reservedForJob(s, (x,z,pad) => inside(c, x,z,pad))) return 'For nær et oppdrag'
  if (reserved.some((p) => distance(p, [c.x, c.z]) < 9)) return 'For nær et turmål'
  if (s.grove.plots.some(([x, z]) => inside(c, x, z, 2.35))) return 'For nær et plantet tre'
  if (s.cabin && distance([s.cabin.x, s.cabin.z], [c.x, c.z]) < 1) return 'Velg en ny tomt'
  let lo = Infinity,
    hi = -Infinity
  for (const j of [0, -2, 2, 3.5, 5]) {
    for (const i of j === 5 && !c.extras?.terrace ? [0, -1, 1] : [0, -1.5, 1.5, -3, 3]) {
      const [x, z] = relative(c, i, j)
      if (waterKind(x, z)) return 'Trekk hytta litt unna vannet'
      if (!s.daily?.bear && s.bear !== 'fed' && valley(x, z) <= 1) return 'Hjelp bjørnen først'
      if (!buildingGround(terrain, forest, x, z)) return 'Finn åpen mark unna veier og vann'
      const h = surface(x, z)
      lo = Math.min(h, lo)
      hi = Math.max(h, hi)
      if (hi - lo > 2.5) return 'Her er det for bratt for hytta'
    }
  }
  return ''
}
