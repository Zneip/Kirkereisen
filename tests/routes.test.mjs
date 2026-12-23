import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Scene, Box3, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { signFaces } from '../src/signs.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { landscape } from '../src/art.js'
import { churchTrees } from '../src/christmas.js'
import { waterKind } from '../src/hydrology.js'
import { residents } from '../src/jobs.js'
import { per } from '../src/errand-sites.js'
import { lines, halfWidth } from '../src/runs.js'
import { peaks } from '../src/landmarks.js'
import {
  sites,
  destinations,
  start,
  approach,
  islandAt,
  roads,
  roadMesh,
  ground,
  roadDistance,
  surface,
  routeLength,
  speed,
  ferryPosition,
  zone,
  near,
  landing,
  dockIndex,
  navigable,
  destination,
} from '../src/world.js'

const bytes = readFileSync(new URL('../blender/klokketarn.glb', import.meta.url))
const { scene: tower } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
test('Blender-modellen har bakkekontakt og passer i spillverdenen', () => {
  const box = new Box3().setFromObject(tower, true)
  assert.ok(Math.abs(box.min.y) < 0.01)
  assert.ok(box.max.y > 3 && box.max.y < 6)
  assert.ok(box.max.x - box.min.x < 3.5)
})
const kerk = readFileSync(new URL('../blender/levanger.glb', import.meta.url))
const { scene: levanger } = await new GLTFLoader().parseAsync(Uint8Array.from(kerk).buffer, '')
test('Levanger har egen modell med klokketårnet til venstre og sokkel på bakken', () => {
  const box = new Box3().setFromObject(levanger, true)
  assert.ok(box.max.y > 14 && box.max.y < 16 && Math.abs(box.min.y) < 0.01)
  assert.ok(box.max.x < sites[0].rx && box.min.x > -sites[0].rx)
  let highest = -Infinity,
    x
  levanger.traverse((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > highest) {
        highest = p.getY(i)
        x = p.getX(i)
      }
  })
  assert.ok(x < 0)
})
const chapel = readFileSync(new URL('../blender/verdalsora.glb', import.meta.url))
const { scene: verdalsora } = await new GLTFLoader().parseAsync(Uint8Array.from(chapel).buffer, '')
const scene = new Scene()
const local = readFileSync(new URL('../blender/kirker.glb', import.meta.url))
const { scene: churches } = await new GLTFLoader().parseAsync(Uint8Array.from(local).buffer, '')
const yardBytes = readFileSync(new URL('../blender/kirkegard.glb', import.meta.url))
const { scene: yardLibrary } = await new GLTFLoader().parseAsync(Uint8Array.from(yardBytes).buffer, '')
const { blocked, signs, trees, updateScenery, fell, yards } = landscape(
  scene,
  tower,
  levanger,
  verdalsora,
  churches,
  yardLibrary,
  ...await Promise.all(['landemerker', 'mule', 'lokale'].map(async (file) => {
    const bytes = readFileSync(new URL('../blender/' + file + '.glb', import.meta.url))
    return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene
  })),
)
const free = (x, z) => navigable(blocked, x, z)

test('Alle kirker og kapeller, også Logtun, har egen tilgjengelig julegave utenfor porten', () => {
  assert.deepEqual(churchTrees.map(p => p.id), yards.map(y => y.id))
  assert.equal(churchTrees.length, 15)
  for (const {id, tree, gift, angle} of churchTrees) {
    const place = sites.find(s => s.id === id)
    const approach = [gift[0] + .66*Math.sin(angle), gift[1] + .66*Math.cos(angle)]
    for (const [x,z] of [tree, gift, approach]) {
      assert.ok(free(x,z) && !waterKind(x,z), id)
      assert.ok(Number.isFinite(surface(x,z)), id)
    }
    assert.ok(Math.abs(surface(...tree)-surface(...gift)) < .11, id)
    assert.ok(Math.hypot(tree[0]-place.x,tree[1]-place.z) < place.radius+2, id)
    assert.ok(roadDistance(...tree)>1.4 && roadDistance(...gift)>1.43, id)
    for (const [x,z] of [per, ...residents.map(j => j.at)])
      assert.ok(Math.hypot(x-gift[0],z-gift[1]) > 4.8, id)
    for (const [x,z] of yards.find(y => y.id === id).gate)
      assert.ok(Math.hypot(x-gift[0],z-gift[1]) > 1.9, id)
  }
})

