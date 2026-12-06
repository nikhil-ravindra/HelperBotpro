import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, WarningCircle, Clock, Bell } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { scheduleDemoReminder, todaysDoses, useNow } from '../../lib/engine'
import { computeInsights } from '../../lib/insights'
import { ALERT_LABEL, DayStrip, adherence, btn, btnPrimary } from './ui'
import { ago } from './FamilyLayout'
import { SLOTS } from '../../lib/types'

const SLOT_STYLE: Record<string, { bg: string; fg: string; emoji: string }> = {
  morning: { bg: '#FFF1CF', fg: '#9A6A00', emoji: 'Morning' },
  afternoon: { bg: '#E2EFFB', fg: '#2468A8', emoji: 'Afternoon' },
  evening: { bg: '#FBE3D6', fg: '#B0481F', emoji: 'Evening' },
  night: { bg: '#E9E3F6', fg: '#5E3C93', emoji: 'Night' },
}

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export default function Today() {
  const { state, update, reset } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const now = useNow(10000)
  const p = state.profile
  const today = todaysDoses(state.doses, now)
  const due = today.filter((d) => new Date(d.scheduledAt) <= now)
  const taken = due.filter((d) => d.status === 'taken').length
  const missed = today.filter((d) => d.status === 'missed')
  const alerts = state.alerts.filter((a) => a.status !== 'resolved' && now.getTime() - new Date(a.createdAt).getTime() < 7 * 864e5)
  const notes = computeInsights(state, now).slice(0, 2)
  const med = (id: string) => state.medicines.find((m) => m.id === id)

  const summary = missed.length
    ? `${p.shortName} has missed ${missed.length} medicine${missed.length > 1 ? 's' : ''} today. You may want to call.`
    : due.length === 0
      ? 'No medicines are due yet today.'
      : taken === due.length
        ? `${p.shortName} has taken every medicine that was due so far. Well done, Amma.`
        : `${p.shortName} has taken ${taken} of ${due.length} medicines so far.`

  return (
    <div className="mx-auto max-w-6xl">
      <div className={`rounded-[28px] p-8 text-surface ${missed.length || alerts.some((a) => a.status === 'open') ? 'bg-gradient-to-br from-coral to-rose' : 'bg-gradient-to-br from-leaf to-ocean'}`}>
        <p className="text-[16px] font-bold uppercase tracking-wide opacity-90">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <p className="mt-2 font-display text-3xl leading-snug lg:text-4xl">{summary}</p>
        <p className="mt-3 text-xl opacity-95">
          Last active {ago(state.settings.lastActivity, now)}. {alerts.length ? `${alerts.length} alert${alerts.length > 1 ? 's' : ''} this week.` : 'No alerts this week.'}
        </p>
      </div>

      {alerts.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-2xl">
            <Bell size={28} weight="duotone" className="text-coral" aria-hidden="true" /> Alerts
          </h2>
          <ul className="space-y-3">
            {alerts.map((a) => (
              <li key={a.id} className={`flex flex-wrap items-start justify-between gap-4 rounded-[20px] border p-5 ${a.status === 'open' ? 'border-alert bg-[#FBE0DC]' : 'border-line bg-surface'}`}>
                <div className="max-w-2xl">
                  <p className="flex items-center gap-2 text-xl font-bold">
                    {a.status === 'open' && <span className="inline-block h-3 w-3 rounded-full bg-alert" aria-label="New" />}
                    {ALERT_LABEL[a.type]}
                    <span className="text-[16px] font-normal text-ink2">{ago(a.createdAt, now)}</span>
                  </p>
                  <p className="mt-1">{a.summary}</p>
                  {a.location && (
                    <a className="mt-1 inline-block underline" href={`https://maps.google.com/?q=${a.location.lat},${a.location.lng}`} target="_blank" rel="noreferrer">
                      Open her location on the map
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  {a.status === 'open' && (
                    <button className={btn} onClick={() => update((s) => void (s.alerts.find((x) => x.id === a.id)!.status = 'seen'))}>
                      Mark as seen
                    </button>
                  )}
                  <button className={btn} onClick={() => update((s) => void (s.alerts.find((x) => x.id === a.id)!.status = 'resolved'))}>
                    All sorted
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl">Today&rsquo;s medicines</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {SLOTS.map((slot) => {
            const ds = today.filter((d) => d.slot === slot)
            if (!ds.length) return null
            const st = SLOT_STYLE[slot]
            return (
              <div key={slot} className="rounded-[22px] p-5" style={{ background: st.bg }}>
                <p className="font-bold uppercase tracking-wide" style={{ color: st.fg }}>
                  {st.emoji} <span className="font-normal opacity-80">{time(ds[0].scheduledAt)}</span>
                </p>
                <ul className="mt-3 space-y-2">
                  {ds.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 rounded-soft bg-surface px-4 py-3">
                      <span>
                        <strong>{med(d.medicineId)?.name}</strong> <span className="text-ink2">{med(d.medicineId)?.dose}</span>
                      </span>
                      {d.status === 'taken' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-leaf">
                          <CheckCircle size={22} weight="fill" aria-hidden="true" /> Taken {d.respondedAt && time(d.respondedAt)}
                        </span>
                      ) : d.status === 'missed' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-alert">
                          <WarningCircle size={22} weight="fill" aria-hidden="true" /> Missed
                        </span>
                      ) : d.status === 'snoozed' ? (
                        <span className="text-ink2">Snoozed {d.snoozes} of 2</span>
                      ) : new Date(d.scheduledAt) <= now ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#9A6A00]">
                          <Clock size={22} weight="fill" aria-hidden="true" /> Due now
                        </span>
                      ) : (
                        <span className="text-ink2">Later</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-2xl">This week</h2>
          <Link to="/family/medicines" className="underline">
            Manage medicines
          </Link>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {state.medicines.map((m) => {
            const a = adherence(state, m.id, 7, now)
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-line bg-surface p-4">
                <div>
                  <p className="font-bold">{m.name}</p>
                  <p className={a.rate >= 85 ? 'text-leaf' : 'text-alert'}>{a.rate}% taken</p>
                </div>
                <DayStrip statuses={a.statuses} labels={a.labels} />
              </li>
            )
          })}
        </ul>
      </section>

      {notes.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-2xl">Worth mentioning to the doctor</h2>
            <Link to="/family/insights" className="underline">
              See all
            </Link>
          </div>
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="rounded-[20px] bg-[#EEE7F8] p-5">
                {n.summary}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[15px] text-ink2">These are gentle observations, not a diagnosis.</p>
        </section>
      )}

      <details className="mt-12 rounded-[20px] border border-line bg-surface p-5">
        <summary className="cursor-pointer text-lg font-bold">Presentation controls</summary>
        <div className="mt-4 space-y-4">
          <p>
            Demo mode is <strong>{state.settings.demoMode ? 'on' : 'off'}</strong>. In demo mode, snoozes last 15 seconds and the check-in waits 30 seconds.
          </p>
          <div className="flex flex-wrap gap-3">
            <button className={btnPrimary} onClick={() => scheduleDemoReminder(update)}>
              Fire a reminder in 30 seconds
            </button>
            <button className={btn} onClick={() => update((s) => void ((s.settings.demoMode = true), (s.settings.forceCheckIn = true)))}>
              Run the check-in now
            </button>
            <button className={btn} onClick={() => update((s) => void (s.settings.demoMode = !s.settings.demoMode))}>
              Turn demo mode {state.settings.demoMode ? 'off' : 'on'}
            </button>
            {confirmReset ? (
              <span className="flex flex-wrap items-center gap-3">
                <span>Go back to the starting week? Your changes will be lost.</span>
                <button className={btn} onClick={() => (reset(), setConfirmReset(false))}>
                  Yes, reset
                </button>
                <button className={btn} onClick={() => setConfirmReset(false)}>
                  Keep my changes
                </button>
              </span>
            ) : (
              <button className={btn} onClick={() => setConfirmReset(true)}>
                Reset demo data
              </button>
            )}
          </div>
        </div>
      </details>
    </div>
  )
}
