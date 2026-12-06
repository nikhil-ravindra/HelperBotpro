import { pillLooks } from '../lib/pillWords'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useStore } from '../lib/store'
import { useEngine, useTimings } from '../lib/engine'
import { speak } from '../lib/speech'
import { PillGlyph } from './ui'
import { HeartIcon, PhoneIcon } from './icons'
import { ClockCounterClockwise, Check, Drop, PersonSimpleWalk, ForkKnife } from '@phosphor-icons/react'

/*
  Full-screen, gentle takeovers. They never auto-dismiss: the elder answers.
  Only one shows at a time: SOS-like checks first, then medicines, then routines.
*/

function Takeover({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="elder fixed inset-0 z-50 overflow-y-auto bg-paper"
    >
      <div className="mx-auto flex min-h-full max-w-elder flex-col px-6 py-10">{children}</div>
    </motion.div>
  )
}

export function ReminderTakeover() {
  const { t } = useTranslation()
  const { state } = useStore()
  const eng = useEngine()
  const lang = state.profile.lang
  const [ack, setAck] = useState<null | 'taken' | 'snoozed'>(null)
  const spokenFor = useRef('')

  const meds = eng.activeDoses.map((d) => state.medicines.find((m) => m.id === d.medicineId)!).filter(Boolean)
  const key = eng.activeDoses.map((d) => d.id + d.snoozes).join()

  useEffect(() => {
    if (!meds.length || spokenFor.current === key) return
    spokenFor.current = key
    const line = `${t('timeFor', { name: meds.map((m) => m.name).join(', ') })}. ${meds.map((m) => t('itLooksLike', { colour: pillLooks(m, lang) })).join(' ')}`
    speak(line, lang)
  }, [key, meds, lang, t])

  if (ack) {
    return (
      <Takeover label={t(ack === 'taken' ? 'wellDone' : 'willRemind')}>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-e-h1 font-display text-ink">{t(ack === 'taken' ? 'wellDone' : 'willRemind')}</p>
          <button className="btn-primary mt-10 w-full text-e-lg" onClick={() => setAck(null)}>
            {t('okay')}
          </button>
        </div>
      </Takeover>
    )
  }
  if (!meds.length) return null
  const slot = eng.activeDoses[0].slot
  const food = meds.some((m) => m.withFood === 'with') ? t('withFood') : null
  return (
    <Takeover label={t('timeFor', { name: meds.map((m) => m.name).join(', ') })}>
      <p className="eyebrow">{t(`slot_${slot}`)}</p>
      <h1 className="mt-3 text-e-h1 text-ink">{t('timeFor', { name: meds.length === 1 ? meds[0].name : `${meds.length} ${t('tileMedicines').toLowerCase()}` })}</h1>
      <ul className="mt-8 space-y-4">
        {meds.map((m) => (
          <li key={m.id} className="card flex items-center gap-5 p-5">
            <PillGlyph med={m} size={76} />
            <div>
              <p className="text-e-lg font-bold text-ink">{m.name}</p>
              <p className="text-e-body text-ink">{t('itLooksLike', { colour: pillLooks(m, lang) })}</p>
            </div>
          </li>
        ))}
      </ul>
      {food && <p className="mt-6 text-e-body text-ink">{food}</p>}
      <div className="mt-auto space-y-4 pt-10">
        <button
          className="btn-primary min-h-[88px] w-full text-e-h2"
          onClick={() => {
            eng.takeAll()
            setAck('taken')
          }}
        >
          <Check size={36} weight="bold" aria-hidden="true" />
          {t('iTookIt')}
        </button>
        <button
          className="btn-quiet min-h-[72px] w-full text-e-lg"
          onClick={() => {
            eng.snoozeActive()
            setAck('snoozed')
          }}
        >
          <ClockCounterClockwise size={30} aria-hidden="true" />
          {t('remindLater')}
        </button>
      </div>
    </Takeover>
  )
}

const ROUTINE_ICON = { water: Drop, walk: PersonSimpleWalk, meal: ForkKnife, call: PhoneIcon }

export function RoutinePrompt() {
  const { t } = useTranslation()
  const { state } = useStore()
  const eng = useEngine()
  const r = eng.routine
  const spoken = useRef('')
  useEffect(() => {
    if (r && spoken.current !== r.id) {
      spoken.current = r.id
      speak(t(`routine_${r.kind}`), state.profile.lang)
    }
  }, [r, t, state.profile.lang])
  if (!r || eng.activeDoses.length) return null
  const Icon = ROUTINE_ICON[r.kind]
  return (
    <Takeover label={t(`routine_${r.kind}`)}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="text-primary">
          <Icon size={88} />
        </span>
        <h1 className="mt-6 text-e-h1 text-ink">{t(`routine_${r.kind}`)}</h1>
        {!t(`routine_${r.kind}`).toLowerCase().includes(r.title.toLowerCase()) && <p className="mt-3 text-e-body text-ink">{r.title}</p>}
        <button className="btn-primary mt-12 min-h-[80px] w-full text-e-h2" onClick={eng.dismissRoutine}>
          {t('okay')}
        </button>
      </div>
    </Takeover>
  )
}

