# Restaurant Waitlist

A full-stack restaurant waitlist app. Customers join via a form and receive SMS updates. Staff manage the queue from a live dashboard.

## Stack

- **Next.js 14** (App Router) + TypeScript
- **Supabase** — Postgres database + real-time subscriptions
- **Twilio** — SMS notifications
- **Tailwind CSS**

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase/schema.sql`
3. Copy your project URL and keys from **Settings > API**

### 2. Twilio

1. Create an account at [twilio.com](https://twilio.com)
2. Get a phone number that supports SMS
3. For CANCEL replies — set the **"A message comes in"** webhook on your Twilio number to:
   ```
   https://your-domain.com/api/cancel
   ```
   Use [ngrok](https://ngrok.com) for local testing: `ngrok http 3000`

### 3. Environment variables

```bash
cp .env.example .env.local
# Fill in your values
```

### 4. Run locally

```bash
npm run dev
```

- Customer join form: `http://localhost:3000`
- Staff dashboard: `http://localhost:3000/dashboard`

## Deploy to Vercel

```bash
npx vercel
```

Add all `.env.local` variables in your Vercel project under **Settings > Environment Variables**.

## Pages

| Path | Who | What |
|---|---|---|
| `/` | Customers | Join the waitlist |
| `/dashboard` | Staff | Live queue management |

## SMS flows

| Event | Message sent |
|---|---|
| Customer joins | Confirmation with queue position + estimated wait |
| Staff clicks Notify | "Your table is ready" alert |
| Customer replies CANCEL | Removed from queue, confirmation sent |
