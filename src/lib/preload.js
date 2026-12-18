// The 3D market code is large, so it loads on demand. Pages that link back to
// the market fetch it quietly once they've settled, so going back is quick.
export const loadMarketScene = () => import('../components/market/MarketScene.jsx')

let started = false
export function preloadMarketScene() {
  if (started || typeof window === 'undefined') return
  started = true
  const run = () => loadMarketScene().catch(() => (started = false))
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 })
  else setTimeout(run, 1500)
}
