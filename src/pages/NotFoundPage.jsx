import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <main className="page">
      <Brand />
      <h1>This aisle doesn't exist</h1>
      <Link to="/" className="btn">Back to the market</Link>
      <SiteFooter />
    </main>
  )
}
