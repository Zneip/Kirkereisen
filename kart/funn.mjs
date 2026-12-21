import { writeFileSync } from 'node:fs'
import * as w from '../src/world.js'
import { peaks } from '../src/landmarks.js'
import { shoreDistance } from '../src/hydrology.js'
import base from './funn-012.json' with { type: 'json' }
import { Scene } from 'three'
import { landscape } from '../src/art.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFileSync } from 'node:fs'
const load = async (name) =>
  (
    await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('blender/' + name + '.glb')).buffer,
      '',
    )
  ).scene
const { blocked, signs } = landscape(
  new Scene(),
  await load('klokketarn'),
  await load('levanger'),
  await load('verdalsora'),
  await load('kirker'),
  await load('kirkegard'),
)
const free = (x, z) => w.navigable(blocked, x, z)
const { roads, distance, roadDistance, ground } = w
const W = 2561,
  H = 1001,
  visited = new Uint8Array(W * H),
  queue = new Int32Array(W * H)
const key = (x, z) => Math.round(x) + 1024 + W * (Math.round(z) + 400)
let top = 0
// Walk outwards from every road and both ferry approaches, checking mid-steps.
for (const path of roads)
  for (const [x, z] of path) {
    let i = key(x, z)
    if (!visited[i] && free(Math.round(x), Math.round(z))) {
      visited[i] = 1
      queue[top++] = i
    }
  }
for (let j = 0; j < top; j++) {
  const i = queue[j],
    x = (i % W) - 1024,
    z = Math.floor(i / W) - 400
  for (const d of [-1, 1, -W, W]) {
    const k = i + d
    if (visited[k]) continue
    const a = x + (Math.abs(d) === 1 ? d : 0),
      b = z + (Math.abs(d) > 1 ? d / W : 0)
    if (!free(a, b)) {
      visited[k] = 2
      continue
    }
    if (!free((x + a) / 2, (z + b) / 2)) continue
    visited[k] = 1
    queue[top++] = k
  }
}
// Keep every ID and fishing spot stable across versions, including prior donations.
const coins = base.coins.slice(),
  // Sheep 6 moved out of the culture centre, with its save ID intact.
  sheep = base.sheep.with(6, [324, -144]),
  fishing = base.fishing
const occupied = [...coins, ...sheep, ...fishing.map((s) => s.bank)]
for (const p of [...occupied, w.summit]) {
  if (!free(...p) || visited[key(...p)] !== 1) throw Error('Unreachable: ' + p)
}
occupied.push(w.summit)
const clear = ([x, z], r = 0) =>
  visited[key(x, z)] === 1 &&
  free(x, z) &&
  shoreDistance(x, z) < -0.43 &&
  blocked
    .at(x, z)
    .every(
      ([a, b, radius, h, canopy]) => Math.hypot(x - a, z - b) > Math.max(radius, canopy || 0) + 0.51 + r,
    ) &&
  signs.every((s) => distance([x, z], [s.x, s.z]) > 2.6 + r) &&
  w.sites.every((s) => distance([x, z], [s.x, s.z]) > s.rz + 1.6 + r) &&
  w.piers.every((p) => distance(p, [x, z]) > 4.1) &&
  occupied.every((p) => distance(p, [x, z]) > 5 + r)
const add = (arr, p) => {
  arr.push(p)
  occupied.push(p)
}
const search = (a, b, rad, score) => {
  let best = Infinity,
    p
  for (let x = Math.round(a - rad); x <= a + rad; x++)
    for (let z = Math.round(b - rad); z <= b + rad; z++) {
      const cost = (x - a) ** 2 + (z - b) ** 2
      if (cost > best || !clear([x, z])) continue
      const val = cost + score(x, z)
      if (val < best) {
        best = val
        p = [x, z]
      }
    }
  if (!p) throw Error('No suitable ground around ' + [a, b])
  return p
}
// New gold (18–23) lives in the backcountry, away from the easy routes.
for (const [x, z] of [
  [-268, -131],
  [-656, 342],
  [-291, 252],
  [163, 198],
  [504, 77],
  [1078, -39],
])
  add(
    sheep,
    search(x, z, 74, (a, b) => (roadDistance(a, b) > 32 ? 0 : Infinity)),
  )

