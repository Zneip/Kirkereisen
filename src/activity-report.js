import { activities } from './activity-data.js'
import { boardOwner } from './score-store.js'

function duration(seconds) {
  if (seconds < 60) return seconds + ' sek'
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' t ' + minutes % 60 + ' min'
}

export function activityReport($, owner = boardOwner) {
  const status = $('reportStatus'), reload = $('reportRefresh')
  let serial = 0, token
  function reset() {
    ++serial
    token = null
    $('reportDetails').hidden = true
    $('reportTotals').replaceChildren()
    $('reportTasks').replaceChildren()
    status.textContent = ''
  }
  function text(tag, value) {
    const el = document.createElement(tag)
    el.textContent = value
    return el
  }
  function display(r) {
    const metrics = [
      ['Spillere totalt', r.total], ['Med navn', r.named], ['Uten navn', r.total - r.named],
      ['Siste 24 timer', r.day], ['Siste 7 dager', r.week], ['Spilletid i snitt', duration(r.average)],
      ['Alle 14 kirker', r.churches],
    ]
    $('reportTotals').replaceChildren(...metrics.map(([label, value]) => {
      const card = document.createElement('div')
      card.append(text('small', label), text('b', value))
      return card
    }))
    const jobs = activities.map(([,name], i) => ({ name, count: r.tasks[i] || 0 }))
      .filter(job => job.count).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name, 'nb'))
    const rows = jobs.map(({ name, count }) => {
      const row = document.createElement('div')
      const bar = document.createElement('meter')
      bar.max = jobs[0].count
      bar.value = count
      bar.setAttribute('aria-hidden', 'true')
      row.append(text('span', name), bar, text('b', count))
      return row
    })
    if (!rows.length) rows.push(text('p', 'Ingen fullførte oppdrag ennå.'))
    $('reportTasks').replaceChildren(...rows)
    $('reportDetails').hidden = false
    status.textContent = r.first ? 'Siden ' + new Date(r.first).toLocaleDateString('nb-NO', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo',
    }) : 'Ingen spillere registrert ennå.'
  }
  async function start(access) {
    reset()
    if (!access) return
    token = access
    const ticket = serial
    reload.disabled = true
    status.textContent = 'Henter statistikk …'
    try {
      const report = await owner.statistics(access)
      if (serial === ticket) display(report)
    } catch (e) {
      if (serial !== ticket) return
      status.textContent = e.status === 401 ? 'Økten er utløpt. Åpne Admin på nytt.' :
        'Fikk ikke hentet statistikken. Prøv igjen.'
    } finally {
      if (serial === ticket) reload.disabled = false
    }
  }
  reload.onclick = () => start(token)
  return { reset, start }
}
