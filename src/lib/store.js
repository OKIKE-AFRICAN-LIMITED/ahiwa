// The market's data layer.
//
// With the shared database (Supabase, see src/lib/backend.js) the market's
// stalls, shops and products come from there, and sellers sign in with their
// email so their shop shows for everyone, on any phone. If the database can't
// be reached, the market falls back to the sample shops plus anything saved
// on this device, so the site still works.
//
// Every page and the 3D scene talk to the market only through this file.
// Reads are instant (from memory); changes return a promise.
//
// Shapes:
//   seller  { id, name, phone, email }
//   shop    { id, ownerId, slotId, name, owner, category, color, tagline,
//             whatsapp, currency, sample, products: [product] }
//   product { id, name, price, description, image, imagePath }

import { BILLBOARDS, SEED_SHOPS, SLOTS } from '../data/market.js'
import { HAS_BACKEND, PHOTO_BUCKET, loadClient } from './backend.js'

let supabase = null // set once the database library has loaded

const SELLER_KEY = 'ahiwa.seller.v1'
const SHOPS_KEY = 'ahiwa.shops.v2'
const LEGACY_KEY = 'ahiwa.bookings.v1' // the first starter saved bookings here
const PENDING_KEY = 'ahiwa.pendingSeller.v1' // name and number typed on the sign-up form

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

// ---------- low-level storage on this device ----------

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value, notify = true) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    if (err?.name === 'QuotaExceededError' || err?.code === 22) {
      throw new Error('This phone is out of space for Ahiwa. Try a smaller photo or remove an old product.')
    }
    throw err
  }
  if (notify) changed()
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

// ---------- the shared database ----------

// remote: 'loading' until the first read, then 'on'; 'off' when there is no
// database or it couldn't be reached.
const db = {
  status: HAS_BACKEND ? 'loading' : 'off',
  stalls: new Map(), // id -> { tier, bookable }
  shops: [],
  billboards: null, // from the database, once it answers
  session: null,
  profile: null,
  error: '',
  // True after opening a "set a new password" email link, until the new password is saved.
  recovery: typeof window !== 'undefined' && /type=recovery/.test(window.location?.hash ?? ''),
}

function remote() {
  return db.status === 'on'
}

export function getBackendStatus() {
  return db.status
}

// Businesses' billboard designs (a private bucket: see the billboard requests migration).
const DESIGN_BUCKET = 'billboard-designs'

function photoUrl(path) {
  if (!path) return ''
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
}

function mapShop(row) {
  const products = [...(row.products ?? [])]
    .filter((p) => p.is_available !== false)
    .sort((a, b) => a.sort_order - b.sort_order || String(a.created_at).localeCompare(String(b.created_at)))
    .map((p) => {
      const img = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]
      return {
        id: p.id,
        name: p.name,
        price: p.price,
        description: p.description ?? '',
        image: img ? photoUrl(img.storage_path) : '',
        imagePath: img?.storage_path ?? '',
      }
    })
  return {
    id: row.id,
    ownerId: row.owner_id,
    slotId: row.stall_id,
    name: row.name,
    owner: row.owner_name,
    category: row.category,
    color: row.color,
    tagline: row.tagline ?? '',
    whatsapp: row.whatsapp ?? '',
    currency: row.currency ?? 'NGN',
    sample: row.is_sample,
    products,
  }
}

function mapBillboard(row) {
  return {
    id: row.id,
    headline: row.headline,
    body: row.body,
    cta: row.cta,
    link: row.link ?? '',
    color: row.color,
    // a picture shipped with the site (public/billboards) or one an admin uploaded
    imageUrl: row.image_path ? (row.image_path.startsWith('/billboards/') ? row.image_path : photoUrl(row.image_path)) : '',
  }
}

