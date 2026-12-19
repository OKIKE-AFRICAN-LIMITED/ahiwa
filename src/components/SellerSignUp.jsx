import { useState } from 'react'
import {
  becomeSeller,
  formatPhone,
  getAuth,
  normalizePhone,
  sendSignInEmail,
  signUpSeller,
  verifySignInCode,
} from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

// Seller sign-up and sign-in.
// With the market database, sellers sign in with their email: Ahiwa emails a
// link (and, if the email shows one, a 6-digit code). Their shop then works on
// any phone. Without the database, the account is saved on this device only.
export default function SellerSignUp({ onDone }) {
  useMarket()
  const auth = getAuth()
  if (!auth.ready) return <p className="muted card">Opening the market…</p>
  if (!auth.remote) return <DeviceSignUp onDone={onDone} />
  if (auth.signedIn) return <FinishSignUp email={auth.email} />
  return <EmailSignIn />
}

function PhoneField({ value, onChange }) {
  const preview = normalizePhone(value)
  return (
    <label>
      WhatsApp number
      <input
        required
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="0803 123 4567 or +234 803 123 4567"
        value={value}
        onChange={onChange}
      />
      <small className="muted">
        {value && !preview
          ? 'That number doesn’t look complete yet.'
          : preview
            ? `Buyers will message ${formatPhone(preview)}`
            : 'Buyers tap “Order on WhatsApp” to message you here.'}
      </small>
    </label>
  )
}

function EmailSignIn() {
  const [mode, setMode] = useState('signup') // 'signup' | 'signin'
  const [form, setForm] = useState({ name: '', phone: '', email: '' })
  const [sentTo, setSentTo] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const send = async (e) => {
    e?.preventDefault()
    setError('')
    setBusy(true)
    try {
      await sendSignInEmail({ ...form, newSeller: mode === 'signup' })
      setSentTo(form.email.trim().toLowerCase())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await verifySignInCode(sentTo, code)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <form className="form card" onSubmit={verify}>
        <h2>Check your email</h2>
        <p>
          We sent a sign-in email to <strong>{sentTo}</strong>. Open it on this phone and tap the link. If the email
          shows a 6-digit code, you can type it here instead.
        </p>
        <label>
          Code from the email
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Sign in with the code'}</button>
        <div className="row">
          <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={send}>
            Send the email again
          </button>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setSentTo('')}>
            Use another email
          </button>
        </div>
        <p className="muted small">It can take a minute to arrive. Check your spam folder too.</p>
      </form>
    )
  }

  return (
    <form className="form card" onSubmit={send}>
      <h2>{mode === 'signup' ? 'Sign up as a seller' : 'Sign in to your shop'}</h2>
      {mode === 'signup' && (
        <>
          <label>
            Your name
            <input required maxLength={40} autoComplete="name" value={form.name} onChange={set('name')} />
          </label>
          <PhoneField value={form.phone} onChange={set('phone')} />
        </>
      )}
      <label>
        Email
        <input required type="email" autoComplete="email" maxLength={80} value={form.email} onChange={set('email')} />
        <small className="muted">We email you a sign-in link. No password to remember.</small>
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Sending…' : mode === 'signup' ? 'Create my seller account' : 'Email me a sign-in link'}
      </button>
      <button
        type="button"
        className="btn btn--ghost btn--small"
        onClick={() => {
          setMode(mode === 'signup' ? 'signin' : 'signup')
          setError('')
        }}
      >
        {mode === 'signup' ? 'I already have a seller account' : 'I’m new, sign me up'}
      </button>
    </form>
  )
}

// Signed in, but the name and WhatsApp number aren't saved yet
// (for example the link was opened on another phone).
function FinishSignUp({ email }) {
  const [form, setForm] = useState({ name: '', phone: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await becomeSeller(form)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form card" onSubmit={submit}>
      <h2>Finish your seller account</h2>
      <p className="muted small">Signed in as {email}.</p>
      <label>
        Your name
        <input required maxLength={40} autoComplete="name" value={form.name} onChange={set('name')} />
      </label>
      <PhoneField value={form.phone} onChange={set('phone')} />
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save and continue'}</button>
    </form>
  )
}

// No database: the account is kept on this device.
function DeviceSignUp({ onDone }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '' })
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      onDone?.(await signUpSeller(form))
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
      <PhoneField value={form.phone} onChange={set('phone')} />
      <label>
        Email <span className="muted">(optional)</span>
        <input type="email" autoComplete="email" maxLength={80} value={form.email} onChange={set('email')} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit">Create my seller account</button>
      <p className="muted small">
        Ahiwa can’t reach the market database right now, so this account is saved on this device only.
      </p>
    </form>
  )
}
