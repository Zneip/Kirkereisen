// Endpoints are independent of the church, factory and summit visit radii.
// Angle is measured along the stripe in the x,z plane.
function line(name, x, z, angle) {
  return { name, point: [x, z], u: Math.cos(angle), v: Math.sin(angle) }
}

export const mountainLine = line('Hermannssnasa', 614, 350, 2.76)
export const courses = [
  { id: 'runstiklestad', ends: [line('Stiklestad', 314.31, -120.13, 1.558), line('Okkenhaug', 203.1, 52.11, 1.374)] },
  { id: 'runtautra', ends: [line('Tautra', -870.79, 417.98, 1.57), line('Vera', 1295.67, -97.25, 0)] },
  { id: 'runstokkvola', ends: [line('Stokkvola', -296.51, 416.63, 1.811), mountainLine] },
  { id: 'runskog', ends: [line('Norske Skog', -173.74, 98.82, 0.359), line('Aker', 206.54, -115.25, 1.571)] },
  { id: 'runalstadhaug', ends: [line('Alstadhaug', -96.69, 76.69, -2.356), line('Logtun', -749.63, 444.07, 1.278)] },
]
export const runFields = courses.map(c => c.id)
export const lines = courses.flatMap(c => c.ends)

export function startTarget(end) {
  return { custom: true, startLine: end.name, name: 'Start · ' + end.name, x: end.point[0], z: end.point[1], radius: 2 }
}

const two = n => String(n).padStart(2, '0')
export function runTime(cs) {
  return Math.floor(cs / 6000) + ':' + two(Math.floor(cs / 100) % 60) + ',' + two(cs % 100)
}

// Store hundredths. A missing field means the course has never been completed.
// Allow for the whole width of both lines and the fastest fruit/rest boost.
export function validTime(course, cs) {
  const [a, b] = course.ends.map(e => e.point)
  const minimum = (Math.hypot(a[0] - b[0], a[1] - b[1]) - 5) * 100 / (6.9 * 1.5)
  return Number.isSafeInteger(cs) && cs >= Math.floor(minimum) && cs <= 8640000
}
export function bestRuns(...records) {
  const result = {}
  for (const c of courses)
    for (const r of records)
      if (validTime(c, r?.[c.id]) && (!result[c.id] || r[c.id] < result[c.id])) result[c.id] = r[c.id]
  return result
}

export const halfWidth = 1.8
export const halfDepth = 0.24
// Intersect the movement segment with the painted stripe, including frames
// that skip across the entire stripe. Interpolate time within that frame.
export function crossing(end, from, to) {
  const [x, z] = end.point, { u, v } = end
  const dx = from[0] - x, dz = from[1] - z
  const mx = to[0] - from[0], mz = to[1] - from[1]
  let enter = 0, leave = 1
  function clip(start, delta, extent) {
    if (Math.abs(delta) < 1e-9) return Math.abs(start) <= extent
    const a = (-extent - start) / delta, b = (extent - start) / delta
    enter = Math.max(enter, Math.min(a, b))
    leave = Math.min(leave, Math.max(a, b))
    return enter <= leave
  }
  return clip(dx*u + dz*v, mx*u + mz*v, halfWidth + 0.12) &&
    clip(dz*u - dx*v, mz*u - mx*v, halfDepth) ? enter : null
}

export function stopwatch(start, pos, ms) {
  const course = courses.find(c => c.ends.includes(start))
  const finish = course.ends.find(e => e !== start)
  let since = crossing(start, pos, pos) === null ? null : ms
  let previous = [...pos], last = ms
  return {
    course, start, finish,
    get target() { return since === null ? start : finish },
    advance(pos, ms, maxStep) {
      if (Math.hypot(pos[0] - previous[0], pos[1] - previous[1]) > maxStep + 0.001)
        return { cancelled: true }
      const t = crossing(this.target, previous, pos)
      const at = last + (ms - last) * t
      const done = since !== null && t !== null
      if (since === null && t !== null) since = at
      previous[0] = pos[0]
      previous[1] = pos[1]
      last = ms
      const time = since === null ? 0 : Math.round(((done ? at : ms) - since) / 10)
      return { done, time, cancelled: time > 8640000 || (done && !validTime(course, time)) }
    },
  }
}
