import { yard } from './yard.js'
import {
  packed,
  buildPrice,
  movePrice,
  styles,
  cabinName,
  relative,
  stepLevel,
  inside,
  angle,
} from './home-data.js'
import { siteProblem } from './home-site.js'
import { cabinModel } from './home-model.js'
import { phase } from './daylight.js'
import { wood } from './timber.js'
import { distance } from './world.js'

const thumbnail = (i) => {
  const wall = ['#714535', '#b3392c', '#cb8d4b'][i],
    roof = ['#788a45', '#43505d', '#266250'][i]
  return (
    '<svg viewBox="0 0 150 86" aria-hidden="true">' +
    '<rect width="150" height="86" fill="#bde1e4"/><circle cx="116" cy="20" r="12" fill="#ffedaf"/>' +
    '<path fill="#8dafab" d="M0 46L38 10 81 51 98 31 150 62V86H0Z"/><path fill="#fff9ea" d="M22 25L38 10 53 25 39 19 35 23 33 20Z"/>' +
    '<path fill="#839d59" d="M0 59Q83 46 150 56V86H0Z"/><path fill="#27584c" d="M5 65L19 33 33 65ZM112 64L128 23 145 64Z"/>' +
    '<path fill="#334335" opacity=".38" d="M25 73H115L139 65H53Z"/><path fill="#69584f" d="M86 33V14H94V33Z"/>' +
    '<path fill="' +
    wall +
    '" d="M30 70V44L60 24 108 46V70Z"/><path fill="#241f1c" d="M85 47H108V70H85Z" opacity=".34"/>' +
    '<path fill="none" stroke="#351d0f" stroke-opacity=".3" stroke-width="2" d="M30 50H108M30 56H108M30 62H108M30 68H108"/>' +
    '<path fill="' +
    roof +
    '" d="M56 21H94L116 45H81Z"/><path fill="none" stroke="#3b2a22" stroke-width="5" d="M24 46L56 21 83 46H116"/>' +
    '<path fill="#4b2b1e" stroke="#fff1cf" stroke-width="2" d="M50 70V48H62V70"/>' +
    '<path fill="#ffd378" stroke="#fff1cf" stroke-width="2" d="M35 49H45V59H35ZM67 49H77V59H67ZM92 49H102V59H92Z"/>' +
    (i === 0
      ? '<path stroke="#47261c" stroke-width="3" d="M26 62H48M64 62H86M28 60V71M44 60V71M66 60V71M84 60V71"/>'
      : i === 2
        ? '<path stroke="#6e4024" stroke-width="4" d="M29 42V71M82 42V71"/>'
        : '') +
    '<path stroke="#b17a48" stroke-width="4" d="M24 72H87"/></svg>'
  )
}

