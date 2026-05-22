export type WaitlistStatus = 'waiting' | 'notified' | 'seated' | 'cancelled'

export interface WaitlistEntry {
  id: string
  name: string
  phone: string
  party_size: number
  status: WaitlistStatus
  created_at: string
  notified_at: string | null
  seated_at: string | null
}

export interface WaitlistEntryWithMeta extends WaitlistEntry {
  position: number
  estimated_wait_minutes: number
}
