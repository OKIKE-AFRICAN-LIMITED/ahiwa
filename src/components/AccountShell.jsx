import { Link, NavLink } from 'react-router-dom'
import Brand from './Brand.jsx'
import Icon from './Icon.jsx'
import { ADMIN_APP_URL } from '../lib/adminApp.js'
import SiteFooter from './SiteFooter.jsx'
import { getMyShops, getSeller, isAdmin, signOut } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

// The frame round a seller's pages once they're signed in: a top bar with
// who's signed in, a sidebar of their pages and shops on computers, and a
// bar of the main pages along the bottom on phones. Signed-out visitors get
// the plain page, with the sign-up form the page shows them.
export default function AccountShell({ title, hideHeading = false, children }) {
  useMarket()
  const seller = getSeller()

  if (!seller) {
    return (
      <main className="page">
        <Brand />
        {!hideHeading && <h1>{title}</h1>}
        {children}
        <SiteFooter />
      </main>
    )
  }

  const shops = getMyShops()
  const link = ({ isActive }) => `shell__link ${isActive ? 'shell__link--on' : ''}`
  return (
    <div className="shell">
      <header className="shell__top">
        <Brand />
        <span className="shell__title">{title}</span>
        <div className="shell__who">
          <span className="shell__name">{seller.name || seller.email}</span>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <nav className="shell__side" aria-label="Your pages">
        <NavLink to="/sell" end className={link}>
          <Icon name="home" /> Overview
        </NavLink>
        <NavLink to="/book" className={link}>
          <Icon name="stall" /> Book a stall
        </NavLink>
        <NavLink to="/advertise" className={link}>
          <Icon name="board" /> Billboards
        </NavLink>
        <p className="shell__group">Your shops</p>
        {shops.length === 0 ? (
          <p className="shell__empty">No shop yet</p>
        ) : (
          shops.map((shop) => (
            <NavLink key={shop.id} to={`/sell/shop/${shop.id}`} className={link}>
              <span className="shell__dot" style={{ background: shop.color }} /> {shop.name}
            </NavLink>
          ))
        )}
        <p className="shell__group">More</p>
        <Link to="/" className="shell__link">
          <Icon name="market" /> Walk the market
        </Link>
        <Link to="/sell/terms" className="shell__link">
          <Icon name="list" /> Seller terms
        </Link>
        {isAdmin() && (
          <a href={ADMIN_APP_URL} className="shell__link" target="_blank" rel="noopener noreferrer">
            <Icon name="shield" /> Admin app
          </a>
        )}
      </nav>

      <main className="shell__main">
        {!hideHeading && <h1 className="shell__h1">{title}</h1>}
        {children}
        <SiteFooter />
      </main>

      <nav className="shell__bottom" aria-label="Your pages" style={{ gridTemplateColumns: `repeat(${shops[0] ? 5 : 4}, 1fr)` }}>
        <NavLink to="/sell" end className={link}>
          <Icon name="home" />
          <span>Overview</span>
        </NavLink>
        {shops[0] && (
          <NavLink to={`/sell/shop/${shops[0].id}`} className={link}>
            <Icon name="shop" />
            <span>My shop</span>
          </NavLink>
        )}
        <NavLink to="/book" className={link}>
          <Icon name="stall" />
          <span>Book</span>
        </NavLink>
        <NavLink to="/advertise" className={link}>
          <Icon name="board" />
          <span>Billboards</span>
        </NavLink>
        <Link to="/" className="shell__link">
          <Icon name="market" />
          <span>Market</span>
        </Link>
      </nav>
    </div>
  )
}
