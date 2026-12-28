// A return visit has a name but no new point. Logtun uses the church
// symbol here while its discovery still counts as an interest point.
export const churchSite = (site) => !site.poi || site.id === 'logtun'

const coats = {
  Gullsau: '#ffbf32',
  Sølvsau: '#c8dce9',
  Bronsesau: '#d28752',
  Diamantsau: '#64eeff',
}

function discovery(symbol, name, first) {
  const sheep = symbol === 'wool'
  const lead = sheep ? 'Du har funnet en' : first ? 'Du har funnet' : 'Velkommen tilbake til'
  const title = sheep ? name + '!' : name
  const icon = sheep ? 'lamb-medal' : 'found-' + symbol
  const metal = coats[name] ?? '#ffce50'
  return {
    label: lead + ' ' + title,
    html: `<span class="prize inscription" style="--metal:${metal}">
        <svg viewBox="0 0 26 26" aria-hidden="true"><use href="#${icon}"/></svg>
        <span class="legend"><small>${lead}</small><strong>${title}</strong></span>
        <span class="glint" aria-hidden="true"></span>
      </span>`,
  }
}

// CSS continues while a discovery dialog pauses the WebGL loop.
export function pickupPop($) {
  return (kind, name, amount = 1, dialog = null, symbol = kind) => {
    const fruit = kind === 'apple' || kind === 'berry'
    const named = symbol === 'mainCount' || symbol === 'poiCount' || symbol === 'wool'
    const row = $(named && dialog ? dialog.id + 'Badge' : dialog ? dialog.id + 'Pops' : 'pickups')
    const badge = document.createElement('span')
    badge.className = named ? 'pickup named' : fruit ? 'pickup fruit' : 'pickup'
    if (kind === 'silver') badge.className += ' silver'
    badge.setAttribute('role', 'img')
    if (named) {
      if (symbol === 'mainCount') badge.setAttribute('data-church', '')
      const { label, html } = discovery(symbol, name, amount > 0)
      badge.setAttribute('aria-label', label)
      badge.innerHTML = html + (dialog ? '' : '<i></i>'.repeat(10))
    } else {
      const icon = (fruit ? 'ripe-' : 'found-') + kind
      const text = fruit ? (amount ? '+' + amount + ' sek' : 'Maks') : '+' + amount
      badge.setAttribute('aria-label', name + ' ' + text)
      badge.innerHTML =
        `<span class="prize"><svg viewBox="0 0 26 26" aria-hidden="true"><use href="#${icon}"/></svg>${text}</span>` +
        '<i></i>'.repeat(10)
    }
    if (!named || !dialog)
      badge.onanimationend = (event) => {
        // The light ring finishes before the badge and shares its event target.
        if (event.target === badge && !event.pseudoElement) badge.remove()
      }
    // Closing early cancels CSS animations. Do not replay them on a later visit.
    dialog?.addEventListener('close', () => badge.remove(), { once: true })
    if (named) row.querySelector?.('.named')?.remove()
    row.append(badge)
    if (fruit) return
    const counter = $(kind)
    if (
      counter &&
      amount &&
      !dialog &&
      !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      counter.animate?.(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.32)', color: kind === 'silver' ? '#336184' : '#b05112' },
          { transform: 'scale(1)' },
        ],
        { duration: 390, easing: 'ease-out' },
      )
    }
  }
}
