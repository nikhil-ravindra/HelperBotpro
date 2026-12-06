import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { onSpeechLevel, speak, stopSpeaking } from '../lib/speech'
import type { Lang, Medicine } from '../lib/types'
import { SpeakerIcon } from './icons'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skel ${className}`} aria-hidden="true" />
}

/** A skeleton shaped like a typical elder screen: title, a large card, two rows. */
export function ElderScreenSkeleton() {
  return (
    <div className="space-y-6 py-6" role="status" aria-label="Loading">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-56 w-full rounded-soft" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-5/6" />
    </div>
  )
}

export function useSpeaking() {
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => {
    const off = onSpeechLevel((_, s) => setSpeaking(s))
    return () => {
      off()
    }
  }, [])
  return speaking
}

/** Big "Listen" button that reads text aloud in the elder's language. */
export function ListenButton({ text, lang, label }: { text: string; lang: Lang; label?: string }) {
  const { t } = useTranslation()
  const [mine, setMine] = useState(false)
  const speaking = useSpeaking()
  const active = mine && speaking
  return (
    <button
      type="button"
      className="btn-quiet text-e-body"
      aria-pressed={active}
      onClick={async () => {
        if (active) {
          stopSpeaking()
          return
        }
        setMine(true)
        await speak(text, lang)
        setMine(false)
      }}
    >
      <SpeakerIcon />
      {active ? t('stop') : (label ?? t('listen'))}
    </button>
  )
}

/** A drawn pill in its real colour and shape, as shown on the strip. */
export function PillGlyph({ med, size = 64 }: { med: Pick<Medicine, 'shape' | 'colour'>; size?: number }) {
  const stroke = '#5E554D'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {med.shape === 'round' && <circle cx="32" cy="32" r="16" fill={med.colour} stroke={stroke} strokeWidth="2" />}
      {med.shape === 'round' && <path d="M20 32h24" stroke={stroke} strokeWidth="1.5" opacity="0.5" />}
      {med.shape === 'oval' && <ellipse cx="32" cy="32" rx="22" ry="13" fill={med.colour} stroke={stroke} strokeWidth="2" />}
      {med.shape === 'oval' && <path d="M32 21v22" stroke={stroke} strokeWidth="1.5" opacity="0.5" />}
      {med.shape === 'capsule' && <rect x="8" y="22" width="48" height="20" rx="10" fill={med.colour} stroke={stroke} strokeWidth="2" />}
      {med.shape === 'sachet' && (
        <>
          <rect x="14" y="10" width="36" height="44" rx="3" fill={med.colour} stroke={stroke} strokeWidth="2" />
          <path d="M14 16h36M14 48h36" stroke={stroke} strokeWidth="1.5" strokeDasharray="3 3" />
        </>
      )}
    </svg>
  )
}

export function ElderTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="pt-4 pb-5">
      <h1 className="text-e-h1 text-ink">{children}</h1>
      {sub && <p className="mt-2 text-e-body text-ink">{sub}</p>}
    </header>
  )
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const fn = () => setReduced(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return reduced
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
