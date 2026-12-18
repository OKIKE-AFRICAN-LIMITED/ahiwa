import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'
import SellerSignUp from '../components/SellerSignUp.jsx'
import { CATEGORIES, SHOP_COLORS } from '../data/market.js'
import { bookStall, formatPhone, getSeller, getSlots } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

export default function BookStallPage() {
  usePageTitle('Book a stall')
  useMarket()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const seller = getSeller()
  const slots = getSlots()
  const firstFree = slots.find((s) => !s.shop && s.tier === 'basic')
  const asked = slots.find((s) => s.id === params.get('slot'))
  const [form, setForm] = useState({
    slotId: asked && !asked.shop && asked.tier === 'basic' ? asked.id : firstFree?.id ?? '',
    name: '',
    category: CATEGORIES[0],
    tagline: '',
    color: SHOP_COLORS[0],
    whatsapp: '',
  })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    setError('')
    try {
      const shop = bookStall(form)
      navigate(`/sell/shop/${shop.id}?new=1`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <Brand />
      <h1>Book a stall</h1>
      <p className="muted">
        Basic stalls are free while Ahiwa launches. Premium spots by the entrance and the main walkway open later as
        paid spots.
      </p>

      {!seller ? (
        <>
          <p>First, tell buyers who you are. It takes a minute.</p>
          <SellerSignUp />
        </>
      ) : (
        <>
          <h2>Pick a spot</h2>
          <ul className="slots">
            {slots.map((slot) => {
              const disabled = !!slot.shop || slot.tier !== 'basic'
              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    className={`slot ${form.slotId === slot.id ? 'slot--picked' : ''} slot--${slot.tier}`}
                    onClick={() => setForm({ ...form, slotId: slot.id })}
                  >
                    <strong>{slot.id}</strong>
                    <small>{slot.shop ? slot.shop.name : slot.tier === 'premium' ? 'Premium · later' : 'Free'}</small>
                  </button>
                </li>
              )
            })}
          </ul>

          {firstFree ? (
            <form className="form" onSubmit={submit}>
              <label>
                Shop name
                <input required maxLength={40} value={form.name} onChange={set('name')} />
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
                One line about your shop
                <input maxLength={80} placeholder="What you sell, in a few words" value={form.tagline} onChange={set('tagline')} />
              </label>
              <label>
                WhatsApp for orders <span className="muted">(optional)</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder={`Leave empty to use ${formatPhone(seller.phone)}`}
                  value={form.whatsapp}
                  onChange={set('whatsapp')}
                />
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
              <button className="btn" type="submit" disabled={!form.slotId}>
                Book stall {form.slotId}
              </button>
              <p className="muted small">
                For now, bookings are saved on this device only. A shared market database comes next.
              </p>
            </form>
          ) : (
            <p>All free stalls are taken right now.</p>
          )}
        </>
      )}

      <Link to="/" className="btn btn--ghost">Back to the market</Link>
      <SiteFooter />
    </main>
  )
}
