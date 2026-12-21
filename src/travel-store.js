import { keys, read, install, unbox } from './checkpoint.js'
import { mergeJourneys } from './merge-journey.js'
import { normalizeCode, makeCode, shortCode, vault } from './travel-code.js'

function validLink(l) {
  return l &&
    l.code?.length === 20 &&
    normalizeCode(l.code) === l.code &&
    typeof l.rev === 'string' &&
    Number.isSafeInteger(l.at)
    ? l
    : null
}

// Each write is based on the last revision actually played on this device.
// A stale tab or a different device must not silently overwrite a newer save.
export function travelStore({ snapshot, connect = vault }) {
  let link = validLink(read(keys.link)),
    last = JSON.stringify(snapshot()),
    changed = 0,
    conflict = null
  let localOK = true,
    closed = false,
    busy = false
  function persist() {
    try {
      localStorage.setItem(keys.link, JSON.stringify(link))
    } catch {
      localOK = false
    }
  }
  function checkpoint(force = false) {
    if (closed) return
    const state = snapshot()
    const value = JSON.stringify(state)
    const different = value !== last
    if (!different && !force && localOK) return
    if (different) {
      changed++
      last = value
      if (link) link.dirty = true
    }
    try {
      // Existing writers own the bag and visits. Do not migrate an old
      // save when the only change was walking or entering a trial.
      if (link) localStorage.setItem(keys.link, JSON.stringify(link))
      localStorage.setItem(keys.point, JSON.stringify(state.point))
      if (state.bag.per === 'mowing') localStorage.setItem(keys.bag, JSON.stringify(state.bag))
      localOK = true
    } catch {
      localOK = false
    }
  }
  async function readCloud(code) {
    const records = await (await connect(code)).load()
    return records.map(({ rev, at, value }) => ({ rev, at, value: unbox(value) }))
  }
  async function displayCode(send) {
    const owner = link
    if (!owner || closed) throw Error('code')
    if (owner.short?.length === 8 && normalizeCode(owner.short) === owner.short) return owner.short
    const short = await shortCode(owner.code, send)
    if (closed || owner !== link) throw Error('busy')
    owner.short = short
    persist()
    return short
  }
  function accept(code, { rev, at }, generation) {
    if (closed) return
    link = {
      code,
      rev,
      at,
      dirty: generation !== changed,
      short: link?.code === code ? link.short : undefined,
    }
    conflict = null
    persist()
  }
  async function sync({ create = false, check = false, leaving = false } = {}) {
    if (closed || busy || (!create && (!link || conflict))) return
    checkpoint(true)
    if (!localOK && create) throw Error('storage')
    if (!create && !link.dirty && !check) return
    const code = create ? makeCode() : link.code
    const owner = link
    const generation = changed
    busy = true
    try {
      if (create || link.dirty) {
        const value = JSON.parse(last)
        try {
          const saved = await (await connect(code)).save(value, create ? null : link.rev, leaving)
          if (owner === link) accept(code, saved, generation)
          return
        } catch (e) {
          if (create || e.message !== '409') throw e
        }
      }
      // An interrupted earlier upload may have reached R2 without a reply.
      const [latest] = await readCloud(code)
      if (closed || owner !== link || latest.rev === link.rev) return
      if (JSON.stringify(unbox(JSON.parse(last))) === JSON.stringify(latest.value)) {
        accept(code, latest, changed)
        return
      }
      conflict = latest
    } finally {
      busy = false
    }
  }
  function compare(latest = conflict) {
    if (!link || !latest || closed || busy) throw Error('busy')
    const local = unbox(JSON.parse(JSON.stringify(snapshot())))
    const cloud = latest.value
    const merge = mergeJourneys(local, cloud)
    conflict = latest
    return { local, cloud, merge, rev: latest.rev, at: latest.at }
  }
  async function resolve(choice, preview) {
    if (closed || busy || !link || !conflict || preview.rev !== conflict.rev ||
        !['local', 'cloud', 'merge'].includes(choice)) throw Error('busy')
    const owner = link
    const valid = () => !closed && owner === link
    const unchanged = () => JSON.stringify(unbox(snapshot())) === JSON.stringify(preview.local)
    if (!unchanged()) return false
    busy = true
    try {
      const remote = await connect(owner.code)
      if (!valid()) return false
      let saved
      if (choice === 'cloud') {
        const [latest] = await readCloud(owner.code)
        if (!valid()) return false
        if (latest.rev !== preview.rev) {
          conflict = latest
          return false
        }
        saved = latest
      } else {
        try {
          // The server conditionally writes only over the version on screen.
          saved = await remote.save(preview[choice], preview.rev)
        } catch (e) {
          if (e.message !== '409') throw e
          const [latest] = await readCloud(owner.code)
          if (valid()) conflict = latest
          return false
        }
      }
      if (!valid()) return false
      if (!unchanged()) {
        conflict = { rev: saved.rev, at: saved.at, value: preview[choice] }
        return false
      }
      install(preview[choice], { ...owner, rev: saved.rev, at: saved.at, dirty: false },
        { at: Date.now(), value: preview.local, link: owner })
      closed = true
      return true
    } finally {
      busy = false
    }
  }
  function detach() {
    // A failed detach must never reconnect a reset game to the previous trip.
    localStorage.setItem(keys.link, 'null')
    link = null
    conflict = null
  }
  function restore(record, connection) {
    if (closed || busy) throw Error('busy')
    const previous = { at: Date.now(), value: snapshot(), link }
    const next = unbox(record.value)
    install(next, validLink(connection), previous)
    closed = true
  }
  return {
    checkpoint,
    compare,
    resolve,
    readCloud,
    displayCode,
    restore,
    sync,
    detach,
    stop() {
      closed = true
    },
    get link() {
      return link
    },
    get localOK() {
      return localOK
    },
    get closed() {
      return closed
    },
    get conflict() {
      return conflict
    },
  }
}
