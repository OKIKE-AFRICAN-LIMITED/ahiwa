import { useState } from 'react'
import { Link } from 'react-router-dom'
import AccountShell from '../components/AccountShell.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'
import SellerSignUp from '../components/SellerSignUp.jsx'
import SetPasswordCard from '../components/SetPasswordCard.jsx'
import { formatPhone, getAuth, getMyShops, getSeller, getSlots, isAdmin, signOut, updateSeller } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'
import { ADMIN_APP_URL } from '../lib/adminApp.js'

// The seller's home: sign up, then see your shops, book a stall and manage products.
export default function SellPage() {
  usePageTitle('Sell on Ahiwa')
  useMarket()
  const seller = getSeller()
  const shops = getMyShops()
  const auth = getAuth()
  const freeStalls = getSlots().filter((s) => !s.shop && s.bookable).length
  const [editing, setEditing] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordSaved, setPasswordSaved] = useState(false)
  const passwordDone = () => {
    setPasswordOpen(false)
    setPasswordSaved(true)
  }

  return (
    <AccountShell title={seller ? 'Overview' : 'Sell on Ahiwa'}>
      {auth.recovery && <SetPasswordCard recovery onDone={passwordDone} />}
      {passwordSaved && seller && (
        <p className="saved">Password saved. Next time, sign in with your email and this password.</p>
      )}
      {!seller ? (
        <>
          <p className="muted">
            Get a stall in the market, add your products with photos and prices, and buyers order from you on
            WhatsApp. Basic stalls are free while Ahiwa launches.
          </p>
          <p className="small">
            <Link to="/how-it-works">How Ahiwa works</Link> · <Link to="/sell/terms">Seller terms and pricing</Link>
          </p>
          <SellerSignUp />
        </>
      ) : (
        <>
          <ul className="stat-tiles">
            <li>
              <strong>{shops.length}</strong>
              <span>{shops.length === 1 ? 'Shop' : 'Shops'}</span>
            </li>
            <li>
              <strong>{shops.reduce((n, s) => n + s.products.length, 0)}</strong>
              <span>Products on show</span>
            </li>
            <li>
              <strong>{freeStalls}</strong>
              <span>Free stalls left</span>
            </li>
          </ul>
          <section className="card">
            <div className="card__row">
              <div>
                <strong>{seller.name}</strong>
                <p className="muted small">WhatsApp {formatPhone(seller.phone)}</p>
                {auth.remote && seller.email && <p className="muted small">Signed in as {seller.email}</p>}
              </div>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setEditing(!editing)}>
                {editing ? 'Close' : 'Edit details'}
              </button>
            </div>
            {editing && <SellerDetails seller={seller} remote={auth.remote} onSaved={() => setEditing(false)} />}
            {auth.remote && !auth.recovery && (auth.needsPassword || passwordOpen) && (
              <SetPasswordCard fromLink={auth.needsPassword && !passwordOpen} onDone={passwordDone} />
            )}
            {auth.remote && (
              <div className="row">
                {isAdmin() && (
                  <a href={ADMIN_APP_URL} className="btn btn--small" target="_blank" rel="noopener noreferrer">
                    Admin app
                  </a>
                )}
                {!auth.needsPassword && !auth.recovery && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    onClick={() => {
                      setPasswordOpen(!passwordOpen)
                      setPasswordSaved(false)
                    }}
                  >
                    {passwordOpen ? 'Close' : 'Change password'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => {
                    setPasswordOpen(false)
                    setPasswordSaved(false)
                    signOut()
                  }}
                >
                  Sign out
                </button>
              </div>
            )}
          </section>

          <h2>Your shops</h2>
          {shops.length === 0 ? (
            <p className="muted">You don’t have a stall yet.</p>
          ) : (
            <ul className="my-shops">
              {shops.map((shop) => (
                <li key={shop.id} className="my-shop" style={{ '--shop': shop.color }}>
                  <div>
                    <strong>{shop.name}</strong>
                    <small>
                      Stall {shop.slotId} · {shop.products.length} product{shop.products.length === 1 ? '' : 's'}
                    </small>
                  </div>
                  <div className="row">
                    <Link to={`/sell/shop/${shop.id}`} className="btn btn--small">Manage</Link>
                    <Link to={`/?stall=${shop.slotId}`} className="btn btn--ghost btn--small">See it</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {freeStalls > 0 ? (
            <Link to="/book" className="btn">Book {shops.length ? 'another' : 'a'} free stall</Link>
          ) : (
            <p className="muted">All free stalls are taken right now.</p>
          )}
        </>
      )}
      {!seller && (
        <Link to="/" className="btn btn--ghost">Back to the market</Link>
      )}
    </AccountShell>
  )
}

function SellerDetails({ seller, remote, onSaved }) {
  const [form, setForm] = useState({ name: seller.name, phone: formatPhone(seller.phone), email: seller.email })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateSeller(remote ? { name: form.name, phone: form.phone } : form)
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>
        Your name
        <input required maxLength={40} value={form.name} onChange={set('name')} />
      </label>
      <label>
        WhatsApp number
        <input required type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} />
      </label>
      {!remote && (
        <label>
          Email <span className="muted">(optional)</span>
          <input type="email" maxLength={80} value={form.email} onChange={set('email')} />
        </label>
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
  )
}
