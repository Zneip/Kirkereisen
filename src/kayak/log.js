// A map pin on the walkable part of the bridge, within reach of the kayak.
export const kayakTarget = { custom: true, name: 'Kajakk ved Vuku kirke', x: 564.55, z: -43.55, radius: 0.8 }
export const kayakField = 'kayakverdalselva'

// Hundredths. Even a continuous boost cannot cover the course in 30 s.
// Use the same upper bound as the other open-ended time trials.
export function validKayakTime(cs) {
  return Number.isSafeInteger(cs) && cs >= 3000 && cs <= 8640000
}

export function kayakLog(...bags) {
  let kayak = 0, kayakPerfect = 0
  for (const bag of bags) {
    // Legacy times include penalties and have no gate count.
    const best = bag?.kayak, clean = bag?.kayakPerfect
    if (Number.isSafeInteger(best) && best > 0 && (!kayak || best < kayak)) kayak = best
    if (validKayakTime(clean) && (!kayakPerfect || clean < kayakPerfect)) kayakPerfect = clean
  }
  if (kayakPerfect && (!kayak || kayakPerfect < kayak)) kayak = kayakPerfect
  return { kayak, kayakPerfect }
}
