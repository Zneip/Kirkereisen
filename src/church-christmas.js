import { christmasParcel } from './art.js'
import { christmasOpen, churchTrees, openPresent, presentCoins } from './christmas.js'
import { distance, surface } from './world.js'

// Decorations never enter the player's grove or the timber/seed economy.
export function churchChristmas(scene, fir, pack, pos) {
  const visible = new Map()
  let model, prompt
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
      model: 'Julegave', figure: model, text: 'Åpne julegave', detail: '10 mynter · E',
      run() {
        if (prompt !== row.action || distance(pos, place.gift) > 2.1 || !openPresent(pack.s, id)) return
        prompt = null
        row.opening = Date.now()
        pack.rewardAtDialog(presentCoins)
      },
    }
    visible.set(place, row)
    return row
  }
  function remove(place, row) {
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
      if (row.opening !== null) {
        const t = Math.min(1, Math.max(0, (now-row.opening)/720))
        lid.position.y = 1.2*t
        lid.rotation.z = -1.5*t
        gift.scale.setScalar(Math.min(1, (1-t)*2))
        if (t === 1) row.opening = null
      }
      gift.visible = row.opening !== null || !pack.s.presents.includes(place.id)
      if (row.opening === null && gift.visible && distance(pos, place.gift) <= 2.1) prompt = row.action
    }
  }
  return { update, clear, get prompt() { return prompt } }
}
