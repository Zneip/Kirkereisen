import { habits } from './shoal.js'

export function hookFish(fish, rng = Math.random) {
  const style = habits[fish.species] ?? habits.Orret
  const strength = Math.min(1, Math.sqrt(fish.weight / 10000))
  const trophy = Math.min(1, Math.max(0, (fish.weight - 10000) / 8500))
  return {
    fish, style, strength, rng,
    work: 1.91 + strength * 4.96 + trophy * 6.6,
    elapsed: 0, pull: 0, progress: 0, tension: 0.15, warning: false,
    next: 0.38 + rng() * 0.42, duration: 0, start: -1, jumping: false,
    jump: 0, heading: rng() < 0.5 ? 1 : -1, phase: 0, runs: 0,
  }
}

export function reelStep(fight, held, dt) {
  const f = fight, { strength, style, rng } = f
  f.elapsed += dt
  const fatigue = Math.max(0.2, 1 - 0.64 * f.elapsed / f.work)
  if (f.elapsed >= f.next) {
    f.start = f.elapsed
    f.duration = (0.68 + rng() * 0.49 + 0.42 * strength) / Math.sqrt(style.turns)
    f.next = f.start + f.duration + 0.48 + rng() * (1.28 - fatigue * 0.7)
    f.runs++
    f.jumping = !!style.jumps && rng() < style.jumps * (0.6 + 0.61 * fatigue)
    if (f.jumping) f.duration = Math.max(0.91, f.duration)
    if (rng() < 0.75) f.heading *= -1
    f.force = (0.61 + rng() * 0.48) * style.run * fatigue
  }
  const u = f.duration ? Math.min(1, (f.elapsed - f.start) / f.duration) : 1
  f.pull = (f.force || 0) * Math.sin(Math.PI * u) ** 2
  f.jump = f.jumping ? Math.max(0, 1 - ((u - 0.5) / 0.39) ** 2) : 0
  f.phase += dt * style.turns * (1.55 + f.pull * 2.4) * f.heading
  // Runs can take line even while reeling. Releasing always relieves tension.
  const loss = Math.max(0, f.pull - 0.18) * (0.06 + strength * 0.12)
  f.tension = held
    ? f.tension + dt * Math.min(0.5, 0.42 - 0.055 * strength + 0.14 * f.pull)
    : Math.max(0, f.tension - dt * (1.03 - 0.16 * f.pull))
  const gain = held ? (1 - 0.19 * f.pull) / f.work : 0
  f.progress = Math.max(0, f.progress + dt * (gain - loss))
  f.warning = f.tension >= (f.warning ? 0.32 : 0.64)
  if (f.tension >= 1) return 'broken'
  if (f.progress >= 1 && !f.jump) return 'landed'
}
