import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES } from '../data/market.js'
import { formatPrice, searchMarket } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

// Quick search beside the 3D walk: find a shop or a product, then walk
// straight to its stall or open the shop. With no search words it lists
// every shop, so it doubles as a plain list of the market.
export default function SearchSheet({ open, onClose, onWalkTo }) {
  const version = useMarket()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const input = useRef(null)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => input.current?.focus(), 50)
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const results = useMemo(() => searchMarket(query, category), [query, category, version])
  const usedCategories = useMemo(
    () => CATEGORIES.filter((c) => searchMarket('', c).length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  )

  if (!open) return null

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Search the market" onPointerDown={(e) => e.stopPropagation()}>
      <div className="sheet__backdrop" onClick={onClose} />
      <div className="sheet__panel">
        <div className="sheet__head">
          <input
            ref={input}
            type="search"
            className="search-input"
            placeholder="Search shops and products, e.g. ankara, soup"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            enterKeyHint="search"
          />
          <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="chips" role="group" aria-label="Categories">
          <button type="button" className={`chip ${category === '' ? 'chip--on' : ''}`} onClick={() => setCategory('')}>
            All
          </button>
          {usedCategories.map((c) => (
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

        <ul className="results">
          {results.length === 0 && (
            <li className="muted results__empty">Nothing matches yet. Try another word, or a category above.</li>
          )}
          {results.map((r) =>
            r.type === 'shop' ? (
              <li key={`s-${r.shop.id}`} className="result">
                <span className="result__dot" style={{ background: r.shop.color }} />
                <div className="result__text">
                  <strong>{r.shop.name}</strong>
                  {r.shop.sample && <span className="sample-badge">Sample shop</span>}
                  <small>
                    {r.shop.category} · Stall {r.shop.slotId} · {r.shop.products.length} item
                    {r.shop.products.length === 1 ? '' : 's'}
                  </small>
                </div>
                <div className="result__actions">
                  <button type="button" className="btn btn--small" onClick={() => onWalkTo(r.shop.slotId)}>
                    Walk there
                  </button>
                  <Link to={`/shop/${r.shop.id}`} className="btn btn--ghost btn--small">
                    Open
                  </Link>
                </div>
              </li>
            ) : (
              <li key={`p-${r.shop.id}-${r.product.id}`} className="result">
                {r.product.image ? (
                  <img className="result__thumb" src={r.product.image} alt="" />
                ) : (
                  <span className="result__dot" style={{ background: r.shop.color }} />
                )}
                <div className="result__text">
                  <strong>{r.product.name}</strong>
                  <small>
                    {formatPrice(r.product.price, r.shop.currency)} · {r.shop.name}
                  </small>
                </div>
                <div className="result__actions">
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => onWalkTo(r.shop.slotId)}>
                    Walk there
                  </button>
                  <Link to={`/shop/${r.shop.id}#${r.product.id}`} className="btn btn--small">
                    See it
                  </Link>
                </div>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  )
}
