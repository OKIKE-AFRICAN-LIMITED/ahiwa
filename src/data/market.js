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
// opening in the hall's east fence, with stalls on both sides.
export const STREET_B = {
  id: 'second-street',
  name: 'Second Street',
  z: -26, // centre line, level with the square
  startX: HALL.width / 2, // the hall's east fence, where the opening is
  endX: 47, // the street's far wall
  northZ: -36, // fences either side, in line with the hall's back wall
  southZ: -16,
  openingHalf: 3, // the opening in the hall fence runs 3 m either side of the centre line
}

// Street lamps along both walkways, between the stall rows.
export const LAMPS = [
  ...[-10, -2, 6, 14].flatMap((z) => [
    { x: -3.1, z, ry: -Math.PI / 2 },
    { x: 3.1, z, ry: Math.PI / 2 },
  ]),
  ...[22, 30, 38].flatMap((x) => [
    { x, z: STREET_B.z - 3.1, ry: Math.PI },
    { x, z: STREET_B.z + 3.1, ry: 0 },
  ]),
]

// Round things the shopper can't walk through: { x, z, r } in metres.
export const OBSTACLES = [
  { x: SQUARE.x, z: SQUARE.z, r: SQUARE.seatRadius + 0.35 },
  ...UMBRELLAS.map((u) => ({ x: u.x, z: u.z, r: 1.05 })),
  { x: -4.1, z: 21.6, r: 0.75 }, // gate pillars
  { x: 4.1, z: 21.6, r: 0.75 },
  ...LAMPS.map((l) => ({ x: l.x, z: l.z, r: 0.3 })),
  // pillars of Second Street's arch, either side of the opening
  { x: STREET_B.startX, z: STREET_B.z - STREET_B.openingHalf - 0.2, r: 0.6 },
  { x: STREET_B.startX, z: STREET_B.z + STREET_B.openingHalf + 0.2, r: 0.6 },
]

// Fences the shopper can't walk through, as boxes: { x1, z1, x2, z2 }.
// The hall's east fence has a gap where Second Street opens off the square.
const FENCE = 0.55 // half the fence's thickness plus a little room for the shopper
const HX = HALL.width / 2
export const WALLS = [
  { x1: -HX - FENCE, z1: HALL.backZ, x2: -HX + FENCE, z2: HALL.entranceZ }, // west fence
  { x1: -HX, z1: HALL.backZ - FENCE, x2: HX, z2: HALL.backZ + FENCE }, // back fence
  { x1: HX - FENCE, z1: HALL.backZ, x2: HX + FENCE, z2: STREET_B.z - STREET_B.openingHalf }, // east fence, behind the opening
  { x1: HX - FENCE, z1: STREET_B.z + STREET_B.openingHalf, x2: HX + FENCE, z2: HALL.entranceZ }, // east fence, in front
  { x1: HX, z1: STREET_B.northZ - FENCE, x2: STREET_B.endX, z2: STREET_B.northZ + FENCE }, // Second Street, north fence
  { x1: HX, z1: STREET_B.southZ - FENCE, x2: STREET_B.endX, z2: STREET_B.southZ + FENCE }, // Second Street, south fence
  { x1: STREET_B.endX - FENCE, z1: STREET_B.northZ, x2: STREET_B.endX + FENCE, z2: STREET_B.southZ }, // its far wall
]

// The furthest the shopper can go, before the fences above are checked.
export const BOUNDS = {
  minX: -HX + 0.8,
  maxX: STREET_B.endX - 0.8,
  minZ: HALL.backZ + 0.8,
  maxZ: HALL.entranceZ - 0.6,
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

// Second Street: four stalls a side, all free basic stalls for now.
// "left" is the north side (facing south, onto the street), "right" the south side.
const STREET_B_COLUMNS = [18, 26, 34, 42] // x positions, from the square outwards
const STREET_B_SLOTS = STREET_B_COLUMNS.flatMap((x, col) =>
  ['left', 'right'].map((side) => ({
    id: `B${col + 1}-${side === 'left' ? 'L' : 'R'}`,
    hallId: HALL.id,
    side,
    x,
    z: side === 'left' ? STREET_B.z - 7 : STREET_B.z + 7,
    rotationY: side === 'left' ? 0 : Math.PI,
    tier: 'basic',
    street: STREET_B.id,
  })),
)

export const SLOTS = [...HALL_SLOTS, ...STREET_B_SLOTS]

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
  { id: 'hall-west', x: -HX + 0.6, z: -2, rotationY: Math.PI / 2, width: 6, height: 3, y: 4.4 },
  { id: 'hall-east', x: HX - 0.6, z: 6, rotationY: -Math.PI / 2, width: 6, height: 3, y: 4.4 },
  { id: 'street-north', x: 30, z: STREET_B.northZ + 0.6, rotationY: 0, width: 6, height: 3, y: 4.2 },
  { id: 'street-south', x: 22, z: STREET_B.southZ - 0.6, rotationY: Math.PI, width: 6, height: 3, y: 4.2 },
  { id: 'street-end', x: STREET_B.endX - 0.6, z: STREET_B.z, rotationY: -Math.PI / 2, width: 8, height: 4, y: 3.6 },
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
