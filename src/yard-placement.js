import * as T from 'three'
import { angle, furnishings, plotRadius } from './home-data.js'
import { surface } from './world.js'

// A fixed north-up view keeps the ground under the finger still while dragging.
// The camera and controls are independent of the player's saved view and stick.
export function placement(scene, $, selection, show) {
  const { key, cabin } = selection
  const plane = $('yardPlane'), zoom = $('yardZoom'), suggest = $('yardSuggest')
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160)
  const radius = plotRadius(key)
  let focus, drag, width, height
  const boundary = []
  for (let i = 0; i < 160; i++) {
    const a = i * Math.PI / 80
    const x = cabin.x + radius * Math.sin(a), z = cabin.z + radius * Math.cos(a)
    boundary.push(new T.Vector3(x, surface(x, z) + 0.12, z))
  }
  const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(boundary),
    new T.LineDashedMaterial({ color: 0xffefaa, dashSize: 0.65, gapSize: 0.35,
      transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }))
  line.computeLineDistances()
  const marker = new T.Group()
  const shade = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false })
  const ring = new T.Mesh(new T.RingGeometry(0.92, 1, 48), shade)
  ring.rotation.x = -Math.PI / 2
  const arrow = new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-0.27, 0, 1.03), new T.Vector3(0.27, 0, 1.03), new T.Vector3(0, 0, 1.39),
  ]), shade)
  marker.add(ring, arrow)
  marker.renderOrder = 8
  scene.add(marker, line)
  plane.hidden = zoom.hidden = false
  suggest.hidden = !selection.options.length

  function fit() {
    width = innerWidth
    height = innerHeight
    const center = focus || cabin
    const half = (focus ? 7.6 : radius + 2) * Math.max(1.06, height / Math.max(120, height - 126) * 0.91)
    const { x, z } = center
    const y = surface(x, z)
    camera.top = half
    camera.bottom = -half
    camera.right = half * width / height
    camera.left = -camera.right
    camera.position.set(x, y + 35, z + 17)
    camera.lookAt(x, y, z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    zoom.textContent = focus ? 'Hele tomta' : 'Nærmere'
  }
  fit()
  function draw(p, ok) {
    if (width !== innerWidth || height !== innerHeight) {
      drag = null
      fit()
    }
    marker.position.set(p.x, surface(p.x, p.z) + 0.16, p.z)
    marker.rotation.y = angle(p)
    marker.scale.setScalar(Math.max(furnishings[key].radius + 0.45, 35 * camera.top / height))
    shade.color.setHex(ok ? 0x56ffbd : 0xff4834)
  }
  // For this orthographic view all rays have the same slope. Account for hills
  // by intersecting the same ray with successively corrected terrain heights.
  function ground(e) {
    const q = new T.Vector3(2 * e.clientX / width - 1, 1 - 2 * e.clientY / height, 0).unproject(camera)
    let z = q.z + (surface(q.x, q.z) - q.y) * 17 / 35
    for (let i = 0; i < 3; i++) z = q.z + (surface(q.x, z) - q.y) * 17 / 35
    return [q.x, z]
  }
  function move(x, z, snap) {
    const p = selection.point
    // Keep the cursor near the lot even if a captured pointer leaves the window.
    const f = Math.max(1, Math.hypot(x - cabin.x, z - cabin.z) / (radius + 1))
    p.x = +(cabin.x + (x - cabin.x) / f).toFixed(2)
    p.z = +(cabin.z + (z - cabin.z) / f).toFixed(2)
    show(snap)
  }
  plane.onpointerdown = e => {
    if (e.isPrimary === false || (e.button ?? 0) !== 0) return
    const [x, z] = ground(e), p = selection.point
    const grab = Math.hypot(x - p.x, z - p.z) < marker.scale.x * 1.2
    plane.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, tap: grab, dx: grab ? p.x - x : 0, dz: grab ? p.z - z : 0 }
    if (!grab) move(x, z, true)
  }
  plane.onpointermove = e => {
    if (e.pointerId !== drag?.id) return
    drag.tap = false
    const [x, z] = ground(e)
    move(x + drag.dx, z + drag.dz, true)
  }
  plane.onpointerup = e => {
    if (e.pointerId !== drag?.id) return
    if (drag.tap) move(...ground(e), true)
    drag = null
  }
  plane.onpointercancel = plane.onlostpointercapture = e => {
    if (e.pointerId === drag?.id) drag = null
  }
  zoom.onclick = () => {
    focus = focus ? null : { ...selection.point }
    fit()
  }
  suggest.onclick = () => {
    const options = selection.options
    selection.index = (selection.index + 1) % options.length
    selection.point = { ...options[selection.index] }
    if (focus) {
      focus = { ...selection.point }
      fit()
    }
    show()
  }
  return {
    camera, draw,
    nudge(k) {
      const dx = Number(k === 'arrowright' || k === 'd') - Number(k === 'arrowleft' || k === 'a')
      const dz = Number(k === 'arrowdown' || k === 's') - Number(k === 'arrowup' || k === 'w')
      if (!dx && !dz) return false
      const { x, z } = selection.point
      move(x + dx * 0.25, z + dz * 0.25, false)
      if (focus && Math.hypot(focus.x - x, focus.z - z) > 6) {
        focus = { ...selection.point }
        fit()
      }
      return true
    },
    dispose() {
      plane.hidden = zoom.hidden = suggest.hidden = true
      plane.onpointerdown = plane.onpointermove = plane.onpointerup = null
      plane.onpointercancel = plane.onlostpointercapture = zoom.onclick = suggest.onclick = null
      marker.removeFromParent()
      line.removeFromParent()
      ring.geometry.dispose()
      arrow.geometry.dispose()
      shade.dispose()
      line.geometry.dispose()
      line.material.dispose()
    },
  }
}
