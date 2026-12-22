const key = 'kirkereisen.innstillinger.v1'

export function movementHelp(turn, rowing = false) {
  const verb = rowing ? 'Ro' : 'Gå'
  return turn
    ? 'W/S · ' + verb + '　 A/D · Sving　 ↑↓ ←→'
    : 'WASD · ' + verb + '　 Dra · Se rundt　 Q · Sentrer'
}

export function savedSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved
  } catch {
    // Private browsing may disable storage. Controls still work for this session.
  }
  return {}
}

export function settings({ $, release, note }, rig, applyGraphics, values = savedSettings()) {
  const dialog = $('settings')
  const startedInSpeed = values.graphics === 'speed'
  function choose(mode) {
    const turn = mode === 'turn'
    $('walkSideways').checked = !turn
    $('turnAround').checked = turn
    rig.setSteering(turn)
    $('controlHelp').textContent = movementHelp(turn)
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(values))
    } catch {
      $('settingsNote').textContent = 'Valget gjelder bare i denne økten.'
    }
  }
  const quality = $('graphics')
  quality.value = values.graphics === 'quality' || values.graphics === 'speed' ? values.graphics : 'auto'
  quality.onchange = () => {
    values.graphics = quality.value
    $('antialiasNote').hidden = (quality.value === 'speed') === startedInSpeed
    applyGraphics()
    save()
  }
  function change(mode) {
    values.steering = mode
    choose(mode)
    save()
  }
  choose(values.steering)
  $('walkSideways').onchange = () => change('free')
  $('turnAround').onchange = () => change('turn')
  const fullscreen = $('fullscreen')
  function updateFullscreen() {
    // An app launched in fullscreen has no Fullscreen API session to exit.
    fullscreen.hidden =
      !document.fullscreenEnabled ||
      (!document.fullscreenElement && matchMedia('(display-mode: fullscreen)').matches)
    fullscreen.textContent = document.fullscreenElement ? 'Avslutt fullskjerm' : 'Fullskjerm'
  }
  if (document.fullscreenEnabled) {
    document.addEventListener('fullscreenchange', updateFullscreen)
    fullscreen.onclick = async () => {
      try {
        const transition = document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        dialog.close()
        await transition
      } catch (error) {
        console.warn('Fullskjerm:', error.message)
        note('Nettleseren kunne ikke bytte skjermmodus.')
      }
    }
  }
  $('gear').onclick = () => {
    release()
    updateFullscreen()
    dialog.showModal()
  }
  $('settingsClose').onclick = () => dialog.close()
  return dialog
}
