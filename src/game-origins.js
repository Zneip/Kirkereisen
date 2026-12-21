// Share the exact origins between the browser and the save service. Existing
// players still need the old address to retrieve saves kept in that browser.
const primary = 'https://reise.kirkepass.no'
export const gameUrl = primary + '/'
export const serviceUrl = 'https://kirkereisen-reiser.zneipen.workers.dev'
export const isGameOrigin = (origin) =>
  origin === primary || origin === 'https://cosmic-pillar-k3dq.here.now'
