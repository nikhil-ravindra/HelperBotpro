import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Minus, Newspaper, Pause, Play, Plus, SkipBack, SkipForward, Question } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { GamesIcon, RadioIcon } from '../../components/icons'
import { ElderTitle, Skeleton } from '../../components/ui'
import { VintageRadio } from '../../three'
import { stopSpeaking } from '../../lib/speech'
import { tx } from '../../lib/elderText'
import { useReadAloud } from './ElderLayout'
import type { Lang } from '../../lib/types'

/* The third tab: four big colourful doors. Nothing else on the page. */
export default function Fun() {
  const { t } = useTranslation()
  const { state } = useStore()
  const lang = state.profile.lang
  const doors = [
    { to: '/app/radio', label: t('radio'), Icon: RadioIcon, a: '#F5B83D', b: '#E8604C' },
    { to: '/app/games', label: t('games'), Icon: GamesIcon, a: '#8B5CC7', b: '#E0577F' },
    { to: '/app/trivia', label: tx(lang, 'trivia'), Icon: Question, a: '#3B8FD9', b: '#1F7A8C' },
    { to: '/app/news', label: tx(lang, 'news'), Icon: Newspaper, a: '#3FA66B', b: '#1F7A8C' },
  ]
  useReadAloud(`${t('radioGamesTitle')}. ${doors.map((d) => d.label).join(', ')}`)

  return (
    <div>
      <ElderTitle>{t('radioGamesTitle')}</ElderTitle>
      <nav className="grid grid-cols-2 gap-4">
        {doors.map(({ to, label, Icon, a, b }) => (
          <Link key={to} to={to} className="flex min-h-[170px] flex-col justify-between rounded-[24px] p-5 text-surface shadow-md" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface/25">
              <Icon size={36} weight="bold" />
            </span>
            <span className="text-e-lg font-bold leading-tight">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}

// ---------------------------- Radio ----------------------------

interface Station {
  name: string
  url: string
}
const RB_LANG: Record<Lang, string> = { kn: 'kannada', hi: 'hindi', ta: 'tamil', te: 'telugu', en: 'english' }
/* Languages Shanta can switch between on the radio, whatever language the app is in. */
const RADIO_LANGS: { key: string; native: string }[] = [
  { key: 'kannada', native: 'ಕನ್ನಡ' },
  { key: 'hindi', native: 'हिन्दी' },
  { key: 'tamil', native: 'தமிழ்' },
  { key: 'telugu', native: 'తెలుగు' },
  { key: 'english', native: 'English' },
  { key: 'malayalam', native: 'മലയാളം' },
  { key: 'marathi', native: 'मराठी' },
  { key: 'bengali', native: 'বাংলা' },
  { key: 'punjabi', native: 'ਪੰਜਾਬੀ' },
  { key: 'gujarati', native: 'ગુજરાતી' },
]
const SERVERS = ['de1', 'de2', 'fi1']

async function fetchStations(language: string): Promise<Station[]> {
  for (const s of SERVERS) {
    try {
      const r = await fetch(`https://${s}.api.radio-browser.info/json/stations/search?countrycode=IN&language=${language}&hidebroken=true&order=clickcount&reverse=true&limit=20`)
      if (!r.ok) continue
      const list = (await r.json()) as { name: string; url_resolved: string }[]
      const https = list.filter((x) => x.url_resolved?.startsWith('https://'))
      const seen = new Set<string>()
      const out: Station[] = []
      for (const x of https) {
        const name = x.name.trim().replace(/\s+/g, ' ')
        if (seen.has(name.toLowerCase())) continue
        seen.add(name.toLowerCase())
        out.push({ name, url: x.url_resolved })
        if (out.length === 6) break // a few big favourites, not a search box
      }
      if (out.length) return out
    } catch {
      /* try the next mirror */
    }
  }
  throw new Error('no stations')
}

export function Radio() {
  const { t } = useTranslation()
  const { state } = useStore()
  const lang = state.profile.lang
  const [radioLang, setRadioLang] = useState(RB_LANG[lang])
  const [stations, setStations] = useState<Station[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.7)
  const audio = useRef<HTMLAudioElement | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const levelRef = useRef(0)
  const raf = useRef(0)

  useEffect(() => {
    fetchStations(radioLang)
      .then(setStations)
      .catch(() => setFailed(true))
  }, [radioLang])

  const pickLang = (key: string) => {
    if (key === radioLang) return
    audio.current?.pause()
    levelRef.current = 0
    setPlaying(false)
    setStations(null)
    setFailed(false)
    setIndex(0)
    setRadioLang(key)
  }

  useEffect(
    () => () => {
      audio.current?.pause()
      cancelAnimationFrame(raf.current)
      ctx.current?.close()
    },
    [],
  )

  const station = stations?.[index]
  useReadAloud(station ? `${t('radio')}. ${station.name}. ${t('turnDial')}` : t('radioLoading'))

  function start(url: string) {
    stopSpeaking()
    audio.current?.pause()
    cancelAnimationFrame(raf.current)
    const a = new Audio()
    audio.current = a
    // Try with CORS so the grille can follow the sound. Many stations do not send
    // CORS headers; then we play without the analyser and use a gentle fake pulse.
    a.crossOrigin = 'anonymous'
    a.volume = volume
    a.src = url
    let analysed = false
    const fakePulse = () => {
      const tick = () => {
        levelRef.current = a.paused ? 0 : 0.15 + Math.abs(Math.sin(performance.now() / 260)) * 0.2
        raf.current = requestAnimationFrame(tick)
      }
      tick()
    }
    a.onerror = () => {
      if (a.crossOrigin) {
        a.removeAttribute('crossorigin')
        a.src = url
        a.play().then(fakePulse).catch(() => setPlaying(false))
      } else setPlaying(false)
    }
    a.play()
      .then(() => {
        try {
          ctx.current ??= new AudioContext()
          const src = ctx.current.createMediaElementSource(a)
          const an = ctx.current.createAnalyser()
          an.fftSize = 512
          src.connect(an)
          an.connect(ctx.current.destination)
          const buf = new Uint8Array(an.frequencyBinCount)
          analysed = true
          const tick = () => {
            an.getByteFrequencyData(buf)
            let sum = 0
            for (let i = 2; i < 40; i++) sum += buf[i]
            levelRef.current = Math.min(1, sum / (38 * 200))
            raf.current = requestAnimationFrame(tick)
          }
          tick()
        } catch {
          if (!analysed) fakePulse()
        }
        setPlaying(true)
      })
      .catch(() => {
        /* onerror handles the retry */
      })
  }

  const setVol = (v: number) => {
    const n = Math.min(1, Math.max(0, v))
    setVolume(n)
    if (audio.current) audio.current.volume = n
  }

  const toggle = () => {
    if (!station) return
    if (playing) {
      audio.current?.pause()
      levelRef.current = 0
      setPlaying(false)
    } else start(station.url)
  }
  const go = (i: number) => {
    if (!stations) return
    const n = (i + stations.length) % stations.length
    setIndex(n)
    if (playing) start(stations[n].url)
  }

  return (
    <div>
      <ElderTitle>{t('radio')}</ElderTitle>
      <div className="-mx-5 mb-4 overflow-x-auto px-5" role="group" aria-label={t('radio')}>
        <ul className="flex gap-2 pb-2">
          {RADIO_LANGS.map((l) => (
            <li key={l.key}>
              <button
                onClick={() => pickLang(l.key)}
                aria-pressed={radioLang === l.key}
                className={`min-h-[56px] whitespace-nowrap rounded-full border-2 px-5 text-e-body font-bold ${radioLang === l.key ? 'border-grape bg-grape text-surface' : 'border-line bg-surface text-ink'}`}
              >
                {l.native}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {stations ? (
        <>
          <div className="-mx-5">
            <VintageRadio stations={stations.map((s) => s.name)} index={index} onIndex={go} levelRef={levelRef} volume={volume} onVolume={setVol} height={300} />
          </div>
          <p className="text-center text-e-body text-ink">{t('turnDial')}</p>
          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-surface p-3" role="group" aria-label={tx(lang, 'volume')}>
            <button className="btn-quiet min-h-[64px] min-w-[64px] px-0" onClick={() => setVol(volume - 0.1)} aria-label={tx(lang, 'quieter')}>
              <Minus size={30} weight="bold" aria-hidden="true" />
            </button>
            <div className="flex-1">
              <p className="text-center text-e-sm font-bold text-ink">
                {tx(lang, 'volume')}: {Math.round(volume * 10)}
              </p>
              <div className="mt-1 h-4 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-gradient-to-r from-sun to-coral" style={{ width: `${volume * 100}%` }} />
              </div>
            </div>
            <button className="btn-quiet min-h-[64px] min-w-[64px] px-0" onClick={() => setVol(volume + 0.1)} aria-label={tx(lang, 'louder')}>
              <Plus size={30} weight="bold" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-4 text-center font-display text-e-h2 text-ink" aria-live="polite">
            {station?.name}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <button className="btn-quiet min-h-[80px] flex-col gap-1 px-2 text-e-sm" onClick={() => go(index - 1)}>
              <SkipBack size={30} aria-hidden="true" />
              {t('prevStation')}
            </button>
            <button className="btn-primary min-h-[80px] flex-col gap-1 px-2 text-e-lg" onClick={toggle}>
              {playing ? <Pause size={34} weight="fill" aria-hidden="true" /> : <Play size={34} weight="fill" aria-hidden="true" />}
              {playing ? t('pause') : t('play')}
            </button>
            <button className="btn-quiet min-h-[80px] flex-col gap-1 px-2 text-e-sm" onClick={() => go(index + 1)}>
              <SkipForward size={30} aria-hidden="true" />
              {t('nextStation')}
            </button>
          </div>
        </>
      ) : failed ? (
        <p className="card p-5 text-e-body">{t('radioOffline')}</p>
      ) : (
        <div role="status" aria-label={t('radioLoading')} className="space-y-5">
          <Skeleton className="h-[260px] w-full rounded-soft" />
          <Skeleton className="mx-auto h-8 w-2/3" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
          <p className="text-center text-e-body">{t('radioLoading')}</p>
        </div>
      )}
    </div>
  )
}
