// Layout of the market and the placeholder shops that fill it.
// Stall spots, streets and billboard spots are fixed here; the shops and what
// the billboards show come from the database (see src/lib/store.js), with the
// samples below as a fallback.

export const HALL = {
  id: 'main-hall',
  name: 'Main Hall',
  width: 24, // metres, along x
  length: 58, // metres, along z, from the back wall to the gate
  entranceZ: 22, // the gate; shoppers start just inside, facing into the hall
  backZ: -36, // the back wall, behind the central square
}

// The open square at the far end of the walkway: a big shade tree on a round
// seat in the middle, traders under umbrellas around it.
export const SQUARE = {
  x: 0,
  z: -26,
  radius: 8.5,
  seatRadius: 2.1, // the raised round seat around the tree
}

// Market umbrellas around the square, each with a small trader's table.
export const UMBRELLAS = [
  { x: -7.2, z: -22, color: '#c2410c', goods: 'tomatoes' },
  { x: 7.2, z: -22, color: '#15803d', goods: 'oranges' },
  { x: -7.4, z: -31, color: '#0369a1', goods: 'peppers' },
  { x: 7.4, z: -31, color: '#a16207', goods: 'grains' },
  { x: 0, z: -34, color: '#be185d', goods: 'drinks' },
]

// Second Street: a street of its own that leads off the square through an
// opening in the hall's east fence, with stalls on both sides. At its far end
// it opens into Fountain Corner, where Lantern Street turns north.
export const STREET_B = {
  id: 'second-street',
  name: 'Second Street',
  z: -26, // centre line, level with the square
  startX: HALL.width / 2, // the hall's east fence, where the opening is
  endX: 46, // where the street opens into Fountain Corner
  northZ: -36, // fences either side, in line with the hall's back wall
  southZ: -16,
  openingHalf: 3, // the opening in the hall fence runs 3 m either side of the centre line
}

// The streets, for names, booking lists and which stalls to draw.
export const STREETS = [
  { id: 'main', name: HALL.name, note: 'from the gate to the square' },
  { id: STREET_B.id, name: STREET_B.name, note: 'off the square, to Fountain Corner' },
  { id: 'lantern-street', name: 'Lantern Street', note: 'from Fountain Corner round to the gate' },
  { id: 'palm-lane', name: 'Palm Lane', note: 'off the hall, down to Baobab Garden' },
]

// Where shoppers can walk: the hall and each street, as rectangles.
// The market is a loop (hall, Second Street, Lantern Street and back to the
// hall by the gate) with Palm Lane winding off the other side to a garden.
export const AREAS = [
  { street: 'main', name: HALL.name, x1: -12, z1: -36, x2: 12, z2: 22 },
  { street: STREET_B.id, name: STREET_B.name, x1: 12, z1: -36, x2: 46, z2: -16 },
  { street: 'lantern-street', name: 'Fountain Corner', x1: 46, z1: -36, x2: 66, z2: -16 },
  { street: 'lantern-street', name: 'Lantern Street', x1: 46, z1: -16, x2: 66, z2: 10 },
  { street: 'lantern-street', name: 'Lantern Street', x1: 12, z1: 10, x2: 66, z2: 30 },
  { street: 'palm-lane', name: 'Palm Lane', x1: -40, z1: -12, x2: -12, z2: 8 },
  { street: 'palm-lane', name: 'Palm Lane', x1: -60, z1: -38, x2: -40, z2: 8 },
  { street: 'palm-lane', name: 'Baobab Garden', x1: -60, z1: -50, x2: -40, z2: -38 },
]

// The name of the place the shopper is standing in.
export function placeAt(x, z) {
  return AREAS.find((a) => x >= a.x1 && x <= a.x2 && z >= a.z1 && z <= a.z2)?.name ?? HALL.name
}

// Gaps in the fences, each with a painted arch and the street's name on it.
export const ARCHES = [
  { street: STREET_B.id, name: STREET_B.name, x: 12, z: -26, half: 3.2, color: '#0b5a8a' },
  { street: 'lantern-street', name: 'Lantern Street', x: 12, z: 18, half: 3.2, color: '#9a3412' },
  { street: 'palm-lane', name: 'Palm Lane', x: -12, z: -2, half: 3.2, color: '#15803d' },
]

