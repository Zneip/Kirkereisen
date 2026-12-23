// Only the small, stable manifest is checked on an ordinary return. The
// versioned replacement URL skips stale home-screen copies of the HTML.
function newer(candidate, current) {
  if (typeof candidate !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(candidate)) return false
  const a = candidate.split('.'), b = current.split('.')
  for (let i = 0; i < 3; i++) if (+a[i] !== +b[i]) return +a[i] > +b[i]
  return false
}

export function watchUpdates(version, ready, save, browser = window) {
  const { document, location } = browser
  let checking = false, leaving = false, waiting, lastInput = Date.now(), lastCheck = 0
  const offline = () => document.hidden || browser.navigator.onLine === false
  function defer() {
    waiting = browser.setTimeout(() => {
      if (offline() || leaving) return
      if (ready()) check()
      else defer()
    }, 1200)
  }
  async function check() {
    if (checking || leaving || offline()) return
    checking = true
    lastCheck = Date.now()
    browser.clearTimeout(waiting)
    const controller = new AbortController()
    const timer = browser.setTimeout(() => controller.abort(), 9000)
    const options = { signal: controller.signal, cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' }
    try {
      const manifest = await browser.fetch('manifest.json?check=' + lastCheck, options)
      if (!manifest.ok) return
      const { name, version: next } = await manifest.json()
      if (name !== 'Kirkereisen' || !newer(next, version)) return
      const url = new URL(location.href)
      if (url.searchParams.get('versjon') === next) return
      url.searchParams.set('versjon', next)
      if (offline()) return
      if (!ready()) return defer()
      // A CDN edge can receive the new manifest before the page. Never
      // leave a working game for an error page, redirect or older copy.
      const page = await browser.fetch(url, { ...options, cache: 'reload' })
      if (!page.ok || !(await page.text()).includes('content="Kirkereisen ' + next + '"')) return
      if (offline()) return
      if (!ready()) return defer()
      if (!save()) return
      location.replace(url.href)
      leaving = true
    } catch {
      // A failed check is silent. The current game stays playable.
    } finally {
      browser.clearTimeout(timer)
      checking = false
    }
  }
  // A suspended home-screen window can resume without a focus/visibility
  // event. Cover frame gaps and the first input after a quiet minute too.
  function wake() {
    if (Date.now() - lastCheck > 3000) return check()
  }
  function input() {
    const now = Date.now()
    if (now - lastInput > 60000) wake()
    lastInput = now
  }
  browser.addEventListener('pointerdown', input, true)
  browser.addEventListener('keydown', input, true)
  document.addEventListener('resume', check)
  document.addEventListener('visibilitychange', check)
  browser.addEventListener('pageshow', e => { if (e.persisted) check() })
  browser.addEventListener('focus', check)
  browser.addEventListener('online', check)
  check()
  return wake
}
