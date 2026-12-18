import { useSyncExternalStore } from 'react'
import { getVersion, subscribe } from './store.js'

// Re-renders the calling component whenever the market data changes
// (a stall is booked, a product is added, another tab saves something).
// Returns a number that changes with every update, handy as a memo key.
export function useMarket() {
  return useSyncExternalStore(subscribe, getVersion, getVersion)
}