// Painted fences round everything, as straight lines { x1, z1, x2, z2 }.
// "invisible" ones only stop the shopper (across the gate).
export const FENCES = [
  // the hall
  { x1: -12, z1: -36, x2: -12, z2: -5 },
  { x1: -12, z1: 1, x2: -12, z2: 22 },
  { x1: -12, z1: -36, x2: 12, z2: -36 },
  { x1: 12, z1: -36, x2: 12, z2: -29 },
  { x1: 12, z1: -23, x2: 12, z2: 15 },
  { x1: 12, z1: 21, x2: 12, z2: 30 },
  { x1: -12, z1: 22, x2: -4.8, z2: 22 },
  { x1: 4.8, z1: 22, x2: 12, z2: 22 },
  { x1: -4.8, z1: 22, x2: 4.8, z2: 22, invisible: true },
  // Second Street and Fountain Corner
  { x1: 12, z1: -36, x2: 66, z2: -36 },
  { x1: 12, z1: -16, x2: 46, z2: -16 },
  { x1: 66, z1: -36, x2: 66, z2: 30 },
  // Lantern Street
  { x1: 46, z1: -16, x2: 46, z2: 10 },
  { x1: 12, z1: 10, x2: 46, z2: 10 },
  { x1: 12, z1: 30, x2: 66, z2: 30 },
  // Palm Lane and Baobab Garden
  { x1: -40, z1: -12, x2: -12, z2: -12 },
  { x1: -60, z1: 8, x2: -12, z2: 8 },
  { x1: -60, z1: -50, x2: -60, z2: 8 },
  { x1: -40, z1: -50, x2: -40, z2: -12 },
  { x1: -60, z1: -50, x2: -40, z2: -50 },
]

// Paved walkways along each street (the hall's own walkway is drawn with the
// hall), as 5 m wide strips { x1, z1, x2, z2 }.
export const PAVING = [
  { x1: 8.8, z1: -28.5, x2: 58, z2: -23.5 }, // Second Street, into Fountain Corner
  { x1: 53.5, z1: -26, x2: 58.5, z2: 20 }, // Lantern Street, north from the fountain
  { x1: 9, z1: 17.5, x2: 56, z2: 22.5 }, // and back west to the hall
  { x1: -50, z1: -4.5, x2: -9, z2: 0.5 }, // Palm Lane, from the hall
  { x1: -52.5, z1: -44, x2: -47.5, z2: -2 }, // and down to Baobab Garden
]

// Round stone plazas at the corners.
export const PLAZAS = [
  { x: 56, z: -26, r: 7.5 }, // Fountain Corner
  { x: 56, z: 20, r: 7 }, // Lantern Corner
  { x: -50, z: -2, r: 5 }, // Palm Corner
  { x: -50, z: -44, r: 6.5 }, // Baobab Garden
]

// Strings of flags across the streets (from fence to fence), and strings of
// glowing lanterns over Lantern Street.
export const BUNTING = [
  ...[14, 21, 28, 35, 42].map((x) => ({ x1: x, z1: -36, x2: x, z2: -16 })),
  ...[-16, -24, -32].map((x) => ({ x1: x, z1: -12, x2: x, z2: 8 })),
  ...[-12, -20, -28, -36].map((z) => ({ x1: -60, z1: z, x2: -40, z2: z })),
]
export const STRING_LIGHTS = [
  ...[-12, -4, 4].map((z) => ({ x1: 46, z1: z, x2: 66, z2: z })),
  ...[16, 26, 34, 42].map((x) => ({ x1: x, z1: 10, x2: x, z2: 30 })),
]

// Palm trees along Palm Lane, against its fences.
export const PALMS = [
  [-15, 6.6], [-33.5, 6.6], [-15, -10.6], [-35, -10.6],
  [-58.6, 5], [-41.4, -8], [-58.6, -38], [-41.4, -40],
]

// Fountain Corner's fountain, Lantern Corner's big shade tree and the baobab
// in the garden at the end of Palm Lane.
export const FOUNTAIN = { x: 56, z: -26, r: 2.3 }
export const LANTERN_TREE = { x: 56, z: 20, seat: 2.1 }
export const BAOBAB = { x: -50, z: -44, seat: 2.4 }

