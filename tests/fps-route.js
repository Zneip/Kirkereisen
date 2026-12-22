// Imported before game.js inside the test bundle only.
const params = new URLSearchParams(location.search)
const mode = params.get('mode') === 'speed' ? 'speed' : 'quality'
const storage = new Map([
  ['kirkereisen.innstillinger.v1', JSON.stringify({ graphics: mode })],
  ['kirkereisen.spillehjelp.v1', '1'],
  ['kirkereisen.lyd.v1', 'false'],
])
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
  },
})
const fixed = !params.has('native')
if (fixed) {
  Object.defineProperty(window, 'devicePixelRatio', { value: 1 })
  const style = document.createElement('style')
  style.textContent = 'body>canvas:first-child {width:1600px!important;height:900px!important}'
  document.head.append(style)
}
function stats(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a,b) => a-b)
  return [.5,.95,.99,1].map(q => +sorted[Math.ceil(q * sorted.length) - 1].toFixed(3))
}
function send(event) {
  if (params.has('log') && location.hostname === '127.0.0.1')
    fetch('/log', { method: 'POST', body: JSON.stringify(event) })
}
addEventListener('error', e => send({error:e.message}))
addEventListener('unhandledrejection', e => send({error:String(e.reason)}))

export function benchmark({renderer, rig, pos, keys, clock, sites, approach, free, hero}) {
  const gl = renderer.getContext()
  const gpu = gl.getExtension('WEBGL_debug_renderer_info')
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const info = renderer.info
  info.autoReset = false
  const report = {
    timing: params.has('hz') ? 'fixed simulation, wall time' : 'requestAnimationFrame',
    mode, gpu: gpu && gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
    timer: !!timer, samples: gl.getParameter(gl.SAMPLES),
    size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    setup: Math.round(performance.now()), start: info.programs.length, results: [],
  }
  send({...report, start:info.programs.length})
  const church = id => approach(sites.find(s => s.id === id), free)
  const places = [[...pos], [27,8], church('verdalsora'), church('frosta'), [900,-125]]
  const names = ['Levanger','Handlegata','Verdalsøra','Frosta','Vera']
  const step = Math.max(0, Math.min(120, Number(params.get('hz')) || 0))
  const shots = params.has('shots')
  const queue = new MessageChannel()
  let tick = 0, stamp
  function schedule(frame) {
    if (!step) return requestAnimationFrame(frame)
    // Advance play time deterministically. This measures submission throughput,
    // not displayed FPS. The normal run above uses the browser's frame clock.
    queue.port1.onmessage = () => frame(++tick * (1000 / step))
    queue.port2.postMessage(0)
  }
  const pending = []
  let index = -1, origin, previous, start, count = info.programs.length, frames, all, current, t, query, done = false
  function results(name, frames) {
    return {
      name, n: frames.length,
      ms: stats(frames.map(f => f.ms).filter(Boolean)),
      js: stats(frames.map(f => f.js)),
      hud: stats(frames.map(f => f.hud).filter(Number.isFinite)),
      gpu: stats(frames.map(f => f.gpu).filter(Number.isFinite)),
      calls: stats(frames.map(f => f.calls)),
      triangles: stats(frames.map(f => f.triangles)),
      programs: [frames[0].programs,frames.at(-1).programs],
    }
  }
  function next(ms) {
    if (index >= 0) {
      const row = results(names[index],frames)
      send(row)
      report.results.push(row)
    } else all = []
    if (++index === places.length) {
      const totals = results('Alle', all)
      report.results.push(totals)
      send(totals)
      const pre = document.createElement('pre')
      pre.style = 'position:fixed;inset:0;z-index:9999;margin:0;overflow:auto;background:#123536;color:white;padding:20px;white-space:pre-wrap;user-select:text'
      const series = v => v ? v.join(' / ') : 'ikke tilgjengelig'
      pre.textContent = [
        'Kirkereisen · median / p95 / p99 / maks i ms',
        step ? 'Fast tidssteg · behandlingstid uten skjermsynkronisering' : 'Nettleserens bildeklokke',
        report.gpu || 'Ukjent grafikkort',
        report.size.join(' × ') + ' · MSAA ' + report.samples + ' · ' + report.start + ' programmer før første bilde',
        ...[...report.results].reverse().map(r => [
          '', r.name + ' · ' + r.n + ' bilder',
          'Intervall  ' + series(r.ms), 'JavaScript ' + series(r.js), 'GPU        ' + series(r.gpu),
          r.calls[0] + ' kall · ' + r.triangles[0] + ' trekanter · ' + r.programs.join(' → ') + ' programmer',
        ].join('\n')),
      ].join('\n')
      const link = document.createElement('a')
      link.download = 'Kirkereisen-FPS.json'
      link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {type:'application/json'}))
      link.style.color = '#ffda86'
      link.textContent = 'Lagre resultatene'
      pre.prepend(link, '\n\n')
      document.body.append(pre)
      done = true
      return
    }
    document.title = 'FPS · ' + names[index]
    if (params.has('switch')) {
      const choice = document.getElementById('graphics')
      choice.value = index % 2 ? 'speed' : 'quality'
      choice.onchange()
    }
    pos.splice(0,2,...places[index])
    frames = []
    origin = ms
    hero.root.rotation.y = Math.PI
  }
  function begin(ms) {
    if (done) return false
    if (document.hidden) {
      done = true
      document.title = 'FPS · Avbrutt'
      document.body.textContent = 'Målingen ble avbrutt da fanen ble skjult. Last inn siden på nytt.'
      return false
    }
    for (const el of document.querySelectorAll('dialog[open]')) el.close()
    if (index < 0 || ms-origin >= 44000 - .001) next(ms)
    if (done) return false
    t = (ms-origin)/1000
    clock.restore(shots ? [360,787,990][frames.length] : 360)
    const yaw = Math.max(0, Math.min(1, (t-10)/4)) * 2 * Math.PI
    rig.restore({yaw, tilt:.018, distance:5.05, overhead:false})
    keys.clear()
    if (t >= 14) keys.add(['w','d','s','a'][Math.floor((t-14)/2.5) % 4])
    stamp = step ? performance.now() : ms
    current = { ms: previous ? stamp-previous : 0 }
    previous = stamp
    if (timer) {
      const invalid = gl.getParameter(timer.GPU_DISJOINT_EXT)
      while (pending.length && (invalid || gl.getQueryParameter(pending[0][0], gl.QUERY_RESULT_AVAILABLE))) {
        const [q, frame] = pending.shift()
        if (!invalid) frame.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6
        gl.deleteQuery(q)
      }
      query = gl.createQuery()
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    }
    start = performance.now()
    return true
  }
  function end() {
    current.js = performance.now() - start
    current.hud = current.js - current.hud
    if (timer) {
      gl.endQuery(timer.TIME_ELAPSED_EXT)
      pending.push([query,current])
    }
    if (step) gl.flush()
    if (shots) {
      const i = frames.length
      renderer.domElement.toBlob(body => {
        if (params.has('log') && location.hostname === '127.0.0.1')
          fetch('/shot'+i,{method:'POST',body})
        const link = document.createElement('a')
        link.download = 'Kirkereisen-' + i + '.png'
        link.href = URL.createObjectURL(body)
        link.textContent = ['Dag','Solnedgang','Natt'][i]
        link.className = 'paper'
        link.style = 'position:fixed;z-index:999;top:40%;left:' + (10 + i*30) + '%'
        document.body.append(link)
      })
      if (i === 2) done = true
    }
    current.programs = info.programs.length
    if (count !== current.programs) {
      send({site:names[index], t, programs:current.programs, js:current.js})
      count = current.programs
    }
    current.calls = info.render.calls
    current.triangles = info.render.triangles
    frames.push(current)
    all.push(current)
  }
  return {begin,end,schedule,hud(){current.hud = performance.now() - start}}
}