test('Ti linjer med fri passasje i begge retninger utenfor besøksstedene', () => {
  assert.equal(lines.length, 10)
  for (const {name, point: [x,z], u, v} of lines) {
    assert.ok(!destinations.some(s => near([x,z], s)), name)
    assert.ok(!signs.some(s => Math.hypot(s.x-x, s.z-z) < 4), name)
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const a = halfWidth * i / 6, b = j / 3
        assert.ok(free(x + u*a - v*b, z + v*a + u*b), name + ' ' + i + ',' + j)
      }
    const peak = peaks.find(p => p.name === name)
    if (peak) {
      assert.ok(ground(x, z) < ground(...peak.point))
      assert.ok(Math.hypot(x-peak.point[0], z-peak.point[1]) > 7)
    }
  }
})

test('Kirkegårdene har åpne porter fra vei til trapp, med gravfelt og mur på land', () => {
  const ids = sites.filter((s) => !s.poi || s.id === 'logtun').map((s) => s.id)
  assert.deepEqual(
    yards.map((y) => y.id),
    ids,
  )
  const types = new Set()
  for (const {
    id,
    gate,
    walls,
    graves,
    path: [a, b],
  } of yards) {
    assert.equal(gate.length, 2, id)
    assert.ok(graves.length >= 6 && walls.length >= 18, id)
    for (const [x, z, k] of graves) {
      types.add(k)
      assert.ok(!free(x, z), id)
    }
    for (const [x, z] of [...gate, ...walls, ...graves]) {
      assert.ok([0, 5].includes(zone(x, z)), id)
      assert.ok(!Number.isFinite(roadMesh.deck(x, z)), id)
      assert.ok(!free(x, z), id)
    }
    assert.ok(Number.isFinite(roadMesh.deck(...b)), id)
    // The first part overlaps the bottom step. Follow the actual eased
    // gravel centre line in both directions, with room to either side.
    for (let j = 0; j <= 40; j++) {
      const t = j / 40,
        z = a[1] + (b[1] - a[1]) * t
      const x = a[0] + (b[0] - a[0]) * t * t * (3 - 2 * t)
      if (Math.hypot(x - a[0], z - a[1]) < 0.53) continue
      for (const dx of [-0.27, 0, 0.27]) assert.ok(free(x + dx, z), id)
    }
  }
  assert.equal(types.size, 6)
  for (const kind of ['grind', 'stolpe', 'mur']) {
    for (let i = 0; i < 3; i++) assert.ok(yardLibrary.getObjectByName(kind + i))
  }
})

