import * as T from 'three'

// The Blender walker stands 2.08 units tall including the cap. Use the same
// metre for all catches, measuring the actual mesh from tail tip to snout.
export function fishScale(model, cm) {
  if (!model.geometry.boundingBox) model.geometry.computeBoundingBox()
  const { min, max } = model.geometry.boundingBox
  return cm / (100 * (max.x - min.x))
}

// A separate foreground pass keeps hands and fish clear of reeds, rocks and
// boat rails even on the narrowest stream. Never change the walking rig.
export function trophyView(library) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera()
  const actor = new T.Group()
  for (const name of ['Torso', 'ThighR', 'ThighL']) actor.add(library.getObjectByName(name).clone())
  const part = name => actor.getObjectByName(name)
  const light = new T.DirectionalLight(0xffefcc, 2.1)
  light.position.set(2, 4, 4)
  scene.add(actor, light, new T.HemisphereLight(0xfff9ee, 0xd6e4ee, 1.92))
  camera.position.z = 4
  const droplets = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xb4f7ff }), 10)
  const stars = new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffe372 }), 24)
  droplets.frustumCulled = stars.frustumCulled = false
  const dummy = new T.Object3D()
  scene.add(droplets, stars)
  const arm = ['R','L'].map(side => [part('Arm' + side), part('Forearm' + side)])
  // Aim both forearms at support points along the belly.
  function support([shoulder, elbow], x, y, z) {
    const dx = x - shoulder.position.x, dz = z - shoulder.position.z
    const dy = y - part('Torso').position.y - shoulder.position.y
    const a = -elbow.position.y, b = 0.26
    const angle = -Math.acos(T.MathUtils.clamp((dx*dx + dy*dy + dz*dz - a*a - b*b) / (2*a*b), -1, 1))
    const pitch = Math.atan2(-Math.hypot(dx, dz), -dy) - Math.atan2(b * Math.sin(angle), a + b * Math.cos(angle))
    shoulder.rotation.set(pitch, Math.atan2(dx, dz), 0, 'YXZ')
    elbow.rotation.x = angle + 0.054
  }
  function pose(model, result, age, aspect, record) {
    const { fish } = model, length = result.length / 100
    const one = length < 0.36
    const lift = T.MathUtils.smoothstep(age, 0, 0.54)
    const flex = Math.exp(-age * 1.6) + Math.max(0, Math.sin(age * 2.8)) ** 8 * 0.54
    const x = one ? -0.495 : 0
    const y = 0.715 + (one ? 0.48 : 0.36) * lift + 0.012 * Math.sin(age * 3)
    const z = one ? 0.415 : 0.41
    const wide = Math.min(0.33, length * 0.28)
    const hand = y - (one ? 0.125 : 0.097) - length * 0.073
    actor.rotation.y = -0.105 + Math.sin(age * 1.54) * 0.044
    part('Head').rotation.set(0.36 - 0.32 * lift + 0.04 * Math.sin(age * 2.7), one ? -0.12 : 0, -0.07)
    support(arm[0], one ? x : -wide, hand, z)
    if (one) {
      arm[1][0].rotation.set(-0.06, 0, 0.14)
      arm[1][1].rotation.x = -0.28
    } else support(arm[1], wide, hand, z)
    if (fish.parent !== actor) actor.add(fish)
    fish.visible = true
    // Keep the small catch in front of the scarf and just above the gloved palm.
    fish.position.set(x, y, one ? 0.48 : 0.53)
    fish.scale.setScalar(fishScale(fish, result.length))
    fish.rotation.set(0, 0.03, 0.022 + flex * 0.065 * Math.sin(age * 27))
    model.bend(age * 18, 0.052 * Math.sin(age * 16) * flex)
    droplets.count = stars.count = 0
    for (let i = 0; i < 10; i++) {
      const t = age - i * 0.155 - 0.25
      if (t < 0 || t > 0.55) continue
      dummy.position.set(x + 0.43 * length * Math.sin(5 * i) - 0.04, hand - 3.4 * t * t, z + 0.14)
      dummy.scale.set(0.012, 0.023, 0.012)
      dummy.updateMatrix()
      droplets.setMatrixAt(droplets.count++, dummy.matrix)
    }
    if (record) for (let i = 0; i < 12; i++) {
      const t = age - 0.18 - (i % 4) * 0.16
      if (t < 0 || t > 1.45) continue
      const a = i * 2.4, r = 0.26 + t * 0.54
      const size = Math.sin(t * Math.PI / 1.45) * 0.058
      dummy.position.set(x + Math.cos(a) * r, 1.15 + Math.sin(a) * r * 0.6 + t * 0.19, -0.32)
      for (const k of [1, -1]) {
        dummy.scale.set(size * (k > 0 ? 1 : 0.22), size * (k > 0 ? 0.22 : 1.4), size * 0.26)
        dummy.updateMatrix()
        stars.setMatrixAt(stars.count++, dummy.matrix)
      }
    }
    droplets.instanceMatrix.needsUpdate = stars.instanceMatrix.needsUpdate = true
    const width = Math.max(1.86 * aspect, 2.64)
    camera.top = 2.17
    camera.bottom = camera.top - width / aspect
    camera.left = -width * 0.63
    camera.right = width * 0.37
    camera.updateProjectionMatrix()
  }
  function draw(renderer) {
    const previous = renderer.autoClear
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.autoClear = previous
  }
  return { draw, pose }
}
