import * as T from 'three'
import { jamtland, toSpring, sulTurn } from './sul.js'
import { fromMule, fromMarkabygd } from './tomtvatnet.js'
import { nearChurchyard } from './churchyards.js'
import { roads, sites, piers, distance, roadDistance, ground, zone, surface, roadMesh } from './world.js'

// Stations follow the same polyline as the hike, in map units (40 metres).
const stations = roads.map((path) => {
  const marks = [0]
  for (let i = 1; i < path.length; i++) marks.push(marks[i - 1] + distance(path[i - 1], path[i]))
  return marks
})
function at(route, s) {
  const marks = stations[route],
    path = roads[route]
  if (s <= 0) return path[0]
  if (s >= marks.at(-1)) return path.at(-1)
  const i = marks.findIndex((m) => m >= s)
  const f = (s - marks[i - 1]) / (marks[i] - marks[i - 1])
  return path[i].map((v, j) => path[i - 1][j] * (1 - f) + v * f)
}

// The planting pass must still reserve the old clearings in the same order.
// [route, sample, signed lead, length of longest label] from the original layout.
// This is seed data only. No old board or post is rendered or made solid.
const clearings = [
  [0, 179, 11, 15], [9, 1, 10, 14], [0, 179, -6, 16],
  [0, 181, 8, 15], [0, 181, -9, 15], [11, 0, -8, 15],
  [0, 10, 11, 12], [2, 5, 8, 14], [0, 10, -12, 14],
  [0, 2, 7, 12], [0, 2, -2.65, 14],
  [0, 94, 9, 16], [0, 94, -26, 15], [4, 94, 13, 16],
  [0, 161, 11, 15], [0, 161, -8, 15], [0, 163, 8, 16],
  [0, 163, -13, 10], [3, 0, -12, 16], [4, 2, -14, 16],
  [4, 32, 10, 15], [4, 42, -12, 16], [0, 167, 12, 16], [0, 170, -14, 16],
  [0, 190, 11, 17], [0, 190, -17, 17], [6, 4, 12, 17], [6, 4, -12, 17],
  [6, 10, 13, 15], [0, 192, 13, 16], [5, 41, 13, 16], [0, 192, -16, 15],
  [0, 208, 12, 16], [0, 217, -14, 16], [6, 0, -12, 16],
  [3, 16, 13, 12], [13, 0, -14, 16], [13, 26, 16, 12],
  [0, 12, -22, 12], [0, 12, 33, 10], [0, 230, 13, 10],
]

const names = new Map(sites.map((s) => [s.id, s.name]))
names.set('gevik', 'Gevik')
names.set('tautra-taarn', 'Klokketårnet')
names.set('tautra-ruin', 'Tautra kloster')
names.set('ytteroy', 'Ytterøy')
names.set('sentrum', 'Sentrum')
names.set('mule', 'Mule')
names.set('skogn', 'Skogn')
names.set('sul', 'Sul')
names.set('sverige', 'Sverige')
names.set('kilde', 'Olskjelda')
const borderRoad = roads.indexOf(jamtland)
const springRoad = roads.indexOf(toSpring)
const muleRoad = roads.indexOf(fromMule)
const tomtRoad = roads.indexOf(fromMarkabygd)

