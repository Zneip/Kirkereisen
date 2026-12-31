import { regattaTarget } from './log.js'

// Land end of the jetty, outward unit vector, and mooring parallel to shore.
function port(id, name, x, z, dx, dz, reach = 5.5) {
  return {
    id, name, x, z, dx, dz,
    length: reach - 1.55,
    berth: [x + dx * reach, z + dz * reach],
    angle: Math.atan2(dz, dx),
  }
}

export const base = port('ytteroy', 'Ytterøy', regattaTarget.x, regattaTarget.z, 0, 1, 3.95)
export const harbors = [
  base,
  port('east', 'Ytterøy øst', -98, -152, 0, 1),
  port('west', 'Ytterøy vest', -301.5, -54, 1, 0),
  port('levanger', 'Levanger', -13, -37, 1, 0),
  port('verdalsora', 'Verdalsøra', 189, -130, 0, -1),
  port('skogn', 'Skogn', -105, 53, -1, 0),
  port('ekne', 'Ekne', -317.5, 77.5, 0, -1),
  port('frosta', 'Frosta', -754.5, 369.5, -1, 0),
  port('tautra', 'Tautra', -851.5, 394, 0, -1),
]
export const knownPort = (p, visited) => p === base || visited.includes(p.id)
// A three-quarter view keeps the mast clear of the player and action buttons.
export const dockView = p => Math.atan2(p.dx, -p.dz) + 0.78
export const portTarget = p => p === base ? regattaTarget :
  { custom: true, pier: p.id, x: p.x, z: p.z, name: 'Brygge · ' + p.name, radius: 2.5 }
export const discoveries = (ids) =>
  harbors.filter(p => p !== base && Array.isArray(ids) && ids.includes(p.id)).map(p => p.id)

export function jettyAt(x, z) {
  return harbors.find(p => {
    const u = (x - p.x) * p.dx + (z - p.z) * p.dz
    const v = (x - p.x) * p.dz - (z - p.z) * p.dx
    return u >= -0.2 && u <= p.length && Math.abs(v) <= 0.76
  })
}

export function boarding(point) {
  return harbors.find(p =>
    Math.hypot(point[0] - p.berth[0], point[1] - p.berth[1]) < (p === base ? 4.6 : 6.6))
}
