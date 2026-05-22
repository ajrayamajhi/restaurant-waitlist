'use client'

import { useState } from 'react'
import { WaitlistEntryWithMeta } from '@/types/waitlist'

type FormState = 'idle' | 'submitting' | 'success' | 'error'

export default function JoinWaitlist() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [state, setState] = useState<FormState>('idle')
  const [result, setResult] = useState<WaitlistEntryWithMeta | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState('submitting')
    setErrorMsg('')

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, party_size: partySize }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error?.formErrors?.[0] ?? 'Something went wrong')
      setResult(data.entry)
      setState('success')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setState('error')
    }
  }

  if (state === 'success' && result) {
    return (
      <main className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center space-y-4">
          <div className="text-6xl">🍽️</div>
          <h1 className="text-2xl font-bold text-gray-800">You&apos;re on the list!</h1>
          <div className="bg-amber-100 rounded-xl p-4 space-y-2">
            <p className="text-4xl font-bold text-amber-700">#{result.position}</p>
            <p className="text-gray-600 text-sm">your place in line</p>
          </div>
          <div className="text-gray-700 space-y-1">
            <p className="font-medium">
              Est. wait: <span className="text-amber-700 font-bold">~{result.estimated_wait_minutes} min</span>
            </p>
            <p className="text-sm text-gray-500">Party of {result.party_size} · {result.name}</p>
          </div>
          <p className="text-xs text-gray-400">
            We&apos;ll text <span className="font-medium">{result.phone}</span> when your table is ready.
            <br />Reply <strong>CANCEL</strong> to leave the list.
          </p>
          <button
            onClick={() => {
              setState('idle')
              setResult(null)
              setName('')
              setPhone('')
              setPartySize(2)
            }}
            className="text-sm text-amber-600 underline"
          >
            Add another party
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full space-y-6">
        <div className="text-center space-y-1">
          <div className="text-4xl">🍽️</div>
          <h1 className="text-2xl font-bold text-gray-800">Join the Waitlist</h1>
          <p className="text-gray-500 text-sm">We&apos;ll text you when your table is ready</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Party size</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPartySize(s => Math.max(1, s - 1))}
                className="w-10 h-10 rounded-full border border-gray-300 text-lg font-bold text-gray-600 hover:bg-gray-100"
              >
                −
              </button>
              <span className="text-xl font-bold text-gray-800 w-6 text-center">{partySize}</span>
              <button
                type="button"
                onClick={() => setPartySize(s => Math.min(20, s + 1))}
                className="w-10 h-10 rounded-full border border-gray-300 text-lg font-bold text-gray-600 hover:bg-gray-100"
              >
                +
              </button>
              <span className="text-sm text-gray-500 ml-1">
                {partySize === 1 ? 'person' : 'people'}
              </span>
            </div>
          </div>

          {state === 'error' && (
            <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={state === 'submitting'}
            className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {state === 'submitting' ? 'Adding you...' : 'Join Waitlist'}
          </button>
        </form>
      </div>
    </main>
  )
}
