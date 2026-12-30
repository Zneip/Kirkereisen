import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// Both the overview trial and the 3D fields use the same cargo and crops.
export function farmModels() {
  const shapes = []
  function paint(g, shade, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const color = new T.Color(shade)
    const attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, color.r, color.g, color.b)
    g.setAttribute('color', attr)
    shapes.push(g)
  }
  function box(color, x, y, z, w, h, d, ...rot) {
    paint(new T.BoxGeometry(w, h, d), color, x, y, z, ...rot)
  }
  function round(color, x, y, z, r, h, rx = 0) {
    paint(new T.CylinderGeometry(r, r, h, 14), color, x, y, z, rx)
  }

  function batchGeometry() {
    const result = mergeGeometries(shapes)
    for (const part of shapes) part.dispose()
    shapes.length = 0
    return result
  }
  function baleModel() {
    round(0xdfa63b, 0, 0.89, 0, 0.91, 1.44, Math.PI / 2)
    for (const s of [-1, 1]) {
      round(0xf5c967, 0, 0.89, s * 0.736, 0.79, 0.057, Math.PI / 2)
      round(0xc58e37, 0, 0.89, s * 0.768, 0.56, 0.036, Math.PI / 2)
      round(0xefbd5a, 0, 0.89, s * 0.791, 0.42, 0.023, Math.PI / 2)
      round(0x9a6330, 0, 0.89, s * 0.45, 0.935, 0.122, Math.PI / 2)
    }
  }
  function carrotModel() {
    for (const x of [-0.42, 0.42])
      for (const z of [-0.52, 0.52]) {
        round(0xf58123, x, 0.22, z, 0.29, 0.35)
        for (const s of [-1, 1])
          box(s > 0 ? 0x6bc439 : 0x3a9635, x, 0.65, z + 0.16 * s, 0.47, 0.69, 0.27, s * 0.62)
        box(0x97d83a, x, 0.82, z, 0.23, 0.61, 0.29)
      }
  }
  function crateModel() {
    box(0x925b32, 0, 0.43, 0, 1.55, 0.85, 1.16)
    for (const s of [-1, 1]) {
      for (const y of [0.16, 0.56, 0.88]) box(0xe3a45b, 0, y, s * 0.59, 1.62, 0.16, 0.08)
      box(0xbd8348, s * 0.72, 0.47, 0, 0.19, 0.97, 1.27)
      for (let i = -1; i <= 1; i++) box(0xff8217, 0.38 * i, 1.01, s * 0.24, 0.32, 0.27, 0.62, 0, 0.37, 0.15)
    }
  }
  return { shapes, paint, box, round, batchGeometry, carrotModel, baleModel, crateModel }
}
export function trailerLoad(vehicle, geometry, material) {
  const cargo = []

  for (let i = 0; i < 2; i++) {
    const bale = new T.Mesh(geometry, material)
    bale.rotation.y = Math.PI / 2
    bale.scale.setScalar(0.73)
    bale.position.set(0, 0.8, -2.58 - i * 1.36)
    vehicle.add(bale)
    cargo.push(bale)
  }

  return cargo
}
