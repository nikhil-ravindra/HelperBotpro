import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from './store'
import type { DoseEvent, Routine } from './types'
import { atTime, startOfDay } from './seed'

/*
  The reminder and check-in engine that runs on the elder's device.
  Production: FastAPI + APScheduler also sends Web Push at the same times, so a
  reminder arrives even when the app is closed. This hook handles the in-app flow.

  Timings (real / demo mode):
    snooze length          10 min / 15 s
    no answer counts as a snooze after   10 min / 20 s
    after 2 snoozes and no answer        mark missed and tell the family
    inactivity check-in    unanswered for 30 min / 30 s  ->  tell the family
*/

export function useTimings() {
  const { state } = useStore()
  const demo = state.settings.demoMode
  return useMemo(
    () => ({
      snoozeMs: demo ? 15_000 : 10 * 60_000,
      autoSnoozeMs: demo ? 20_000 : 10 * 60_000,
      checkInWaitMs: demo ? 30_000 : 30 * 60_000,
      fallWaitS: 60,
    }),
    [demo],
  )
}

export function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10)
}

export function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export function todaysDoses(doses: DoseEvent[], now = new Date()) {
  const a = startOfDay(now).getTime()
  return doses.filter((d) => {
    const t = new Date(d.scheduledAt).getTime()
    return t >= a && t < a + 864e5
  })
}

