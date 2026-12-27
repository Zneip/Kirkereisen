import { inspectPlan, validBoard } from '../src/drive-plans.js'

// One object per machine and board. Only authenticated admin() can call save.
export async function driveBoard(body, env, reply, save = false) {
  if (!validBoard(body?.id, body?.index)) return reply(400)
  const {id, index, base, plan} = body
  const path = 'workshop/v1/' + id + '/' + index
  const current = await env.SAVES.get(path)
  const record = current ? await current.json() : {rev:null, plan:null}
  // The game receives the puzzle. Only the authenticated save response includes its answer.
  if (!save) return reply(200, {rev:record.rev, plan:record.plan})
  if (base !== record.rev) return reply(409)
  const {solution} = inspectPlan(id, index, plan)
  if (!solution) return reply(422)
  const next = {rev:crypto.randomUUID(), plan:{pins:plan.pins, parts:plan.parts}, solution}
  const onlyIf = new Headers(current ? {'If-Match':current.httpEtag} : {'If-None-Match':'*'})
  const result = await env.SAVES.put(path, JSON.stringify(next), {onlyIf})
  return result ? reply(200, next) : reply(409)
}
