// The market's data layer.
//
// Everything is saved in the browser (localStorage) for now, so Ahiwa runs
// with no server, no accounts and no cost. Every page and the 3D scene talk
// to the market only through the functions in this file, so moving to a real
// backend later (for example a free Supabase project, see supabase/migrations/20261218153000_init.sql)
// means rewriting this file, not the pages.
//
// Shapes (they match the tables in supabase/migrations/20261218153000_init.sql):
//   seller  { id, name, phone, email, createdAt }
//   shop    { id, sellerId, slotId, name, owner, category, color, tagline,
//             whatsapp, currency, products: [product], createdAt }
//   product { id, name, price, description, image }

import { SEED_SHOPS, SLOTS } from '../data/market.js'

const SELLER_KEY = 'ahiwa.seller.v1'
const SHOPS_KEY = 'ahiwa.shops.v2'
const LEGACY_KEY = 'ahiwa.bookings.v1' // the first starter saved bookings here

// ---------- change notifications (used by useMarket in useMarket.js) ----------

let version = 0
const listeners = new Set()

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getVersion() {
  return version
}

function changed() {
  version++
  listeners.forEach((fn) => fn())
}

// Another tab on the same device changed something.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === SHOPS_KEY || e.key === SELLER_KEY) changed()
  })
}

// ---------- low-level storage ----------

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    if (err?.name === 'QuotaExceededError' || err?.code === 22) {
      throw new Error('This phone is out of space for Ahiwa. Try a smaller photo or remove an old product.')
    }
    throw err
  }
  changed()
}

function readOwnShops() {
  const shops = read(SHOPS_KEY, null)
  if (shops) return shops
  // Carry over stalls booked with the first starter.
  const legacy = read(LEGACY_KEY, [])
  return legacy.map((s) => ({ sellerId: null, whatsapp: '', ...s }))
}

function writeOwnShops(list) {
  write(SHOPS_KEY, list)
}

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40)
}

// ---------- sellers ----------

export function getSeller() {
  return read(SELLER_KEY, null)
}

export function signUpSeller({ name, phone, email }) {
  const cleanName = (name ?? '').trim()
  if (!cleanName) throw new Error('Please add your name.')
  const whatsapp = normalizePhone(phone)
  if (!whatsapp) throw new Error('Please add a WhatsApp number buyers can reach, for example 0803 123 4567.')
  const seller = {
    id: newId('seller'),
    name: cleanName,
    phone: whatsapp,
    email: (email ?? '').trim(),
    createdAt: new Date().toISOString(),
  }
  write(SELLER_KEY, seller)
  return seller
}

export function updateSeller(patch) {
  const seller = getSeller()
  if (!seller) throw new Error('Sign up as a seller first.')
  const next = { ...seller }
  if (patch.name !== undefined) {
    if (!patch.name.trim()) throw new Error('Please add your name.')
    next.name = patch.name.trim()
  }
  if (patch.phone !== undefined) {
    const phone = normalizePhone(patch.phone)
    if (!phone) throw new Error('That WhatsApp number doesn’t look right.')
    next.phone = phone
  }
  if (patch.email !== undefined) next.email = patch.email.trim()
  write(SELLER_KEY, next)
  return next
}

// ---------- shops and stalls ----------

export function getShops() {
  return [...SEED_SHOPS.map((s) => ({ ...s, sample: true })), ...readOwnShops()]
}

export function getShop(shopId) {
  return getShops().find((s) => s.id === shopId) ?? null
}

export function getSlots() {
  const shops = getShops()
  return SLOTS.map((slot) => ({
    ...slot,
    shop: shops.find((s) => s.slotId === slot.id) ?? null,
  }))
}

// Shops this device's seller can manage (stalls booked before seller sign-up count too).
export function getMyShops() {
  const seller = getSeller()
  if (!seller) return []
  return readOwnShops().filter((s) => s.sellerId === seller.id || s.sellerId == null)
}

export function canManage(shop) {
  if (!shop) return false
  return getMyShops().some((s) => s.id === shop.id)
}

