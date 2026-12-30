import { waterHeight } from '../water.js'
import { hull, paddle } from './model.js'
import { kayakSession } from './session.js'

// On the downstream side of the bridge. Either end of the church path
// reaches the boat without stepping into the river.
export const mooring = [562.1, -42.25]
export const byKayak = ([x, z]) => (x - mooring[0]) ** 2 + (z - mooring[1]) ** 2 <= 3.65 ** 2

// The east bank opposite the finish arch, a short walk from the chapel.
export function landingSpot(clear) {
  for (const z of [-138.35, -139, -137, -140])
    for (const x of [233, 234, 235, 236])
      if (clear(x, z) && clear(x + 0.6, z)) return [x, z]
}

export function riverTrips({ $, scene, renderer, models, pack, blocked, restore }) {
  const boat = hull(), blade = paddle()
  blade.position.set(0, 0.31, 0)
  blade.rotation.set(-Math.PI / 2, 0, -0.58)
  boat.add(blade)
  const icon = boat.clone()
  icon.rotation.set(0.88, 1.13, 0)
  const [x, z] = mooring, level = waterHeight(x, z)
  boat.position.set(x, level, z)
  boat.visible = false
  scene.add(boat)
  let active = false, host, root, session, opening = false
  const action = {
    model: 'Kayak',
    figure: icon,
    speaker: mooring,
    text: 'Padle kajakk',
    detail: 'Verdalselva · E',
    run() {
      if (active || blocked()) return
      if (!host) {
        host = document.createElement('div')
        host.style.cssText = 'position:fixed;inset:0;z-index:1000'
        root = host.attachShadow({ mode: 'open' })
        root.append($('kayakUI').content.cloneNode(true))
        document.body.append(host)
      }
      $('pickups').replaceChildren()
      $('toast').hidden = $('hud').hidden = true
      host.hidden = false
      active = opening = true
    },
  }
  function leave(land) {
    active = opening = false
    host.hidden = true
    $('hud').hidden = false
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled
    restore(land)
  }
  return {
    get active() { return active },
    get racing() { return session?.racing },
    prompt: (pos) => byKayak(pos) ? action : null,
    update([a, b], time) {
      boat.visible = (a - x) ** 2 + (b - z) ** 2 < 85 ** 2
      if (!boat.visible) return
      boat.position.y = level + 0.022 * Math.sin(time * 2.5)
      boat.rotation.set(0.01, 1.83 + 0.039 * Math.sin(time), 0.052 * Math.sin(time * 1.9), 'YXZ')
    },
    resize(width, height) {
      if (active && !opening) session.resize(width, height)
    },
    pause() { session?.pause() },
    frame(dt, width, height) {
      if (blocked()) return session?.pause()
      if (opening) {
        // Share the already loaded models and renderer. Build the river only
        // on the first launch and reuse it on all subsequent visits.
        session ??= kayakSession({
          root, renderer, models, pack,
          walk: { sound: $('sound'), leave, blocked },
        })
        session.open(width, height)
        opening = false
      }
      session.frame(dt)
    },
  }
}