export function playerHome({
  scene,
  library,
  terrain,
  forest,
  pack,
  ui,
  pos,
  hero,
  rig,
  clock,
  fruit,
  canAct,
  cancelTools,
  arrive,
  clear,
}) {
  const { $, note } = ui,
    { s } = pack
  const panel = $('cabinDesign'),
    bar = $('cabinBar'),
    input = $('cabinName')
  const place = $('cabinPlace'),
    confirm = $('cabinConfirm')
  const cards = styles.map((name, i) => {
    const button = $('cabinStyle' + i)
    button.innerHTML = thumbnail(i) + '<span>' + name + '</span>'
    button.onclick = () => choose(i)
    return button
  })
  let style = 0,
    model,
    built,
    ghost,
    draft,
    problem,
    lastSite,
    age = Infinity,
    rest = 0
  const grounds = yard({
    scene,
    library,
    terrain,
    forest,
    ui,
    pack,
    pos,
    canAct,
    fruit,
    base: () => model?.root.position.y ?? -Infinity,
    previewTerrace: (show) => model?.setPose(built, true, show || built.extras?.terrace),
  })
  const building = () => age < 3
  const near = () => s.cabin && distance(pos, relative(s.cabin, 0, 4.25)) < 3.25
  const price = () => (s.cabin ? movePrice : buildPrice)
  const label = () => (s.cabin ? 'Flytt' : 'Bygg') + ' · ' + price() + ' tømmer'
  function choose(i) {
    style = i
    for (let n = 0; n < cards.length; n++) cards[n].setAttribute('aria-pressed', String(n === style))
    input.placeholder = styles[style]
    $('cabinDescription').textContent = [
      'Mørkt tømmer, torvtak og stor terrasse',
      'Rød hytte med hvite karmer',
      'Lyst treverk og veranda under grønt tak',
    ][style]
  }
  function cancel() {
    grounds.cancel()
    ghost?.dispose()
    ghost = draft = lastSite = null
    bar.hidden = true
  }
  const hasLooseItems = c => Object.keys(c?.extras ?? {}).some(k => k !== 'terrace')
  function open() {
    if (building() || panel.open) return
    $('satchel').close()
    if (!canAct()) return note('Gå til fots på land for å bruke hytta.')
    cancelTools()
    cancel()
    rest = 0
    const c = s.cabin
    $('cabinTitle').textContent = c ? c.name : 'Bygg din egen hytte'
    grounds.menu(false)
    $('cabinExtras').hidden = !c
    $('cabinChoices').hidden = !!c
    $('cabinVisit').hidden = !c || !!near()
    $('cabinStay').hidden = !near()
    $('cabinInfo').textContent =
      (c ? styles[c.style] + ' · ' : '') + phase(clock.time) + ' · ' + wood(s) + ' tømmer i sekken'
    place.textContent = c
      ? 'Flytt hytta · ' + movePrice + ' tømmer'
      : 'Velg tomt · ' + buildPrice + ' tømmer'
    place.disabled = wood(s) < price()
    $('cabinHint').textContent = place.disabled
      ? 'Du trenger ' + (price() - wood(s)) + ' tømmer til for å ' + (c ? 'flytte.' : 'bygge.')
      : hasLooseItems(c)
        ? (c.extras.terrace ? 'Terrassen følger med. ' : '') +
          'Løst tilbehør pakkes ned. Plasser det gratis igjen under «Bygg tilbehør».'
        : c?.extras?.terrace ? 'Terrassen følger med når du flytter hytta.'
        : 'Gå og se deg rundt for å plassere hytta. Tømmeret trekkes når du bekrefter.'
    if (!c) choose(style)
    panel.showModal()
  }
  function preview(force = false) {
    const yaw = rig.heading
    const x = Math.round((pos[0] + 7 * Math.sin(yaw)) * 10) / 10
    const z = Math.round((pos[1] - 7 * Math.cos(yaw)) * 10) / 10
    const key = [x, z, draft.turn, wood(s)].join(',')
    if (!force && lastSite === key) return
    lastSite = key
    Object.assign(draft, { x, z })
    problem = siteProblem(draft, terrain, forest, s)
    if (wood(s) < price()) problem = 'Du mangler tømmer'
    ghost ??= cabinModel(scene, draft, true)
    ghost.setPose(draft, !problem)
    $('cabinStatus').textContent = problem || 'Ledig tomt · ' + draft.name
    confirm.disabled = !!problem
  }
  function begin() {
    if (!panel.open || !canAct() || wood(s) < price()) return
    panel.close()
    ui.release()
    draft = s.cabin
      ? { ...s.cabin, ...packed(s.cabin), moves: s.cabin.moves + 1 }
      : {
          name: cabinName(input.value, style),
          style,
          moves: 0,
          turn: ((Math.round((-rig.heading * 4) / Math.PI) % 8) + 8) % 8,
        }
    confirm.textContent = label()
    bar.hidden = false
    preview()
  }
  function rotate() {
    if (grounds.active) return grounds.next()
    if (!draft) return
    draft.turn = (draft.turn + 1) % 8
    preview()
  }
  function build() {
    if (grounds.active) return grounds.build()
    if (!draft || !canAct()) return
    preview(true)
    if (problem) return note(problem)
    ui.release()
    s.cabin = draft
    age = 0
    cancel()
    pack.save()
    ui.cue('wood')
  }
  function travel() {
    if (!s.cabin || !canAct() || building()) return
    const spot = [0, -1, 1, -2, 2].map((i) => relative(s.cabin, i, 5)).find((p) => clear(...p))
    if (!spot) return note('Det er ikke ledig foran hytta.')
    if (panel.open) panel.close()
    if ($('journal').open) $('journal').close()
    cancel()
    cancelTools()
    rest = 0
    arrive(spot, -angle(s.cabin))
    note('Velkommen til ' + s.cabin.name)
  }
  $('cabinToggle').onclick = $('cabinStart').onclick = open
  $('cabinClose').onclick = () => panel.close()
  $('cabinVisit').onclick = travel
  place.onclick = begin
  $('cabinRotate').onclick = rotate
  $('cabinCancel').onclick = cancel
  confirm.onclick = build
  $('cabinSleep').onclick = () => {
    if (!panel.open || !canAct() || !near()) return
    panel.close()
    clock.morning()
    ui.changed?.()
    ui.cue('morning')
    $('dawn').animate?.([{ opacity: 0.98 }, { opacity: 0 }], { duration: 1150, easing: 'ease-out' })
    note('God morgen på ' + s.cabin.name + '!')
  }
  $('cabinRest').onclick = () => {
    if (!panel.open || !canAct() || !near()) return
    panel.close()
    rest = 2
    note('En liten pust i bakken …')
  }
  function update(now, dt, camera, walking) {
    if (built !== s.cabin) {
      model?.dispose()
      built = s.cabin
      model = built ? cabinModel(scene, built) : null
    }
    grounds.update(now, camera)
    if (draft) {
      if (!canAct()) return cancel()
      preview()
    }
    if ((draft || building()) && camera.isPerspectiveCamera) {
      const center = (ghost || model).root.position
      const arm = Math.max(12, 9 / camera.aspect)
      camera.position.set(
        center.x - Math.sin(rig.heading) * arm,
        center.y + 8,
        center.z + Math.cos(rig.heading) * arm,
      )
      camera.lookAt(center.x, center.y + 0.8, center.z)
    }
    if (!model) return
    if (building()) {
      age += dt
      if (age >= 3) {
        ui.cue('cabin')
        if (built.moves && hasLooseItems(built)) {
          const boat = built.extras.boat ? ' Båten følger brygga.' : ''
          note('Tilbehøret er pakket ned. Plasser det gratis igjen under «Bygg tilbehør».' + boat, 6200)
        } else note(built.name + ' er klar! Finn hytta på kartet.')
      }
    }
    const { x, y, z } = camera.position
    model.root.visible = Math.hypot(x - built.x, z - built.z) < scene.fog.far + 15
    if (!model.root.visible) return
    let covered = false
    if (!building() && Math.hypot(pos[0] - built.x, pos[1] - built.z) < 15) {
      for (let i = 1; i <= 12; i++) {
        const t = i / 12
        if (hero.root.position.y + 1 + (y - hero.root.position.y - 1) * t > model.root.position.y + 4.1)
          break
        if (inside(built, pos[0] + (x - pos[0]) * t, pos[1] + (z - pos[1]) * t, -0.19)) {
          covered = true
          break
        }
      }
    }
    model.update(now, age, covered)
    if (rest && (walking || !near() || !canAct())) rest = 0
    if (rest) {
      if (camera.isPerspectiveCamera) {
        const [x, z] = relative(built, -0.35, 8)
        const [tx, tz] = relative(built, -1.25, 2.7)
        camera.position.set(x, model.root.position.y + 2.15, z)
        camera.lookAt(tx, model.root.position.y + 1.52, tz)
      }
      hero.sit(relative(built, -1.56, 2.72), model.root.position.y, angle(built))
      rest = Math.max(0, rest - dt)
      if (!rest) {
        fruit.rest()
        note('Uthvilt! Du går raskere i 20 sekunder.')
      }
    }
  }
  return {
    update,
    cancel,
    rotate,
    build,
    travel,
    deck: grounds.deck,
    steps: (x, z) => stepLevel(built, x, z, model?.root.position.y ?? -Infinity),
    blocks: grounds.blocks,
    get plot() {
      return grounds.plot
    },
    get furnishing() {
      return grounds.active
    },
    reset() {
      cancel()
      grounds.reset()
      model?.dispose()
      model = built = null
      age = Infinity
      rest = style = 0
      input.value = ''
      if (panel.open) panel.close()
    },
    get active() {
      return !!draft || grounds.active
    },
    get building() {
      return building()
    },
    get target() {
      const c = s.cabin
      return c && { cabin: true, custom: true, name: c.name, title: c.name, x: c.x, z: c.z, radius: 6 }
    },
    prompt() {
      if (!rest && canAct()) {
        const fire = grounds.prompt()
        if (fire) return fire
      }
      if (!rest && near() && canAct())
        return { model: 'Seterbu', text: 'Hytta mi', detail: 'Hvil eller sov · E', run: open }
    },
  }
}