// Street lamps along the walkways, between the stall rows.
export const LAMPS = [
  ...[-10, -2, 6, 14].flatMap((z) => [
    { x: -3.1, z },
    { x: 3.1, z },
  ]),
  ...[22, 30, 38].flatMap((x) => [
    { x, z: STREET_B.z - 3.1 },
    { x, z: STREET_B.z + 3.1 },
  ]),
  ...[-6, 2].flatMap((z) => [
    { x: 52.9, z },
    { x: 59.1, z },
  ]),
  ...[26, 34].flatMap((x) => [
    { x, z: 16.9 },
    { x, z: 23.1 },
  ]),
  { x: -24, z: -5.1 },
  { x: -24, z: 1.1 },
  ...[-20, -28].flatMap((z) => [
    { x: -53.1, z },
    { x: -46.9, z },
  ]),
]

// Each side of each paved street: a kerb, a grass verge with short lamps on
// it, and a sidewalk out to the stall fronts. These are the pieces along one
// side, cut short where they would run into a plaza or the hall.
export const VERGE = { kerb: 0.15, grass: 1.0, edge: 0.1, walk: 1.35 }
export const STREET_EDGES = PAVING.flatMap((p) => {
  const alongX = p.x2 - p.x1 > p.z2 - p.z1
  const [a0, a1] = alongX ? [p.x1, p.x2] : [p.z1, p.z2]
  const sides = alongX
    ? [{ c: p.z1, out: -1 }, { c: p.z2, out: 1 }]
    : [{ c: p.x1, out: -1 }, { c: p.x2, out: 1 }]
  return sides.flatMap(({ c, out }) => {
    const mid = c + out * (VERGE.kerb + VERGE.grass / 2)
    const at = (a) => (alongX ? { x: a, z: mid } : { x: mid, z: a })
    const blocked = (a) => {
      const q = at(a)
      if (Math.abs(q.x) < HALL.width / 2 + 0.6) return true // the hall, and the road to its gate
      return PLAZAS.some((pl) => Math.hypot(q.x - pl.x, q.z - pl.z) < pl.r + 0.4)
    }
    const runs = []
    let start = null
    for (let a = a0; a <= a1 + 1e-6; a += 0.25) {
      const free = !blocked(a)
      if (free && start === null) start = a
      if ((!free || a + 0.25 > a1 + 1e-6) && start !== null) {
        const end = free ? a : a - 0.25
        if (end - start > 1.5) runs.push({ alongX, c, out, a0: start, a1: end })
        start = null
      }
    }
    return runs
  })
})

// Short lamps standing round the fountain, the lantern tree and the baobab,
// set between the benches.
const PLAZA_BOLLARDS = [
  { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r + 1.7 },
  { x: LANTERN_TREE.x, z: LANTERN_TREE.z, r: LANTERN_TREE.seat + 1.5 },
  { x: BAOBAB.x, z: BAOBAB.z, r: BAOBAB.seat + 1.5 },
].flatMap((c) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.25
    return { x: c.x + Math.cos(a) * c.r, z: c.z + Math.sin(a) * c.r }
  }),
)

// Short lamps along the grass verges, about every five metres, kept clear of
// the tall street lamps.
const VERGE_BOLLARDS = STREET_EDGES.flatMap((e) => {
  const mid = e.c + e.out * (VERGE.kerb + VERGE.grass / 2)
  const list = []
  const n = Math.max(1, Math.round((e.a1 - e.a0) / 5))
  for (let i = 0; i <= n; i++) {
    const a = e.a0 + 0.6 + ((e.a1 - e.a0 - 1.2) * i) / n
    const q = e.alongX ? { x: a, z: mid } : { x: mid, z: a }
    if (LAMPS.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < 1.6)) continue
    list.push(q)
  }
  return list
})

export const BOLLARDS = [...PLAZA_BOLLARDS, ...VERGE_BOLLARDS]

