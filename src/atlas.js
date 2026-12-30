import { farms } from './farms.js'
import { openPage } from './guide.js'
import { shops } from './market.js'
import { jamtland, toSpring } from './sul.js'
import { peaks, summitTarget } from './landmarks.js'
import { destinations as sites, terrain, piers, islandAt, ground, zone, water } from './world.js'
import { terrainMap } from './journey.js'
import { ting, tingTarget } from './frosta.js'
import { base, harbors, knownPort, portTarget } from './regatta/harbors.js'

const $ = (id) => document.getElementById(id)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const displayName = (s) => s.poi || sites.indexOf(s) + 1
const markerClass = (s, found) => (found.has(s.id) ? 'visited' : s.poi ? 'extra' : '')
const status = (s, found) => (found.has(s.id) ? 'Besøkt' : 'Ikke besøkt') +
  (s.id === 'vuku' ? ' · Kajakk ved brua' : s.id === 'ytteroy' ? ' · Fri seiling og regatta vest for ferjekaia' : '')
const middle = (group) =>
  group.reduce((p, s) => [p[0] + s.x / group.length, p[1] + s.z / group.length], [0, 0])
const gap = ([x, z], [u, v]) => Math.hypot(x - u, z - v)
const place = (el, [x, y]) => {
  el.style.left = x + 'px'
  el.style.top = y + 'px'
}

// Merge the nearest overlapping touch targets first. A group tap always magnifies its members.
export function clusters(scale) {
  const groups = sites.map((s) => [s])
  while (true) {
    let pair,
      limit = 48 / scale
    const centers = groups.map(middle)
    for (let i = 0; i < centers.length; i++)
      for (let j = i + 1; j < centers.length; j++) {
        const d = gap(centers[i], centers[j])
        if (d < limit) {
          pair = [i, j]
          limit = d
        }
      }
    if (!pair) return groups
    groups[pair[0]].push(...groups.splice(pair[1], 1)[0])
  }
}

// Keep the six stores independently tappable even at the lowest zoom. Only
// the symbol moves. The leader, route and distance always refer to the door.
export function shopPositions(points, centers, right, height, creditWidth = 0, creditHeight = 0) {
  const occupied = centers.slice()
  return points.map(([x, y], index) => {
    if (x < 0 || x > right + 65 || y < 0 || y > height) return null
    let best = null,
      score = Infinity
    const consider = (a, b) => {
      if (a < 23 || b < 23 || a > right - 23 || b > height - 23) return
      if (a < creditWidth + 20 && b > height - creditHeight - 20) return
      const penalty = (a - x) ** 2 + (b - y) ** 2
      if (
        penalty >= score - 1e-6 ||
        occupied.some(([cx, cy]) => (a - cx) ** 2 + (b - cy) ** 2 < 46 ** 2)
      )
        return
      score = penalty
      best = [a, b]
    }
    consider(x, y)
    // Bias fish to the right and rings to the left at street scale.
    const direction = shops[index]?.smith ? -1 : 1
    for (let r = 5; !best && r <= 140; r += 5) {
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12
        consider(x + direction * Math.cos(a) * r, y + Math.sin(a) * r)
      }
    }
    if (best) occupied.push(best)
    return best
  })
}
export function mapView() {
  let w = 0,
    h = 0,
    ox = 0,
    oy = 0,
    fit = 1,
    k = 1,
    x = 0,
    z = 0
  function constrain() {
    const mx = Math.min(180, w * 0.27) / k,
      my = Math.min(125, h * 0.26) / k
    x = clamp(x, terrain.x0 + mx, terrain.x0 + 2 * (terrain.w - 1) - mx)
    z = clamp(z, terrain.z0 + my, terrain.z0 + 2 * (terrain.h - 1) - my)
  }
  function reset() {
    k = fit
    x = 222
    z = 123
  }
  function zoom(factor, from = [ox, oy], to = from) {
    const next = clamp(k * factor, fit, 6)
    x += (from[0] - ox) / k - (to[0] - ox) / next
    z += (from[1] - oy) / k - (to[1] - oy) / next
    k = next
    constrain()
  }
  return {
    resize(width, height, left = 10, right = 60) {
      if (!width || !height) return
      const fitted = k === fit
      w = width
      h = height
      ox = (w + left - right) / 2
      oy = h / 2 - 5
      fit = Math.max(0.03, Math.min((w - left - right - 50) / 2200, (h - 60) / 620))
      if (fitted || k < fit) reset()
      else constrain()
    },
    reset,
    zoom,
    center([a, b], scale) {
      x = a
      z = b
      k = clamp(scale, fit, 6)
      constrain()
    },
    screen: ([a, b]) => [ox + (a - x) * k, oy + (b - z) * k],
    world: ([a, b]) => [x + (a - ox) / k, z + (b - oy) / k],
    get viewBox() {
      return [x - ox / k, z - oy / k, w / k, h / k].join(' ')
    },
    get scale() {
      return k
    },
    get atMin() {
      return k <= fit + 0.000001
    },
    get atMax() {
      return k >= 6
    },
  }
}

