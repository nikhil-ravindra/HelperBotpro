import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en'
import kn from './kn'
import hi from './hi'
import ta from './ta'
import te from './te'
import type { Lang } from '../lib/types'

export const LANGS: { code: Lang; native: string; english: string; bcp47: string }[] = [
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', bcp47: 'kn-IN' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', bcp47: 'hi-IN' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', bcp47: 'ta-IN' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', bcp47: 'te-IN' },
  { code: 'en', native: 'English', english: 'English', bcp47: 'en-IN' },
]

export const bcp47 = (l: Lang) => LANGS.find((x) => x.code === l)?.bcp47 ?? 'en-IN'

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, kn: { translation: kn }, hi: { translation: hi }, ta: { translation: ta }, te: { translation: te } },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
