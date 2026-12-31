// Older races started with Auto on and have no trim history. Keep their
// field and signed payload for Autoseil. Only new manual laps qualify here.
export const regattaField = 'regattaytteroy'
export const manualRegattaField = 'regattamanuell'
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
