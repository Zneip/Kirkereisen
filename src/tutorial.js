import { portraitPosition } from './jobs.js'

// This belongs to the device, so a transferred journey can still get local tips.
const seenKey = 'kirkereisen.spillehjelp.v1'

export function tutorial({ $, release }, rig, touch) {
  // A tap can end in a mouse-like click. Keep touch instructions on iOS
  // even when a browser reports a fine pointer or an attached mouse.
  const nav = globalThis.navigator
  const touchFirst = /iPhone|iPad|iPod/.test(nav?.userAgent) ||
    ((touch || nav?.maxTouchPoints > 0) && !globalThis.matchMedia?.('(any-hover: hover)').matches)
  touch = touchFirst || touch
  const dialog = $('tutorial')
  const next = $('tutorialNext')
  const back = $('tutorialBack')
  let pending = !document.body.dataset?.preview
  try {
    if (localStorage.getItem(seenKey) === '1') pending = false
  } catch {
    // The offer still works once per session when storage is blocked.
  }
  let step = 0

  function show(index, event) {
    // On hybrids, use the input that actually opened the tips.
    if (event?.pointerType) touch = touchFirst || event.pointerType !== 'mouse'
    step = index
    const turn = rig.steering
    const pages = [
      [
        'Vil du ha spillehjelp?',
        'Se hvordan du styrer, finner kirker og får oppdrag på reisen.',
        'Trykk på tannhjulet for å finne hjelpen igjen.',
      ],
      [
        'Gå og se deg rundt',
        touch
          ? turn
            ? 'Dra opp eller ned på venstre side for å gå fram eller tilbake. Dra til siden for å svinge.'
            : 'Hold en finger på venstre side av skjermen. Dra dit du vil gå, og slipp for å stoppe.'
          : turn
            ? 'Gå fram og tilbake med W og S. Sving med A og D eller piltastene til venstre og høyre.'
            : 'Hold inne W, A, S eller D for å gå. Du kan også bruke piltastene.',
        rig.overview
          ? 'Velg kameraet nederst til høyre for å gå ut av oversikten.'
          : touch
            ? 'Dra på høyre side for å se deg rundt mens du går.'
            : 'Hold museknappen inne og dra for å se deg rundt. Trykk Q for å se rett fram.',
      ],
      [
        'Følg den gule pila',
        'Pila øverst viser vei til målet. Gå nær en kirke for å registrere besøket.',
        (touch ? 'Åpne kartet øverst til høyre. Trykk' : 'Åpne kartet med M. Klikk') +
          ' på et sted og deretter på «Velg som mål».',
      ],
      [
        'Hjelp Gudrun',
        'Gå til det gule utropstegnet ved Levanger kirke. ' +
          (touch ? 'Trykk på portrettet' : 'Trykk E eller klikk på portrettet') +
          ' for å snakke med Gudrun.',
        (touch ? 'Trykk på mynten øverst' : 'Trykk C') + ' for å se oppdragene dine i Samling.',
      ],
    ]
    const [title, text, tip] = pages[step]
    dialog.setAttribute('data-step', step)
    dialog.toggleAttribute('data-touch', touch)
    $('tutorialProgress').textContent = (step ? 'Steg ' + step + ' av 3 · ' : '') +
      (touch ? 'Berøringsskjerm' : 'Tastatur og mus')
    $('tutorialTitle').textContent = title
    $('tutorialText').textContent = text
    $('tutorialTip').textContent = tip
    back.textContent = step === 0 ? 'Spill selv' : step === 1 ? 'Lukk' : 'Tilbake'
    next.textContent = step === 0 ? 'Vis meg' : step === 3 ? 'Spill videre' : 'Neste'
    dialog.scrollTop = 0
    if (!dialog.open) {
      pending = false
      release()
      dialog.showModal()
    }
  }

  $('tutorialFace').style.backgroundPosition = portraitPosition('Gudrun')
  $('tutorialOpen').onclick = (event) => show(1, event)
  $('tutorialClose').onclick = () => dialog.close()
  back.onclick = () => step > 1 ? show(step - 1) : dialog.close()
  next.onclick = (event) => {
    if (step < 3) return show(step + 1, step === 0 ? event : null)
    dialog.close()
    if ($('settings').open) $('settings').close()
  }
  dialog.addEventListener('close', () => {
    try {
      localStorage.setItem(seenKey, '1')
    } catch {}
  })
  return {
    dialog,
    get pending() { return pending },
    offer: () => show(0),
  }
}
