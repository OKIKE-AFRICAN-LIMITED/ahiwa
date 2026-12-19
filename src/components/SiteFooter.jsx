import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { preloadMarketScene } from '../lib/preload.js'
import { SITE } from '../data/site.js'

// The footer on every page except the 3D market itself.
export default function SiteFooter() {
  useEffect(() => preloadMarketScene(), [])
  return (
    <footer className="site-footer">
      <nav aria-label="Ahiwa pages">
        <Link to="/">3D market</Link>
        <Link to="/shops">All shops</Link>
        <Link to="/how-it-works">How it works</Link>
        <Link to="/sell">Sell here</Link>
        <Link to="/advertise">Advertise</Link>
        <Link to="/sell/terms">Seller terms</Link>
        <Link to="/about">About</Link>
        <Link to="/faq">FAQ</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
      </nav>
      <p className="small muted">
        {SITE.name} · {SITE.meaning}
        {SITE.operator ? ` Run by ${SITE.operator}.` : ''}
      </p>
    </footer>
  )
}