export function mapGesture(el, view, paint, onPoint) {
  const fingers = new Map()
  let origin,
    dragged = false
  const coords = (e) => {
    const rect = el.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  const center = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || fingers.size >= 2) return
    const p = coords(e)
    if (!fingers.size) {
      origin = p
      dragged = false
    } else dragged = true
    fingers.set(e.pointerId, p)
    // On a pinch the marker under either finger can become a new group.
    // Transfer both captures to the fixed map before replacing any buttons.
    if (fingers.size === 2) for (const id of fingers.keys()) el.setPointerCapture(id)
    else e.target.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return
    const old = fingers.get(e.pointerId),
      p = coords(e)
    if (!dragged && gap(origin, p) < 6) return
    dragged = true
    fingers.set(e.pointerId, p)
    if (fingers.size === 1) view.zoom(1, old, p)
    else {
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1]
      view.zoom(
        Math.max(5, gap(other, p)) / Math.max(5, gap(other, old)),
        center(old, other),
        center(p, other),
      )
    }
    paint()
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(name, (e) => {
      if (name === 'lostpointercapture' && e.target !== el && el.hasPointerCapture(e.pointerId)) return
      fingers.delete(e.pointerId)
    })
  el.addEventListener(
    'click',
    (e) => {
      if (dragged && (e.detail || e.pointerType)) {
        e.preventDefault()
        e.stopPropagation()
      } else if (e.target === el) onPoint?.(view.world(coords(e)))
    },
    true,
  )
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      view.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -260, 260) * 0.0035), coords(e))
      paint()
    },
    { passive: false },
  )
  for (const key of ['gesturestart', 'gesturechange', 'gestureend', 'touchmove'])
    el.addEventListener(key, (e) => e.preventDefault(), { passive: false })
  return () => {
    fingers.clear()
    dragged = false
  }
}

export function targetFor(s, pos) {
  const island = islandAt(pos)
  if (island !== islandAt([s.x, s.z]))
    return { point: piers[Number(island)], label: island ? 'Ferje til Levanger' : 'Ferje til Ytterøy' }
  return { point: [s.x, s.z], label: s.name }
}

export function distanceText(point, pos) {
  const metres = Math.round(gap(point, pos) * 40)
  return metres < 1000 ? metres + ' m' : (metres / 1000).toFixed(1).replace('.', ',') + ' km'
}

function pointInfo({ x, z }, pos) {
  const kind = zone(x, z)
  const distance = distanceText([x, z], pos)
  if (kind === 4) return 'Utenfor spillområdet · ' + distance
  return water(kind) ? 'På vannet · ' + distance : distance + ' i luftlinje'
}

