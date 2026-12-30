import * as T from 'three'
import { waterTile, waterMaterial } from './water.js'
import { terrain, ground, roadMesh } from './world.js'

const { x0, z0, w, h, grid } = terrain
const color = new T.Color()

function paint(cell, x, z) {
  const m = (cell & 4095) * 0.5
  const patch =
    Math.sin(x * 0.092 + z * 0.13) + Math.sin(x * 0.06 - z * 0.045) + Math.cos(z * 0.41 - x * 0.12)
  const north = x > 720
  const base =
    m > 620
      ? 0xdce3df
      : m > 495
        ? 0x97a098
        : m > 300
          ? north
            ? 0x9caa65
            : 0x7fa357
          : x < -435
            ? 0x99c856
            : x > 330
              ? 0x8abb5c
              : 0x99c960
  return color.set(base).multiplyScalar(1 + patch * 0.036)
}
const turf = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
const gravel = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
function build(g, vertices, colors, indices, mat) {
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.setIndex(indices)
  // Three offsets shadow samples along the vertex normal even when the
  // fragment shader computes flat lighting from the face derivatives.
  geom.computeVertexNormals()
  const mesh = new T.Mesh(geom, mat)
  mesh.receiveShadow = true
  g.add(mesh)
}

// Ground, roads and water are already in world coordinates and never cast
// shadows. Cull entire regions first, then the thin boxes of their tiles.
// Keep the original tiles available to the map validation tools before play.
export function terrainView(scene, tiles) {
  const regions = new Map()
  const center = new T.Vector3()
  for (const mesh of tiles) {
    const geometry = mesh.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const box = geometry.boundingBox
    box.getCenter(center)
    const key = Math.floor(center.x / 192) + 4096 * Math.floor(center.z / 192)
    if (!regions.has(key)) regions.set(key, { bounds: new T.Box3(), members: [], active: true })
    const region = regions.get(key)
    region.bounds.union(box)
    region.members.push(mesh)
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    mesh.frustumCulled = false
  }
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    previous = new T.Matrix4()
  let ready = false
  return (camera) => {
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (ready && matrix.equals(previous)) return
    previous.copy(matrix)
    ready = true
    frustum.setFromProjectionMatrix(matrix)
    for (const region of regions.values()) {
      const intersects = frustum.intersectsBox(region.bounds)
      if (!region.active && !intersects) continue
      region.active = intersects
      for (const mesh of region.members) {
        const draw = intersects && frustum.intersectsBox(mesh.geometry.boundingBox)
        if (draw && !mesh.parent) scene.add(mesh)
        else if (!draw && mesh.parent) scene.remove(mesh)
      }
    }
  }
}

export function relief(scene, network = roadMesh, includeTile) {
  const first = scene.children.length
  const water = waterMaterial()
  // 64-unit tiles provide frustum culling even though the whole route is loaded.
  for (let j = 0; j < h - 1; j += 32)
    for (let i = 0; i < w - 1; i += 32) {
      if (includeTile && !includeTile(x0 + i * 2, z0 + j * 2)) continue
      const vertices = [],
        colors = [],
        indices = []
      const tile = waterTile(scene, water, vertices, indices, colors, (x, z) =>
        paint(ground(x, z) * 36, x, z),
      )
      const cols = Math.min(w - 1 - i, 32),
        rows = Math.min(h - 1 - j, 32)
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= cols; c++) {
          const x = x0 + 2 * (c + i),
            z = z0 + 2 * (r + j),
            cell = grid[(r + j) * w + c + i]
          vertices.push(x, terrain.heights[(r + j) * w + c + i], z)
          const { r: red, g, b } = paint(cell, x, z)
          colors.push(red, g, b)
        }
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          if (tile.cell(x0 + 2 * (c + i), z0 + 2 * (r + j))) continue
          const a = r * (cols + 1) + c,
            b = a + cols + 1
          indices.push(a, b, a + 1, b, b + 1, a + 1)
        }
      tile.finish()
      if (indices.length) build(scene, vertices, colors, indices, turf)
    }
  const roads = new Map()
  const rails = []
  function roadTile(p) {
    const key = Math.floor(p.x / 64) + Math.floor(p.z / 64) * 1024
    if (!roads.has(key)) roads.set(key, [[], [], []])
    return roads.get(key)
  }
  function polygon(tile, paint, ...points) {
    const [vertices, colors, indices] = tile
    const n = vertices.length / 3
    color.set(paint)
    for (const v of points) {
      vertices.push(v.x, v.y, v.z)
      colors.push(color.r, color.g, color.b)
    }
    indices.push(n, n + 1, n + 2)
    if (points.length === 4) indices.push(n + 1, n + 3, n + 2)
  }
  function bottom(v, bridge) {
    const y = bridge ? v.y - 0.24 : Math.min(v.y - 0.18, ground(v.x, v.z) - 0.12)
    return { x: v.x, y, z: v.z }
  }
  function side(tile, a, b, bridge) {
    polygon(tile, bridge ? 0x89573a : 0xbd955d, a, b, bottom(a, bridge), bottom(b, bridge))
  }
  const sand = 0xf3d399
  for (const { rows, radius } of network.strips) {
    let nextPost = 0, railEnd = 0
    for (let i = 1; i < rows.length; i++) {
      const p = rows[i - 1],
        q = rows[i]
      const dx = q.x - p.x,
        dz = q.z - p.z,
        len = Math.hypot(dx, dz)
      const tile = roadTile(p)
      const bridge = p.bridge || q.bridge
      const top = bridge ? (i % 2 ? 0xb27b55 : 0xd29b65) : sand
      polygon(tile, top, p.left, p.right, q.left, q.right)
      if (bridge && network.underside) {
        const underside = (v) => bottom(v, true)
        polygon(tile, 0x714338, underside(p.left), underside(p.right), underside(q.left), underside(q.right))
      }
      side(tile, p.left, q.left, bridge)
      side(tile, q.right, p.right, bridge)
      if (i === 1) side(tile, p.right, p.left, bridge)
      if (i === rows.length - 1) side(tile, q.left, q.right, bridge)
      nextPost -= len
      if (!bridge || i <= railEnd) continue
      // One fitted rail between two end posts on short, straight bridges.
      // The regular spacing can leave a single post and an overhanging beam.
      if (!p.bridge) {
        let end = i
        while (end < rows.length - 1 && rows[end].bridge) end++
        const b = rows[end], u = b.x - p.x, v = b.z - p.z, span = Math.hypot(u, v)
        if (span > 1 && span <= 4 && Math.abs(u * dz - v * dx) < 1e-6) {
          rails.push([p.x + u / 2, p.z + v / 2, u / span, v / span, radius, span])
          railEnd = end
          continue
        }
      }
      if (nextPost <= 0) {
        rails.push([p.x, p.z, dx / len, dz / len, radius])
        nextPost = 2.46
      }
    }
  }
  for (const { center, rim } of network.joins) {
    const tile = roadTile(center)
    for (let j = 1; j < rim.length; j++) {
      const a = rim[j - 1],
        b = rim[j]
      polygon(tile, center.bridge ? 0xb27b55 : sand, center, a, b)
      side(tile, a, b, center.bridge)
    }
  }
  for (const data of roads.values()) build(scene, ...data, gravel)
  return { rails, water, prepareView: terrainView(scene, scene.children.slice(first)) }
}
