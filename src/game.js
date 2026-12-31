import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { worldFarms, farmTrial, fieldSites } from './farm-sites.js'
import { worldField } from './farm-world.js'
import tractorBytes from '../blender/traktor.glb'
import { farms } from './farms.js'
import galleryBytes from '../blender/gruve.glb'
import { waterfall } from './skjaeker.js'
import { gallery } from './gruve.js'
import { oreBeds, underground, gate, falls } from './verdalen.js'
import towerBytes from '../blender/klokketarn.glb'
import * as T from 'three'
import { trialMenu } from './trials.js'
import { steerMower } from './drive-controls.js'
import { mowerSpeed } from './lawn.js'
import { lawnCamera } from './mowing.js'
import { followCamera } from './camera.js'
import { visibility, bindVisibility } from './visibility.js'
import { graphics, resolution, shadowSchedule } from './graphics.js'
import { warmShaders } from './shaders.js'
import { journeySave } from './journey-save.js'
import { keys as saveKeys, read, resume, waypoint, traveler } from './checkpoint.js'
import { activityId, activityTracker } from './activity.js'
import { watchUpdates } from './auto-update.js'
import { displaySync, savedSettings, settings, movementHelp } from './settings.js'
import { tutorial } from './tutorial.js'
import fishBytes from '../blender/fisk.glb'
import itemsBytes from '../blender/funn.glb'
import { orchard } from './fruit.js'
import { collection } from './collection.js'
import { summitFlights, clearRamp } from './flight/summits.js'
import { riverTrips, landingSpot, byKayak } from './kayak/vuku.js'
import { regatta } from './regatta/session.js'
import { regattaTarget } from './regatta/log.js'
import { nearYacht } from './regatta/race.js'
import { pierDeck } from './regatta/piers.js'
import { dockView } from './regatta/harbors.js'
import { kayakTarget } from './kayak/log.js'
import { gameSound } from './sound.js'
import { churchSite, pickupPop } from './pop.js'
import { planting } from './planting.js'
import { playerHome } from './home.js'
import { inside } from './home-data.js'
import { daylight } from './daylight.js'
import { buyer, jobById } from './jobs.js'
import { waterHeight } from './water.js'
import { forestry } from './bridges.js'
import { angling } from './angling.js'
import { wildlife } from './fish.js'
import verdalBytes from '../blender/verdalsora.glb'
import landmarkBytes from '../blender/landemerker.glb'
import muleBytes from '../blender/mule.glb'
import localBytes from '../blender/lokale.glb'
import hikerBytes from '../blender/folge.glb'
import { guiding, restoreTarget } from './pilgrims.js'
import taskBytes from '../blender/oppdrag.glb'
import { goldHunt } from './gold.js'
import { errands } from './errands.js'
import { veraLocked } from './errand-sites.js'
import { atDoor, door } from './mule.js'
import yardBytes from '../blender/kirkegard.glb'
import localChurchBytes from '../blender/kirker.glb'
import churchBytes from '../blender/levanger.glb'
import {
  destinations as sites,
  start,
  near,
  dockIndex,
  landing,
  destination,
  navigable,
  approach,
  ground,
  surface,
  speed,
  islandAt,
  home,
  ferryPosition,
} from './world.js'
import { hike, district } from './journey.js'
import { atlas, distanceText, targetFor } from './atlas.js'
import { atSummit, peaks } from './landmarks.js'
import { landscape, ferry } from './art.js'
import { memorial, atMemorial } from './stiklestad.js'
import { byTing, ting, tingTarget } from './frosta.js'
import { carDeck, rampPhase } from './ferry.js'
import explorerBytes from '../blender/vandrer.glb'
import { explorer } from './explorer.js'
import { actionIcons, restTimer } from './actions.js'
import { races } from './race.js'

