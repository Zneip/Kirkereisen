import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import tower from '../../blender/klokketarn.glb'
import church from '../../blender/levanger.glb'
import verdal from '../../blender/verdalsora.glb'
import churches from '../../blender/kirker.glb'
import yards from '../../blender/kirkegard.glb'
import landmarks from '../../blender/landemerker.glb'
import mule from '../../blender/mule.glb'
import locals from '../../blender/lokale.glb'
import hikers from '../../blender/folge.glb'
import explorer from '../../blender/vandrer.glb'
import { landscape } from '../art.js'
import { clearRamp } from './ramp.js'
import { flightSession } from './session.js'

async function fly() {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  document.body.prepend(renderer.domElement)
  const scene = new T.Scene()
  scene.background = new T.Color(0x61c3ef)
  scene.fog = new T.Fog(0xafe0ed, 46, 284)
  const loader = new GLTFLoader()
  const models = await Promise.all(
    [tower, church, verdal, churches, yards, landmarks, mule, locals, hikers, explorer].map(
      async (bytes) => (await loader.parseAsync(bytes.buffer, '')).scene,
    ),
  )
  const avatar = models.pop(),
    party = models.pop()
  models.at(-1).add(party)
  const world = landscape(scene, ...models, clearRamp)
  flightSession({ renderer, scene, world, avatar, root: document })
}
export const startup = fly()