// Businesses' approved designs that are on today, by board: { imageUrl, link }.
// Designs sit in a private bucket; the database lets anyone open approved ones
// through short-lived links.
async function billboardAdsNow() {
  const out = new Map()
  const { data, error } = await supabase.rpc('billboard_ads_now')
  if (error || !data?.length) return out
  const signed = await supabase.storage.from(DESIGN_BUCKET).createSignedUrls(
    data.map((a) => a.image_path),
    6 * 60 * 60,
  )
  if (signed.error) return out
  data.forEach((a, i) => {
    const url = signed.data?.[i]?.signedUrl
    if (url) out.set(a.spot_id, { imageUrl: url, link: a.link ?? '', ad: true })
  })
  return out
}

async function loadMarket() {
  // Billboards are extras: if they can't be read, the built-in ones show.
  supabase
    .from('billboards')
    .select('id, headline, body, cta, link, image_path, color, is_on, sort_order')
    .order('sort_order')
    .then(async ({ data, error }) => {
      db.billboards = error || !data ? BILLBOARDS : data.filter((b) => b.is_on).map(mapBillboard)
      changed()
      if (!error && data) {
        const ads = await billboardAdsNow()
        if (ads.size) {
          db.billboards = db.billboards.map((b) => (ads.has(b.id) ? { ...b, ...ads.get(b.id) } : b))
          changed()
        }
      }
    })
  const [stalls, shops] = await Promise.all([
    supabase.from('stalls').select('id, tier, is_bookable'),
    supabase
      .from('shops')
      .select(
        'id, owner_id, owner_name, stall_id, name, category, color, tagline, whatsapp, currency, is_sample, status, ' +
          'products(id, name, price, description, is_available, sort_order, created_at, product_images(storage_path, sort_order))',
      )
      .order('created_at'),
  ])
  if (stalls.error) throw stalls.error
  if (shops.error) throw shops.error
  db.stalls = new Map(stalls.data.map((s) => [s.id, { tier: s.tier, bookable: s.is_bookable }]))
  db.shops = shops.data.filter((s) => s.status === 'active' || s.owner_id === db.session?.user?.id).map(mapShop)
}

async function loadProfile() {
  const uid = db.session?.user?.id
  if (!uid) {
    db.profile = null
    return
  }
  const { data, error } = await supabase.from('profiles').select('id, display_name, phone, role').eq('id', uid).maybeSingle()
  if (error) throw error
  db.profile = data
  // Finish a sign-up: save the name and number typed on the sign-up form. They're
  // kept on this phone and with the account, so confirming the email on another
  // phone or in the mail app's browser still works.
  const meta = db.session?.user?.user_metadata ?? {}
  const pending = read(PENDING_KEY, null) ?? (meta.phone ? { name: meta.name ?? '', phone: meta.phone } : null)
  if (pending && (!data || data.role === 'shopper')) {
    const { error: err } = await supabase.rpc('become_seller', { p_name: pending.name, p_phone: pending.phone })
    if (!err) {
      write(PENDING_KEY, null, false)
      const again = await supabase.from('profiles').select('id, display_name, phone, role').eq('id', uid).maybeSingle()
      db.profile = again.data
    } else {
      db.error = friendly(err)
    }
  } else if (pending) {
    write(PENDING_KEY, null, false)
  }
}

let started = false
export function startBackend() {
  if (started || !HAS_BACKEND) return
  started = true
  connect()
}

async function connect() {
  try {
    supabase = await loadClient()
  } catch (err) {
    console.warn('Ahiwa: the market database could not be loaded, showing samples only.', err)
    db.status = 'off'
    changed()
    return
  }
  supabase.auth.onAuthStateChange((event, session) => {
    const before = db.session?.user?.id
    db.session = session
    if (event === 'PASSWORD_RECOVERY') db.recovery = true
    if (event === 'SIGNED_OUT') db.recovery = false
    if (event === 'INITIAL_SESSION') return // handled below
    if (session?.user?.id !== before) {
      // run outside the auth callback, as Supabase recommends
      setTimeout(() => {
        loadProfile()
          .catch((err) => (db.error = friendly(err)))
          .then(loadMarket)
          .catch(() => {})
          .finally(changed)
      }, 0)
    } else changed()
  })
  try {
    const { data } = await supabase.auth.getSession()
    db.session = data.session
    await loadMarket()
    db.status = 'on'
    await loadProfile().catch((err) => (db.error = friendly(err)))
  } catch (err) {
    console.warn('Ahiwa: the market database could not be reached, showing samples only.', err)
    db.status = 'off'
  }
  changed()
}

