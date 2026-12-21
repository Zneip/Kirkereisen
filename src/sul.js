import route from './jamtland.json' with { type: 'json' }

// Fv. 72, simplified from N50. The last road shoulder stays inside the border mask.
export const jamtland = route
export const sulTurn = route.findIndex(([x]) => x === 864.62)
export const toSpring = [route[sulTurn], [867.15, 266.8], [870.6, 267.3], [873.25, 266.52]]
// Pilegrimsleden 63.66598113 N, 12.01377297 E. Local east/south axes.
export const spring = [875.145, 266.742]
export const stone = [876.85, 265.64]
export const pilgrim = [867.8, 263.85]
export const hearth = [869.65, 264.63]
export const atCamp = (x, z, r = 0) =>
  Math.hypot(x - 869, z - 264.5) < 3.25 + r || Math.hypot(x - 876, z - 266) < 2.65 + r
