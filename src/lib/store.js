// Tiny data layer for the starter.
//
// Right now bookings are kept in the browser (localStorage) so the
// project runs with no server and no accounts. Every page talks to the
// market only through the functions below, so swapping this file for a
// real backend later (for example a free Supabase project) won't touch
// the 3D scene or the pages.

import { SEED_SHOPS, SLOTS } from '../data/market.js'

const KEY = 'ahiwa.bookings.v1'

function readBookings() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? []
  } catch {
    return []
  }
}

function writeBookings(list) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function getShops() {
  return [...SEED_SHOPS, ...readBookings()]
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

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40)
}

// Books a free basic stall. Premium (paid) stalls are not bookable yet.
export function bookStall({ slotId, name, owner, category, tagline, color }) {
  const slot = getSlots().find((s) => s.id === slotId)
  if (!slot) throw new Error('That stall does not exist.')
  if (slot.shop) throw new Error('That stall has just been taken. Pick another one.')
  if (slot.tier !== 'basic') throw new Error('Premium stalls open later.')

  const base = slugify(name) || 'shop'
  const taken = new Set(getShops().map((s) => s.id))
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`

  const shop = {
    id,
    slotId,
    name: name.trim(),
    owner: owner.trim(),
    category,
    color,
    tagline: tagline.trim(),
    currency: 'NGN',
    products: [],
    createdAt: new Date().toISOString(),
  }
  writeBookings([...readBookings(), shop])
  return shop
}

export function formatPrice(amount, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}
