import type { AppState } from '../../lib/types'
import { computeInsights } from '../../lib/insights'
import { adherence, ALERT_LABEL, DayStrip } from '../family/ui'
import { addDays, startOfDay } from '../../lib/seed'

/* A short, factual one-page summary. Used by the doctor link and the weekly PDF. */
export default function Summary({ state, days, title }: { state: AppState; days: 7 | 30; title: string }) {
  const now = new Date()
  const from = addDays(startOfDay(now), -(days - 1))
  const notes = computeInsights(state, now)
  const alerts = state.alerts.filter((a) => new Date(a.createdAt) >= from)
  const p = state.profile
  return (
    <article className="print-page mx-auto max-w-3xl rounded-soft border border-line bg-surface p-8 text-[15px] leading-relaxed text-ink md:p-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="eyebrow">{title}</p>
          <h1 className="mt-1 text-[1.9rem] leading-tight">{p.name}</h1>
          <p className="text-ink2">
            {p.age} years, {p.city}. Lives alone.
          </p>
        </div>
        <p className="text-right text-ink2">
          {from.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} to {now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          <br />
          Prepared by HelperBot for Dr. Meera Iyer
        </p>
      </header>

      <section className="mt-6">
        <h2 className="text-lg">Medicines and adherence</h2>
        <table className="mt-2 w-full text-left">
          <thead className="text-ink2">
            <tr className="border-b border-line">
              <th className="py-1.5 font-normal">Medicine</th>
              <th className="py-1.5 font-normal">Schedule</th>
              <th className="py-1.5 font-normal">Taken</th>
              {days === 7 && <th className="py-1.5 font-normal">Last 7 days</th>}
            </tr>
          </thead>
          <tbody>
            {state.medicines.map((m) => {
              const a = adherence(state, m.id, days, now)
              return (
                <tr key={m.id} className="border-b border-line" style={{ breakInside: 'avoid' }}>
                  <td className="py-2 pr-3">
                    <strong>{m.name}</strong> {m.dose}
                  </td>
                  <td className="py-2 pr-3">
                    {m.timing.join(', ')}
                    {m.days.length ? ', weekly' : ''}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">{a.rate}%</td>
                  {days === 7 && (
                    <td className="py-2">
                      <DayStrip statuses={a.statuses} labels={a.labels} />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className="text-lg">Patterns worth mentioning</h2>
        <p className="text-ink2">Observations from everyday conversation. Not a diagnosis.</p>
        {p.memoryTracking ? (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {notes.length ? notes.map((n) => <li key={n.id}>{n.summary}{n.detail ? ` ${n.detail}.` : ''}</li>) : <li>Nothing unusual.</li>}
          </ul>
        ) : (
          <p className="mt-2">Memory help is switched off by the patient.</p>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-lg">Alerts</h2>
        {alerts.length ? (
          <ul className="mt-2 space-y-1">
            {alerts.map((a) => (
              <li key={a.id}>
                <span className="tabular-nums text-ink2">{new Date(a.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span> {ALERT_LABEL[a.type]}: {a.summary}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">None.</p>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-lg">Mood check-ins</h2>
        <p className="mt-1">
          {state.mood
            .filter((m) => new Date(m.date) >= from)
            .map((m) => `${new Date(m.date).toLocaleDateString('en-IN', { weekday: 'short' })}: ${m.value}`)
            .join(', ') || 'No check-ins yet.'}
        </p>
      </section>
      <footer className="mt-8 border-t border-line pt-4 text-[13px] text-ink2">HelperBot gives plain-language explanations only. It never changes doses or makes a diagnosis.</footer>
    </article>
  )
}
