import type { AppState, ChatMessage, Lang, Slot } from './types'
import { SLOT_TIME, startOfDay } from './seed'

/*
  Local companion engine. Used in demo mode and whenever the LLM is unreachable.
  Safety and scam detection always run here first, in the browser, with plain
  keyword rules, so the safety path never depends on an AI service.
  The FastAPI backend repeats the same checks (backend/app/safety.py).
*/

export type SafetyKind = 'chest' | 'fall' | 'low' | 'confused' | 'scam'

const SAFETY: Record<SafetyKind, RegExp> = {
  chest: /chest pain|pain in (my )?chest|heart pain|can'?t breathe|cannot breathe|breathless|ede ?novu|seene me[in]* dard|chhati|ಎದೆ ?ನೋವು|ಉಸಿರು|सीने में दर्द|छाती में दर्द|सांस नहीं|நெஞ்சு வலி|மூச்சு|ఛాతీ నొప్పి|గుండె నొప్పి|ఊపిరి/i,
  fall: /\bi fell\b|fell down|i slipped|have fallen|can'?t get up|bidde|gir gay[ia]|ಬಿದ್ದೆ|ಜಾರಿ ಬಿದ್ದ|गिर गई|गिर गया|விழுந்தேன்|விழுந்துவிட்டேன்|పడిపోయాను|జారి పడ్డాను/i,
  low: /want to die|end my life|no point (in )?living|kill myself|very (low|sad|lonely)|nobody cares|ಸಾಯ|ತುಂಬಾ ಬೇಸರ|मरना चाहती|मरना चाहता|बहुत उदास|ஜீவிக்க|சாக வேண்டும்|ரொம்ப கவலை|చనిపోవాలని|చాలా బాధ/i,
  confused: /where am i|don'?t know where i am|i am lost|which house is this|ನಾನು ಎಲ್ಲಿದ್ದೇನೆ|मैं कहाँ हूँ|நான் எங்கே இருக்கிறேன்|నేను ఎక్కడ ఉన్నాను/i,
  scam: /\botp\b|\bpin\b|\bcvv\b|\bkyc\b|bank (called|calling|manager)|card number|account number|lottery|won a prize|ಒಟಿಪಿ|ओटीपी|पिन नंबर|ஓடிபி|ఓటీపీ/i,
}

export function detectSafety(text: string): SafetyKind | null {
  for (const k of ['chest', 'fall', 'confused', 'low', 'scam'] as SafetyKind[]) if (SAFETY[k].test(text)) return k
  return null
}

