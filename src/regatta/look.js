import { clamp, wrap } from './race.js'
import { ground } from '../world.js'

// This pointer belongs only to the camera. A second finger can stay on the helm.
export function sailLook($, active) {
  const pad = $('sailLook'), forward = $('sailRecenter')
  let finger, angle = 0, tilt = 0, pan = 0, pitch = 0
  function stop() {
    finger = null
  }
  function reset(immediate = false) {
    stop()
    pan = pitch = 0
    angle = immediate ? 0 : wrap(angle)
    if (immediate) tilt = 0
    forward.hidden = true
  }
  function move(dx, dy) {
    pan += dx
    pitch = clamp(pitch + dy, -0.24, 0.8)
    forward.hidden = Math.abs(wrap(pan)) + Math.abs(pitch) < 0.02
  }
  pad.onpointerdown = e => {
    if (!active() || finger || e.button > 0) return
    e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  pad.onpointermove = e => {
    if (finger?.id !== e.pointerId) return
    if (e.pointerType === 'mouse' && !e.buttons) return stop()
    move((e.clientX - finger.x) * clamp(7 / innerWidth, 0.004, 0.013),
      (e.clientY - finger.y) * clamp(1.8 / innerHeight, 0.002, 0.006))
    finger.x = e.clientX
    finger.y = e.clientY
  }
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
    if (finger?.id === e.pointerId) stop()
  }
  pad.oncontextmenu = e => e.preventDefault()
  forward.onclick = () => reset()

  function update(dt, keys) {
    const x = Number(keys.has('KeyL')) - Number(keys.has('KeyJ'))
    const y = Number(keys.has('KeyK')) - Number(keys.has('KeyI'))
    if (x || y) move(x * dt * 2.3, y * dt * 1.1)
    const blend = 1 - Math.exp(-dt * 16)
    angle += (pan - angle) * blend
    tilt += (pitch - tilt) * blend
  }
  function position(camera, boat, heading) {
    const dx = Math.cos(heading + angle), dz = Math.sin(heading + angle)
    const range = 12 * Math.cos(tilt) - 4 * Math.sin(tilt)
    const height = 1.4 + 4 * Math.cos(tilt) + 12 * Math.sin(tilt)
    const x = boat.x - range * dx + 3 * dz, z = boat.z - range * dz - 3 * dx
    camera.position.set(x, Math.max(height, ground(x, z) + 0.6), z)
    const ahead = 4.8 * Math.cos(tilt * 1.8)
    camera.lookAt(boat.x + dx * ahead, 0.23, boat.z + dz * ahead)
  }
  return { stop, reset, update, position, get angle() { return angle } }
}