test('Ytterøy har tre høye vinduer på langsiden og smalt vindu i tårntilbygget', () => {
  const windows = new Set()
  const annex = []
  churches.getObjectByName('ytteroy').traverse((o) => {
    if (!o.isMesh || o.material.name !== '617987') return
    const p = o.geometry.attributes.position
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j)
      if (Math.abs(x - 1.35) < 0.01 && y > 2) windows.add(z.toFixed(2))
      if (Math.abs(x - 1.045) < 0.01 && z > 1.9) annex.push(y)
    }
  })
  assert.equal(windows.size, 3)
  assert.ok(Math.min(...annex) > 0.7 && Math.max(...annex) > 1.5)
  const bounds = new Box3().setFromObject(churches.getObjectByName('ytteroy'), true)
  assert.ok(bounds.max.x < 1.5)
})
test('De 13 lokale kirkebyggene har egne fasader, farger og riktig fotavtrykk', () => {
  const targets = sites.filter((s) => !['ruin', 'bell', 'jugend', 'verdalsora'].includes(s.model))
  assert.equal(targets.length, 13)
  assert.deepEqual(churches.children.map((o) => o.name).sort(), targets.map((s) => s.id).sort())
  for (const s of targets) {
    const root = churches.getObjectByName(s.id)
    const box = new Box3().setFromObject(root, true)
    assert.ok(box.min.y <= 0 && box.min.y > -0.3 && box.max.y > 2.5 && box.max.y < 9, s.name)
    // Outer steps and eaves may overhang the wall slightly.
    assert.ok(
      Math.max(-box.min.x, box.max.x) < s.rx + 0.26 && Math.max(-box.min.z, box.max.z) < s.rz + 0.26,
      s.name,
    )
    const colors = new Set()
    root.traverse((o) => {
      if (o.isMesh) colors.add(o.material.color.getHex())
    })
    assert.ok(colors.size >= 8, s.name)
  }
})
test('Alstadhaug har eget åttekantet korutbygg i øst med åtte takflater', () => {
  const apse = churches.getObjectByName('alstadhaug').getObjectByName('Oktogon')
  const box = new Box3().setFromObject(apse, true)
  assert.ok(box.min.x > 1 && box.max.x > 3.6 && box.min.y < 0 && box.max.y > 3.3)
  const eaves = new Set()
  apse.traverse((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++)
      if (Math.abs(p.getY(i) - 2.24) < 0.001)
        eaves.add([p.getX(i).toFixed(3), p.getZ(i).toFixed(3)].join())
  })
  assert.equal(eaves.size, 8)
})
test('Alle gamle tre-ID-er kan brukes med seks treformer og avstandsbegrenset skog', () => {
  const shoreTrees = [...trees].filter(([, { item }]) => zone(item[0], item[1], true) === 4)
  assert.equal(shoreTrees.length, 10)
  const additions = new Set(['-821,1800', '-860,2934', ...shoreTrees.map(([id]) => id)])
  const old = [...trees.keys()].filter((k) => !additions.has(k) && !trees.get(k).item.border)
  assert.equal(old.length, 12474)
  assert.equal(
    createHash('sha256').update(old.sort().join('|')).digest('hex'),
    '5afc5762787a4aa3293b4f1f9b0de7b7f1aa3b6789dcfcc0b39999537b66aed4',
  )
  const samples = new Map()
  for (const [id, { batchCopy }] of trees) samples.set(batchCopy.geom, id)
  assert.equal(samples.size, 6)
  for (const [geometry, id] of samples) {
    const {
      item,
      index,
      batchCopy: { mesh, matrices },
    } = trees.get(id)
    assert.ok(geometry.attributes.position.count / 3 < 185)
    updateScenery(item[0], item[1], true)
    assert.ok(mesh.parent && mesh.instanceColor)
    assert.ok(fell(id))
    assert.equal(mesh.instanceMatrix.array[index * 16], 0)
    updateScenery(item[0] + 500, item[1], true)
    assert.equal(mesh.parent, null)
    fell(id, false)
    updateScenery(item[0], item[1], true)
    assert.deepEqual(
      [...mesh.instanceMatrix.array.slice(index * 16, index * 16 + 16)],
      matrices[index].elements.map(Math.fround),
    )
  }
})

