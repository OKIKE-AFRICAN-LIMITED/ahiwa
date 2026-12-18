import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'

export default function NotFoundPage() {
  return (
    <main className="page">
      <Brand />
      <h1>This aisle doesn't exist</h1>
      <Link to="/" className="btn">Back to the market</Link>
    </main>
  )
}
