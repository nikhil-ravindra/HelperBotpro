import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, SignOut } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { SESSION_KEY } from './Login'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/engine'
import { logout } from '../../lib/session'
import { TILES } from './tiles'

export function ago(iso: string, now = new Date()) {
  const m = Math.round((now.getTime() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

/*
  Full screen, no sidebar. The home screen is a grid of coloured tiles; every other
  page has one big "All tiles" button to get back.
*/
export default function FamilyLayout() {
  const { state } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const now = useNow(30000)
  const session = sessionStorage.getItem(SESSION_KEY)
  if (!session) return <Navigate to="/" replace />
  const isHome = loc.pathname === '/family' || loc.pathname === '/family/'
  const here = TILES.find((t) => loc.pathname.startsWith(t.to))

  return (
    <div className="min-h-screen w-full bg-cream text-[18px] text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-6 py-3 lg:px-10">
          <div className="flex items-center gap-4">
            {isHome ? (
              <span className="font-display text-3xl">HelperBot</span>
            ) : (
              <Link to="/family" className="inline-flex min-h-[48px] items-center gap-2 rounded-soft bg-ink px-5 font-bold text-surface">
                <ArrowLeft size={22} weight="bold" aria-hidden="true" /> All tiles
              </Link>
            )}
            {!isHome && here && <span className="font-display text-2xl">{here.title}</span>}
          </div>
          <div className="flex items-center gap-4">
            <p className="hidden rounded-full bg-sun/30 px-4 py-1.5 text-[16px] sm:block">
              {state.profile.shortName} was last active <strong>{ago(state.settings.lastActivity, now)}</strong>
            </p>
            <button
              className="inline-flex min-h-[44px] items-center gap-2 rounded-soft border border-line bg-surface px-4 font-bold hover:border-ink2"
              onClick={async () => {
                logout()
                await supabase?.auth.signOut()
                nav('/')
              }}
            >
              <SignOut size={20} aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      </header>
      <main className="w-full px-6 py-8 lg:px-10">
        <div className={isHome ? '' : 'mx-auto max-w-6xl'}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
