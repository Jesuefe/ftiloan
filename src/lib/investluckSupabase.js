import { createClient } from '@supabase/supabase-js'

// Independent InvestLuck project and auth storage; never shares the FTI Loan client.
const url = import.meta.env.VITE_INVESTLUCK_SUPABASE_URL || 'https://crclmcswyspwmsjrreim.supabase.co'
const key = import.meta.env.VITE_INVESTLUCK_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_6IEWwD5xRROhJ6-ZKpXbzg_bjzC9P56'
export const investluckSupabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'investluck-auth-session' } })
