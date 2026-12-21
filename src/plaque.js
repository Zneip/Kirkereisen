import * as T from 'three'
const labels = new Map()
// Share a painted, double-sided sign between all locations of the same kind.
export function plaque(parent, title, w, h, ink = '#fff6d6', paint = '#19483f', reverse = false, shared = true) {
  const cache = shared ? labels : new Map()
  const key = [title, ink, paint, w, h].join(':')
  if (!cache.has(key)) {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = Math.round((512 * h) / w)
    const ctx = c.getContext('2d')
    if (!ctx) return
    const mid = c.height / 2
    ctx.fillStyle = paint
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 500, c.height - 12)
    ctx.fillStyle = ink
    const fish = title === 'Fiskehandel'
    ctx.font =
      'bold ' + Math.floor(c.height * (fish ? 0.47 : 0.65)) + 'px ' + (fish ? 'system-ui' : 'Georgia')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(title, fish ? 303 : 256, mid + 1, fish ? 349 : 453)
    if (fish) {
      ctx.beginPath()
      ctx.ellipse(80, mid, 36, 20, 0, 0, 2 * Math.PI)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(58, mid)
      ctx.lineTo(23, mid - 19)
      ctx.lineTo(23, mid + 19)
      ctx.fill()
      ctx.fillStyle = paint
      ctx.beginPath()
      ctx.arc(96, mid - 4, 4, 0, 2 * Math.PI)
      ctx.fill()
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    cache.set(key, new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })))
  }
  const m = cache.get(key).clone()
  if (reverse) m.rotation.y = Math.PI
  parent.add(m)
  return m
}