// Every arm is bolted to its post. Its long axis passes through a point
// on the outgoing road, so both faces point to exactly the same exit.
// An exit uses [destination, road, vertex, signed distance along the road].
function post(x, z, ...exits) {
  return { x, z, exits }
}
const junctions = [
  // Levanger. First go west to the bend, then north to the ferry.
  post(2.5, 11.75, ['ytteroy', 9, 2, -8], ['kapell', 0, 179, 21], ['alstadhaug', 0, 179, -21]),
  post(-11.25, 6.5, ['ytteroy', 9, 1, -14], ['sentrum', 9, 1, 8]),
  post(22.25, 4.5, ['kapell', 0, 181, 10], ['okkenhaug', 11, 0, 17], ['levanger', 0, 181, -13]),

  // Frosta and Tautra.
  post(-688.5, 402, ['ekne', 13, 25, -16], ['logtun', 2, 5, -17],
    ['asen', 0, 11, 13], ['tautra-ruin', 0, 11, -10]),
  post(-858.25, 409, ['tautra-ruin', 0, 2, -10], ['tautra-taarn', 1, 0, 6], ['frosta', 0, 2, 16]),

  // Åsen, the south and north junctions at Skogn, and Markabygda.
  post(-330.25, 357, ['alstadhaug', 0, 94, 16], ['markabygd', 4, 94, -8], ['frosta', 0, 94, -17]),
  post(-135.5, 124, ['markabygd', 4, 2, 6], ['asen', 0, 161, -15], ['alstadhaug', 0, 161, 10]),
  post(-136, 110.75, ['ekne', 3, 0, 10], ['alstadhaug', 0, 163, 13], ['asen', 0, 163, -10]),
  post(-62, 284.75, ['alstadhaug', 4, 32, -9], ['markabygd', 4, 42, -10], ['asen', 4, 42, 10]),

  // At Alstadhaug the route doubles back from the church. The two arms
  // point southwest to Skogn (onwards to Ekne) and east to Levanger.
  post(-88.25, 70.75, ['ekne', 0, 167, -21], ['levanger', 0, 169, 17]),

  // Verdalsøra, Vinne, the bridge and the bend at Stiklestad.
  post(235.5, -71.75, ['verdalsora', 6, 10, -21], ['vinne', 6, 10, 21], ['kapell', 0, 190, -12]),
  post(289.55, -47.8, ['levanger', 0, 192, -15], ['stiklestad', 0, 192, 15],
    ['okkenhaug', 5, 41, -10], ['sul', borderRoad, 0, 13]),
  post(349, -104.25, ['vinne', 0, 209, -16], ['vuku', 0, 217, 2], ['stiklestad', 0, 209, 10]),
  post(330.49, -114.89, ['verdalsora', 6, 0, 10], ['vuku', 0, 216, 13]),

  // Ekne.
  post(-325.5, 115.75, ['frosta', 13, 0, 21], ['alstadhaug', 3, 16, -16], ['gevik', 3, 16, 17]),

  // Mule, the four-way junction west of Okkenhaug, and the church gate in Markabygda.
  post(108.25, -16.8, ['levanger', 0, 184, -6], ['vinne', 0, 185, 6],
    ['okkenhaug', muleRoad, 0, 13]),
  post(178.5, 50, ['mule', muleRoad, fromMule.length - 1, -14], ['vinne', 5, 17, 12],
    ['markabygd', tomtRoad, fromMarkabygd.length - 1, -14], ['munkeby', 5, 17, -15]),
  post(-43.25, 310.5, ['skogn', 4, 37, -12], ['okkenhaug', tomtRoad, 0, 13]),
  post(865.15, 262.9, ['kilde', springRoad, 0, 8], ['sverige', borderRoad, sulTurn, 14],
    ['vinne', borderRoad, sulTurn, -14]),
]

function guidepost({ x, z, exits }) {
  const base = ground(x, z) + 1.32
  const height = 0.67
  const pitch = 0.74
  const panels = exits.map(([id, route, index, offset], i) => {
    const name = names.get(id)
    const target = at(route, stations[route][index] + offset)
    const length = distance([x, z], target)
    // The front's local right vector in Three.js is (-dz, dx).
    const dx = (target[1] - z) / length
    const dz = (x - target[0]) / length
    const labelWidth = name.length * 0.178 + (id === 'ytteroy' ? 1.67 : 1.04)
    const width = Math.min(4.15, Math.max(2.65, labelWidth))
    const faces = [1, -1].map((turn) => ({ kind: 'fork', name, id, turn }))
    return { x, z, dx, dz, width, height, base: base + (exits.length - i - 1) * pitch, faces, target }
  })
  return {
    x, z, base, panels, posts: [[x, z]], height: height + pitch * (panels.length - 1),
    width: Math.max(...panels.map((p) => p.width)),
    views: panels.map((p) => p.target),
  }
}

