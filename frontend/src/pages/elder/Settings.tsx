import { useTranslation } from 'react-i18next'
import { useStore } from '../../lib/store'
import { LANGS } from '../../i18n'
import i18n from '../../i18n'
import { ElderTitle } from '../../components/ui'
import { useReadAloud } from './ElderLayout'
import { useNavigate } from 'react-router-dom'
import { logout } from '../../lib/session'
import { tx } from '../../lib/elderText'

/* Text size (3 levels), language, and the plain-language consent for memory help. */
export default function Settings() {
  const { t } = useTranslation()
  const { state, update } = useStore()
  const p = state.profile
  const nav = useNavigate()
  useReadAloud(`${t('settingsTitle')}. ${t('memoryHelp')}. ${t('memoryHelpExplain')}`)

  const sizes: { v: 1 | 2 | 3; label: string }[] = [
    { v: 1, label: t('sizeNormal') },
    { v: 2, label: t('sizeLarge') },
    { v: 3, label: t('sizeLargest') },
  ]

  return (
    <div>
      <ElderTitle>{t('settingsTitle')}</ElderTitle>

      <section className="border-t border-line py-6">
        <h2 className="text-e-h2">{t('textSize')}</h2>
        <div className="mt-4 grid grid-cols-3 gap-3" role="radiogroup" aria-label={t('textSize')}>
          {sizes.map((s) => (
            <button
              key={s.v}
              role="radio"
              aria-checked={p.textSize === s.v}
              onClick={() => update((d) => void (d.profile.textSize = s.v))}
              className={`min-h-[72px] rounded-soft border-2 bg-surface px-2 font-bold text-ink ${p.textSize === s.v ? 'border-primary' : 'border-line'}`}
              style={{ fontSize: `${1.1 + s.v * 0.2}rem` }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className="border-t border-line py-6">
        <h2 className="text-e-h2">{t('language')}</h2>
        <label className="sr-only" htmlFor="lang">
          {t('language')}
        </label>
        <select
          id="lang"
          value={p.lang}
          onChange={(e) => {
            const v = e.target.value as typeof p.lang
            update((d) => void (d.profile.lang = v))
            i18n.changeLanguage(v)
          }}
          className="mt-4 min-h-[64px] w-full rounded-soft border-2 border-line bg-surface px-4 text-e-lg text-ink"
        >
          {LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native}
            </option>
          ))}
        </select>
      </section>

      <section className="border-t border-line py-6">
        <h2 className="text-e-h2">{t('memoryHelp')}</h2>
        <p className="mt-3 text-e-body">{t('memoryHelpExplain')}</p>
        <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('memoryHelp')}>
          {[true, false].map((v) => (
            <button key={String(v)} role="radio" aria-checked={p.memoryTracking === v} onClick={() => update((d) => void (d.profile.memoryTracking = v))} className={`min-h-[72px] rounded-soft border-2 bg-surface text-e-lg font-bold text-ink ${p.memoryTracking === v ? 'border-primary' : 'border-line'}`}>
              {v ? t('memoryOn') : t('memoryOff')}
            </button>
          ))}
        </div>
      </section>

      <section className="border-t border-line py-6">
        <h2 className="text-e-h2">{t('fallCheck')}</h2>
        <p className="mt-3 text-e-body">{t('fallCheckExplain')}</p>
        <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('fallCheck')}>
          {[true, false].map((v) => (
            <button
              key={String(v)}
              role="radio"
              aria-checked={p.fallDetection === v}
              onClick={async () => {
                // iOS asks for motion permission on a tap
                const DME = (typeof DeviceMotionEvent !== 'undefined' ? DeviceMotionEvent : undefined) as unknown as { requestPermission?: () => Promise<string> } | undefined
                if (v && typeof DME?.requestPermission === 'function') await DME.requestPermission().catch(() => 'denied')
                update((d) => void (d.profile.fallDetection = v))
              }}
              className={`min-h-[72px] rounded-soft border-2 bg-surface text-e-lg font-bold text-ink ${p.fallDetection === v ? 'border-primary' : 'border-line'}`}
            >
              {v ? t('memoryOn') : t('memoryOff')}
            </button>
          ))}
        </div>
      </section>
      <section className="border-t border-line py-6">
        <button
          className="btn-quiet min-h-[72px] w-full text-e-lg"
          onClick={() => {
            logout()
            nav('/')
          }}
        >
          {tx(p.lang, 'logout')}
        </button>
      </section>
    </div>
  )
}
