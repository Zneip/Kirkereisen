import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface } from '../world.js'
import { courses } from './courses.js'
import { wing } from './wing.js'
import { gates } from './sky.js'
import { flightSession } from './session.js'
import { trials } from '../trials.js'

// Ramp coordinates: the lip is at z=0, the walk-up end is at z=3.3.
export function fromRamp(c, right, back) {
  const { x, z, yaw } = c.start
  return [x + right * Math.cos(yaw) - back * Math.sin(yaw), z + right * Math.sin(yaw) + back * Math.cos(yaw)]
}
export function onRamp(c, x, z) {
  const a = x - c.start.x,
    b = z - c.start.z,
    co = Math.cos(c.start.yaw),
    si = Math.sin(c.start.yaw)
  return [co * a + si * b, co * b - si * a]
}
// Leave the cairns and the steep ledge behind Hermannssnasa clear.
export function trailStart(c) {
  const [right, back] = {
    haar: [-0.93, 7.1],
    haervola: [1.05, 7.1],
    havren: [0.95, 7.1],
    hermann: [0.95, 6],
  }[c.peak.id]
  return fromRamp(c, right, back)
}
const floor = (c, z) => c.summit.y + 0.1 - (3.3 - z) * 0.07
export function rampHeight(c, x, z) {
  const [r, b] = onRamp(c, x, z)
  return Math.abs(r) < 1.43 && b >= -0.12 && b <= 3.42 ? floor(c, b) : -Infinity
}
function platform(c, sail) {
  const group = new T.Group()
  group.position.set(c.start.x, c.summit.y, c.start.z)
  group.rotation.y = -c.start.yaw
  const deck = (v) => floor(c, v) - c.summit.y
  const parts = []
  const add = (shape, paint) => {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    const rgb = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    const col = new T.Color(paint)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, col.r, col.g, col.b)
    g.setAttribute('color', rgb)
    parts.push(g)
  }
  const box = (x, y, z, w, h, d, paint, turn = 0, slope = 0) =>
    add(new T.BoxGeometry(w, h, d).rotateY(turn).rotateX(slope).translate(x, y, z), paint)
  const wood = [0xe7aa68, 0xd99753, 0xe3a260, 0xc98447]
  for (let i = 0; i < 12; i++) {
    const b = (i + 0.5) * 0.275
    box(0, deck(b) - 0.055, b, 2.8, 0.11, 0.262, wood[i % 4], 0, -0.07)
  }
  for (const sign of [-1, 1]) {
    for (const b of [0.18, 1.55, 3.1]) {
      const r = 1.16 * sign
      const h = Math.max(0.18, floor(c, b) - surface(...fromRamp(c, r, b)) + 0.13)
      box(r, deck(b) - h / 2 - 0.1, b, 0.18, h, 0.18, 0x724a35)
    }
    box(sign * 1.18, deck(1.65) - 0.18, 1.65, 0.16, 0.21, 3.3, 0x885132, 0, -0.07)
    box(sign * 1.33, deck(1.65) + 0.04, 1.65, 0.13, 0.12, 3.37, 0x174848, 0, -0.07)
    for (const b of [0.22, 1.65, 3.06])
      box(sign * 1.33, deck(b) + 0.11, b, 0.14, 0.025, 0.32, 0xffc341, 0, -0.07)
    for (const b of [2, 2.65])
      box(sign * 0.233, deck(b) + 0.014, b, 0.14, 0.022, 0.64, 0xfff5cc, sign * 0.86, -0.07)
  }
  // An orange-striped fabric windsock on the side away from the cairn.
  const side = c.peak.id === 'haar' ? -1 : 1
  const x = side * 3.55,
    b = 3.85
  const base = surface(...fromRamp(c, x, b)) - c.summit.y
  box(x, base - 0.06, b, 0.36, 0.27, 0.36, 0x424952)
  box(x, (base + 3.16) / 2, b, 0.074, 3.16 - base, 0.074, 0xe8e1c4)
  box(x, 3.12, b, 0.135, 0.15, 0.135, 0xffb735)
  const timber = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
  timber.receiveShadow = timber.castShadow = true
  const sock = new T.Group()
  sock.position.set(x, 3.05, b)
  for (let i = 0; i < 6; i++) {
    const part = new T.Mesh(
      new T.CylinderGeometry(0.21 - i * 0.022, 0.232 - i * 0.022, 0.29, 10, 1, true),
      new T.MeshLambertMaterial({ color: i % 2 ? 0xfff2cf : 0xf44015, side: T.DoubleSide }),
    )
    part.rotation.z = -Math.PI * 0.5
    part.position.x = 0.15 + i * 0.285
    sock.add(part)
  }
  const parked = sail.clone()
  parked.position.set(0, deck(1.15) + 0.5, 1.15)
  parked.rotation.x = -0.33
  parked.children[0].castShadow = true
  group.add(parked, timber, sock)
  // A single distant ring makes the departure direction clear from the trail.
  const ring = gates({ gates: [c.gates[0]] })
  return { group, ring, parked, sock, side, c }
}

