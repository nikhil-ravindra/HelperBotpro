import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { ChatCircleText, GameController, GearSix, Phone, Pill } from '@phosphor-icons/react'
import { tx } from '../../lib/elderText'
import { useStore } from '../../lib/store'
import { EngineCtx, useReminderEngine } from '../../lib/engine'
import { onNoVoice, speak, stopSpeaking } from '../../lib/speech'
import { useSpeaking, usePrefersReducedMotion } from '../../components/ui'
import { HouseIcon, SpeakerIcon } from '../../components/icons'
import SosButton from '../../components/SosButton'
import ScreenBoundary from '../../components/ScreenBoundary'
import { CheckInPrompt, FallWatcher, ReminderTakeover, RoutinePrompt } from '../../components/Overlays'
import i18n from '../../i18n'
import type { Lang } from '../../lib/types'

/* Each screen registers what "Read aloud" should say. */
const ReadCtx = createContext<(text: string) => void>(() => {})
export function useReadAloud(text: string) {
  const set = useContext(ReadCtx)
  useEffect(() => {
    set(text)
  }, [text, set])
}

export default function ElderLayout() {
  const { state, touch } = useStore()
  const { t } = useTranslation()
  const loc = useLocation()
  const nav = useNavigate()
  const reduced = usePrefersReducedMotion()
  const engine = useReminderEngine()
  const [readText, setReadText] = useState('')
  const speaking = useSpeaking()
  const mainRef = useRef<HTMLElement>(null)
  const lang = state.profile.lang
  const [voiceMissing, setVoiceMissing] = useState(false)
  useEffect(() => {
    let timer = 0
    const off = onNoVoice(() => {
      setVoiceMissing(true)
      clearTimeout(timer)
      timer = window.setTimeout(() => setVoiceMissing(false), 9000)
    })
    return () => {
      off()
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (i18n.language !== lang) i18n.changeLanguage(lang)
    document.documentElement.lang = lang
  }, [lang])

  // Any tap counts as activity for the inactivity check-in
  useEffect(() => {
    const fn = () => touch()
    window.addEventListener('pointerdown', fn)
    return () => window.removeEventListener('pointerdown', fn)
  }, [touch])

  useEffect(() => {
    stopSpeaking()
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [loc.pathname])

  if (!state.settings.onboarded && loc.pathname !== '/app/language') return <Navigate to="/app/language" replace />

  const isHome = loc.pathname === '/app' || loc.pathname === '/app/'
  const isSos = loc.pathname.startsWith('/app/sos')
  const showChrome = !isSos && loc.pathname !== '/app/language'

  return (
    <EngineCtx.Provider value={engine}>
      <ReadCtx.Provider value={setReadText}>
        <div className="elder min-h-screen bg-paper text-ink" data-ts={state.profile.textSize} lang={lang}>
          {showChrome && (
            <header className="no-print sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
              <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2">
                {isHome ? (
                  <Link to="/app/settings" className="btn-quiet min-h-[52px] whitespace-nowrap px-3 text-e-sm" aria-label={t('settings')}>
                    <GearSix size={28} aria-hidden="true" />
                  </Link>
                ) : (
                  <Link to="/app" className="btn-quiet min-h-[52px] whitespace-nowrap px-4 text-e-sm">
                    <HouseIcon />
                    {t('home')}
                  </Link>
                )}
                <button
                  type="button"
                  className="btn-quiet min-h-[52px] whitespace-nowrap px-3 text-e-sm"
                  aria-pressed={speaking}
                  aria-label={speaking ? t('stop') : t('readAloud')}
                  onClick={() => (speaking ? stopSpeaking() : readText && speak(readText, lang))}
                >
                  <SpeakerIcon />
                  <span className="hidden min-[400px]:inline">{speaking ? t('stop') : t('readAloud')}</span>
                </button>
                <SosButton />
              </div>
            </header>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.main
              key={loc.pathname}
              ref={mainRef}
              tabIndex={-1}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22 }}
              className={`mx-auto outline-none ${isHome ? 'w-full max-w-none px-0' : 'max-w-2xl px-5'} ${showChrome ? 'pb-32' : 'pb-10'}`}
            >
              <ScreenBoundary resetKey={loc.pathname}>
                <Outlet />
              </ScreenBoundary>
            </motion.main>
          </AnimatePresence>
          {voiceMissing && (
            <p role="alert" className="fixed inset-x-3 bottom-[104px] z-50 mx-auto max-w-xl rounded-[18px] bg-ink px-5 py-4 text-e-sm font-bold text-surface shadow-xl">
              {tx(lang, 'noVoice')}
            </p>
          )}
          {showChrome && <TabBar lang={lang} />}
          {!isSos && loc.pathname !== '/app/language' && (
            <>
              <ReminderTakeover />
              <RoutinePrompt />
              <CheckInPrompt onNeedHelp={() => nav('/app/sos')} />
              <FallWatcher />
            </>
          )}
        </div>
      </ReadCtx.Provider>
    </EngineCtx.Provider>
  )
}

/* Four big, colourful tabs. Radio, Games, Trivia and News all live under the third one. */
function TabBar({ lang }: { lang: Lang }) {
  const loc = useLocation()
  const tabs = [
    { to: '/app/messages', label: tx(lang, 'tabMessages'), Icon: ChatCircleText, colour: '#3B8FD9', match: ['/app/messages'] },
    { to: '/app/calls', label: tx(lang, 'tabCalls'), Icon: Phone, colour: '#3FA66B', match: ['/app/calls', '/app/people'] },
    { to: '/app/fun', label: tx(lang, 'tabFun'), Icon: GameController, colour: '#8B5CC7', match: ['/app/fun', '/app/radio', '/app/games', '/app/trivia', '/app/news'] },
    { to: '/app/medicines', label: tx(lang, 'tabMedicines'), Icon: Pill, colour: '#E8604C', match: ['/app/medicines'] },
  ]
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
      <ul className="mx-auto grid max-w-2xl grid-cols-4 gap-2">
        {tabs.map(({ to, label, Icon, colour, match }) => {
          const active = match.some((m) => loc.pathname.startsWith(m))
          return (
            <li key={to}>
              <NavLink
                to={to}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-[18px] px-1 text-center font-bold leading-tight"
                style={active ? { background: colour, color: '#fff' } : { background: `${colour}1F`, color: '#2A2522' }}
              >
                <Icon size={30} weight={active ? 'fill' : 'duotone'} style={active ? undefined : { color: colour }} aria-hidden="true" />
                <span className="text-[15px] min-[400px]:text-e-sm">{label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