// One hideout per church, away from the gate, with preference for partial
// cover. A field search checks the same collisions as the player.
const churches = w.sites.filter((s) => !s.poi || s.id === 'logtun')
// Check the detour from each church door, not just the straight line from
// the map pin. A lake or a walled-off plot can make two close points far apart.
function localWalk(s) {
  const start = [Math.round(s.x), Math.round(s.buildingZ + (s.id === 'kapell' ? -1 : 1) * (s.rz + 1))]
  const q = [start],
    distances = new Map([[String(start), 0]])
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i],
      d = distances.get(String(q[i]))
    if (d >= 44) continue
    for (const [a, b] of [
      [x + 1, z],
      [x - 1, z],
      [x, z - 1],
      [x, z + 1],
    ]) {
      const k = String([a, b])
      if (distances.has(k) || !free(a, b) || !free((a + x) / 2, (b + z) / 2)) continue
      distances.set(k, d + 1)
      q.push([a, b])
    }
  }
  return distances
}
for (const s of churches) {
  const paths = localWalk(s)
  const p = search(s.x, s.z, 28, (x, z) => {
    const d = distance([s.x, s.z], [x, z]),
      road = roadDistance(x, z)
    if (
      !paths.has(String([x, z])) ||
      d < 16 ||
      d > 27 ||
      road < 9 ||
      w.islandAt([x, z]) !== (s.id === 'ytteroy')
    )
      return Infinity
    const cover = blocked.at(x, z).some(([a, b, r, h]) => h > 1.3 && Math.hypot(x - a, z - b) < r + 4.5)
    return 8 * (d - 21) ** 2 + (cover ? 0 : 165) + 4 * (Math.min(22, road) - 15) ** 2
  })
  add(sheep, p)
  console.log(s.id, p, 'detour', paths.get(String(p)))
}
const step = (path, s, shift) => {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [a, b] = path[i],
      len = distance([x, z], [a, b])
    if (s <= len || i === path.length - 1)
      return [x + ((a - x) * s + (b - z) * shift) / len, z + ((b - z) * s - (a - x) * shift) / len].map(
        (q) => +q.toFixed(2),
      )
    s -= len
  }
}
const placeNear = (route, f, off, arr) => {
  const path = roads[route],
    len = w.routeLength(path)
  for (let j = 0; j < 440; j++) {
    const s = len * f + Math.ceil(j / 2) * (j % 2 ? -1 : 1) * 0.55
    if (s < 0 || s > len) continue
    for (const side of [1, -1]) {
      const p = step(path, s, off * side)
      if (!clear(p) || roadDistance(...p) < Math.abs(off) * 0.78 || !free(...p)) continue
      if (off) {
        const o = step(path, s, 0)
        let ok = true
        for (let t = 0.04; t < 1; t += 0.04) {
          const x = o[0] * (1 - t) + p[0] * t,
            z = o[1] * (1 - t) + p[1] * t
          if (
            !free(x, z) ||
            ground(x, z) > ground(...o) * (1 - t) + ground(...p) * t + 0.95 ||
            blocked
              .at(x, z)
              .some(([a, b, r, h, c]) => h > 1.2 && Math.hypot(x - a, z - b) < (c || r) * 0.79)
          ) {
            ok = false
            break
          }
        }
        if (!ok) continue
      }
      add(arr, p)
      return
    }
  }
  throw Error('Placement ' + [route, f, off])
}
// Sheep 24–35 are silver and 36–53 bronze. Interleave the last fifteen
// bronze hideouts along well-spaced sections and on the smaller side roads.
for (const [route, f] of [
  [0, 0.062],
  [0, 0.182],
  [0, 0.271],
  [0, 0.34],
  [0, 0.515],
  [0, 0.632],
  [0, 0.818],
  [0, 0.93],
  [2, 0.4],
  [3, 0.47],
  [4, 0.24],
  [4, 0.76],
  [5, 0.68],
  [6, 0.49],
  [13, 0.69],
])
  placeNear(route, f, 12.7, sheep)

