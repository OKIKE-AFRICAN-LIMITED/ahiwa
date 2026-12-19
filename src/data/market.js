// Layout of the market and the placeholder shops that fill it.
// Everything here is sample data. When a backend is added, the shops
// come from the database instead (see src/lib/store.js).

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

// Round things the shopper can't walk through: { x, z, r } in metres.
export const OBSTACLES = [
  { x: SQUARE.x, z: SQUARE.z, r: SQUARE.seatRadius + 0.35 },
  ...UMBRELLAS.map((u) => ({ x: u.x, z: u.z, r: 1.05 })),
  { x: -4.1, z: 21.6, r: 0.75 }, // gate pillars
  { x: 4.1, z: 21.6, r: 0.75 },
]

// Stall slots: fixed spots in the hall that sellers can book.
// "premium" slots sit by the entrance and along the main walkway.
const ROWS = [-14, -6, 2, 10] // z positions, far end to entrance
export const SLOTS = ROWS.flatMap((z, row) =>
  ['left', 'right'].map((side) => ({
    id: `A${row + 1}-${side === 'left' ? 'L' : 'R'}`,
    hallId: HALL.id,
    side,
    x: side === 'left' ? -7 : 7,
    z,
    rotationY: side === 'left' ? Math.PI / 2 : -Math.PI / 2, // face the walkway
    tier: row >= 2 ? 'premium' : 'basic', // the two rows nearest the entrance
  })),
)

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
