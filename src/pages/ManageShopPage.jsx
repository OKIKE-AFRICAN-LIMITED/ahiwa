import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import AccountShell from '../components/AccountShell.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'
import ProductForm from '../components/ProductForm.jsx'
import { CATEGORIES, SHOP_COLORS } from '../data/market.js'
import {
  addProduct,
  canManage,
  formatPhone,
  formatPrice,
  getAuth,
  getShop,
  removeProduct,
  updateProduct,
  updateShop,
} from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

export default function ManageShopPage() {
  usePageTitle('Manage my shop')
  useMarket()
  const { shopId } = useParams()
  const [params] = useSearchParams()
  const isNew = params.get('new') === '1'
  const shop = getShop(shopId)
  const [editingId, setEditingId] = useState(null)
  const [showDetails, setShowDetails] = useState(false)
  const [saved, setSaved] = useState('')
  const [removing, setRemoving] = useState(null)
  const [actionError, setActionError] = useState('')
  const auth = getAuth()

  if (!auth.ready) {
    return (
      <main className="page">
        <Brand />
        <p className="muted">Opening your shop…</p>
      </main>
    )
  }

  if (!shop || !canManage(shop)) {
    return (
      <main className="page">
        <Brand />
        <h1>You can’t manage this shop</h1>
        <p className="muted">
          {auth.remote
            ? 'Only the seller who booked a stall can change it. Sign in with the email you used to book it.'
            : 'Only the seller who booked a stall can change it, from the same phone or computer.'}
        </p>
        <Link to="/sell" className="btn">Go to your seller page</Link>
        <SiteFooter />
    </main>
    )
  }

  const flash = (text) => {
    setSaved(text)
    setTimeout(() => setSaved(''), 2200)
  }

  return (
    <AccountShell title={shop.name} hideHeading>
      <section className="shop-hero" style={{ '--shop': shop.color }}>
        <span className="tag">Your shop · Stall {shop.slotId}</span>
        <h1>{shop.name}</h1>
        {shop.tagline && <p>{shop.tagline}</p>}
        <small>{shop.whatsapp ? `Orders go to WhatsApp ${formatPhone(shop.whatsapp)}` : 'No WhatsApp number yet'}</small>
        <div className="row shop-hero__actions">
          <button type="button" className="btn btn--light" onClick={() => setShowDetails(!showDetails)}>
            {showDetails ? 'Close shop details' : 'Edit shop details'}
          </button>
          <Link to={`/shop/${shop.id}`} className="btn btn--light">View as a buyer</Link>
        </div>
      </section>
      {isNew && shop.products.length === 0 && (
        <p className="saved" role="status">Your stall {shop.slotId} is booked. Add your first product below.</p>
      )}
      {saved && <p className="saved" role="status">{saved}</p>}

      {showDetails && (
        <ShopDetails
          shop={shop}
          onSaved={() => {
            setShowDetails(false)
            flash('Shop details saved.')
          }}
        />
      )}

      <h2>Add a product</h2>
      <section className="card">
        <ProductForm
          onSubmit={async (form) => {
            await addProduct(shop.id, form)
            flash('Product added. It’s in your shop now.')
          }}
        />
      </section>

      <h2>Your products ({shop.products.length})</h2>
      {shop.products.length === 0 && <p className="muted">No products yet. Add your first one above.</p>}
      {actionError && <p className="error">{actionError}</p>}
      <ul className="manage-list">
        {shop.products.map((p) => (
          <li key={p.id} className="card">
            {editingId === p.id ? (
              <ProductForm
                initial={p}
                submitLabel="Save changes"
                onCancel={() => setEditingId(null)}
                onSubmit={async (form) => {
                  await updateProduct(shop.id, p.id, form)
                  setEditingId(null)
                  flash('Product saved.')
                }}
              />
            ) : (
              <div className="manage-item">
                {p.image ? (
                  <img src={p.image} alt="" />
                ) : (
                  <span className="manage-item__blank" style={{ background: shop.color }} />
                )}
                <div className="manage-item__text">
                  <strong>{p.name}</strong>
                  <small>{formatPrice(p.price, shop.currency)}</small>
                </div>
                <div className="row">
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => setEditingId(p.id)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--small btn--danger"
                    disabled={removing === p.id}
                    onClick={async () => {
                      if (!window.confirm(`Remove "${p.name}" from your shop?`)) return
                      setActionError('')
                      setRemoving(p.id)
                      try {
                        await removeProduct(shop.id, p.id)
                        flash('Product removed.')
                      } catch (err) {
                        setActionError(err.message)
                      } finally {
                        setRemoving(null)
                      }
                    }}
                  >
                    {removing === p.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="row">
        <Link to="/sell" className="btn btn--ghost">Your seller page</Link>
        <Link to={`/?stall=${shop.slotId}`} className="btn btn--ghost">See your stall</Link>
      </div>
    </AccountShell>
  )
}

function ShopDetails({ shop, onSaved }) {
  const [form, setForm] = useState({
    name: shop.name,
    tagline: shop.tagline ?? '',
    category: shop.category,
    color: shop.color,
    whatsapp: formatPhone(shop.whatsapp),
  })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateShop(shop.id, form)
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form card" onSubmit={submit}>
      <label>
        Shop name
        <input required maxLength={40} value={form.name} onChange={set('name')} />
      </label>
      <label>
        One line about your shop
        <input maxLength={80} value={form.tagline} onChange={set('tagline')} />
      </label>
      <label>
        Category
        <select value={form.category} onChange={set('category')}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        WhatsApp number for orders
        <input type="tel" inputMode="tel" value={form.whatsapp} onChange={set('whatsapp')} />
      </label>
      <fieldset>
        <legend>Awning colour</legend>
        <div className="swatches">
          {SHOP_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              aria-label={c}
              className={`swatch ${form.color === c ? 'swatch--picked' : ''}`}
              style={{ background: c }}
              onClick={() => setForm({ ...form, color: c })}
            />
          ))}
        </div>
      </fieldset>
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save shop details'}</button>
    </form>
  )
}
