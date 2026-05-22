import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Server-side client with full privileges (API routes only)
export function createServerClient() {
  return createClient(supabaseUrl, supabaseServiceKey)
}

// Browser client (read-only real-time subscriptions)
export function createBrowserClient() {
  return createClient(supabaseUrl, supabaseAnonKey)
}
