import type { ReactNode } from 'react'
import type { AppState, DoseStatus } from '../../lib/types'
import { addDays, startOfDay } from '../../lib/seed'

export function PageTitle({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="text-[2rem] leading-tight">{children}</h1>
        {sub && <p className="mt-1 text-ink2">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-xl">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export const btn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-soft border border-line bg-surface px-4 font-bold text-ink hover:border-ink2'
export const btnPrimary = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-soft bg-primary px-4 font-bold text-surface'
export const input = 'min-h-[44px] w-full rounded-soft border border-line bg-surface px-3 text-ink'

/** One small square per day. Taken: filled. Missed: brick red with a cross. Upcoming: outline. */
export function DayStrip({ statuses, labels }: { statuses: (DoseStatus | 'none')[]; labels: string[] }) {
  return (
    <ol className="flex gap-1.5" aria-label="Last 7 days">
      {statuses.map((s, i) => (
        <li key={i} title={`${labels[i]}: ${s === 'none' ? 'not scheduled' : s}`} className="flex flex-col items-center gap-1">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-[6px] border text-[13px] font-bold ${
              s === 'taken' ? 'border-primary bg-primary' : s === 'missed' ? 'border-alert bg-surface text-alert' : s === 'none' ? 'border-transparent' : 'border-line bg-surface'
            }`}
          >
            {s === 'missed' ? '×' : ''}
          </span>
          <span className="text-[12px] text-ink2">{labels[i]}</span>
        </li>
      ))}
    </ol>
  )
}

/** Worst status per medicine per day for the last n days. */
export function adherence(state: AppState, medicineId: string, days = 7, now = new Date()) {
  const labels: string[] = []
  const statuses: (DoseStatus | 'none')[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d0 = addDays(startOfDay(now), -i)
    labels.push(d0.toLocaleDateString('en-IN', { weekday: 'narrow' }))
    const ds = state.doses.filter((d) => d.medicineId === medicineId && new Date(d.scheduledAt) >= d0 && new Date(d.scheduledAt) < addDays(d0, 1))
    if (!ds.length) statuses.push('none')
    else if (ds.some((d) => d.status === 'missed')) statuses.push('missed')
    else if (ds.every((d) => d.status === 'taken')) statuses.push('taken')
    else statuses.push('pending')
  }
  const all = state.doses.filter((d) => d.medicineId === medicineId && new Date(d.scheduledAt) >= addDays(startOfDay(now), -(days - 1)) && new Date(d.scheduledAt) <= now)
  const taken = all.filter((d) => d.status === 'taken').length
  const answered = all.filter((d) => d.status === 'taken' || d.status === 'missed').length
  return { labels, statuses, rate: answered ? Math.round((taken / answered) * 100) : 100 }
}

export const ALERT_LABEL: Record<string, string> = {
  sos: 'Help button pressed',
  inactivity: 'No answer to check-in',
  missed_dose: 'Missed medicine',
  chat_flag: 'Said something worrying',
  scam: 'Possible scam call',
  fall: 'Possible fall',
}