// Coordinates are relative to the map, including when the marker follows a pan.
// Leave a clear strip for the zoom buttons and keep the card out of the safe insets.
export function popupPosition([x, y], width, height, bounds, marker = 'site') {
  const { left, top, right, bottom } = bounds
  const spaceAbove = marker === 'pin' ? 46 : marker === 'inverted' ? 13 : 30
  const spaceBelow = marker === 'pin' ? 13 : marker === 'inverted' ? 46 : 30
  const roomAbove = y - top - spaceAbove
  const roomBelow = bottom - y - spaceBelow
  const limit = (n, min, max) => clamp(n, min, Math.max(min, max))
  const centered = limit(x - width / 2, left, right - width)
  // On short landscape displays there may be more room beside the marker.
  const onLeft = x - left >= width + 30
  const onRight = right - x >= width + 30
  if ((onLeft || onRight) &&
      (Math.max(roomAbove, roomBelow) < height || x < left + 14 || x > right - 14)) {
    const side = onLeft && (!onRight || x > (left + right) / 2) ? 'left' : 'right'
    const u = side === 'left' ? x - width - 30 : x + 30
    const v = limit(y - height / 2, top, bottom - height)
    return { side, x: limit(u, left, right - width), y: v, tip: clamp(y - v, 18, height - 18) }
  }
  const above = roomAbove >= roomBelow
  const v = above ? y - height - spaceAbove : y + spaceBelow
  return {
    side: above ? 'above' : 'below',
    x: centered,
    y: limit(v, top, bottom - height),
    tip: clamp(x - centered, 18, width - 18),
  }
}