export function useReminderEngine() {
  const { state, update, raiseAlert } = useStore()
  const timings = useTimings()
  const now = useNow(2000)
  const raised = useRef(new Set<string>())

  // Doses that are due now and not answered, grouped by slot
  const due = useMemo(() => {
    return todaysDoses(state.doses, now)
      .filter((d) => (d.status === 'pending' || d.status === 'snoozed') && new Date(d.scheduledAt) <= now && (!d.snoozedUntil || new Date(d.snoozedUntil) <= now))
      .sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))
  }, [state.doses, now])

  const activeSlot = due.length ? due[0].slot : null
  const activeDoses = activeSlot ? due.filter((d) => d.slot === activeSlot) : []

  // Mark when a reminder was first shown; handle no-answer escalation
  useEffect(() => {
    if (!activeDoses.length) return
    const first = activeDoses[0]
    if (!first.shownAt) {
      const ids = new Set(activeDoses.map((d) => d.id))
      update((s) => s.doses.forEach((d) => ids.has(d.id) && (d.shownAt = new Date().toISOString())))
      return
    }
    if (now.getTime() - new Date(first.shownAt).getTime() < timings.autoSnoozeMs) return
    const ids = new Set(activeDoses.map((d) => d.id))
    if (first.snoozes >= 2) {
      update((s) =>
        s.doses.forEach((d) => {
          if (ids.has(d.id)) d.status = 'missed'
        }),
      )
      const key = activeDoses.map((d) => d.id).join()
      if (!raised.current.has(key)) {
        raised.current.add(key)
        const names = activeDoses.map((d) => state.medicines.find((m) => m.id === d.medicineId)?.name).join(', ')
        raiseAlert('missed_dose', `${names} (${first.slot}) not taken after 2 reminders.`)
      }
    } else {
      snooze(ids)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDoses.map((d) => d.id + d.shownAt + d.snoozes).join(), now])

  function snooze(ids: Set<string>) {
    const until = new Date(Date.now() + timings.snoozeMs).toISOString()
    update((s) =>
      s.doses.forEach((d) => {
        if (ids.has(d.id)) {
          d.status = 'snoozed'
          d.snoozes += 1
          d.snoozedUntil = until
          d.shownAt = undefined
        }
      }),
    )
  }

  const takeAll = () => {
    const ids = new Set(activeDoses.map((d) => d.id))
    const at = new Date().toISOString()
    update((s) => {
      s.doses.forEach((d) => {
        if (ids.has(d.id)) {
          d.status = 'taken'
          d.respondedAt = at
        }
      })
      s.settings.lastActivity = at
    })
  }

  // Routines: shown once per day at their time (within 30 minutes)
  const routine: Routine | null = useMemo(() => {
    const key = todayKey(now)
    const shown = new Set((state.settings.routinesShown ?? []).filter((x) => x.startsWith(key)))
    return (
      state.routines.find((r) => {
        if (r.days.length && !r.days.includes(now.getDay())) return false
        const at = atTime(now, r.time).getTime()
        return now.getTime() >= at && now.getTime() - at < 30 * 60_000 && !shown.has(`${key}:${r.id}`)
      }) ?? null
    )
  }, [state.routines, state.settings.routinesShown, now])

  const dismissRoutine = () => {
    if (!routine) return
    update((s) => {
      const key = todayKey()
      s.settings.routinesShown = [...(s.settings.routinesShown ?? []).filter((x) => x.startsWith(key)), `${key}:${routine.id}`]
      s.settings.lastActivity = new Date().toISOString()
    })
  }

  // Inactivity check-in at the configured time
  const key = todayKey(now)
  const checkInAt = atTime(now, state.profile.checkInTime)
  const quietSince = new Date(state.settings.lastActivity) < checkInAt
  const checkInDue = state.settings.forceCheckIn || (now >= checkInAt && quietSince && state.settings.checkInPromptedOn !== key)

  const [checkInShownAt, setCheckInShownAt] = useState<number | null>(null)
  useEffect(() => {
    if (checkInDue && checkInShownAt === null) setCheckInShownAt(Date.now())
    if (!checkInDue) setCheckInShownAt(null)
  }, [checkInDue, checkInShownAt])

  useEffect(() => {
    if (!checkInDue || checkInShownAt === null) return
    if (Date.now() - checkInShownAt < timings.checkInWaitMs) return
    update((s) => {
      s.settings.checkInPromptedOn = key
      s.settings.forceCheckIn = false
    })
    raiseAlert('inactivity', `No answer to the ${state.profile.checkInTime} check-in. ${state.profile.shortName} has not used the app since ${new Date(state.settings.lastActivity).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', weekday: 'short' })}.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, checkInDue, checkInShownAt])

  const answerCheckIn = (mood: 'good' | 'okay' | 'low') => {
    update((s) => {
      s.settings.checkInPromptedOn = key
      s.settings.forceCheckIn = false
      s.settings.lastActivity = new Date().toISOString()
      s.mood = [...s.mood.filter((m) => m.date !== key), { date: key, value: mood }]
    })
  }

  return {
    activeSlot,
    activeDoses,
    takeAll,
    snoozeActive: () => snooze(new Set(activeDoses.map((d) => d.id))),
    routine,
    dismissRoutine,
    checkInDue,
    answerCheckIn,
  }
}

/** Demo mode: move the next pending dose so its reminder fires in about 30 seconds. */
export function scheduleDemoReminder(update: ReturnType<typeof useStore>['update']) {
  update((s) => {
    s.settings.demoMode = true
    const now = Date.now()
    const todays = todaysDoses(s.doses).sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))
    // The next unanswered slot, or (late at night) the last slot of the day again
    const next = todays.find((d) => d.status === 'pending' || d.status === 'snoozed') ?? todays[todays.length - 1]
    if (!next) return
    if (next.status !== 'pending' && next.status !== 'snoozed') {
      s.doses.forEach((d) => {
        if (d.slot === next.slot && d.scheduledAt === next.scheduledAt) d.status = 'pending'
      })
    }
    const at = new Date(now + 30_000).toISOString()
    s.doses.forEach((d) => {
      if (d.slot === next.slot && d.scheduledAt === next.scheduledAt && (d.status === 'pending' || d.status === 'snoozed')) {
        d.scheduledAt = at
        d.status = 'pending'
        d.snoozes = 0
        d.snoozedUntil = undefined
        d.shownAt = undefined
      }
    })
  })
}

export type Engine = ReturnType<typeof useReminderEngine>
export const EngineCtx = createContext<Engine | null>(null)
/** The engine runs once in the elder layout; screens read it from context. */
export function useEngine() {
  const e = useContext(EngineCtx)
  if (!e) throw new Error('useEngine outside the elder layout')
  return e
}
