import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Server-only Supabase client, authenticated with the service role key.
 *
 * Never import this from a client component: the key bypasses RLS. The env
 * vars deliberately have no `NEXT_PUBLIC_` prefix, so Next.js will not inline
 * them into a browser bundle even by accident.
 */
let client: SupabaseClient | null = null

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export function getSupabase(): SupabaseClient {
  if (client) return client

  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY.')
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Guest data changes from RSVPs; never let Next.js cache these fetches.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
  return client
}
