// N50, Nummererte_veger in kart/kirkereisen-14.gpkg. Join the split
// segments of each county road and keep the two circuits. Move tight
// coastal bends inland to fit both shoulders on the 80 m terrain grid.
const west = [-190.68, -161.67]
const east = [-130.26, -163.63]
export const islandRoads = [
  // Fv. 6890, continuing past the churchyard gate.
  [[-177.77, -163.2], [-181, -160.5], [-185, -159.7], west],
  [west, [-188.78, -140.24], [-193.09, -132.08], [-202.61, -124.41],
    [-215.97, -120.95], [-234.6, -107], [-246.1, -91], [-256.2, -83.2],
    [-268.2, -72], [-280.27, -65.5], [-286.27, -65.2], [-292.77, -68.85],
    [-294.57, -78.82], [-298.59, -84.65], [-288.64, -99.34], [-281.3, -106.78],
    [-279.77, -125.8], [-263.79, -148.1], [-247, -154], [-240.66, -156.8],
    [-212.52, -158.8], [-200.51, -162.1], [-195, -162.7], west],
  // Fv. 6892 from the existing approach to the quay.
  [[-148, -161], [-140.79, -165.98], east],
  [east, [-113.63, -165.28], [-105.4, -172.46], [-97.5, -192],
    [-101.6, -196.3], [-108, -195.14], [-120.35, -192.6], [-129.11, -189.4],
    [-131.75, -183.52], [-137.43, -178.17], [-130.6, -167.53], east],
]

// [x, z, facade variant, yaw toward the lane, scale]. Farmhouses are last.
export const cottages = [
  [-140, -159.6, 2, 3.28, 1.24],
  [-104.6, -163.6, 1, -2.92, 1.19],
  [-133.7, -158.8, 3, 3.08, 1.34],
  [-121.5, -158.5, 4, 3.62, 1.45],
  [-96, -170, 2, -1.96, 1.34],
  [-196, -156, 0, 2.7, 1.42],
  [-202, -133, 2, 0.58, 1.32],
  [-220, -149.7, 1, Math.PI, 1.32],
  [-261.5, -90.5, 3, 0.37, 1.32],
  [-289, -83, 4, -1, 1.29],
  [-126, -177, 0, 1.13, 1.51],
  [-265, -128, 2, -0.63, 1.52],
]
export const farms = [
  { barn: [-120, -182, 0, 0.85], tractor: [-116.1, -176, -0.48], field: [-111, -185], lane: [[-120, -178.35], [-120, -173], [-122, -164.8]] },
  { barn: [-265, -119, -Math.PI / 2, 0.91], tractor: [-269, -124.3, -1.98], field: [-272, -112], lane: [[-269, -119], [-273, -119], [-280.6, -116]] },
]
// Ease the foundations into the slope while preserving the graded roadway.
export function gradeIsland(ground, heights, index, zone, roadDistance) {
  const plots = [
    ...cottages.map(([x, z, , , s]) => [x, z, s * 1.65]),
    ...farms.flatMap(({ barn: [x, z], tractor: [a, b] }) => [[x, z, 4.8], [a, b, 1.5]]),
  ]
  for (const [x, z, radius] of plots) {
    const level = ground(x, z)
    for (let a = Math.ceil((x - 8) / 2) * 2; a <= x + 8; a += 2)
      for (let b = Math.ceil((z - 8) / 2) * 2; b <= z + 8; b += 2) {
        const d = Math.hypot(a - x, b - z)
        if (d > radius + 3 || zone(a, b) !== 5 || roadDistance(a, b) < 3) continue
        const t = Math.min(1, (radius + 3 - d) / 2.5)
        const i = index(a, b)
        heights[i] += (level - heights[i]) * t * t * (3 - 2 * t)
      }
  }
}
