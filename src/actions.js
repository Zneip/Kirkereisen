import * as T from 'three'

function binoculars() {
  const model = new T.Group()
  for (const x of [-0.2, 0.2]) {
    for (const [z, radius, length, color] of [
      [0, 0.157, 0.63, 0x287578], [0.265, 0.181, 0.095, 0xffc34e],
      [0.319, 0.141, 0.02, 0xb2f6ff], [-0.36, 0.126, 0.13, 0x162b41],
    ]) {
      const part = new T.Mesh(new T.CylinderGeometry(radius, radius, length, 12),
        new T.MeshStandardMaterial({ color, roughness: 0.44 }))
      part.rotation.x = Math.PI / 2
      part.position.set(x, 0, z)
      model.add(part)
    }
  }
  model.add(new T.Mesh(new T.BoxGeometry(0.37, 0.14, 0.29), new T.MeshStandardMaterial({color: 0x143749})))
  model.rotation.set(-0.47, -0.45, 0.26)
  return model
}

function berriesModel() {
  const bunch = new T.Group()
  for (const [x, y, z, color] of [
    [-0.213, 0.005, -0.015, 0x5962ce],
    [0.187, 0.05, 0.008, 0x577bea],
    [0.016, -0.178, 0.112, 0x444caa],
  ]) {
    const berry = new T.Mesh(
      new T.IcosahedronGeometry(0.207, 1),
      new T.MeshStandardMaterial({ color, roughness: 0.54 }),
    )
    berry.position.set(x, y, z)
    const crown = new T.Mesh(
      new T.TorusGeometry(0.056, 0.018, 4, 6),
      new T.MeshLambertMaterial({ color: 0x1f2358 }),
    )
    crown.position.z = 0.19
    berry.add(crown)
    berry.rotation.set(-0.21, x * 2, 0)
    bunch.add(berry)
  }
  for (const side of [-1, 1]) {
    const leaf = new T.Mesh(
      new T.OctahedronGeometry(1),
      new T.MeshLambertMaterial({ color: side < 0 ? 0x93dd48 : 0x67b441 }),
    )
    leaf.position.set(0.135 * side, 0.266, -0.066)
    leaf.scale.set(0.213, 0.097, 0.074)
    leaf.rotation.z = side * 0.56
    bunch.add(leaf)
  }
  return bunch
}

// A clump of long meadow grass with one daisy for Per's second job.
function lawnModel() {
  const tuft = new T.Group()
  tuft.name = 'Meadow'
  const leaf = new T.ConeGeometry(0.105, 1, 5)
  const shades = [0x70be2b, 0xd5ee40, 0x43a248].map((color) => new T.MeshLambertMaterial({ color }))
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4
    const blade = new T.Mesh(leaf, shades[i % 3])
    blade.scale.y = 0.48 + (i % 4) * 0.073
    blade.rotation.order = 'YXZ'
    blade.rotation.y = angle
    blade.rotation.x = i < 4 ? 0.74 : 0.36
    blade.position.set(0.21 * Math.sin(angle), blade.scale.y * 0.34, 0.21 * Math.cos(angle))
    tuft.add(blade)
  }
  const petal = new T.IcosahedronGeometry(1, 0)
  const white = new T.MeshLambertMaterial({ color: 0xfffce5 })
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3
    const part = new T.Mesh(petal, white)
    part.scale.set(0.11, 0.075, 0.065)
    part.rotation.z = angle
    part.position.set(0.12 * Math.cos(angle), 0.61 + 0.12 * Math.sin(angle), 0.06)
    tuft.add(part)
  }
  const pollen = new T.Mesh(petal, new T.MeshLambertMaterial({ color: 0xffb10b }))
  pollen.scale.setScalar(0.105)
  pollen.position.set(0, 0.61, 0.12)
  tuft.add(pollen)
  return tuft
}