test('14 hovedmål og fem egne POI-er samsvarer med kartfilene', () => {
  const features = (name) =>
    JSON.parse(readFileSync(new URL('../kart/kirkepass-' + name + '.geojson', import.meta.url))).features
  const primary = features('14-reisemal'),
    extra = features('5-poi')
  assert.equal(primary.length, 14)
  assert.equal(extra.length, 5)
  assert.equal(new Set(sites.map((s) => s.id)).size, 19)
  assert.deepEqual(
    sites.map((s) => s.name).sort(),
    [...primary, ...extra].map((f) => f.properties.navn).sort(),
  )
  for (const s of sites.filter((s) => s.poi)) {
    const poi = extra.find((e) => e.properties.id === s.id)
    assert.equal(poi.properties.bokstav, s.poi)
    assert.equal(poi.properties.presisjon === 'Omtrentlig', s.model === 'bell')
  }
})
test('Alle steder har en farbar start med fri vei inn i funnsonen', () => {
  assert.ok(free(...start))
  for (const s of sites) {
    const pos = approach(s, free)
    assert.ok(pos, s.name)
    assert.ok(free(...pos))
    assert.ok(!sites.some((t) => near(pos, t)))
    assert.equal(islandAt(pos), s.id === 'ytteroy')
    const t = (s.radius - 0.1) / Math.hypot(pos[0] - s.x, pos[1] - s.z)
    const point = [s.x + (pos[0] - s.x) * t, s.z + (pos[1] - s.z) * t]
    assert.ok(near(point, s))
    assert.ok(free(...point))
  }
})
test('Høydene ved alle 19 mål følger DTM1, med 18 høydemeter per spillenhet', () => {
  const names = ['14-reisemal', '5-poi'].flatMap(
    (n) => JSON.parse(readFileSync('kart/kirkepass-' + n + '.geojson', 'utf8')).features,
  )
  for (const s of sites) {
    const ref = names.find((f) => f.properties.navn === s.name).properties
    assert.ok(Math.abs(ground(s.x, s.z) * 18 - ref.terreng_moh) < 0.27, s.name)
    assert.equal(islandAt([s.x, s.z]), s.id === 'ytteroy')
  }
})
test('Begge kaier, ferjeleia, alle stier og de 19 målene er farbare', () => {
  for (const side of [0, 1]) {
    const p = landing(side)
    assert.ok(free(...p))
    assert.equal(dockIndex(p), side)
    assert.equal(islandAt(p), Boolean(side))
  }
  for (let t = 0; t <= 1; t += 0.001) assert.equal(zone(...ferryPosition(t)), 1)
  const visited = new Set()
  for (const road of roads)
    for (let j = 1; j < road.length; j++) {
      const [x, z] = road[j - 1],
        [a, b] = road[j],
        n = Math.ceil(Math.hypot(a - x, b - z) / 0.15)
      for (let i = 0; i <= n; i++) {
        const pos = [x + ((a - x) * i) / n, z + ((b - z) * i) / n]
        assert.ok(free(...pos), String(pos))
        for (const s of sites) if (near(pos, s)) visited.add(s.id)
      }
    }
  assert.equal(visited.size, 19)
  const seconds = routeLength(roads[0]) / speed
  assert.ok(seconds >= 300 && seconds <= 600)
})

test('Veiviseren følger den første reisen og viser fullføring', () => {
  const found = new Set()
  assert.equal(destination(start, found).label, 'Levanger kirke')
  found.add('levanger')
  assert.equal(destination([0, 3], found).label, 'Levanger kapell')
  found.add('kapell')
  assert.equal(destination([18, -1], found).label, 'Ferje til Ytterøy')
  assert.equal(destination(landing(1), found).label, 'Ytterøy kirke')
  found.add('ytteroy')
  assert.equal(destination(landing(1), found).label, 'Ferje til Levanger')
  assert.equal(destination(start, new Set(destinations.map((s) => s.id))), null)
})

test('Kamera, gangretning og oversikt bruker samme retning', async () => {
  const { followCamera, rotateInput } = await import('../src/camera.js')
  const rig = followCamera(blocked)
  const cam = rig.update(start, 1 / 60, false)
  assert.ok(cam.isPerspectiveCamera)
  assert.ok(cam.position.z > start[1] && cam.position.y < 3.5)
  rig.face(Math.PI / 2)
  rig.update(start, 1 / 60, false)
  const [x, z] = rotateInput(0, -1, rig.heading)
  assert.ok(Math.abs(x - 1) < 1e-6 && Math.abs(z) < 1e-6)
  rig.toggle()
  assert.ok(rig.update(start, 1 / 60, false).isOrthographicCamera)
  assert.equal(rig.heading, 0)
})

test('Kameraet har plass bak figuren på alle prøvestartene', async () => {
  const { followCamera } = await import('../src/camera.js')
  for (const s of sites) {
    const pos = approach(s, free)
    const rig = followCamera(blocked)
    rig.face(Math.atan2(s.x - pos[0], pos[1] - s.z))
    const { position } = rig.update(pos, 1 / 60, false)
    assert.ok(Math.hypot(position.x - pos[0], position.z - pos[1]) > 4.7, s.name)
    assert.ok(position.y - ground(...pos) < 3, s.name)
  }
})
test('Veiviseren tar igjen et kuttet hjørne og fullfører først ved kapellet', async () => {
  const { hike, district } = await import('../src/journey.js')
  const next = hike(),
    route = roads[0]
  assert.equal(district(route[0]), 'Tautra')
  assert.equal(district(route.at(-1)), 'Veresvatnet')
  assert.equal(next(route[0]).point, route[1])
  assert.equal(next(route[3]).point, route[4])
  for (let i = 4; i < route.length - 1; i++) assert.ok(next(route[i]))
  const [x, z] = route.at(-1)
  assert.ok(next([x, z + 1]))
  assert.equal(next([x, z]), null)
})

