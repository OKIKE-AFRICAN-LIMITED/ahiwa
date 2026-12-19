// The shared market database (Supabase). The address and the publishable key
// are meant to be public: they ship to every browser, and the database's own
// rules (row level security) decide what each visitor may read or change.
// VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the hosting settings
// override these. Set VITE_SUPABASE_URL to "off" to run on this device only.
const DEFAULT_URL = 'https://bslsgrmzfrngivbnjptd.supabase.co'
const DEFAULT_KEY = 'sb_publishable_boGlVPfQuP2uXidUbq_Y7A_bCAZ_4bL'

const env = import.meta.env ?? {}
const url = env.VITE_SUPABASE_URL || DEFAULT_URL
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || DEFAULT_KEY

export const PHOTO_BUCKET = 'product-images'
export const HAS_BACKEND = Boolean(url && url !== 'off' && key && typeof window !== 'undefined')

// The database library is fetched after the page shows, so the first screen
// stays light on phones.
export async function loadClient() {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // The sign-in link works even when it opens in another browser
      // (for example inside the Gmail app), not only the one that asked.
      flowType: 'implicit',
    },
  })
}
