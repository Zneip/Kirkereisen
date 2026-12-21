import { available, gameDay } from './daily.js'
import { currentJob, bearing, spots } from './daily-places.js'
import { per, bear } from './errand-sites.js'
import { mownPercent } from './lawn.js'
import { jobById, jobPay, jobStatus } from './jobs.js'

const givers = {
  ...jobById,
  per: { name: 'Per', place: 'Verdalsøra kapell', at: per },
  bear: { name: 'Bjørnen', place: 'Veien til Vera', at: bear },
}
const descriptions = {
  per: 'Finn klipperen og klipp plenen', bear: 'Plukk blåbær til bjørnen',
  ole: 'Finn tre robotklippere', henning: 'Vask bilen', selmar: 'Reparer drivverket',
  gudrun: 'Finn ti salmebøker', bob: 'Finn fem verktøy', kaare: 'Reparer papirmaskinen',
  bjorn: 'Finn klipperen og klipp plenen', stian: 'Lever fem fisk', anne: 'Spyl stiene',
  peter: 'Finn tre nøkler', sunniva: 'Finn seks kjeks med Ricky', dagpetter: 'Hent robåten',
  pilgrim: 'Tenn bål og grill en fisk',
}
function status(s, id) {
  if (id === 'per') return {
    search: 'Lytt etter motoren mot ' + bearing(per, spots(s, id)[0]),
    found: 'Ta med klipperen tilbake til Per', done: 'Spør Per om plenjobben',
    mowing: mownPercent(s.lawn.length) + ' % klippet', finished: 'Hent lønn hos Per',
  }[s.per]
  if (id === 'bear') return s.bear === 'carrying' ? 'Gi blåbærene til bjørnen' : 'Se i skogen mellom vannene'
  return jobStatus(s, currentJob(s, jobById[id]))
}

function node(tag, text, style) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  if (style) el.className = style
  return el
}

export function dailyPanel(ui, s, round, visible) {
  const root = ui.$('dailyJobs')
  const today = gameDay()
  const order = id => s.daily[id].run ? s.daily[id].run.held ? 1 : 0 : available(s, id, today) ? 2 : 3
  const ids = Object.keys(s.daily).sort((a, b) => order(a) - order(b))
  root.hidden = !ids.length
  const active = ids.filter(id => order(id) === 0).length
  const ready = ids.filter(id => order(id) === 2).length
  const held = ids.filter(id => order(id) === 1).length
  if (!visible) return { active, ready, held }
  if (ids.length) {
    const heading = node('h3', 'Dagsoppdrag · ' + jobPay + ' mynter per jobb')
    const help = node('p', 'Én lønn per oppdrag per dag. Ny runde fra midnatt norsk tid. Utsatte oppdrag beholder fremdriften.')
    root.replaceChildren(heading, help, ...ids.map(id => {
      const { name, place, at } = givers[id], state = order(id)
      const row = node('div', '', 'dailyRow daily' + state)
      row.id = 'daily-row-' + id
      const info = node('div')
      const blocked = ui.roundBlocked?.(id)
      const detail = blocked && state !== 3 ? 'Legg til ved hytta først' :
        state === 0 ? status(s, id) : (state === 1 ? 'Utsatt · ' : '') + descriptions[id]
      info.replaceChildren(node('b', name + ' · ' + place), node('small', detail))
      const controls = node('div', '', 'dailyActions')
      function button(label, action, style) {
        const btn = node('button', label, style)
        btn.setAttribute('aria-label', label + ' · ' + name)
        btn.onclick = action
        return btn
      }
      const act = action => () => {
        if (round(id, action))
          ui.$('daily-row-' + id)?.scrollIntoView?.({block: 'nearest'})
      }
      const route = () => {
        ui.$('satchel').close()
        ui.navigate({ custom: true, name, x: at[0], z: at[1], radius: 2.5 })
      }
      function draw() {
        const buttons = []
        if (state === 3) buttons.push(node('b', '✓ Ferdig i dag', 'dailyDone'))
        else if (!blocked) {
          if (state !== 1) buttons.push(button('Sett kurs', route, 'dailyRoute'))
          if (state === 0) buttons.push(button('Utsett', act('pause'), 'green'))
          else if (state === 1) buttons.push(button('Fortsett', act('resume'), 'green'))
          else buttons.push(button('Start', act('start'), 'green'))
          if (state < 2) buttons.push(button('Gi opp', () => {
            controls.replaceChildren(node('small', 'Slette denne rundens fremdrift?'),
              button('Nei', draw), button('Ja, gi opp', act('abandon'), 'dailyStop'))
            row.scrollIntoView?.({block: 'nearest'})
          }, 'dailyStop'))
        }
        controls.replaceChildren(...buttons)
      }
      draw()
      row.replaceChildren(info, controls)
      return row
    }))
  } else root.replaceChildren()
  return { active, ready, held }
}
