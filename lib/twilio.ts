import twilio from 'twilio'

const accountSid = process.env.TWILIO_ACCOUNT_SID!
const authToken = process.env.TWILIO_AUTH_TOKEN!
const fromNumber = process.env.TWILIO_PHONE_NUMBER!
const restaurantName = process.env.RESTAURANT_NAME ?? 'the restaurant'

let client: ReturnType<typeof twilio> | null = null

function getClient() {
  if (!client) client = twilio(accountSid, authToken)
  return client
}

export async function sendConfirmationSMS(
  to: string,
  name: string,
  position: number,
  estimatedWait: number
) {
  await getClient().messages.create({
    to,
    from: fromNumber,
    body: `Hi ${name}! You're #${position} in line at ${restaurantName}. Est. wait: ~${estimatedWait} min. Reply CANCEL to leave the list.`,
  })
}

export async function sendReadySMS(to: string, name: string, partySize: number) {
  await getClient().messages.create({
    to,
    from: fromNumber,
    body: `${name}, your table for ${partySize} is ready at ${restaurantName}! Please check in within 10 minutes.`,
  })
}

export async function sendCancelledSMS(to: string) {
  await getClient().messages.create({
    to,
    from: fromNumber,
    body: `Got it — you've been removed from the waitlist at ${restaurantName}. Hope to see you soon!`,
  })
}