const posts = signs.filter((s) => s.panels)
const flatSigns = signs.filter((s) => !s.panels)
const byExit = (post, id) => post.panels.find((panel) => panel.faces[0].id === id)

test('Stolper og hele skiltarmer står på land utenfor veibanen', () => {
  assert.equal(signs.length, 115)
  for (const sign of signs) {
    assert.equal(sign.posts.length, sign.panels ? 1 : 2)
    for (const [u, v] of sign.posts) {
      assert.ok(!free(u, v))
      assert.ok([0, 5].includes(zone(u, v)))
      assert.ok(sign.base > ground(u, v) + 0.85)
    }
    for (const { x, z, dx, dz, width, height, faces } of sign.panels ?? [sign]) {
      assert.ok(width > 0 && width <= 4.2)
      assert.equal(faces.length, 2)
      assert.ok(height >= 0.67 && height < 1)
      assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-6)
      for (let i = -25; i <= 25; i++) {
        const u = x - (dz * width * i) / 50,
          v = z + (dx * width * i) / 50
        assert.ok(roadDistance(u, v) >= 1.81)
        assert.ok(!Number.isFinite(roadMesh.deck(u, v)), [u, v].join())
      }
    }
  }
})

function roadPoint(route, s) {
  const path = roads[route]
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, v] = path[i]
    const length = Math.hypot(u - x, v - z)
    if (s <= length) return [x + ((u - x) * s) / length, z + ((v - z) * s) / length]
    s -= length
  }
  return path.at(-1)
}

// Independent checkpoints on the approach roads. Include the streets with no
// destination of their own, the ferry turn and the way out of the churchyard.
function along(route, index, dir, extra = 0, max = 14) {
  const s = routeLength(roads[route].slice(0, index + 1))
  return [...new Set([9, 11, 14].map((n) => Math.min(max, n)))]
    .map((n) => roadPoint(route, s + dir * n + extra))
}

const junctions = [
  { ytteroy: [[-8, 8]], kapell: along(0, 179, 1), alstadhaug: along(0, 179, -1),
    side: [[9, -3], [9, -1], [9, 1]] },
  { ytteroy: along(9, 1, -1), sentrum: [[0, 8]] },
  { kapell: along(0, 181, 1), okkenhaug: along(11, 0, 1), levanger: along(0, 181, -1),
    side: along(10, 3, -1, 0, 11) },
  { ekne: along(13, 25, -1), logtun: along(2, 5, -1), asen: along(0, 11, 1),
    'tautra-ruin': along(0, 11, -1) },
  { 'tautra-ruin': along(0, 2, -1), 'tautra-taarn': along(1, 0, 1, 0, 12), frosta: along(0, 2, 1) },
  { alstadhaug: along(0, 94, 1), markabygd: along(4, 94, -1), frosta: along(0, 94, -1) },
  { markabygd: along(4, 2, 1), asen: along(0, 161, -1), alstadhaug: along(0, 161, 1) },
  { ekne: along(3, 0, 1), alstadhaug: along(0, 163, 1), asen: along(0, 163, -1) },
  { alstadhaug: along(4, 32, -1, 8.49), markabygd: along(4, 42, -1), asen: along(4, 42, 1) },
  { ekne: along(0, 167, -1, -8), levanger: along(0, 169, 1), side: [roads[0][168]] },
  { verdalsora: along(6, 10, -1), vinne: along(6, 10, 1), kapell: along(0, 190, -1, 4) },
  { levanger: along(0, 192, -1), stiklestad: along(0, 192, 1), okkenhaug: along(5, 41, -1), sul: along(20, 0, 1) },
  { vinne: along(0, 209, -1), vuku: along(0, 217, 1, -8), stiklestad: along(0, 209, 1) },
  { verdalsora: along(6, 0, 1), vuku: along(0, 216, 1), side: along(0, 216, -1, 0, 2) },
  { frosta: along(13, 0, 1), alstadhaug: along(3, 16, -1), gevik: along(3, 16, 1) },
  { levanger: along(0, 184, -1, Math.sqrt(52)), vinne: along(0, 185, 1, -Math.sqrt(52)),
    okkenhaug: along(18, 0, 1) },
  { mule: along(18, roads[18].length - 1, -1), vinne: along(5, 17, 1, -2),
    markabygd: along(19, roads[19].length - 1, -1), munkeby: along(5, 17, -1, -2) },
  { skogn: along(4, 37, -1), okkenhaug: along(19, 0, 1) },
  { kilde: along(21, 0, 1, 0, 8), sverige: along(20, 59, 1), vinne: along(20, 59, -1) },
]