export function atlas({ openMap, found, pos, fields, choose, visit, onClose, cabin = () => null, ports = () => [], travelBlocked = () => false }) {
  const dialog = $('journal'),
    map = $('map'),
    choice = $('choice'),
    jump = $('jump'),
    view = mapView()
  let selected = null,
    onFerry = false,
    toolsLeft = 0,
    safeLeft = 0,
    filter = 'showAll',
    pins = [],
    lastKey = '',
    svg,
    reading = false
  const nameFor = (s) =>
    s.id === 'kapell'
      ? 'Kapellet'
      : s.name.replace(/ (kirke|kapell|klosterruin)$/, '').replace(/^Klokketårnet (på|ved) /, '')
  function highlight(s) {
    selected = s
    choice.hidden = !s
    $('mapKey').open = false
    const visited = !!s && (s.cabin || (!s.custom && found.has(s.id)))
    const blocked = visited && travelBlocked(s)
    jump.hidden = jump.disabled = !visited || onFerry || !!blocked
    if (!s) return
    $('title').textContent = s.name
    if (blocked) $('status').textContent = blocked
    else if (s.cabin) $('status').textContent = 'Hytta mi · ' + pointInfo(s, pos)
    else if (s.pier) $('status').textContent = 'Seil videre · ' + distanceText([s.x, s.z], pos)
    else if (s.custom) $('status').textContent = pointInfo(s, pos)
    else
      $('status').textContent =
        status(s, found) + ' · ' + Math.round(s.moh ?? ground(s.x, s.z) * 18) + ' moh.'
    jump.title = jump.hidden ? '' : 'Reis tilbake til ' + s.name
  }
  function select(s, center) {
    highlight(s)
    if (center) view.center([s.x, s.z], 3)
    paint()
    if (s) $('choose').focus({ preventScroll: true })
  }
  function groupButton(group) {
    const first = group[0],
      multi = group.length > 1
    const button = document.createElement('button'),
      name = document.createElement('span')
    button.className = 'pin ' + (multi ? 'group' : markerClass(first, found))
    button.setAttribute(
      'aria-label',
      multi
        ? 'Zoom inn på ' + group.map((s) => s.name).join(', ')
        : first.name + ' · ' + status(first, found),
    )
    button.innerHTML = '<b>' + (multi ? '+' + group.length : displayName(first)) + '</b>'
    const label = group.find((s) => !s.poi) || first
    name.textContent =
      multi && group.some((s) => s.id === 'frosta') && group.some((s) => s.id === 'tautra-ruin')
        ? 'Frosta / Tautra'
        : nameFor(label)
    button.onclick = () => {
      if (multi) {
        let closest = Infinity
        group.forEach((a, i) =>
          group.slice(i + 1).forEach((b) => {
            closest = Math.min(closest, gap([a.x, a.z], [b.x, b.z]))
          }),
        )
        view.center(middle(group), Math.max(view.scale * 2.4, Math.min(54 / closest, view.scale * 4)))
        highlight(null)
        resize()
      } else select(first, false)
    }
    return { button, name, group, p: middle(group) }
  }
  function storePin(shop) {
    const button = document.createElement('button'),
      name = document.createElement('span'),
      line = document.createElement('i')
    const symbol = shop.cabin ? 'cabin' : shop.smith ? 'ring' : 'cod'
    button.className = 'pin store ' + symbol
    button.setAttribute('aria-label', shop.name)
    button.title = shop.name
    button.innerHTML =
      '<b><svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><use href="#map-' +
      symbol +
      '"/></svg></b>'
    name.textContent = shop.title
    line.className = 'doorLine'
    button.onclick = () => select(shop, false)
    return { button, name, group: [shop], p: [shop.x, shop.z], line }
  }
  let shopPins = shops.map(storePin)
  const landmarks = peaks.map((p) => {
    const { point, name, moh } = p
    const text = '▲ ' + name + ' · ' + moh + ' m',
      scale = 0.54
    const el = document.createElement('button')
    el.textContent = text
    el.className = 'landmark'
    el.onclick = () => select(summitTarget(p), false)
    return { point, scale, el }
  })
  for (const [name, point] of [['Tinghaugen', ting], ['Olskjelda i Sul', toSpring[1]], ['Sandvika', jamtland[96]], ['Svenskegrensa', jamtland.at(-1)], ['Skardstjønna', [-536,241]]]) {
    const el = document.createElement('button')
    el.textContent = name
    el.className = 'landmark'
    el.onclick = () => select(point === ting ? tingTarget : { custom: true, name, x: point[0], z: point[1], radius: 2.5 }, false)
    landmarks.push({ point, scale: name === 'Skardstjønna' ? 1.4 : 0.36, el })
  }
  for (const { id, name, at } of farms) {
    const point = fields?.[id]?.spot ?? at
    const el = document.createElement('button')
    el.textContent = 'Traktor · ' + name
    el.className = 'landmark farmPin'
    el.onclick = () => select({ custom: true, name, x: point[0], z: point[1], radius: 2.5 }, false)
    landmarks.push({ point, scale: 1.28, el })
  }
  for (const port of harbors) {
    const el = document.createElement('button')
    el.textContent = port === base ? 'Seiling · Ytterøy' : 'Brygge · ' + port.name
    el.className = 'landmark pierPin'
    el.onclick = () => select(portTarget(port), false)
    landmarks.push({ point: port.berth, scale: 1.35, el, port })
  }
  function placeChoice([x, y], w, h, credit) {
    // Panning past the marker hides its actions until the marker reappears.
    choice.hidden = x < 0 || x > w || y < 0 || y > h
    if (choice.hidden) return
    const width = choice.offsetWidth
    const height = choice.offsetHeight
    const pin = selected.custom && !selected.town && !selected.cabin
    const bounds = {
      left: safeLeft,
      right: toolsLeft - 8,
      top: 7,
      bottom: h - credit.offsetHeight - 5,
    }
    const card = popupPosition([x, y], width, height, bounds, pin ? (y < 36 ? 'inverted' : 'pin') : 'site')
    choice.className = 'popup ' + card.side
    place(choice, [card.x, card.y])
    const vertical = card.side === 'above' || card.side === 'below'
    $('tip').style.left = vertical ? card.tip + 'px' : ''
    $('tip').style.top = vertical ? '' : card.tip + 'px'
  }
  function paint() {
    if (reading || !dialog.open || !svg) return
    svg.setAttribute('viewBox', view.viewBox)
    $('plus').disabled = view.atMax
    $('minus').disabled = view.atMin
    const groups = clusters(view.scale)
    const key = groups.map((g) => g.map((s) => s.id).join('+')).join('/')
    if (key !== lastKey) {
      lastKey = key
      pins = [...groups.map(groupButton), ...shopPins]
      $('pins').replaceChildren(...shopPins.map((p) => p.line), ...pins.map((p) => p.button))
      $('labels').replaceChildren(...pins.map((p) => p.name), ...landmarks.map((l) => l.el))
    }
    const cursor = view.screen(pos)
    const centers = pins.map((p) => view.screen(p.p))
    const credit = $('credit')
    const height = map.clientHeight,
      widthPx = map.clientWidth
    const doors = centers.splice(groups.length)
    const centersForShops = shopPositions(
      doors,
      centers,
      toolsLeft - 4,
      height,
      credit.offsetWidth,
      credit.offsetHeight,
    )
    shopPins.forEach(({ button, line, name }, i) => {
      const point = centersForShops[i]
      const door = doors[i]
      centers.push(point || door)
      button.hidden = !point
      if (!point) name.hidden = true
      line.hidden = !point || gap(door, point) < 18
      if (!line.hidden) {
        place(line, door)
        line.style.width = gap(door, point) + 'px'
        line.style.transform = 'rotate(' + Math.atan2(point[1] - door[1], point[0] - door[0]) + 'rad)'
      }
    })
    // Show the player on the rim of a close marker, never over the number.
    const withPlayer = centers.find((c) => gap(c, cursor) < 25)
    if (withPlayer) {
      const angle = Math.atan2(cursor[1] - withPlayer[1], cursor[0] - withPlayer[0])
      cursor[0] = withPlayer[0] + Math.cos(angle) * 25
      cursor[1] = withPlayer[1] + Math.sin(angle) * 25
    }
    place($('here'), cursor)
    const boxes = centers.map(([x, y]) => [x - 20, y - 20, x + 20, y + 20])
    boxes.push([cursor[0] - 8, cursor[1] - 8, cursor[0] + 8, cursor[1] + 8])
    boxes.push([0, map.clientHeight - credit.offsetHeight, credit.offsetWidth, map.clientHeight])
    const waypoint = $('waypoint')
    waypoint.hidden = !selected?.custom || !!selected?.town || !!selected?.cabin
    if (selected) {
      const index = pins.findIndex(({ group }) => group.includes(selected))
      const anchor = index < 0 ? view.screen([selected.x, selected.z]) : centers[index]
      if (!waypoint.hidden) {
        place(waypoint, anchor)
        const [x, y] = anchor
        waypoint.className = y < 36 ? 'inverted' : ''
        const top = y < 36 ? y : y - 36
        boxes.push([x - 16, top, x + 16, top + 36])
      }
      placeChoice(anchor, widthPx, height, credit)
    }
    pins.forEach(({ button, name, group, line }, i) => {
      if (button.hidden) return
      const [x, y] = centers[i]
      place(button, [x, y])
      button.setAttribute('aria-pressed', String(group.includes(selected)))
      if (line && view.scale < 1.35) {
        name.hidden = true
        return
      }
      const width = 12 + name.textContent.length * (height < 330 ? 6.8 : 7.9)
      const labelX = clamp(x, width / 2 + 4, widthPx - width / 2 - 4)
      const position = [
        [labelX, y + 20],
        [labelX, y - 38],
        [x - 23 - width / 2, y - 9],
        [x + 23 + width / 2, y - 9],
      ].find(
        ([cx, t]) =>
          x >= 0 &&
          x <= widthPx &&
          cx > width / 2 &&
          cx + width / 2 < widthPx &&
          t > 1 &&
          t + 18 < height &&
          !boxes.some(([a, b, c, d]) => cx + width / 2 > a && cx - width / 2 < c && t < d && t + 18 > b),
      )
      name.hidden = !position
      if (position) {
        const [cx, t] = position
        place(name, position)
        boxes.push([cx - width / 2, t, cx + width / 2, t + 18])
      }
    })
    for (const { point, scale, el, port } of landmarks) {
      if (port && !knownPort(port, ports())) {
        el.hidden = true
        continue
      }
      const [x, y] = view.screen(point),
        w = el.textContent.length * 3.78 + 10
      const pos = [
        [x, y + 7],
        [x, y - 39],
        [x + w + 6, y - 9],
        [x - w - 6, y - 9],
      ].find(
        ([cx, t]) =>
          cx - w > 1 &&
          cx + w < toolsLeft - 4 &&
          t > 1 &&
          t + 32 < height &&
          !boxes.some(([a, b, c, d]) => cx + w > a && cx - w < c && t < d && t + 32 > b),
      )
      el.hidden = view.scale < scale || !pos || x < 0 || x > widthPx || y < 0 || y > height
      if (!el.hidden) {
        place(el, pos)
        boxes.push([pos[0] - w, pos[1], pos[0] + w, pos[1] + 32])
      }
    }
  }
  function resize() {
    if (!dialog.open || reading) return
    const rect = map.getBoundingClientRect()
    const tools = $('mapTools').getBoundingClientRect()
    toolsLeft = tools.left - rect.left
    safeLeft = Math.max(8, rect.right - tools.right)
    view.resize(
      map.clientWidth,
      map.clientHeight,
      Math.max(10, rect.right - tools.right),
      rect.right - tools.left + 6,
    )
    paint()
  }
  const stop = mapGesture(map, view, paint, ([x, z]) => {
    select({ custom: true, name: 'Kartpunkt', x, z, radius: 1.5 }, false)
  })
  $('plus').onclick = () => {
    view.zoom(1.7)
    paint()
  }
  $('minus').onclick = () => {
    view.zoom(1 / 1.7)
    paint()
  }
  $('locate').onclick = () => {
    view.center(pos, Math.max(view.scale, 3))
    paint()
  }
  $('fit').onclick = () => {
    view.reset()
    select(null, false)
  }
  $('unselect').onclick = () => {
    select(null, false)
    map.focus({ preventScroll: true })
  }
  jump.onclick = () => {
    if (selected && !onFerry && (selected.cabin || (!selected.custom && found.has(selected.id))) && !travelBlocked(selected))
      visit(selected)
  }
  $('choose').onclick = () => {
    if (selected) choose(selected)
  }
  dialog.addEventListener('keydown', (e) => {
    if (reading || e.altKey || e.ctrlKey || e.metaKey) return
    const move = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[
      e.key
    ]
    if (move) view.zoom(1, [0, 0], move)
    else if (e.key === '+' || e.key === '=') view.zoom(1.7)
    else if (e.key === '-') view.zoom(1 / 1.7)
    else if (e.key === '0') view.reset()
    else return
    e.preventDefault()
    paint()
  })
  function list() {
    for (const key of ['showAll', 'showNew', 'showDone'])
      $(key).setAttribute('aria-pressed', String(filter === key))
    $('progress').textContent = found.size + ' av ' + sites.length + ' besøkt'
    for (const other of [false, true]) {
      const category = sites.filter((s) => !!s.poi === other)
      const entries = category.filter(
        (s) => filter === 'showAll' || found.has(s.id) === (filter === 'showDone'),
      )
      $(other ? 'otherTotal' : 'churchTotal').textContent =
        category.filter((s) => found.has(s.id)).length + ' / ' + category.length
      const rows = entries.map((s) => {
        const b = document.createElement('button')
        b.className = 'entry ' + markerClass(s, found)
        b.innerHTML =
          '<b class="stamp ' +
          markerClass(s, found) +
          '">' +
          displayName(s) +
          '</b><span>' +
          s.name +
          '<small>' +
          (found.has(s.id) ? '✓ ' : '') +
          status(s, found) +
          '</small></span>'
        b.onclick = () => {
          switchTo(false)
          select(s, true)
        }
        return b
      })
      const div = $(other ? 'otherList' : 'churchList')
      div.replaceChildren(...rows)
      if (!rows.length) div.textContent = filter === 'showDone' ? 'Ingen besøk ennå.' : 'Alle er besøkt!'
    }
    $('records').scrollTop = 0
  }
  function switchTo(book) {
    stop()
    highlight(null)
    $('mapKey').open = false
    reading = book
    $('tabMap').setAttribute('aria-pressed', String(!book))
    $('tabBook').setAttribute('aria-pressed', String(book))
    $('mapScreen').hidden = book
    $('book').hidden = !book
    if (book) list()
    else resize()
  }
  $('tabBook').onclick = () => dialog.open ? switchTo(true) : openMap(true)
  $('tabMap').onclick = () => dialog.open ? switchTo(false) : openMap(false)
  for (const key of ['showAll', 'showNew', 'showDone'])
    $(key).onclick = () => {
      filter = key
      list()
    }
  $('close').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    stop()
    onClose()
  })
  return {
    resize,
    stop,
    open(book, remember, active, sailing) {
      const home = cabin()
      shopPins.length = shops.length
      if (home) shopPins.push(storePin(home))
      onFerry = sailing
      $('clear').hidden = sailing
      $('endHike').hidden = sailing || !active
      $('save').textContent = remember
        ? 'Besøk lagres i denne nettleseren.'
        : 'Besøk lagres bare i denne økten.'
      if (!svg) {
        $('land').innerHTML =
          '<svg preserveAspectRatio="none" aria-hidden="true">' + terrainMap() + '</svg>'
        svg = $('land').firstElementChild
      }
      lastKey = ''
      filter = 'showAll'
      view.reset()
      openPage($, dialog)
      switchTo(book)
    },
  }
}
