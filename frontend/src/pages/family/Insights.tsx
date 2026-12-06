import { Link } from 'react-router-dom'
import { FilePdf } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { cluster, computeInsights, weeklyStrip } from '../../lib/insights'
import { addDays, startOfDay } from '../../lib/seed'
import { API_URL } from '../../lib/api'
import { PageTitle, Section, btnPrimary } from './ui'

export default function Insights() {
  const { state } = useStore()
  const notes = computeInsights(state)
  const strip = weeklyStrip(state)
  const max = Math.max(1, ...strip.map((d) => d.total))
  const week0 = addDays(startOfDay(), -6)
  const clusters = cluster(state.questions.filter((q) => new Date(q.createdAt) >= week0)).filter((c) => c.items.length > 1)
  const pdfHref = API_URL ? `${API_URL}/insights/${state.profile.id}/weekly.pdf` : '/family/report'

  return (
    <div>
      <PageTitle
        sub="Patterns worth mentioning to the doctor. This is not a diagnosis."
        action={
          <a className={btnPrimary} href={pdfHref} target="_blank" rel="noreferrer">
            <FilePdf size={20} aria-hidden="true" /> Weekly summary for the doctor
          </a>
        }
      >
        Memory patterns
      </PageTitle>

      {!state.profile.memoryTracking ? (
        <p className="card p-5">Shanta has turned memory help off in her settings. Nothing is being tracked. She can turn it back on at any time.</p>
      ) : (
        <>
          <Section title="Gentle notes">
            {notes.length === 0 ? (
              <p className="card p-4">Nothing unusual this week.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {notes.map((n) => (
                  <li key={n.id} className="py-4">
                    <p className="font-bold">{n.summary}</p>
                    {n.detail && <p className="mt-1 text-ink2">{n.detail}</p>}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 max-w-2xl text-[15px] text-ink2">
              HelperBot always answers repeated questions patiently, as if for the first time. Shanta never sees these notes. Repeated questions can have many ordinary causes, such as poor sleep, worry, a new medicine or simply a quiet day.
            </p>
          </Section>

          <Section title="Questions asked each day">
            <div className="flex items-end gap-3" role="img" aria-label={strip.map((d) => `${d.date.toLocaleDateString('en-IN', { weekday: 'long' })}: ${d.total} questions, ${d.repeats} repeats`).join('; ')}>
              {strip.map((d) => (
                <div key={d.date.toISOString()} className="flex flex-1 flex-col items-center gap-2">
                  <span className="tabular-nums">{d.total}</span>
                  <div className="flex w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-[6px] border border-line bg-surface" style={{ height: 120 }}>
                    <div className="bg-primary" style={{ height: `${((d.total - d.repeats) / max) * 100}%` }} />
                    <div className="order-first bg-accent" style={{ height: `${(d.repeats / max) * 100}%` }} />
                  </div>
                  <span className="text-[14px] text-ink2">{d.date.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex gap-6 text-[15px] text-ink2">
              <span className="flex items-center gap-2">
                <i className="inline-block h-3 w-3 rounded-sm bg-primary" /> new questions
              </span>
              <span className="flex items-center gap-2">
                <i className="inline-block h-3 w-3 rounded-sm bg-accent" /> repeats of an earlier question that day
              </span>
            </p>
          </Section>

          <Section title="Questions that came back this week">
            <table className="w-full text-left">
              <thead className="text-ink2">
                <tr className="border-b border-line">
                  <th className="py-2 font-normal">Question (most common wording)</th>
                  <th className="py-2 font-normal">Times</th>
                  <th className="py-2 font-normal">Days</th>
                </tr>
              </thead>
              <tbody>
                {clusters.map((c) => (
                  <tr key={c.label} className="border-b border-line">
                    <td className="py-3 pr-4">{c.label}</td>
                    <td className="py-3 pr-4 tabular-nums">{c.items.length}</td>
                    <td className="py-3">{[...new Set(c.items.map((i) => new Date(i.createdAt).toLocaleDateString('en-IN', { weekday: 'short' })))].join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[15px] text-ink2">
              {API_URL ? 'Grouped with multilingual sentence embeddings on the server.' : 'Demo mode groups questions by shared words. With the backend running, multilingual sentence embeddings group questions across languages.'}{' '}
              <Link className="underline" to="/family/report">
                Open the printable summary
              </Link>
            </p>
          </Section>
        </>
      )}
    </div>
  )
}