test('Begge sidene peker langs riktig utgående vei i hvert kryss', () => {
  assert.equal(posts.length, junctions.length)
  const ids = new Set()
  for (const [i, post] of posts.entries()) {
    const exits = Object.keys(junctions[i]).filter((id) => id !== 'side')
    assert.equal(post.panels.length, exits.length)
    for (const id of exits) {
      const { x, z, dx, dz, target, faces } = byExit(post, id)
      assert.ok(roadDistance(...target) < 0.01, id)
      assert.ok(faces[0].name && faces[1].name === faces[0].name && faces[1].id === id)
      const [u, v] = junctions[i][id].at(-2) ?? junctions[i][id][0]
      for (const [side, face] of faces.entries()) {
        const sign = (side ? -1 : 1) * face.turn
        const projected = sign * (dx * (v - z) - dz * (u - x))
        assert.ok(projected > 0.9 * Math.hypot(u - x, v - z), [i, id, side].join())
      }
      const church = sites.find((t) => t.id === id && !t.poi)
      if (church) assert.ok(Math.hypot(x - church.x, z - church.z) >= 20, id)
      ids.add(id)
    }
  }
  const vuku = flatSigns.find((s) => s.faces[0].kind === 'fork')
  assert.deepEqual(vuku.faces.map((f) => [f.id, f.turn]), [['vera', 0], ['stiklestad', 0]])
  ids.add('vera')
  for (const site of sites.filter((s) => !s.poi || s.id === 'logtun')) assert.ok(ids.has(site.id), site.name)
})

test('Skiltet ved Alstadhaug beholder tekst og fysisk retning mens man går forbi', () => {
  const post = posts.find((s) => byExit(s, 'ekne') && byExit(s, 'levanger'))
  const oldDocument = globalThis.document
  const view = new Scene()
  // Keep the real Three.js sign meshes, only stub the canvas drawing surface.
  globalThis.document = {
    createElement: () => {
      const ctx = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => {}) })
      return { getContext: () => ctx }
    },
  }
  try {
    const update = signFaces(view, [post])
    update(-77, 72, false)
    const maps = view.children.map((m) => m.material.map)
    assert.equal(maps.length, 4)
    for (let x = -77; x >= -96; x -= 0.25) {
      update(x, 72, false)
      for (const [i, mesh] of view.children.entries()) {
        assert.equal(mesh.material.map, maps[i])
        const panel = post.panels[Math.floor(i / 2)]
        const tip = mesh.localToWorld(new Vector3(panel.faces[i % 2].turn / 2, 0, 0))
        const dir = tip.sub(mesh.position).normalize()
        // Ekne via Skogn is southwest, Levanger is east.
        if (panel.faces[0].id === 'ekne') assert.ok(dir.x < -0.6 && dir.z > 0.5)
        else assert.ok(dir.x > 0.9)
      }
    }
    update(0, 0, false)
    assert.equal(view.children.length, 0)
  } finally {
    if (oldDocument === undefined) delete globalThis.document
    else globalThis.document = oldDocument
  }
})

// Resolve the nearby instances once per sign. Bounding boxes alone give
// false hits through canopies and the open parts of a gate or porch.
function sceneryAt(sign) {
  const { x, z, base } = sign
  updateScenery(x, z, false)
  scene.updateMatrixWorld(true)
  const origin = new Vector3(x, base, z)
  const world = new Matrix4()
  const box = new Box3()
  const meshes = []
  scene.traverseVisible((object) => {
    if (!object.isMesh || object.name === 'Vann') return
    const geometry = object.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const count = object.isInstancedMesh ? object.count : 1
    for (let i = 0; i < count; i++) {
      if (object.isInstancedMesh) {
        object.getMatrixAt(i, world)
        world.premultiply(object.matrixWorld)
      } else world.copy(object.matrixWorld)
      const e = world.elements
      if (e[12] === x && e[14] === z) continue // own metal panel
      box.copy(geometry.boundingBox).applyMatrix4(world)
      if (box.max.y < base - 1.4 || box.distanceToPoint(origin) > 21) continue
      const mesh = new Mesh(geometry, object.material)
      mesh.matrixWorld.copy(world)
      mesh.name = object.name || object.parent.name || 'objekt ved ' + [e[12], e[14]].join()
      mesh.userData.bounds = box.clone()
      meshes.push(mesh)
    }
  })
  return meshes
}

