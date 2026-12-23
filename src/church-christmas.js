import * as T from 'three'
import { christmasParcel } from './art.js'
import { christmasOpen, churchTrees, openPresent } from './christmas.js'
import { distance, surface } from './world.js'

// Two draw calls during the burst. Keep the particles independent of the
// shrinking box and reuse the same meshes at the next church.
function parcelBurst() {
  const shape = new T.Shape()
  shape.moveTo(0, 1)
  for (const [x,y] of [[.16,.18],[.78,0],[.16,-.18],[0,-1],[-.16,-.18],[-.78,0],[-.16,.18]])
    shape.lineTo(x,y)
  shape.closePath()
  const group = new T.Group(), piece = new T.Object3D(), color = new T.Color()
  group.name = 'Gaveglitter'
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const stars = new T.InstancedMesh(new T.ShapeGeometry(shape), material, 16)
  const paper = new T.InstancedMesh(new T.PlaneGeometry(.065, .135), material, 26)
  const colors = [0xffc02e, 0xf53748, 0xffed8d, 0x00bb90]
  for (const mesh of [stars, paper]) {
    mesh.frustumCulled = false
    for (let i = 0; i < mesh.count; i++)
      mesh.setColorAt(i, color.setHex(mesh === stars ? (i%2 ? 0xffdf53 : 0xfffee9) : colors[i%4]))
    group.add(mesh)
  }
  function animate(seconds, camera) {
    for (const mesh of [stars, paper]) {
      const star = mesh === stars
      for (let i = 0; i < mesh.count; i++) {
        const angle = i*2.4 + (star ? 0 : 1.3)
        const t = Math.max(0, seconds - .055 - (i%5) * (star ? .063 : .018))
        const r = (1 - Math.exp(-3*t)) * (.55 + (i%7)*.17)
        const height = .36 + t * (4.8 + (i%4)*.64 - (star ? 4.2 : 7)*t)
        piece.position.set(Math.cos(angle)*r, height, Math.sin(angle)*r)
        if (star) {
          piece.quaternion.copy(camera.quaternion)
          piece.rotateZ(.3 * Math.sin(angle + t*6))
          const pulse = .65 + .35 * Math.cos(angle + 16*t)
          piece.scale.setScalar(.23 * pulse * Math.sin(Math.PI * Math.min(1, t/.94)))
        } else {
          piece.rotation.set(angle + t*9, t*13, angle - t*6)
          piece.scale.setScalar(Math.max(0, Math.min(1, t*18, height*3)))
        }
        piece.updateMatrix()
        mesh.setMatrixAt(i, piece.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { group, animate }
}

// Decorations never enter the player's grove or the timber/seed economy.
export function churchChristmas(scene, fir, pack, pos) {
  const visible = new Map()
  let model, prompt, burst
  function show(place) {
    const { tree: [x,z], gift: [a,b], angle, id } = place
    const tree = fir.clone()
    tree.name = 'Kirketre ' + id
    tree.position.set(x, surface(x,z), z)
    const star = tree.getObjectByName('Julestjerne')
    model ??= christmasParcel()
    const gift = model.clone()
    gift.name = 'Julegave ' + id
    gift.position.set(a, surface(a,b) + .015, b)
    gift.rotation.y = angle + .23
    const lid = gift.getObjectByName('Gavelokk')
    scene.add(tree, gift)
    const row = { tree, gift, star, lid, opening: null }
    row.action = {
      model: 'Julegave', figure: model, text: 'Åpne julegave',
      detail: globalThis.matchMedia?.('(pointer: coarse)').matches ? '' : 'E',
      run() {
        if (prompt !== row.action || distance(pos, place.gift) > 2.1 || !openPresent(pack.s, id)) return
        prompt = null
        row.opening = { start: Date.now(), after: pack.rewardPresent() }
        burst ??= parcelBurst()
        burst.group.position.copy(gift.position)
        scene.add(burst.group)
      },
    }
    visible.set(place, row)
    return row
  }
  function remove(place, row) {
    if (row.opening) scene.remove(burst.group)
    scene.remove(row.tree, row.gift)
    visible.delete(place)
  }
  function clear() {
    prompt = null
    for (const [place, row] of visible) remove(place, row)
  }
  function update(camera, now = Date.now()) {
    prompt = null
    if (!christmasOpen(now)) {
      if (visible.size) clear()
      return
    }
    for (const place of churchTrees) {
      const [x,z] = place.tree
      const d2 = (pos[0]-x)**2 + (pos[1]-z)**2
      let row = visible.get(place)
      if (d2 > 80**2) {
        if (row && d2 > 85**2) remove(place, row)
        continue
      }
      row ??= show(place)
      const { tree, star, gift, lid } = row
      const eye = camera.position
      star.rotation.y = Math.atan2(eye.x-x, eye.z-z)
      tree.visible = eye.y > tree.position.y + 4.38 || Math.hypot(eye.x-x, eye.z-z) > 1.4
      if (row.opening) {
        const elapsed = Math.max(0, now - row.opening.start)
        const t = Math.min(1, elapsed/720)
        lid.position.y = 1.2*t
        lid.rotation.z = -1.5*t
        gift.scale.setScalar(Math.min(1, (1-t)*2))
        if (elapsed < 1280) burst.animate(elapsed/1000, camera)
        else {
          scene.remove(burst.group)
          const { after } = row.opening
          row.opening = null
          after?.()
        }
      }
      gift.visible = gift.scale.x > 0 && (row.opening !== null || !pack.s.presents.includes(place.id))
      if (row.opening === null && gift.visible && distance(pos, place.gift) <= 2.1) prompt = row.action
    }
  }
  return { update, clear, get prompt() { return prompt } }
}
