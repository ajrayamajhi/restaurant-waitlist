import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServerClient } from '@/lib/supabase'
import { getAvgMinutesPerParty } from '@/lib/waittime'
import { sendConfirmationSMS } from '@/lib/twilio'
import { WaitlistEntry, WaitlistEntryWithMeta } from '@/types/waitlist'

const joinSchema = z.object({
  name: z.string().min(1).max(100),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Invalid phone number'),
  party_size: z.number().int().min(1).max(20),
})

function normalizePhone(phone: string): string {
  // Ensure E.164 format
  if (phone.startsWith('+')) return phone
  return `+1${phone.replace(/\D/g, '')}`
}

async function annotateEntries(
  entries: WaitlistEntry[],
  avgWait: number
): Promise<WaitlistEntryWithMeta[]> {
  return entries.map((entry, index) => ({
    ...entry,
    position: index + 1,
    estimated_wait_minutes: (index + 1) * avgWait,
  }))
}

export async function GET() {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('waitlist_entries')
    .select('*')
    .in('status', ['waiting', 'notified'])
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const avgWait = await getAvgMinutesPerParty()
  const entries = await annotateEntries((data as WaitlistEntry[]) ?? [], avgWait)

  return NextResponse.json({ entries, avg_wait_minutes: avgWait })
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = joinSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { name, party_size } = parsed.data
  const phone = normalizePhone(parsed.data.phone)

  const supabase = createServerClient()
  const { data: inserted, error } = await supabase
    .from('waitlist_entries')
    .insert({ name, phone, party_size })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Compute position for this new entry
  const { count } = await supabase
    .from('waitlist_entries')
    .select('*', { count: 'exact', head: true })
    .in('status', ['waiting', 'notified'])
    .lte('created_at', inserted.created_at)

  const position = count ?? 1
  const avgWait = await getAvgMinutesPerParty()
  const estimated_wait_minutes = position * avgWait

  try {
    await sendConfirmationSMS(phone, name, position, estimated_wait_minutes)
  } catch (smsError) {
    console.error('SMS failed:', smsError)
    // Don't fail the whole request if SMS fails
  }

  return NextResponse.json(
    { entry: { ...inserted, position, estimated_wait_minutes } },
    { status: 201 }
  )
}
