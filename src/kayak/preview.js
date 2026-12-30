import { PCFShadowMap, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import avatar from '../../blender/vandrer.glb'
import churches from '../../blender/kirker.glb'
import chapel from '../../blender/verdalsora.glb'
import { kayakSession } from './session.js'

const key = 'kirkereisen.kajakk.verdalselva.v1'
let best = 0
try {
  const n = Number(localStorage.getItem(key))
  if (Number.isSafeInteger(n) && n > 0) best = n
} catch {}
const pack = {
  s: { kayak: best },
  save() {
    try {
      localStorage.setItem(key, String(this.s.kayak))
    } catch {}
  },
}

async function play() {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  document.body.prepend(renderer.domElement)
  const loader = new GLTFLoader()
  const models = await Promise.all(
    [avatar, churches, chapel].map(async (b) => (await loader.parseAsync(b.buffer, '')).scene),
  )
  const session = kayakSession({ root: document, renderer, models, pack })
  function resize() {
    const w = innerWidth, h = innerHeight
    renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, 1.7, Math.sqrt(1370000 / w / h)))
    session.resize(w, h)
  }
  let last = 0
  function frame(now) {
    session.frame((now - last) * 0.001)
    last = now
    requestAnimationFrame(frame)
  }
  session.open(innerWidth, innerHeight)
  resize()
  addEventListener('resize', resize)
  requestAnimationFrame(frame)
}
play().catch((error) => {
  console.error(error)
  document.getElementById('loadText').textContent = 'Kunne ikke starte kajakken. ' + error.message
})
