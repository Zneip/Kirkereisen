import { peaks } from './landmarks.js'
import { terrain, ground } from './world.js'

const origin = peaks.find((p) => p.id === 'stokk').point
const tau = 2 * Math.PI
const wrap = (a) => ((a % tau) + tau) % tau
const offset = (a) => wrap(a + Math.PI) - Math.PI
export const bearings = peaks.filter((p) => p.point !== origin).map((p) => {
  const x = p.point[0] - origin[0], z = p.point[1] - origin[1]
  return { ...p, angle: wrap(Math.atan2(x, -z)), km: (Math.hypot(x, z) * 0.04).toFixed(1).replace('.', ',') }
}).sort((a, b) => a.angle - b.angle)

// Render a single cylindrical panorama from the game's actual height grid. A strip
// is much cheaper to pan than drawing the entire map with the 3D camera on mobile.
function landscape() {
  const canvas = document.createElement('canvas')
  const w = canvas.width = 4096, h = canvas.height = 400
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 210)
  sky.addColorStop(0, '#3a9fc8')
  sky.addColorStop(0.63, '#bce8ee')
  sky.addColorStop(1, '#ffefc1')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 44; i++) {
    const x = (i * 697) % w, y = 36 + (i * 137) % 85
    ctx.fillStyle = '#fffbed98'
    ctx.beginPath()
    ctx.ellipse(x, y, 23 + i % 7 * 6, 4 + i % 3, 0, 0, tau)
    ctx.ellipse(x - 12, y - 4, 13 + i % 4, 8, 0, 0, tau)
    ctx.fill()
  }
  const eye = ground(...origin) + 1.95
  const { x0, z0, grid, w: cols, h: rows } = terrain
  const land = ['#9abb5e','#75a764','#548e61','#3a7764','#397372','#4a8085','#658e9b','#829fae','#a1b8bd','#bbccce']
  for (let i = 0; i < w; i++) {
    const dx = Math.sin(tau * i / w), dz = -Math.cos(tau * i / w)
    let bottom = h
    for (let d = 8; d < 1450; d += Math.max(0.8, d / 156)) {
      const x = origin[0] + d * dx, z = origin[1] + d * dz
      const u = Math.round((x - x0) / 2), v = Math.round((z - z0) / 2)
      if (u < 1 || v < 1 || u >= cols - 1 || v >= rows - 1) break
      const cell = grid[u + v * cols] >> 12
      if (cell === 4) continue
      const y = cell === 1 ? 0 : ground(x, z)
      const top = Math.round(154 + (eye - y) * 1180 / d)
      if (top >= bottom) continue
      const band = Math.min(9, Math.floor(Math.sqrt(d / 13)))
      ctx.fillStyle = cell >= 1 && cell <= 3
        ? (d > 500 ? '#8ccbd6' : d > 210 ? '#57b7ca' : '#299aad')
        : land[band]
      ctx.fillRect(i, top, 1, bottom - top)
      bottom = top
    }
  }
  return canvas
}

export function telescope($, setCourse) {
  const dialog = $('scope'), canvas = $('panorama')
  const fov = tau / 6
  const route = $('scopeRoute')
  let strip, yaw, drag, selected
  function paint() {
    const ctx = canvas.getContext('2d')
    const { width: w, height: h } = canvas
    const center = w / 2, span = w * tau / fov, start = center - yaw * span / tau
    for (const x of [start - span, start, start + span]) ctx.drawImage(strip, x, 0, span + 1, h)
    const shade = ctx.createRadialGradient(center, h / 2, h * 0.33, center, h / 2, w * 0.52)
    shade.addColorStop(0, '#04293000')
    shade.addColorStop(0.72, '#05283318')
    shade.addColorStop(1, '#031a22ed')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#123d48cc'
    ctx.fillRect(0, 0, w, 32)
    ctx.textAlign = 'center'
    ctx.font = 'bold 18px system-ui'
    for (let i = 0; i < 360; i += 5) {
      const x = center + offset(i * tau / 360 - yaw) * w / fov
      ctx.fillStyle = '#fff6da'
      if (i % 15 === 0) ctx.fillText(['N','NØ','Ø','SØ','S','SV','V','NV'][i / 45] ?? i + '°', x, 22)
      else ctx.fillRect(x, 16, 2, 9)
    }
    const goal = bearings.reduce((a, b) => Math.abs(offset(a.angle - yaw)) < Math.abs(offset(b.angle - yaw)) ? a : b)
    const delta = offset(goal.angle - yaw)
    const x = center + delta * w / fov
    ctx.fillStyle = '#ffdc69'
    ctx.fillRect(center - 2, 27, 4, 15)
    // Only offer the peak whose marker is visible in the panorama.
    selected = Math.abs(delta) < fov * 0.44 ? goal : null
    route.disabled = !selected
    if (selected) {
      const width = ctx.measureText(goal.name).width + 34
      const mid = Math.max(width / 2 + 6, Math.min(w - width / 2 - 6, x))
      ctx.fillStyle = '#133f3ded'
      ctx.fillRect(mid - width / 2, 54, width, 34)
      ctx.fillRect(x - 1, 88, 2, 46)
      ctx.fillStyle = '#fff8e2'
      ctx.fillText(goal.name, mid, 77)
      ctx.fillStyle = '#c74129'
      ctx.beginPath()
      ctx.arc(x, 135, 6, 0, tau)
      ctx.fill()
    }
    $('scopeDirection').textContent = selected
      ? 'Mot ' + goal.name + ' · ' + goal.km + ' km'
      : 'Stokkvola · ' + Math.round(yaw * 360 / tau) % 360 + '° · Dra for å se rundt'
  }
  function turn(sign) {
    const order = sign > 0 ? bearings : [...bearings].reverse()
    yaw = (order.find((p) => sign * (p.angle - yaw) > 0.0001) ?? order[0]).angle
    paint()
  }
  $('scopePrev').onclick = () => turn(-1)
  $('scopeNext').onclick = () => turn(1)
  route.onclick = () => {
    if (!dialog.open || !selected) return
    const peak = selected
    dialog.close()
    setCourse(peak)
  }
  $('closeScope').onclick = () => dialog.close()
  dialog.onclose = () => {
    if (!dialog.open) strip = drag = selected = null
  }
  dialog.onkeydown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    turn(e.key === 'ArrowLeft' ? -1 : 1)
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, yaw }
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    yaw = wrap(drag.yaw - fov * (e.clientX - drag.x) / canvas.clientWidth)
    paint()
  }
  canvas.onlostpointercapture = () => { drag = null }
  return () => {
    canvas.width = 960
    canvas.height = 400
    strip = landscape()
    yaw = bearings.find((p) => p.id === 'korshylla').angle
    dialog.showModal()
    paint()
  }
}
