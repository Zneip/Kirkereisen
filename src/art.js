import { worldFarms, inField, fieldSites } from './farm-sites.js'
import { farmAt } from './farms.js'
import { factories, peaks, clearForIndustry, inSummitClearing } from './landmarks.js'
import { clearGallery, cliff, oreBeds } from './verdalen.js'
import { onSet, installCentre, memorial, atMemorial } from './stiklestad.js'
import { byTing } from './frosta.js'
import { buildTing } from './tinghaugen.js'
import { lines } from './runs.js'
import { buildCabins } from './cabins.js'
import { stranded } from './rowboat.js'
import { shops } from './market.js'
import { cottages, farms } from './ytteroy.js'
import { bjornCenter, onLawn } from './lawn.js'
import { mule, yardPoint, houseSign, clearForYard } from './mule.js'
import { cameraFade, modelVolume } from './occlusion.js'
import { vegetation, variation } from './vegetation.js'
import { jamtland, atCamp, spring, stone, hearth } from './sul.js'
import finds from './funn.json' with { type: 'json' }
import { churchyards } from './churchyards.js'
import { plaque } from './plaque.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  towns,
  sites,
  piers,
  distance,
  ground,
  zone,
  water,
  spatial,
  surface,
  roadDistance,
  roadMesh,
  segments,
  approach,
  navigable,
} from './world.js'
import { planSigns, signFaces } from './signs.js'
import { waterHeight } from './water.js'
import { bank, node, channel, shoreDistance } from './hydrology.js'
import { relief } from './terrain.js'
import { buildFerry } from './ferry.js'

const dark = 0x314557,
  ivory = 0xfff2cf,
  gold = 0xffbd36,
  timber = 0x985036,
  red = 0xbd432e
const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
const keys = new Map()
function mesh(parent, shape, color, x, y, z) {
  if (!keys.has(color)) keys.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
  const m = new T.Mesh(shape, keys.get(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const cube = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1, 0)
const part = (g, c, x, y, z, w, h, d) => {
  const m = mesh(g, cube, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
const orb = (g, c, x, y, z, r, h = r, d = r) => {
  const m = mesh(g, ball, c, x, y, z)
  m.scale.set(r, h, d)
  return m
}
const cone = (g, c, x, y, z, r, h, n = 7) => mesh(g, new T.ConeGeometry(r, h, n), c, x, y, z)
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
// Batch the fixed scenery into one mesh per district.
function batch(parent) {
  parent.updateWorldMatrix(true, true)
  const inv = parent.matrixWorld.clone().invert(),
    list = []
  parent.traverse((m) => {
    if (!m.isMesh) return
    const geom = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    geom.deleteAttribute('uv')
    const colors = new Float32Array(geom.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i)
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    list.push(geom)
  })
  if (!list.length) return
  parent.clear()
  const m = new T.Mesh(mergeGeometries(list), material)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
}
function roof(g, x, y, z, w, d, h, c) {
  const tri = new T.Shape()
  tri.moveTo(-w / 2, 0)
  tri.lineTo(0, h)
  tri.lineTo(w / 2, 0)
  tri.closePath()
  const shape = new T.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false })
  mesh(g, shape, c, x, y, z - d / 2)
}
function cross(g, x, y, z, s) {
  part(g, gold, x, y, z, 0.085 * s, 0.7 * s, 0.085 * s)
  part(g, gold, x, y + 0.09 * s, z, 0.45 * s, 0.08 * s, 0.085 * s)
}
function ruin(g, s) {
  const tall = s.id === 'tautra-ruin'
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < (tall ? 10 - Math.abs(i) : 6 - Math.abs(i)); j++) {
      if ((i === 0 && j < 4) || (tall && j >= 5 && j <= 7 && Math.abs(i) === 1)) continue
      part(g, (j + i) % 2 ? 0x989386 : 0xb2ac96, i * 0.615, 0.23 + j * 0.46, -1.97, 0.61, 0.451, 0.57)
    }
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < (tall ? 5 : 3) + (i % 3) - i * 0.48; j++) {
        if (!tall && side === 1 && i === 3) continue
        part(
          g,
          (i + j) % 2 ? 0xaaa595 : 0x888a77,
          side * 1.88,
          j * 0.447 + 0.219,
          -1.39 + i * 0.61,
          0.58,
          0.44,
          0.6,
        )
        if (j === 0) orb(g, 0x75904a, side * 1.55, 0.24, -1.42 + i * 0.61, 0.32, 0.27)
      }
  if (!tall) for (let j = -2; j <= 2; j++) part(g, 0x8a8470, 0.34, 0.24, j * 0.62, 0.45, 0.46, 0.61)
}
function house(g, index) {
  const c = [0xf8c458, 0xc4573a, 0xffe4ac, 0x8ab3b2, 0xeca46b][index % 5]
  const h = 1.25 + (index % 3) * 0.32
  part(g, 0x978977, 0, -0.53, 0, 2.1, 1.1, 2.3)
  part(g, c, 0, h / 2, 0, 2.1, h, 2.3)
  roof(g, 0, h, 0, 2.45, 2.56, 0.95, index % 2 ? dark : 0xae412c)
  part(g, timber, 0.57, h + 0.66, -0.5, 0.29, 1, 0.3)
  part(g, ivory, 0, h - 0.14, 0, 2.22, 0.11, 2.38)
  for (const s of [-1, 1]) {
    part(g, ivory, s * 0.65, h / 2, 1.18, 0.47, 0.61, 0.06)
    part(g, dark, s * 0.65, h / 2, 1.22, 0.32, 0.45, 0.04)
    for (const z of [-0.55, 0.55]) part(g, ivory, s * 1.06, h / 2, z, 0.08, 0.5, 0.5)
  }
  part(g, [0x304f4a, 0x793227, 0x364854][index % 3], 0, 0.48, 1.17, 0.47, 0.96, 0.04)
  part(g, 0x966745, 0, 0.06, 1.282, 0.71, 0.12, 0.29)
  part(g, ivory, 0, 0.737, 1.2, 0.264, 0.246, 0.032)
  part(g, dark, 0, 1.081, 1.277, 0.83, 0.1, 0.51).rotation.x = 0.22
  part(g, 0x76655c, 0.57, h + 1.19, -0.5, 0.39, 0.126, 0.39)
  for (const side of [-1, 1]) {
    for (const z of [-1.12, 1.12]) part(g, ivory, side * 1.03, h / 2, z, 0.108, h, 0.124)
    for (const z of [-0.55, 0.55]) {
      part(g, 0x385768, 1.113 * side, h / 2, z, 0.032, 0.39, 0.39)
      part(g, ivory, 1.141 * side, h / 2, z, 0.03, 0.41, 0.035)
      part(g, ivory, 1.141 * side, h / 2, z, 0.03, 0.035, 0.41)
    }
    part(g, ivory, 0.65 * side, h / 2, 1.25, 0.035, 0.45, 0.022)
    part(g, ivory, 0.65 * side, h / 2, 1.25, 0.35, 0.035, 0.022)
    part(g, ivory, 0.58 * side, h / 2, -1.163, 0.54, 0.612, 0.052)
    part(g, 0x446572, 0.58 * side, h / 2, -1.207, 0.412, 0.475, 0.039)
    part(g, ivory, 0.58 * side, h / 2, -1.23, 0.033, 0.47, 0.025)
    part(g, ivory, 0.56 * side, h + 0.483, 1.296, 1.61, 0.089, 0.07).rotation.z = -0.651 * side
  }
  if (index % 2 === 0) {
    part(g, ivory, 0, h + 0.333, 1.294, 0.454, 0.42, 0.053)
    part(g, 0x385768, 0, h + 0.333, 1.324, 0.336, 0.311, 0.036)
  }
  for (let j = 0; j < 9; j++) part(g, c, j * 0.22 - 0.88, h / 2, 1.152, 0.033, h, 0.034)
}
const { tree, spruce, shrub, wildflowers } = vegetation(mesh)

// Use the same boughs as the forest spruce. All bulbs and garlands share
// one unlit mesh, so even a grove at night needs no extra scene lights.
function christmasTree(spruceModel) {
  const root = new T.Group()
  const fir = spruceModel.clone()
  fir.scale.set(0.89, 0.62, 0.89)
  fir.position.y = -0.16
  root.add(fir)
  const lights = group(root)
  const colors = [0xff395c, 0xffdf55, 0x52d6ff, 0xff80d7, 0x5effad]
  for (const [j, [r, y]] of [[1.57,1.21],[1.344,2.15],[1.051,3.115],[0.73,4.18]].entries()) {
    const n = j === 3 ? 7 : 14
    const point = (i) => {
      const a = i * Math.PI * 2 / n + j * 0.69
      const d = r * 0.89 * (i % 2 && n === 14 ? 0.86 : 0.99)
      return new T.Vector3(Math.cos(a)*d, y*0.62 - 0.14 + 0.085*Math.sin(3*a), Math.sin(a)*d)
    }
    for (let i = 0; i < n; i++) {
      const a = point(i), b = point(i+1)
      const c = a.clone().lerp(b, 0.5)
      const wire = part(lights, 0xf5bf53, c.x, c.y, c.z, 0.018, 0.018, a.distanceTo(b))
      wire.lookAt(b)
      orb(lights, colors[(i + j*3) % colors.length], a.x, a.y - 0.045, a.z, 0.076, 0.092, 0.076)
    }
  }
  batch(lights)
  const bright = new T.MeshBasicMaterial({ vertexColors: true })
  lights.children[0].material = bright
  // Alternate the facets of a folded gold star, with a bright central ridge.
  const vertices = [], tones = []
  function ray(i) {
    const a = i * Math.PI / 5, r = i % 2 ? 0.176 : 0.41
    return [-Math.sin(a)*r, Math.cos(a)*r, 0]
  }
  for (let i = 0; i < 10; i++) {
    vertices.push(0,0,0.14, ...ray(i), ...ray(i+1))
    const tint = new T.Color(i % 2 ? 0xffad19 : 0xffeb66)
    tones.push(1,1,0.78, ...tint.toArray(), ...tint.toArray())
  }
  const star = new T.BufferGeometry()
  star.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  star.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  const topper = new T.Mesh(star, bright)
  topper.position.y = 3.96
  topper.name = 'Julestjerne'
  root.add(topper)
  return root
}

