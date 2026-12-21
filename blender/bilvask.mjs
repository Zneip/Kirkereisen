import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile, writeFile } from 'node:fs/promises'

const noise = (i) => 0.5 + 0.5 * Math.sin(492.41 * i + 13 * Math.cos(i * 6.1))
const up = new T.Vector3(0, 1, 0)
// Each mark is addressed by its stable index, on both the parked car and the turntable.
// Shoot inward at the actual facets so dirt follows the glazing and the sloped bonnet.
export function carDirt(model) {
  const marks = [],
    ray = new T.Raycaster()
  model.updateMatrixWorld(true)
  for (let side = 0; side < 4; side++) {
    const normal = new T.Vector3(Math.sin((side * Math.PI) / 2), 0, Math.cos((side * Math.PI) / 2))
    const across = new T.Vector3(normal.z, 0, -normal.x)
    const cols = side % 2 ? 28 : 12
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < cols; x++) {
        const i = marks.length
        const p = normal
          .clone()
          .multiplyScalar(3.5)
          .addScaledVector(across, (x - cols / 2 + 0.25 + noise(i) * 0.5) * 0.163)
        p.y = 0.32 + y * 0.17 + noise(i + 2) * 0.09
        ray.set(p, normal.clone().negate())
        const hit = ray.intersectObject(model, true)[0]
        if (!hit || hit.distance > 3.15) continue
        const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        if (n.dot(normal) < 0.28) continue
        marks.push({ p: hit.point.addScaledVector(n, 0.011), n, side })
      }
  }
  // The top face of the hood is best reached from the front.
  for (let x = -4; x <= 4; x++)
    for (let z = 0; z < 3; z++) {
      ray.set(new T.Vector3(x * 0.155, 3, 1.84 + 0.154 * z), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObject(model, true)[0]
      if (hit) marks.push({ p: hit.point.addScaledVector(up, 0.015), n: up, side: 0 })
    }
  return marks
}

const bytes = await readFile(new URL('./lokale.glb', import.meta.url))
const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
const marks = carDirt(scene.getObjectByName('Doblo')).map(({ p, n, side }) =>
  [...p.toArray(), ...n.toArray(), side].map((x) => Number(x.toFixed(5))),
)
await writeFile(new URL('../src/bilvask.json', import.meta.url), JSON.stringify(marks) + '\n')
