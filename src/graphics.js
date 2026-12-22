// The canvas is CSS-sized. These limits only affect its internal 3D buffer.
const full = { level: 0, pixels: 1750000, ratio: 1.45, scale: 1, shadows: true, horizon: 137, limited: false }
// First reduce pixels alone, including on DPR 1 screens below the pixel cap.
// Keep the same buffer when turning shadows off, so the trial measures that change alone.
const levels = [
  full,
  { ...full, level: 1, pixels: 1350000, ratio: 1.15, scale: 0.88 },
  { ...full, level: 1, pixels: 1080000, ratio: 1, scale: 0.78 },
  { level: 2, pixels: 1080000, ratio: 1, scale: 0.78, shadows: false, horizon: 104, limited: true },
  { level: 3, pixels: 690000, ratio: 0.85, scale: 0.7, shadows: false, horizon: 83, limited: true },
]
export function resolution(profile, width, height, dpr) {
  return Math.min(dpr * (profile.scale ?? 1), profile.ratio, Math.sqrt(profile.pixels / (width * height)))
}
export function graphics(touch = false) {
  let auto = true,
    index = 0,
    slow = 0,
    fast = 0,
    trial = 0,
    locked = 0,
    previous = 0,
    probe = null,
    capped = false
  function restart() {
    slow = fast = 0
  }
  return {
    get current() {
      return levels[index]
    },
    get level() {
      return levels[index].level
    },
    select(mode) {
      auto = mode !== 'quality' && mode !== 'speed'
      index = mode === 'speed' ? levels.length - 1 : 0
      locked = trial = 0
      probe = null
      capped = false
      restart()
    },
    restart,
    // Count slow windows rather than reacting to a single frame or shader upload.
    // A failed upgrade sets a floor for this session to avoid repeated resizes.
    sample(fps) {
      if (!auto || !Number.isFinite(fps) || fps <= 0 || capped) return false
      if (probe) {
        probe.total += fps
        if (++probe.n < 2) return false
        // A frame cap (e.g. iOS Low Power Mode) won't respond to fewer pixels.
        const improved = probe.total / 2 >= probe.before + 2
        probe = null
        if (!improved) {
          index--
          capped = true
          return true
        }
        return false
      }
      slow = fps < (touch ? 45 : 49) ? slow + 1 : 0
      fast = fps >= 55 ? fast + 1 : 0
      if (slow >= 2 && index < levels.length - 1) {
        index = !touch && fps < 24 ? levels.length - 1 : index + 1
        if (trial) locked = index
        else if (touch) probe = { before: (previous + fps) / 2, total: 0, n: 0 }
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
      previous = fps
      return false
    },
  }
}

// At 60 Hz reuse one shadow map, at 30 Hz keep the walker's shadow in step.
// Skipping the whole pass also keeps the previous light matrix and map together.
export function shadowSchedule(map) {
  map.autoUpdate = false
  let drawn = false, x = Infinity, z = Infinity, trees, cabin, time = 0
  return (elapsed, pos, bag, daytime) => {
    const changed = trees !== bag.cut.length || cabin !== bag.cabin ||
      (pos[0] - x) ** 2 + (pos[1] - z) ** 2 > 1 || Math.abs(daytime - time) > .5
    drawn = map.enabled && (map.needsUpdate || changed || elapsed > 21 || !drawn)
    map.needsUpdate = drawn
    x = pos[0]
    z = pos[1]
    time = daytime
    trees = bag.cut.length
    cabin = bag.cabin
  }
}
