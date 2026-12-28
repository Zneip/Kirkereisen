import { clamp } from './glide.js'
export function controls($, actions) {
  const pane = $('controls'),
    pad = $('pad'),
    stick = $('stick')
  let finger,
    turn = 0,
    pull = 0
  const keys = new Set()
  function clear() {
    finger = null
    turn = pull = 0
    keys.clear()
    stick.style.transform = ''
    pad.style.left = pad.style.top = ''
  }
  function pointer(e) {
    if (!finger || e.pointerId !== finger.id) return
    if (e.pointerType === 'mouse' && !e.buttons) return clear()
    const x = e.clientX - finger.x,
      y = e.clientY - finger.y
    const factor = Math.max(Math.hypot(x, y), finger.r)
    turn = x / factor
    pull = y / factor
  }
  pane.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    clear()
    const r = pad.getBoundingClientRect()
    const fixed = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < r.width * 0.68
    if (!fixed) {
      pad.style.left = e.clientX - r.width / 2 + 'px'
      pad.style.top = e.clientY - r.height / 2 + 'px'
    }
    finger = {
      id: e.pointerId,
      x: fixed ? r.x + r.width / 2 : e.clientX,
      y: fixed ? r.y + r.height / 2 : e.clientY,
      r: r.width * 0.37,
    }
    pane.setPointerCapture(e.pointerId)
    pointer(e)
  }
  pane.onpointermove = pointer
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pane.addEventListener(event, (e) => {
      if (finger?.id === e.pointerId) clear()
    })
  addEventListener(
    'touchend',
    (e) => {
      if (!e.touches.length && finger) clear()
    },
    { passive: true },
  )
  const arrows = ['w', 's', 'd', 'a', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
  addEventListener('keydown', (e) => {
    if (!actions.active() || e.altKey || e.ctrlKey || e.metaKey) return
    const k = e.key.toLowerCase()
    if (k === 'escape' && !e.repeat) return actions.escape()
    if (pane.hidden) return
    if (k === 'v' && !e.repeat) actions.camera()
    if (arrows.includes(k)) {
      e.preventDefault()
      keys.add(k)
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  function read() {
    if (finger && !pane.hasPointerCapture(finger.id)) clear()
    const side = clamp(turn + key('d', 'arrowright') - key('a', 'arrowleft'), -1, 1)
    const back = clamp(pull + key('s', 'arrowdown') - key('w', 'arrowup'), -1, 1)
    stick.style.transform = 'translate(' + side * 75 + '%,' + back * 75 + '%)'
    // A soft centre helps with small course corrections on a phone.
    const curve = (n) => n * (0.48 + 0.52 * Math.abs(n))
    return [curve(side), curve(back)]
  }
  return { clear, read }
}
