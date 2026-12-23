import express from 'express'
import { createClient } from '@supabase/supabase-js'

const router = express.Router()

router.use(express.json({ limit: '64kb' }))

let supabase

function getClient() {
  if (!supabase) {
    supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_PUBLISHABLE_KEY,
      {
        db: { schema: 'fairprice' },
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

router.post('/', async (req, res) => {
  try {
    const { region, itemNames } = req.body ?? {}

    if (
      typeof region !== 'string' ||
      !region.trim() ||
      region.length > 50 ||
      !Array.isArray(itemNames) ||
      itemNames.length === 0 ||
      itemNames.length > 60 ||
      itemNames.some(
        name =>
          typeof name !== 'string' ||
          !name.trim() ||
          name.length > 200
      )
    ) {
      return res.status(400).json({
        error: 'Invalid request.',
      })
    }

    const { data, error } = await getClient().rpc(
      'get_observation_stats',
      {
        p_region: region.trim(),
        p_names: itemNames.map(name => name.trim()),
      }
    )

    if (error) throw error

    res.json({
      region: region.trim(),
      source: '행정안전부 착한가격업소 현황',
      results: data ?? [],
    })
  } catch (error) {
    console.error('Observation error:', error.message)

    res.status(500).json({
      error: 'Failed to load observation statistics.',
    })
  }
})

export default router