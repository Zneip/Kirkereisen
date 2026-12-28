import { fishIds, species } from './species.js'

// Each target is the walkable pavement outside the south-facing door.
export const towns = ['Frosta', 'Levanger', 'Verdalsøra']
export const shops = [
  [-710, 392.5],
  [14.7, 2.5],
  [246, -131.7],
  [-716.6, 393.93],
  [31.7, 2.5],
  [239, -132],
].map(([x, wall], i) => {
  const town = towns[i % 3],
    smith = i >= 3,
    title = smith ? 'Gullsmed' : 'Fiskehandel'
  return {
    town,
    x,
    wall,
    z: wall + 4.15,
    custom: true,
    radius: 2.45,
    smith,
    title,
    name: title + ' · ' + town,
  }
})
export const oreTotal = (s) => s.ore.reduce((sum, id) => sum + s.gold[id], 0)
export const coinText = (n) => n + (n === 1 ? ' mynt' : ' mynter')
export function sellGold(s) {
  const coins = oreTotal(s)
  s.ore = []
  return coins
}
export const shopAt = ([x, z]) => shops.find((shop) => Math.hypot(shop.x - x, shop.z - z) < shop.radius)
export const shopWeight = (n) =>
  n < 1000 ? n + ' g' : (n / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 3 }) + ' kg'
export const soldCoins = (s) => Math.floor((s.soldGrams ?? 0) / 1000)

export function loadBasket(raw, fish) {
  const basket = {}
  for (const id of fishIds) {
    const row = raw?.[id]
    if (
      row &&
      Number.isSafeInteger(row.count) &&
      row.count > 0 &&
      row.count <= fish[id].count &&
      Number.isSafeInteger(row.grams) &&
      row.grams > 0 &&
      row.grams <= row.count * fish[id].weight
    ) {
      basket[id] = { count: row.count, grams: row.grams }
    }
  }
  return basket
}
export function quote(s) {
  let grams = 0,
    count = 0
  const credit = s.soldGrams % 1000
  for (const v of Object.values(s.basket)) {
    grams += v.grams
    count += v.count
  }
  return {
    grams,
    count,
    credit,
    coins: Math.floor((grams + credit) / 1000),
    left: (grams + credit) % 1000,
  }
}
export function sellCatch(s) {
  const sale = quote(s)
  if (!sale.count) return null
  s.soldGrams += sale.grams
  s.basket = {}
  return sale
}

export function market({ $, cue, pop, note, release }, s, save, onGift) {
  const dialog = $('market')
  let store = null
  function open(shop) {
    store = shop
    release()
    $('marketTown').textContent = shop.town
    $('marketTitle').textContent = shop.title
    $('market').toggleAttribute('data-gold', shop.smith)
    $('marketRate').textContent = shop.smith ? '1 mynt per gullklump' : '1 mynt per kilo'
    if (shop.smith) {
      const n = oreTotal(s)
      $('marketTotal').textContent = n ? n + ' gullklumper' : 'Ingen gullklumper å selge'
      $('marketInfo').textContent = n
        ? 'Alle gullsmedene gir samme pris.'
        : 'Se etter glitrende steiner i fjellet. Bruk hakka og ta med gullet hit.'
      $('marketRows').replaceChildren()
      $('sell').hidden = !n
      $('sell').textContent = 'Selg alt for ' + coinText(n)
      dialog.showModal()
      return
    }
    const { grams, count, coins, credit, left } = quote(s)
    $('marketTotal').textContent = count ? count + ' fisk · ' + shopWeight(grams) : 'Fiskekurven er tom'
    $('marketRows').replaceChildren(
      ...fishIds
        .filter((id) => s.basket[id])
        .map((id) => {
          const row = document.createElement('div')
          const amount = document.createElement('b'),
            label = document.createElement('span')
          const item = s.basket[id]
          label.textContent = species[id].name + ' × ' + item.count
          amount.textContent = shopWeight(item.grams)
          row.append(label)
          row.append(amount)
          return row
        }),
    )
    $('marketInfo').textContent = count
      ? (credit ? 'Fra før har du ' + credit + ' g til gode. ' : '') +
        (left
          ? 'Etter handelen har du ' + left + ' g til gode til neste salg.'
          : 'Hele vekten går opp i kilo.')
      : (credit ? 'Du har ' + credit + ' g til gode. ' : '') +
        'Fang fisk i fjorden, elva eller et vann og kom tilbake hit.'
    $('sell').hidden = !count
    $('sell').textContent = coins
      ? 'Selg for ' + coins + (coins === 1 ? ' mynt' : ' mynter')
      : 'Lever fisk · ' + left + ' g til gode'
    dialog.showModal()
  }
  $('marketClose').onclick = () => dialog.close()
  $('sell').onclick = () => {
    if (!dialog.open || !store) return
    if (store.smith) {
      const amount = sellGold(s)
      if (!amount) return
      dialog.close()
      store = null
      save()
      cue('reward')
      pop('silver', 'Gullsalg', amount)
      note('Gullet er solgt for ' + coinText(amount))
      onGift(amount)
      return
    }
    const sale = sellCatch(s)
    if (!sale) return
    dialog.close()
    store = null
    save()
    cue(sale.coins ? 'reward' : 'gift')
    if (sale.coins) pop('silver', 'Fiskesalg', sale.coins)
    note(shopWeight(sale.grams) + ' levert' + (sale.left ? ' · ' + sale.left + ' g til gode' : ''))
    if (sale.coins) onGift(sale.coins)
  }
  return {
    get open() {
      return dialog.open
    },
    prompt(pos) {
      const shop = shopAt(pos)
      if (!shop) return
      return {
        icon: shop.smith ? 'smith' : 'trade',
        text: shop.title,
        detail:
          (shop.smith
            ? s.ore.length
              ? 'Selg gull'
              : shop.town
            : Object.keys(s.basket).length
              ? 'Selg fangsten'
              : shop.town) + ' · E',
        run() {
          if (shopAt(pos) === shop && !dialog.open) open(shop)
        },
      }
    },
    refresh() {
      const { grams, count, credit } = quote(s)
      $('basket').textContent =
        (count ? count + ' fisk · ' + shopWeight(grams) : 'Tom fiskekurv') +
        (credit ? ' · ' + credit + ' g til gode' : '')
    },
  }
}