// Same grip and local axes as the wood axe, with a curved, double-ended steel head.
export function pickaxe() {
  const pick = new T.Group()
  pick.name = 'Bergmannshakke'
  function rod(a, b, r, t, color) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const shaft = new T.Mesh(
      new T.CylinderGeometry(t, r, from.distanceTo(to), 8),
      new T.MeshStandardMaterial({ color, roughness: 0.5 }),
    )
    shaft.position.lerpVectors(from, to, 0.5)
    shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
    pick.add(shaft)
  }
  rod([0, -0.193, 0], [0, 0.7, 0], 0.063, 0.05, 0xbe6d32)
  rod([0, -0.18, 0], [0, -0.05, 0], 0.067, 0.062, 0x713c2b)
  rod([0, 0.48, 0], [0, 0.72, 0], 0.091, 0.083, 0xffb925)
  for (const side of [-1, 1]) {
    rod([0, 0.61, 0], [0, 0.59, 0.239 * side], 0.092, 0.067, 0xacc8dc)
    rod([0, 0.592, 0.229 * side], [0, 0.457, 0.46 * side], 0.07, 0.005, 0xeaf7ff)
  }
  return pick
}

function doorKnocker() {
  const door = new T.Group()
  const brass = new T.MeshStandardMaterial({ color: 0xffbc36, metalness: 0.26 })
  const frame = new T.Mesh(
    new T.BoxGeometry(0.57, 0.83, 0.13),
    new T.MeshLambertMaterial({ color: 0xffedc6 }),
  )
  const panel = new T.Mesh(
    new T.BoxGeometry(0.46, 0.76, 0.16),
    new T.MeshLambertMaterial({ color: 0x376e64 }),
  )
  const ring = new T.Mesh(new T.TorusGeometry(0.15, 0.039, 6, 20), brass)
  const hinge = new T.Mesh(new T.SphereGeometry(0.087, 10, 8), brass)
  ring.position.set(0, -0.04, 0.15)
  hinge.position.set(0, 0.12, 0.13)
  door.add(frame, panel, ring, hinge)
  return door
}

// A short stop, measured by actual displacement so a blocked step at a
// river works too. Small gamepad movements are filtered by move().
export function restTimer() {
  let stopped = 0
  return (dt, moving) => {
    stopped = moving ? 0 : stopped + dt
    return stopped >= 0.33
  }
}

