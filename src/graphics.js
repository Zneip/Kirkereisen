// The canvas is CSS-sized. These limits only affect its internal 3D buffer.
const levels = [
  { pixels: 1750000, ratio: 1.45, shadows: true, horizon: 137, limited: false },
  { pixels: 1350000, ratio: 1.15, shadows: true, horizon: 121, limited: false },
  { pixels: 1080000, ratio: 1, shadows: false, horizon: 104, limited: true },
  { pixels: 690000, ratio: 0.85, shadows: false, horizon: 83, limited: true },
]
export function resolution(profile, width, height, dpr) {
  return Math.min(dpr, profile.ratio, Math.sqrt(profile.pixels / (width * height)))
}
export function graphics(touch = false) {
  let auto = true,
    index = 0,
    slow = 0,
    fast = 0,
    trial = 0,
    locked = 0
  function restart() {
    slow = fast = 0
  }
  return {
    get current() {
      return levels[index]
    },
    select(mode) {
      auto = mode !== 'quality' && mode !== 'speed'
      index = mode === 'speed' ? 2 : 0
      locked = trial = 0
      restart()
    },
    restart,
    // Count slow windows rather than reacting to a single frame or shader upload.
    // A failed upgrade sets a floor for this session to avoid repeated resizes.
    sample(fps) {
      if (!auto || fps <= 0) return false
      slow = fps < (touch ? 25 : 49) ? slow + 1 : 0
      fast = fps >= 55 ? fast + 1 : 0
      if (slow >= 2 && index < levels.length - 1) {
        index = touch || fps < 24 ? 3 : index + 1
        if (trial) locked = index
        trial = 0
        restart()
        return true
      }
      if (fast >= 9 && index > locked) {
        index--
        trial = 4
        restart()
        return true
      }
      if (trial) trial--
      return false
    },
  }
}
