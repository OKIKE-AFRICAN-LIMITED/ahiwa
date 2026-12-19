import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'
import SellerSignUp from '../components/SellerSignUp.jsx'
import { CATEGORIES, SHOP_COLORS, STREET_B } from '../data/market.js'
import { bookStall, formatPhone, getAuth, getSeller, getSlots } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

export default function BookStallPage() {
  usePageTitle('Book a stall')
  useMarket()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const seller = getSeller()
  const slots = getSlots()
  const auth = getAuth()
  const firstFree = slots.find((s) => !s.shop && s.bookable)
  const asked = slots.find((s) => s.id === params.get('slot'))
  const [form, setForm] = useState({
    slotId: asked && !asked.shop && asked.bookable ? asked.id : firstFree?.id ?? '',
    name: '',
    category: CATEGORIES[0],
    tagline: '',
    color: SHOP_COLORS[0],
    whatsapp: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // If the picked stall was taken meanwhile (the market loads from the
  // database a moment after the page opens), move to the first free one.
  const picked = slots.find((s) => s.id === form.slotId)
  const pickedOk = picked && !picked.shop && picked.bookable
  const slotId = pickedOk ? form.slotId : (firstFree?.id ?? '')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const shop = await bookStall({ ...form, slotId })
      navigate(`/sell/shop/${shop.id}?new=1`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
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
          {[
            ['main', 'Main hall'],
            [STREET_B.id, `${STREET_B.name}, off the square`],
          ].map(([street, label]) => (
            <section key={street} className="slot-group">
              <h3 className="slot-group__title">{label}</h3>
              <ul className="slots">
                {slots
                  .filter((slot) => (slot.street ?? 'main') === street)
                  .map((slot) => {
                    const disabled = !!slot.shop || !slot.bookable
                    return (
                      <li key={slot.id}>
                        <button
                          type="button"
                          disabled={disabled}
                          className={`slot ${slotId === slot.id ? 'slot--picked' : ''} slot--${slot.tier}`}
                          onClick={() => setForm({ ...form, slotId: slot.id })}
                        >
                          <strong>{slot.id}</strong>
                          <small>
                            {slot.shop ? slot.shop.name : slot.tier === 'premium' ? 'Premium · later' : slot.bookable ? 'Free' : 'Closed'}
                          </small>
                        </button>
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}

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
              <button className="btn" type="submit" disabled={!slotId || busy}>
                {busy ? 'Booking…' : `Book stall ${slotId}`}
              </button>
              {!auth.remote && (
                <p className="muted small">
                  Ahiwa can’t reach the market database right now, so this booking is saved on this device only.
                </p>
              )}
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
