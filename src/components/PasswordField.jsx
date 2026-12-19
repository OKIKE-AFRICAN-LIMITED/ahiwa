import { useState } from 'react'

// A password box with a Show button, so sellers on phones can check what they typed.
export default function PasswordField({ label = 'Password', value, onChange, isNew = false, hint }) {
  const [shown, setShown] = useState(false)
  return (
    <label>
      {label}
      <span className="password-field">
        <input
          required
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? 8 : undefined}
          maxLength={72}
          value={value}
          onChange={onChange}
        />
        <button type="button" className="password-field__toggle" onClick={() => setShown(!shown)} aria-pressed={shown}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </span>
      {hint && <small className="muted">{hint}</small>}
    </label>
  )
}
