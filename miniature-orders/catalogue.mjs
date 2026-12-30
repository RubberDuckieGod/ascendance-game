// Canonical order matches H001 through H016 in the guide. All prices in US cents.
export const heroes = [
  "Sir Aldric Ironwall",
  "Lyra Nightshade",
  "Sister Elara Dawnbringer",
  "Archmage Vaelis",
  "Rowan Greenward",
  "Seraphine Oathkeeper",
  "Thorne Wildroot",
  "Cassian Vale",
  "Kael Windstep",
  "Mira Gearwright",
  "Malachar Embervein",
  "Garruk Stoneblood",
  "Veyra Duskwhisper",
  "Mordren Graveshade",
  "Lucien Valestrike",
  "Asha Spiritwalker"
]
export function quote(cart) {
  if (!Array.isArray(cart) || cart.length !== heroes.length ||
      !cart.every(r => Array.isArray(r) && r.length === 2 &&
          r.every(n => Number.isInteger(n) && n >= 0 && n <= 99))) return null
  const items = []
  for (const [k,finish] of ['unpainted','hand-painted'].entries()) {
    const sets = Math.min(...cart.map(row => row[k]))
    if (sets) items.push({name:'Ascendance • All 16 heroes, '+finish, quantity:sets, unit:k ? 10000 : 5000})
    heroes.forEach((name,i) => {
      const quantity = cart[i][k] - sets
      if (quantity) items.push({name:name+' • '+finish, quantity, unit:k ? 1000 : 500})
    })
  }
  const shipping = 700
  const amount = items.reduce((sum,item) => sum + item.unit * item.quantity, shipping)
  return items.length ? {items,amount,shipping} : null
}