const place = (name) => ({ kind: 'place', name })

// Village centres along each itinerary. End a leg before a shared stretch
// so the return journey doesn't get two sets of contradictory signs.
const villages = [
  [
    13,
    [
      [0, 'Ekne'],
      [roads[13].length - 1, 'Frosta'],
    ],
  ],
  [
    0,
    [
      [2, 'Tautra'],
      [10, 'Frosta'],
      [89, 'Åsen'],
      [163, 'Skogn'],
      [168, 'Alstadhaug'],
      [179, 'Levanger'],
      [184, 'Mule'],
      [192, 'Vinne'],
      [216, 'Stiklestad'],
      [230, 'Vuku'],
      [295, 'Vera'],
    ],
  ],
  [
    2,
    [
      [0, 'Logtun'],
      [5, 'Frosta'],
    ],
  ],
  [
    3,
    [
      [0, 'Skogn'],
      [16, 'Ekne'],
    ],
  ],
  [
    4,
    [
      [2, 'Skogn'],
      [37, 'Markabygda'],
      [99, 'Åsen'],
    ],
  ],
  [
    5,
    [
      [1, 'Levanger'],
      [4, 'Munkeby'],
      [21, 'Okkenhaug'],
      [41, 'Vinne'],
    ],
  ],
  [
    6,
    [
      [0, 'Stiklestad'],
      [5, 'Verdalsøra'],
      [12, 'Vinne'],
    ],
  ],
]
const step = 80 // About 3.2 km between distance boards.
const signScale = 0.7
const remaining = (name, length) => ({
  kind: 'distance',
  name,
  km: Math.max(1, Math.round(length / 25)),
})

// Reserve a clear verge around the whole post, including the ends of its arms.
function obstructsFork(sign, x, z) {
  if (!sign.panels) return false
  return Math.hypot(sign.x - x, sign.z - z) < sign.width / 2 + 2
}

