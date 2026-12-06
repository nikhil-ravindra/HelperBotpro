import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store'
import { ElderTitle } from '../../components/ui'
import { tx } from '../../lib/elderText'
import type { Lang } from '../../lib/types'
import { useReadAloud } from './ElderLayout'

/* Gentle general knowledge in all five languages. No timer, no score, no "wrong" buzzer. */
const EN_QUESTIONS: { q: string; a: string; options: string[] }[] = [
  { q: 'Which river is known as the Ganga of the South?', a: 'Kaveri', options: ['Kaveri', 'Yamuna', 'Narmada'] },
  { q: 'Which flower is the national flower of India?', a: 'Lotus', options: ['Jasmine', 'Lotus', 'Rose'] },
  { q: 'How many days are there in a week?', a: 'Seven', options: ['Five', 'Seven', 'Nine'] },
  { q: 'Which insect makes honey?', a: 'Bee', options: ['Ant', 'Bee', 'Butterfly'] },
  { q: 'What is the capital of Karnataka?', a: 'Bengaluru', options: ['Mysuru', 'Hubballi', 'Bengaluru'] },
  { q: 'Which festival is called the festival of lights?', a: 'Deepavali', options: ['Holi', 'Deepavali', 'Pongal'] },
  { q: 'Which bird is the national bird of India?', a: 'Peacock', options: ['Sparrow', 'Peacock', 'Parrot'] },
  { q: 'Which fruit is called the king of fruits?', a: 'Mango', options: ['Banana', 'Mango', 'Apple'] },
  { q: 'Who is known as the Father of the Nation in India?', a: 'Mahatma Gandhi', options: ['Mahatma Gandhi', 'Jawaharlal Nehru', 'Sardar Patel'] },
  { q: 'Which planet do we live on?', a: 'Earth', options: ['Mars', 'Earth', 'Venus'] },
  { q: 'What do bees collect from flowers?', a: 'Nectar', options: ['Water', 'Nectar', 'Seeds'] },
  { q: 'Which colour do you get by mixing yellow and blue?', a: 'Green', options: ['Green', 'Purple', 'Orange'] },
  { q: 'Which spice is called the queen of spices?', a: 'Cardamom', options: ['Pepper', 'Cardamom', 'Turmeric'] },
  { q: 'In which season do we see the most mangoes?', a: 'Summer', options: ['Winter', 'Summer', 'Monsoon'] },
]


