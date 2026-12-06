import type { Lang, Medicine } from './types'

/* "small white round", in the elder's language, built from the pill's colour and shape. */
const COLOUR: Record<string, Record<Lang, string>> = {
  '#F3EFE6': { en: 'white', kn: 'ಬಿಳಿ', hi: 'सफ़ेद', ta: 'வெள்ளை', te: 'తెల్ల' },
  '#FBF8F2': { en: 'white', kn: 'ಬಿಳಿ', hi: 'सफ़ेद', ta: 'வெள்ளை', te: 'తెల్ల' },
  '#EFE3B8': { en: 'pale yellow', kn: 'ತಿಳಿ ಹಳದಿ', hi: 'हल्की पीली', ta: 'வெளிர் மஞ்சள்', te: 'లేత పసుపు' },
  '#E8D9A8': { en: 'yellow', kn: 'ಹಳದಿ', hi: 'पीली', ta: 'மஞ்சள்', te: 'పసుపు' },
  '#E9C9B8': { en: 'pink', kn: 'ಗುಲಾಬಿ', hi: 'गुलाबी', ta: 'இளஞ்சிவப்பு', te: 'గులాబీ' },
  '#E8B27A': { en: 'orange', kn: 'ಕಿತ್ತಳೆ', hi: 'नारंगी', ta: 'ஆரஞ்சு', te: 'నారింజ' },
  '#BFD0DE': { en: 'light blue', kn: 'ತಿಳಿ ನೀಲಿ', hi: 'हल्की नीली', ta: 'வெளிர் நீல', te: 'లేత నీలం' },
  '#C9DCC4': { en: 'light green', kn: 'ತಿಳಿ ಹಸಿರು', hi: 'हल्की हरी', ta: 'வெளிர் பச்சை', te: 'లేత ఆకుపచ్చ' },
}
const SHAPE: Record<Medicine['shape'], Record<Lang, string>> = {
  round: { en: 'round', kn: 'ದುಂಡಗಿನ', hi: 'गोल', ta: 'உருண்டை', te: 'గుండ్రని' },
  oval: { en: 'oval', kn: 'ಅಂಡಾಕಾರದ', hi: 'अंडाकार', ta: 'நீள்வட்ட', te: 'అండాకార' },
  capsule: { en: 'long', kn: 'ಉದ್ದನೆಯ', hi: 'लंबी', ta: 'நீளமான', te: 'పొడవైన' },
  sachet: { en: 'sachet', kn: 'ಸ್ಯಾಶೆ', hi: 'सैशे', ta: 'சாஷே', te: 'సాషే' },
}

export function pillLooks(m: Pick<Medicine, 'colour' | 'shape' | 'colourName'>, lang: Lang) {
  const c = COLOUR[m.colour.toUpperCase()]?.[lang]
  if (!c) return m.colourName
  return lang === 'en' ? `${c} ${SHAPE[m.shape].en}` : `${SHAPE[m.shape][lang]} ${c}`
}
