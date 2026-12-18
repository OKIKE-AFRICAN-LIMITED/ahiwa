import { useState } from 'react'
import { Link } from 'react-router-dom'

const KEY = 'ahiwa.welcomed'

function seen() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

// A short explainer the first time someone opens the market.
export default function WelcomeOverlay() {
  const [open, setOpen] = useState(() => !seen())
  if (!open) return null

  const close = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // Private browsing can block storage; the welcome just shows again next time.
    }
    setOpen(false)
  }

  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title" onPointerDown={(e) => e.stopPropagation()}>
      <div className="welcome__card">
        <p className="welcome__kicker">Ahịa ụwa · market of the world</p>
        <h2 id="welcome-title">Welcome to Ahiwa</h2>
        <p>An online market you can walk through. Every stall is a seller.</p>
        <ul className="welcome__list">
          <li>
            <strong>Buyers:</strong> walk the market or open the shop list, then tap Order on WhatsApp to chat with
            the seller.
          </li>
          <li>
            <strong>Sellers:</strong> basic stalls are free while Ahiwa launches.
          </li>
          <li>
            <strong>Sample shops</strong> show how it works. They are examples, not real sellers.
          </li>
        </ul>
        <div className="welcome__actions">
          <button type="button" className="btn" onClick={close}>Walk the market</button>
          <Link to="/shops" className="btn btn--ghost" onClick={close}>Browse shops</Link>
        </div>
        <Link to="/how-it-works" className="small" onClick={close}>How Ahiwa works</Link>
      </div>
    </div>
  )
}
