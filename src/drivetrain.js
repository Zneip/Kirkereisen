// Each movable part is identified by its position in the tray. A positive
// size is a pitch radius. A negative one is the span of a belt on two
// equal pulleys, mounted in front of the gears. No part owns a shaft.
export const span = (m, a, b) => Math.hypot(m.points[a][0] - m.points[b][0], m.points[a][1] - m.points[b][1])
export const meshTolerance = 2.5
export const beltTolerance = 9
export const beltReach = (m, i) => -m.parts[i] + beltTolerance
export const gearAt = (m, layout, a) => m.fixed[a] || m.parts[layout.find(p => p.length === 2 && p[1] === a)?.[0]]
export const hasBelt = (layout, a) => layout.some(([, b, c]) => c != null && (a === b || a === c))

// A layout is an array of [part, shaft] or [part, shaft, shaft] tuples.
// Only reject impossible attachments. Slack, clashes and poor gearing are
// real assembly mistakes, diagnosed by starting the motor.
export function mountError(m, layout, [part, a, b]) {
  if (!m.parts[part] || !m.points[a] || layout.some(p => p[0] === part)) return 'unavailable'
  if (m.parts[part] > 0) return gearAt(m, layout, a) || b != null ? 'occupied' : null
  if (a === b || !m.points[b] || !gearAt(m, layout, a) || !gearAt(m, layout, b)) return 'ends'
  if (hasBelt(layout, a) || hasBelt(layout, b)) return 'pulley'
  return span(m, a, b) > beltReach(m, part) ? 'short' : null
}

export function detach(layout, part) {
  const p = layout.find(row => row[0] === part)
  return layout.filter(([i, a, b]) => i !== part &&
    !(p?.length === 2 && b != null && (p[1] === a || p[1] === b)))
}

function crosses([, a, b], [, c, d], points) {
  const side = (i, j, k) => (points[j][0] - points[i][0]) * (points[k][1] - points[i][1])
    - (points[j][1] - points[i][1]) * (points[k][0] - points[i][0])
  return side(a,b,c) * side(a,b,d) < 0 && side(c,d,a) * side(c,d,b) < 0
}

export function runDrive(m, layout) {
  const radii = m.points.map((_, a) => gearAt(m, layout, a) || 0)
  const links = radii.map(() => [])
  const belts = [], faults = []
  function link(a, b, ratio) {
    links[a].push([b, ratio])
    links[b].push([a, 1 / ratio])
  }
  for (let a = 0; a < radii.length; a++) if (radii[a]) {
    for (let b = 0; b < a; b++) if (radii[b]) {
      const gap = span(m,a,b) - radii[a] - radii[b]
      if (gap < -meshTolerance) faults.push(['jam', a, b])
      else if (gap <= meshTolerance) link(a,b,-radii[a]/radii[b])
    }
  }
  for (const p of layout) if (p.length === 3) {
    const [i,a,b] = p
    if (span(m,a,b) < -m.parts[i] - beltTolerance) faults.push(['slip', a, b])
    else link(a,b,1)
    for (const other of belts) if (crosses(p, other, m.points)) faults.push(['cross', a, b, other[1], other[2]])
    belts.push(p)
  }
  const speed = radii.map(() => 0), queue = [0]
  speed[0] = 1
  for (const a of queue) for (const [b, ratio] of links[a]) {
    const rpm = speed[a] * ratio
    if (!speed[b]) {
      speed[b] = rpm
      queue.push(b)
    } else if (Math.abs(speed[b] - rpm) > 1e-6) faults.push(['lock', a, b])
  }
  const result = (status, ...pins) => ({ status, pins, speed, links, radii })
  const fault = faults.find(f => f[0] !== 'slip' && f.slice(1).some(a => speed[a])) || faults[0]
  if (fault) return result(...fault)
  for (const [i, goal] of m.targets.entries()) {
    const a = i + 1
    if (!speed[a]) return result('gap', a)
    if (speed[a] * goal < 0) return result('reverse', a)
    if (m.governor && Math.abs(speed[a] - goal) > 1e-6)
      return result(Math.abs(speed[a]) > Math.abs(goal) ? 'fast' : 'slow', a)
  }
  // A loose wheel, a redundant loop or a blind branch is unsafe to leave
  // in the machine. The final transmission must only drive the load(s).
  for (let i = m.fixed.length; i < radii.length; i++)
    if (radii[i] && (!speed[i] || links[i].length < 2)) return result('spare', i)
  if (links.reduce((n, row) => n + row.length, 0) !== 2 * (queue.length - 1)) return result('loop')
  return result('ok')
}

// Enumerate simple paths from motor to first output, then, if needed,
// the branch from that path to the second roller. Every minimal working
// tree has this form. Test the entire assembly including incidental meshes.
export function solutions(m, limit = 2, diagnostics, budget = Infinity) {
  const out = [], seen = new Set()
  const n = m.points.length, radii = m.points.map((_,i) => m.fixed[i] || 0)
  const used = new Set(), visited = new Set([0]), pulleys = new Set(), path = []
  function candidates(positive) {
    const unique = new Set(), list = []
    for (const [i,r] of m.parts.entries()) {
      if ((r > 0) !== positive || used.has(i) || unique.has(r)) continue
      unique.add(r)
      list.push(i)
    }
    return list
  }
  function check() {
    const key = path.map(([i,a,b]) => m.parts[i] + ':' +
      (b == null ? a : Math.min(a,b) + '-' + Math.max(a,b))).sort().join(',')
    if (seen.has(key)) return
    seen.add(key)
    const test = runDrive(m,path)
    diagnostics?.add(test.status)
    if (test.status === 'ok') out.push(path.slice())
  }
  function walk(a, target) {
    if (--budget < 0) throw new RangeError('Search limit')
    if (out.length >= limit) return
    if (a === target) {
      if (target === 1 && m.targets.length === 2 && !visited.has(2)) {
        for (const i of [...visited]) walk(i, 2)
      } else check()
      return
    }
    for (let b = 1; b < n; b++) {
      if (visited.has(b)) continue
      const d = span(m,a,b)
      const belt = pulleys.has(a) ? [] : candidates(false).filter(i => Math.abs(d + m.parts[i]) <= beltTolerance)
      const fixed = m.fixed[b]
      for (const i of fixed ? [-1] : candidates(true)) {
        const r = fixed || m.parts[i]
        const gap = d - r - radii[a]
        if (gap < -meshTolerance || (gap > meshTolerance && !belt.length)) continue
        if (radii.some((s,j) => j !== b && s && span(m,b,j) < r + s - meshTolerance)) continue
        if (!fixed) {
          radii[b] = r
          used.add(i)
          path.push([i,b])
        }
        visited.add(b)
        if (gap <= meshTolerance) walk(b, target)
        else for (const k of belt) {
          path.push([k,a,b])
          used.add(k)
          pulleys.add(a)
          pulleys.add(b)
          walk(b, target)
          pulleys.delete(b)
          pulleys.delete(a)
          used.delete(k)
          path.pop()
        }
        visited.delete(b)
        if (!fixed) {
          path.pop()
          used.delete(i)
          radii[b] = 0
        }
      }
    }
  }
  walk(0,1)
  return out
}