test('Bygninger, andre skilt og vegetasjon gir fri sikt fra innkjøringene', () => {
  const ray = new Raycaster()
  const target = new Vector3()
  for (const [i, sign] of signs.entries()) {
    const meshes = sceneryAt(sign)
    const views = sign.panels ? junctions[i] : {
      road: [-14, -11, -9, 9, 11, 14].map((n) => roadPoint(sign.route, Math.max(0, sign.s + n))),
    }
    for (const panel of sign.panels ?? [sign]) {
      const { x, z, dx, dz, width, height, base } = panel
      for (const [id, points] of Object.entries(views)) {
        if (sign.panels && id === panel.faces[0].id) continue
        for (const [u, v] of points) {
          const offset = Math.sign((u - x) * dx + (v - z) * dz) * 0.1
          for (const h of [1.74, 2.26, 2.85]) {
            const camera = new Vector3(u, surface(u, v) + h, v)
            for (const across of [-0.47, -0.3, 0, 0.3, 0.47]) {
              for (const row of [0.16, 0.5, 0.84]) {
                target.set(
                  x - dz * width * across + dx * offset,
                  base + height * row,
                  z + dx * width * across + dz * offset,
                )
                ray.far = target.distanceTo(camera) - 0.06
                ray.set(camera, target.sub(camera).normalize())
                const possible = meshes.filter((m) => ray.ray.intersectsBox(m.userData.bounds))
                const hit = ray.intersectObjects(possible, false)[0]
                if (hit) assert.fail(hit.object.name + ' skjuler ' + panel.faces[0].name + ' fra ' + id)
              }
            }
          }
        }
      }
    }
  }
})

test('Frosta har fire skiltarmer på én stolpe, fri port og ingen stolper etter de gamle skiltene', () => {
  const [x, z] = roads[0][10]
  const nearby = signs.filter((s) => Math.hypot(s.x - x, s.z - z) < 15)
  assert.equal(nearby.length, 1)
  assert.equal(nearby[0].panels.length, 4)
  for (const { posts } of nearby)
    assert.ok(posts.every(([u]) => Math.abs(u - x) > 2))
  for (const p of [
    [-699.65, 404.3], [-700.77, 405.98], [-699.86, 408.42], [-698.17, 406.94],
    [-689.69, 402.27], [-687.88, 400.93], [-687.61, 398.64], [-689.5, 399.37],
    [-690.97, 411.32], [-690.22, 409.44],
  ]) assert.ok(free(...p), p.join())
})

test('Fra Vuku står veiviseren ved brua og ett blått Stiklestad-skilt ved kirka', () => {
  const board = posts.find((s) => byExit(s, 'vinne') && byExit(s, 'vuku'))
  const [x, z] = roads[0][209]
  assert.ok(board.posts.every(([u, v]) => u > x && Math.hypot(u - x, v - z) < 10))
  const entry = signs.filter(
    (s) => s.route === 0 && s.faces.some((f) => f.kind === 'place' && f.name === 'Stiklestad'),
  )
  assert.equal(entry.length, 1)
  assert.ok(entry[0].x < x && entry[0].z < z)
  // The separate approach from Verdalsøra still needs its own place sign.
  assert.ok(
    signs.some((s) => s.route === 6 && s.faces[1]?.name === 'Stiklestad' && s.faces[1].kind === 'place'),
  )
  // No invisible post collisions at the two former signs on the Vuku approach.
  for (const p of [
    [357.31, -83.6],
    [360.64, -84.62],
    [353.79, -102.29],
    [351.01, -100.46],
  ])
    assert.ok(free(...p))
})