// Round things the shopper can't walk through: { x, z, r } in metres.
export const OBSTACLES = [
  { x: SQUARE.x, z: SQUARE.z, r: SQUARE.seatRadius + 0.35 },
  ...UMBRELLAS.map((u) => ({ x: u.x, z: u.z, r: 1.05 })),
  { x: -4.1, z: 21.6, r: 0.75 }, // gate pillars
  { x: 4.1, z: 21.6, r: 0.75 },
  ...LAMPS.map((l) => ({ x: l.x, z: l.z, r: 0.3 })),
  ...BOLLARDS.map((b) => ({ x: b.x, z: b.z, r: 0.2 })),
  // arch pillars, either side of each opening
  ...ARCHES.flatMap((a) => [
    { x: a.x, z: a.z - a.half, r: 0.6 },
    { x: a.x, z: a.z + a.half, r: 0.6 },
  ]),
  { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r + 0.35 },
  { x: LANTERN_TREE.x, z: LANTERN_TREE.z, r: LANTERN_TREE.seat + 0.35 },
  { x: BAOBAB.x, z: BAOBAB.z, r: BAOBAB.seat + 0.35 },
  ...PALMS.map(([x, z]) => ({ x, z, r: 0.5 })),
]

// Fences as boxes the shopper can't walk into (the line plus a little room).
const FENCE = 0.55
export const WALLS = FENCES.map((f) => ({
  x1: Math.min(f.x1, f.x2) - FENCE,
  z1: Math.min(f.z1, f.z2) - FENCE,
  x2: Math.max(f.x1, f.x2) + FENCE,
  z2: Math.max(f.z1, f.z2) + FENCE,
}))

// The furthest the shopper can go, before the fences above are checked.
export const BOUNDS = {
  minX: Math.min(...AREAS.map((a) => a.x1)) + 0.8,
  maxX: Math.max(...AREAS.map((a) => a.x2)) - 0.8,
  minZ: Math.min(...AREAS.map((a) => a.z1)) + 0.8,
  maxZ: HALL.entranceZ - 0.6 + 8, // Lantern Street runs a little past the gate
}

// How far a point is outside the market (0 inside a street or the hall).
export function outsideDistance(x, z) {
  let best = Infinity
  for (const a of AREAS) {
    const dx = Math.max(a.x1 - x, 0, x - a.x2)
    const dz = Math.max(a.z1 - z, 0, z - a.z2)
    best = Math.min(best, Math.hypot(dx, dz))
  }
  return best
}

// Which way a stall faces (its front, towards the walkway), as an x, z direction.
export function facing(slot) {
  return { x: Math.sin(slot.rotationY), z: Math.cos(slot.rotationY) }
}

// Stall slots: fixed spots in the hall that sellers can book.
// "premium" slots sit by the entrance and along the main walkway.
const ROWS = [-14, -6, 2, 10] // z positions, far end to entrance
const HALL_SLOTS = ROWS.flatMap((z, row) =>
  ['left', 'right'].map((side) => ({
    id: `A${row + 1}-${side === 'left' ? 'L' : 'R'}`,
    hallId: HALL.id,
    side,
    x: side === 'left' ? -7 : 7,
    z,
    rotationY: side === 'left' ? Math.PI / 2 : -Math.PI / 2, // face the walkway
    tier: row >= 2 ? 'premium' : 'basic', // the two rows nearest the entrance
    street: 'main',
  })),
)

// A row of stalls facing each other across a straight stretch of street.
// along: 'x' when the street runs along x (stalls on its z sides), 'z' otherwise.
// "left" is the side with the smaller x or z.
function row(prefix, first, street, along, centre, offsets, positions) {
  return positions.flatMap((pos, i) =>
    ['left', 'right'].map((side) => {
      const sign = side === 'left' ? -1 : 1
      const across = centre + sign * offsets
      return {
        id: `${prefix}${first + i}-${side === 'left' ? 'L' : 'R'}`,
        hallId: HALL.id,
        side,
        x: along === 'x' ? pos : across,
        z: along === 'x' ? across : pos,
        // face the street's centre line
        rotationY: along === 'x' ? (side === 'left' ? 0 : Math.PI) : side === 'left' ? Math.PI / 2 : -Math.PI / 2,
        tier: 'basic',
        street,
      }
    }),
  )
}

