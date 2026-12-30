const mapping = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'paddle',
  KeyW: 'paddle',
  ArrowUp: 'paddle',
}

// Start at the thumb, even when the paddle finger touched down first.
// Only sideways travel counts. A small dead zone filters hand tremor.
export function kayakControls($, active) {
  const zone = $('steering'), stick = $('stick'), knob = $('knob'), paddle = $('paddle')
  const held = new Map()
  let finger = null
  const input = { steer: 0, moving: false, clear, press, release }

  function refresh() {
    const buttons = [...held.values()]
    const keys = Number(buttons.includes('right')) - Number(buttons.includes('left'))
    const x = keys || finger?.x || 0
    input.steer = x * (0.55 + 0.45 * Math.abs(x))
    input.moving = buttons.includes('paddle')
    paddle.classList.toggle('on', input.moving)
    zone.classList.toggle('on', !!finger || !!keys)
    zone.setAttribute('aria-valuenow', String(Math.round(input.steer * 100)))
    knob.style.transform = x ? 'translateX(' + x * 75 + '%)' : ''
  }
  function clear() {
    finger = null
    held.clear()
    stick.style.left = stick.style.top = ''
    refresh()
  }
  function press(e) {
    if (!mapping[e.code]) return
    e.preventDefault()
    held.set(e.code, mapping[e.code])
    refresh()
  }
  function release(id) {
    if (finger && finger.id === id) {
      finger = null
      stick.style.left = stick.style.top = ''
    } else if (!held.delete(id)) return
    refresh()
  }
  for (const target of [zone, paddle]) {
    target.onpointerdown = (e) => {
      if (!active() || e.button > 0 || (target === zone && finger)) return
      e.preventDefault()
      target.setPointerCapture(e.pointerId)
      if (target === zone) {
        const reach = stick.getBoundingClientRect().width * 0.37
        finger = { id: e.pointerId, start: e.clientX, reach, x: 0 }
        stick.style.left = e.clientX + 'px'
        stick.style.top = e.clientY + 'px'
      } else held.set(e.pointerId, 'paddle')
      refresh()
    }
    target.onpointerup = target.onpointercancel = target.onlostpointercapture = (e) => release(e.pointerId)
    target.oncontextmenu = (e) => e.preventDefault()
  }
  zone.onpointermove = (e) => {
    if (finger?.id !== e.pointerId) return
    if (e.pointerType === 'mouse' && !e.buttons) return release(e.pointerId)
    const dx = e.clientX - finger.start
    const amount = Math.max(0, Math.min(1, (Math.abs(dx) - 4) / (finger.reach - 4)))
    finger.x = Math.sign(dx) * amount
    refresh()
  }
  return input
}
