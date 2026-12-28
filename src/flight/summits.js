import { fromRamp, rampHeight, deckLevel, launchRamp, canStep, onRamp } from './ramp.js'
export { clearRamp } from './ramp.js'
import { courses } from './courses.js'
import { wing } from './wing.js'
import { gates } from './sky.js'
import { flightSession } from './session.js'

function platform(c, sail) {
  const { group, wind } = launchRamp(c)
  const parked = sail.clone()
  parked.position.set(0, deckLevel(c, 1.45) - c.summit.y + 0.51, 1.45)
  parked.rotation.x = -0.3
  parked.children[0].castShadow = true
  group.add(parked)
  const ring = gates({ gates: [c.gates[0]] })
  return { group, ring, parked, wind, c }
}

export function summitFlights({
  scene,
  world,
  renderer,
  avatar,
  hero,
  clock,
  $,
  release,
  restore,
  pack,
  canLand,
}) {
  const sail = wing().root
  const icon = sail.clone()
  icon.rotation.x = 0.86
  const sites = courses.map((c) => {
    const site = platform(c, sail)
    site.group.visible = site.ring.visible = false
    scene.add(site.group, site.ring)
    site.guide = {
      title: 'Gå til rampen',
      label: c.peak.name,
      point: fromRamp(c, 0, 1.45),
      hideDistance: true,
    }
    site.entrance = fromRamp(c, 0, c.ramp.length - 0.08)
    site.launch = site.guide.point
    site.action = {
      model: 'Hangglider',
      figure: icon,
      text: 'Fly hangglider',
      detail: c.peak.name + ' · E',
      run: () => enter(site),
    }
    return site
  })
  const requested =
    typeof WALK_TRIAL !== 'undefined' && WALK_TRIAL ? new URLSearchParams(location.search).get('topp') : null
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
          ramp: () => current,
          sound: $('sound'),
          pack,
          canLand,
          visibility: () => $('viewDistance').value,
          returnToTrail(landing) {
            active = false
            host.hidden = true
            $('hud').hidden = false
            hero.root.visible = true
            release()
            restore(landing)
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
    initial: 'Fly fra ' + (sites.find((s) => s.c.peak.id === requested) ?? sites[0]).c.peak.name,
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
        site.ring.visible = dist < 22 ** 2
        site.parked.visible = true
        if (!site.group.visible) continue
        site.wind(time)
        if (dist < 21 ** 2) {
          current = site
          const onDeck = Number.isFinite(rampHeight(site.c, x, z))
          site.guide.point = onDeck ? site.launch : site.entrance
          site.guide.title = this.prompt([x, z])
            ? 'Fly hangglider'
            : onDeck
              ? 'Gå ut på rampen'
              : 'Gå til rampen'
        }
      }
    },
    allows(pos, x, z) {
      return !current || canStep(current.c, pos, x, z)
    },
    deck(x, z) {
      return current ? rampHeight(current.c, x, z) : -Infinity
    },
    prompt([x, z]) {
      if (!current) return
      const [r, b] = onRamp(current.c, x, z)
      if (Math.abs(r) <= 1.55 && b >= 0 && b <= 6.25) return current.action
    },
  }
}
