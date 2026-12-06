import { useNavigate } from 'react-router-dom'
import { LANGS } from '../../i18n'
import i18n from '../../i18n'
import { useStore } from '../../lib/store'
import { speak } from '../../lib/speech'
import { SpeakerIcon } from '../../components/icons'
import type { Lang } from '../../lib/types'

/*
  First launch. Each language is written in its own script and can be heard.
  The title is shown in all five languages, so nobody is stuck on English.
*/
const ASK: Record<Lang, string> = {
  kn: 'ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ',
  hi: 'अपनी भाषा चुनिए',
  ta: 'உங்கள் மொழியைத் தேர்ந்தெடுங்கள்',
  te: 'మీ భాషను ఎంచుకోండి',
  en: 'Choose your language',
}

export default function LanguagePicker() {
  const { update } = useStore()
  const nav = useNavigate()
  const choose = (code: Lang) => {
    update((s) => {
      s.profile.lang = code
      s.settings.onboarded = true
    })
    i18n.changeLanguage(code)
    nav('/app')
  }
  return (
    <div className="py-10">
      <h1 className="text-e-h1 text-ink">{ASK.en}</h1>
      <ul className="mt-2 space-y-1 text-e-sm text-ink" aria-label="Choose your language in each language">
        {(['kn', 'hi', 'ta', 'te'] as Lang[]).map((l) => (
          <li key={l} lang={l}>
            {ASK[l]}
          </li>
        ))}
      </ul>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {LANGS.map((l) => (
          <li key={l.code} className="flex items-center gap-3 py-3">
            <button type="button" lang={l.code} onClick={() => choose(l.code)} className="flex min-h-[72px] flex-1 items-center rounded-soft px-2 text-left text-e-h2 font-bold text-ink">
              {l.native}
              {l.code !== 'en' && <span className="ml-3 text-e-sm font-normal text-ink">{l.english}</span>}
            </button>
            <button type="button" aria-label={`Hear ${l.english}`} onClick={() => speak(l.native, l.code)} className="btn-quiet h-[64px] w-[64px] px-0">
              <SpeakerIcon />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
