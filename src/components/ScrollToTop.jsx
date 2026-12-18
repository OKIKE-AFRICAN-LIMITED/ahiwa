import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Opening a new page starts at the top, unless the link points to a spot on it.
export default function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}
