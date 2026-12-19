import { useState } from 'react'
import PasswordField from './PasswordField.jsx'
import {
  becomeSeller,
  formatPhone,
  getAuth,
  normalizePhone,
  resendConfirmEmail,
  sendPasswordReset,
  signInWithPassword,
  signUpSeller,
  signUpWithPassword,
} from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

// Seller sign-up and sign-in.
// With the market database, sellers sign up with their email and a password,
// confirm the email once, then sign in with the password on any phone. Ahiwa
// stays signed in on that phone until they sign out. "Forgot password" emails
// a link to set a new one. Without the database, the account is saved on this
// device only.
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
  const [mode, setMode] = useState('signup') // 'signup' | 'signin' | 'forgot'
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' })
  const [sent, setSent] = useState(null) // { kind: 'confirm' | 'reset', email }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const go = (next) => {
    setMode(next)
    setError('')
  }

  const run = async (fn) => {
    setError('')
    setBusy(true)
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      if (mode === 'signup') {
        const { confirmEmail } = await signUpWithPassword(form)
        if (confirmEmail) setSent({ kind: 'confirm', email: form.email.trim().toLowerCase() })
      } else if (mode === 'signin') {
        await signInWithPassword(form.email, form.password)
      } else {
        await sendPasswordReset(form.email)
        setSent({ kind: 'reset', email: form.email.trim().toLowerCase() })
      }
    })
  }

  if (sent) {
    const resend = () =>
      run(() => (sent.kind === 'confirm' ? resendConfirmEmail(sent.email) : sendPasswordReset(sent.email)))
    return (
      <div className="form card">
        <h2>Check your email</h2>
        {sent.kind === 'confirm' ? (
          <p>
            We sent a link to <strong>{sent.email}</strong> to confirm it’s yours. Tap it once and your seller account
            is ready. After that, you sign in with your email and password.
          </p>
        ) : (
          <p>
            If <strong>{sent.email}</strong> has an Ahiwa account, we sent it a link to set a new password. Tap it on
            this phone.
          </p>
        )}
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={resend}>
            {busy ? 'Sending…' : 'Send the email again'}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => {
              setSent(null)
              go('signin')
            }}
          >
            Back to sign in
          </button>
        </div>
        <p className="muted small">It can take a minute to arrive. Check your spam folder too.</p>
      </div>
    )
  }

  const title = { signup: 'Sign up as a seller', signin: 'Sign in to your shop', forgot: 'Forgot your password?' }[mode]
  const action = {
    signup: busy ? 'Creating…' : 'Create my seller account',
    signin: busy ? 'Signing in…' : 'Sign in',
    forgot: busy ? 'Sending…' : 'Email me a link to set a password',
  }[mode]

  return (
    <form className="form card" onSubmit={submit}>
      <h2>{title}</h2>
      {mode === 'forgot' && (
        <p className="muted small">
          Type your email and we’ll send a link to set a new password. This also works if you’ve only ever signed in
          with email links.
        </p>
      )}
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
      </label>
      {mode !== 'forgot' && (
        <PasswordField
          isNew={mode === 'signup'}
          value={form.password}
          onChange={set('password')}
          hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
        />
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{action}</button>
      {mode === 'signin' && (
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go('forgot')}>
          Forgot password?
        </button>
      )}
      <button
        type="button"
        className="btn btn--ghost btn--small"
        onClick={() => go(mode === 'signup' ? 'signin' : 'signup')}
      >
        {mode === 'signup' ? 'I already have a seller account' : 'I’m new, sign me up'}
      </button>
      {mode === 'forgot' && (
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go('signin')}>
          Back to sign in
        </button>
      )}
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
