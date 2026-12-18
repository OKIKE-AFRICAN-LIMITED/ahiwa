import { Link } from 'react-router-dom'
import Brand from '../../components/Brand.jsx'
import SiteFooter from '../../components/SiteFooter.jsx'
import { usePageTitle } from '../../lib/usePageTitle.js'

// Shared frame for the plain information pages.
export default function InfoLayout({ title, draft = false, children }) {
  usePageTitle(title)
  return (
    <main className="page info">
      <Brand />
      <h1>{title}</h1>
      {draft && (
        <p className="draft-note">
          Draft: these are being finished and may change. They are not legal advice.
        </p>
      )}
      {children}
      <div className="row">
        <Link to="/" className="btn">Walk the market</Link>
        <Link to="/shops" className="btn btn--ghost">Browse all shops</Link>
      </div>
      <SiteFooter />
    </main>
  )
}

// Shows a value, or "to be announced" when it hasn't been decided yet.
export function Tba({ value, children }) {
  if (value === null || value === undefined || value === '') return <em className="tba">to be announced</em>
  return children ?? value
}
