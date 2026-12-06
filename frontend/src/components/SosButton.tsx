import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { SosIcon } from './icons'

/*
  The one floating element, and the only one with a shadow.
  Press and hold for 2 seconds to avoid accidental triggers. A ring fills while held.
  Keyboard: hold Space or Enter.
*/
const HOLD_MS = 2000

export default function SosButton() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [progress, setProgress] = useState(0)
  const start = useRef<number | null>(null)
  const raf = useRef(0)

  const tick = () => {
    if (start.current === null) return
    const p = Math.min(1, (performance.now() - start.current) / HOLD_MS)
    setProgress(p)
    if (p >= 1) {
      start.current = null
      if (navigator.vibrate) navigator.vibrate(200)
      nav('/app/sos')
      setProgress(0)
      return
    }
    raf.current = requestAnimationFrame(tick)
  }
  const down = () => {
    if (start.current !== null) return
    start.current = performance.now()
    raf.current = requestAnimationFrame(tick)
  }
  const up = () => {
    start.current = null
    cancelAnimationFrame(raf.current)
    setProgress(0)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <button
      type="button"
      aria-label={`${t('sos')}. ${t('sosHold')}`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), down())}
      onKeyUp={up}
      className="no-print relative flex min-h-[52px] select-none items-center justify-center gap-2 overflow-hidden rounded-full bg-alert px-4 text-surface"
      style={{ boxShadow: '0 4px 12px rgba(168,50,42,0.35)', touchAction: 'none' }}
    >
      {/* fills from left to right while held */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${progress * 100}%`, opacity: 0.35 }} />
      <span className="relative flex items-center gap-2">
        <SosIcon size={26} />
        <span className="text-e-sm font-bold leading-tight">{progress > 0 ? t('sosKeepHolding') : t('sos')}</span>
      </span>
    </button>
  )
}
