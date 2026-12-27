import { boardIndex, inspectPlan } from './drive-plans.js'
import { serviceUrl, isGameOrigin } from './game-origins.js'
import { request } from './score-store.js'

// Fetch on opening a machine. Nothing changes under a player's fingers.
export function driveStore(id, round, send = request, origin = globalThis.location?.origin) {
  const index = boardIndex(id, round)
  const online = isGameOrigin(origin)
  const key = 'drive-v1-' + id + '-' + index
  const post = (path, body) => send(serviceUrl + path, {
    method:'POST', referrerPolicy:'no-referrer', credentials:'omit', redirect:'error',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({id,index,...body}),
  })
  function check(record) {
    if (record?.rev === null && record.plan === null) return record
    if (typeof record?.rev !== 'string') throw Error('Ugyldig brett')
    const {solution} = inspectPlan(id, round, record.plan)
    if (!solution) throw Error('Ugyldig løsning')
    if (record.solution && JSON.stringify(record.solution)!==JSON.stringify(solution)) throw Error('Ulik løsning')
    return {rev:record.rev, plan:record.plan, solution}
  }
  function local() {
    try {
      const text = localStorage.getItem(key)
      if (text) return check(JSON.parse(text))
    } catch {}
    return {rev:null,plan:null}
  }
  function load() {
    if (!online) return local()
    return post('/drives',{}).then(check)
  }
  async function save(token, base, plan) {
    if (online) {
      if (!token) throw Object.assign(Error(), {status:401})
      return check(await post('/admin',{op:'saveDrive', token, base, plan}))
    }
    if (local().rev !== base) throw Object.assign(Error(), {status:409})
    const record = check({rev:crypto.randomUUID(), plan})
    localStorage.setItem(key, JSON.stringify(record))
    return record
  }
  return {online,load,save}
}
