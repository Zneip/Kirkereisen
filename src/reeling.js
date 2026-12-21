// The same fish stays on the hook until it is landed or the line snaps.
export function hookFish(fish) {
  return {
    fish,
    strength: Math.min(1, Math.sqrt(fish.weight / 8000)),
    elapsed: 0,
    pull: 0,
    progress: 0,
    tension: 0.15,
    warning: false,
  }
}

export function reelStep(fight, held, dt) {
  const { strength } = fight
  fight.elapsed += dt
  // Alternate runs and rests. Letting go always relieves the line, even mid-run.
  const pull = (1 - Math.cos(fight.elapsed * (3.2 + strength))) / 2
  fight.pull = pull
  if (held) {
    fight.tension += dt * (0.23 + 0.21 * pull + 0.05 * strength)
    fight.progress += (dt * (1 - 0.2 * pull)) / (3 + 1.8 * strength)
  } else {
    fight.tension = Math.max(0, fight.tension - dt * 0.82)
    fight.progress = Math.max(0, fight.progress - dt * 0.04 * pull)
  }
  // Keep the release prompt steady until there is room to reel again.
  fight.warning = fight.tension >= (fight.warning ? 0.32 : 0.64)
  if (fight.tension >= 1) return 'broken'
  if (fight.progress >= 1) return 'landed'
}
