import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

/*
  Supabase is optional. With VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY set, the
  family login uses Supabase Auth (roles: elder, caregiver, doctor, enforced by
  row-level security in backend/supabase/schema.sql). Without them, the app runs
  in demo mode with local data.
*/
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const isDemo = !supabase
