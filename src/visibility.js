// Distances in world units. A longer horizon also needs distant scenery,
// but extending flower, sign and shadow ranges adds cost without improving it.
const ground = {
  normal: { near: 32, far: 137, solid: 104, fixed: 165 },
  long: { near: 48, far: 210, solid: 155, fixed: 238 },
  wide: { near: 64, far: 280, solid: 206, fixed: 308 },
}
const sky = {
  normal: { near: 46, far: 284, solid: 104, fixed: 165 },
  long: { near: 70, far: 360, solid: 170, fixed: 260 },
  wide: { near: 94, far: 440, solid: 230, fixed: 330 },
}

export function visibility(mode, profile, flying = false) {
  const options = flying ? sky : ground
  if (profile?.limited) return { ...ground.normal, far: profile.horizon, solid: 55 }
  return mode === 'wide' || mode === 'long' ? options[mode] : options.normal
}

// This device preference is shared by the two previews on the same origin.
// Never put a GPU setting in a player save or a course record.
export function bindVisibility(control, update) {
  const key = 'kirkereisen.sikt.v1'
  let value
  try {
    value = localStorage.getItem(key)
  } catch {}
  control.value = value === 'long' || value === 'wide' ? value : 'normal'
  control.onchange = () => {
    try {
      localStorage.setItem(key, control.value)
    } catch {}
    update()
  }
}