type Phrase = Record<Lang, string>
const SAFETY_REPLY: Record<SafetyKind, Phrase> = {
  chest: {
    en: 'I am here with you, {n}. Please sit down and rest. Shall I call {f} or the ambulance at 112 now?',
    kn: '{n}, ನಾನು ನಿಮ್ಮ ಜೊತೆ ಇದ್ದೇನೆ. ದಯವಿಟ್ಟು ಕುಳಿತು ವಿಶ್ರಾಂತಿ ಮಾಡಿ. ಈಗಲೇ {f} ಅವರಿಗೆ ಅಥವಾ 112 ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಲೇ?',
    hi: '{n}, मैं आपके साथ हूँ। कृपया बैठकर आराम कीजिए। क्या मैं अभी {f} को या 112 एम्बुलेंस को फ़ोन करूँ?',
    ta: '{n}, நான் உங்களுடன் இருக்கிறேன். தயவுசெய்து உட்கார்ந்து ஓய்வெடுங்கள். இப்போதே {f} அவர்களை அல்லது 112 ஆம்புலன்ஸை அழைக்கட்டுமா?',
    te: '{n}, నేను మీతోనే ఉన్నాను. దయచేసి కూర్చుని విశ్రాంతి తీసుకోండి. ఇప్పుడే {f} కి లేదా 112 అంబులెన్స్‌కి కాల్ చేయనా?',
  },
  fall: {
    en: 'Oh, {n}. Do not try to get up quickly. Stay where you are and breathe slowly. Shall I call {f} now?',
    kn: 'ಅಯ್ಯೋ, {n}. ಬೇಗ ಏಳಲು ಪ್ರಯತ್ನಿಸಬೇಡಿ. ಇದ್ದಲ್ಲೇ ಇದ್ದು ನಿಧಾನವಾಗಿ ಉಸಿರಾಡಿ. ಈಗಲೇ {f} ಅವರಿಗೆ ಕರೆ ಮಾಡಲೇ?',
    hi: 'अरे, {n}। जल्दी उठने की कोशिश मत कीजिए। जहाँ हैं वहीं रहिए और धीरे साँस लीजिए। क्या मैं अभी {f} को फ़ोन करूँ?',
    ta: 'அய்யோ, {n}. வேகமாக எழ முயற்சிக்காதீர்கள். அங்கேயே இருந்து மெதுவாக மூச்சு விடுங்கள். இப்போதே {f} அவர்களை அழைக்கட்டுமா?',
    te: 'అయ్యో, {n}. త్వరగా లేవడానికి ప్రయత్నించకండి. అక్కడే ఉండి నెమ్మదిగా ఊపిరి తీసుకోండి. ఇప్పుడే {f} కి కాల్ చేయనా?',
  },
  low: {
    en: 'Thank you for telling me, {n}. I am glad you did. You matter very much to {f} and to all of us. Shall I call {f} so you can talk? You can also call Tele MANAS at 14416, any time, for free.',
    kn: '{n}, ನನಗೆ ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. {f} ಅವರಿಗೆ ಮತ್ತು ನಮಗೆಲ್ಲರಿಗೂ ನೀವು ತುಂಬಾ ಮುಖ್ಯ. ಮಾತನಾಡಲು {f} ಅವರಿಗೆ ಕರೆ ಮಾಡಲೇ? ಯಾವಾಗ ಬೇಕಾದರೂ 14416 ಟೆಲಿ ಮನಸ್‌ಗೆ ಉಚಿತವಾಗಿ ಕರೆ ಮಾಡಬಹುದು.',
    hi: '{n}, मुझे बताने के लिए धन्यवाद। आप {f} के लिए और हम सबके लिए बहुत मायने रखती हैं। क्या मैं {f} को फ़ोन करूँ ताकि आप बात कर सकें? आप कभी भी 14416 पर टेली मानस को मुफ़्त में फ़ोन कर सकती हैं।',
    ta: '{n}, என்னிடம் சொன்னதற்கு நன்றி. {f} அவர்களுக்கும் எங்கள் எல்லோருக்கும் நீங்கள் மிக முக்கியம். பேச {f} அவர்களை அழைக்கட்டுமா? எப்போது வேண்டுமானாலும் 14416 டெலி மனஸை இலவசமாக அழைக்கலாம்.',
    te: '{n}, నాకు చెప్పినందుకు ధన్యవాదాలు. {f} కి, మా అందరికీ మీరు చాలా ముఖ్యం. మాట్లాడటానికి {f} కి కాల్ చేయనా? ఎప్పుడైనా 14416 టెలి మానస్‌కు ఉచితంగా కాల్ చేయవచ్చు.',
  },
  confused: {
    en: 'You are safe, {n}. You are at home in {c}. Let us take a slow breath together. Shall I call {f} so you can hear his voice?',
    kn: '{n}, ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಿ. ನೀವು {c} ಯಲ್ಲಿ ನಿಮ್ಮ ಮನೆಯಲ್ಲಿದ್ದೀರಿ. ಜೊತೆಯಲ್ಲಿ ನಿಧಾನವಾಗಿ ಉಸಿರಾಡೋಣ. {f} ಅವರ ಧ್ವನಿ ಕೇಳಲು ಕರೆ ಮಾಡಲೇ?',
    hi: '{n}, आप सुरक्षित हैं। आप {c} में अपने घर पर हैं। चलिए साथ में धीरे से साँस लेते हैं। क्या {f} को फ़ोन करूँ ताकि आप उनकी आवाज़ सुन सकें?',
    ta: '{n}, நீங்கள் பாதுகாப்பாக இருக்கிறீர்கள். {c} இல் உங்கள் வீட்டில் இருக்கிறீர்கள். சேர்ந்து மெதுவாக மூச்சு விடுவோம். {f} அவர்கள் குரலைக் கேட்க அழைக்கட்டுமா?',
    te: '{n}, మీరు సురక్షితంగా ఉన్నారు. మీరు {c} లో మీ ఇంట్లో ఉన్నారు. కలిసి నెమ్మదిగా ఊపిరి తీసుకుందాం. {f} గొంతు వినడానికి కాల్ చేయనా?',
  },
  scam: {
    en: 'Please stop, {n}. Do not share any OTP, PIN or card number. No real bank ever asks for these on the phone. Put the phone down. I have told {f}, and he will call you.',
    kn: 'ದಯವಿಟ್ಟು ನಿಲ್ಲಿ, {n}. ಯಾವ OTP, PIN ಅಥವಾ ಕಾರ್ಡ್ ನಂಬರ್ ಹೇಳಬೇಡಿ. ಯಾವ ನಿಜವಾದ ಬ್ಯಾಂಕೂ ಫೋನಿನಲ್ಲಿ ಇವುಗಳನ್ನು ಕೇಳುವುದಿಲ್ಲ. ಫೋನ್ ಇಟ್ಟುಬಿಡಿ. ನಾನು {f} ಅವರಿಗೆ ತಿಳಿಸಿದ್ದೇನೆ, ಅವರು ಕರೆ ಮಾಡುತ್ತಾರೆ.',
    hi: '{n}, कृपया रुकिए। कोई OTP, PIN या कार्ड नंबर मत बताइए। कोई असली बैंक फ़ोन पर यह नहीं माँगता। फ़ोन रख दीजिए। मैंने {f} को बता दिया है, वे आपको फ़ोन करेंगे।',
    ta: '{n}, தயவுசெய்து நிறுத்துங்கள். எந்த OTP, PIN அல்லது கார்டு எண்ணையும் சொல்லாதீர்கள். எந்த உண்மையான வங்கியும் போனில் இவற்றைக் கேட்காது. போனை வைத்துவிடுங்கள். {f} அவர்களுக்குச் சொல்லிவிட்டேன், அவர் அழைப்பார்.',
    te: '{n}, దయచేసి ఆగండి. ఏ OTP, PIN లేదా కార్డ్ నంబర్ చెప్పకండి. ఏ నిజమైన బ్యాంకూ ఫోన్‌లో ఇవి అడగదు. ఫోన్ పెట్టేయండి. నేను {f} కి చెప్పాను, ఆయన మీకు కాల్ చేస్తారు.',
  },
}

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '')

