'use client'

import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { WaitlistEntryWithMeta } from '@/types/waitlist'

type Action = 'notify' | 'seat' | 'cancel'

const STATUS_BADGE: Record<string, string> = {
  waiting: 'bg-blue-100 text-blue-700',
  notified: 'bg-amber-100 text-amber-700',
}

function minutesSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
}

export default function Dashboard() {
  const [entries, setEntries] = useState<WaitlistEntryWithMeta[]>([])
  const [avgWait, setAvgWait] = useState(15)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchQueue = useCallback(async () => {
    const res = await fetch('/api/waitlist')
    const data = await res.json()
    setEntries(data.entries ?? [])
    setAvgWait(data.avg_wait_minutes ?? 15)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchQueue()

    const supabase = createBrowserClient()
    const channel = supabase
      .channel('waitlist-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waitlist_entries' },
        () => fetchQueue()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetchQueue])

  async function handleAction(id: string, action: Action) {
    setActionLoading(`${id}-${action}`)
    try {
      await fetch(`/api/waitlist/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      await fetchQueue()
    } finally {
      setActionLoading(null)
    }
  }

  const waiting = entries.filter(e => e.status === 'waiting').length
  const notified = entries.filter(e => e.status === 'notified').length

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Staff Dashboard</h1>
          <p className="text-sm text-gray-500">Waitlist management</p>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">{waiting}</p>
            <p className="text-gray-500">Waiting</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-amber-600">{notified}</p>
            <p className="text-gray-500">Notified</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-600">~{avgWait}m</p>
            <p className="text-gray-500">Avg wait</p>
          </div>
        </div>
      </header>

      <div className="p-6">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading queue...</div>
        ) : entries.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">🎉</p>
            <p className="text-gray-500 font-medium">No one waiting right now</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Party</th>
                  <th className="px-4 py-3 text-left">Waiting</th>
                  <th className="px-4 py-3 text-left">Est. wait</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(entry => (
                  <tr key={entry.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 font-bold text-gray-700">#{entry.position}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{entry.name}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {entry.party_size} {entry.party_size === 1 ? 'person' : 'people'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {minutesSince(entry.created_at)}m ago
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      ~{entry.estimated_wait_minutes}m
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[entry.status] ?? ''}`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {entry.status === 'waiting' && (
                          <button
                            onClick={() => handleAction(entry.id, 'notify')}
                            disabled={actionLoading !== null}
                            className="px-3 py-1 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors"
                          >
                            {actionLoading === `${entry.id}-notify` ? '...' : 'Notify'}
                          </button>
                        )}
                        {(entry.status === 'waiting' || entry.status === 'notified') && (
                          <button
                            onClick={() => handleAction(entry.id, 'seat')}
                            disabled={actionLoading !== null}
                            className="px-3 py-1 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors"
                          >
                            {actionLoading === `${entry.id}-seat` ? '...' : 'Seated'}
                          </button>
                        )}
                        <button
                          onClick={() => handleAction(entry.id, 'cancel')}
                          disabled={actionLoading !== null}
                          className="px-3 py-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-600 rounded-lg text-xs font-medium transition-colors"
                        >
                          {actionLoading === `${entry.id}-cancel` ? '...' : 'Remove'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
