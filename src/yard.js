import { angle, additions, furnishings, onPier, relative, unpack, yardContains } from './home-data.js'
import { placement } from './yard-placement.js'
import { optionsFor, padLevel, placementError, yardDeck } from './yard-sites.js'
import { yardCard } from './yard-cards.js'
import { yardModel } from './yard-model.js'
import { distance, surface } from './world.js'
import { wood } from './timber.js'

// Placement is a transaction. Only the confirmation replaces the saved cabin.
// Reuse the cabin construction controls and keep the original yard until then.
export function yard({ scene, library, terrain, forest, ui, pack, pos, canAct, fruit, base, previewTerrace }) {
  const { s } = pack,
    { $, note } = ui
  const panel = $('cabinDesign'),
    bar = $('cabinBar'),
    info = $('yardInfo')
  const rotate = $('cabinRotate'),
    confirm = $('cabinConfirm')
  const models = []
  let selection, preview, built, plot
  function menu(active) {
    $('cabinContent').hidden = active
    $('yardShop').hidden = !active
    $('cabinTitle').textContent = active ? 'Tilbehør til hytta' : s.cabin?.name || 'Bygg din egen hytte'
  }
  function reason(key) {
    const c = s.cabin,
      v = c.extras?.[key]
    if (v && !furnishings[key].radius) return 'Ferdig bygget'
    if (key === 'pier' && onPier(unpack(c, key), ...pos, 0.3)) return 'Gå i land for å flytte brygga'
    if (key === 'boat' && !unpack(c, 'pier')) return 'Bygg brygge først'
    if (!v && wood(s) < furnishings[key].price)
      return 'Mangler ' + (furnishings[key].price - wood(s)) + ' tømmer'
    return ''
  }
  function shop() {
    if (!panel.open || !s.cabin) return
    menu(true)
    $('yardWood').textContent = wood(s) + ' tømmer i sekken'
    info.textContent = 'Velg tilbehør. Du kan flytte det som står fritt, uten å bruke mer tømmer.'
    for (const key of additions) {
      const { name, price } = furnishings[key],
        why = reason(key)
      const card = $('yard-' + key)
      card.innerHTML = yardCard(
        key,
        name,
        why || (unpack(s.cabin, key) ? 'Flytt gratis' : s.cabin.extras?.[key] ? 'Plasser gratis' : price + ' tømmer'),
      )
      card.setAttribute('aria-disabled', String(!!why))
      card.onclick = () => choose(key)
    }
  }
  $('cabinExtras').onclick = shop
  $('yardBack').onclick = () => menu(false)

  function choose(key) {
    if (!panel.open || !s.cabin || !canAct()) return
    const why = reason(key)
    if (why) {
      info.textContent = furnishings[key].name + ' · ' + why
      return
    }
    if (distance(pos, [s.cabin.x, s.cabin.z]) > 29) {
      info.textContent = 'Reis til hytta for å bygge. Trykk på «Hytta mi» og velg «Reis til hytta».'
      return
    }
    const options = optionsFor(key, terrain, forest, s).filter(
      (p) =>
        ['terrace', 'boat', 'pier'].includes(key) ||
        distance(pos, [p.x, p.z]) > furnishings[key].radius + 0.4,
    )
    const cabin = s.cabin
    const editable = !!furnishings[key].radius
    const current = unpack(cabin, key)
    if (!editable && !options.length) {
      info.textContent = 'For lite ledig plass foran hytta. Rydd trær og prøv igjen.'
      return
    }
    const price = cabin.extras?.[key] ? 0 : furnishings[key].price
    const point = current ?? { ...options[0] }
    if (!current && !options.length) {
      // A free position may exist between samples, even with no suggestions.
      const [x, z] = relative(cabin, 7, 0)
      Object.assign(point, { x, z, turn: cabin.turn })
    }
    selection = { key, options, index: current ? -1 : 0, price, cabin, point }
    panel.close()
    ui.release()
    bar.hidden = false
    confirm.textContent = price ? 'Bygg · ' + price + ' tømmer' : current ? 'Flytt gratis' : 'Plasser'
    rotate.hidden = !editable
    if (key === 'terrace') previewTerrace(true)
    if (editable) plot = placement(scene, $, selection, show)
    show()
  }
  function check(p) {
    return placementError(selection.key, p, terrain, forest, s, pos)
  }
  function show(snap = false) {
    const { key, options, point: p } = selection
    let error = plot ? check(p) : ''
    if (snap && error && key === 'pier') {
      // Keep a legal free choice exact. Only help when the finger misses a narrow bank.
      const d = q => Math.hypot(q.x - p.x, q.z - p.z)
      const best = options.filter(q => d(q) < 2.4).sort((a,b) => d(a) - d(b))[0]
      if (best) {
        Object.assign(p, best)
        error = check(p)
      }
    }
    confirm.disabled = !!error
    const name = furnishings[key].name
    const status = $('cabinStatus')
    status.textContent = error || name + (plot ? ' · Trykk eller dra for å flytte' : '')
    status.toggleAttribute('data-error', !!error)
    if (key === 'pier') ui.dockPreview = error ? null : p
    plot?.draw(p, !error)
    if (!preview) preview = yardModel(scene, s.cabin, key, p, base(), library)
    else if (plot) {
      preview.root.position.set(p.x, padLevel(key, p), p.z)
      preview.root.rotation.y = angle(p)
      selection.refit = key === 'pier' && !error
    }
  }
  function cancel() {
    if (selection?.key === 'terrace') previewTerrace(false)
    plot?.dispose()
    preview?.dispose()
    selection = preview = plot = null
    delete ui.dockPreview
    bar.hidden = true
    rotate.hidden = false
    $('cabinStatus').toggleAttribute('data-error', false)
  }
  function build() {
    if (!selection || !canAct()) return
    const { cabin, key, point, price } = selection
    if (cabin !== s.cabin || reason(key) || wood(s) < price) return cancel()
    if (plot && check(point)) return show()
    const { x, z, turn } = point
    const value = furnishings[key].radius ? [x, z, turn] : true
    s.cabin = { ...cabin, extras: { ...cabin.extras, [key]: value } }
    cancel()
    pack.save()
    ui.cue('wood')
    note(furnishings[key].name + (key === 'boat' ? ' · Gå ut på brygga for å ro.' : ' på plass!'))
  }
  function clear() {
    models.splice(0).forEach((m) => m.dispose())
    built = null
  }
  function update(now, camera) {
    if (s.cabin !== built) {
      clear()
      built = s.cabin
      for (const key of additions) {
        if (!built?.extras?.[key] || key === 'boat') continue
        const p = key === 'terrace' ? built : unpack(built, key)
        if (p) models.push({ key, ...yardModel(scene, built, key, p, base(), library) })
      }
    }
    for (const model of models) {
      model.root.visible = selection?.key !== model.key && model.root.position.distanceTo(camera.position) < scene.fog.far + 12
      model.update(now, camera)
    }
    if (!selection) return
    if (!canAct() || selection.cabin !== s.cabin) return cancel()
    const { key, point: p } = selection
    if (plot) {
      plot.draw(p, !confirm.disabled)
      // Fit the ramp to the two elevations at most once per rendered frame.
      if (selection.refit) {
        preview.dispose()
        preview = yardModel(scene, built, key, p, base(), library)
        selection.refit = false
      }
    } else {
      const water = key === 'boat'
      const [tx, tz] = relative(p, 0, water ? 3 : 0)
      const y = surface(p.x, p.z)
      const [x, z] = relative(p, water ? 7 : 4, water ? 7.5 : 8)
      camera.position.set(x, y + (water ? 6.5 : 5.8), z)
      camera.lookAt(tx, y + 0.58, tz)
    }
    preview.update(now)
  }
  function prompt() {
    const p = unpack(s.cabin, 'fire')
    if (!p || distance([p.x, p.z], pos) > 2.15 || fruit.left >= 20) return
    return {
      model: 'Seterbu',
      text: 'Varm deg',
      detail: '30 sekunder fart · E',
      run() {
        if (!canAct() || distance([p.x, p.z], pos) > 2.15) return
        fruit.rest(30)
        ui.cue('site')
        note('God og varm · 30 sekunder ekstra fart')
      },
    }
  }
  return {
    menu,
    cancel,
    update,
    build,
    prompt,
    reset() {
      cancel()
      clear()
      menu(false)
    },
    get active() {
      return !!selection
    },
    get plot() {
      return plot
    },
    next() {
      if (!plot) return
      selection.point.turn = (selection.point.turn + 1) % 8
      show()
    },
    blocks(x, z) {
      return yardContains(s.cabin, x, z, 0.18) && !onPier(unpack(s.cabin, 'pier'), x, z, 0.18)
    },
    deck(x, z) {
      return yardDeck(s.cabin, x, z, base())
    },
  }
}