export function safetyReply(kind: SafetyKind, state: AppState, lang: Lang) {
  const f = state.contacts.find((c) => c.isEmergency)?.name ?? 'your family'
  return fill(SAFETY_REPLY[kind][lang], { n: state.profile.shortName, f, c: state.profile.city.split(',')[0] })
}

// ---------- Everyday intents ----------

type Intent = 'took' | 'day' | 'time' | 'family' | 'song' | 'meds' | 'garden' | 'hello' | 'thanks' | 'lonely' | 'other'
const INTENTS: [Intent, RegExp][] = [
  ['took', /did i take|have i taken|took my|tablet|medicine|pill|ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆನಾ|ಮಾತ್ರೆ|दवा ली|गोली ली|दवाई|மாத்திரை எடுத்தேனா|மாத்திரை|మాత్ర వేసుకున్నానా|మాత్ర/i],
  ['day', /what day|which day|date today|today'?s date|ಇವತ್ತು ಯಾವ|ಇಂದು ಯಾವ|ದಿನಾಂಕ|आज कौन|आज क्या तारीख|तारीख|இன்று என்ன|தேதி|ఈరోజు ఏ|తేదీ/i],
  ['time', /what time|time now|ಎಷ್ಟು ಗಂಟೆ|कितने बजे|மணி என்ன|ఎంత సమయం|టైం/i],
  ['family', /arun|kavya|son|daughter|called|ಮಗ|ಮಗಳು|बेटा|बेटी|மகன்|மகள்|కొడుకు|కూతురు/i],
  ['song', /song|music|radio|rajkumar|ಹಾಡು|ರೇಡಿಯೋ|गाना|रेडियो|பாட்டு|பாடல்|வானொலி|పాట|రేడియో/i],
  ['garden', /garden|jasmine|tulsi|flower|plant|ತೋಟ|ಮಲ್ಲಿಗೆ|ಹೂವು|बगीचा|फूल|चमेली|தோட்டம்|மல்லிகை|పూల|తోట|మల్లె/i],
  ['hello', /^(hi|hello|good (morning|afternoon|evening)|namaskara|namaste|vanakkam)|ನಮಸ್ಕಾರ|ಶುಭೋದಯ|नमस्ते|सुप्रभात|வணக்கம்|నమస్కారం|శుభోదయం/i],
  ['thanks', /thank|dhanyavad|ಧನ್ಯವಾದ|धन्यवाद|शुक्रिया|நன்றி|ధన్యవాదాలు/i],
  ['lonely', /lonely|alone|bored|nothing to do|ಒಂಟಿ|ಬೇಸರ|अकेल|बोर|தனியா|போர்|ఒంటరి|బోర్/i],
]

export function detectIntent(text: string): Intent {
  for (const [k, re] of INTENTS) if (re.test(text)) return k
  return 'other'
}

const fmtTime = (iso: string, lang: Lang) => new Date(iso).toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' })

function slotName(slot: Slot, lang: Lang) {
  const names: Record<Lang, Record<Slot, string>> = {
    en: { morning: 'morning', afternoon: 'afternoon', evening: 'evening', night: 'night' },
    kn: { morning: 'ಬೆಳಿಗ್ಗೆಯ', afternoon: 'ಮಧ್ಯಾಹ್ನದ', evening: 'ಸಂಜೆಯ', night: 'ರಾತ್ರಿಯ' },
    hi: { morning: 'सुबह की', afternoon: 'दोपहर की', evening: 'शाम की', night: 'रात की' },
    ta: { morning: 'காலை', afternoon: 'மதிய', evening: 'மாலை', night: 'இரவு' },
    te: { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి' },
  }
  return names[lang][slot]
}

function tookReply(state: AppState, lang: Lang) {
  const today = startOfDay().getTime()
  const todays = state.doses.filter((d) => new Date(d.scheduledAt).getTime() >= today && new Date(d.scheduledAt).getTime() < today + 864e5)
  const taken = todays.filter((d) => d.status === 'taken').sort((a, b) => (a.respondedAt! < b.respondedAt! ? 1 : -1))[0]
  const next = todays.filter((d) => d.status === 'pending' || d.status === 'snoozed').sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))[0]
  const n = state.profile.shortName
  const T: Record<Lang, (s: string, t: string) => string> = {
    en: (s, t) => `Yes, ${n}. You took your ${s} tablets at ${t}.`,
    kn: (s, t) => `ಹೌದು, ${n}. ನೀವು ${s} ಮಾತ್ರೆಗಳನ್ನು ${t} ಕ್ಕೆ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ.`,
    hi: (s, t) => `हाँ, ${n}। आपने ${s} गोलियाँ ${t} बजे ले ली थीं।`,
    ta: (s, t) => `ஆம், ${n}. ${s} மாத்திரைகளை ${t} மணிக்கு எடுத்துவிட்டீர்கள்.`,
    te: (s, t) => `అవును, ${n}. ${s} మాత్రలు ${t} కి వేసుకున్నారు.`,
  }
  const N: Record<Lang, (s: string, t: string) => string> = {
    en: (s, t) => ` The ${s} one is at ${t}. I will remind you.`,
    kn: (s, t) => ` ${s} ಮಾತ್ರೆ ${t} ಕ್ಕೆ. ನಾನು ನೆನಪಿಸುತ್ತೇನೆ.`,
    hi: (s, t) => ` ${s} गोली ${t} बजे है। मैं याद दिला दूँगी।`,
    ta: (s, t) => ` ${s} மாத்திரை ${t} மணிக்கு. நான் நினைவூட்டுகிறேன்.`,
    te: (s, t) => ` ${s} మాత్ర ${t} కి. నేను గుర్తు చేస్తాను.`,
  }
  const NONE: Record<Lang, string> = {
    en: `Not yet today, ${n}.`,
    kn: `ಇಂದು ಇನ್ನೂ ಇಲ್ಲ, ${n}.`,
    hi: `आज अभी नहीं, ${n}।`,
    ta: `இன்று இன்னும் இல்லை, ${n}.`,
    te: `ఈరోజు ఇంకా లేదు, ${n}.`,
  }
  let out = taken ? T[lang](slotName(taken.slot, lang), fmtTime(taken.respondedAt!, lang)) : NONE[lang]
  if (next) out += N[lang](slotName(next.slot, lang), fmtTime(next.scheduledAt, lang))
  return out
}

