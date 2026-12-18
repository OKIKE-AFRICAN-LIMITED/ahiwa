import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import { CATEGORIES } from '../data/market.js'
import { bookStall, getSlots } from '../lib/store.js'

const COLORS = ['#c2410c', '#15803d', '#7c3aed', '#0369a1', '#be185d', '#a16207', '#0f766e']

export default function BookStallPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const slots = getSlots()
  const firstFree = slots.find((s) => !s.shop && s.tier === 'basic')
  const asked = slots.find((s) => s.id === params.get('slot'))
  const [form, setForm] = useState({
    slotId: asked && !asked.shop && asked.tier === 'basic' ? asked.id : firstFree?.id ?? '',
    name: '',
    owner: '',
    category: CATEGORIES[0],
    tagline: '',
    color: COLORS[0],
  })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    setError('')
    try {
      const shop = bookStall(form)
      navigate(`/?stall=${shop.slotId}`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <Brand />
      <h1>Book a stall</h1>
      <p className="muted">
        Basic stalls are free while Ahiwa launches. Premium spots by the entrance and the main walkway open later
        as paid spots.
      </p>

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
            Your name
            <input required maxLength={40} value={form.owner} onChange={set('owner')} />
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
            <input maxLength={80} value={form.tagline} onChange={set('tagline')} />
          </label>
          <fieldset>
            <legend>Awning colour</legend>
            <div className="swatches">
              {COLORS.map((c) => (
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
            In this starter, bookings are saved only in your browser. A shared database comes next.
          </p>
        </form>
      ) : (
        <p>All free stalls are taken right now.</p>
      )}

      <Link to="/" className="btn btn--ghost">Back to the market</Link>
    </main>
  )
}
