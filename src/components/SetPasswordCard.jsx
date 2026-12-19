import { useState } from 'react'
import PasswordField from './PasswordField.jsx'
import { setPassword } from '../lib/store.js'

// Sets or changes the signed-in seller's password.
// recovery: they opened a "Forgot password" email link and need a new one now.
// fromLink: they signed in with an email link and may not have a password yet.
// onDone runs once the password is saved; the page shows the confirmation.
export default function SetPasswordCard({ recovery = false, fromLink = false, onDone }) {
  const [password, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await setPassword(password)
      setPw('')
      onDone?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={`form ${recovery ? 'card card--attention' : ''}`} onSubmit={submit}>
      {recovery ? (
        <>
          <h2>Set a new password</h2>
          <p className="muted small">You’re signed in from the email link. Choose the password you’ll use from now on.</p>
        </>
      ) : fromLink ? (
        <p className="small">
          Set a password so you can sign in with your email and password, without waiting for an email each time.
        </p>
      ) : null}
      <PasswordField label="New password" isNew value={password} onChange={(e) => setPw(e.target.value)} hint="At least 8 characters." />
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
    </form>
  )
}