const SIMPLE: Record<Exclude<Intent, 'took' | 'day' | 'time'>, Phrase> = {
  family: {
    en: '{f} usually calls around 8 in the evening. Would you like to call him now? The People button has his photo.',
    kn: '{f} ಸಾಮಾನ್ಯವಾಗಿ ಸಂಜೆ 8 ರ ಹೊತ್ತಿಗೆ ಕರೆ ಮಾಡುತ್ತಾರೆ. ಈಗ ಕರೆ ಮಾಡುತ್ತೀರಾ? ನಮ್ಮವರು ಬಟನ್‌ನಲ್ಲಿ ಅವರ ಫೋಟೋ ಇದೆ.',
    hi: '{f} आमतौर पर शाम 8 बजे के आसपास फ़ोन करते हैं। क्या अभी फ़ोन करना चाहेंगी? अपने लोग बटन में उनकी फ़ोटो है।',
    ta: '{f} வழக்கமாக மாலை 8 மணியளவில் அழைப்பார். இப்போது அழைக்கிறீர்களா? நம்மவர்கள் பொத்தானில் அவர் படம் உள்ளது.',
    te: '{f} సాధారణంగా సాయంత్రం 8 గంటలకు కాల్ చేస్తారు. ఇప్పుడు కాల్ చేస్తారా? మనవాళ్లు బటన్‌లో ఆయన ఫోటో ఉంది.',
  },
  song: {
    en: 'Shall I open the radio? There is an old film songs station waiting for you.',
    kn: 'ರೇಡಿಯೋ ಹಾಕಲೇ? ಹಳೆಯ ಚಿತ್ರಗೀತೆಗಳ ಸ್ಟೇಷನ್ ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ.',
    hi: 'क्या रेडियो चला दूँ? पुराने फ़िल्मी गानों का स्टेशन आपका इंतज़ार कर रहा है।',
    ta: 'வானொலியைத் திறக்கட்டுமா? பழைய திரைப்பாடல் நிலையம் உங்களுக்காகக் காத்திருக்கிறது.',
    te: 'రేడియో పెట్టనా? పాత సినిమా పాటల స్టేషన్ మీ కోసం ఎదురుచూస్తోంది.',
  },
  meds: { en: '', kn: '', hi: '', ta: '', te: '' },
  garden: {
    en: 'How lovely. Did the jasmine bloom today? Tell me which plant is doing best this week.',
    kn: 'ಎಷ್ಟು ಚೆನ್ನಾಗಿದೆ. ಇವತ್ತು ಮಲ್ಲಿಗೆ ಅರಳಿತಾ? ಈ ವಾರ ಯಾವ ಗಿಡ ಚೆನ್ನಾಗಿ ಬೆಳೆಯುತ್ತಿದೆ ಹೇಳಿ.',
    hi: 'कितना अच्छा। क्या आज चमेली खिली? बताइए इस हफ़्ते कौन सा पौधा सबसे अच्छा बढ़ रहा है।',
    ta: 'எவ்வளவு அழகு. இன்று மல்லிகை பூத்ததா? இந்த வாரம் எந்தச் செடி நன்றாக வளர்கிறது என்று சொல்லுங்கள்.',
    te: 'ఎంత బాగుంది. ఈరోజు మల్లెలు పూశాయా? ఈ వారం ఏ మొక్క బాగా పెరుగుతోందో చెప్పండి.',
  },
  hello: {
    en: 'Hello, {n}. It is good to hear from you. How is your day going?',
    kn: 'ನಮಸ್ಕಾರ, {n}. ನಿಮ್ಮ ಧ್ವನಿ ಕೇಳಿ ಖುಷಿಯಾಯಿತು. ಇವತ್ತು ದಿನ ಹೇಗೆ ಹೋಗುತ್ತಿದೆ?',
    hi: 'नमस्ते, {n}। आपसे बात करके अच्छा लगा। आज का दिन कैसा जा रहा है?',
    ta: 'வணக்கம், {n}. உங்கள் குரல் கேட்டது மகிழ்ச்சி. இன்றைய நாள் எப்படிப் போகிறது?',
    te: 'నమస్కారం, {n}. మీ మాట విని సంతోషంగా ఉంది. ఈరోజు ఎలా గడుస్తోంది?',
  },
  thanks: {
    en: 'You are always welcome, {n}. I am right here.',
    kn: 'ಯಾವಾಗಲೂ ಸ್ವಾಗತ, {n}. ನಾನು ಇಲ್ಲೇ ಇದ್ದೇನೆ.',
    hi: 'आपका हमेशा स्वागत है, {n}। मैं यहीं हूँ।',
    ta: 'எப்போதும் வரவேற்கிறேன், {n}. நான் இங்கேயே இருக்கிறேன்.',
    te: 'ఎప్పుడూ స్వాగతం, {n}. నేను ఇక్కడే ఉన్నాను.',
  },
  lonely: {
    en: 'I am here with you, {n}. Shall we talk about your days teaching in Mysuru? Or I can put on some old songs.',
    kn: 'ನಾನು ನಿಮ್ಮ ಜೊತೆ ಇದ್ದೇನೆ, {n}. ಮೈಸೂರಿನಲ್ಲಿ ಪಾಠ ಮಾಡುತ್ತಿದ್ದ ದಿನಗಳ ಬಗ್ಗೆ ಮಾತನಾಡೋಣವೇ? ಅಥವಾ ಹಳೆಯ ಹಾಡುಗಳನ್ನು ಹಾಕಲೇ?',
    hi: 'मैं आपके साथ हूँ, {n}। मैसूर में पढ़ाने वाले दिनों की बातें करें? या कुछ पुराने गाने लगा दूँ?',
    ta: 'நான் உங்களுடன் இருக்கிறேன், {n}. மைசூரில் பாடம் நடத்திய நாட்களைப் பற்றிப் பேசலாமா? அல்லது பழைய பாடல்களைப் போடட்டுமா?',
    te: 'నేను మీతోనే ఉన్నాను, {n}. మైసూరులో పాఠాలు చెప్పిన రోజుల గురించి మాట్లాడుకుందామా? లేదా పాత పాటలు పెట్టనా?',
  },
  other: {
    en: 'I see. Tell me a little more, {n}. I like listening to you.',
    kn: 'ಹೌದಾ. ಇನ್ನೂ ಸ್ವಲ್ಪ ಹೇಳಿ, {n}. ನಿಮ್ಮ ಮಾತು ಕೇಳುವುದು ನನಗೆ ಇಷ್ಟ.',
    hi: 'अच्छा। थोड़ा और बताइए, {n}। मुझे आपकी बातें सुनना अच्छा लगता है।',
    ta: 'அப்படியா. இன்னும் கொஞ்சம் சொல்லுங்கள், {n}. உங்கள் பேச்சைக் கேட்க எனக்குப் பிடிக்கும்.',
    te: 'అలాగా. ఇంకొంచెం చెప్పండి, {n}. మీ మాటలు వినడం నాకు ఇష్టం.',
  },
}

