import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase'
import { sendReadySMS } from '@/lib/twilio'

const patchSchema = z.object({
  action: z.enum(['notify', 'seat', 'cancel']),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const body = await req.json().catch(() => null)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createServerClient()

  // Fetch existing entry
  const { data: entry, error: fetchError } = await supabase
    .from('waitlist_entries')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !entry) {
    return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
  }

  const { action } = parsed.data
  const updates: Record<string, unknown> = {}

  if (action === 'notify') {
    updates.status = 'notified'
    updates.notified_at = new Date().toISOString()
  } else if (action === 'seat') {
    updates.status = 'seated'
    updates.seated_at = new Date().toISOString()
  } else {
    updates.status = 'cancelled'
  }

  const { data: updated, error: updateError } = await supabase
    .from('waitlist_entries')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

  if (action === 'notify') {
    try {
      await sendReadySMS(entry.phone, entry.name, entry.party_size)
    } catch (smsError) {
      console.error('SMS failed:', smsError)
    }
  }

  return NextResponse.json({ entry: updated })
}
