import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SampleBadge from '../components/SampleBadge.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { formatPrice, searchMarket } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'
import { usePageTitle } from '../lib/usePageTitle.js'

// A plain list of every shop, with no 3D. Fast on any phone.
export default function ShopsPage() {
  usePageTitle('All shops')
  const version = useMarket()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')

  // Shops that match the search, each with the products that matched.
  const shops = useMemo(() => {
    const byId = new Map()
    for (const r of searchMarket(query, category)) {
      const entry = byId.get(r.shop.id) ?? { shop: r.shop, hits: [] }
      if (r.type === 'product') entry.hits.push(r.product)
      byId.set(r.shop.id, entry)
    }
    return [...byId.values()]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, version])

  // Only offer categories that have at least one shop.
  const categories = useMemo(() => {
    const set = new Set(searchMarket('', '').map((r) => r.shop.category))
    return [...set]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  return (
    <main className="page shops-page">
      <Brand />
      <h1>All shops</h1>
      <p className="muted">Every shop in the market as a simple list. Tap one to see what it sells.</p>

      <input
        className="search-input"
        type="search"
        placeholder="Search shops and products"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search shops and products"
      />
      <div className="chips" role="group" aria-label="Filter by category">
        <button type="button" className={`chip ${category === '' ? 'chip--on' : ''}`} onClick={() => setCategory('')}>
          All
        </button>
        {categories.map((c) => (
          <button
            type="button"
            key={c}
            className={`chip ${category === c ? 'chip--on' : ''}`}
            onClick={() => setCategory(category === c ? '' : c)}
          >
            {c}
          </button>
        ))}
      </div>

      {shops.length === 0 ? (
        <p className="muted">Nothing matches that yet. Try another word.</p>
      ) : (
        <ul className="shop-list">
          {shops.map(({ shop, hits }) => (
            <li key={shop.id} className="shop-card" style={{ '--shop': shop.color }}>
              <div className="shop-card__top">
                <span className="shop-card__swatch" aria-hidden="true">{shop.name.slice(0, 1)}</span>
                <div className="shop-card__text">
                  <strong>{shop.name}</strong>
                  <small>
                    {shop.category} · Stall {shop.slotId} · {shop.products.length} item
                    {shop.products.length === 1 ? '' : 's'}
                  </small>
                  <SampleBadge shop={shop} />
                </div>
              </div>
              {shop.tagline && <p className="small">{shop.tagline}</p>}
              {hits.length > 0 && (
                <p className="small muted">
                  Matches: {hits.slice(0, 3).map((p) => `${p.name} (${formatPrice(p.price, shop.currency)})`).join(', ')}
                </p>
              )}
              <div className="row">
                <Link to={`/shop/${shop.id}`} className="btn btn--small">Open shop</Link>
                <Link to={`/?stall=${shop.slotId}`} className="btn btn--ghost btn--small">See in 3D</Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="card">
        <strong>Want a stall here?</strong>
        <p className="small muted">Basic stalls are free while Ahiwa launches.</p>
        <Link to="/sell" className="btn btn--small">Open a stall</Link>
      </div>
      <SiteFooter />
    </main>
  )
}
