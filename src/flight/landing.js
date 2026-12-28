// Keep the last safe patch under the wing as a fallback over a lake or
// outside the map. The walking game's full collision checks apply here too.
export function landingTrack(canLand) {
  let last = null
  function follow({ x, z }) {
    if (canLand(x, z)) last = [x, z]
  }
  function land({ x, z, yaw }, type) {
    let point = canLand(x, z) ? [x, z] : null
    // Resolve small obstacles and shallow water locally before backtracking.
    for (let r = 0.45; !point && r <= 10; r += 0.45) {
      const samples = Math.ceil(8 * r)
      for (let i = 0; i < samples; i++) {
        const a = yaw + (i * 2 * Math.PI) / samples
        const px = x - Math.sin(a) * r,
          pz = z + Math.cos(a) * r
        if (canLand(px, pz)) {
          point = [px, pz]
          break
        }
      }
    }
    point ??= last
    const message = !point
      ? 'Tilbake på rampen. Ingen trygg landingsplass.'
      : type === 'outside'
        ? 'Du nådde kartgrensa og landet på trygg grunn.'
        : type === 'tree'
          ? 'Du landet i skogen. Turen fortsetter til fots.'
          : point[0] !== x || point[1] !== z
            ? 'Du landet på trygg grunn i nærheten.'
            : 'Du har landet. God tur videre!'
    return { point, yaw, message }
  }
  return { follow, land }
}
