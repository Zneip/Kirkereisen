// The real hill is just northeast of Logtun church. Leave room for the
// churchyard, the monument and the approach to the race line at game scale.
export const ting = [-758, 434]
export const tingTarget = { custom: true, name: 'Tinghaugen', x: ting[0], z: ting[1], radius: 5.8 }
export const byTing = (x, z, margin = 0) => (x - ting[0]) ** 2 + (z - ting[1]) ** 2 < (6.7 + margin) ** 2

// The western shore curves back south towards the existing golden sheep.
export const frostaWest = [
  [-764.76, 454.41], [-771, 454], [-781, 453], [-790, 462], [-794, 470],
  [-799, 480], [-805, 484], [-818, 485], [-826, 489], [-833, 496],
  [-843, 498], [-850, 498], [-851, 500], [-846, 505], [-841, 510], [-838, 512],
]

export function raiseTing(heights, index) {
  const [x, z] = ting
  const summit = heights[index(x,z)] + 1.62
  for (let a = -6; a <= 6; a += 2)
    for (let b = -6; b <= 6; b += 2) {
      const i = index(x+a,z+b)
      const t = Math.max(0, 1 - (a*a + b*b) / 49)
      heights[i] += (summit - heights[i]) * t * t
    }
}
