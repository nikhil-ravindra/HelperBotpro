import { pillLooks } from '../../lib/pillWords'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CaretRight } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { todaysDoses, useNow } from '../../lib/engine'
import { PillOrganiser } from '../../three'
import type { Cell, CellStatus } from '../../three/PillOrganiser3D'
import { ListenButton, PillGlyph, ElderTitle } from '../../components/ui'
import { addDays, startOfDay } from '../../lib/seed'
import { SLOTS } from '../../lib/types'
import type { DoseStatus, Explanation, Lang, Slot } from '../../lib/types'
import { useReadAloud } from './ElderLayout'
import { API_URL, apiExplain } from '../../lib/api'
import { useEffect } from 'react'

const locale = (l: Lang) => (l === 'en' ? 'en-IN' : `${l}-IN`)

function StatusWord({ status, due }: { status: DoseStatus; due: boolean }) {
  const { t } = useTranslation()
  if (status === 'taken') return <span className="font-bold text-primary">{t('taken')}</span>
  if (status === 'missed') return <span className="font-bold text-alert">{t('missed')}</span>
  if (due) return <span className="rounded-full border-2 border-accent px-3 font-bold text-ink">{t('due')}</span>
  return <span className="text-ink">{t('later')}</span>
}

export default function Medicines() {
  const { t } = useTranslation()
  const { state } = useStore()
  const now = useNow(15000)
  const lang = state.profile.lang
  const [picked, setPicked] = useState<Cell | null>(null)

  const today = todaysDoses(state.doses, now)
  const bySlot = SLOTS.map((slot) => ({ slot, doses: today.filter((d) => d.slot === slot) })).filter((g) => g.doses.length)
  const firstOpen = today.filter((d) => d.status === 'pending' || d.status === 'snoozed').sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))[0]

  // Seven columns: the last six days and today
  const { cells, labels } = useMemo(() => {
    const d0 = addDays(startOfDay(now), -6)
    const cells: Cell[] = []
    const labels: string[] = []
    for (let i = 0; i < 7; i++) {
      const day = addDays(d0, i)
      labels.push(day.toLocaleDateString(locale(lang), { weekday: 'short' }))
      const a = day.getTime()
      const dayDoses = state.doses.filter((d) => {
        const x = new Date(d.scheduledAt).getTime()
        return x >= a && x < a + 864e5
      })
      for (const slot of SLOTS) {
        const ds = dayDoses.filter((d) => d.slot === slot)
        if (!ds.length) continue
        let status: CellStatus = 'pending'
        if (ds.some((d) => d.status === 'missed')) status = 'missed'
        else if (ds.every((d) => d.status === 'taken')) status = 'taken'
        else if (firstOpen && i === 6 && slot === firstOpen.slot) status = 'current'
        cells.push({ day: i, slot, status, pills: ds.map((d) => state.medicines.find((m) => m.id === d.medicineId)!).filter(Boolean) })
      }
    }
    return { cells, labels }
  }, [state.doses, state.medicines, now, lang, firstOpen])

  const summary = bySlot
    .map((g) => `${t(`slot_${g.slot}`)}: ${g.doses.map((d) => `${state.medicines.find((m) => m.id === d.medicineId)?.name}, ${d.status === 'taken' ? t('taken') : d.status === 'missed' ? t('missed') : t('later')}`).join('. ')}`)
    .join('. ')
  useReadAloud(`${t('medsTitle')}. ${summary}`)

  return (
    <div>
      <ElderTitle>{t('medsTitle')}</ElderTitle>

      <ol className="divide-y divide-line border-y border-line">
        {bySlot.map((g) => (
          <li key={g.slot} className="py-5">
            <h2 className="flex items-baseline justify-between">
              <span className="text-e-h2 text-ink">{t(`slot_${g.slot}`)}</span>
              <span className="text-e-body text-ink">{new Date(g.doses[0].scheduledAt).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit' })}</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {g.doses.map((d) => {
                const m = state.medicines.find((x) => x.id === d.medicineId)!
                const due = firstOpen?.slot === d.slot && new Date(d.scheduledAt) <= now
                return (
                  <li key={d.id}>
                    <Link to={`/app/medicines/${m.id}`} className="flex min-h-[72px] items-center gap-4 rounded-soft py-1 text-ink">
                      <PillGlyph med={m} size={52} />
                      <span className="flex-1">
                        <span className="block text-e-lg font-bold">{m.name}</span>
                        <span className="block text-e-sm">{m.explanation[lang]?.purpose ?? m.purposePlain}</span>
                      </span>
                      <span className="text-e-sm">
                        <StatusWord status={d.status} due={due} />
                      </span>
                      <CaretRight size={24} aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ol>

      <section className="mt-10" aria-labelledby="pillbox">
        <h2 id="pillbox" className="text-e-h2 text-ink">
          {t('pillBox')}
        </h2>
        <p className="mt-1 text-e-body text-ink">{t('pillBoxHint')}</p>
        <div className="mt-2 -mx-5">
          <PillOrganiser cells={cells} dayLabels={labels} onSelect={setPicked} height={320} />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-e-sm text-ink" aria-hidden="true">
          <span className="flex items-center gap-2">
            <i className="inline-block h-4 w-4 rounded border-2 border-accent" /> {t('due')}
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block h-4 w-4 rounded bg-primary" /> {t('taken')}
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block h-4 w-4 rounded bg-alert" /> {t('missed')}
          </span>
        </div>
        {picked && (
          <div className="card mt-4 p-5" role="status">
            <p className="text-e-lg font-bold">
              {labels[picked.day]}, {t(`slot_${picked.slot}`)}: {picked.status === 'taken' ? t('taken') : picked.status === 'missed' ? t('missed') : picked.status === 'current' ? t('due') : t('later')}
            </p>
            <ul className="mt-3 space-y-2">
              {picked.pills.map((p) => {
                const m = state.medicines.find((x) => x.id === p.id)!
                return (
                  <li key={p.id} className="flex items-center gap-3 text-e-body">
                    <PillGlyph med={m} size={40} /> {m.name}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}

export function MedicineDetail() {
  const { id } = useParams()
  const { t } = useTranslation()
  const { state, update } = useStore()
  const lang = state.profile.lang
  const m = state.medicines.find((x) => x.id === id)
  const [loading, setLoading] = useState(false)
  const ex: Explanation | undefined = m?.explanation[lang] ?? m?.explanation.en

  // Ask the backend for a plain-language explanation in this language if we lack one
  useEffect(() => {
    if (!m || m.explanation[lang] || !API_URL) return
    setLoading(true)
    apiExplain(m.name, m.dose, lang)
      .then((e) =>
        update((s) => {
          const x = s.medicines.find((y) => y.id === m.id)
          if (x) x.explanation[lang] = e
        }),
      )
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [m, lang, update])

  const food = m?.withFood === 'with' ? t('withFood') : m?.withFood === 'without' ? t('withoutFood') : t('anyFood')
  const readText = ex ? `${m?.name}. ${t('forWhat')}: ${ex.purpose} ${t('howToTake')}: ${ex.how} ${food}. ${t('watchFor')}: ${ex.watch} ${t('explanationOnly')}` : ''
  useReadAloud(readText)
  if (!m) return null
  const slotList = m.timing.map((s: Slot) => t(`slot_${s}`)).join(', ')

  return (
    <article>
      <ElderTitle sub={`${m.dose}. ${slotList}`}>{m.name}</ElderTitle>
      <div className="flex items-center gap-5">
        <PillGlyph med={m} size={96} />
        <p className="text-e-lg text-ink">{t('itLooksLike', { colour: pillLooks(m, lang) })}</p>
      </div>
      {loading && <p className="mt-6 text-e-body">{t('loading')}</p>}
      {ex && (
        <dl className="mt-8 divide-y divide-line border-y border-line">
          <div className="py-5">
            <dt className="eyebrow">{t('forWhat')}</dt>
            <dd className="mt-2 text-e-lg text-ink">{ex.purpose}</dd>
          </div>
          <div className="py-5">
            <dt className="eyebrow">{t('howToTake')}</dt>
            <dd className="mt-2 text-e-body text-ink">
              {ex.how} {food}.
            </dd>
          </div>
          <div className="py-5">
            <dt className="eyebrow">{t('watchFor')}</dt>
            <dd className="mt-2 text-e-body text-ink">{ex.watch}</dd>
          </div>
        </dl>
      )}
      <p className="mt-6 rounded-soft border border-line bg-surface p-4 text-e-body font-bold text-ink">{t('explanationOnly')}</p>
      <div className="mt-6">
        <ListenButton text={readText} lang={lang} />
      </div>
    </article>
  )
}