const $ = (id) => document.getElementById(id)
const scene = new T.Scene()
scene.background = new T.Color(0x61c3ef)
scene.fog = new T.Fog(0xafe0ed, 32, 137)
const touch = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false
const options = savedSettings()
const sync = displaySync(touch, options)
const antialias = options.graphics !== 'speed'
let renderer
try {
  const field = document.createElement('canvas')
  const context = field.getContext('webgl2', {
    alpha: false,
    antialias,
    powerPreference: 'high-performance',
    desynchronized: !sync.active,
  })
  renderer = new T.WebGLRenderer({ canvas: field, context, antialias })
} catch (e) {
  document.body.innerHTML =
    '<p style="padding:28px">Kirkereisen trenger WebGL 2. Prøv en oppdatert nettleser med maskinvareakselerasjon.</p>'
  throw e
}
const canvas = renderer.domElement
renderer.info.autoReset = false
document.body.prepend(canvas)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scheduleShadow = shadowSchedule(renderer.shadowMap)
const sun = new T.DirectionalLight(0xffefd6, 2.25)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, far: 95 })
sun.shadow.normalBias = 0.033
sun.shadow.bias = -0.00025
const ambient = new T.HemisphereLight(0xfff6e5, 0xc8d9da, 1.92)
scene.add(ambient, sun, sun.target)
async function play() {
  const tower = (await new GLTFLoader().parseAsync(towerBytes.buffer, '')).scene
  const church = (await new GLTFLoader().parseAsync(churchBytes.buffer, '')).scene
  const verdalsora = (await new GLTFLoader().parseAsync(verdalBytes.buffer, '')).scene
  const explorerLibrary = (await new GLTFLoader().parseAsync(explorerBytes.buffer, '')).scene
  const churches = (await new GLTFLoader().parseAsync(localChurchBytes.buffer, '')).scene
  const yardLibrary = (await new GLTFLoader().parseAsync(yardBytes.buffer, '')).scene
  const landmarks = (await new GLTFLoader().parseAsync(landmarkBytes.buffer, '')).scene
  const muleHouse = (await new GLTFLoader().parseAsync(muleBytes.buffer, '')).scene
  const localModels = (await new GLTFLoader().parseAsync(localBytes.buffer, '')).scene
  localModels.add((await new GLTFLoader().parseAsync(hikerBytes.buffer, '')).scene)
  localModels.add((await new GLTFLoader().parseAsync(tractorBytes.buffer, '')).scene)
  const terrain = landscape(
    scene,
    tower,
    church,
    verdalsora,
    churches,
    yardLibrary,
    landmarks,
    muleHouse,
    localModels,
    clearRamp,
  )
  const { blocked, updateScenery, waterMat } = terrain,
    hero = explorer(scene, explorerLibrary),
    boat = ferry(scene)
  const galleryModels = (await new GLTFLoader().parseAsync(galleryBytes.buffer, '')).scene
  const samples = new T.Group()
  const drawWorld = gallery(scene, galleryModels, hero.root, samples)
  const cascade = waterfall(scene, samples)
  const fishLibrary = (await new GLTFLoader().parseAsync(fishBytes.buffer, '')).scene
  const sound = gameSound($, note)
  const updateFish = wildlife(scene, fishLibrary, waterMat, Math.random, sound.cue)
  let stopFadingBoat = terrain.fade.follow(boat.children[0])
  const rig = followCamera()
  const lawnView = lawnCamera()
  const mower = { speed: 0, angle: 0 }
  hero.root.rotation.y = Math.PI
  function mowing() {
    return tasks.cutting && !travel
  }
  let cutting = false,
    restoreOverview = false
  function heading() {
    return lawnView.wide ? 0 : rig.heading
  }
  const viewButton = $('view')
  function showView() {
    const wide = cutting ? lawnView.wide : rig.overview
    const action = cutting
      ? wide
        ? 'Vis spillkamera'
        : 'Vis hele plenen'
      : wide
        ? 'Vis nærbilde'
        : 'Vis oversikt'
    viewButton.toggleAttribute('data-wide', wide)
    viewButton.setAttribute('aria-label', action)
    viewButton.title = action + ' (V)'
  }
  function switchView() {
    if (cutting) {
      release()
      lawnView.setWide(!lawnView.wide)
    } else rig.toggle()
    showView()
  }
  function setCutting(enabled) {
    if (cutting === enabled) return
    cutting = enabled
    if (cutting) {
      note('Opp for fart · Sving til siden · Ned for revers', 3100)
      restoreOverview = rig.overview
      if (restoreOverview) rig.toggle()
      lawnView.setWide(restoreOverview && !rig.steering)
    } else {
      lawnView.setWide(false)
      if (restoreOverview && !rig.overview) rig.toggle()
    }
    $('hud').toggleAttribute('data-lawn', cutting)
    $('hud').toggleAttribute('data-repeat', cutting && !!(pack.s.daily.per?.run && pack.s.per === 'mowing' ||
      pack.s.daily.bjorn?.run && pack.s.jobs.bjorn?.stage === 'mowing'))
    showView()
  }
  viewButton.onclick = switchView
  showView()
  const pos = [...start],
    pad = $('pad'),
    keys = new Set(),
    storeKey = 'kirkereisen.local.v1'
  let found = new Set(),
    remember = true,
    travel = null,
    stick = null,
    focus = null,
    trailGuide = null,
    toastTimer
  let journey = null
  const journal = $('journal')
  try {
    const ids = JSON.parse(localStorage.getItem(storeKey) || '[]')
    found = new Set(sites.filter((s) => ids.includes(s.id)).map((s) => s.id))
  } catch {
    remember = false
  }
  function save() {
    if (journey || ui.closed?.()) return
    try {
      localStorage.setItem(storeKey, JSON.stringify([...found]))
      ui.changed?.()
    } catch {
      remember = false
    }
  }
  const ui = { $, touch, release, note, cue: sound.cue, pop: pickupPop($), fade: terrain.fade }
  const quality = graphics(touch)
  const preferences = settings(ui, rig, applyGraphics, options, sync)
  const help = tutorial(ui, rig, touch)
  const items = (await new GLTFLoader().parseAsync(itemsBytes.buffer, '')).scene
  ui.navigate = (target) => {
    release()
    trailGuide = null
    focus = target
    note('Mål valgt · ' + target.name)
  }
  const pack = collection(scene, items, ui, samples)
  const clock = daylight(scene, sun, ambient, waterMat, pack.advanceDays)
  const fruit = orchard(scene, terrain, ui)
  const mine = goldHunt(scene, terrain, pack, ui)
  const taskModels = (await new GLTFLoader().parseAsync(taskBytes.buffer, '')).scene
  // Clone the prompt models before the actors are moved into the world.
  const icons = actionIcons(
    explorerLibrary,
    $,
    interact,
    boat,
    taskModels,
    items,
    fishLibrary,
    localModels,
  )
  if (worldFarms) {
    ui.fields = {}
    for (const j of farms) if (fieldSites[j.id]) ui.fields[j.id] = worldField(scene, localModels, pack.s, ui, j)
    ui.enterField = () => {
      hideActions()
      hero.root.visible = false
      terrain.fade.clear()
      return lastCamera?.isPerspectiveCamera ? lastCamera.clone() : null
    }
    ui.drawField = (camera, at, dt) => {
      now += dt
      waterMat.uniforms.time.value = now
      const floor = surface(...at)
      refreshView(camera, ...at)
      clock.update(dt, at, floor, camera)
      terrain.prepareView(camera)
      terrain.fade.update(camera, at, floor, dt)
      scheduleShadow(dt*1000, at, pack.s, clock.time)
      drawWorld(renderer, camera, at)
    }
    ui.leaveField = ([x,z], angle) => {
      hero.root.visible = true
      terrain.fade.clear()
      // Step down beside the cab, even when parked across a sloping row.
      for (const side of [1,-1]) {
        const dx = side*2.18*Math.cos(angle), dz = -side*2.18*Math.sin(angle)
        if (!free(x+dx,z+dz) || tasks.blocks(x+dx,z+dz)) continue
        pos.splice(0,2,x+dx,z+dz)
        rig.restore({yaw: Math.atan2(-dx,dz), tilt:.27, distance:5.05, overhead:false})
        hero.root.rotation.y = Math.atan2(-dx,-dz)
        showView()
        break
      }
      hideActions()
    }
  }
  const tasks = errands(
    scene,
    taskModels,
    pack,
    ui,
    pos,
    () => paused() || !!travel || hero.busy || fish.active,
    free,
    localModels,
  )
  let airfields, kayaking, regattaRace, pendingSailTrial = false
  let sailingTrial = false
  const freeSailing = () => sailingTrial
  function paused() {
    return (
      airfields?.active ||
      kayaking?.active ||
      regattaRace?.active ||
      (farmTrial && $('farmChoices').open) ||
      $('welcome').open ||
      $('cabinDesign').open ||
      $('trials').open ||
      $('myJourney').open ||
      $('otherTab').open ||
      rotate.open ||
      journal.open ||
      preferences.open ||
      help.dialog.open ||
      pack.paused ||
      tasks.paused ||
      $('jubilee').open ||
      $('frostating').open ||
      $('goldStory').open
    )
  }
  const forest = forestry(scene, terrain, pack, ui)
  const { skiff } = tasks.local
  // A paused rowing trip becomes a loan until the player resumes or docks.
  ui.roundBlocked = id => id === 'dagpetter' && skiff.borrowed &&
    pack.s.daily.dagpetter?.run?.held?.stage !== 'found'
  ui.roundChanged = id => {
    release()
    hideActions()
    tasks.reset(id)
  }
  ui.faceLake = (yaw) => {
    rig.face(yaw, 0.15)
    hero.root.rotation.y = Math.PI - yaw
  }
  const fish = angling(scene, fishLibrary, waterMat, pack, ui, forest.deck,
    where => updateFish.hasRise(now, where), explorerLibrary, clock)

  ui.deck = forest.deck
  ui.dogStep = (x, z) => free(x, z) && !tasks.blocks(x, z)
  const onLand = () => !travel && !skiff.aboard && !skiff.bailing && !tasks.driving && !hero.busy && !fish.active && !tasks.eating
  const grove = planting(
    scene,
    terrain,
    pack,
    ui,
    forest,
    pos,
    () => onLand() && !house.active && !house.building,
  )
  const house = playerHome({
    scene, library: localModels, terrain, forest, pack, ui, pos, hero, rig, clock, fruit,
    canAct: onLand,
    clear: (x,z) => clearForMower(x,z),
    cancelTools() { release(); hideActions(); grove.cancel() },
    arrive(spot, yaw) {
      pos.splice(0, 2, ...spot)
      rig.restore({ yaw, tilt: 0.17, distance: 5.05, overhead: false })
      hero.root.rotation.y = Math.PI - yaw
      arrival = focus = trailGuide = null
      showView()
      ui.changed?.()
    },
  })
  ui.walkFloor = (x,z) => Math.max(surface(x,z), sailingTrial ? pierDeck(x,z) : -Infinity, forest.deck(x,z), house.deck(x,z), house.steps(x,z), airfields?.deck(x,z) ?? -Infinity)
  const race = races(scene, ui, pack, pos, () => onLand() && !paused() && !house.active && !house.building && !house.furnishing)
  ui.racing = () => race.active
  ui.onFerry = () => !!travel
  for (const j of [buyer, jobById.sunniva, jobById.birthday, jobById.dagpetter, jobById.pilgrim, ...farms]) {
    $('route' + j.id).onclick = () => {
      $('satchel').close()
      grove.cancel()
      house.cancel()
      const at = ui.fields?.[j.id]?.spot ?? j.at
      ui.navigate({ custom: true, x: at[0], z: at[1], name: j.name, radius: 2.5 })
    }
  }
  $('seePack').onclick = () => $('pack').onclick()
  const departures = ['Ytterøy', 'Levanger'].map((place, from) => ({
    text: 'Ta ferja',
    detail: 'Til ' + place + ' · E',
    run: () => board(from),
  }))
  // The live collection empties when the pickup animation finishes.
  const pickups = $('pickups')
  const fruitBadges = pickups.getElementsByClassName('fruit')
  const ready = restTimer()
  let actions = {}
  function hideActions() {
    ready(0, true)
    actions = {}
    icons.hide()
  }
  hideActions()
  function interact(name) {
    // E also works on arrival at the pier, before the floating buttons appear.
    const a = name === 'ferry' ? departures[dockIndex(pos)] : actions[name]
    if (!a || travel || hero.busy || paused() || fish.active || house.active || house.building) return
    if (a.hint) {
      note(a.hint, 4200)
      return
    }
    release()
    hideActions()
    if (a.rock)
      hero.begin(
        a.rock,
        a.run,
        rig.heading,
        (n, at) => {
          a.strike(n, at)
          sound.cue('pick', n)
        },
        a.contact(pos),
      )
    else if (a.tree) hero.begin(a.tree, a.run, rig.heading, (n) => sound.cue('axe', n))
    else a.run()
  }
  const jubilee = {
    model: 'StiklestadMonument',
    figure: terrain.monument,
    speaker: memorial,
    text: 'Les om jubileet',
    detail: 'Stiklestad 2030 · E',
    run() {
      if (atMemorial(pos)) $('jubilee').showModal()
    },
  }
  $('jubileeClose').onclick = () => $('jubilee').close()
  const assembly = {
    model: 'Tinghaugen',
    figure: terrain.assembly,
    speaker: ting,
    text: 'Les om Frostatinget',
    detail: 'Tinghaugen · E',
    run() {
      if (byTing(...pos)) $('frostating').showModal()
    },
  }
  $('closeTing').onclick = () => $('frostating').close()
  const knock = {
    text: 'Bank på døra',
    detail: 'Hos Børge · E',
    run() {
      if (!atDoor(pos) || pack.s.borge) return
      hero.root.rotation.y = Math.atan2(door[0] - pos[0], door[1] - pos[1])
      sound.cue('door')
      pack.knock()
    },
  }
  function activities(dt, walking) {
    if (house.active || house.building) return
    if (skiff.aboard || skiff.bailing) {
      const stopped = ready(dt, walking || !(skiff.borrowed || skiff.privateBoat))
      const cast = stopped ? fish.nearby(pos, hero.root.rotation.y, true) : null
      actions = { local: tasks.prompt, cast }
      return skiff.privateBoat ? skiff.waterName() : 'Hovatnet'
    }
    if (grove.active) {
      actions = { local: grove.preview(heading()) }
      return
    }
    const prompt = tasks.prompt ?? (!tasks.driving && pack.market.prompt(pos))
    if (prompt && !travel && !hero.busy) {
      ready(0, true)
      actions = { [prompt.icon]: prompt }
      return
    }
    const rest = ready(dt, walking || tasks.driving || !!travel || hero.busy || tasks.eating)
    const cast = travel ? null : fish.nearby(pos, hero.root.rotation.y)
    if (!rest || fruitBadges.length) {
      if (!$('tools').hidden) hideActions()
      return cast?.waterName
    }
    if (pack.paused) return hideActions()
    if (grove.present) {
      actions = { local: grove.present }
      return
    }
    if (race.prompt) {
      // A tree planted beside a start gate must remain harvestable.
      actions = { local: race.prompt, work: grove.nearbyTree() }
      return
    }
    const takeoff = onLand() && !race.active && airfields?.prompt(pos)
    if (takeoff) {
      actions = { local: takeoff }
      return
    }
    if (atMemorial(pos)) {
      actions = { local: jubilee }
      return
    }
    if (byTing(...pos)) {
      actions = { local: assembly }
      return
    }
    const scope = pack.atScope(pos)
    if (scope) {
      actions = { local: scope }
      return
    }
    const pick = !paused() && mine.prompt()
    const hut = house.prompt()
    if (hut) {
      actions = { local: hut, cast }
      return cast?.waterName
    }
    if (pick) {
      actions = { pick }
      return
    }
    const bridge = forest.prompt(
      pos,
      Math.atan2(Math.sin(hero.root.rotation.y), Math.cos(hero.root.rotation.y)),
    )
    const work = grove.nearbyTree(forest.nearbyTree(pos))
    actions = {
      local: onLand() && !race.active && (kayaking?.prompt(pos) ?? regattaRace?.prompt(pos)),
      ferry: departures[dockIndex(pos)],
      work,
      bridge,
      cast,
      knock: !pack.s.borge && atDoor(pos) ? knock : null,
    }
    return cast?.waterName
  }
  // Keep any open map or confirmation underneath the rotation prompt.
  const rotate = $('rotate')
  rotate.addEventListener('cancel', (event) => event.preventDefault())
  const screens = atlas({
    fields: ui.fields,
    freeSailing,
    cabin: () => house.target,
    openMap,
    pos,
    travelBlocked: (site) => race.active ? 'Avslutt løpet før hurtigreise'
      : veraLocked(pack.s, site) ? 'Gi bjørnen blåbær på veien til Vera først' : '',
    found,
    visit,
    choose(s) {
      trailGuide = null
      focus = s
      journal.close()
      note('Mål valgt · ' + s.name)
    },
    onClose() {
      release()
      resize()
    },
  })
  let sample = 0,
    frames = 0,
    lastX = Infinity,
    lastZ = Infinity
  let viewRange,
    limited = false,
    lastCamera = null,
    lastWidth = 0,
    lastHeight = 0,
    lastRatio = 0
  function resize() {
    // CSS determines the game area. A pinch must never write a scaled CSS size on the WebGL canvas.
    const width = canvas.clientWidth || innerWidth,
      height = canvas.clientHeight || innerHeight
    if (width <= height) {
      kayaking?.pause()
      regattaRace?.pause()
      tasks.wash.stop()
      tasks.local.farm.stop()
      screens.stop()
      if (!rotate.open) {
        release()
        rotate.showModal()
      }
      return
    }
    if (rotate.open) rotate.close()
    const ratio = resolution(quality.current, width, height, devicePixelRatio)
    if (ratio !== lastRatio || width !== lastWidth || height !== lastHeight) {
      rig.resize(width, height)
      lawnView.resize(width / height)
      // Resize the backing store once, without assigning a CSS width or height.
      renderer.setDrawingBufferSize(width, height, ratio)
      kayaking?.resize(width, height)
      // Resizing clears WebGL, even when the tutorial has paused the frame loop.
      if (lastCamera && (help.dialog.open || $('welcome').open)) drawWorld(renderer, lastCamera, pos)
      lastWidth = width
      lastHeight = height
      lastRatio = ratio
    }
    screens.resize()
  }
  function updateGraphics() {
    const profile = quality.current
    limited = profile.limited
    const enabling = profile.shadows && !sun.castShadow
    renderer.shadowMap.enabled = sun.castShadow = profile.shadows
    renderer.shadowMap.needsUpdate = profile.shadows
    // r180 draws depth before setupLights(). Prime the light counts or the first
    // shadow pass after speed mode compiles a third set of depth programs.
    if (enabling && lastCamera) renderer.compile(new T.Group(), lastCamera, scene)
    viewRange = visibility($('viewDistance').value, profile)
    scene.fog.near = viewRange.near
    scene.fog.far = viewRange.far
    $('viewDistance').disabled = $('graphics').value === 'speed'
    $('rangeHint').textContent = limited
      ? 'Kortere sikt for bedre flyt.'
      : 'Lengre sikt krever mer grafikkraft.'
    lastX = Infinity
    sample = 0
    resize()
  }
  function refreshView(camera, x, z) {
    const far = viewRange.far + 2
    if (camera.isPerspectiveCamera && camera.far !== far) {
      camera.far = far
      camera.updateProjectionMatrix()
    }
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 > 9) {
      updateScenery(x, z, limited, viewRange)
      lastX = x
      lastZ = z
    }
  }
  function applyGraphics() {
    quality.select($('graphics').value)
    updateGraphics()
  }
  bindVisibility($('viewDistance'), updateGraphics)
  applyGraphics()
  addEventListener('resize', resize)
  globalThis.visualViewport?.addEventListener('resize', resize)
  if (globalThis.ResizeObserver) new ResizeObserver(resize).observe(canvas)
  const markers = sites.map((s) => {
    const gem = new T.Mesh(new T.OctahedronGeometry(0.35), new T.MeshBasicMaterial())
    if (s.entry) gem.position.set(s.entry[0], 1, s.entry[1])
    else gem.position.set(s.x, 1, s.z + (s.id === 'kapell' ? -1 : 1) * (s.rz + 1.16))
    gem.userData.base = ground(gem.position.x, gem.position.z) + 1.2
    scene.add(gem)
    return gem
  })
  const mainTotal = sites.filter((s) => !s.poi).length
  const otherTotal = sites.length - mainTotal
  function counters() {
    const b = sites.filter((s) => s.poi && found.has(s.id)).length
    $('mainCount').textContent = found.size - b + ' / ' + mainTotal
    $('poiCount').textContent = b + ' / ' + otherTotal
    $('count').setAttribute(
      'aria-label',
      'Mine besøk · ' +
        (found.size - b) +
        ' av ' +
        mainTotal +
        ' kirker og ' +
        b +
        ' av ' +
        otherTotal +
        ' andre steder',
    )
    sites.forEach((s, i) => {
      markers[i].visible = !found.has(s.id)
      markers[i].material.color.set(s.poi ? 0x913bcc : 0xffbc1b)
    })
  }
  counters()
  function note(message, duration = 2350) {
    clearTimeout(toastTimer)
    $('toast').hidden = false
    $('toast').textContent = message
    toastTimer = setTimeout(() => ($('toast').hidden = true), duration)
  }
  // Keep the arrival latched until we have actually left the site.
  // Fast travel starts outside the discovery radius, on the approach path.
  let arrival = null
  function announceArrival(s, distance = s.radius) {
    arrival = { site: s, exit: distance + 1.6 }
    const counter = s.poi ? 'poiCount' : 'mainCount'
    ui.pop(counter, s.name, found.has(s.id) ? 0 : 1, null, churchSite(s) ? 'mainCount' : 'poiCount')
  }
  function collect(s) {
    found.add(s.id)
    save()
    counters()
    sound.cue(s.model === 'bell' ? 'tower' : s.poi && s.id !== 'logtun' ? 'site' : 'church')
  }
  function board(from) {
    travel = { from, t: 0, angle: ferryPosition(from)[2] }
    trailGuide = null
    // Orbit the whole ship while sailing. Its saloon spans the camera target.
    stopFadingBoat()
    rig.face(1.07 - travel.angle + (from ? Math.PI : 0))
    $('toast').hidden = true
    sound.cue('depart')
  }
  function sailing(dt) {
    const v = travel
    v.t = Math.min(1, v.t + dt / 14)
    const q = v.from === 0 ? v.t : 1 - v.t
    const [x, z, angle] = ferryPosition(T.MathUtils.smoothstep(q, rampPhase, 1 - rampPhase))
    pos[0] = x
    pos[1] = z
    const diff = angle - v.angle
    const turn = Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 6))
    v.angle += turn
    rig.turn(-turn)
    hero.root.rotation.y = v.angle + (v.from ? 0 : Math.PI)
    if (v.t === 1) {
      pos.splice(0, 2, ...landing(1 - v.from))
      sound.cue('dock')
      note(v.from ? 'Tilbake i Levanger' : 'Velkommen til Ytterøy')
      rig.face(v.from ? Math.PI : -0.85)
      hero.root.rotation.y = v.from ? 0 : Math.PI
      stopFadingBoat = terrain.fade.follow(boat.children[0])
      travel = null
    }
  }
  function stopStick() {
    stick = null
    pad.style.display = 'none'
    pad.firstElementChild.style.transform = ''
  }
  function release() {
    mower.speed = 0
    keys.clear()
    fish.letGo()
    stopStick()
    rig.end()
  }
  function endPointer(e) {
    rig.end(e.pointerId)
    if (stick?.id === e.pointerId) stopStick()
  }
  addEventListener('blur', release)
  addEventListener('blur', screens.stop)
  addEventListener('blur', tasks.local.farm.stop)
  addEventListener('pagehide', release)
  // The finger may lift over a button or outside the canvas. Keep the other
  // thumb independent, and don't rely on a later lostpointercapture event.
  addEventListener('pointerup', endPointer, true)
  addEventListener('pointercancel', endPointer, true)
  canvas.addEventListener('lostpointercapture', endPointer)
  function lastTouch(e) {
    // Touch identifiers and pointer IDs are separate. Only infer a release
    // from the touch list when there are no fingers left on the screen.
    if (stick?.type === 'touch' && e.touches.length === 0) stopStick()
  }
  for (const name of ['touchend', 'touchcancel'])
    addEventListener(name, lastTouch, { capture: true, passive: true })
  canvas.addEventListener('pointerdown', (e) => {
    if (paused() || fish.active) return
    // A new primary contact starts a fresh gesture even if the OS interrupted
    // the previous one without sending a release. IDs may also be reused.
    if (stick && (stick.id === e.pointerId || (e.isPrimary && stick.type === e.pointerType))) stopStick()
    rig.end(e.pointerId)
    const look =
      !lawnView.wide && !rig.overview && (e.pointerType === 'mouse' || e.clientX > innerWidth / 2)
    if (!look && (travel || stick)) return
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch (error) {
      if (error.name === 'NotFoundError') return
      throw error
    }
    if (look) return rig.start(e)
    stick = {
      id: e.pointerId,
      type: e.pointerType,
      captured: canvas.hasPointerCapture(e.pointerId),
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      dz: 0,
    }
    Object.assign(pad.style, { left: stick.x + 'px', top: stick.y + 'px', display: 'flex' })
    pad.firstElementChild.style.transform = ''
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons === 0 && e.pointerType !== 'touch') return endPointer(e)
    rig.drag(e)
    if (!stick || stick.id !== e.pointerId) return
    const x = e.clientX - stick.x,
      z = e.clientY - stick.y,
      k = Math.max(34, Math.hypot(x, z))
    stick.dx = x / k
    stick.dz = z / k
    pad.firstElementChild.style.transform = 'translate(' + stick.dx * 30 + 'px,' + stick.dz * 30 + 'px)'
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!fish.active && !paused() && !lawnView.wide && !house.furnishing) rig.zoom(e.deltaY)
    },
    { passive: false },
  )
  addEventListener('keydown', (e) => {
    if (airfields?.active || kayaking?.active || regattaRace?.active) return
    const k = e.key.toLowerCase()
    if (
      $('welcome').open ||
      help.dialog.open ||
      $('trials').open ||
      $('myJourney').open ||
      $('otherTab').open ||
      $('jubilee').open ||
      $('frostating').open ||
      $('goldStory').open ||
      rotate.open ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      (e.repeat && !house.plot) ||
      $('confirm').open
    )
      return
    if (pack.paused || preferences.open || tasks.paused || $('cabinDesign').open || house.building) return
    if (house.active) {
      if (house.plot?.nudge(k)) {
        e.preventDefault()
        return
      }
      if (e.repeat) return
      if (k === 'escape') return house.cancel()
      if (k === 'r') return house.rotate()
      if (k === 'e') return house.build()
      if (k === 'c' || k === 'm') house.cancel()
      else if (house.furnishing) return
    }
    if (fish.active) {
      if (k === 'escape') fish.stop()
      if (k === 'r') fish.jerk()
      if (k === ' ' && e.target === $('fishShare')) return
      if (k === 'e' || k === ' ') {
        e.preventDefault()
        fish.reel(k)
      }
      return
    }
    if (k === 'f3') {
      e.preventDefault()
      $('performance').hidden = !$('performance').hidden
      return
    }
    if (k === 'm') {
      journal.open ? journal.close() : openMap()
      return
    }
    if (journal.open) return
    if (k === 'escape' && grove.active) return grove.cancel()
    if (k === 'v') switchView()
    if (k === 'q' && !lawnView.wide)
      rig.face(Math.atan2(Math.sin(hero.root.rotation.y), -Math.cos(hero.root.rotation.y)))
    if (k === 'c') {
      $('pack').onclick()
      return
    }
    if (k === 'f') {
      interact('cast')
      return
    }
    if (k === 'e') {
      if (grove.active) return interact('local')
      if (tasks.prompt) return interact(tasks.prompt.icon)
      if (actions.local) return interact('local')
      if (actions.trade || actions.smith) return interact(actions.trade ? 'trade' : 'smith')
      if (dockIndex(pos) >= 0) interact('ferry')
      else if (actions.pick) interact('pick')
      else if (actions.knock) interact('knock')
      else interact(actions.bridge?.run ? 'bridge' : actions.work ? 'work' : 'cast')
      return
    }
    keys.add(k)
  })
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase()
    keys.delete(k)
    fish.letGo(k)
  })
  const key = (...a) => Number(a.some((k) => keys.has(k)))
  function free(x, z) {
    if (inside(pack.s.cabin, x, z, .18) || house.blocks(x,z)) return false
    if (sailingTrial && Number.isFinite(pierDeck(x,z))) return true
    if (Number.isFinite(house.deck(x,z)) || Number.isFinite(airfields?.deck(x,z))) return true
    return Number.isFinite(forest.deck(x, z)) || (!grove.blocks(x, z) && navigable(blocked, x, z))
  }
  const clearForMower = (x, z) => !tasks.blocks(x, z) && free(x, z) && (!airfields || airfields.allows(pos,x,z))
  function move(dt, boost) {
    const side = key('arrowright', 'd') - key('arrowleft', 'a') + (stick?.dx || 0)
    const forward = key('arrowdown', 's') - key('arrowup', 'w') + (stick?.dz || 0)
    if (!lawnView.wide) rig.turn((key('l') - key('j')) * dt * 2.2)
    if (skiff.aboard) {
      const [dx, dz] = rig.walkInput(side, forward, dt)
      if (rig.steering) hero.root.rotation.y = rig.facing
      else if (Math.hypot(dx, dz) >= 0.1) {
        const turn = Math.atan2(dx, dz) - hero.root.rotation.y
        hero.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10))
      }
      skiff.step(dx, dz, dt)
      return false
    }
    if (tasks.driving) {
      mower.angle = hero.root.rotation.y
      const [dx, dz] = steerMower(mower, dt, side, forward)
      hero.root.rotation.y = mower.angle
      if (mower.speed) {
        const offset = rig.facing - mower.angle
        rig.turn(Math.atan2(Math.sin(offset), Math.cos(offset)))
        if (dx && clearForMower(pos[0] + dx, pos[1])) pos[0] += dx
        if (dz && clearForMower(pos[0], pos[1] + dz)) pos[1] += dz
      }
      return mower.speed < 0
    }
    mower.speed = 0
    let [dx, dz] = rig.walkInput(side, forward, dt)
    if (rig.steering) hero.root.rotation.y = rig.facing
    const k = Math.hypot(dx, dz)
    if (k < 0.1) return false
    if (!rig.steering) hero.root.rotation.y = Math.atan2(dx, dz)
    const pace = speed * boost
    dx *= (dt * pace) / Math.max(k, 1)
    dz *= (dt * pace) / Math.max(k, 1)
    // Check the valley boundary even on player-built bridges.
    if (dx && clearForMower(pos[0] + dx, pos[1])) pos[0] += dx
    if (dz && clearForMower(pos[0], pos[1] + dz)) pos[1] += dz
    return rig.steering && forward > 0
  }
  // Enforce the same rule on the actual move as on the map controls.
  function visit(s) {
    if (race.active) return
    if (journal.open && s.cabin) return house.travel()
    if (!journal.open || travel || skiff.aboard || skiff.bailing || !found.has(s.id) || veraLocked(pack.s, s)) return
    const spawn = approach(s, free)
    if (!spawn) {
      note('Velg et annet startsted')
      return
    }
    hero.cancel()
    hideActions()
    pos.splice(0, 2, ...spawn)
    // Frame the sign beside the walker's cap at both factory entrances.
    const heading = Math.atan2(s.x - pos[0], pos[1] - s.z) + (s.model === 'industry' ? 0.18 : 0)
    const lowBuilding = s.model === 'ruin' || s.model === 'bell' || s.id === 'vera' || s.id === 'kapell'
    rig.face(
      heading,
      s.model === 'industry'
        ? 0.03
        : lowBuilding
          ? 0.22
          : s.id === 'stiklestad'
            ? 0.138
            : s.id === 'verdalsora'
              ? -0.045
              : 0.018,
    )
    hero.root.rotation.y = Math.PI - heading
    trailGuide = null
    focus = s
    journal.close()
    announceArrival(s, Math.hypot(s.x - pos[0], s.z - pos[1]))
  }
  function openMap(book = false) {
    if (house.building) return
    house.cancel()
    grove.cancel()
    release()
    screens.open(book, remember, !!trailGuide, !!travel || skiff.aboard || skiff.bailing)
  }
  $('endHike').onclick = () => {
    if (!journal.open || travel || !trailGuide) return
    journal.close()
    trailGuide = null
    note('Turen er avsluttet')
  }
  $('open').onclick = () => openMap()
  $('count').onclick = () => openMap(true)
  $('clear').onclick = () => $('confirm').showModal()
  $('cancel').onclick = () => $('confirm').close()
  $('again').onclick = () => {
    if (!saves.reset()) return
    race.cancel()
    house.reset()
    clock.restore(0)
    hero.cancel()
    hideActions()
    grove.reset()
    forest.reset()
    pack.reset()
    fruit.restore()
    mine.reset()
    mower.speed = 0
    tasks.reset()
    arrival = null
    found.clear()
    trailGuide = null
    focus = null
    save()
    counters()
    pos.splice(0, 2, ...start)
    rig.face(0)
    hero.root.rotation.y = Math.PI
    saves.changed()
    $('confirm').close()
    journal.close()
    note('Ny reise fra Levanger')
  }
  const preview = trialMenu(
    $,
    () => {
      if (paused() || house.building) return false
      house.cancel()
      if (travel && !journey) {
        note('Du kan velge en prøve når ferja legger til.')
        return false
      }
      if (fish.active) fish.stop()
      if (!journey && !saves.closed) progress?.flush(true)
      release()
      return true
    },
    swapTrial,
    tasks.local.testDrive,
  )

  function swapTrial(trial) {
    sailingTrial = !!trial?.sailing
    pendingSailTrial = trial?.sailing === 'intro'
    race.cancel()
    if (trial && !journey) saves.leave()
    release()
    hero.cancel()
    hideActions()
    if (trial && !journey)
      journey = {
        pos: [...pos],
        bag: JSON.parse(JSON.stringify(pack.s)),
        fruit: fruit.snapshot(),
        daytime: clock.time,
        visited: [...found],
        view: rig.snapshot(),
        cutting,
        wide: lawnView.wide,
        restoreOverview,
        rotation: hero.root.rotation.y,
        arrival,
        focus,
        trailGuide,
      }
    const next = trial ?? journey
    if (!next) return
    if (travel) {
      travel = null
      stopFadingBoat = terrain.fade.follow(boat.children[0])
    }
    // Remove changes while the old journey is still loaded, then rebuild the new one.
    house.reset()
    clock.restore(next.daytime)
    grove.reset()
    forest.reset()
    mine.reset()
    pack.loadJourney(next.bag, !!trial)
    fruit.restore(next.fruit)
    forest.restore()
    mine.restore()
    tasks.reset()
    mower.speed = 0
    setCutting(false)
    arrival = next.arrival ?? null
    focus = restoreTarget(pack.s.pilgrims, next.focus ?? null)
    trailGuide = next.trailGuide ?? null
    found.clear()
    for (const id of next.visited) found.add(id)
    counters()
    pos.splice(0, 2, ...next.pos)
    if (trial) {
      rig.restore({
        yaw: trial.yaw,
        tilt: trial.tilt ?? (trial.bag.per === 'mowing' || trial.bag.jobs?.bjorn?.stage === 'mowing' ? 0.018 : trial.bag.cabin ? 0.075 : 0.21),
        distance: 5.05,
        overhead: false,
      })
      hero.root.rotation.y = Math.PI - trial.yaw
    } else {
      rig.restore(next.view)
      cutting = next.cutting
      restoreOverview = next.restoreOverview
      lawnView.setWide(next.wide)
      $('hud').toggleAttribute('data-lawn', cutting)
      hero.root.rotation.y = next.rotation
      journey = null
    }
    showView()
    lastX = Infinity
    terrain.fade.clear()
    $('pickups').replaceChildren()
    $('toast').hidden = true
    if (trial?.explore) openMap()
  }
  function display(el, value) {
    if (el.textContent !== value) el.textContent = value
  }
  // All anchors use the 80 × 80 SVG viewBox. Rotating text around its font
  // bounds makes the letters drift on browsers with different font metrics.
  const needle = $('northDial')
  const north = $('dialN'),
    east = $('dialE'),
    south = $('dialS'),
    west = $('dialW')
  let dialHeading
  function dialLetter(letter, dx, dy) {
    letter.setAttribute('x', 40 + dx)
    letter.setAttribute('y', 40 + dy)
  }
  function updateCompass(yaw) {
    if (yaw === dialHeading) return
    dialHeading = yaw
    needle.setAttribute('transform', 'rotate(' + (-yaw * 180) / Math.PI + ' 40 40)')
    const x = 29.5 * Math.sin(yaw)
    const y = 29.5 * Math.cos(yaw)
    dialLetter(north, -x, -y)
    dialLetter(east, y, -x)
    dialLetter(south, x, y)
    dialLetter(west, -y, x)
  }
  let byFalls = false
  function guide(waterName, bearing = heading()) {
    const nearFalls = Math.hypot(pos[0] - falls[0], pos[1] - falls[1])
    if (!byFalls && nearFalls < 11 && !paused()) {
      note('Skjækerfossen · Laks og ørret')
      byFalls = true
    }
    if (nearFalls > 19) byFalls = false
    const location = travel ? 'Trondheimsfjorden' : district(pos)
    display($('area'), waterName || location || 'Fra Frosta til Vera')
    let target = destination(pos, found)
    if (trailGuide) {
      target = trailGuide(pos)
      if (!target) {
        trailGuide = null
        note('Fra Tautra til Vera · turen er fullført!')
        target = destination(pos, found)
      }
    } else if (focus) target = targetFor(focus, pos)
    const task = race.guide ?? (!focus && !trailGuide ? airfields?.guide : null) ?? (underground(...pos)
      ? {
          title:
            'Gullsteiner · ' +
            oreBeds.filter(({ id }) => pack.s.gold[id]).length +
            ' / ' +
            oreBeds.length,
          label: 'Til utgangen',
          point: [gate[0], gate[1] - 2],
        }
      : !travel && (tasks.guide() || (!trailGuide && guiding(pack.s.pilgrims, focus)) || grove.growthInfo()))
    if (task) target = task
    updateCompass(bearing)
    $('lawnMeter').hidden = task?.progress === undefined
    if (task?.progress !== undefined) $('lawnMeter').value = task.progress
    const hideArrow = !target?.point || !!travel
    $('arrow').toggleAttribute('hidden', hideArrow)
    display($('distance'), hideArrow || target.hideDistance ? '' : distanceText(target.point, pos))
    display(
      $('direction'),
      travel
        ? 'På fjorden'
        : task
          ? task.title
          : trailGuide
            ? location || 'Gangtid igjen'
            : target
              ? 'Til målet'
              : sites.length + ' av ' + sites.length + ' steder',
    )
    display(
      $('next'),
      travel ? (travel.from ? 'Levanger' : 'Ytterøy') : target?.label || 'Alle steder funnet!',
    )
    if (target?.point)
      $('arrow').style.transform =
        'rotate(' + (Math.atan2(target.point[0] - pos[0], pos[1] - target.point[1]) - bearing) + 'rad)'
  }
  const saved = resume(read(saveKeys.point), (x, z) =>
    skiff.aboardHere(x,z) || clearForMower(x, z), house.target)
  if (pack.s.cabin?.sailing && (!saved || !skiff.aboardHere(...saved.pos))) delete pack.s.cabin.sailing
  if (saved) {
    clock.restore(saved.daytime)
    pos.splice(0, 2, ...saved.pos)
    rig.restore(saved.view)
    hero.root.rotation.y = saved.rotation
    focus = restoreTarget(pack.s.pilgrims, saved.focus)
    if (saved.trail) trailGuide = hike(saved.trail)
    showView()
  }
  const playerId = await activityId()
  const progress = playerId && activityTracker(playerId, () => ({
    named: pack.board.named(),
    churches: sites.every(site => site.poi || found.has(site.id)),
    bag: pack.s,
  }))
  const saves = journeySave({
    $,
    note,
    release,
    testing: () => !!journey,
    canPrompt: () => !paused() && !fish.active && !travel && !hero.busy && !document.hidden && !house.active && !house.building,
    snapshot() {
      let profile = null
      try {
        profile = traveler(read(saveKeys.profile))
      } catch {}
      return {
        version: 1,
        point: {
          ...waypoint(pos, rig.snapshot(), hero.root.rotation.y, focus, travel, trailGuide),
          daytime: Math.floor(clock.time),
        },
        bag: pack.s,
        visits: [...found],
        profile,
        ...(playerId ? { activityId: playerId } : {}),
      }
    },
  })
  ui.changed = saves.changed
  ui.closed = () => saves.closed
  const wake = typeof WEB_VERSION !== 'undefined' && watchUpdates(WEB_VERSION,
    () => saves.canUpdate && !paused() && !race.active && onLand() && !grove.active &&
      !house.active && !house.building && !house.furnishing && !stick && !keys.size && !pack.board.waiting,
    () => remember && pack.save(false) && saves.prepareUpdate())
  const frameTimes = []
  let now = 0,
    prev = 0
  function saveLawn() {
    if (saves.closed) return
    if (!journey) progress?.flush(true)
    if (pack.s.per === 'mowing' || pack.s.jobs.bjorn?.stage === 'mowing' || tasks.wash.open || tasks.local.farm.open)
      pack.save(false)
    saves.leave()
  }
  addEventListener('pagehide', saveLawn)
  addEventListener('visibilitychange', () => {
    if (document.hidden) {
      tasks.wash.stop()
      tasks.local.farm.stop()
      saveLawn()
    } else saves.reconnect()
    prev = 0
    sample = 0
    quality.restart()
    release()
  })
  function frame(ms) {
    requestAnimationFrame(frame)
    const elapsed = prev ? ms - prev : 0
    // Limit motion, but let the sky and construction keep real play time on slow devices.
    const seconds = Math.max(0, elapsed * .001)
    const dt = Math.min(seconds, 0.15)
    prev = ms
    // Window occlusion can throttle animation frames even when document.hidden stays false.
    if (elapsed > 500) {
      if (wake && elapsed > 3000) wake()
      sample = 0
      quality.restart()
    }
    if (!document.hidden) saves.tick(ms)
    const onWater = kayaking?.active ? kayaking : regattaRace?.active ? regattaRace : null
    if (onWater) {
      sound.update(pos, rig.heading, pack.s, null, false, true, null, null)
      renderer.info.reset()
      onWater.frame(dt, lastWidth, lastHeight)
      if (!journey && !saves.closed && !document.hidden) progress?.tick(seconds, onWater.racing)
      quality.restart()
      frameTimes.length = 0
      sample = 0
      return
    }
    if (pack.board.waiting && !paused() && !document.hidden && !saves.closed) {
      // Show the landscape behind the dialog without moving, collecting or
      // starting any quests before the player has chosen a name or journey.
      const [x,z] = pos, floor = ui.walkFloor(x,z)
      hero.root.position.set(x, floor + .025, z)
      lastCamera = rig.update(pos, .016, false, floor, false, false)
      refreshView(lastCamera, x, z)
      clock.update(0, pos, floor, lastCamera)
      drawWorld(renderer, lastCamera, pos)
      pack.board.welcome(!!saved || found.size > 0 || pack.s.coins.length > 0)
    }
    const farm = tasks.local.farm
    if (farm.open && !document.hidden && !rotate.open && !$('otherTab').open && !saves.closed) {
      if (!journey) progress?.tick(seconds, true)
      sound.update(pos, rig.heading, pack.s, null, false, true, null, null, false, farm.rpm)
      renderer.info.reset()
      farm.frame(dt, lastWidth, lastHeight, renderer)
      if (worldFarms && !farm.open) guide()
      quality.restart()
      sample = 0
      return
    }
    if (tasks.wash.open && !document.hidden && !rotate.open && !$('otherTab').open && !saves.closed) {
      if (!journey) progress?.tick(seconds, tasks.wash.spraying)
      sound.update(pos, rig.heading, pack.s, null, false, true, null, null, tasks.wash.spraying)
      renderer.info.reset()
      tasks.wash.frame(dt, lastWidth, lastHeight, renderer)
      quality.restart()
      sample = 0
      return
    }
    if (paused() || document.hidden) {
      sound.update(pos, rig.heading, pack.s, travel, fish.active, true, null, null, false,
        !document.hidden && !rotate.open ? tasks.local.driveSpeed : 0)
      quality.restart()
      frameTimes.length = 0
      sample = 0
      return
    }
    if (!sample) {
      sample = ms
      frames = 0
      frameTimes.length = 0
    } else if (!$('performance').hidden) frameTimes.push(elapsed)
    frames++
    if (ms - sample > 1400) {
      const fps = ((frames - 1) * 1000) / (ms - sample)
      if (!$('performance').hidden && frameTimes.length) {
        frameTimes.sort((a, b) => a - b)
        const msAt = q => frameTimes[Math.ceil(q * frameTimes.length) - 1].toFixed(1)
        const { calls, triangles } = renderer.info.render
        display(
          $('performance'),
          `${Math.round(fps)} bilder/s · nivå ${quality.level} · ${canvas.width}×${canvas.height}\n` +
          `Median ${msAt(.5)} · p95 ${msAt(.95)} · p99 ${msAt(.99)} · maks ${msAt(1)} ms\n` +
          `${calls} kall · ${triangles} trekanter · ${renderer.info.programs.length} programmer · ` +
          Math.max(0, Math.round(ground(pos[0], pos[1]) * 18)) + ' moh.',
        )
      }
      if (quality.sample(fps)) updateGraphics()
      sample = 0
    }
    // Reset after sampling the previous complete frame, including shadows and icons.
    renderer.info.reset()
    now += dt
    waterMat.uniforms.time.value = now
    cascade(now, pos)
    if (fish.active) {
      if (!journey) progress?.tick(seconds, true)
      updateFish(now)
      sound.update(pos, rig.heading, pack.s, travel, true, false)
      const camera = fish.view(dt, lastWidth / lastHeight)
      refreshView(camera, ...pos)
      clock.update(seconds, pos, surface(...pos), camera)
      terrain.fade.clear()
      hero.root.visible = false
      terrain.prepareView(camera)
      scheduleShadow(elapsed, pos, pack.s, clock.time)
      renderer.render(scene, camera)
      fish.drawCatch(renderer)
      hero.root.visible = true
      return
    }
    // Check only a capture that was actually acquired. A stationary thumb
    // can legitimately hold the same direction for the entire journey.
    if (stick?.captured && !canvas.hasPointerCapture(stick.id)) stopStick()
    setCutting(mowing())
    const rowing = skiff.aboard
    display($('controlHelp'), tasks.driving ? 'Opp for fart · Sving til siden · Ned for revers' : movementHelp(rig.steering, rowing))
    const onFoot = !travel && !tasks.driving && !rowing
    const boost = onFoot ? fruit.multiplier(dt) : 1
    const steps = Math.max(1, Math.ceil(dt * 40 * boost))
    const [beforeX, beforeZ] = pos
    let backing = false
    if (!travel && !hero.busy && !tasks.eating && !skiff.bailing && !house.building && !house.furnishing)
      for (let i = 0; i < steps; i++) backing = move(dt / steps, boost)
    const walking = Math.hypot(pos[0] - beforeX, pos[1] - beforeZ) > dt * 0.08
    if (!journey && !saves.closed) progress?.tick(seconds, walking || hero.busy || !!travel)
    fruit.advance(dt, onFoot)
    if (travel) sailing(dt)
    else {
      if (focus?.cabin && (focus.x !== pack.s.cabin?.x || focus.z !== pack.s.cabin?.z)) focus = house.target
      if (focus?.peak && atSummit(pos, peaks.find((p) => p.id === focus.peak))) {
        focus = null
      } else if (focus?.custom && atDestination(pos, focus)) {
        if (focus === tingTarget) note('Velkommen til Tinghaugen')
        else if (focus === kayakTarget) note('Stopp ved brua og velg «Padle kajakk»')
        else if (focus === regattaTarget) note('Stopp ved seilbåten og velg «Ytterøy rundt»')
        else if (focus.pier) note('Stopp ved brygga og trykk på seilbåten')
        else if (focus.startLine) note('Du er ved startlinjen på ' + focus.startLine)
        else if (focus.cabin) note('Velkommen til ' + focus.name)
        else if (!focus.town && !guiding(pack.s.pilgrims, focus)) note('Du er framme ved kartpunktet')
        focus = null
      }
      if (arrival) {
        const { site, exit } = arrival
        const d = Math.hypot(site.x - pos[0], site.z - pos[1])
        if (d > exit) arrival = null
        else arrival.exit = Math.min(exit, Math.max(site.radius, d) + 1.6)
      }
      for (const s of sites) {
        if (!near(pos, s)) continue
        if (arrival?.site !== s) announceArrival(s)
        if (!found.has(s.id)) collect(s)
        if (focus === s) focus = null
      }
    }
    const [x, z] = pos
    airfields?.update(pos, now)
    kayaking?.update(pos, now)
    regattaRace?.update(pos, now)
    const bob = Math.sin(now * 2) * 0.045
    const floor = travel ? bob + carDeck : rowing ? waterHeight(x, z) : ui.walkFloor(x, z)
    hero.root.position.set(x, floor + 0.025, z)
    hero.root.scale.setScalar(travel ? 0.72 : 1)
    if (travel) hero.root.translateZ(-4.94)
    if (hero.update(now, dt, walking && !rowing, backing, tasks.driving ? Math.sqrt(mowerSpeed / speed) : boost))
      sound.step(pos, forest.deck)
    const camera = house.plot?.camera ?? (lawnView.wide
      ? lawnView.update(pos, hero.root.rotation.y, dt, tasks.center)
      : rig.update(pos, dt, !!travel, floor, tasks.driving, rowing))
    const boatView = skiff.frameBoat(camera, walking)
    house.update(now,seconds,camera,walking)
    refreshView(camera, x, z)
    clock.update(seconds, pos, floor, camera)
    const onIsland = islandAt(pos)
    const mooring = home(onIsland)
    boat.position.set(travel ? x : mooring[0], bob, travel ? z : mooring[1])
    boat.rotation.y = travel ? travel.angle : 0
    boat.setCrossing(travel ? (travel.from ? 1 - travel.t : travel.t) : Number(onIsland))
    const stern = boat.rotation.y + (travel?.from ? Math.PI : 0)
    waterMat.uniforms.hullScale.value = 1
    waterMat.uniforms.ferryPose.value.set(
      boat.position.x,
      boat.position.z,
      Math.sin(stern),
      Math.cos(stern),
    )
    waterMat.uniforms.wake.value = travel
      ? T.MathUtils.smoothstep(Math.min(travel.t, 1 - travel.t), rampPhase, 0.32)
      : 0
    markers.forEach((m, i) => {
      if (!m.visible) return
      m.rotation.y = now * 2
      m.position.y = m.userData.base + 0.17 * Math.sin(3 * now + i)
    })
    terrain.steam(now, x, z)
    updateFish(now, pos, camera)
    grove.update(camera)
    const placing = house.active || house.building
    pack.update(now, pos, camera, !travel && !rowing && !placing, hero.busy)
    fruit.update(pos, now, onFoot && !hero.busy && !tasks.eating && !pack.paused && !placing)
    tasks.update(now, dt, camera, !travel && !hero.busy && !pack.paused && !placing, hero, walking)
    skiff.wake(waterMat.uniforms)
    mine.update(now, pos, camera)
    race.update(ms, dt * speed * boost, onFoot && !skiff.bailing)
    const waterName = activities(dt, walking)
    guide(waterName, boatView)
    sound.update(pos, heading(), pack.s, travel, false, paused(), tasks.mowerPosition, tasks.local)
    terrain.prepareView(camera)
    terrain.fade.update(camera, pos, floor, dt)
    scheduleShadow(elapsed, pos, pack.s, clock.time)
    drawWorld(renderer, camera, pos)
    fruit.display(camera, hero.root.position, lastHeight, onFoot)
    icons.render(renderer, camera, hero.head, actions, now, lastWidth, lastHeight)
    // Wait for landscape orientation and the ferry's first frame at Ytterøy.
    if (pendingSailTrial && !paused() && !document.hidden) {
      pendingSailTrial = false
      regattaRace?.previewCruise()
    }
    // Let the browser present the first landscape frame before pausing for help.
    if (help.pending && lastCamera && !paused() && !journey) help.offer()
    lastCamera = camera
  }
  function atDestination(point, goal) {
    if (goal === kayakTarget) return byKayak(point)
    if (goal === regattaTarget) return nearYacht(point)
    return near(point, goal)
  }
  if (!farmTrial) regattaRace = regatta({
    $, scene, explorer: explorerLibrary, pack, sound, clock, freeSailing,
    blocked: () => document.hidden || rotate.open || $('otherTab').open || saves.closed || pack.board.open,
    enter() {
      release()
      hideActions()
      pickups.replaceChildren()
      $('hud').hidden = true
      hero.root.visible = false
      terrain.fade.clear()
    },
    draw(camera, b, dt) {
      const point = [b.x, b.z]
      now += dt
      waterMat.uniforms.time.value = now
      waterMat.uniforms.hullScale.value = 0.36
      waterMat.uniforms.ferryPose.value.set(b.x, b.z, -Math.cos(b.angle), -Math.sin(b.angle))
      waterMat.uniforms.wake.value = Math.min(1, b.speed / 7)
      refreshView(camera, ...point)
      clock.update(dt, point, -0.54, camera)
      terrain.prepareView(camera)
      scheduleShadow(dt * 1000, point, pack.s, clock.time)
      renderer.render(scene, camera)
    },
    leave(port, message) {
      hero.root.visible = true
      $('hud').hidden = false
      lastX = Infinity
      prev = 0
      release()
      if (port) {
        const yaw = dockView(port)
        pos.splice(0, 2, port.x, port.z)
        rig.face(yaw, 0.18)
        hero.root.rotation.y = Math.PI - yaw
        arrival = null
        terrain.fade.clear()
        saves.changed()
        note(message, 3400)
      }
      renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled
    },
  })
  if (!farmTrial) kayaking = riverTrips({
    $, scene, renderer, models: [explorerLibrary, churches, verdalsora], pack,
    blocked: () => document.hidden || rotate.open || $('otherTab').open || saves.closed || pack.board.open,
    restore(land) {
      release()
      prev = 0
      if (!land) return
      const bank = landingSpot((x, z) => clearForMower(x, z) && navigable(blocked, x, z))
      if (!bank) return note('Ingen ledig plass på bredden · Tilbake i Vuku')
      pos.splice(0, 2, ...bank)
      rig.face(Math.PI / 2, 0.18)
      hero.root.rotation.y = Math.PI / 2
      arrival = null
      terrain.fade.clear()
      saves.changed()
      note('I land ved Verdalsøra')
    },
  })
  airfields = summitFlights({
    scene, world: terrain, renderer, avatar: explorerLibrary, hero, clock, $, release, pack,
    canLand: (x, z) => !clearRamp(x, z, 0.3) && !tasks.blocks(x, z) && free(x, z) && navigable(blocked, x, z),
    restore(landing) {
      updateGraphics()
      if (!landing) return
      const { point, yaw, message } = landing
      if (point) {
        pos.splice(0, 2, ...point)
        rig.face(yaw, 0.18)
        hero.root.rotation.y = Math.PI - yaw
        arrival = null
        airfields.update(pos, now)
        saves.changed()
      }
      note(message, 3200)
    },
  })
  if (document.body.dataset?.preview)
    preview(typeof WALK_TRIAL !== 'undefined' && WALK_TRIAL && document.body.dataset.preview === 'Hårskallen'
      ? airfields.initial : document.body.dataset.preview)
  if (document.body.dataset?.preview === 'Ytterøy rundt') regattaRace?.prompt(pos)?.run()
  await warmShaders(renderer, scene, sun, icons, samples)
  requestAnimationFrame(frame)
}
export const startup = play()
startup.catch((error) => {
  console.error(error)
  $('toast').textContent = 'Kunne ikke laste spillverdenen. Last inn siden på nytt.'
  $('toast').hidden = false
})
