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

// Context attributes are fixed at creation. A test link never writes a preference.
export function displaySync(touch, values, search = globalThis.location?.search) {
  const trial = touch && new URLSearchParams(search).get('sync') === '1'
  return { touch, trial, active: !touch || trial || values.sync !== false }
}

export function settings({ $, release, note }, rig, applyGraphics, values = savedSettings(), sync) {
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
      return true
    } catch {
      $('settingsNote').textContent = 'Valget gjelder bare i denne økten.'
      return false
    }
  }
  if (sync?.touch) {
    const box = $('syncDisplay'), hint = $('syncHint'), action = $('syncAction')
    $('syncRow').hidden = false
    box.checked = sync.active
    function updateSync() {
      const restart = box.checked !== sync.active
      const keep = !restart && sync.trial && values.sync === false
      action.hidden = !restart && !keep
      action.textContent = restart ? 'Last inn på nytt' : 'Behold'
      hint.textContent = restart ? 'Valget er lagret. Last inn spillet på nytt for å bruke det.'
        : keep ? 'På som prøve. Velg «Behold» for å huske valget.'
        : box.checked ? 'På i denne nettleseren.' : 'Slå på hvis bildet fryser mens lyden fortsetter.'
    }
    function saveSync() {
      const previous = values.sync
      values.sync = box.checked
      if (!save()) {
        values.sync = previous
        box.checked = sync.active
        action.hidden = true
        hint.textContent = 'Nettleseren kunne ikke lagre valget.'
        return
      }
      updateSync()
    }
    box.onchange = saveSync
    action.onclick = () => {
      if (box.checked === sync.active) return saveSync()
      if (sync.trial) {
        const url = new URL(location.href)
        url.searchParams.delete('sync')
        return location.replace(url.href)
      }
      location.reload()
    }
    updateSync()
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
