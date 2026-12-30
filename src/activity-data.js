// Append only. Each bit records whether this player completed the task at least once.
export const activities = [
  ['per', 'Per · Plenen ved Verdalsøra'],
  ['bear', 'Blåbær til bjørnen'],
  ['ole', 'Ole · Robotklipperne'],
  ['henning', 'Henning · Bilvask'],
  ['selmar', 'Selmar · Maskinen på Frosta'],
  ['gudrun', 'Gudrun · Salmebøkene'],
  ['bob', 'Bob · Verktøy på verftet'],
  ['kaare', 'Kåre · Papirmaskinen'],
  ['bjorn', 'Bjørn · Plenen på Okkenhaug'],
  ['stian', 'Stian · Fisk til kirka'],
  ['anne', 'Anne · Gangstien på Vinne'],
  ['peter', 'Peter · Nøklene i Vuku'],
  ['sunniva', 'Sunniva · Hundekjeks til Ricky'],
  ['dagpetter', 'Dag Petter · Båten på Hovatnet'],
  ['birthday', 'Sabine og Gudlaug · Bursdagsjakt'],
  ['pilgrim', 'Einar · Bålet ved Olskjelda'],
  ['borge', 'Børge · Besøk på Mule'],
  ['guides', 'Los minst én pilegrim'],
  ['summits', 'Ti på topp'],
  ['gulrot', 'Traktor · Gulrotopptak på Frosta'],
  ['rundball', 'Traktor · Rundballer på Skogn'],
  ['plog', 'Traktor · Pløying på Vinne'],
]

export function completedTasks(s) {
  return activities.reduce((bits, [id], i) => {
    const done = id === 'borge' ? s.borge : id === 'guides' ? s.pilgrims?.safe.length :
      id === 'summits' ? s.summits?.length === 10 : s.daily?.[id]
    return done ? bits | (1 << i) : bits
  }, 0)
}

export const validActivityId = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
