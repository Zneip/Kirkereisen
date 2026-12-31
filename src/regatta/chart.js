import { base, harbors, knownPort } from './harbors.js'
import { chartBox, distanceTo, nearbyPier, navigatorFor, navigatorTo, seaChart } from './cruise.js'
import { course, wrap } from './race.js'

const heading = b => 'translate(' + b.x + ' ' + b.z + ') rotate(' + (b.angle * 180 / Math.PI) + ')'
const path = points => points.length ? 'M' + points.map(p => p.join(' ')).join('L') : ''
export const progress = visited => visited.length + '/' + (harbors.length - 1)
const start = { name: 'Regattastart', point: course[0] }
// Offset the pennant into open water so both nearby island pins stay tappable.
const startMark = large => '<g data-start transform="translate(' + start.point.join(' ') + ') scale(' +
  (large ? 1 : 0.35) + ')"><path d="M0 0L26 60V8" fill="none" stroke="#082d43" stroke-width="6"/>' +
  '<circle r="10" fill="#ffda5c" stroke="#082d43" stroke-width="4"/>' +
  '<path fill="#ffda5c" stroke="#082d43" stroke-width="4" d="M26 8H90L77 28L90 48H26Z"/></g>'

// North is up on both charts. The inset follows the yacht, the full chart pauses the trip.
export function chart($, origin, visited, resume, toStart = false) {
  const { terrain } = seaChart()
  const mini = $('sailLocalMap'), full = $('sailSeaMap')
  const paper = ['#9ac581', '#8ddad7', '#288aae'].map((fill, i) =>
    '<path shape-rendering="crispEdges" fill="' + fill + '" d="' + terrain[i] + '"/>').join('')
  const symbols = large => harbors.map((p, i) => {
    const known = knownPort(p, visited)
    const fill = known ? '#104c49' : '#ffce50'
    return '<g transform="translate(' + p.berth.join(' ') + ')">' +
      '<circle r="' + (large ? 27 : 9) + '" fill="' + fill + '" stroke="#fffae5" stroke-width="3"/>' +
      (large ? '<text y="12" text-anchor="middle" font-size="36" font-weight="900" fill="' +
        (known ? '#fff' : '#123247') + '">' + (i + 1) + '</text>' : '') + '</g>'
  }).join('')
  $('sailLocalCoast').innerHTML = paper + symbols(false) + startMark(false)
  $('sailSeaCoast').innerHTML = paper
  $('sailSeaPins').innerHTML = symbols(true) + startMark(true)
  full.setAttribute('viewBox', chartBox)
  $('sailDiscoveries').textContent = progress(visited) + ' oppdaget'
  $('sailFreeCount').textContent = progress(visited)
  let goal, guide, last, route = [], departed = false
  function setGoal(p) {
    goal = p
    guide = p === start ? navigatorTo(start.point) : p && navigatorFor(p)
    last = null
    route = []
  }
  if (toStart) setGoal(start)
  function choose(p) {
    setGoal(p)
    resume()
  }
  $('sailClearCourse').onclick = () => choose(null)
  $('sailRaceCourse').onclick = () => choose(start)
  full.onclick = e => {
    if (e.target.closest('[data-start]')) return choose(start)
    const transform = full.getScreenCTM()
    if (!transform) return
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(transform.inverse())
    let nearest, best = 22 / transform.a
    for (const p of harbors) {
      const d = Math.hypot(x - p.berth[0], y - p.berth[1])
      if (d < best) {
        nearest = p
        best = d
      }
    }
    if (nearest) choose(nearest)
  }
  function open(b) {
    $('sailSeaBoat').setAttribute('transform', heading(b))
    $('sailSeaRoute').setAttribute('d', path([[b.x, b.z], ...route]))
    $('sailClearCourse').hidden = !goal
    $('sailRaceCourse').setAttribute('aria-pressed', String(goal === start))
    $('sailMapHint').textContent = goal === start
      ? 'Følg pila til flaggene. Velg en brygge for å avbryte.'
      : 'Velg en brygge eller seil til regattastart.'
    $('sailPorts').replaceChildren(...harbors.map((p, i) => {
      const btn = document.createElement('button')
      const known = knownPort(p, visited)
      btn.setAttribute('aria-pressed', String(goal === p))
      btn.setAttribute('data-known', String(known))
      btn.innerHTML = '<b>' + (i + 1) + '</b><span>' + p.name + '<small>' +
        (p === base ? 'Brygge' : known ? 'Besøkt' : 'Ny') + ' · ' + Math.round(distanceTo(b, p.berth)) +
        ' m</small></span>'
      btn.onclick = () => choose(p)
      return btn
    }))
    $('sailMapClose').focus()
  }
  function destination(b) {
    const pier = nearbyPier(b)
    if (pier !== origin) departed = true
    return goal !== start && (departed || b.grounded) ? pier : null
  }
  function hud(b, look) {
    const pier = destination(b)
    if (guide && (!last || distanceTo(b, last) > 5 || (route.length > 1 && distanceTo(b, route[0]) < 3))) {
      last = [b.x, b.z]
      route = guide(b)
      if (route.length > 1 && distanceTo(b, route[0]) < 2) route.shift()
    }
    const target = route[0]
    const delta = target ? wrap(Math.atan2(target[1] - b.z, target[0] - b.x) - b.angle - look) : 0
    mini.setAttribute('viewBox', [b.x - 127, b.z - 88, 254, 176].join(' '))
    $('sailLocalBoat').setAttribute('transform', heading(b))
    $('sailLocalRoute').setAttribute('d', path([[b.x, b.z], ...route]))
    $('sailHeading').hidden = !!pier
    $('sailLand').hidden = !pier
    if (pier) {
      $('sailPierName').textContent = pier.name + (knownPort(pier, visited) ? '' : ' · Ny brygge')
    } else {
      $('sailArrow').style.display = target ? '' : 'none'
      $('sailArrow').style.transform = 'rotate(' + delta + 'rad)'
      $('sailTarget').textContent = goal?.name ?? 'Fri seiling'
      $('sailRange').textContent = !goal ? 'Velg mål' : !target ? 'Søk åpent vann' :
        goal === start ? Math.round(distanceTo(b, start.point)) + ' m · Ytterøy' :
          Math.round(distanceTo(b, goal.berth)) + ' m · Bytt mål'
    }
    return pier
  }
  return { open, hud, destination, get toStart() { return goal === start } }
}