test('Stedsnavn ved innkjøring og avstand til neste sted i begge retninger', () => {
  const places = new Set(
    flatSigns.flatMap((s) => s.faces.filter((f) => f.kind === 'place').map((f) => f.name)),
  )
  for (const name of [
    'Tautra',
    'Frosta',
    'Åsen',
    'Skogn',
    'Levanger',
    'Vinne',
    'Vuku',
    'Vera',
    'Verdalsøra',
    'Ytterøy',
  ])
    assert.ok(places.has(name), name)
  const main = signs
    .filter((s) => s.route === 0 && s.faces.length === 2 && s.faces[0].kind !== 'fork')
    .sort((a, b) => a.s - b.s)
  for (let i = 1; i < main.length; i++) assert.ok(main[i].s - main[i - 1].s < 110)
  for (const side of [0, 1]) {
    let previous = null
    // Both approaches see the same front on the way in to Stiklestad.
    // On the return leg the reverse side gives the distance to Vinne.
    const faces = side
      ? [...main]
          .reverse()
          .flatMap(({ faces: [front, back] }) =>
            front.kind === 'place' && front.name === 'Stiklestad' ? [front, back] : [back],
          )
      : main.map((s) => s.faces[0])
    for (const face of faces) {
      if (previous) {
        assert.equal(face.name, previous.name)
        if (face.kind === 'distance') assert.ok(face.km < previous.km)
      }
      previous = face.kind === 'distance' ? face : null
    }
    assert.equal(previous, null)
  }
  const vera = routeLength(roads[0]),
    vuku = routeLength(roads[0].slice(0, 231))
  const leg = main.filter((b) => b.s > vuku)
  assert.ok(leg.length >= 11)
  for (const {
    s,
    faces: [front, back],
  } of leg) {
    if (front.km) assert.equal(front.km, Math.round((vera - s) * 0.04))
    if (back.km) assert.equal(back.km, Math.round((s - vuku) * 0.04))
  }
})

test('Verdalsøra kapell har fri avkjørsel uten skilt eller usynlige stolper', () => {
  const chapel = sites[13]
  assert.equal(chapel.id, 'verdalsora')
  assert.equal(chapel.name, 'Verdalsøra kapell')
  const box = new Box3().setFromObject(verdalsora, true)
  assert.ok(box.max.y > 9 && box.max.y < 10 && Math.abs(box.min.y) < 0.01)
  assert.ok(box.max.x < chapel.rx && box.min.x > -chapel.rx)
  const [junction, door] = roads[12]
  assert.deepEqual(junction, roads[6][4])
  assert.ok(near(door, chapel) && free(...door))
  const arrows = posts.filter((p) => Math.hypot(p.x - junction[0], p.z - junction[1]) < 10)
  assert.equal(arrows.length, 0)
  for (const post of [
    [257.063, -128.074],
    [257.842, -130.382],
    [252.365, -130.842],
    [252.255, -128.408],
  ]) {
    assert.ok(free(...post), post.join())
  }
  const main = posts.filter((s) => byExit(s, 'verdalsora') && byExit(s, 'vinne'))
  assert.equal(main.length, 1)
  assert.ok(byExit(main[0], 'verdalsora').target[1] < main[0].z)

})
test('Alle vannflater har gyldige høyder og samsvarer med den farbare bredden', async () => {
  const { shoreDistance } = await import('../src/hydrology.js')
  let count = 0
  for (const mesh of scene.children.filter((m) => m.name === 'Vann')) {
    const { position: p, river: flow } = mesh.geometry.attributes
    assert.ok(p.array.every(Number.isFinite) && flow.array.every(Number.isFinite))
    assert.equal(flow.count, p.count)
    const indices = mesh.geometry.index.array
    for (let j = 0; j < indices.length; j += 3) {
      const a = indices[j],
        b = indices[j + 1],
        c = indices[j + 2]
      const delta = Math.max(p.getY(a), p.getY(b), p.getY(c)) - Math.min(p.getY(a), p.getY(b), p.getY(c))
      assert.ok(delta < 1.2, 'Uventet sprang i vannhøyde')
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3,
        z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3
      assert.ok(shoreDistance(x, z) > -0.001)
      if (!Number.isFinite(roadMesh.deck(x, z))) assert.ok(!free(x, z))
      count++
    }
  }
  assert.ok(count > 100000)
})
