import * as T from 'three'
import { fieldSites } from './farm-sites.js'
import { depot } from './farms.js'

import { steerTractor } from './drive-controls.js'
export { steerTractor }
// Retain the original steering on the separate comparison page (plog.html).
export function steerAssistedPlough(v, dt, dx, dz) {
  steerTractor(v, dt, dx, dz)
  if (!v.steering && v.speed > 0.2) {
    // Let the wheels straighten out as the driver releases a U-turn.
    const toRow = Math.round((v.angle - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2 - v.angle
    if (Math.abs(toRow) < 0.155) v.angle += toRow * (1 - Math.exp(-7 * dt))
  }
}

// A horizontal spring keeps the horizon level and the implement in shot.
// Both distances put the entire plough above the phone's bottom edge.
export function chaseCamera(tractor) {
  const camera = new T.PerspectiveCamera(54, 1, 0.08, 180)
  let heading = tractor.angle,
    zoom = 0
  return (dt, w, h, near) => {
    const { x, z, angle } = tractor
    const diff = angle - heading
    heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-10 * dt))
    zoom += (Number(near) - zoom) * (1 - Math.exp(-6 * dt))
    const back = 11.4 - zoom * 2.6
    const height = 7.6 - zoom * 2
    const ahead = 3.6 - zoom * 1.55
    const fx = Math.sin(heading),
      fz = Math.cos(heading)
    camera.position.set(x - back * fx, height, z - back * fz)
    camera.lookAt(x + ahead * fx, 1.38, z + ahead * fz)
    if (camera.aspect !== w / h) {
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    return camera
  }
}

// Keep field axes fixed on the mini-map and rotate only the vehicle marker.
export function ploughMap(canvas, drive) {
  const ctx = canvas.getContext('2d')
  const { cells, done, tractor } = drive
  const [x, z] = cells[0]
  const parking = fieldSites[drive.job.id]?.parking
  const hay = drive.job.id === 'rundball'
  const carrots = drive.job.id === 'gulrot'
  const map = document.createElement('canvas')
  map.width = canvas.width
  map.height = canvas.height
  const base = map.getContext('2d')
  let worked = -1
  let stamp
  return () => {
    const load = drive.row.load
    const progress = done.size * 3 + (load?.length ?? 0)
    const key = [
      Math.round(tractor.x * 6),
      Math.round(tractor.z * 6),
      Math.round(tractor.angle * 40),
      progress,
    ].join()
    if (stamp === key) return
    stamp = key
    if (worked !== progress) {
      base.setTransform(6, 0, 0, 6, 132, 75)
      base.fillStyle = '#385f40'
      base.fillRect(-22, -12.5, 44, 25)
      if (hay) {
        base.fillStyle = '#ffcc45'
        base.fillRect(depot[0] - 2.55, depot[1] - 3.35, 5.1, 6.7)
        cells.forEach(([a, b], i) => {
          if (done.has(i) || load.includes(i)) return
          base.beginPath()
          base.arc(a, b, 1.33, 0, 2 * Math.PI)
          base.fillStyle = '#fff1bb'
          base.fill()
          base.lineWidth = 0.4
          base.strokeStyle = '#bd7632'
          base.stroke()
        })
      } else {
        base.fillStyle = '#784827'
        base.fillRect(x - 0.845, z - 1.2, 1.69 * drive.job.cols, 2.4 * drive.job.rows)
        base.fillStyle = carrots ? '#a2dd52' : '#ffcf65'
        cells.forEach(([a, b], i) => {
          if (!done.has(i)) base.fillRect(a - 0.86, b - 1.09, 1.72, 2.18)
        })
      }
      if (parking) {
        base.fillStyle = '#1689be'
        base.fillRect(parking[0] - 2.7, parking[1] - 2.7, 5.4, 5.4)
        base.fillStyle = '#ffffff'
        base.textAlign = 'center'
        base.font = 'bold 4.8px sans-serif'
        base.fillText('P', parking[0], parking[1] + 1.72)
      }
      worked = progress
    }
    ctx.drawImage(map, 0, 0)
    ctx.save()
    ctx.translate(132 + 6 * tractor.x, 75 + 6 * tractor.z)
    ctx.rotate(Math.PI - tractor.angle)
    ctx.beginPath()
    ctx.moveTo(0, -15)
    ctx.lineTo(11, 10)
    ctx.lineTo(0, 6)
    ctx.lineTo(-11, 10)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#113b42'
    ctx.stroke()
    ctx.fillStyle = '#fffbed'
    ctx.fill()
    ctx.restore()
  }
}

// Leave a clear band outside the fence for the chase camera. The distant
// ridges, trees and houses share the existing static terrain draw call.
export function valley(scene, paint, box, barn) {
  scene.background = new T.Color(0x84d5f3)
  scene.fog = new T.Fog(0xc4e6f1, 32, 113)
  box(0x79ac4a, 0, -0.48, 0, 250, 0.54, 250)
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39996,
      far = i % 2 === 0
    const d = far ? 85 : 61,
      h = far ? 12 + 5 * Math.sin(a * 5) : 5 + 2.5 * Math.sin(a * 3)
    const g = new T.IcosahedronGeometry(1, 1).scale(23, h, 20)
    // The field batch uses indexed geometry.
    g.setIndex(Array.from({ length: g.attributes.position.count }, (_, k) => k))
    paint(g, far ? 0x5b839e : 0x649354, d * Math.sin(a), -1.8, d * Math.cos(a), 0, a)
  }
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39996,
      r = 39 + ((i * 11) % 13)
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    const h = 3 + (i % 5)
    box(0x795331, x, 0.95, z, 0.45, 2, 0.45)
    for (let j = 0; j < 2; j++)
      paint(
        new T.ConeGeometry(1.5 + h * 0.11 - j * 0.52, h * 0.77, 8),
        j ? 0x3e8855 : 0x226049,
        x,
        h * (0.55 + 0.33 * j),
        z,
      )
  }
  barn(37, -12, 1.12, -1.28)
  barn(-37, 10, 0.96, 1.86)
  // A white timber church on the slope across the fields.
  const cream = 0xfff3d6,
    slate = 0x394e60
  box(cream, 42, 2.5, -2, 11, 5, 5)
  box(cream, 36.5, 4, -2, 3.3, 8, 3.3)
  for (const s of [-1, 1]) {
    box(slate, 42, 5.88, -2 + s * 1.42, 11.8, 0.24, 3.58, s * 0.59)
    for (let i = 0; i < 4; i++) box(0x416582, 39 + 2.2 * i, 2.95, -2 + s * 2.51, 0.79, 2.35, 0.09)
  }
  // The doorway and belfry face the first headland.
  box(slate, 34.82, 1.43, -2, 0.12, 2.86, 1.93)
  box(0xa1422b, 34.73, 1.31, -2, 0.12, 2.62, 1.62)
  box(0x733228, 34.65, 1.31, -2, 0.065, 2.62, 0.075)
  box(0xaca998, 34.28, 0.05, -2, 1.1, 0.27, 2.6)
  for (const s of [-1, 1]) {
    box(slate, 34.82, 6.21, -2 + s * 0.48, 0.14, 1.68, 0.59)
    box(cream, 34.68, 5.32, -2 + s * 0.48, 0.32, 0.15, 0.89)
    box(slate, 34.46, 3.25, -2 + s * 0.57, 1.57, 0.21, 1.5, s * 0.56)
  }
  box(0xa76a37, 34.72, 4.49, -2, 0.18, 1.1, 0.13)
  box(0xa76a37, 34.72, 4.72, -2, 0.18, 0.13, 0.83)
  paint(new T.ConeGeometry(2.43, 6.7, 8), slate, 36.5, 11.35, -2)
  box(0xffcd68, 36.5, 15.1, -2, 0.12, 1.26, 0.12)
  box(0xffcd68, 36.5, 15.34, -2, 0.12, 0.13, 0.77)
  for (const s of [-1, 1]) {
    // Guide stakes mark the ends of the furrows without covering the soil.
    for (let i = 0; i < 7; i++) {
      box(0xfde5ac, 15.5 * s, 0.33, (i - 3) * 2.4, 0.11, 0.72, 0.11)
      box(0xd34c25, 15.5 * s, 0.61, (i - 3) * 2.4, 0.12, 0.21, 0.12)
    }
  }
}