// Draw the models in screen space with the same WebGL context as the world.
// Each button includes both the rotating model and the action text.
export function actionIcons(library, $, press, boat, actors, items, fish, localModels) {
  const scene = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1200)
  ortho.position.z = 600
  const sun = new T.DirectionalLight(0xfff3d9, 2.4)
  sun.position.set(-2, 4, 5)
  scene.add(sun, new T.HemisphereLight(0xfff8e4, 0xf8efe3, 1.94))
  const tools = $('tools')
  const toast = $('toast')
  const pickups = $('pickups')
  const header = $('hudHeader')
  let grouped = false
  let leftOfPlayer = null
  const marker = new T.Vector3()
  const disk = new T.CircleGeometry(1, 48)
  function make(name, asset, model = library.getObjectByName(asset).clone(), scale = 0.76) {
    const button = $(name + 'Icon')
    button.onclick = () => press(name)
    const holder = new T.Group(),
      spin = new T.Group()
    scene.add(holder)
    function circle(radius, y, z, color) {
      const m = new T.Mesh(disk, new T.MeshBasicMaterial({ color }))
      m.position.set(0, y, z)
      m.scale.setScalar(radius)
      holder.add(m)
      return m
    }
    circle(0.5, -0.05, -0.93, 0x183934)
    const rim = circle(0.5, 0, -0.9, 0xffdf80)
    circle(0.461, 0, -0.88, 0xfff5d7)
    const inset = circle(0.427, 0, -0.86, 0x194e48)
    const center = new T.Box3().setFromObject(model).getCenter(new T.Vector3())
    // Heads retain their neck joint offset when cloned out of the Blender scene.
    model.position.sub(center)
    const carrier = new T.Group()
    carrier.add(model)
    if (asset === 'Axe' || asset === 'Pick') carrier.rotation.y = Math.PI / 2
    carrier.scale.setScalar(scale)
    if (asset === 'Mower') carrier.rotation.y = Math.PI / 2
    if (asset === 'Ferry') {
      // Share the hull geometry, keeping the mast and dark waterline legible at 48px.
      carrier.rotation.y = Math.PI / 2
      carrier.scale.set(0.064, 0.106, 0.054)
      carrier.position.y = 0.058
    }
    spin.add(carrier)
    holder.add(spin)
    spin.rotation.order = 'ZXY'
    spin.rotation.x =
      asset === 'Bridge' ? 0.46 : asset === 'Mower' ? 0.31 : asset === 'Ferry' ? 0.22 : 0.12
    spin.rotation.z = asset === 'Axe' || asset === 'Pick' ? -0.55 : asset === 'Rod' ? -0.19 : 0
    holder.visible = false
    return {
      holder,
      spin,
      button,
      inset,
      rim,
      title: $(name === 'cast' ? 'waterName' : name + 'Title'),
      detail: $(name + 'Detail'),
    }
  }
  const ring = new T.Group()
  const band = new T.Mesh(
    new T.TorusGeometry(0.313, 0.081, 8, 28),
    new T.MeshStandardMaterial({ color: 0xffba2e, metalness: 0.27 }),
  )
  const stone = new T.Mesh(
    new T.OctahedronGeometry(0.164),
    new T.MeshStandardMaterial({ color: 0x97fcff, flatShading: true }),
  )
  stone.position.y = 0.348
  ring.add(band, stone)
  const badge = new T.Group()
  let scopeModel
  const icons = {
    local: make('local', 'Person', badge, 1),
    trade: make('trade', 'Cod', fish.getObjectByName('Torsk').clone(), 0.375),
    smith: make('smith', 'Ring', ring, 0.8),
    ferry: make('ferry', 'Ferry', boat.clone()),
    berries: make('berries', 'Berries', berriesModel()),
    bear: make('bear', 'BearHead', actors.getObjectByName('BearHead').clone(), 0.43),
    per: make('per', 'PerHead', actors.getObjectByName('PerHead').clone(), 0.88),
    mower: make('mower', 'Mower', actors.getObjectByName('Mower').clone(), 0.285),
    lawn: make('lawn', 'Meadow', lawnModel(), 0.81),
    pay: make('pay', 'Kollekt', items.getObjectByName('Kollekt').clone(), 0.71),
    pick: make('pick', 'Pick', pickaxe()),
    work: make('work', 'Axe'),
    bridge: make('bridge', 'Bridge', undefined, 0.54),
    cast: make('cast', 'Rod', undefined, 0.52),
    knock: make('knock', 'Door', doorKnocker()),
  }
  function hide() {
    leftOfPlayer = null
    tools.hidden = true
    for (const { button, holder } of Object.values(icons)) {
      button.hidden = true
      holder.visible = false
    }
  }
  hide()
  function render(renderer, camera, head, actions, time, width, height) {
    const enabled = Object.keys(icons).filter((key) => actions[key])
    if (!enabled.length && !tools.hidden) hide()
    const message = !toast.hidden
    if (!message && pickups.style.top) pickups.style.top = ''
    if (!enabled.length && !message) return
    let named = false
    if (pickups.childElementCount) {
      for (const item of pickups.children) {
        if (item.classList.contains('named')) named = true
        else item.toggleAttribute('data-docked', true)
      }
    }
    camera.updateMatrixWorld()
    head.localToWorld(marker.set(0, 0.91, 0)).project(camera)
    // Leave room for captions on narrow, nearly square screens.
    const available = (width - 16) / (Math.max(1, enabled.length) * 2.9)
    const size = Math.round(T.MathUtils.clamp(Math.min(0.155 * height, available), 48, 80))
    const belowHeader = header.offsetTop + header.offsetHeight + 6
    const aboveHead = (height * (1 - marker.y)) / 2 - 13
    let y = Math.round(Math.max(belowHeader, aboveHead - size))
    let beside = named
    if (message) {
      // Stack the notice above the action row. On a short phone, reserve
      // space for the text first and let a narrow action sit by the shoulder.
      const h = toast.offsetHeight
      const limit = enabled.length ? y : aboveHead
      const top = Math.round(Math.max(belowHeader, Math.min(height * 0.22, limit - h - 10)))
      if (toast.style.top !== top + 'px') toast.style.top = top + 'px'
      const bottom = top + h + 10
      if (bottom > y) beside = true
      y = Math.max(y, bottom)
      const nameTop = named ? Math.ceil(Math.max(height * 0.29, bottom + pickups.offsetHeight * 0.55)) + 'px' : ''
      if (pickups.style.top !== nameTop) pickups.style.top = nameTop
    }
    if (!enabled.length) return
    if (grouped !== enabled.length > 1) {
      grouped = enabled.length > 1
      tools.setAttribute('data-grouped', String(grouped))
    }
    if (tools.hidden) tools.hidden = false
    if (tools.style.fontSize !== size + 'px') tools.style.fontSize = size + 'px'
    for (const [name, { holder, button, title, detail }] of Object.entries(icons)) {
      const a = actions[name]
      holder.visible = !!a
      if (button.hidden !== !a) button.hidden = !a
      if (!a) continue
      if (name === 'local' && a.model !== badge.name) {
        const figure = a.model === 'Binoculars' ? (scopeModel ??= binoculars()).clone()
          : (a.figure ?? localModels.getObjectByName(a.model)).clone()
        // Monuments are frozen in world space. Their rotating HUD copies
        // must follow the icon camera even if the original is fading out.
        if (a.figure) {
          figure.matrixAutoUpdate = figure.matrixWorldAutoUpdate = true
          figure.visible = true
        }
        const box = new T.Box3().setFromObject(figure)
        figure.position.sub(box.getCenter(new T.Vector3()))
        badge.clear()
        badge.add(figure)
        const span = a.model === 'RaceFlag' ? 0.64 : 0.78
        badge.scale.setScalar(span / Math.max(...box.getSize(new T.Vector3()).toArray()))
        badge.name = a.model
        // Give the dark forged iron contrast against the small action disk.
        icons.local.inset.material.color.setHex(a.model === 'VukuKey' ? 0xffdf94 : 0x194e48)
        icons.local.spin.rotation.z = a.model.endsWith('Key') ? 0.5 : 0
      }
      if (title.textContent !== a.text) title.textContent = a.text
      if (detail.textContent !== a.detail) detail.textContent = a.detail
    }
    // Let the text determine button widths. Read all offsets after the labels
    // are set so a long lake name cannot push a model off its touch target.
    const rowWidth = tools.offsetWidth
    let targetX = (width * (1 + marker.x)) / 2 - rowWidth / 2
    if (named) {
      // Measure the unanimated row so the button and its 3D model stay still
      // as the name scales in. Leave the player's head clear on small screens.
      y = Math.max(y, Math.ceil(pickups.offsetTop + pickups.offsetHeight * 0.55 + 12))
    }
    // Reserve the width of the cap even when both fishing and building
    // are available. Wider rows can sit below the face on short screens.
    const room = width / 2 - rowWidth - Math.max(8, header.offsetLeft)
    if (beside && room >= height * 0.06 + 4) {
      // Choose the free shoulder once, so a small turn cannot move a tap target.
      const speaker = actions[enabled[0]].speaker
      if (leftOfPlayer === null && speaker) {
        head.getWorldPosition(marker)
        leftOfPlayer = marker.set(speaker[0], marker.y, speaker[1]).project(camera).x > 0
      }
      const gap = size + 12
      targetX = leftOfPlayer
        ? Math.max(width / 2 - gap - rowWidth, header.offsetLeft)
        : Math.min(width / 2 + gap, header.offsetLeft + header.offsetWidth - rowWidth)
    } else {
      leftOfPlayer = null
      if (beside) y = Math.max(y, Math.round(height * 0.6))
    }
    const x = Math.round(T.MathUtils.clamp(targetX, 8, width - rowWidth - 8))
    for (const name of enabled) {
      const { holder, spin, button, rim } = icons[name]
      const a = actions[name]
      holder.position.set(x + button.offsetLeft + size / 2, height - y - size / 2, 0)
      holder.scale.setScalar(grouped ? size * 0.78 : size)
      const phase = time * 1.72 + 0.55
      // Spend most of each turn broadside so the silhouette reads easily.
      spin.rotation.y = [
        'local',
        'knock',
        'ferry',
        'per',
        'bear',
        'mower',
        'lawn',
        'trade',
        'smith',
      ].includes(name)
        ? 0.69 * Math.sin(phase)
        : phase - 0.32 * Math.sin(2 * phase)
      rim.material.color.setHex(a.hot ? 0x75f5bf : a.hint ? 0xe6cba5 : 0xffd067)
    }
    const transform = 'translate(' + x + 'px,' + y + 'px)'
    if (tools.style.transform !== transform) tools.style.transform = transform
    ortho.left = ortho.bottom = 0
    ortho.right = width
    ortho.top = height
    ortho.updateProjectionMatrix()
    const auto = renderer.autoClear
    renderer.autoClear = false
    try {
      renderer.clearDepth()
      renderer.render(scene, ortho)
    } finally {
      renderer.autoClear = auto
    }
  }
  return { hide, render, warm: (renderer) => renderer.compileAsync(scene, ortho) }
}