async function refresh() {
  await loadMarket()
  changed()
}

// Turns database errors into sentences a seller can act on.
function friendly(err) {
  const msg = err?.message ?? String(err)
  if (/rate limit|too many/i.test(msg)) return 'Too many emails were sent just now. Please wait a few minutes and try again.'
  if (/invalid login credentials/i.test(msg)) {
    return 'That email and password don’t match. If you used to sign in with an email link, tap “Forgot password” to set a password.'
  }
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first: open the link we emailed you, then sign in.'
  if (/already registered|already been registered|already exists/i.test(msg)) {
    return 'There’s already an account with that email. Sign in instead, or tap “Forgot password”.'
  }
  if (/password should be|password is too short|weak password/i.test(msg)) return 'Please use a password of at least 8 characters.'
  if (/same password|different from the old/i.test(msg)) return 'That’s already your password. Pick a new one.'
  if (/Token has expired|invalid/i.test(msg) && /otp|token/i.test(msg)) return 'That code didn’t work. It may have expired, so ask for a new email.'
  if (/fetch|network/i.test(msg)) return 'Ahiwa couldn’t reach the market just now. Check your connection and try again.'
  if (/violates check constraint.*phone|whatsapp/i.test(msg)) return 'That WhatsApp number doesn’t look right.'
  if (/row-level security|permission denied/i.test(msg)) return 'You can only change your own shop. Try signing in again.'
  return msg.replace(/^.*?exception:\s*/i, '')
}

function fail(err) {
  throw new Error(friendly(err))
}

// ---------- sign-in (shared database only) ----------

// What the pages need to know about who is using the site.
export function getAuth() {
  return {
    remote: db.status !== 'off',
    ready: db.status !== 'loading',
    signedIn: !!db.session,
    email: db.session?.user?.email ?? '',
    error: db.error,
    // Opened a "set a new password" link: ask for the new password now.
    recovery: !!db.session && db.recovery,
    // An account from before passwords (email links only) that hasn't set one yet.
    needsPassword: !!db.session && !db.session.user?.user_metadata?.has_password && signInMethod() !== 'password',
  }
}

