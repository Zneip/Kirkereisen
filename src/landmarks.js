// Local east/south positions. Model fronts face south on Fiborgtangen
// and east on Ørin. Extents follow the two concrete aprons in Blender.
export const factories = [
  {
    id: 'aker',
    name: 'Aker Solutions Verdal',
    prefix: 'Orin',
    poi: 'F',
    model: 'industry',
    x: 186.75,
    z: -115.25,
    rx: 6.05,
    rz: 5.45,
    base: 0.23,
    radius: 8.45,
    angle: Math.PI / 2,
    entry: [193.54, -115.25],
    label: [-2.04, 3.295, -0.315, 5.48, 0.85, '#15416a'],
    // x, z, half widths in model coordinates. Visitors can walk under the gantry.
    blocks: [
      [-2.04, -2.49, 3.12, 2.2],
      [-1.38, -5.04, 2.12, 0.93],
      [3.28, -3.15, 1.92, 1.96],
      [-2.14, 3.97, 1.25, 1.08],
      [2.57, 2.57, 1.12, 1.99],
      [-4.58, 1.7, 0.34, 1.98],
      [4.58, 1.7, 0.34, 1.98],
    ],
  },
  {
    id: 'norskeskog',
    name: 'Norske Skog Skogn',
    prefix: 'Skogn',
    poi: 'G',
    model: 'industry',
    x: -178.7,
    z: 80.72,
    rx: 5.75,
    rz: 4.55,
    base: 0.47,
    radius: 7.35,
    angle: 0,
    entry: [-178.7, 86.33],
    label: [-1.29, 2.655, 1.504, 5.53, 0.61, '#125d55'],
    blocks: [
      [-1.29, -0.87, 3.64, 2.37],
      [1.66, -3.05, 1.89, 1.35],
      [4, -0.23, 1.62, 1.04],
      [4.04, 1.44, 0.79, 0.79],
      [-4.08, 3.05, 0.91, 0.9],
      [2.15, 3.06, 1.26, 0.93],
    ],
  },
]
export const peaks = [
  {
    id: 'hermann',
    name: 'Hermannssnasa',
    moh: 1035,
    model: 'Hermannssnasa',
    point: [622.42, 346.12],
    cairn: [620.54, 345.48],
    sheep: [624, 336],
    angle: Math.PI,
    story:
      'Du står på den høyeste toppen i spillet. Her møtes Verdal og Meråker. Løysmundhatten er høyere og ligger nord for spillkartet.',
  },
  {
    id: 'haar',
    name: 'Hårskallen',
    moh: 735,
    model: 'Haarskallen',
    point: [253.66, 275.63],
    cairn: [255.52, 275.08],
    sheep: [245, 281],
    angle: Math.PI,
    story:
      'Fra Hårskallen i Levanger kan du se ut over Innherred og Trondheimsfjorden i klarvær. Mange begynner turen ved Skallstuggu.',
  },
  // Kartverket SSR / N50. The point is the walkable side of each cairn.
  {
    id: 'korshylla', name: 'Korshylla', moh: 215, model: 'Korshylla',
    point: [-333.55, -58.2], cairn: [-331.65, -57.55], angle: -1.9,
    story: 'Du står på det høyeste punktet på Ytterøy. Under deg ligger gårdene som små lapper langs fjorden. Finner du veien videre til Bølåskammen?',
  },
  {
    id: 'bolaas', name: 'Bølåskammen', moh: 210, model: 'Bolaaskammen',
    point: [-292.45, -132.8], cairn: [-294.2, -133.85], angle: 1.03,
    story: 'Bare fem høydemeter skiller denne åsen fra Korshylla. Nå har du nådd den nest høyeste toppen på Ytterøy, med fjord på begge sider.',
  },
  {
    id: 'storheia', name: 'Storheia', moh: 370, model: 'Storheia',
    point: [-483, 209], cairn: [-481.08, 208.22], angle: -1.19,
    story: 'Her oppe ved grensa mellom Frosta og Levanger åpner landskapet seg. Se mot sørvest, over grønnsaksåkrene på Frosta og ut mot Tautra.',
  },
  {
    id: 'marstein', name: 'Marsteinsvola', moh: 442, model: 'Marsteinsvola',
    point: [299.75, -306.45], cairn: [301.65, -307.14], angle: -1.22,
    story: 'Tre kommuner møtes på Marsteinsvola. Fra varden kan du ta ett skritt mot Verdal, ett mot Inderøy og ett mot Steinkjer.',
  },
  {
    id: 'bukk', name: 'Bukkhaugen', moh: 458, model: 'Bukkhaugen',
    point: [29.8, 194.15], cairn: [31.36, 195.39], angle: -2.24,
    story: 'Fra Lundsbustaden på Skogn går stien opp gjennom skogen. Langs veien har treskjærere gitt små trefigurer liv. Her på toppen venter en velfortjent rast.',
  },
  {
    id: 'stokk', name: 'Stokkvola', moh: 516, model: 'Stokkvola',
    point: [-310.3, 413.25], cairn: [-312.26, 412.92], angle: 1.4,
    story: 'Tusenårsstien i Åsen fører hit. I 2022 fikk toppen en utsiktskikkert. Prøv den og se hvilken vei det er til de andre vardene!',
  },
  {
    id: 'haervola', name: 'Hærvola', moh: 753, model: 'Haervola',
    point: [863.64, -369.4], cairn: [865.54, -370.22], angle: -1.16,
    story: 'Du har funnet varden helt nord i spillet. Fra Holmlitjønna går turen opp gjennom skogen og ut på snaufjellet. Her venter trimboka ved den store steinvarden.',
  },
  {
    id: 'havren', name: 'Storhavren', moh: 763, model: 'Storhavren',
    point: [668.12, 209.55], cairn: [666.98, 211.23], angle: 2.54,
    story: 'Antennemasta gjør det lett å kjenne igjen varden på Storhavren. Lenger nede deler stien seg. Den andre veien fører til Hermannssnasa.',
  },
]
// Keep crowns outside the last stretch to the cairn, including mature planted spruce.
export function inSummitClearing(x, z, canopy = 1.45) {
  const limit = (16 + canopy) ** 2
  return peaks.some(({ cairn: [a, b] }) => (x - a) ** 2 + (z - b) ** 2 < limit)
}
export function summitTarget(p) {
  return { custom: true, peak: p.id, name: p.name, x: p.point[0], z: p.point[1], radius: 1.75 }
}
export const atSummit = ([x, z], p) =>
  Math.hypot(x - p.cairn[0], z - p.cairn[1]) < 2.45 || Math.hypot(x - p.point[0], z - p.point[1]) < 1.75
export function lotAt(x, z, margin = 0) {
  return factories.find((s) => Math.abs(x - s.x) <= s.rx + margin && Math.abs(z - s.z) <= s.rz + margin)
}
// Keep each arrival corridor open from the entrance to just behind the camera.
export function clearForIndustry(x, z) {
  return (
    !!lotAt(x, z, 0.56) ||
    factories.some((s) => {
      const dx = x - s.entry[0],
        dz = z - s.entry[1]
      const along = s.angle ? dx : dz,
        across = s.angle ? dz : dx
      return along >= -1.25 && along <= 19 && Math.abs(across) < 3.65
    })
  )
}
export function industryBlocked(s, x, z) {
  const a = s.angle ? s.z - z : x - s.x,
    b = s.angle ? x - s.x : z - s.z
  return s.blocks.some(([u, v, w, d]) => Math.abs(a - u) < w + 0.18 && Math.abs(b - v) < d + 0.18)
}
