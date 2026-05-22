import { createServerClient } from './supabase'

const DEFAULT_WAIT_MINUTES = Number(process.env.DEFAULT_WAIT_MINUTES ?? 15)
const MIN_SAMPLES = 5

export async function getAvgMinutesPerParty(): Promise<number> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('waitlist_entries')
    .select('created_at, seated_at')
    .eq('status', 'seated')
    .not('seated_at', 'is', null)
    .order('seated_at', { ascending: false })
    .limit(10)

  if (!data || data.length < MIN_SAMPLES) return DEFAULT_WAIT_MINUTES

  const totalMinutes = data.reduce((sum, row) => {
    const waited =
      (new Date(row.seated_at).getTime() - new Date(row.created_at).getTime()) / 60000
    return sum + waited
  }, 0)

  return Math.round(totalMinutes / data.length)
}