// Share the geometry and materials of each species across planted trees.
export function nursery() {
  const models = [[spruce, 0], [spruce, 1], [tree, 0], [tree, 2]].map(([draw, kind]) => {
    const parent = new T.Group()
    draw(parent, kind)
    batch(parent)
    return parent
  })
  models.push(christmasTree(models[0]))
  return models
}

// One shared parcel for the church grounds and the rotating action button.
export function christmasParcel() {
  const box = new T.Group(), lid = new T.Group()
  const gold = 0xffc337, light = 0xffea88
  part(box, 0xc4142e, 0, .165, 0, .67, .33, .56)
  part(box, gold, 0, .165, 0, .107, .334, .57)
  part(box, gold, 0, .165, 0, .68, .334, .106)
  batch(box)
  part(lid, 0xf5313a, 0, .36, 0, .716, .105, .604)
  part(lid, light, 0, .36, 0, .11, .116, .614)
  part(lid, gold, 0, .36, 0, .724, .114, .11)
  for (const side of [-1, 1]) {
    const loop = mesh(lid, new T.TorusGeometry(.087, .024, 5, 10), light, side*.113, .497, 0)
    loop.scale.set(1.38, .72, 1)
    loop.rotation.z = side*.45
    part(lid, gold, side*.117, .44, .063, .23, .028, .07).rotation.y = side*-.52
  }
  orb(lid, 0xffaa15, 0, .48, 0, .076)
  batch(lid)
  lid.name = 'Gavelokk'
  box.add(lid)
  return box
}

function townhouse(g, i) {
  const fishmonger = i === 10,
    smith = i === 11
  const shop = i >= 5
  const c = smith
    ? 0x943d36
    : fishmonger
      ? 0x4e939a
      : [0xe8ae47, 0xac4836, 0xffefc6, 0x76b2ae, 0xed966b][i % 5]
  const h = !smith && i % 3 === 2 ? 2.46 : 4.21
  part(g, 0xa89a86, 0, -0.71, 0, 5.3, 1.45, 3.64)
  part(g, c, 0, h / 2, 0, 5.3, h, 3.64)
  const top = group(g, 0, h, 0)
  top.rotation.y = Math.PI / 2
  roof(top, 0, 0, 0, 4.11, 5.66, 1.58, i % 2 ? 0x495364 : 0xae5136)
  part(g, 0x774230, 1, h + 1.44, 0, 0.53, 1.29, 0.57)
  for (const x of [-2.56, 2.56]) part(g, ivory, x, h / 2, 1.8, 0.13, h, 0.23)
  for (const y of [0.13, h - 0.12, 2.17]) part(g, ivory, 0, y, 1.82, 5.42, 0.14, 0.19)
  for (let j = -2; j <= 2; j++)
    for (let y = 1.17; y < h; y += 1.99) {
      const x = j * 1.02
      if (shop && y < 2 && j !== 0) continue
      if (j === 0 && y < 2) {
        part(g, 0x245853, 0, 0.93, 1.84, 0.84, 1.83, 0.15)
        part(g, 0xe1bd7a, 0, 1.49, 1.95, 0.55, 0.39, 0.05)
        part(g, timber, 0, 0.12, 2.06, 1.2, 0.22, 0.52)
        continue
      }
      part(g, ivory, x, y, 1.836, 0.78, 1.29, 0.11)
      part(g, 0x385b68, x, y, 1.915, 0.59, 1.08, 0.055)
      part(g, ivory, x, y, 1.95, 0.043, 1.1, 0.047)
      part(g, ivory, x, y + 0.12, 1.95, 0.62, 0.048, 0.057)
      part(g, ivory, x, y - 0.68, 1.92, 0.86, 0.09, 0.25)
    }
  for (const side of [-1, 1]) {
    part(g, ivory, side * 2.55, h / 2, -1.83, 0.15, h, 0.19)
    part(g, ivory, side * 2.66, h + 0.01, 0, 0.14, 0.14, 3.84)
    for (let y = 1.14; y < h; y += 1.89) {
      for (const z of [-0.87, 0.87]) {
        part(g, ivory, side * 2.667, y, z, 0.081, 1.22, 0.81)
        part(g, 0x456068, side * 2.72, y, z, 0.05, 1.02, 0.62)
        part(g, ivory, side * 2.753, y, z, 0.02, 0.99, 0.044)
        part(g, ivory, side * 2.753, y + 0.12, z, 0.02, 0.061, 0.61)
      }
      for (const x of [0.59, 1.79]) {
        part(g, ivory, side * x, y, -1.83, 0.81, 1.27, 0.08)
        part(g, 0x405665, side * x, y, -1.89, 0.64, 1.05, 0.045)
        part(g, ivory, side * x, y, -1.92, 0.06, 1, 0.02)
      }
    }
    for (const z of [-1, 1])
      part(g, ivory, side * 2.844, h + 0.795, z, 0.08, 0.14, 2.62).rotation.x = z * 0.648
    if (i % 2) {
      part(g, c, side * 1.37, h + 0.496, 1.211, 1.19, 1.06, 1.24)
      roof(g, side * 1.37, h + 1, 1.225, 1.406, 1.5, 0.536, 0x485665)
      part(g, ivory, side * 1.37, h + 0.609, 1.85, 0.638, 0.702, 0.071)
      part(g, 0x45585e, side * 1.37, h + 0.609, 1.9, 0.502, 0.58, 0.051)
      part(g, ivory, side * 1.37, h + 0.609, 1.943, 0.033, 0.58, 0.025)
    }
  }
  for (let j = 0; j < Math.floor(h / 0.21); j++) part(g, c, 0, 0.1 + j * 0.21, 1.827, 5.25, 0.032, 0.028)
  part(g, 0x695247, 1, h + 2.053, 0, 0.666, 0.168, 0.677)
  if (shop) {
    const stripe = smith
      ? 0x57405c
      : fishmonger
        ? 0x1a4761
        : [0x963e32, 0x1b6256, 0x2d4863, 0x964337][i % 4]
    for (const side of [-1, 1]) {
      part(g, ivory, 1.49 * side, 1, 1.89, 1.91, 1.58, 0.165)
      part(g, 0x32535c, 1.49 * side, 1, 1.987, 1.74, 1.41, 0.09)
      part(g, ivory, 1.49 * side, 1.27, 2.04, 1.74, 0.062, 0.06)
      part(g, ivory, 1.49 * side, 1, 2.04, 0.05, 1.41, 0.06)
      for (let j = 0; j < 4; j++)
        part(
          g,
          [0xc38f52, 0xf6bd54, 0xf2dbb2, 0xae6746][(j + i) % 4],
          side * (0.91 + j * 0.369),
          0.48,
          2.06,
          0.26,
          0.19 + 0.1 * (j % 3),
          0.07,
        )
    }
    if (smith) {
      part(g, 0x3f3049, 0, 3.225, 1.988, 1.938, 1.04, 0.154)
      // A gilded ring and a brilliant-cut stone above the door.
      mesh(g, new T.TorusGeometry(0.318, 0.079, 6, 24), gold, 0, 3.134, 2.13)
      mesh(g, new T.OctahedronGeometry(0.213), 0x8ef9f2, 0, 3.454, 2.18).scale.set(1.23, 0.91, 1)
      for (const side of [-1, 1])
        for (let j = 0; j < 3; j++)
          mesh(g, new T.OctahedronGeometry(0.123), gold, side * (0.99 + j * 0.5), 0.91, 2.1)
    }
    if (fishmonger) {
      // Silver cod above the striped awning and two slatted boxes on the pavement.
      const fish = (x, y, z, k) => {
        const f = group(g, x, y, z)
        f.scale.setScalar(k)
        orb(f, 0xd7f5ea, 0, 0, 0, 0.58, 0.245, 0.1)
        orb(f, 0x376684, 0, 0.091, 0, 0.54, 0.173, 0.11)
        cone(f, 0x437998, -0.56, 0, 0, 0.21, 0.32, 4).rotation.z = -Math.PI / 2
        cone(f, 0x46819c, -0.11, 0.212, 0, 0.138, 0.196, 4)
        orb(f, ivory, 0.34, 0.04, 0.103, 0.08)
        orb(f, 0x142c40, 0.358, 0.046, 0.155, 0.043)
        return f
      }
      part(g, 0x163b50, 0, 3.225, 1.988, 1.938, 1.04, 0.154)
      fish(0.08, 3.226, 2.09, 1.18)
      for (const side of [-1, 1]) {
        const mid = 1.58 * side
        part(g, 0x6c452c, mid, 0.22, 2.43, 1.39, 0.61, 0.62)
        for (let j = 0; j < 3; j++) part(g, 0xc58548, mid, 0.115 + j * 0.16, 2.761, 1.415, 0.126, 0.081)
        for (const end of [-1, 1]) part(g, 0xe6b775, mid + end * 0.632, 0.27, 2.81, 0.113, 0.59, 0.059)
        part(g, 0xd6eeea, mid, 0.54, 2.446, 1.312, 0.092, 0.618)
        for (let j = -1; j <= 1; j++) fish(mid + j * 0.38, 0.637, 2.46, 0.47).rotation.y = 1.17
      }
    }
    for (let j = -7; j <= 7; j++) {
      const color = j % 2 ? ivory : stripe
      part(g, color, j * 0.34, 1.973, 2.17, 0.343, 0.1, 0.82).rotation.x = 0.29
      part(g, color, j * 0.34, 1.805, 2.545, 0.343, 0.199, 0.064)
    }
  } else if (i % 2)
    for (const side of [-1, 1]) {
      part(g, 0x3a7464, side * 1.56, 0.61, 2, 0.98, 0.24, 0.3)
      for (let j = -1; j <= 1; j++) orb(g, j === 0 ? gold : red, side * 1.56 + j * 0.31, 0.81, 2, 0.156)
    }
}
function tractor(g) {
  const green = 0x357c50
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      const radius = j < 0 ? 0.71 : 0.45
      for (const [x, r, c, d] of [
        [0.82, radius, 0x222e33, 0.42],
        [1.04, radius * 0.63, 0xf5b930, 0.08],
        [1.09, radius * 0.25, 0x8b6a45, 0.05],
      ]) {
        mesh(g, new T.CylinderGeometry(r, r, d, 14), c, s * x, radius, j * 1.06).rotation.z = Math.PI / 2
      }
    }
  part(g, 0x343e45, 0, 0.61, 0, 1.17, 0.38, 3.02)
  part(g, green, 0, 1.08, 0.77, 1.28, 0.84, 1.96)
  part(g, 0x303e43, 0, 1.06, 1.77, 1.13, 0.63, 0.09)
  for (let i = -2; i <= 2; i++) part(g, 0x708989, i * 0.15, 1.01, 1.83, 0.059, 0.48, 0.09)
  for (const s of [-1, 1]) {
    orb(g, 0xffdf88, s * 0.47, 1.39, 1.81, 0.116)
    part(g, green, s * 0.77, 1.52, -1.03, 0.72, 0.13, 1.67)
    part(g, gold, 0.65 * s, 1.25, 0.84, 0.04, 0.074, 1.65)
    for (const z of [-1.4, -0.18]) part(g, 0x27373b, s * 0.66, 1.94, z, 0.089, 1.55, 0.09)
  }
  part(g, 0x77b7bc, 0, 1.97, -0.79, 1.32, 1.32, 1.23)
  part(g, green, 0, 2.73, -0.79, 1.69, 0.23, 1.71)
  part(g, dark, 0.45, 1.96, 0.73, 0.12, 1.08, 0.12)
  orb(g, 0xff8e20, 0.61, 2.97, -1.24, 0.137, 0.19)
}
function barn(g) {
  part(g, 0x988d78, 0, -0.92, 0, 6.32, 1.99, 8.42)
  part(g, red, 0, 1.67, 0, 6.3, 3.4, 8.4)
  roof(g, 0, 3.36, 0, 6.91, 9.13, 2.65, dark)
  part(g, ivory, 0, 1.53, 4.23, 3.42, 3.1, 0.14)
  part(g, 0x823324, 0, 1.46, 4.33, 3.11, 2.94, 0.16)
  for (const s of [-1, 1]) {
    part(g, ivory, s * 3.08, 1.69, 4.2, 0.15, 3.4, 0.15)
    part(g, ivory, 0, 1.48, 4.444, 0.14, 4, 0.08).rotation.z = s * 0.81
  }
  part(g, ivory, 0, 3.37, 4.23, 6.47, 0.15, 0.18)
  part(g, 0xf3c777, 0, 4.38, 4.29, 0.93, 0.91, 0.09)
  mesh(g, new T.CylinderGeometry(1.57, 1.59, 7.2, 12), 0xbac0b8, 4.7, 1.6, -1.36)
  cone(g, dark, 4.7, 5.81, -1.36, 1.85, 1.31, 12)
  for (let j = 0; j < 6; j++)
    mesh(g, new T.CylinderGeometry(1.618, 1.618, 0.076, 12), 0x797f7e, 4.7, j * 0.91, -1.36)
  for (const side of [-1, 1]) {
    part(g, ivory, side * 3.078, 1.687, -4.192, 0.181, 3.4, 0.181)
    part(g, ivory, 0, 1.546, -4.24, 2.935, 3.064, 0.17)
    part(g, 0x833727, 0, 1.5, -4.357, 2.694, 2.944, 0.14)
    part(g, ivory, 0, 1.5, -4.436, 0.12, 3.84, 0.073).rotation.z = side * 0.73
    for (let j = -1; j <= 1; j++) {
      part(g, ivory, side * 3.175, 2.146, j * 2.2, 0.106, 1.007, 1.25)
      part(g, 0x384b56, side * 3.255, 2.146, j * 2.2, 0.08, 0.845, 1.08)
      part(g, ivory, side * 3.3, 2.146, j * 2.2, 0.05, 0.82, 0.072)
    }
  }
}
// Positive local X is the tip. Both printed faces follow this same outline.
function signBlade(g, width, height, y) {
  const w = width / 2 - 0.02, h = height / 2 - 0.016
  const outline = new T.Shape()
  outline.moveTo(-w, -h)
  outline.lineTo(w - h, -h)
  outline.lineTo(w, 0)
  outline.lineTo(w - h, h)
  outline.lineTo(-w, h)
  outline.closePath()
  const shape = new T.ExtrudeGeometry(outline, { depth: 0.125, bevelEnabled: false })
  shape.translate(0, 0, -0.0625)
  return mesh(g, shape, 0x73828a, 0, y, 0)
}