// Books a free basic stall for the signed-up seller. Premium (paid) stalls are not bookable yet.
export function bookStall({ slotId, name, category, tagline, color, whatsapp }) {
  const seller = getSeller()
  if (!seller) throw new Error('Sign up as a seller first.')
  const slot = getSlots().find((s) => s.id === slotId)
  if (!slot) throw new Error('That stall does not exist.')
  if (slot.shop) throw new Error('That stall has just been taken. Pick another one.')
  if (slot.tier !== 'basic') throw new Error('Premium stalls open later.')
  const cleanName = (name ?? '').trim()
  if (!cleanName) throw new Error('Please name your shop.')
  const phone = (whatsapp ?? '').trim() ? normalizePhone(whatsapp) : seller.phone
  if (!phone) throw new Error('That WhatsApp number doesn’t look right.')

  const base = slugify(cleanName) || 'shop'
  const taken = new Set(getShops().map((s) => s.id))
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`

  const shop = {
    id,
    sellerId: seller.id,
    slotId,
    name: cleanName.slice(0, 40),
    owner: seller.name,
    category,
    color,
    tagline: (tagline ?? '').trim().slice(0, 80),
    whatsapp: phone,
    currency: 'NGN',
    products: [],
    createdAt: new Date().toISOString(),
  }
  writeOwnShops([...readOwnShops(), shop])
  return shop
}

function editOwnShop(shopId, fn) {
  const seller = getSeller()
  if (!seller) throw new Error('Sign up as a seller first.')
  const list = readOwnShops()
  const i = list.findIndex((s) => s.id === shopId)
  if (i < 0 || (list[i].sellerId && list[i].sellerId !== seller.id)) {
    throw new Error('You can only change your own shop.')
  }
  const next = fn({ ...list[i], sellerId: seller.id })
  list[i] = next
  writeOwnShops(list)
  return next
}

export function updateShop(shopId, patch) {
  return editOwnShop(shopId, (shop) => {
    const next = { ...shop }
    if (patch.name !== undefined) {
      if (!patch.name.trim()) throw new Error('Please name your shop.')
      next.name = patch.name.trim().slice(0, 40)
    }
    if (patch.tagline !== undefined) next.tagline = patch.tagline.trim().slice(0, 80)
    if (patch.category !== undefined) next.category = patch.category
    if (patch.color !== undefined) next.color = patch.color
    if (patch.whatsapp !== undefined) {
      const phone = patch.whatsapp.trim() ? normalizePhone(patch.whatsapp) : ''
      if (patch.whatsapp.trim() && !phone) throw new Error('That WhatsApp number doesn’t look right.')
      next.whatsapp = phone
    }
    return next
  })
}

function cleanProduct(input) {
  const name = String(input.name ?? '').trim()
  if (!name) throw new Error('Please name the product.')
  const price = Math.round(Number(String(input.price ?? '').replace(/[^0-9.]/g, '')))
  if (!Number.isFinite(price) || price <= 0) throw new Error('Please add a price in naira, for example 5000.')
  return {
    name: name.slice(0, 60),
    price,
    description: String(input.description ?? '').trim().slice(0, 300),
    image: input.image || '',
  }
}

export function addProduct(shopId, input) {
  const product = { id: newId('p'), ...cleanProduct(input) }
  editOwnShop(shopId, (shop) => ({ ...shop, products: [...shop.products, product] }))
  return product
}

export function updateProduct(shopId, productId, input) {
  let updated = null
  editOwnShop(shopId, (shop) => ({
    ...shop,
    products: shop.products.map((p) => {
      if (p.id !== productId) return p
      updated = { ...p, ...cleanProduct({ ...p, ...input }) }
      return updated
    }),
  }))
  return updated
}

export function removeProduct(shopId, productId) {
  editOwnShop(shopId, (shop) => ({ ...shop, products: shop.products.filter((p) => p.id !== productId) }))
}

// ---------- search ----------

function words(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function scoreText(haystack, terms) {
  const hay = words(haystack)
  let score = 0
  for (const t of terms) {
    if (hay.some((w) => w === t)) score += 3
    else if (hay.some((w) => w.startsWith(t))) score += 2
    else if (hay.some((w) => w.includes(t))) score += 1
    else return 0
  }
  return score
}

// Finds shops and products by name, category, tagline or description.
// Returns [{ type: 'shop' | 'product', shop, product?, score }], best first.
export function searchMarket(query, category = '') {
  const terms = words(query ?? '')
  const shops = getShops().filter((s) => !category || s.category === category)
  if (terms.length === 0) return shops.map((shop) => ({ type: 'shop', shop, score: 0 }))

  const results = []
  for (const shop of shops) {
    const shopScore = scoreText(`${shop.name} ${shop.category} ${shop.tagline} ${shop.owner}`, terms)
    if (shopScore) results.push({ type: 'shop', shop, score: shopScore + 1 })
    for (const product of shop.products) {
      const s = scoreText(`${product.name} ${product.description ?? ''} ${shop.category}`, terms)
      if (s) results.push({ type: 'product', shop, product, score: s })
    }
  }
  return results.sort((a, b) => b.score - a.score)
}

// ---------- WhatsApp and money ----------

// Turns what a seller types into the digits WhatsApp wants (country code, no +).
// A Nigerian number written the local way (0803 123 4567) becomes 2348031234567.
export function normalizePhone(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return ''
  let digits = raw.replace(/[^0-9]/g, '')
  if (raw.startsWith('00')) digits = digits.slice(2)
  else if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('0')) digits = `234${digits.slice(1)}`
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) return ''
  return digits
}

export function formatPhone(digits) {
  return digits ? `+${digits}` : ''
}

export function whatsappLink(digits, message) {
  if (!digits) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function orderMessage(shop, product) {
  const hello = `Hello ${shop.owner}, I found ${shop.name} on Ahiwa.`
  if (!product) return `${hello} I'd like to ask about your goods.`
  return `${hello} I'd like to order "${product.name}" (${formatPrice(product.price, shop.currency)}). Is it available?`
}

export function formatPrice(amount, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}
