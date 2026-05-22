import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { sendCancelledSMS } from '@/lib/twilio'

// Twilio sends form-encoded POST for inbound SMS
export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const body = formData.get('Body')?.toString().trim().toUpperCase() ?? ''
  const from = formData.get('From')?.toString() ?? ''

  const twimlReply = (message: string) =>
    new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${message}</Message></Response>`,
      { headers: { 'Content-Type': 'text/xml' } }
    )

  if (body !== 'CANCEL') {
    return twimlReply("To leave the waitlist, reply CANCEL.")
  }

  const supabase = createServerClient()
  const { data: entries } = await supabase
    .from('waitlist_entries')
    .select('*')
    .eq('phone', from)
    .in('status', ['waiting', 'notified'])
    .order('created_at', { ascending: false })
    .limit(1)

  const entry = entries?.[0]
  if (!entry) {
    return twimlReply("We couldn't find an active waitlist entry for your number.")
  }

  await supabase
    .from('waitlist_entries')
    .update({ status: 'cancelled' })
    .eq('id', entry.id)

  try {
    await sendCancelledSMS(from)
  } catch {
    // SMS already handled via TwiML reply above
  }

  return twimlReply(`Got it — you've been removed from the waitlist. Hope to see you soon!`)
}
