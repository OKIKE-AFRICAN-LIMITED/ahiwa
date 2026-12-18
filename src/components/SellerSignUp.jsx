import { useState } from 'react'
import { formatPhone, normalizePhone, signUpSeller } from '../lib/store.js'

// Seller sign-up. For now the account lives on this phone or computer only;
// with a shared database it becomes a real login (see supabase/migrations/20261218153000_init.sql).
export default function SellerSignUp({ onDone }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '' })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const preview = normalizePhone(form.phone)

  const submit = (e) => {
    e.preventDefault()
    setError('')
    try {
      onDone?.(signUpSeller(form))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="form card" onSubmit={submit}>
      <h2>Sign up as a seller</h2>
      <label>
        Your name
        <input required maxLength={40} autoComplete="name" value={form.name} onChange={set('name')} />
      </label>
      <label>
        WhatsApp number
        <input
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0803 123 4567 or +234 803 123 4567"
          value={form.phone}
          onChange={set('phone')}
        />
        <small className="muted">
          {form.phone && !preview
            ? 'That number doesn’t look complete yet.'
            : preview
              ? `Buyers will message ${formatPhone(preview)}`
              : 'Buyers tap “Order on WhatsApp” to message you here.'}
        </small>
      </label>
      <label>
        Email <span className="muted">(optional)</span>
        <input type="email" autoComplete="email" maxLength={80} value={form.email} onChange={set('email')} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit">Create my seller account</button>
      <p className="muted small">
        For now your seller account is saved on this device only. Shared accounts that work on any phone come with
        the market database.
      </p>
    </form>
  )
}
