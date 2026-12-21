import { partCount } from './jobs.js'

// Centre distances of meshing wheels are the sum of their pitch radii.
// The belt wheels on top are all radius 15, so a belt fits exactly one run.
export function mechanism(id) {
  const paper = id === 'kaare'
  const nodes = paper
    ? [
        [46, 80, 32],
        [192, 123, 40],
        [296, 123, 64],
        [412, 90, 32],
        [492, 90, 48],
        [633, 155, 32],
      ]
    : [
        [48, 137, 32],
        [136, 137, 56],
        [259, 90, 32],
        [339, 90, 48],
        [606, 139, 40],
      ]
  const runs = paper ? [0, 2, 4] : [1, 3]
  const wheels = nodes.map(([x, y, r], i) => ({
    x,
    y,
    r,
    i,
    key: 'g' + i,
    teeth: r / 2,
    kind: 'gear',
    fixed: i === 0 || i === nodes.length - 1,
  }))
  const belts = runs.map((i) => {
    const a = wheels[i],
      b = wheels[i + 1],
      d = Math.hypot(a.x - b.x, a.y - b.y)
    return {
      a,
      b,
      kind: 'belt',
      key: 'b' + i,
      i,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      labelY: i === 3 || i === 4 ? 191 : 33,
      length: Math.round((2 * d + 30 * Math.PI) / 4),
    }
  })
  let ratio = 1
  for (const w of wheels) {
    const prev = wheels[w.i - 1]
    if (prev && !runs.includes(prev.i)) ratio *= -prev.r / w.r
    w.ratio = ratio
  }
  const slots = [...wheels.filter((w) => !w.fixed), ...belts]
  if (slots.length !== partCount(id)) throw Error('Ugyldig drivverk')
  return { wheels, belts, slots }
}
export function fitPart(machine, state, selected, target) {
  const slot = machine.slots[target]
  if (!slot || !machine.slots[selected] || selected !== target || state.fixed.includes(target))
    return false
  state.fixed.push(target)
  return true
}
function gear({ r, teeth }, color) {
  const pts = []
  for (let i = 0; i < teeth; i++)
    for (const [da, dr] of [
      [0, -4],
      [0.2, -4],
      [0.3, 4],
      [0.65, 4],
      [0.77, -4],
    ]) {
      const a = ((i + da) * Math.PI * 2) / teeth
      pts.push([(r + dr) * Math.cos(a), (r + dr) * Math.sin(a)].map((n) => n.toFixed(1)).join(','))
    }
  return (
    '<polygon fill="' +
    color +
    '" points="' +
    pts.join(' ') +
    '" stroke="#13353a" stroke-width="1.5"/>' +
    '<circle r="' +
    (r - 9) +
    '" stroke="#fff" stroke-opacity=".5" fill="#102e3540" stroke-width="2"/>' +
    [0, 60, 120, 180, 240, 300]
      .map(
        (a) =>
          '<circle transform="rotate(' +
          a +
          ')" cx="' +
          r * 0.63 +
          '" r="' +
          r * 0.11 +
          '" fill="#173c40"/>',
      )
      .join('')
  )
}
function belt(part, color) {
  const { a, b } = part,
    angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  return (
    '<rect transform="translate(' +
    a.x +
    ' ' +
    a.y +
    ') rotate(' +
    angle +
    ')" x="-15" y="-15" width="' +
    (Math.hypot(b.x - a.x, b.y - a.y) + 30) +
    '" height="30" rx="15" stroke="' +
    color +
    '" stroke-width="7" fill="none"/>'
  )
}
const label = (p) => (p.kind === 'gear' ? p.teeth + ' tenner' : p.length + ' cm')
const fullName = (p) => (p.kind === 'gear' ? 'Tannhjul, ' : 'Reim, ') + label(p)
const colors = ['#f8bd42', '#66d0b5', '#ec8455', '#94bde9']
export function workshop({ $, cue }) {
  const panel = $('repair'),
    board = $('workbench'),
    tray = $('parts')
  let machine,
    state,
    chosen = -1,
    save,
    done
  function select(i) {
    chosen = i
    for (const b of tray.children) b.setAttribute('aria-pressed', String(Number(b.value) === i))
    $('mechanicHint').textContent = fullName(machine.slots[i]) + ' · Trykk på riktig plass'
  }
  function place(i) {
    if (chosen < 0) {
      $('mechanicHint').textContent = 'Finn delen med ' + label(machine.slots[i]) + ' i skuffen.'
      return
    }
    if (!fitPart(machine, state, chosen, i)) {
      $('mechanicHint').textContent = 'Den passer ikke her. Prøv en annen størrelse.'
      cue('wood')
      return
    }
    chosen = -1
    cue('bridge')
    save()
    draw()
  }
  function draw() {
    const { wheels, belts, slots } = machine
    const fitted = (o) => o.fixed || state.fixed.includes(slots.indexOf(o))
    const ready = state.fixed.length === slots.length
    let lines = ''
    for (const w of wheels) {
      lines += '<g transform="translate(' + w.x + ' ' + w.y + ')">'
      if (fitted(w)) {
        lines += '<g>' + gear(w, w.fixed ? '#9daeb0' : colors[(w.i - 1) % 4])
        if (ready)
          lines +=
            '<animateTransform attributeName="transform" type="rotate" from="0" to="' +
            360 * Math.sign(w.ratio) +
            '" dur="' +
            3 / Math.abs(w.ratio) +
            's" repeatCount="indefinite"/>'
        lines += '</g>'
      } else
        lines +=
          '<circle r="' +
          w.r +
          '" stroke="#88b0a3" stroke-dasharray="6 4" stroke-width="2" fill="#0a282b"/>'
      lines +=
        '<circle r="15" stroke="#b4cebf" stroke-width="3" fill="#204549"/><circle r="6" fill="#dfe7dd"/></g>'
    }
    for (const b of belts) {
      lines += belt(b, fitted(b) ? '#ffb85b' : '#678e8a')
      if (!fitted(b))
        lines += `<path d="M${b.x} ${b.labelY} V${b.y}" stroke="#efb95f" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${b.x}" cy="${b.y}" r="4" fill="#efb95f"/>`
    }
    board.innerHTML =
      '<svg viewBox="0 0 680 226" preserveAspectRatio="none" aria-hidden="true">' +
      lines +
      '<g font-size="17" font-weight="800" text-anchor="middle" fill="#d9ebd9"><text x="48" y="210">Motor</text><text x="620" y="36">' +
      (machine.wheels.length === 6 ? 'Papirvalse' : 'Drivaksel') +
      '</text></g></svg>'
    for (let i = 0; i < slots.length; i++) {
      if (state.fixed.includes(i)) continue
      const p = slots[i],
        b = document.createElement('button')
      b.className = p.kind
      b.setAttribute('aria-label', 'Plass for ' + fullName(p))
      b.style.left = p.x / 6.8 + '%'
      b.style.top = (p.labelY ?? p.y) / 2.26 + '%'
      b.textContent = label(p)
      b.onclick = () => place(i)
      b.ondragover = (e) => e.preventDefault()
      b.ondrop = (e) => {
        e.preventDefault()
        place(i)
      }
      board.append(b)
    }
    const order = slots.map((_, i) => i).sort((a, b) => ((a * 5 + 3) % 11) - ((b * 5 + 3) % 11))
    tray.replaceChildren(
      ...order.map((i) => {
        const p = slots[i],
          b = document.createElement('button')
        b.disabled = fitted(p)
        b.setAttribute('aria-label', fullName(p))
        b.value = i
        b.draggable = !b.disabled
        b.ondragstart = (e) => {
          select(i)
          e.dataTransfer.setData('text/plain', String(i))
        }
        b.onclick = () => select(i)
        b.innerHTML =
          '<svg viewBox="-70 -70 140 140" aria-hidden="true">' +
          (p.kind === 'gear'
            ? gear(p, colors[i % 4])
            : '<rect x="-57" y="-28" width="114" height="56" rx="28" fill="none" stroke="#ad522a" stroke-width="12"/>') +
          '</svg><span>' +
          label(p) +
          '</span>'
        return b
      }),
    )
    $('mechanicHint').textContent = ready ? 'Alt går rundt!' : 'Velg en del, så en plass med riktig mål.'
    $('partCount').textContent = state.fixed.length + ' / ' + slots.length
    $('mechanicFinish').hidden = !ready
    tray.hidden = ready
  }
  $('repairClose').onclick = () => panel.close()
  $('mechanicFinish').onclick = () => {
    if (!panel.open || state.fixed.length !== machine.slots.length) return
    panel.close()
    done()
  }
  return (job, row, onSave, onDone) => {
    machine = mechanism(job.id)
    state = row
    chosen = -1
    done = onDone
    save = onSave
    $('repairTitle').textContent = job.id === 'kaare' ? 'Papirmaskinen' : 'Selmars drivverk'
    draw()
    panel.showModal()
  }
}