export interface CompanionReply {
  text: string
  flag?: SafetyKind
  actions?: ChatMessage['actions']
}

export function localReply(text: string, state: AppState, lang: Lang): CompanionReply {
  const safety = detectSafety(text)
  if (safety) {
    return { text: safetyReply(safety, state, lang), flag: safety, actions: safety === 'scam' ? ['call_family'] : ['call_family', 'call_112'] }
  }
  const n = state.profile.shortName
  const f = state.contacts.find((c) => c.isEmergency)?.name ?? ''
  const intent = detectIntent(text)
  const locale = lang === 'en' ? 'en-IN' : `${lang}-IN`
  switch (intent) {
    case 'took':
      return { text: tookReply(state, lang), actions: ['medicines'] }
    case 'day': {
      const d = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
      const P: Phrase = { en: `Today is ${d}.`, kn: `ಇಂದು ${d}.`, hi: `आज ${d} है।`, ta: `இன்று ${d}.`, te: `ఈరోజు ${d}.` }
      return { text: P[lang] }
    }
    case 'time': {
      const t = new Date().toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
      const P: Phrase = { en: `It is ${t} now.`, kn: `ಈಗ ${t}.`, hi: `अभी ${t} बजे हैं।`, ta: `இப்போது மணி ${t}.`, te: `ఇప్పుడు ${t}.` }
      return { text: P[lang] }
    }
    case 'song':
      return { text: fill(SIMPLE.song[lang], { n, f }), actions: ['radio'] }
    case 'family':
      return { text: fill(SIMPLE.family[lang], { n, f }), actions: ['call_family'] }
    default:
      return { text: fill(SIMPLE[intent === 'meds' ? 'other' : intent][lang], { n, f }) }
  }
}