export function CheckInPrompt({ onNeedHelp }: { onNeedHelp: () => void }) {
  const { t } = useTranslation()
  const { state } = useStore()
  const eng = useEngine()
  const spoken = useRef(false)
  useEffect(() => {
    if (eng.checkInDue && !spoken.current) {
      spoken.current = true
      speak(t('checkInMorning', { name: state.profile.shortName }), state.profile.lang)
    }
  }, [eng.checkInDue, t, state.profile])
  if (!eng.checkInDue || eng.activeDoses.length) return null
  return (
    <Takeover label={t('areYouOkay', { name: state.profile.shortName })}>
      <span className="text-primary">
        <HeartIcon size={56} />
      </span>
      <h1 className="mt-5 text-e-h1 text-ink">{t('checkInMorning', { name: state.profile.shortName })}</h1>
      <div className="mt-auto grid gap-4 pt-10">
        <button className="btn-primary min-h-[80px] text-e-h2" onClick={() => eng.answerCheckIn('good')}>
          {t('moodGood')}
        </button>
        <button className="btn-quiet min-h-[72px] text-e-lg" onClick={() => eng.answerCheckIn('okay')}>
          {t('moodOkay')}
        </button>
        <button className="btn-quiet min-h-[72px] text-e-lg" onClick={() => eng.answerCheckIn('low')}>
          {t('moodLow')}
        </button>
        <button
          className="btn-quiet min-h-[72px] border-alert text-e-lg text-alert"
          onClick={() => {
            eng.answerCheckIn('low')
            onNeedHelp()
          }}
        >
          {t('needHelp')}
        </button>
      </div>
    </Takeover>
  )
}

/*
  Experimental fall check, phones only. A sharp spike in acceleration followed by
  about two seconds of stillness opens an "Are you okay?" prompt. No answer in 60
  seconds raises a fall alert for the family.
*/
export function FallWatcher() {
  const { t } = useTranslation()
  const { state, raiseAlert } = useStore()
  const timings = useTimings()
  const [asking, setAsking] = useState(false)
  const [left, setLeft] = useState(timings.fallWaitS)
  const enabled = state.profile.fallDetection

  useEffect(() => {
    if (!enabled || typeof DeviceMotionEvent === 'undefined') return
    let spikeAt = 0
    const samples: number[] = []
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity
      if (!a || a.x == null || a.y == null || a.z == null) return
      const mag = Math.hypot(a.x, a.y, a.z)
      const now = performance.now()
      if (mag > 30) {
        spikeAt = now
        samples.length = 0
        return
      }
      if (spikeAt && now - spikeAt < 2500) {
        samples.push(mag)
        if (now - spikeAt > 2000 && samples.length > 10) {
          const mean = samples.reduce((x, y) => x + y, 0) / samples.length
          const variance = samples.reduce((x, y) => x + (y - mean) ** 2, 0) / samples.length
          if (variance < 1.5) setAsking(true)
          spikeAt = 0
        }
      }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [enabled])

  useEffect(() => {
    if (!asking) return
    speak(t('areYouOkay', { name: state.profile.shortName }), state.profile.lang)
    setLeft(timings.fallWaitS)
    const id = setInterval(() => setLeft((n) => n - 1), 1000)
    return () => clearInterval(id)
  }, [asking, t, state.profile, timings.fallWaitS])

  useEffect(() => {
    if (asking && left <= 0) {
      setAsking(false)
      raiseAlert('fall', 'Possible fall detected by the phone. No answer for 60 seconds.')
    }
  }, [asking, left, raiseAlert])

  if (!asking) return null
  return (
    <Takeover label={t('areYouOkay', { name: state.profile.shortName })}>
      <h1 className="text-e-h1 text-ink">{t('areYouOkay', { name: state.profile.shortName })}</h1>
      <p className="mt-4 text-e-lg text-ink">{t('fallAsk', { n: left })}</p>
      <div className="mt-auto grid gap-4 pt-10">
        <button className="btn-primary min-h-[88px] text-e-h2" onClick={() => setAsking(false)}>
          {t('imOkay')}
        </button>
        <button
          className="btn-quiet min-h-[72px] border-alert text-e-lg text-alert"
          onClick={() => {
            setAsking(false)
            raiseAlert('fall', 'Possible fall. She pressed "I need help".')
          }}
        >
          {t('needHelp')}
        </button>
      </div>
    </Takeover>
  )
}