// The original clearings are part of the seed for saved trees. Only the
// planting pass uses the old offsets. It never creates meshes or collisions.
export function planSigns(blocked, fields, inView, { planting = false } = {}) {
  const signs = []
  // Search both verges before shifting along the approach. Check the whole
  // plate, including the ends, on uneven land and at hairpins / bridgeheads.
  function fit(route, station, dir, width, height, faces, range, options = {}) {
    const { setback = 0, preferLeft } = options
    if (!planting) {
      width *= signScale
      height *= signScale
    }
    const sides = preferLeft ? [-1, 1] : [1, -1]
    for (let delta = 0; delta <= range; delta++)
      for (const shift of delta ? [delta, -delta] : [0]) {
        const s = station + shift
        if (s < 0 || s > stations[route].at(-1)) continue
        const p = at(route, s),
          a = at(route, s - dir * 5),
          b = at(route, s + dir * 1.5)
        const len = distance(a, b)
        if (len < 2) continue
        const dx = (b[0] - a[0]) / len,
          dz = (b[1] - a[1]) / len
        const y = surface(...p)
        for (const side of sides) {
          const offset = side * (2.08 + setback + width / 2)
          const x = p[0] - dz * offset,
            z = p[1] + dx * offset
          if (
            signs.some((o) => Math.hypot(o.x - x, o.z - z) < (o.dir === -dir ? 6.8 : 8.5))
          )
            continue
          if (fields.at(x, z).some(([u, v]) => Math.hypot(u - x, v - z) < 7.5)) continue
          const across = (k) => [x - dz * width * k, z + dx * width * k]
          const posts = [across(-0.29), across(0.29)]
          const footprint = [...posts, ...Array.from({ length: 25 }, (_, i) => across(i / 24 - 0.5))]
          if (
            footprint.some(
              ([u, v]) =>
                (!planting && signs.some((o) => obstructsFork(o, u, v))) ||
                inView(u, v, 0.2, true) ||
                ![0, 5].includes(zone(u, v, planting)) ||
                Math.abs(ground(u, v) - y) > 2.12 ||
                roadDistance(u, v) < 1.81 ||
                Number.isFinite(roadMesh.deck(u, v)) ||
                // Churchyard walls are added after the signs.
                sites.some(
                  (t) =>
                    (Math.abs(u - t.x) < t.rx + 1.2 && Math.abs(v - t.z) < t.rz + 1.4) ||
                    (!planting && nearChurchyard(t, u, v)),
                ) ||
                piers.some((t) => distance(t, [u, v]) < 3.3) ||
                blocked.at(u, v).some(([a, b, r]) => Math.hypot(a - u, b - v) < r + 0.42),
            )
          )
            continue
          const base = Math.max(y + 1.25, ...footprint.map(([u, v]) => ground(u, v) + 0.95))
          const sign = { x, z, dx, dz, width, height, base, route, s, dir, faces: faces(s), posts }
          signs.push(sign)
          return sign
        }
      }
  }
  if (planting) {
    for (const [route, index, offset, length] of clearings) {
      const dir = Math.sign(offset)
      fit(
        route, stations[route][index] - offset, dir, Math.min(6, length * 0.282 + 1.6),
        0, () => [], Math.max(0, Math.min(8, Math.abs(offset) - 3)),
        { setback: route === 0 && index === 179 && dir > 0 ? 3 : 0 },
      )
    }
  } else {
    for (const junction of junctions) signs.push(guidepost(junction))
    // Vuku is a through road. Both sides confirm the next stop straight ahead.
    const faces = ['vera', 'stiklestad'].map((id) => ({ kind: 'fork', name: names.get(id), id, turn: 0 }))
    const x = 557.86, z = -43.1, width = 3.35
    const angle = 115 * Math.PI / 180
    const dx = Math.sin(angle), dz = -Math.cos(angle)
    const posts = [-0.29, 0.29].map((k) => [x - dz * width * k, z + dx * width * k])
    const s = stations[0][230] - 6
    const base = Math.max(surface(...at(0, s)) + 1.25, ...posts.map((p) => ground(...p) + 0.95))
    signs.push({ x, z, dx, dz, width, height: 0.672, base, route: 0, s, dir: 1, faces, posts })
  }
  const routes = planting ? villages : [
    ...villages,
    [borderRoad, [[0, 'Vinne'], [sulTurn, 'Sul'], [96, 'Sandvika'], [jamtland.length - 1, 'Sverige']]],
    [muleRoad, [[0, 'Mule'], [fromMule.length - 1, 'Okkenhaug']]],
    [tomtRoad, [[0, 'Markabygda'], [fromMarkabygd.length - 1, 'Okkenhaug']]],
  ]
  for (const [route, stops] of routes)
    for (let i = 1; i < stops.length; i++) {
      const [a, from] = stops[i - 1],
        [b, to] = stops[i]
      const start = stations[route][a],
        end = stations[route][b]
      // Allow extra room at the slips and at branches that share a town street.
      const inset = (name) =>
        Math.min(
          (end - start) * 0.31,
          name === 'Tautra'
            ? 72
            : name === 'Levanger'
              ? 46
              : name === 'Markabygda' || name === 'Åsen'
                ? 37
                : 26,
        )
      // Vinne and Vuku approach the same church entrance from the south.
      // Share the blue board by the church and resume distances past the bend.
      const sharedEntry = !planting && route === 0 && from === 'Stiklestad'
      const churchEntry = !planting && route === 0 && to === 'Stiklestad'
      // The first two farmyards at Mule hide a board closer to the junction.
      const first = start + (sharedEntry ? 70 : route === 0 && to === 'Mule' ? 62 : route === muleRoad ? 51 : inset(from))
      let last = end - (to === 'Sverige' ? 5 : churchEntry ? 8 : inset(to))
      // Give the two short approaches enough space to see past the blue signs.
      if (!planting && route === 0 && to === 'Skogn') last = end - 33
      if (!planting && route === 0 && to === 'Alstadhaug') last = end - 31
      if (!planting && route === 5 && to === 'Okkenhaug') last = end - 39
      const count = Math.max(1, Math.round((last - first) / step))
      // The last 59 units out of Verdalsøra rejoin the main road to Vinne.
      const shared = route === 6 && to === 'Vinne'
      const width = Math.max(4.15, Math.max(from.length, to.length) * 0.39 + 1.85)
      for (let j = 0; j <= (shared ? 0 : count); j++) {
        const s = first + ((last - first) * j) / count +
          (route === borderRoad && a === 0 && j === 1 ? 30 : 0)
        const sign = fit(
          route,
          s,
          1,
          width,
          1.38,
          (at) => [
            j === count ? place(to) : remaining(to, end - at),
            j === 0 && !sharedEntry ? place(from) : remaining(from, at - start),
          ],
          Math.min(27, Math.floor(((last - first) / count) * 0.36)),
          { preferLeft: churchEntry && j === count },
        )
        // The second approach sees the shared board diagonally across the river.
        if (sign && churchEntry && j === count) sign.sightFrom = roads[route][b + 2]
      }
    }
  fit(7, 12, 1, 4.1, 1.38, () => [place('Ytterøy'), place('Ferjekai')], 5)
  if (planting) return signs
  for (const sign of signs) {
    if (sign.panels) continue
    sign.views = [-14, -12, -9, 9, 12, 14].map((n) => at(sign.route, sign.s + n))
  }
  return signs
}