function lamp(g) {
  part(g, 0x284642, 0, 1.57, 0, 0.105, 3.14, 0.105)
  part(g, 0x284642, 0, 0.3, 0, 0.24, 0.6, 0.24)
  part(g, 0xffde92, 0, 3.31, 0, 0.39, 0.59, 0.39)
  cone(g, dark, 0, 3.74, 0, 0.46, 0.34, 4).rotation.y = Math.PI / 4
}
function produce(g, i) {
  if (i === 2) {
    for (let s = 0; s < 5; s++)
      part(
        g,
        0xeab545,
        Math.sin(s * 5) * 0.16,
        0.48,
        Math.cos(s * 5) * 0.16,
        0.14,
        0.94,
        0.13,
      ).rotation.z = Math.sin(s * 5) * 0.23
  } else {
    orb(g, i ? 0x6e993e : 0x468147, 0, 0.16, 0, 0.39, 0.23, 0.33)
    orb(g, i ? 0xd0e56c : 0x82bd53, 0, 0.34, 0, 0.281, 0.271, 0.26)
    if (i) orb(g, 0x9acc57, 0.24, 0.22, 0, 0.16, 0.19)
  }
}
function trailPost(g) {
  part(g, timber, 0, 0.86, 0, 0.119, 1.84, 0.12)
  part(g, ivory, 0, 1.58, 0, 0.139, 0.42, 0.15)
  part(g, red, 0, 1.58, 0, 0.145, 0.23, 0.16)
  part(g, red, 0, 1.84, 0, 0.135, 0.11, 0.134)
}
export function landscape(
  scene,
  tower,
  levanger,
  verdalsora,
  churches,
  yardLibrary,
  landmarks,
  muleHome,
  localModels,
  clearRamp,
) {
  const { rails, water: waterMat, prepareView } = relief(scene)
  const blocked = spatial(),
    trees = new Map(),
    fruitSpots = [],
    rocks = [],
    businesses = []
  const fade = cameraFade(scene)
  const singles = []
  function separate(x, z, y = ground(x, z), label) {
    const g = group(scene, x, y, z)
    singles.push({ g, label })
    return g
  }
  const groups = new Map(),
    templates = new Map(),
    copies = new Map()
  function add(x, z, y = ground(x, z)) {
    const key = Math.floor(x / 45) + ',' + Math.floor(z / 45)
    if (!groups.has(key)) groups.set(key, group(scene))
    return group(groups.get(key), x, y, z)
  }
  function reserve(x, z, r, h, canopy = r) {
    const item = [x, z, r, h, canopy]
    blocked.add(item, x, z, x, z, 17)
    return item
  }
  // Run the original generator against its own road network. New roads
  // clear only local instances, never shifting the IDs used in older saves.
  let seeding = true, alongBorder = false
  function free(x, z, r) {
    return (
      (zone(x, z, seeding) === 0 || zone(x, z, seeding) === 5) &&
      shoreDistance(x, z, seeding) < -Math.min(2.9, r + 0.22) &&
      roadDistance(x, z, seeding) > r + 1.88 &&
      sites.every((s) => Math.hypot(s.x - x, s.z - z) > r + s.radius + 0.53) &&
      piers.every((p) => distance(p, [x, z]) > r + 4) &&
      blocked.at(x, z).every(([a, b, w]) => (a - x) ** 2 + (b - z) ** 2 > (w + r + 0.32) ** 2)
    )
  }
  // Build each repeated prop once, then instance within small, separately culled regions.
  const dummy = new T.Object3D()
  function stamp(fn, i, x, z, size = 1, angle = 0, y = ground(x, z), length = size) {
    const id = fn.name + i
    if (!templates.has(id)) {
      const parent = new T.Group()
      fn(parent, i)
      const inside = fn === tree || fn === spruce || fn === boulder ? modelVolume(parent) : null
      batch(parent)
      templates.set(id, { geom: parent.children[0].geometry, inside })
    }
    const foliage = fn === tree || fn === spruce || fn === shrub
    const detail = fn === shrub || fn === produce || fn === wildflowers || fn === shingle || fn === sedge
    const cellSize = detail ? 32 : 52
    const key =
      id +
      ':' +
      Math.floor(x / cellSize) +
      ',' +
      Math.floor(z / cellSize) +
      (fn === boulder && clearGallery(x, z) ? ':gallery' : '')
    if (!copies.has(key)) copies.set(key, { ...templates.get(id), matrices: [], detail, foliage })
    dummy.position.set(x, y, z)
    dummy.rotation.y = angle
    dummy.scale.set(length, size, size)
    if (foliage) dummy.scale.y *= 0.81 + 0.29 * variation(z, x)
    dummy.updateMatrix()
    const batchCopy = copies.get(key)
    const index = batchCopy.matrices.push(dummy.matrix.clone()) - 1
    if (fn === tree || fn === spruce || fn === boulder || fn === townhouse)
      return { batchCopy, index, height: dummy.scale.y }
  }
  let seed = 1729
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const lotObstacles = []
  const oldClearance = []
  for (const s of sites) {
    const { x, z } = s,
      g = separate(x, s.buildingZ, ground(x, z))
    if (s.id === 'kapell') g.rotation.y = Math.PI
    if (s.model === 'bell' || s.id === 'levanger' || s.id === 'verdalsora') {
      const asset = (s.id === 'levanger' ? levanger : s.id === 'verdalsora' ? verdalsora : tower).clone()
      g.add(asset)
      if (s.id === 'gevik') {
        for (let j = -2; j <= 2; j++) part(g, ivory, j * 0.82, 0.52, -1.91, 0.1, 1, 0.1)
        part(g, ivory, 0, 0.71, -1.91, 3.76, 0.1, 0.12)
      }
      if (s.id === 'tautra-taarn') {
        for (const a of [-1, 1])
          for (let j = 0; j < 3; j++) orb(g, 0xa3a399, 1.71 * a, 0.19, j * 0.64 - 0.7, 0.27, 0.28)
      }
    } else if (s.model === 'ruin') ruin(g, s)
    else g.add(churches.getObjectByName(s.id).clone())
    if (s.id === 'stiklestad') {
      // Keep the old wall and memorial footprint only while seeding scenery.
      // Changing random draws here would shift saved tree and ore IDs elsewhere.
      for (const side of [-1, 1])
        for (const offset of [-1.6, 0.05, 1.69, 3.21]) {
          oldClearance.push(reserve(x + side * 5.5, z + offset, 0.73, 0.9))
        }
      oldClearance.push(reserve(x - 4.52, z + 7.47, 1.26, 3.5))
    }
    if (s.id === 'levanger') {
      for (const side of [-1, 1]) {
        for (const z of [6, 14, 21]) stamp(lamp, 0, side < 0 ? -6 : z === 6 ? 3.25 : 9.5, z)
      }
    } else if (s.model === 'bell' || s.model === 'ruin') {
      part(g, 0xe5cf9d, 0, 0.026, 3.88, 1.81, 0.052, 2.62)
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const hedge = group(g, side * 3.09, 0, j * 0.86 - 1.9)
          hedge.rotation.y = j * 2.4
          hedge.scale.setScalar(0.77)
          shrub(hedge, j % 2 === 0 ? 2 : side === 1 ? 0 : 1)
        }
    }
  }
  for (const [x, z, ux, uz, r, span] of rails) {
    for (const side of [-1, 1]) {
      const px = x - uz * (r - 0.11) * side,
        pz = z + ux * (r - 0.11) * side
      // Leave the entrance to Vuku open on the church side of the bridge.
      if (sites.some((s) => s.id === 'vuku' && Math.abs(px - s.x) < 1.25 && Math.abs(pz - s.z) < 4.76))
        continue
      const g = separate(px, pz, surface(px, pz))
      g.rotation.y = Math.atan2(ux, uz)
      for (const offset of span ? [0.1 - span / 2, span / 2 - 0.1] : [0]) {
        part(g, timber, 0, 0.07, offset, 0.16, 1.81, 0.16)
        part(g, ivory, 0, 0.94, offset, 0.2, 0.16, 0.2)
      }
      part(g, 0x86553b, 0, 0.67, 0, 0.12, 0.12, span ?? 2.68)
    }
  }
  piers.forEach(([x, z], i) => {
    const g = separate(x, z, 0)
    g.rotation.y = i ? Math.PI : 0
    for (let j = 0; j < 12; j++)
      part(g, j % 2 ? 0xbb865a : 0xd89c65, 0, 0.018, 1.85 - j * 0.291, 3.49, 0.17, 0.274)
    for (const side of [-1, 1])
      for (const t of [-1.28, 1.58]) {
        part(g, timber, side * 1.57, -0.13, t, 0.23, 1.69, 0.23)
        part(g, ivory, side * 1.57, 0.72, t, 0.25, 0.15, 0.25)
      }
    part(g, dark, 1.73, 1.65, 0, 0.11, 3.3, 0.11)
    part(g, red, 2.36, 2.98, 0, 1.31, 0.62, 0.12)
    part(g, ivory, 2.36, 2.98, 0.07, 0.8, 0.12, 0.05)
    const lifering = mesh(g, new T.TorusGeometry(0.41, 0.12, 6, 14), 0xe46532, -1.53, 0.67, 1.73)
    lifering.rotation.y = 0.63
  })

  // Shops share traditional timber walls. The lettering remains separate from the instanced facades.
  function shop(i, x, z, angle, size = 1) {
    const slot = stamp(townhouse, 5 + i, x, z, size, angle)
    if (typeof document === 'undefined') return
    const g = group(scene, x, ground(x, z), z)
    g.rotation.y = angle
    g.scale.setScalar(size)
    businesses.push(g)
    const label = plaque(
      g,
      ['Bakeri', 'Bokhandel', 'Kafé', 'Blomster', 'Landhandel', 'Fiskehandel', 'Gullsmed'][i],
      3.45,
      0.538,
      '#fff3cd',
      ['#324844', '#65332c', '#244254', '#495d40', '#65332c', '#123e59', '#473450'][i],
    )
    if (label) {
      label.position.set(0, 2.283, 1.997)
      const labels = (slot.batchCopy.labels ??= [])
      labels[slot.index] = (visible) => {
        label.visible = visible
      }
    }
  }
  // Kirkegata, pastel timber facades and harbour sheds.
  for (const [x, z, side, type] of [
    [shops[1].x, shops[1].wall, 1, 5],
    [20.4, 2.5, 1, 1],
    [shops[4].x, shops[4].wall, 1, 6],
    [37.5, 2.5, 1, -2],
    [20.2, 13.48, -1, 3],
    [31.7, 13.48, -1, 4],
    [37.6, -7, -1, -3],
    [shops[2].x, shops[2].wall, 1, 5],
    [shops[5].x, shops[5].wall, 1, 6],
    [232.4, -132, 1, 0],
    [246, -120.5, -1, 1],
    [239.6, -120.5, -1, 3],
  ]) {
    if (!free(x, z, 2.68)) continue
    if (type >= 0) shop(type, x, z, side > 0 ? 0 : Math.PI)
    else stamp(townhouse, -type, x, z, 1, side > 0 ? 0 : Math.PI)
    reserve(x, z, 2.91, 5.97)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (side > 0 ? 14 : 13.5),
        z = 12.5 + 6.35 * i
      if (i === 1) shop(side === 1 ? 2 : 0, x, z, (-side * Math.PI) / 2)
      else stamp(townhouse, i + (side + 1), x, z, 1, (-side * Math.PI) / 2)
      reserve(x, z, 3.06, 5.4)
    }
  }
  for (const [x, z, a, i] of [
    [-15, 3, 1.57, 2],
    [-15, -4, 1.57, 0],
    [-15, -10, 1.57, 1],
    [15, 3, 0, 4],
    [22, 3, 0, 2],
    [4, -10, 0, 3],
    [11, -10, 0, 0],
  ]) {
    if (!free(x, z, 2.86)) continue
    stamp(townhouse, i, x, z, 1, a)
    reserve(x, z, 3.04, 5.9)
  }
  for (const [name, a, b] of towns) {
    if (name === 'Levanger' || name === 'Frosta') continue
    for (let j = 0; j < 47; j++) {
      const x = a + Math.round(rng() * 8 - 4) * 5.9,
        z = b + Math.round(rng() * 8 - 4) * 5.9
      if (!free(x, z, 2.31)) continue
      const urban = name === 'Verdalsøra' || name === 'Skogn'
      if (name === 'Verdalsøra' && j % 4 === 1) shop(j % 5, x, z, Math.atan2(a - x, b - z), 0.76)
      else if (urban) stamp(townhouse, j % 5, x, z, 0.76, ((j % 4) * Math.PI) / 2)
      else stamp(house, j % 5, x, z, 1.39, rng() * 0.5)
      reserve(x, z, 2.24, 4.1)
    }
  }

  // Terraced vegetable beds on Frosta, cornfields and red farms around the river.
  const fields = spatial()
  function plot(x, z, vegetables, angle) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle)
    const at = (a, b) => [x + dx * a + dz * b, z - dz * a + dx * b]
    if (!free(x, z, 6.15) || fields.at(x, z).some(([a, b]) => Math.hypot(a - x, b - z) < 16))
      return false
    const center = ground(x, z)
    for (const a of [-6, 0, 6])
      for (const b of [-6, 0, 6]) {
        const p = at(a, b)
        if (water(zone(...p, seeding)) || Math.abs(ground(...p) - center) > 1.56 || roadDistance(...p, 'legacy') < 2.45)
          return false
      }
    // Keep the random stream and temporary reservations of the former field.
    if (onSet(x, z)) {
      for (let i = 0; i < 117; i++) rng()
      const [a, b] = at(7, 1)
      if (free(a, b, 1.81)) lotObstacles.push(reserve(a, b, 1.82, 2.9))
      fields.add([x, z], x, z, x, z, 16)
      return true
    }
    const replaced = worldFarms && inField(x, z)
    const g = add(x, z, center)
    g.rotation.y = angle
    for (let j = -4; j <= 4; j++) {
      for (let k = -6; k <= 6; k++) {
        const [px, pz] = at(j * 1.25, k * 0.9),
          size = 0.84 + rng() * 0.32
        // Trim both soil and crops against newer roads. The midpoint check
        // drops isolated tips across the road. Keep the original forest seed.
        if (replaced || (worldFarms && inField(px, pz, .8))) continue
        if (byTing(px,pz,.55) || roadDistance(px, pz) < 2.55 || roadDistance((x + px) / 2, (z + pz) / 2) < 2) continue
        const level = ground(px, pz)
        part(
          g,
          vegetables ? 0x95673d : 0xbe9844,
          j * 1.25,
          level - center - 0.18,
          k * 0.9,
          1.04,
          0.55,
          1.01,
        )
        stamp(produce, vegetables ? (j + 4) % 2 : 2, px, pz, size, angle, level + 0.11)
      }
    }
    const [tx, tz] = at(7, 1)
    if (free(tx, tz, 1.81)) {
      // Playable tractors are parked by localJobs, with the same footprint.
      const moved = worldFarms && (fieldSites[farmAt(tx,tz)?.id] || inField(tx,tz,2))
      if (!moved && !farmAt(tx, tz)) stamp(tractor, 0, tx, tz, 1, angle + 0.26)
      const stall = reserve(tx, tz, 1.82, 2.9)
      if (moved) lotObstacles.push(stall)
    }
    fields.add([x, z], x, z, x, z, 16)
    return true
  }
  for (const [x, z] of [
    [-706, 409],
    [-683, 397],
    [-685, 419],
    [-708, 409],
    [-697, 419],
    [-722, 398],
    [-755, 460],
    [-776, 445],
  ])
    plot(x, z, true, 0)
  for (const s of segments) {
    if (s.extension) continue
    const d = s.length
    for (let k = 0; k < d; k += 12) {
      const u = s.x + (s.dx * k) / d,
        v = s.z + (s.dz * k) / d
      if (u < -800 || u > 604) continue
      const side = rng() < 0.5 ? 1 : -1
      const x = u + (side * 16 * s.dz) / d,
        z = v - (side * 16 * s.dx) / d
      if (u < -485 && rng() < 0.63) plot(x, z, true, Math.atan2(s.dx, s.dz))
      else if ((u > 170 || u < -80) && rng() < 0.22) plot(x, z, false, Math.atan2(s.dx, s.dz))
      else if (rng() < 0.27 && free(x, z, 6)) {
        // Test foundation corners and the silo on the rotated plot before building.
        const angle = Math.atan2(u - x, v - z),
          dx = Math.cos(angle),
          dz = Math.sin(angle)
        const level = ground(x, z)
        const base = [
          [-3.2, -4.3],
          [-3.2, 4.3],
          [3.2, -4.3],
          [3.2, 4.3],
          [6.3, -1.36],
        ]
        if (
          base.some(([a, b]) => {
            const px = x + a * dx + b * dz,
              pz = z - a * dz + b * dx
            return water(zone(px, pz, seeding)) || Math.abs(ground(px, pz) - level) > 1.5
          })
        )
          continue
        stamp(barn, 0, x, z, 1, angle)
        reserve(x, z, 5.93, 6.3)
      }
    }
  }
  function boulder(g) {
    orb(g, 0x9da28f, 0, 0.24, 0, 0.95, 0.79, 0.77)
  }
  // Find each arrival before planting. Leave a narrow clearing from the camera to the entrance.
  const arrival = sites.map((s) => {
    const [x, z] = approach(s, (x, z) => navigable(blocked, x, z))
    const dx = x - s.x,
      dz = z - s.z,
      len = Math.hypot(dx, dz)
    return { x: s.x, z: s.z, ux: dx / len, uz: dz / len, length: len + 7 }
  })
  function inView(x, z, r, cameraOnly = false) {
    return arrival.some((a) => {
      const dx = x - a.x,
        dz = z - a.z
      if (Math.abs(dx) > a.length + r || Math.abs(dz) > a.length + r) return false
      const depth = dx * a.ux + dz * a.uz
      return (
        depth > (cameraOnly ? a.length - 8 : 0) &&
        depth < a.length + r &&
        Math.abs(dx * a.uz - dz * a.ux) < r + 1.8
      )
    })
  }
  const signs = planSigns(blocked, fields, inView)
  const updateSigns = signFaces(scene, signs)
  const verges = spatial()
  // Changing a single free() result during seeding changes the random
  // sequence for the entire forest. Keep the original clearings local to
  // plant(), then install only the posts that are actually in the scene.
  const planting = spatial()
  for (const sign of planSigns(blocked, fields, inView, { planting: true }))
    planting.add(sign, sign.x, sign.z, sign.x, sign.z, 16)
  const signPosts = []
  for (const sign of signs) {
    const { x, z, width, height, base, posts } = sign
    const g = separate(x, z, base, (visible) => updateSigns.show(sign, visible))
    for (const panel of sign.panels ?? [sign]) {
      const y = panel.base - base + panel.height / 2
      const plate = sign.panels
        ? signBlade(g, panel.width, panel.height, y)
        : part(g, 0x73828a, 0, y, 0, panel.width - 0.045, panel.height - 0.04, 0.125)
      plate.rotation.y = Math.atan2(-panel.dx, -panel.dz)
    }
    for (const [u, v] of posts) {
      const h = base - ground(u, v)
      const top = sign.panels ? height + 0.1 : 0.14
      part(g, 0x8397a2, u - x, (top - h) / 2, v - z, 0.106, h + top, 0.106)
      part(g, 0x566a78, u - x, 0.04 - h, v - z, 0.208, 0.23, 0.208)
      if (sign.panels) part(g, 0x506372, 0, top, 0, 0.155, 0.075, 0.155)
      signPosts.push([u, v, 0.15, h + height, width * 0.28])
    }
    // Keep the two sight lines clear of new tree crowns and trail markers.
    verges.add(sign, x, z, x, z, 16)
    if (sign.sightFrom) {
      const [u, v] = sign.sightFrom
      const length = distance([x, z], sign.sightFrom)
      const sight = {
        x: (x + u) / 2,
        z: (z + v) / 2,
        dx: (u - x) / length,
        dz: (v - z) / length,
        width: width / 2,
        reach: length / 2,
      }
      verges.add(sight, x, z, u, v, width)
    }
  }
  // Project a potential obstruction onto each approach to the post.
  function coversSign(s, x, z, padding = 0.35) {
    return s.views?.some(([a, b]) => {
      const dx = s.x - a,
        dz = s.z - b
      const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)
      return t > 0 && t < 1 && Math.hypot(x - a - dx * t, z - b - dz * t) < t * s.width / 2 + padding
    })
  }
  function nearSign(x, z, r, layout = verges) {
    return layout.at(x, z).some((s) => {
      const u = x - s.x,
        v = z - s.z
      if (s.panels) return Math.hypot(u, v) < s.width / 2 + r || coversSign(s, x, z, Math.max(0.35, r))
      return (
        Math.abs(u * s.dx + v * s.dz) < (s.reach ?? 9) + r &&
        Math.abs(u * s.dz - v * s.dx) < s.width * 0.5 + r
      )
    })
  }
  // A mix of deciduous trees near the fjord, dense spruce and exposed rock towards Vera.
  const hiddenPlants = new Set()
  function plant(x, z) {
    if (Math.abs(x) < 10 && z > -14 && z < 38) return
    if (Math.abs(x + 696) < 9 && z > 391 && z < 428) return
    // Preserve the random sequence (and tree IDs) outside the added shoreline.
    const land = zone(x, z, seeding)
    if (land === 4 || water(land)) return
    const inland = x > 615,
      size = (0.78 + rng() * 0.86) * (inland ? 1.3 : 1.12)
    if (!free(x, z, size * 0.83) || fields.at(x, z).some(([a, b]) => Math.hypot(a - x, b - z) < 9))
      return
    const gap = size * 0.83 + 0.15 + 0.32
    if (planting.at(x, z).some((s) => s.posts.some(([a, b]) => Math.hypot(a - x, b - z) <= gap))) return
    const rock = ground(x, z) > 29 || rng() < (inland ? 0.16 : 0.076)
    const pine = inland || ground(x, z) > 12 || rng() < 0.34
    const angle = rng() * 6.28,
      canopy = size * (rock ? 0.74 : pine ? 1.43 : 1.03)
    if (inView(x, z, canopy) || nearSign(x, z, canopy, planting)) return
    plantModel(x, z, rock, pine, size, angle, canopy)
  }
  function plantModel(x, z, rock, pine, size, angle, canopy, orchard = false) {
    const v = variation(x, z)
    // Keep the original placement stream and tree IDs. A few lowland
    // deciduous trees carry apples instead of permanent decorative berries.
    const apple = orchard ||
      !rock &&
      !pine &&
      (x === -8.21 ||
        (Math.hypot(x + 3.6, z - 29.5) > 12 &&
          roadDistance(x, z) < 34 &&
          variation(x + 61, z + 37) < 0.17))
    const kind = apple ? 3 : rock ? 0 : pine ? Number(v < 0.285) : v < 0.52 ? 0 : v < 0.77 ? 1 : 2
    const slot = stamp(rock ? boulder : pine ? spruce : tree, kind, x, z, size, angle)
    const item = reserve(
      x,
      z,
      rock ? size * 0.74 : size * 0.41,
      rock ? 1 : slot.height * (pine ? (kind ? 5.85 : 6.32) : kind === 1 ? 3.81 : 3.29),
      canopy,
    )
    // Reserve the old space until planting finishes, preserving all tree IDs.
    // Leave space for the mower handle and keep the canopy off the last row.
    const verge = roadDistance(x, z)
    const mowerClearance = !rock && (onLawn([x, z], 2) || onLawn([x, z], 4, bjornCenter))
    if (
      (worldFarms && inField(x,z,canopy + 3.1)) ||
      mowerClearance || atCamp(x, z, canopy) || water(zone(x, z)) ||
      byTing(x, z, canopy) ||
      lines.some(({point: [a,b],u,v}) =>
        Math.abs((x-a)*u + (z-b)*v) < 1.85 + canopy && Math.abs((z-b)*u - (x-a)*v) < 7) ||
      distance([x, z], stranded) < 4.8 ||
      (verge < canopy + 1.6 && (zone(x, z) === 5 || roadDistance(x, z, true) > verge)) ||
      (rock && clearRamp?.(x,z,canopy)) ||
      (!rock && (onSet(x, z) || atMemorial(item) || inSummitClearing(x, z, canopy))) ||
      clearGallery(x, z) ||
      cliff(x, z) ||
      clearForIndustry(x, z) ||
      clearForYard(x, z) ||
      nearSign(x, z, canopy)
    ) {
      hiddenPlants.add(slot.batchCopy.matrices[slot.index])
      item.retired = true
      lotObstacles.push(item)
    }
    if (rock && !item.retired) rocks.push({ item, slot })
    if (!rock) {
      if (alongBorder) item.border = true
      item.tree = Math.round(x * 100) + ',' + Math.round(z * 100)
      trees.set(item.tree, Object.assign(slot, { item }))
      if (apple && !item.retired) fruitSpots.push({ x, z, size, height: slot.height, tree: item, angle })
    }
  }
  for (const s of segments) {
    if (s.extension) continue
    for (let j = 0; j < s.length * (s.x > 615 ? 3.8 : 1.45); j++) {
      const t = rng(),
        side = (rng() < 0.5 ? -1 : 1) * (4 + rng() * 49)
      const x = s.x + s.dx * t + (s.dz / s.length) * side,
        z = s.z + s.dz * t - (s.dx / s.length) * side
      plant(x, z)
    }
    for (let j = 0; j < s.length * 0.61; j++) {
      const t = rng(),
        side = (rng() < 0.5 ? -1 : 1) * (2.18 + rng() * 1.85)
      const x = s.x + s.dx * t + (s.dz / s.length) * side,
        z = s.z + s.dz * t - (s.dx / s.length) * side
      if (free(x, z, 0.34) && roadDistance(x, z) > 2 && Math.hypot(x, z) > 8) flowers(x, z)
    }
    if (s.main && s.length > 9)
      for (let k = 3; k < s.length; k += 18) {
        const x = s.x + (s.dx * k + s.dz * 2.17) / s.length,
          z = s.z + (s.dz * k - s.dx * 2.17) / s.length
        if (
          !water(zone(x, z)) &&
          Math.hypot(x, z) > 28 &&
          // A tall trail marker can cover the first arrow even across the street.
          roadDistance(x, z) > 1.62 &&
          !nearSign(x, z, 0.3) &&
          !verges.at(x, z).some((s) => coversSign(s, x, z)) &&
          sites.every((site) => Math.hypot(x - site.x, z - site.z) > site.radius + 0.3)
        )
          stamp(trailPost, 0, x, z)
      }
  }
  for (let j = 0; j < 46000; j++) {
    const x = rng() * 2500 - 1000,
      z = rng() * 950 - 385
    if (x > 620 || rng() < 0.45) plant(x, z)
  }
  // Additions go after the old forest so previous saves retain the same stumps.
  seeding = false
  // Loose groups behind the new bank leave both approaches open.
  for (const [x, z] of [[-254, 489], [-251, 491], [-228, 494], [-224, 495],
    [-221, 492], [-199, 495], [-191, 493], [-188, 495], [-163, 492], [-139, 487]]) {
    const size = 0.8 + 0.47 * variation(x, z)
    if (free(x, z, size)) plantModel(x, z, false, true, size, variation(z, x) * 6.28, size * 1.43)
  }
  for (const [x, z, variant, angle, size] of cottages) {
    stamp(house, variant, x, z, size, angle)
    reserve(x, z, 1.39 * size, 3.2 * size)
    // A pair of low flower beds frames the steps on the seaward facade.
    for (const side of [-1, 1]) {
      const u = x + size * (side * 0.88 * Math.cos(angle) + 1.58 * Math.sin(angle))
      const v = z + size * (1.58 * Math.cos(angle) - side * 0.88 * Math.sin(angle))
      stamp(wildflowers, variant % 4, u, v, 0.84, angle)
    }
  }
  // Adjacent segments share the same cross section, even on a bend.
  function stripOnGround(path, width, color) {
    const [x, z] = path[0]
    const points = [], faces = []
    const headings = path.slice(1).map(([u, v], i) => Math.atan2(v - path[i][1], u - path[i][0]))
    const sides = path.map((_, i) => {
      const a = headings[i - 1] ?? headings[0], b = headings[i] ?? headings.at(-1)
      const scale = width / (2 * (1 + Math.cos(b - a)))
      return [-(Math.sin(a) + Math.sin(b)) * scale, (Math.cos(a) + Math.cos(b)) * scale]
    })
    for (let j = 1; j < path.length; j++) {
      const n = Math.ceil(distance(path[j - 1], path[j]) * 4)
      for (let k = j === 1 ? 0 : 1; k <= n; k++) {
        const mix = (arr, i) => T.MathUtils.lerp(arr[j - 1][i], arr[j][i], k / n)
        for (let col = 0; col <= 6; col++) {
          const side = col / 3 - 1
          const u = mix(path, 0) + side * mix(sides, 0), v = mix(path, 1) + side * mix(sides, 1)
          const id = points.length / 3
          points.push(u - x, ground(u, v) + 0.036, v - z)
          if (id >= 7 && col > 0) faces.push(id - 8, id - 7, id, id - 8, id, id - 1)
        }
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geom.setIndex(faces)
    geom.computeVertexNormals()
    mesh(add(x, z, 0), geom, color, 0, 0, 0)
  }
  for (const [i, farm] of farms.entries()) {
    const [x, z, angle, size] = farm.barn
    stamp(barn, 0, x, z, size, angle)
    // Separate footprints keep the open area between barn and farmhouse walkable.
    for (const u of [-1.68, 1.68])
      for (const v of [-2.65, 0, 2.65])
        reserve(x + size * (u * Math.cos(angle) + v * Math.sin(angle)),
          z + size * (v * Math.cos(angle) - u * Math.sin(angle)), size * 1.92, 6 * size)
    reserve(x + size * (4.7 * Math.cos(angle) - 1.36 * Math.sin(angle)),
      z - size * (4.7 * Math.sin(angle) + 1.36 * Math.cos(angle)), 1.59 * size, 6.4 * size)
    const [tx, tz, yaw] = farm.tractor
    stamp(tractor, 0, tx, tz, 0.82, yaw)
    reserve(tx, tz, 1.3, 2.43)
    const [a, b] = farm.field
    for (let row = -4; row <= 4; row++) {
      const u = a + row * 0.98
      stripOnGround([[u, b - 4], [u, b + 4]], 0.85, i ? 0xad813f : 0x99643f)
      for (let k = -4; k <= 4; k++)
        stamp(produce, i ? 2 : (row + 4) % 2, u, b + k * 0.89, 0.77 + variation(u, k) * 0.2)
    }
    stripOnGround(farm.lane, 1.86, 0xd9b87e)
    fields.add(farm.field, a, b, a, b, 10)
  }
  for (const post of signPosts) reserve(...post)
  for (const [p, r, h] of [[stone, 0.55, 3], [spring, 0.81, 0.55], [hearth, 0.64, 0.6]])
    reserve(...p, r, h)
  const clearings = spatial()
  for (const p of [...finds.coins, ...finds.sheep, ...finds.fishing.map((f) => f.bank),
    peaks[0].sheep, ...peaks.flatMap((s) => [s.cairn, s.point])])
    clearings.add(p, p[0], p[1], p[0], p[1], 4)
  function flowers(x, z) {
    const v = variation(x, z)
    const kind = Math.floor(variation(Math.floor(x / 6), Math.floor(z / 6)) * 4)
    stamp(wildflowers, v > 0.8 ? (kind + 1) % 4 : kind, x, z, 0.7 + 0.49 * variation(z, x), v * 6.28)
  }
  function scrub(x, z, size, trailDistance = 0, berry = false) {
    if (worldFarms && inField(x,z,size)) return false
    const r = 0.82 * size
    if (
      !free(x, z, r) ||
      nearSign(x, z, r) ||
      clearings.at(x, z).some(([u, v]) => Math.hypot(x - u, z - v) < r + 1.54) ||
      fields.at(x, z).some(([a, b]) => Math.hypot(a - x, b - z) < 9)
    )
      return
    if (atCamp(x, z, r)) return
    const v = variation(x, z)
    const raspberry = berry || trailDistance > 0 || variation(x - 9, z + 67) < 0.2
    if (raspberry)
      fruitSpots.push({ x, z, size, height: size * (0.81 + 0.29 * variation(z, x)), trailDistance })
    stamp(shrub, raspberry || v < 0.47 ? 2 : v < 0.74 ? 0 : 1, x, z, size, v * 6.28)
    const u = x + Math.cos(v * 6.28) * r,
      b = z + Math.sin(v * 6.28) * r
    if (v < 0.78 && free(u, b, 0.35)) flowers(u, b)
    return true
  }
  // The Inndalen farms and orchards use a separate pass. Never advance the
  // original forest seed or change an existing stump, coin or sheep ID.
  const room = (x, z, r) => free(x, z, r) && !atCamp(x, z, r) && !nearSign(x, z, r) &&
    !inSummitClearing(x, z, r) && !clearings.at(x, z).some(([a,b]) => Math.hypot(x-a,z-b) < r + 2)
  alongBorder = true
  let nextBerry = 22, nextApple = 46, nextCabin = 60, nextFarm = 130, meter = 0
  for (let i = 1; i < jamtland.length; i++) {
    const [x,z] = jamtland[i - 1], [u,v] = jamtland[i], len = Math.hypot(u-x, v-z)
    const yaw = Math.atan2(u-x, v-z)
    for (let t = 0; t < len; t += 2) {
      const m = meter + t
      const side = (off) => [x + ((u-x)*t + (v-z)*off)/len, z + ((v-z)*t - (u-x)*off)/len]
      for (const dir of [-1,1]) {
        if (m >= nextBerry && scrub(...side(3.2*dir), 1.03, 0, true)) nextBerry = m + 46
        const [a,b] = side(dir * 4.65)
        if (m >= nextApple && room(a,b,1.25)) {
          plantModel(a,b,false,false,1.38,yaw,1.44,true)
          nextApple = m + 73
        }
        const [h,k] = side(8.6*dir)
        if (m >= nextCabin && m < 1150 && room(h,k,2.42) &&
            Math.abs(ground(h+1,k+1)-ground(h-1,k-1)) < 0.51) {
          stamp(house, i%5, h,k,1.24,yaw-dir*Math.PI/2)
          reserve(h,k,1.83,4.2)
          nextCabin = m + (Math.abs(m-715)<42 || Math.abs(m-1055)<32 ? 13 : 74)
        }
        const [a1,b1] = side(15*dir)
        if (m >= nextFarm && m < 1100 && room(a1,b1,6.1) &&
            [[4,4],[-4,4],[4,-4],[-4,-4]].every(([a,b]) => Math.abs(ground(a1+a,b1+b)-ground(a1,b1))<0.85)) {
          stamp(barn, 0, a1,b1,0.84,yaw-dir*Math.PI/2)
          reserve(a1,b1,4.8,5.3)
          const [a2,b2] = side(28*dir)
          if (room(a2,b2,7)) plot(a2,b2,false,yaw)
          nextFarm = m + 182
        }
        const [a3,b3] = side(dir*(6 + variation(m,dir)*22))
        if (room(a3,b3,1.65) && ground(a3,b3)<29)
          plantModel(a3,b3,false,true,1.08+variation(m,i)*0.5,yaw,2.1)
      }
    }
    meter += len
  }
  alongBorder = false
  // Space raspberries by distance along the finished Vuku–Vera road. Try the
  // opposite shoulder or the next stretch if a river, sign or coin is in the way.
  const vera = sites.find((s) => s.id === 'vera'),
    vuku = sites.find((s) => s.id === 'vuku')
  const path = roadMesh.strips.find((r) => r.main && r.path.at(-1)[0] === vera.x).path
  let along = 0,
    nextPatch = 22,
    side = 1
  for (let i = path.findIndex(([x]) => x >= vuku.x) + 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [x, z] = path[i]
    const length = Math.hypot(x - a, z - b)
    const end = along + length
    for (; nextPatch <= end; nextPatch += 1.5) {
      const t = (nextPatch - along) / length
      for (const offset of [2.85 * side, -2.85 * side, 3.35 * side, -3.35 * side]) {
        const u = a + t * (x - a) + (offset * (z - b)) / length,
          v = b + t * (z - b) - (offset * (x - a)) / length
        if (Math.hypot(u - 1192, v + 127.25) < 7 || Math.hypot(u - vera.x, v - vera.z) < 10) continue
        if (scrub(u, v, 1.04, nextPatch)) {
          side = -Math.sign(offset)
          nextPatch += 44.5
          break
        }
      }
    }
    along = end
  }
  for (const [x, z, size] of [
    [-8.21, 18, 1.51],
    [-8.6, 29.34, 1.32],
  ]) {
    if (free(x, z, size * 0.83) && !nearSign(x, z, size))
      plantModel(x, z, false, false, size, variation(x, z) * 6.28, size * 1.03)
  }
  for (const [x, z] of [
    [-7.23, 23.65],
    [0.76, 26.6],
    [-8.22, 25.15],
    [2.62, 18.36],
    [-6.76, 16.27],
    [1.68, 22.17],
  ])
    scrub(x, z, 1.09)
  for (const s of segments) {
    for (let j = 0; j < s.length * 0.29; j++) {
      const v = variation(s.x + j, s.z)
      const side = (v < 0.5 ? -1 : 1) * (3.05 + variation(s.z, s.x + j) * 5.8)
      const t = variation(s.z + j, s.x + 14)
      const x = s.x + s.dx * t + (s.dz * side) / s.length,
        z = s.z + s.dz * t - (s.dx * side) / s.length
      scrub(x, z, 0.6 + variation(z, x) * 0.78)
    }
  }
  for (const { item } of trees.values()) {
    const [x, z] = item
    if (variation(z + 12, x) < 0.225) scrub(x + 1.72, z - 0.87, 0.83)
  }
  // Low clusters soften the edge of the stream without blocking the path.
  function shingle(g, i) {
    orb(g, i ? 0x777976 : 0x7f8175, 0, 0, 0, 0.44, 0.31, 0.34)
    orb(g, 0xa9a798, 0.39, -0.027, 0.14, 0.23, 0.174, 0.22)
    if (i) orb(g, 0xc4bca3, -0.35, -0.069, -0.2, 0.26, 0.192, 0.205)
    orb(g, 0x939988, -0.25, -0.032, 0.31, 0.155, 0.109, 0.142)
    orb(g, 0xc4baa5, 0.29, -0.034, -0.32, 0.128, 0.097, 0.117)
  }
  function sedge(g, i) {
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        h = 0.36 + 0.25 * (1 + Math.sin(j * 1.31)) * (i ? 0.96 : 0.6)
      const blade = cone(
        g,
        [0x879635, 0xb2bc49, 0x507b38][j % 3],
        0.18 * Math.cos(a),
        h * 0.36,
        0.18 * Math.sin(a),
        0.061,
        h,
        4,
      )
      blade.rotation.z = -Math.cos(a) * 0.45
      blade.rotation.x = Math.sin(a) * 0.47
    }
    if (i)
      for (const s of [-1, 1]) {
        part(g, 0x70903c, s * 0.1, 0.365, 0, 0.035, 0.73, 0.035)
        orb(g, 0x925932, s * 0.1, 0.7, 0, 0.053, 0.135, 0.053)
      }
  }
  for (let z = -226; z <= 489; z++)
    for (let x = -885; x <= 1335; x++) {
      const i = node(x, z),
        d = bank(i)
      if (d < -0.56 || d > 0.7) continue
      const onWater = channel(i)
      const river =
        onWater === 3 ||
        [node(x + 1, z), node(x - 1, z), node(x, z + 1), node(x, z - 1)].some((p) => channel(p) === 3)
      if (rng() > (river ? 0.31 : 0.1)) continue
      const r = roadDistance(x, z)
      if (r < 2.54 || r > 12 || nearSign(x, z, 0.33) || piers.some((p) => distance([x, z], p) < 5.5))
        continue
      if (onWater && d < 0.66) {
        stamp(
          shingle,
          rng() < 0.5 ? 0 : 1,
          x,
          z,
          0.51 + rng() * 0.8,
          rng() * 6.28,
          waterHeight(x, z) + 0.009,
        )
      } else if (!onWater && !inView(x, z, 0.24)) {
        stamp(sedge, rng() < 0.34 ? 1 : 0, x, z, 0.58 + rng() * 0.53, rng() * 6.28)
      }
    }
  // Add Frosta after seeding the landscape so tree and ore IDs stay unchanged.
  for (const store of [shops[0], shops[3]]) {
    shop(store.smith ? 6 : 5, store.x, store.wall, 0)
    reserve(store.x, store.wall, 2.91, 5.97)
  }
  for (const ob of oldClearance) ob.cut = true
  const monument = buildMemorial(scene, separate)
  const assembly = buildTing(scene, separate, reserve, mesh)
  reserve(...memorial, 1.32, 3.5)
  const yards = churchyards(yardLibrary, blocked, add, mesh, stamp, shrub, wildflowers)
  for (const item of lotObstacles) item.cut = true
  if (localModels) {
    installCentre(localModels, separate, ground, surface, scene)
    buildCabins(localModels, separate, ground)
  }
  if (muleHome) installYard(scene, muleHome, separate, add, reserve)
  for (const { x, z, id, size } of oreBeds) {
    const slot = stamp(boulder, 0, x, z, size, x * 2.4, ground(x, z) + 0.045)
    slot.batchCopy.gallery = true
    rocks.push({ item: reserve(x, z, size * 0.73, size), slot, galleryId: id })
  }
  groups.forEach(batch)
  const steam = landmarks ? installLandmarks(scene, landmarks, separate) : () => {}
  for (const { g, label } of singles) {
    // A single vertex-painted mesh is already batched in Blender.
    const child = g.children[0]
    if (
      g.children.length === 1 &&
      child.isMesh &&
      child.material.vertexColors &&
      child.geometry.attributes.color
    ) {
      child.castShadow = child.receiveShadow = true
    } else batch(g)
    // Keep text out of the geometry batch, but move and fade it with its owner.
    if (label?.isObject3D) g.attach(label)
    const show = label?.isObject3D ? (visible) => (label.visible = visible) : label
    fade.track(g.children[0], undefined, undefined, show, true, null, g)
  }
  // Keep only nearby instances in the scene graph. Three otherwise walks even
  // hidden objects for the matrix updates on every frame.
  const localScenery = group(scene)
  const districts = new Map()
  const instanceBounds = new T.Sphere()
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  const place = new T.Vector3()
  function districtFor({ center, radius }, distance) {
    const key = Math.floor(center.x / 80) + 4096 * Math.floor(center.z / 80)
    if (!districts.has(key))
      districts.set(key, { bounds: new T.Box3(), chunks: [], fixed: [], active: false })
    const district = districts.get(key)
    const reach = radius + distance
    district.bounds.expandByPoint(place.set(center.x - reach, 0, center.z - reach))
    district.bounds.expandByPoint(place.set(center.x + reach, 0, center.z + reach))
    return district
  }
  function freeze(root) {
    root.updateMatrixWorld(true)
    root.traverse(obj => {
      obj.matrixAutoUpdate = obj.matrixWorldAutoUpdate = false
    })
  }
  // Keep fixed roots in the initial scene for compilation. Include the full
  // model radius, far plane, camera offset and the 3 m scenery update interval.
  const reach = 165
  for (const root of [...groups.values(), ...singles.map(s => s.g)]) {
    freeze(root)
    const bounds = new T.Box3().setFromObject(root).getBoundingSphere(new T.Sphere())
    const district = districtFor(bounds, reach)
    district.fixed.push({ root, center: bounds.center, radius: bounds.radius })
    district.active = true
  }
  businesses.forEach(freeze)
  for (const copy of copies.values()) {
    const { geom, matrices, detail } = copy
    const mesh = new T.InstancedMesh(geom, material, matrices.length)
    if (copy.gallery) mesh.layers.enable(1)
    copy.slots = []
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    mesh.boundingSphere = new T.Sphere()
    if (!geom.boundingSphere) geom.computeBoundingSphere()
    matrices.forEach((m, i) => {
      const x = m.elements[12],
        z = m.elements[14]
      if (
        hiddenPlants.has(m) ||
        (detail && (clearGallery(x, z) || onSet(x, z))) ||
        clearForIndustry(x, z) ||
        clearForYard(x, z)
      ) {
        mesh.setMatrixAt(i, hidden)
        return
      }
      // A retired instance at zero scale must not stretch a distant chunk to the origin.
      mesh.boundingSphere.union(instanceBounds.copy(geom.boundingSphere).applyMatrix4(m))
      mesh.setMatrixAt(i, m)
      if (!detail || copy.foliage)
        copy.slots[i] = fade.track(mesh, i, m, copy.labels?.[i], false, copy.inside)
      if (copy.foliage) {
        const tone = variation(m.elements[12] + 4, m.elements[14] - 3)
        mesh.setColorAt(i, new T.Color(0.78 + 0.38 * tone, 0.85 + 0.21 * tone, 1.025 - 0.32 * tone))
      }
    })
    mesh.castShadow = !detail
    mesh.receiveShadow = !detail
    copy.mesh = mesh
    if (mesh.boundingSphere.isEmpty()) continue
    const district = districtFor(mesh.boundingSphere, detail ? 45 : 104)
    district.chunks.push({ mesh, detail })
  }
  function updateScenery(x, z, limited, view) {
    const solid = view?.solid ?? (limited ? 55 : 104)
    const fixed = view?.fixed ?? reach
    // District bounds include the original draw distance. Only pad the
    // broad phase by the extra reach, then check the actual object radius.
    const extra = Math.max(0, solid - 104, fixed - reach)
    updateSigns(x, z, limited)
    for (const b of businesses) b.visible = (x - b.position.x) ** 2 + (z - b.position.z) ** 2 < 43 ** 2
    place.set(x, 0, z)
    for (const district of districts.values()) {
      const near = extra ? district.bounds.distanceToPoint(place) <= extra : district.bounds.containsPoint(place)
      if (!near && !district.active) continue
      district.active = near
      for (const { root, center, radius } of district.fixed) {
        const visible = near && (x - center.x) ** 2 + (z - center.z) ** 2 < (radius + fixed) ** 2
        if (visible && !root.parent) scene.add(root)
        else if (!visible && root.parent) root.removeFromParent()
      }
      for (const { mesh, detail } of district.chunks) {
        const { center, radius } = mesh.boundingSphere
        const d = (x - center.x) ** 2 + (z - center.z) ** 2
        const nearby = d < (radius + (detail ? (limited ? 25 : 45) : solid)) ** 2
        if (nearby && !mesh.parent) localScenery.add(mesh)
        else if (!nearby && mesh.parent) mesh.removeFromParent()
        mesh.castShadow = !detail && d < (radius + 23) ** 2
      }
    }
  }
  function fell(id, cut = true) {
    const entry = trees.get(id)
    if (!entry || entry.item.retired) return false
    const {
      item,
      index,
      batchCopy: { slots },
    } = entry
    item.cut = cut
    fade.cut(slots[index], cut)
    return true
  }
  return {
    blocked,
    monument: monument.children[0],
    assembly: assembly.children[0],
    fade,
    steam,
    updateScenery,
    prepareView,
    signs,
    waterMat,
    trees,
    fruitSpots,
    rocks,
    fell,
    rails,
    businesses,
    yards,
  }
}
function buildMemorial(scene, separate) {
  const [x, z] = memorial, y = ground(x, z)
  const inscription = group(scene, x, y, z)
  const stone = separate(x, z, y, inscription)
  inscription.rotation.y = stone.rotation.y = -0.46
  // Sink the plinth into the rise, with a level top clear of the uphill corner.
  part(stone, 0x7d7c71, 0, -0.08, 0, 2.46, 0.88, 1.95)
  part(stone, 0xaaa28d, 0, 0.54, 0, 2.13, 0.39, 1.56)
  part(stone, 0x8a8474, 0, 1.99, 0, 1.27, 2.59, 0.84)
  part(stone, 0xa7a090, 0, 3.3, 0, 1.45, 0.26, 1.08)
  mesh(stone, new T.TorusGeometry(0.36, 0.055, 5, 16), 0xe3c083, 0, 2.3, 0.44)
  cross(stone, 0, 2.19, 0.46, 1.53)
  part(stone, 0x334b41, 0, 1.26, 0.432, 1.12, 0.51, 0.06)
  if (typeof document !== 'undefined') {
    const label = plaque(inscription, '1030 – 2030', 1.09, 0.46, '#ffe2a1', '#243f39')
    label?.position.set(0, 1.26, 0.47)
  }
  return stone
}

