import { gameUrl } from './game-origins.js'

// Copy the finished WebGL frame before the browser discards it. Only the
// game world and the posed angler are on the canvas, never the controls.
export function catchPhoto(frame, { name, length, weight, place, record }) {
  const photo = document.createElement('canvas')
  const sourceWidth = Math.min(frame.width, frame.height * 16 / 9)
  // On ultrawide screens the hands are about two thirds of the way across.
  // Keep the whole frame on narrower screens, including both ends of the fish.
  photo.width = 1440
  photo.height = Math.round(photo.width * frame.height / sourceWidth)
  const ctx = photo.getContext('2d', { alpha: false })
  const h = photo.height, y = Math.round(h / 2)
  ctx.drawImage(frame, (frame.width - sourceWidth) * 0.67, 0, sourceWidth, frame.height, 0, 0, photo.width, h)
  const wash = ctx.createLinearGradient(0, 0, 700, 0)
  wash.addColorStop(0, '#082d2bf5')
  wash.addColorStop(0.56, '#103834d9')
  wash.addColorStop(1, '#10383400')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 700, h)

  const gold = '#ffda79', cream = '#fff9e9', ink = '#103834'
  function text(value, x, top, font, color, maxWidth = 465) {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(value, x, top, maxWidth)
  }
  // Match the little church on the game's home button.
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.arc(96, 82, 31, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = ink
  ctx.fill(new Path2D('M94 62h4v5h5v4h-5v3l13 10v14h-10v-7a5 5 0 0 0-10 0v7H81V84l13-10v-3h-5v-4h5Z'))
  text('Kirkereisen', 144, 95, 'bold 42px Georgia,serif', cream)
  text(name, 62, y - 35, 'bold 100px Georgia,serif', cream)
  text(length + ' cm · ' + weight, 68, y + 51, 'bold 54px system-ui,sans-serif', gold)
  ctx.translate(69, y + 106)
  ctx.strokeStyle = cream
  ctx.lineWidth = 3.5
  ctx.stroke(new Path2D('M15 34C11 29 1 19 1 14a14 14 0 0 1 28 0c0 5-10 15-14 20ZM20 14a5 5 0 1 1-10 0a5 5 0 1 1 10 0Z'))
  text(place, 46, 30, '600 36px system-ui,sans-serif', cream, 423)
  // Anchor the address to the bottom, with a separate row for a record.
  ctx.translate(0, h - y - 262)
  if (record) {
    ctx.fillStyle = gold
    ctx.fill(new Path2D('M18 0l5.5 12 13 1.5-9.5 9 2 13-11-6-12 6 2.5-13-9-9L13 12Z'))
    text('Ny personlig rekord!', 52, 29, 'bold 31px system-ui,sans-serif', gold)
  }
  ctx.translate(0, 72)
  ctx.strokeStyle = gold
  ctx.lineWidth = 3
  ctx.stroke(new Path2D('M0 16a16 16 0 1 0 32 0a16 16 0 1 0-32 0M9 16a7 16 0 1 0 14 0a7 16 0 1 0-14 0M0 16h32'))
  text(new URL(gameUrl).hostname, 46, 28, 'bold 35px system-ui,sans-serif', cream)
  return photo
}

function download(file) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
}

// Never share the current page URL. It may contain a private travel code.
function shareData(file, { name, place }) {
  const files = [file]
  if (!navigator.share || !navigator.canShare?.({ files })) return
  const title = name + ' fra ' + place
  for (const extra of [{ url: gameUrl }, { text: gameUrl }]) {
    const data = { files, title, ...extra }
    try {
      if (navigator.canShare(data)) return data
    } catch {
      // Some share sheets only accept a file on its own.
    }
  }
  return { files }
}

// Prepare the file once the arms are raised. On mobile the share sheet must
// open in the original tap, without waiting for PNG encoding.
export function catchSharing(button, label) {
  let current
  function reset() {
    current = null
    button.hidden = true
  }
  function show(data) {
    current = { data, pending: true }
    button.toggleAttribute('data-save', false)
    button.hidden = false
    button.disabled = true
    label.textContent = 'Lager bilde…'
  }
  function ready(shot) {
    if (current !== shot) return
    button.disabled = false
    label.textContent = !shot.file ? 'Prøv igjen' : shot.share ? 'Del fangst' : 'Lagre bilde'
    button.toggleAttribute('data-save', !!shot.file && !shot.share)
  }
  function capture(frame) {
    const shot = current
    if (!shot?.pending) return
    shot.pending = false
    const { name, length } = shot.data
    try {
      const photo = catchPhoto(frame, shot.data)
      photo.toBlob(blob => {
        photo.width = 0
        if (current !== shot) return
        if (blob) {
          try {
            shot.file = new File([blob], 'Kirkereisen-' + name + '-' + length + 'cm.png', { type: 'image/png' })
            shot.share = shareData(shot.file, shot.data)
          } catch {
            shot.share = false
          }
        }
        ready(shot)
      }, 'image/png')
    } catch {
      ready(shot)
    }
  }
  button.onclick = async () => {
    const shot = current
    if (!shot || button.disabled) return
    if (!shot.file) return show(shot.data)
    if (!shot.share) return download(shot.file)
    button.disabled = true
    try {
      await navigator.share(shot.share)
    } catch (error) {
      // Cancellation leaves the picture available. On permission failures,
      // offer a download on the next tap instead of starting one silently.
      if (error?.name !== 'AbortError') shot.share = false
    } finally {
      ready(shot)
    }
  }
  return { show, capture, reset }
}