// Add 165 along routes. Existing pickups win all spacing ties.
for (const [route, n] of [
  [0, 93],
  [2, 4],
  [3, 9],
  [4, 19],
  [5, 11],
  [6, 8],
  [7, 2],
  [13, 19],
]) {
  for (let j = 0; j < n; j++)
    placeNear(
      route,
      (j + 0.43) / n,
      [0.47, -0.62, 4.8, 0.96, 9.4, -0.87, 0.12, -5.2, 1.04, 11][j % 10],
      coins,
    )
}
// 35 rarer detours including a handful on the long walk into the mountains.
for (const [a, b] of [
  [-851, 405],
  [-804, 463],
  [-673, 435],
  [-620, 366],
  [-556, 409],
  [-480, 299],
  [-424, 358],
  [-369, 164],
  [-251, 175],
  [-224, 306],
  [-183, 61],
  [-172, 216],
  [-144, -185],
  [-254, -81],
  [-63, 130],
  [-15, 260],
  [26, 51],
  [108, 139],
  [173, -25],
  [217, 84],
  [291, 5],
  [370, -57],
  [420, 77],
  [527, 93],
  [559, 159],
  [590, 230],
  [611, 301],
  [608, 329],
  [609, -161],
  [717, 17],
  [806, -193],
  [933, -73],
  [1063, -212],
  [1165, -103],
  [1282, -42],
])
  add(
    coins,
    search(a, b, 74, (x, z) => (roadDistance(x, z) > 27 ? 0 : Infinity)),
  )

// Preserve the published positions near junctions where the revised road
// curves and sight lines now choose a slightly different nearest point.
Object.assign(coins, {
  100: [-853.53, 409.45],
  101: [-854.62, 404.54],
  102: [-791.49, 409.2],
  147: [216.36, -65.61],
  152: [344.39, -93.6],
  162: [557.95, -42.59],
  163: [577.86, -59.22],
  229: [163.86, 61.4],
  238: [268.43, -119.9],
})
// Move the original gold sheep after generation so IDs and later placements stay stable.
sheep[1] = peaks[1].sheep
// The new circuits would put these detours on the road. Keep their save IDs.
sheep[18] = [-306, -138]
sheep[21] = [198, 198] // Keep the gold sheep off the new road past Tomtvatnet.
sheep[26] = [-157, -181]
sheep[31] = [-31, 315]
coins[277] = [-112, -144]
coins[278] = [-301, -48]
sheep.push([-833.5, 520])
// Append, never reseed: the previous 300 coin indices are persistent save IDs.
coins.push(...JSON.parse(readFileSync('kart/vera-coins.json', 'utf8')))
coins.push(...JSON.parse(readFileSync('kart/ytteroy-coins.json', 'utf8')))
coins.push(...JSON.parse(readFileSync('kart/tomtvatnet-coins.json', 'utf8')))
// A changed shoreline or detour must not roll new locations for previous saves.
coins[210] = [-87.14, 225.57]
coins[286] = [370, -32]
sheep[33] = [307, -51]
sheep[45] = [866.59, -173.3]
sheep.push([1238, 211])
coins.push(...JSON.parse(readFileSync('kart/sul-coins.json', 'utf8')))
// Keep the start and all of Gudrun's search routes clear. Move only these
// save slots after generation so other finds keep their original positions.
Object.assign(coins, {
  0: [-30, 48],
  31: [-42, 51],
  138: [-56, 58],
  1: [58, -14.5],
  2: [67.2, -16.5],
  3: [86, -18.4],
  4: [51.4, 26.5],
  5: [63, 31.5],
  139: [87, 52],
  140: [101, 52],
})
sheep[12] = [-43, 60] // Towards Skogn
sheep[24] = [69, -26] // Towards Mule
if (coins.length !== 500 || sheep.length !== 56) throw Error('Check item counts')
console.log(
  'Coins by distance',
  coins.reduce(
    (a, p) => {
      const d = roadDistance(...p)
      a[d < 1.6 ? 0 : d < 6 ? 1 : d < 25 ? 2 : 3]++
      return a
    },
    [0, 0, 0, 0],
  ),
)
writeFileSync('src/funn.json', JSON.stringify({ coins, sheep, fishing }, null, 2) + '\n')