// Artwork is generated locally. Each panel has two fixed faces,
// with a separate texture and outward normal for each reading direction.
function drawFace(sign, face) {
  // Keep the original lettering, border proportions and texture resolution.
  const width = sign.width / signScale,
    height = sign.height / signScale
  const canvas = globalThis.document?.createElement('canvas')
  const c = canvas?.getContext('2d')
  if (!c) return null
  const rect = (c.roundRect || c.rect).bind(c)
  const scale = 90
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  c.scale(canvas.width / width, canvas.height / height)
  const blue = face.kind === 'place',
    white = face.kind === 'fork'
  const ink = blue ? '#ffffff' : '#101419'
  const bg = blue ? '#073fbc' : white ? '#fffef7' : '#ffad16'
  function label(text, x, y, size, limit, align = 'left') {
    c.textAlign = align
    c.font = 'bold ' + size * scale + 'px Arial, Helvetica, sans-serif'
    c.save()
    c.scale(1 / scale, 1 / scale)
    c.fillText(text, x * scale, (y + size * 0.335) * scale, limit * scale)
    c.restore()
  }
  function straightArrow(x, y) {
    c.save()
    c.translate(x, y)
    c.scale(0.85, 0.85)
    c.beginPath()
    c.moveTo(0, -0.384)
    for (const [u, v] of [
      [0.323, -0.065],
      [0.211, 0.046],
      [0.083, -0.09],
      [0.083, 0.356],
      [-0.083, 0.356],
      [-0.083, -0.09],
      [-0.211, 0.046],
      [-0.323, -0.065],
    ])
      c.lineTo(u, v)
    c.fill()
    c.restore()
  }
  function ferry(x, y) {
    c.save()
    c.translate(x, y)
    c.fillRect(-0.063, -0.33, 0.126, 0.09)
    c.fillRect(-0.23, -0.217, 0.46, 0.15)
    c.beginPath()
    c.moveTo(0, -0.09)
    c.lineTo(0.34, 0.034)
    c.lineTo(0.213, 0.228)
    c.lineTo(-0.213, 0.228)
    c.lineTo(-0.34, 0.034)
    c.fill()
    c.fillRect(-0.32, 0.266, 0.64, 0.05)
    c.restore()
  }
  const y = height / 2
  c.fillStyle = bg
  c.strokeStyle = ink
  if (white && face.turn) {
    // Draw the same pointed end as the physical blade, reversed on its back.
    const right = face.turn > 0
    const boat = face.id === 'ytteroy'
    c.save()
    if (!right) {
      c.translate(width, 0)
      c.scale(-1, 1)
    }
    function outline(inset) {
      c.beginPath()
      c.moveTo(inset, inset)
      c.lineTo(width - y - inset * 0.42, inset)
      c.lineTo(width - inset * 1.42, y)
      c.lineTo(width - y - inset * 0.42, height - inset)
      c.lineTo(inset, height - inset)
      c.closePath()
    }
    outline(0)
    c.fill()
    c.lineWidth = 0.055
    c.lineJoin = 'round'
    outline(0.078)
    c.stroke()
    c.beginPath()
    c.moveTo(width - 0.76, y - 0.30)
    c.lineTo(width - 0.46, y)
    c.lineTo(width - 0.76, y + 0.30)
    c.lineWidth = 0.16
    c.stroke()
    c.restore()
    c.fillStyle = ink
    if (boat) ferry(right ? width - 1.32 : width - 0.6, y)
    label(face.name, right ? 0.225 : 1.02, y, 0.6, width - 1.26 - (boat ? 0.79 : 0))
  } else {
    c.beginPath()
    rect(0, 0.006, width, height - 0.012, 0.117)
    c.fill()
    c.lineWidth = blue ? 0.064 : 0.057
    c.fillStyle = ink
    c.beginPath()
    rect(0.084, 0.084, width - 0.168, height - 0.168, 0.081)
    c.stroke()
    if (white) {
      straightArrow(0.55, y)
      label(face.name, 1.01, y, 0.59, width - 1.26)
    } else if (blue) {
      label(face.name, width / 2, y, 0.868, width - 0.68, 'center')
    } else {
      const n = String(face.km)
      label(face.name, 0.32, y, 0.812, width - 0.87 - n.length * 0.46)
      label(n, width - 0.31, y, 0.812, 1.03, 'right')
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Metal parts are in the terrain batches. Keep canvases only around the
// walker. The extra margin prevents repeated uploads at the visibility edge.
export function signFaces(scene, signs) {
  const plane = new T.PlaneGeometry()
  const active = new Map()
  function update(x, z, limited) {
    const reach = limited ? 64 : 95
    for (const sign of signs) {
      const d = Math.hypot(x - sign.x, z - sign.z)
      if (active.has(sign)) {
        if (d > reach + 14) {
          for (const mesh of active.get(sign)) {
            scene.remove(mesh)
            mesh.material.map.dispose()
            mesh.material.dispose()
          }
          active.delete(sign)
        }
      } else if (d < reach) {
        const meshes = []
        for (const panel of sign.panels ?? [sign]) {
          for (const [i, face] of panel.faces.entries()) {
            const map = drawFace(panel, face)
            if (!map) continue
            const mesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map, alphaTest: 0.45 }))
            const side = i ? 1 : -1
            mesh.position.set(
              panel.x + side * panel.dx * 0.082,
              panel.base + panel.height / 2,
              panel.z + side * panel.dz * 0.082,
            )
            mesh.rotation.y = Math.atan2(side * panel.dx, side * panel.dz)
            mesh.scale.set(panel.width, panel.height, 1)
            scene.add(mesh)
            meshes.push(mesh)
          }
        }
        active.set(sign, meshes)
      }
    }
  }
  update.show = (sign, visible) => {
    for (const mesh of active.get(sign) || []) mesh.visible = visible
  }
  return update
}
