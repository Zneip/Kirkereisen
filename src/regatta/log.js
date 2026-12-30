export const regattaField = 'regattaytteroy'
// The player stands on the point west of the ferry, not in the water.
export const regattaTarget = { custom: true, name: 'Seilbåt på Ytterøy', x: -158.35, z: -157.1, radius: 0.6 }

// Elapsed hundredths for one complete lap of Ytterøy.
export function validRegattaTime(cs) {
  return Number.isSafeInteger(cs) && cs >= 5000 && cs <= 8640000
}

export function bestRegatta(...times) {
  const valid = times.filter(validRegattaTime)
  return valid.length ? Math.min(...valid) : 0
}
