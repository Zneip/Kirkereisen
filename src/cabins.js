// The dot in the Hovatnet map view is at approximately (-162, 458.9).
// Move one unit inland from the western shore to leave a passage by the wall.
export const cabins = [
  ['Hovhytta', -160.65, 458.55, 1, 1],
  ['Raudbu', 1355, -60, -1, 1],
  ['Seterbu', 1328, -9, -1, 0.94],
  ['Raudbu', 1200, 139, -1, 0.87],
  ['Seterbu', 1132, 259, 1, 1.04],
  ['Raudbu', 1086, 319, -1, 0.97],
  ['Seterbu', 522, 267, 1, 0.91],
  ['Seterbu', 171, 248, 1, 1],
]

export function cabinWall(x, z, margin = 0.2) {
  for (const [model, a, b, face, scale] of cabins) {
    if (Math.abs(x - a) > 4 + margin || Math.abs(z - b) > 3 + margin) continue
    const front = (z - b) * face
    const special = model === 'Hovhytta'
    if (
      Math.abs(x - a) < (special ? 3.18 : 2.4) * scale + margin &&
      front > -1.6 * scale - margin &&
      front < (special ? 2.78 : 2.16) * scale + margin
    ) return true
  }
  return false
}

export function buildCabins(library, separate, ground) {
  for (const [model, x, z, face, scale] of cabins) {
    const group = separate(x, z, ground(x, z) + (model === 'Hovhytta' ? 0 : 0.16))
    const house = library.getObjectByName(model).clone()
    if (face < 0) house.rotation.y = Math.PI
    house.scale.setScalar(scale)
    group.add(house)
  }
}