// Second Street: four stalls a side. Lantern Street: three a side up the
// stretch from Fountain Corner, three a side along the way back to the gate.
// Palm Lane: two a side, then three a side down to Baobab Garden.
// All are free basic stalls for now.
const STREET_B_SLOTS = row('B', 1, STREET_B.id, 'x', STREET_B.z, 7, [18, 26, 34, 42])
const LANTERN_SLOTS = [
  ...row('D', 1, 'lantern-street', 'z', 56, 7, [-10, -2, 6]),
  ...row('D', 4, 'lantern-street', 'x', 20, 7, [38, 30, 22]),
]
const PALM_SLOTS = [
  ...row('C', 1, 'palm-lane', 'x', -2, 7, [-20, -28]),
  ...row('C', 3, 'palm-lane', 'z', -50, 7, [-16, -24, -32]),
]

export const SLOTS = [...HALL_SLOTS, ...STREET_B_SLOTS, ...LANTERN_SLOTS, ...PALM_SLOTS]

// Where a shopper stands to face a stall, a few steps out on the walkway,
// and which way they look (the camera's yaw).
export function standingSpot(slot, distance = 4) {
  const f = facing(slot)
  return { x: slot.x + f.x * distance, z: slot.z + f.z * distance, yaw: slot.rotationY }
}

// Billboards: big boards on posts, above the stalls. For now they show Ahiwa
// and OKIKE promotions; an admin changes them on the admin page. Each spot is
// fixed here; what it shows comes from the database (or BILLBOARDS below).
// rotationY turns the board's face, like a stall's front.
export const BILLBOARD_SPOTS = [
  { id: 'hall-west', name: 'Main hall, left side', x: -11.4, z: -10, rotationY: Math.PI / 2, width: 6, height: 3, y: 4.4 },
  { id: 'hall-east', name: 'Main hall, right side', x: 11.4, z: 6, rotationY: -Math.PI / 2, width: 6, height: 3, y: 4.4 },
  { id: 'street-north', name: 'Second Street, north side', x: 30, z: STREET_B.northZ + 0.6, rotationY: 0, width: 6, height: 3, y: 4.2 },
  { id: 'street-south', name: 'Second Street, south side', x: 22, z: STREET_B.southZ - 0.6, rotationY: Math.PI, width: 6, height: 3, y: 4.2 },
  { id: 'street-end', name: 'Fountain Corner, end of Second Street', x: 65.4, z: STREET_B.z, rotationY: -Math.PI / 2, width: 8, height: 4, y: 3.6 },
  { id: 'lantern-north', name: 'Lantern Street, north side', x: 34, z: 29.4, rotationY: Math.PI, width: 6, height: 3, y: 4.2 },
  // in the garden's back corner, turned to face up Palm Lane, clear of the baobab
  { id: 'palm-garden', name: 'Baobab Garden, end of Palm Lane', x: -56, z: -47.6, rotationY: 0.48, width: 8, height: 4, y: 3.4 },
]

// What the billboards show when the database can't be reached.
export const BILLBOARDS = [
  {
    id: 'hall-west',
    headline: 'Book a free stall',
    body: 'Sell on Ahiwa: your shop in the 3D market, orders on WhatsApp.',
    cta: 'Tap “Sell here” to start',
    link: '',
    color: '#9a3412',
  },
  {
    id: 'hall-east',
    headline: 'OKIKE Studio',
    body: 'Design, motion and software for African brands.',
    cta: 'studio.okikeenterprises.com',
    link: 'https://studio.okikeenterprises.com',
    color: '#1b1410',
  },
  {
    id: 'street-north',
    headline: 'Welcome to Second Street',
    body: 'New stalls, free while Ahiwa launches.',
    cta: 'Book one from “Sell here”',
    link: '',
    color: '#15803d',
  },
  {
    id: 'street-south',
    headline: 'Your brand here',
    body: 'Billboard spots in the market are coming soon.',
    cta: 'Ask Ahiwa about advertising',
    link: '',
    color: '#0369a1',
  },
  {
    id: 'street-end',
    headline: 'OKIKE Academy',
    body: 'Learn tech skills at your own pace.',
    cta: 'academy.okikeenterprises.com',
    link: 'https://academy.okikeenterprises.com',
    color: '#7c3aed',
  },
  {
    id: 'lantern-north',
    headline: 'Lantern Street',
    body: 'Walk the loop: more stalls round every corner.',
    cta: 'Free stalls while Ahiwa launches',
    link: '',
    color: '#9a3412',
  },
  {
    id: 'palm-garden',
    headline: 'Baobab Garden',
    body: 'Rest in the shade. Palm Lane stalls are free to book.',
    cta: 'Book one from “Sell here”',
    link: '',
    color: '#0f766e',
  },
]