// How this session was signed in ('password', 'otp', 'magiclink', 'recovery'...).
function signInMethod() {
  try {
    const payload = JSON.parse(atob(db.session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.amr?.[0]?.method ?? ''
  } catch {
    return ''
  }
}

export function clearAuthError() {
  db.error = ''
  changed()
}

const MIN_PASSWORD = 8

function cleanEmail(email) {
  const clean = (email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error('Please add a working email address.')
  return clean
}

function checkPassword(password) {
  if ((password ?? '').length < MIN_PASSWORD) throw new Error(`Please use a password of at least ${MIN_PASSWORD} characters.`)
}

// New seller: email, password, name and WhatsApp number. Ahiwa emails a link
// to confirm the address once; after that the seller signs in with the password.
// Returns { confirmEmail: true } when that email has been sent.
export async function signUpWithPassword({ name, phone, email, password }) {
  const address = cleanEmail(email)
  const cleanName = (name ?? '').trim()
  if (!cleanName) throw new Error('Please add your name.')
  const whatsapp = normalizePhone(phone)
  if (!whatsapp) throw new Error('Please add a WhatsApp number buyers can reach, for example 0803 123 4567.')
  checkPassword(password)
  write(PENDING_KEY, { name: cleanName.slice(0, 40), phone: whatsapp }, false)
  const { data, error } = await supabase.auth.signUp({
    email: address,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/sell`,
      data: { name: cleanName.slice(0, 40), phone: whatsapp, has_password: true },
    },
  })
  if (error) fail(error)
  // Supabase answers an email that already has an account with an empty user,
  // so nobody can test which emails are registered. Say so gently.
  if (data.user && data.user.identities?.length === 0) {
    throw new Error('There’s already an account with that email. Sign in instead, or tap “Forgot password”.')
  }
  return { confirmEmail: !data.session }
}

export async function signInWithPassword(email, password) {
  const address = cleanEmail(email)
  if (!password) throw new Error('Please type your password.')
  const { error } = await supabase.auth.signInWithPassword({ email: address, password })
  if (error) fail(error)
}

// Sends the confirm-your-email link again after sign-up.
export async function resendConfirmEmail(email) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail(email),
    options: { emailRedirectTo: `${window.location.origin}/sell` },
  })
  if (error) fail(error)
}

// "Forgot password": emails a link that opens the seller page, ready for a new password.
// Also how sellers who signed up with email links set their first password.
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail(email), {
    redirectTo: `${window.location.origin}/sell`,
  })
  if (error) fail(error)
}

// Sets or changes the signed-in seller's password.
export async function setPassword(password) {
  checkPassword(password)
  const { data, error } = await supabase.auth.updateUser({ password, data: { has_password: true } })
  if (error) fail(error)
  if (data?.user && db.session) db.session = { ...db.session, user: data.user }
  db.recovery = false
  changed()
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut()
  db.session = null
  db.profile = null
  db.recovery = false
  changed()
}

// ---------- admins (see src/lib/admin.js and the admin page) ----------

// True when the signed-in person is an Ahiwa admin. The database checks this
// again on every admin read and change, so the page can't be tricked.
export function isAdmin() {
  return remote() && !!db.session && db.profile?.role === 'admin'
}

// The database client, for the admin page only. Null until it has loaded.
export function getClient() {
  return remote() ? supabase : null
}

// Reloads stalls and shops after an admin changes them.
export async function reloadMarket() {
  if (remote()) await refresh()
}

// Database errors as plain sentences, shared with the admin page.
export function friendlyError(err) {
  return friendly(err)
}

// ---------- sellers ----------

export function getSeller() {
  if (db.status === 'off') return read(SELLER_KEY, null)
  const p = db.profile
  if (!db.session || !p || (p.role !== 'seller' && p.role !== 'admin')) return null
  return { id: p.id, name: p.display_name, phone: p.phone ?? '', email: db.session.user.email ?? '' }
}

// Signed in but not yet a seller: save the name and number.
export async function becomeSeller({ name, phone }) {
  const cleanName = (name ?? '').trim()
  if (!cleanName) throw new Error('Please add your name.')
  const whatsapp = normalizePhone(phone)
  if (!whatsapp) throw new Error('Please add a WhatsApp number buyers can reach, for example 0803 123 4567.')
  const { error } = await supabase.rpc('become_seller', { p_name: cleanName.slice(0, 40), p_phone: whatsapp })
  if (error) fail(error)
  await loadProfile()
  changed()
}

// This-device sign-up, used only when the database can't be reached.
export async function signUpSeller({ name, phone, email }) {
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

export async function updateSeller(patch) {
  if (remote()) {
    const seller = getSeller()
    if (!seller) throw new Error('Please sign in first.')
    return becomeSeller({ name: patch.name ?? seller.name, phone: patch.phone ?? seller.phone })
  }
  const seller = read(SELLER_KEY, null)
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
  if (remote()) return db.shops
  // Before the database answers (and if it never does): the samples, plus
  // shops saved on this device when there is no database.
  const own = db.status === 'off' ? readOwnShops() : []
  return [...SEED_SHOPS.map((s) => ({ ...s, sample: true })), ...own]
}

// What the billboards in the 3D market show right now.
// (Nothing until the database answers, so a board an admin switched off
// never flashes up; the built-in ones if the database can't be reached.)
export function getBillboards() {
  if (db.billboards) return db.billboards
  return db.status === 'off' ? BILLBOARDS : []
}

export function getShop(shopId) {
  return getShops().find((s) => s.id === shopId) ?? null
}

export function getSlots() {
  const shops = getShops()
  return SLOTS.map((slot) => {
    const row = db.stalls.get(slot.id)
    const tier = row?.tier ?? slot.tier
    return {
      ...slot,
      tier,
      bookable: row ? row.bookable && tier === 'basic' : tier === 'basic',
      shop: shops.find((s) => s.slotId === slot.id) ?? null,
    }
  })
}

// Shops the signed-in seller (or this device's seller) can manage.
export function getMyShops() {
  if (remote()) {
    const uid = db.session?.user?.id
    return uid ? db.shops.filter((s) => s.ownerId === uid) : []
  }
  const seller = read(SELLER_KEY, null)
  if (!seller || db.status !== 'off') return []
  return readOwnShops().filter((s) => s.sellerId === seller.id || s.sellerId == null)
}

export function canManage(shop) {
  if (!shop) return false
  return getMyShops().some((s) => s.id === shop.id)
}

// Books a free basic stall for the signed-in seller. Premium (paid) stalls are not bookable yet.
export async function bookStall({ slotId, name, category, tagline, color, whatsapp }) {
  const seller = getSeller()
  if (!seller) throw new Error('Sign up as a seller first.')
  const slot = getSlots().find((s) => s.id === slotId)
  if (!slot) throw new Error('That stall does not exist.')
  if (slot.shop) throw new Error('That stall has just been taken. Pick another one.')
  if (!slot.bookable) throw new Error('Premium stalls open later.')
  const cleanName = (name ?? '').trim()
  if (!cleanName) throw new Error('Please name your shop.')
  const phone = (whatsapp ?? '').trim() ? normalizePhone(whatsapp) : seller.phone
  if (!phone) throw new Error('That WhatsApp number doesn’t look right.')

  if (remote()) {
    const { data, error } = await supabase.rpc('book_stall', {
      p_stall_id: slotId,
      p_name: cleanName.slice(0, 40),
      p_category: category,
      p_color: color,
      p_tagline: (tagline ?? '').trim().slice(0, 80),
      p_whatsapp: phone,
    })
    if (error) {
      await refresh().catch(() => {})
      fail(error)
    }
    await refresh()
    return getShop(data) ?? { id: data }
  }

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
  const seller = read(SELLER_KEY, null)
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

function cleanShopPatch(patch) {
  const next = {}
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
}

export async function updateShop(shopId, patch) {
  const clean = cleanShopPatch(patch)
  if (remote()) {
    const row = { ...clean }
    if ('whatsapp' in row) row.whatsapp = row.whatsapp || null
    const { error } = await supabase.from('shops').update(row).eq('id', shopId)
    if (error) fail(error)
    await refresh()
    return getShop(shopId)
  }
  return editOwnShop(shopId, (shop) => ({ ...shop, ...clean }))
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

// Uploads a photo (a data: URL made by image.js) into the seller's own folder.
async function uploadPhoto(productId, dataUrl) {
  const uid = db.session?.user?.id
  if (!uid) throw new Error('Please sign in again.')
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${uid}/${productId}-${Date.now().toString(36)}.jpg`
  const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (up.error) fail(up.error)
  const { error } = await supabase.from('product_images').insert({ product_id: productId, storage_path: path, sort_order: 0 })
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path])
    fail(error)
  }
}

async function removePhotos(productId) {
  const { data } = await supabase.from('product_images').select('id, storage_path').eq('product_id', productId)
  if (!data?.length) return
  await supabase.from('product_images').delete().eq('product_id', productId)
  await supabase.storage.from(PHOTO_BUCKET).remove(data.map((r) => r.storage_path))
}

function findProduct(shopId, productId) {
  return getShop(shopId)?.products.find((p) => p.id === productId) ?? null
}

export async function addProduct(shopId, input) {
  const clean = cleanProduct(input)
  if (remote()) {
    const count = getShop(shopId)?.products.length ?? 0
    const { data, error } = await supabase
      .from('products')
      .insert({ shop_id: shopId, name: clean.name, price: clean.price, description: clean.description, sort_order: count })
      .select('id')
      .single()
    if (error) fail(error)
    try {
      if (clean.image) await uploadPhoto(data.id, clean.image)
    } finally {
      await refresh()
    }
    return findProduct(shopId, data.id)
  }
  const product = { id: newId('p'), ...clean }
  editOwnShop(shopId, (shop) => ({ ...shop, products: [...shop.products, product] }))
  return product
}

export async function updateProduct(shopId, productId, input) {
  if (remote()) {
    const before = findProduct(shopId, productId)
    const clean = cleanProduct({ ...before, ...input })
    const { error } = await supabase
      .from('products')
      .update({ name: clean.name, price: clean.price, description: clean.description })
      .eq('id', productId)
    if (error) fail(error)
    try {
      if (clean.image !== (before?.image ?? '')) {
        await removePhotos(productId)
        if (clean.image) await uploadPhoto(productId, clean.image)
      }
    } finally {
      await refresh()
    }
    return findProduct(shopId, productId)
  }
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

export async function removeProduct(shopId, productId) {
  if (remote()) {
    await removePhotos(productId)
    const { error } = await supabase.from('products').delete().eq('id', productId)
    if (error) fail(error)
    await refresh()
    return
  }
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

// ---------- billboard bookings by businesses ----------


// Days already booked on each board: [{ spotId, start, end }] (dates as YYYY-MM-DD).
export async function getBillboardBookedDates() {
  if (!remote()) return []
  const { data, error } = await supabase.rpc('billboard_booked_dates')
  if (error) fail(error)
  return (data ?? []).map((r) => ({ spotId: r.spot_id, start: r.start_date, end: r.end_date }))
}

// The signed-in person's own requests, newest first, with a preview of each design.
export async function getMyBillboardRequests() {
  if (!remote() || !db.session) return []
  const { data, error } = await supabase
    .from('billboard_requests')
    .select('id, spot_id, business_name, whatsapp, link, note, image_path, start_date, end_date, status, review_note, created_at')
    .eq('user_id', db.session.user.id)
    .order('created_at', { ascending: false })
  if (error) fail(error)
  const rows = data ?? []
  const signed = rows.length
    ? await supabase.storage.from(DESIGN_BUCKET).createSignedUrls(
        rows.map((r) => r.image_path),
        60 * 60,
      )
    : { data: [] }
  return rows.map((r, i) => ({
    id: r.id,
    spotId: r.spot_id,
    business: r.business_name,
    whatsapp: r.whatsapp,
    link: r.link ?? '',
    note: r.note,
    start: r.start_date,
    end: r.end_date,
    status: r.status,
    reviewNote: r.review_note,
    createdAt: r.created_at,
    imageUrl: signed.data?.[i]?.signedUrl ?? '',
  }))
}

// Uploads a design (already cropped to the board's shape) and asks for a board.
export async function requestBillboard({ spotId, design, business, whatsapp, link, start, end, note }) {
  if (!remote()) throw new Error('Billboard bookings need the market database, which isn’t connected right now.')
  if (!db.session) throw new Error('Please sign in first.')
  const phone = normalizePhone(whatsapp)
  if (!phone) throw new Error('Please enter a WhatsApp number we can reach you on.')
  const cleanLink = String(link ?? '').trim()
  if (cleanLink && !/^https:\/\/\S+$/.test(cleanLink)) throw new Error('A link must start with https:// and have no spaces.')
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const path = `${db.session.user.id}/${id}.jpg`
  const up = await supabase.storage.from(DESIGN_BUCKET).upload(path, design, { contentType: 'image/jpeg', upsert: false })
  if (up.error) fail(up.error)
  const { error } = await supabase.rpc('request_billboard', {
    p_spot_id: spotId,
    p_image_path: path,
    p_business_name: String(business ?? '').trim(),
    p_whatsapp: phone,
    p_link: cleanLink || null,
    p_start: start,
    p_end: end,
    p_note: String(note ?? '').trim(),
  })
  if (error) {
    await supabase.storage.from(DESIGN_BUCKET).remove([path])
    fail(error)
  }
}

export async function cancelBillboardRequest(id) {
  const { error } = await supabase.rpc('cancel_billboard_request', { p_id: id })
  if (error) fail(error)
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