type Q = { q: string; a: string; options: string[] }
// Same first ten questions in every language, answers in the same order as English.
const mk = (rows: [string, string, string, string, string][]): Q[] => rows.map(([q, a, b, c, d]) => ({ q, a, options: [a, b, c, d].filter((x) => x !== '') }))
const QUESTIONS: Record<Lang, Q[]> = {
  en: EN_QUESTIONS,
  kn: mk([
    ['ದಕ್ಷಿಣದ ಗಂಗೆ ಎಂದು ಯಾವ ನದಿಯನ್ನು ಕರೆಯುತ್ತಾರೆ?', 'ಕಾವೇರಿ', 'ಯಮುನಾ', 'ನರ್ಮದಾ', ''],
    ['ಭಾರತದ ರಾಷ್ಟ್ರೀಯ ಹೂವು ಯಾವುದು?', 'ಕಮಲ', 'ಮಲ್ಲಿಗೆ', 'ಗುಲಾಬಿ', ''],
    ['ಒಂದು ವಾರದಲ್ಲಿ ಎಷ್ಟು ದಿನಗಳಿವೆ?', 'ಏಳು', 'ಐದು', 'ಒಂಬತ್ತು', ''],
    ['ಯಾವ ಕೀಟ ಜೇನು ಮಾಡುತ್ತದೆ?', 'ಜೇನುನೊಣ', 'ಇರುವೆ', 'ಚಿಟ್ಟೆ', ''],
    ['ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ ಯಾವುದು?', 'ಬೆಂಗಳೂರು', 'ಮೈಸೂರು', 'ಹುಬ್ಬಳ್ಳಿ', ''],
    ['ದೀಪಗಳ ಹಬ್ಬ ಯಾವುದು?', 'ದೀಪಾವಳಿ', 'ಹೋಳಿ', 'ಪೊಂಗಲ್', ''],
    ['ಭಾರತದ ರಾಷ್ಟ್ರೀಯ ಪಕ್ಷಿ ಯಾವುದು?', 'ನವಿಲು', 'ಗುಬ್ಬಚ್ಚಿ', 'ಗಿಳಿ', ''],
    ['ಹಣ್ಣುಗಳ ರಾಜ ಯಾವುದು?', 'ಮಾವು', 'ಬಾಳೆಹಣ್ಣು', 'ಸೇಬು', ''],
    ['ಭಾರತದ ರಾಷ್ಟ್ರಪಿತ ಯಾರು?', 'ಮಹಾತ್ಮ ಗಾಂಧಿ', 'ಜವಾಹರಲಾಲ್ ನೆಹರೂ', 'ಸರ್ದಾರ್ ಪಟೇಲ್', ''],
    ['ನಾವು ವಾಸಿಸುವ ಗ್ರಹ ಯಾವುದು?', 'ಭೂಮಿ', 'ಮಂಗಳ', 'ಶುಕ್ರ', ''],
  ]),
  hi: mk([
    ['दक्षिण की गंगा किस नदी को कहते हैं?', 'कावेरी', 'यमुना', 'नर्मदा', ''],
    ['भारत का राष्ट्रीय फूल कौन सा है?', 'कमल', 'चमेली', 'गुलाब', ''],
    ['एक सप्ताह में कितने दिन होते हैं?', 'सात', 'पाँच', 'नौ', ''],
    ['कौन सा कीड़ा शहद बनाता है?', 'मधुमक्खी', 'चींटी', 'तितली', ''],
    ['कर्नाटक की राजधानी कौन सी है?', 'बेंगलुरु', 'मैसूरु', 'हुबली', ''],
    ['रोशनी का त्योहार कौन सा है?', 'दीपावली', 'होली', 'पोंगल', ''],
    ['भारत का राष्ट्रीय पक्षी कौन सा है?', 'मोर', 'गौरैया', 'तोता', ''],
    ['फलों का राजा किसे कहते हैं?', 'आम', 'केला', 'सेब', ''],
    ['भारत के राष्ट्रपिता कौन हैं?', 'महात्मा गांधी', 'जवाहरलाल नेहरू', 'सरदार पटेल', ''],
    ['हम किस ग्रह पर रहते हैं?', 'पृथ्वी', 'मंगल', 'शुक्र', ''],
  ]),
  ta: mk([
    ['தெற்கின் கங்கை என்று எந்த ஆறு அழைக்கப்படுகிறது?', 'காவிரி', 'யமுனை', 'நர்மதை', ''],
    ['இந்தியாவின் தேசிய மலர் எது?', 'தாமரை', 'மல்லிகை', 'ரோஜா', ''],
    ['ஒரு வாரத்தில் எத்தனை நாட்கள்?', 'ஏழு', 'ஐந்து', 'ஒன்பது', ''],
    ['தேன் தயாரிக்கும் பூச்சி எது?', 'தேனீ', 'எறும்பு', 'பட்டாம்பூச்சி', ''],
    ['கர்நாடகாவின் தலைநகரம் எது?', 'பெங்களூரு', 'மைசூரு', 'ஹுப்ளி', ''],
    ['விளக்குகளின் திருவிழா எது?', 'தீபாவளி', 'ஹோலி', 'பொங்கல்', ''],
    ['இந்தியாவின் தேசியப் பறவை எது?', 'மயில்', 'சிட்டுக்குருவி', 'கிளி', ''],
    ['பழங்களின் அரசன் எது?', 'மாம்பழம்', 'வாழைப்பழம்', 'ஆப்பிள்', ''],
    ['இந்தியாவின் தேசத் தந்தை யார்?', 'மகாத்மா காந்தி', 'ஜவஹர்லால் நேரு', 'சர்தார் படேல்', ''],
    ['நாம் வாழும் கோள் எது?', 'பூமி', 'செவ்வாய்', 'வெள்ளி', ''],
  ]),
  te: mk([
    ['దక్షిణ గంగ అని ఏ నదిని పిలుస్తారు?', 'కావేరి', 'యమున', 'నర్మద', ''],
    ['భారతదేశ జాతీయ పుష్పం ఏది?', 'తామర', 'మల్లె', 'గులాబీ', ''],
    ['ఒక వారంలో ఎన్ని రోజులు?', 'ఏడు', 'ఐదు', 'తొమ్మిది', ''],
    ['తేనెను తయారు చేసే కీటకం ఏది?', 'తేనెటీగ', 'చీమ', 'సీతాకోకచిలుక', ''],
    ['కర్ణాటక రాజధాని ఏది?', 'బెంగళూరు', 'మైసూరు', 'హుబ్లీ', ''],
    ['దీపాల పండుగ ఏది?', 'దీపావళి', 'హోళీ', 'పొంగల్', ''],
    ['భారతదేశ జాతీయ పక్షి ఏది?', 'నెమలి', 'పిచ్చుక', 'చిలుక', ''],
    ['పండ్లలో రాజు ఏది?', 'మామిడి', 'అరటి', 'ఆపిల్', ''],
    ['భారత జాతిపిత ఎవరు?', 'మహాత్మా గాంధీ', 'జవహర్‌లాల్ నెహ్రూ', 'సర్దార్ పటేల్', ''],
    ['మనం నివసించే గ్రహం ఏది?', 'భూమి', 'అంగారకుడు', 'శుక్రుడు', ''],
  ]),
}

function shuffle<T>(a: T[]) {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}

export default function Trivia() {
  const { state } = useStore()
  const lang = state.profile.lang
  const order = useMemo(() => shuffle(QUESTIONS[lang]), [lang])
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const q = order[i % order.length]
  const options = useMemo(() => shuffle(q.options), [q])
  const right = pick === q.a
  useReadAloud(`${q.q}`)

  return (
    <div>
      <ElderTitle sub={tx(lang, 'triviaHint')}>{tx(lang, 'trivia')}</ElderTitle>
      <p className="rounded-[24px] bg-gradient-to-br from-grape to-rose p-6 font-display text-e-h2 leading-snug text-surface">{q.q}</p>
      <div className="mt-5 grid gap-3">
        {options.map((o) => {
          const chosen = pick === o
          return (
            <button
              key={o}
              disabled={right}
              onClick={() => setPick(o)}
              className={`min-h-[72px] rounded-[20px] border-4 px-5 text-left text-e-lg font-bold text-ink ${chosen ? (o === q.a ? 'border-leaf bg-[#E3F5EA]' : 'border-sun bg-[#FFF1CF]') : 'border-line bg-surface'}`}
            >
              {o}
            </button>
          )
        })}
      </div>
      {pick && (
        <p className="mt-5 text-e-lg font-bold text-ink" role="status">
          {right ? tx(lang, 'rightAnswer') : tx(lang, 'notQuite')}
        </p>
      )}
      {right && (
        <button
          className="btn-primary mt-4 w-full text-e-lg"
          onClick={() => {
            setI((x) => x + 1)
            setPick(null)
          }}
        >
          {tx(lang, 'nextQuestion')}
        </button>
      )}
    </div>
  )
}