export const CATEGORIES = [
  'Fashion',
  'Food & Drinks',
  'Art & Craft',
  'Electronics',
  'Beauty',
  'Books',
  'Home',
  'Services',
]

// Awning colours a seller can pick for their stall.
export const SHOP_COLORS = ['#c2410c', '#15803d', '#7c3aed', '#0369a1', '#be185d', '#a16207', '#0f766e', '#1e3a8a']

// Placeholder shops so the hall isn't empty on day one.
export const SEED_SHOPS = [
  {
    id: 'adaeze-fabrics',
    slotId: 'A3-L',
    name: "Adaeze's Fabrics",
    owner: 'Adaeze',
    category: 'Fashion',
    color: '#c2410c',
    tagline: 'Ankara, George and lace, cut to order.',
    currency: 'NGN',
    products: [
      { id: 'p1', name: 'Ankara print (6 yards)', price: 18000, description: 'Bright wax print cotton, enough for a gown or shirt and trousers.' },
      { id: 'p2', name: 'George wrapper', price: 65000, description: 'Heavy silk George for weddings and big days.' },
      { id: 'p3', name: 'Lace bundle', price: 42000, description: 'Swiss-style voile lace, 5 yards.' },
    ],
  },
  {
    id: 'mama-ekaette-kitchen',
    slotId: 'A3-R',
    name: 'Mama Ekaette Kitchen',
    owner: 'Ekaette',
    category: 'Food & Drinks',
    color: '#15803d',
    tagline: 'Afang, edikang ikong and fresh palm wine.',
    currency: 'NGN',
    products: [
      { id: 'p1', name: 'Afang soup (2 litres)', price: 9500, description: 'Cooked fresh with periwinkle and assorted meat.' },
      { id: 'p2', name: 'Edikang ikong (2 litres)', price: 11000, description: 'Ugu and waterleaf soup, rich and thick.' },
      { id: 'p3', name: 'Palm wine (1 litre)', price: 2500, description: 'Fresh tapped this morning.' },
    ],
  },
  {
    id: 'uli-art-house',
    slotId: 'A2-L',
    name: 'Uli Art House',
    owner: 'Chidi',
    category: 'Art & Craft',
    color: '#7c3aed',
    tagline: 'Paintings and carvings inspired by uli and nsibidi.',
    currency: 'NGN',
    products: [
      { id: 'p1', name: 'Uli canvas print', price: 25000, description: 'Uli line art printed on canvas, 60 by 40 cm.' },
      { id: 'p2', name: 'Carved wooden mask', price: 38000, description: 'Hand carved from hardwood.' },
    ],
  },
  {
    id: 'gadget-corner',
    slotId: 'A4-R',
    name: 'Gadget Corner',
    owner: 'Tunde',
    category: 'Electronics',
    color: '#0369a1',
    tagline: 'Phones, chargers and accessories.',
    currency: 'NGN',
    products: [
      { id: 'p1', name: 'Fast charger 30W', price: 8500, description: 'USB-C fast charger for phones.' },
      { id: 'p2', name: 'Wireless earbuds', price: 22000, description: 'Bluetooth earbuds with charging case.' },
      { id: 'p3', name: 'Power bank 20,000 mAh', price: 19500, description: 'Charges a phone about four times. Good for NEPA days.' },
    ],
  },
  {
    id: 'shea-glow',
    slotId: 'A1-R',
    name: 'Shea Glow',
    owner: 'Amina',
    category: 'Beauty',
    color: '#be185d',
    tagline: 'Raw shea butter and black soap, handmade.',
    currency: 'NGN',
    products: [
      { id: 'p1', name: 'Raw shea butter (500g)', price: 4500, description: 'Unrefined shea butter for skin and hair.' },
      { id: 'p2', name: 'African black soap', price: 2000, description: 'Handmade ose dudu.' },
    ],
  },
]
