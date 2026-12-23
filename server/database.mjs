
import { createClient } from '@supabase/supabase-js'

let supabase = null

function getDatabase() {
  if (!supabase) {
    supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_PUBLISHABLE_KEY,
      {
        db: {
          schema: 'fairprice',
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    )
  }

  return supabase
}

export async function getReferencePrices(region) {
  const { data, error } = await getDatabase()
    .from('price_references')
    .select('*')
    .eq('region', region)
    .order('period_start', { ascending: false })
    .order('item_name')
    .limit(200)

  if (error) {
    throw error
  }

  return data
}
