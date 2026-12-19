import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import { ADMIN_APP_URL } from '../lib/adminApp.js'
import { usePageTitle } from '../lib/usePageTitle.js'

// The admin page moved to its own private app, with a two-step sign-in.
// This address only points admins there.
export default function AdminMovedPage() {
  usePageTitle('Admin')
  return (
    <main className="page">
      <Brand />
      <h1>The admin page has moved</h1>
      <p>
        Admins now use the separate Ahiwa admin app, which asks for a code from your authenticator app after your
        password.
      </p>
      <p>
        <a className="btn" href={ADMIN_APP_URL} rel="noopener noreferrer">
          Open the admin app
        </a>
      </p>
      <p>
        <Link to="/">Back to the market</Link>
      </p>
    </main>
  )
}
