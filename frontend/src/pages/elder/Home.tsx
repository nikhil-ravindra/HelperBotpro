import { Link, useNavigate } from 'react-router-dom'
import { logout } from '../../lib/session'
import { useTranslation } from 'react-i18next'
import { useStore } from '../../lib/store'
import { todaysDoses, useNow } from '../../lib/engine'
import { Companion } from '../../three'
import { PillGlyph } from '../../components/ui'
import { tx } from '../../lib/elderText'
import { useReadAloud } from './ElderLayout'

/*
  Home is just Shanta's companion, large and in the middle. Tapping the bird opens the
  talking screen. Everything else is in the four tabs at the bottom.
*/
export default function Home() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { state } = useStore()
  const now = useNow(30000)
  const lang = state.profile.lang
  const name = state.profile.shortName
  const h = now.getHours()
  const part = h < 12 ? 'greetingMorning' : h < 17 ? 'greetingAfternoon' : 'greetingEvening'
  const greeting = t(part, { name })
  const date = now.toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' })

  const next = todaysDoses(state.doses, now)
    .filter((d) => d.status === 'pending' || d.status === 'snoozed')
    .sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))
  const slot = next[0]
  const meds = slot ? next.filter((d) => d.scheduledAt === slot.scheduledAt).map((d) => state.medicines.find((m) => m.id === d.medicineId)!) : []
  const when = slot ? new Date(slot.scheduledAt).toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' }) : ''
  const nextLine = slot ? t('nextMedicine', { name: meds.map((m) => m.name).join(', '), time: when }) : t('allDoneToday')

  useReadAloud(`${greeting}. ${t('todayIs', { date })}. ${tx(lang, 'tapToTalk')}. ${t('nextUp')}: ${nextLine}`)

  return (
    <div className="bg-sky-home flex min-h-[calc(100svh-76px)] flex-col items-center px-5 pb-4 pt-5 text-center">
      <h1 className="text-e-h1 text-ink">{greeting}</h1>
      <p className="mt-1 text-e-body text-ink">{t('todayIs', { date })}</p>

      <Link to="/app/talk" aria-label={tx(lang, 'tapToTalk')} className="relative my-2 block h-[max(300px,42svh)] w-full max-w-xl">
        <span aria-hidden="true" className="pulse-ring absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun/50" />
        <div className="relative h-full w-full">
          <Companion height="100%" />
        </div>
      </Link>

      <Link to="/app/talk" className="rounded-full bg-gradient-to-r from-coral to-rose px-8 py-4 text-e-lg font-bold text-surface shadow-lg">
        {tx(lang, 'tapToTalk')}
      </Link>

      <Link to="/app/medicines" className="mt-5 flex w-full max-w-xl items-center gap-4 rounded-[20px] bg-surface/90 p-4 text-left shadow">
        {meds[0] && <PillGlyph med={meds[0]} size={48} />}
        <span>
          <span className="block text-e-sm font-bold uppercase tracking-wide text-ink2">{t('nextUp')}</span>
          <span className="block text-e-body font-bold text-ink">{nextLine}</span>
        </span>
      </Link>
      <button
        className="mt-4 rounded-full border-2 border-ink/30 bg-surface/80 px-6 py-3 text-e-sm font-bold text-ink"
        onClick={() => {
          logout()
          nav('/')
        }}
      >
        {tx(lang, 'logout')}
      </button>
    </div>
  )
}
