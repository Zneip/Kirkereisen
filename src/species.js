// Game balance in centimetres and grams. IDs are also the Blender mesh
// names and the persistent keys in the player's catch records.
// Each range limits Fulton's condition factor K for a well-fed fish.
export const species = {
  Torsk: { name: 'Torsk', min: 26, max: 131, condition: [1.04, 1.14] },
  Sei: { name: 'Sei', min: 23, max: 112, condition: [0.9, 1] },
  Hyse: { name: 'Hyse', min: 22, max: 83, condition: [0.95, 1.05] },
  Sjoorret: { name: 'Sjøørret', min: 24, max: 92, condition: [1, 1.1] },
  Laks: { name: 'Laks', min: 38, max: 130, condition: [0.98, 1.04] },
  Orret: { name: 'Ørret', min: 14, max: 87, condition: [1.02, 1.14] },
  Roye: { name: 'Røye', min: 13, max: 76, condition: [0.98, 1.08] },
  Abbor: { name: 'Abbor', min: 10, max: 52, condition: [1.4, 1.55] },
}
export const fishIds = Object.keys(species)
const habitats = {
  1: ['Torsk', 'Sei', 'Sjoorret', 'Hyse'],
  2: ['Orret', 'Roye', 'Abbor'],
  3: ['Laks', 'Sjoorret'],
}
const waterfallSpecies = ['Laks', 'Orret']
export function pickSpecies(kind, rng, rapids = false) {
  const options = rapids ? waterfallSpecies : habitats[kind]
  return options[Math.floor(rng() * options.length)]
}
// Cap both jumping fish and catches in the smallest lakes.
export function lakeScale(hectares = Infinity) {
  return 0.22 + 0.78 * Math.min(1, Math.sqrt(hectares / 220))
}
export function catchFish(kind, rng = Math.random, hot = false, hectares = Infinity, rapids = false) {
  const id = pickSpecies(kind, rng, rapids)
  const {
    min,
    max,
    condition: [low, high],
  } = species[id]
  const size = kind === 2 ? lakeScale(hectares) : 1
  const range = (max - min) * size
  const length = Math.round(
    min +
      range *
        (rapids ? 0.44 + 0.56 * rng() ** 1.85 : hot ? 0.14 + 0.86 * rng() ** 2.2 : 0.9 * rng() ** 3.2),
  )
  const k = low + (high - low) * rng()
  const grams = (k * length ** 3) / 100
  // Match the displayed precision so two identical readings cannot beat each other.
  const weight = grams < 1000 ? Math.round(grams) : Math.round(grams / 10) * 10
  return { species: id, length, weight }
}
