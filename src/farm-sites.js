// Only the original comparison pages still use a separate field scene.
export const farmTrial = typeof FARM_TRIAL !== 'undefined' && FARM_TRIAL
const allFields = farmTrial || typeof WALK_TRIAL === 'undefined' || !WALK_TRIAL
export const worldFarms = allFields || (typeof VINNE_TRIAL !== 'undefined' && VINNE_TRIAL)
export const fieldScale = 0.71
function site(x, z, degrees, parking) {
  const yaw = (degrees * Math.PI) / 180
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return {
    x,
    z,
    yaw,
    parking,
    parkedPose: [...parking, Math.PI / 2],
    onMap(a, b) {
      return [x + (c * a + s * b) * fieldScale, z + (c * b - s * a) * fieldScale]
    },
    contains(a, b, margin) {
      const dx = a - x,
        dz = b - z
      return Math.abs(c * dx - s * dz) < 15.1 + margin && Math.abs(s * dx + c * dz) < 8.55 + margin
    },
  }
}

export const fieldSites = {}
if (worldFarms) fieldSites.plog = site(315, -60, 190, [-17, -7.2])
if (allFields) {
  fieldSites.gulrot = site(-718, 417, 215, [-17, -6])
  fieldSites.rundball = site(-96, 107, 45, [-17, 0])
}
const plots = Object.values(fieldSites)
export function inField(x, z, margin = 0) {
  return plots.some((plot) => plot.contains(x, z, margin))
}
export const sheepByField = new Map([
  [14, [298.6, -63.9]],
  [33, [323.2, -51.6]],
])
