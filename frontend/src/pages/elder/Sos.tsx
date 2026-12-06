import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../../lib/store'
import { API_URL, apiSOS } from '../../lib/api'
import { speak, stopSpeaking } from '../../lib/speech'
import { PhoneIcon } from '../../components/icons'

/*
  SOS flow. Deliberately has no AI dependency: the countdown, the alert, the
  location and the messages work even if every LLM service is down.
  1. 10 second countdown with a big cancel button
  2. Raise the alert on the dashboard, send SMS/WhatsApp through FastAPI (Twilio)
  3. A calm screen: "Help is coming. Arun has been told." plus one tap to 112
*/

function getLocation(): Promise<{ lat: number; lng: number } | undefined> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(undefined)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }),
      () => resolve(undefined),
      { timeout: 6000, maximumAge: 60000 },
    )
  })
}

export default function Sos() {
  const { t } = useTranslation()
  const { state, raiseAlert } = useStore()
  const nav = useNavigate()
  const [left, setLeft] = useState(10)
  const [phase, setPhase] = useState<'counting' | 'sent' | 'cancelled'>('counting')
  const fired = useRef(false)
  const family = state.contacts.filter((c) => c.isEmergency)
  const first = family[0]?.name ?? ''
  const lang = state.profile.lang

  useEffect(() => {
    if (phase !== 'counting') return
    speak(t('sosCountdown', { n: 10 }), lang)
    const id = setInterval(() => setLeft((n) => n - 1), 1000)
    return () => clearInterval(id)
  }, [phase, t, lang])

  useEffect(() => {
    if (phase !== 'counting' || left > 0 || fired.current) return
    fired.current = true
    setPhase('sent')
    ;(async () => {
      const location = await getLocation()
      const summary = `${state.profile.name} pressed the Help button.`
      raiseAlert('sos', summary, location)
      if (API_URL) {
        apiSOS({ elder_id: state.profile.id, elder_name: state.profile.name, type: 'sos', summary, location }).catch(() => {
          /* the dashboard alert is already raised; the backend retries SMS */
        })
      }
      speak(`${t('sosSent')} ${t('sosToldFamily', { name: first })}`, lang)
    })()
  }, [left, phase, raiseAlert, state.profile, t, lang, first])

  if (phase === 'cancelled') {
    return (
      <div className="flex min-h-[80vh] flex-col justify-center py-10">
        <h1 className="text-e-h1">{t('sosCancelled')}</h1>
        <Link to="/app" className="btn-primary mt-10 min-h-[80px] text-e-h2">
          {t('sosBackHome')}
        </Link>
      </div>
    )
  }

  if (phase === 'sent') {
    return (
      <div className="flex min-h-[85vh] flex-col py-10" role="alert">
        <h1 className="text-e-h1 text-ink">{t('sosSent')}</h1>
        <p className="mt-4 text-e-h2 font-display text-ink">{t('sosToldFamily', { name: family.map((f) => f.name).join(', ') || first })}</p>
        <div className="mt-auto space-y-4 pt-10">
          <a href="tel:112" className="flex min-h-[104px] items-center justify-center gap-4 rounded-soft bg-alert text-e-h2 font-bold text-surface">
            <PhoneIcon size={36} />
            {t('sosCall112')}
          </a>
          {family[0] && (
            <a href={`tel:+${family[0].phone}`} className="btn-primary min-h-[80px] w-full text-e-lg">
              <PhoneIcon />
              {t('callFamily', { name: family[0].name })}
            </a>
          )}
          <button className="btn-quiet min-h-[72px] w-full text-e-lg" onClick={() => nav('/app')}>
            {t('sosBackHome')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[85vh] flex-col py-10" role="alertdialog" aria-label={t('sosCountdown', { n: left })}>
      <h1 className="mt-6 font-display text-[3rem] leading-tight text-ink" aria-live="assertive">
        {t('sosCountdown', { n: left })}
      </h1>
      <div className="mt-8 h-3 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full bg-alert transition-[width] duration-1000 ease-linear" style={{ width: `${(left / 10) * 100}%` }} />
      </div>
      <button
        className="btn-primary mt-auto min-h-[120px] w-full text-e-h2"
        onClick={() => {
          stopSpeaking()
          setPhase('cancelled')
        }}
      >
        {t('sosCancel')}
      </button>
    </div>
  )
}