export function summitFlights({ scene, world, renderer, avatar, hero, clock, $, release, restore }) {
  const sail = wing().root
  const icon = sail.clone()
  icon.rotation.x = 0.86
  const sites = courses.map((c) => {
    const site = platform(c, sail)
    site.group.visible = site.ring.visible = false
    scene.add(site.group, site.ring)
    const trial = {
      title: 'Fly fra ' + c.peak.name,
      detail: c.level + ' · ' + c.rings + ' ringer',
      icon: 'peak',
      pos: trailStart(c),
      yaw: c.start.yaw,
      tilt: 0.26,
      bag: { coins: [0], summits: [c.peak.id] },
      visited: [],
      daytime: { haar: 76, haervola: 737, havren: 130, hermann: 40 }[c.peak.id],
    }
    site.trial = trial
    site.guide = {
      title: 'Gå til rampen',
      label: c.peak.name,
      point: fromRamp(c, 0, 1.6),
      hideDistance: true,
    }
    site.action = {
      model: 'Hangglider',
      figure: icon,
      text: 'Fly hangglider',
      detail: c.peak.name + ' · E',
      run: () => enter(site),
    }
    return site
  })
  trials[1].unshift(...sites.map((s) => s.trial))
  const requested = new URLSearchParams(location.search).get('topp')
  let current,
    session,
    host,
    active = false
  function enter(site) {
    if (active || current !== site) return
    if (!session) {
      host = document.createElement('div')
      host.style.cssText = 'position:fixed;inset:0;z-index:1000'
      const root = host.attachShadow({ mode: 'open' })
      root.append($('summitUI').content.cloneNode(true))
      document.body.append(host)
      session = flightSession({
        renderer,
        scene,
        world,
        avatar,
        root,
        walk: {
          clock,
          visibility: () => $('viewDistance').value,
          returnToTrail() {
            active = false
            host.hidden = true
            $('hud').hidden = false
            hero.root.visible = true
            release()
            restore()
          },
        },
      })
    }
    active = true
    host.hidden = false
    $('pickups').replaceChildren()
    $('hud').hidden = true
    world.fade.clear()
    hero.root.visible = false
    site.parked.visible = site.ring.visible = false
    renderer.shadowMap.enabled = false
    session.open(site.c)
  }
  return {
    initial: (sites.find((s) => s.c.peak.id === requested) ?? sites[0]).trial.title,
    get active() {
      return active
    },
    get guide() {
      return current?.guide
    },
    update([x, z], time) {
      current = null
      for (const site of sites) {
        const dist = (x - site.c.start.x) ** 2 + (z - site.c.start.z) ** 2
        site.group.visible = dist < 110 ** 2
        site.ring.visible = dist < 17 ** 2
        site.parked.visible = true
        if (!site.group.visible) continue
        site.sock.rotation.set(
          0,
          (site.side === 1 ? 0 : Math.PI) - 0.32 + 0.12 * Math.sin(time * 1.7),
          -0.18 + 0.075 * Math.sin(time * 4),
          'YXZ',
        )
        if (dist < 12 ** 2) {
          current = site
          site.guide.title = this.prompt([x, z]) ? 'Fly hangglider' : 'Gå til rampen'
        }
      }
    },
    deck(x, z) {
      return current ? rampHeight(current.c, x, z) : -Infinity
    },
    prompt([x, z]) {
      if (!current) return
      const [r, b] = onRamp(current.c, x, z)
      if (Math.abs(r) <= 2.85 && b >= -1.5 && b < 5.55) return current.action
    },
  }
}
