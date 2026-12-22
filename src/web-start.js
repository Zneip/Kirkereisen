import { gunzipSync } from 'three/addons/libs/fflate.module.js'

const { files, code } = GAME_BUILD
const byId = (id) => document.getElementById(id)
const status = byId('loadStatus'),
  retry = byId('loadRetry'),
  meter = byId('loadMeter')
const pending = files.flatMap((f) => f.chunks).sort((a, b) => b.size - a.size)
const total = pending.reduce((sum, p) => sum + p.size, 0)
let loaded = 0,
  started = false

function showProgress() {
  const n = Math.floor((loaded / total) * 94)
  meter.value = n
  status.textContent = 'Laster spillverdenen · ' + n + ' %'
}
async function attempt(task) {
  for (let i = 0; ; i++) {
    try {
      return await task(i)
    } catch (error) {
      if (i === 2) throw error
      await new Promise((resolve) => setTimeout(resolve, 350 * (i + 1)))
    }
  }
}
function loadCode(key, i) {
  if (window[key]) return
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    function finish(ok) {
      clearTimeout(timer)
      tag.remove()
      if (ok) resolve()
      else reject(new Error('Kunne ikke hente spillkoden'))
    }
    const timer = setTimeout(() => finish(false), 35000)
    tag.onload = () => finish(!!window[key])
    tag.onerror = () => finish(false)
    tag.src = code[key] + (i ? '?retry=' + i : '')
    document.head.append(tag)
  })
}
async function loadPart(part, i) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(part.url, {
      signal: controller.signal,
      cache: i ? 'reload' : 'default',
    })
    if (!response.ok) throw new Error(part.url + ' ' + response.status)
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.length !== part.size) throw new Error('Ufullstendig fil ' + part.url)
    part.bytes = gunzipSync(bytes)
    loaded += bytes.length
    showProgress()
  } finally {
    clearTimeout(timer)
  }
}
function unpack({ name, chunks }) {
  const bytes = new Uint8Array(chunks.reduce((sum, p) => sum + p.bytes.length, 0))
  let offset = 0
  for (const p of chunks) {
    bytes.set(p.bytes, offset)
    offset += p.bytes.length
    delete p.bytes
  }
  return name.endsWith('.json') ? JSON.parse(new TextDecoder().decode(bytes)) : bytes
}
async function launch() {
  if (started) {
    location.reload()
    return
  }
  retry.hidden = true
  showProgress()
  const queue = pending.filter((p) => !p.bytes)
  let failure = null
  async function worker() {
    while (queue.length) {
      const p = queue.shift()
      try {
        await attempt((i) => loadPart(p, i))
      } catch (error) {
        failure = error
      }
    }
  }
  try {
    await Promise.all([
      ...Object.keys(code).map(key => attempt(i => loadCode(key, i)).catch((e) => {
        failure = e
      })),
      ...Array.from({ length: 6 }, worker),
    ])
    if (failure) throw failure
    started = true
    meter.value = 97
    status.textContent = 'Gjør landskapet klart …'
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const assets = Object.fromEntries(files.map((f) => [f.name, unpack(f)]))
    // Phones can open the same live counter as F3, without saving a preference.
    if (new URLSearchParams(location.search).get('fps') === '1') byId('performance').hidden = false
    await window.launchKirkereisen(assets)
    delete window.launchKirkereisen
    delete window.kirkereisenQR
    delete window.kirkereisenThree
    byId('loadScreen').remove()
    byId('hud').removeAttribute('inert')
  } catch (error) {
    console.error(error)
    status.textContent = started ? 'Kunne ikke starte spillverdenen.' : 'Nedlastingen ble avbrutt.'
    retry.hidden = false
  }
}
retry.onclick = launch
launch()