/** Compact memory profile sent with every LLM request. */
export function memorySummary(state: AppState) {
  const p = state.profile
  return [
    `Name: ${p.name} (call her ${p.shortName}), ${p.age}, lives alone in ${p.city}.`,
    `Family: ${p.memory.family.join('; ')}.`,
    `Likes: ${p.memory.likes.join('; ')}.`,
    `Facts: ${p.memory.facts.join('; ')}.`,
  ].join('\n')
}

// ---------- Life story prompts ----------
export const STORY_PROMPTS: Phrase[] = [
  { en: 'Tell me about your first job.', kn: 'ನಿಮ್ಮ ಮೊದಲ ಕೆಲಸದ ಬಗ್ಗೆ ಹೇಳಿ.', hi: 'अपनी पहली नौकरी के बारे में बताइए।', ta: 'உங்கள் முதல் வேலையைப் பற்றிச் சொல்லுங்கள்.', te: 'మీ మొదటి ఉద్యోగం గురించి చెప్పండి.' },
  { en: 'How did you meet Ramesh?', kn: 'ರಮೇಶ್ ಅವರನ್ನು ಹೇಗೆ ಭೇಟಿಯಾದಿರಿ?', hi: 'रमेश जी से आपकी मुलाक़ात कैसे हुई?', ta: 'ரமேஷை எப்படிச் சந்தித்தீர்கள்?', te: 'రమేష్ గారిని ఎలా కలిశారు?' },
  { en: 'Who started the garden at home?', kn: 'ಮನೆಯ ತೋಟವನ್ನು ಯಾರು ಶುರು ಮಾಡಿದರು?', hi: 'घर का बगीचा किसने शुरू किया?', ta: 'வீட்டுத் தோட்டத்தை யார் தொடங்கினார்கள்?', te: 'ఇంటి తోటను ఎవరు మొదలుపెట్టారు?' },
  { en: 'What was your favourite festival as a child?', kn: 'ಚಿಕ್ಕವರಿದ್ದಾಗ ನಿಮ್ಮ ಇಷ್ಟದ ಹಬ್ಬ ಯಾವುದು?', hi: 'बचपन में आपका पसंदीदा त्योहार कौन सा था?', ta: 'சிறுவயதில் உங்களுக்குப் பிடித்த பண்டிகை எது?', te: 'చిన్నప్పుడు మీకు ఇష్టమైన పండుగ ఏది?' },
  { en: 'What do you remember about the day Arun was born?', kn: 'ಅರುಣ್ ಹುಟ್ಟಿದ ದಿನದ ಬಗ್ಗೆ ಏನು ನೆನಪಿದೆ?', hi: 'अरुण के जन्म वाले दिन की क्या याद है?', ta: 'அருண் பிறந்த நாளைப் பற்றி என்ன நினைவிருக்கிறது?', te: 'అరుణ్ పుట్టిన రోజు గురించి ఏం గుర్తుంది?' },
  { en: 'Which film did you first see in a theatre?', kn: 'ಮೊದಲ ಬಾರಿ ಥಿಯೇಟರಿನಲ್ಲಿ ಯಾವ ಸಿನಿಮಾ ನೋಡಿದಿರಿ?', hi: 'आपने सिनेमाघर में पहली फ़िल्म कौन सी देखी थी?', ta: 'முதன்முதலில் திரையரங்கில் எந்தப் படம் பார்த்தீர்கள்?', te: 'మొదటిసారి థియేటర్‌లో ఏ సినిమా చూశారు?' },
  { en: 'What did your mother cook best?', kn: 'ನಿಮ್ಮ ಅಮ್ಮ ಯಾವ ಅಡುಗೆ ಚೆನ್ನಾಗಿ ಮಾಡುತ್ತಿದ್ದರು?', hi: 'आपकी माँ सबसे अच्छा क्या बनाती थीं?', ta: 'உங்கள் அம்மா எதை மிகச் சிறப்பாகச் சமைப்பார்?', te: 'మీ అమ్మ ఏ వంట బాగా చేసేవారు?' },
]

/** Light offline clean-up. The backend LLM does a proper polish. */
export function polishLocally(raw: string) {
  const s = raw.trim().replace(/\s+/g, ' ')
  const sentences = s.split(/(?<=[.!?])\s+|\s+(?=then |and then |but )/i)
  return sentences.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).map((x) => (/[.!?]$/.test(x) ? x : x + '.')).join(' ').replace(/\bi\b/g, 'I')
}

export { SLOT_TIME }
