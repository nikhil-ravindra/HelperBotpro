import { Link } from 'react-router-dom'
import { Pill, Clock, Smiley, Bell } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { todaysDoses, useNow } from '../../lib/engine'
import { ago } from './FamilyLayout'
import { TILES } from './tiles'

export default function FamilyHome() {
  const { state } = useStore()
  const now = useNow(15000)
  const today = todaysDoses(state.doses, now)
  const due = today.filter((d) => new Date(d.scheduledAt) <= now)
  const taken = due.filter((d) => d.status === 'taken').length
  const missed = today.filter((d) => d.status === 'missed').length
  const open = state.alerts.filter((a) => a.status === 'open').length
  const mood = state.mood.find((m) => m.date === now.toISOString().slice(0, 10))

  const hour = now.getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const stats = [
    { label: 'Medicines today', value: `${taken} of ${due.length}`, note: missed ? `${missed} missed` : 'None missed', Icon: Pill, bg: '#E3F5EA', fg: '#2A7F4F' },
    { label: 'Last active', value: ago(state.settings.lastActivity, now), note: `${state.profile.shortName} using the app`, Icon: Clock, bg: '#E2EFFB', fg: '#2468A8' },
    { label: 'Mood today', value: mood ? { good: 'Good', okay: 'Okay', low: 'Not so good' }[mood.value] : 'Not asked yet', note: `Asked at ${state.profile.checkInTime}`, Icon: Smiley, bg: '#FFF1CF', fg: '#9A6A00' },
    { label: 'Alerts', value: open ? `${open} new` : 'All clear', note: open ? 'Tap Today to see them' : 'Nothing needs you', Icon: Bell, bg: open ? '#FBE0DC' : '#EEE7F8', fg: open ? '#A8322A' : '#5E3C93' },
  ]

  const badge = (to: string) => {
    if (to === '/family/today' && open) return `${open} new`
    return ''
  }

  return (
    <div>
      <h1 className="font-display text-4xl lg:text-5xl">
        {hello}, Arun
      </h1>
      <p className="mt-2 text-xl text-ink2">
        {open
          ? `Amma needs a look: ${open} new alert${open > 1 ? 's' : ''}.`
          : due.length && taken === due.length
            ? 'Amma has taken all her medicines so far today. Everything looks calm.'
            : 'Here is how Amma is doing. Tap a tile to open it.'}
      </p>

      <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, note, Icon, bg, fg }) => (
          <li key={label} className="flex items-center gap-3 rounded-[20px] p-4" style={{ background: bg, color: fg }}>
            <Icon size={34} weight="duotone" className="shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[15px] font-bold uppercase tracking-wide opacity-80">{label}</p>
              <p className="font-display text-2xl text-ink">{value}</p>
              <p className="text-[15px] opacity-90">{note}</p>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-8 text-2xl">What would you like to do?</h2>
      <nav className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Dashboard">
        {TILES.map(({ to, title, blurb, from, to2, Icon }) => {
          const b = badge(to)
          return (
            <Link
              key={to}
              to={to}
              className="tile-lift relative flex min-h-[180px] flex-col justify-between overflow-hidden rounded-[28px] p-7 text-surface"
              style={{ background: `linear-gradient(135deg, ${from}, ${to2})` }}
            >
              <Icon size={110} weight="duotone" className="absolute -bottom-5 -right-5 opacity-25" aria-hidden="true" />
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface/25">
                <Icon size={40} weight="bold" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-3xl leading-tight">{title}</span>
                <span className="mt-1 block text-[17px] opacity-95">{blurb}</span>
              </span>
              {b && <span className="absolute right-5 top-5 rounded-full bg-surface px-3 py-1 text-[15px] font-bold text-ink">{b}</span>}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
