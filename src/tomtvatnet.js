// East and south in 40 m units. The shared junction is on the existing
// Munkeby–Okkenhaug road, west of the churchyard. Road grading splits
// the two existing edges here and at Mule without renumbering their stops.
const junction = [174, 54]

// N50, fv. 6884. Follow the street between the houses at Mule and skirt
// the east side of the barn before meeting the road from Munkeby.
export const fromMule = [
  [112, -24], [113.6, -17], [113.7, -10], [117, -6], [123.6, -5.8],
  [125, -2.4], [124, 4.5], [128.7, 8], [142.5, 22.8], [158, 27],
  [168, 25.5], [175, 28], [177.6, 34], [174.5, 45], junction,
]

// NVDB, Hallanvegen, Øverbygda, Tomtvassvegen and Kolbergvegen.
// Keep both shoulders above the western shore of Tomtvatnet. Cross
// Levangerelva on its short, straight reach south of the junction.
export const fromMarkabygd = [
  [-43, 305.79], [-38, 308.4], [-33.4, 306.3], [-26, 302.7],
  [-20.8, 302.6], [-16.1, 307.4], [-17.2, 314.9], [1.7, 333.8],
  [26.5, 345.4], [40.8, 368.3], [55, 373.1], [66, 372.2], [81, 373.8],
  [87, 370.1], [89.1, 365.1], [105.6, 333.9], [122.9, 317.9],
  [126.4, 309], [126, 304], [120, 294], [122, 288], [130, 284],
  [137, 272], [142.6, 261.5], [155.2, 249.2], [162, 240.3], [166, 222.3],
  [159.4, 201.9], [164.7, 170], [165.4, 153.8], [162.6, 132.3],
  [178.2, 114], [182, 101], [184, 94], [182, 86], [174.4, 79.5],
  [171.7, 70.6], [169.5, 64], junction,
]
