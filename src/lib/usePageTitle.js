import { useEffect } from 'react'

const DEFAULT = 'Ahiwa · Market of the World'

// Gives each page its own browser tab title, so shared and bookmarked
// pages say what they are.
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Ahiwa` : DEFAULT
    return () => {
      document.title = DEFAULT
    }
  }, [title])
}
