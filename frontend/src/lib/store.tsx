import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Alert, AlertType, AppState, DoseEvent } from './types'
import { addDays, buildSeed, dosesForDay, startOfDay, uid } from './seed'

/*
  Demo store. In demo mode all data lives in localStorage and is shared between
  tabs with BroadcastChannel, which stands in for Supabase realtime: open the
  elder app and the family dashboard side by side and they stay in step.
  When VITE_API_URL is set, lib/api.ts also sends each change to FastAPI.
*/

const KEY = 'helperbot-state-v4'
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('helperbot') : null

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.version === 3) return rollForward({ ...s, thread: s.thread ?? [] })
    }
  } catch {
    /* storage can be unavailable in private modes */
  }
  return buildSeed()
}

/** Make sure every day up to today has its dose events, and close very old pending ones. */
function rollForward(s: AppState): AppState {
  const today = startOfDay()
  const have = new Set(s.doses.map((d) => d.id))
  const latest = s.doses.reduce((m, d) => (d.scheduledAt > m ? d.scheduledAt : m), '')
  let day = latest ? startOfDay(new Date(latest)) : addDays(today, -1)
  const added: DoseEvent[] = []
  while (day <= today) {
    for (const d of dosesForDay(s.medicines, day)) if (!have.has(d.id)) added.push(d)
    day = addDays(day, 1)
  }
  const cutoff = Date.now() - 3 * 3600 * 1000
  const doses = [...s.doses, ...added].map((d) =>
    (d.status === 'pending' || d.status === 'snoozed') && new Date(d.scheduledAt).getTime() < cutoff ? { ...d, status: 'missed' as const } : d,
  )
  return { ...s, doses }
}

function save(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* quota: voice notes can be large; the in-memory state still works */
  }
}

interface StoreValue {
  state: AppState
  update: (fn: (draft: AppState) => void) => void
  reset: () => void
  raiseAlert: (type: AlertType, summary: string, location?: Alert['location']) => Alert
  touch: () => void
}

const Ctx = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const stateRef = useRef(state)
  stateRef.current = state

  // Persist the seed on first run so every tab starts from the same week
  useEffect(() => {
    if (!localStorage.getItem(KEY)) save(stateRef.current)
  }, [])

  useEffect(() => {
    if (!channel) return
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'state') setState(e.data.state as AppState)
    }
    channel.addEventListener('message', onMsg)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setState(JSON.parse(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => {
      channel.removeEventListener('message', onMsg)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const commit = useCallback((next: AppState) => {
    stateRef.current = next
    setState(next)
    save(next)
    channel?.postMessage({ type: 'state', state: next })
  }, [])

  const update = useCallback(
    (fn: (draft: AppState) => void) => {
      const draft = structuredClone(stateRef.current)
      fn(draft)
      commit(draft)
    },
    [commit],
  )

  const reset = useCallback(() => commit(buildSeed()), [commit])

  const raiseAlert = useCallback(
    (type: AlertType, summary: string, location?: Alert['location']) => {
      const alert: Alert = { id: uid('al'), type, summary, createdAt: new Date().toISOString(), status: 'open', location }
      update((d) => {
        d.alerts.unshift(alert)
      })
      return alert
    },
    [update],
  )

  const touch = useCallback(() => {
    // Activity marks feed the inactivity check-in. Write at most once a minute.
    if (Date.now() - new Date(stateRef.current.settings.lastActivity).getTime() < 60000) return
    update((d) => {
      d.settings.lastActivity = new Date().toISOString()
    })
  }, [update])

  const value = useMemo(() => ({ state, update, reset, raiseAlert, touch }), [state, update, reset, raiseAlert, touch])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside StoreProvider')
  return v
}