function installYard(scene, library, separate, add, reserve) {
  for (const model of library.children) {
    const g = separate(mule.x, mule.z, mule.base)
    g.rotation.y = mule.angle
    g.name = model.name
    g.add(model.clone())
  }
  const [x, z] = houseSign
  const y = ground(x, z)
  const lettering = group(scene, x, y, z)
  const board = separate(x, z, y, lettering)
  board.rotation.y = lettering.rotation.y = mule.angle - 0.37
  for (const side of [-1, 1]) {
    const u = x + Math.cos(board.rotation.y) * side * 1.21
    const v = z - Math.sin(board.rotation.y) * side * 1.21
    reserve(u, v, 0.104, 1.96)
    part(board, 0x73422b, side * 1.21, 0.87, 0, 0.17, 2.3, 0.17)
    part(board, 0xd59d58, side * 1.21, 2.02, 0, 0.23, 0.09, 0.23)
    if (typeof document !== 'undefined') {
      const label = plaque(lettering, 'Her bor Børge', 3.13, 0.68, '#fff4c2', '#18483f', side < 0)
      if (label) label.position.set(0, 1.55, side * 0.133)
    }
  }
  part(board, 0x965630, 0, 1.55, 0, 3.25, 0.8, 0.25)
  part(board, 0xd59d58, 0, 1.97, 0, 3.36, 0.085, 0.31)

  // A paved walk and a gravel drive follow the last bit of slope down to the road.
  const patch = add(mule.x, mule.z, 0)
  for (const [u, start, end, width, stone] of [
    [-0.18, 4.72, 7.17, 1.47, true],
    [8.66, 5.15, 8.56, 3.91, false],
  ]) {
    const rows = stone ? 6 : 10
    const cols = stone ? 2 : 10
    const vertices = [],
      indices = []
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const k = vertices.length / 3
        const gap = stone ? 0.019 : 0
        for (const a of [0, 1])
          for (const b of [0, 1]) {
            const [x, z] = yardPoint(
              u + width * ((j + b) / cols - 0.5) + gap * (1 - 2 * b),
              start + (end - start) * ((i + a) / rows) + gap * (1 - 2 * a),
            )
            vertices.push(x - mule.x, ground(x, z) + 0.032, z - mule.z)
          }
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    const tile = new T.BufferGeometry()
    tile.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    tile.setIndex(indices)
    tile.computeVertexNormals()
    mesh(patch, tile, stone ? 0xcdc2ac : 0xcbbba1, 0, 0, 0)
  }
  for (const [u, v, size] of [
    [-6.47, 3.9, 1.22],
    [-5.21, 3.8, 0.93],
    [3.47, 4.09, 1.03],
    [4.96, 4.14, 1.26],
    [11.48, 5.44, 1.12],
    [11.93, 4.34, 1.4],
  ]) {
    const p = yardPoint(u, v)
    const g = add(...p)
    g.rotation.y = u
    g.scale.setScalar(size)
    shrub(g, 2)
    wildflowers(add(...yardPoint(u - 0.51, v + 0.6)), 1)
  }
}
function installLandmarks(scene, library, separate) {
  for (const s of peaks) {
    const [x, z] = s.cairn
    const model = library.getObjectByName(s.model).clone()
    const { signHeight } = model.userData
    let labels
    if (signHeight && typeof document !== 'undefined') {
      labels = group(scene, x, ground(x, z), z)
      labels.rotation.y = s.angle
      for (const [i, name] of ['Verdal', 'Inderøy', 'Steinkjer'].entries())
        for (const side of [-1, 1]) {
          const sign = plaque(labels, name, 1.55, 0.32, '#fff9da', '#135448', side < 0)
          sign?.position.set(0, signHeight - i * 0.347, side > 0 ? 0.16 : 0.056)
        }
    }
    const root = separate(x, z, ground(x, z), labels)
    root.name = 'Varde · ' + s.name
    root.rotation.y = s.angle
    root.add(model)
  }
  for (const s of factories) {
    const labelGroup = group(scene, s.x, s.base, s.z)
    labelGroup.rotation.y = s.angle
    const [x, y, z, width, height, bg] = s.label
    if (typeof document !== 'undefined') {
      const label = plaque(labelGroup, s.name, width, height, '#fffced', bg)
      if (label) label.position.set(x, y, z)
    }
    for (const obj of library.children) {
      if (!obj.name.startsWith(s.prefix + '_')) continue
      const hall = obj.name.endsWith('_hall')
      const root = obj.name.endsWith('_dekke')
        ? group(scene, s.x, s.base, s.z)
        : separate(s.x, s.z, s.base, hall ? labelGroup : null)
      root.name = s.name + ' · ' + obj.name
      root.rotation.y = s.angle
      root.add(obj.clone())
      if (obj.name.endsWith('_dekke')) batch(root)
    }
  }
  // Small, translucent steam puffs drifting from the two Skogn stacks.
  const mill = factories.find((s) => s.prefix === 'Skogn')
  const plume = group(scene, mill.x, mill.base, mill.z)
  const shape = new T.IcosahedronGeometry(1, 0)
  for (let j = 0; j < 12; j++)
    plume.add(
      new T.Mesh(
        shape,
        new T.MeshBasicMaterial({
          color: 0xfff9f1,
          transparent: true,
          depthWrite: false,
        }),
      ),
    )
  return (time, x, z) => {
    plume.visible = (x - mill.x) ** 2 + (z - mill.z) ** 2 < 92 ** 2
    if (!plume.visible) return
    plume.children.forEach((m, i) => {
      const high = i < 6
      const t = (time * 0.23 + i / 6 + (high ? 0 : 0.31)) % 1
      const scale = (high ? 0.49 : 0.32) + t * 1.27
      m.position.set(
        (high ? -3.5 : -2.18) - 3 * t * t,
        (high ? 10.24 : 7.53) + 3.9 * t,
        -(high ? 2.09 : 2.56) + Math.sin(i + t * 3) * t * 0.46,
      )
      m.scale.set(scale, scale * 0.86, scale * 0.83)
      m.material.opacity = 0.53 * Math.sin(Math.PI * t) ** 0.67 * (1 - t)
    })
  }
}
export function ferry(scene) {
  return buildFerry(group(scene), { mesh, part, batch, group })
}
