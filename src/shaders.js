import * as T from 'three'
import { ghostMaterial } from './occlusion.js'

// The first frame hasn't culled terrain yet. compileAsync also traverses hidden
// actors, fruit, gold and cabins, but cannot see the detached districts and props.
export async function warmShaders(renderer, scene, sun, icons, samples) {
  const camera = new T.PerspectiveCamera()
  const geometry = new T.PlaneGeometry()
  const shadows = renderer.shadowMap.enabled
  const instance = (material, colored) => {
    const mesh = new T.InstancedMesh(geometry, material, 1)
    if (colored) mesh.setColorAt(0, new T.Color())
    return mesh
  }
  const trees = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  samples.add(
    instance(trees, false), instance(trees, true),
    new T.Mesh(geometry, ghostMaterial()),
    new T.Mesh(geometry, new T.MeshBasicMaterial({ map: new T.Texture(), alphaTest: 0.45 })),
    instance(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), true),
    new T.Mesh(geometry, new T.MeshLambertMaterial()),
    new T.Mesh(geometry, new T.MeshLambertMaterial({ transparent: true })),
  )
  // Three renders shadow casters with depth materials in a linear render target.
  // These programs are not part of compileAsync(scene) in r180.
  const depth = new T.Group()
  const back = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.BackSide })
  depth.add(
    new T.Mesh(geometry, back), instance(back, false), instance(back, true),
    new T.Mesh(geometry, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })),
  )
  const target = new T.WebGLRenderTarget(1, 1)
  const depthScene = new T.Scene()
  for (const light of scene.children) if (light.isLight) depthScene.add(light.clone())
  for (const light of depthScene.children) if (light.isDirectionalLight) light.castShadow = true
  try {
    // Finish with the selected lighting state. Never draw or step the simulation here.
    for (const enabled of [!shadows, shadows]) {
      renderer.shadowMap.enabled = sun.castShadow = enabled
      await Promise.all([
        renderer.compileAsync(scene, camera),
        renderer.compileAsync(samples, camera, scene),
      ])
      if (enabled) {
        renderer.setRenderTarget(target)
        await renderer.compileAsync(depth, camera, depthScene)
        renderer.setRenderTarget(null)
      }
    }
    await icons.warm(renderer)
  } finally {
    renderer.setRenderTarget(null)
    target.dispose()
    renderer.shadowMap.enabled = sun.castShadow = shadows
    // The mine and waterfall attach themselves on demand in their update functions.
    samples.clear()
  }
}
