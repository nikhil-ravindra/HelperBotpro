import type { AppState, DoseEvent, Medicine, Slot, ChatMessage, QuestionLog } from './types'

export const SLOT_TIME: Record<Slot, string> = {
  morning: '08:00',
  afternoon: '13:30',
  evening: '19:30',
  night: '21:30',
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`
}

export function atTime(day: Date, hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(day)
  d.setHours(h, m, 0, 0)
  return d
}

export function startOfDay(d = new Date()) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const SEED_MEDICINES: Medicine[] = [
  {
    id: 'med_amlo',
    name: 'Amlodipine',
    dose: '5 mg tablet',
    purposePlain: 'Keeps your blood pressure steady',
    timing: ['morning'],
    days: [],
    withFood: 'any',
    shape: 'round',
    colour: '#F3EFE6',
    colourName: 'small white round',
    explanation: {
      en: { purpose: 'This keeps your blood pressure steady.', how: 'One tablet every morning after breakfast, with water.', watch: 'If your ankles swell, or you feel dizzy when you stand up quickly, tell Dr. Meera.' },
      kn: { purpose: 'ಇದು ನಿಮ್ಮ ರಕ್ತದೊತ್ತಡವನ್ನು ಸ್ಥಿರವಾಗಿ ಇಡುತ್ತದೆ.', how: 'ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ ತಿಂಡಿಯ ನಂತರ ಒಂದು ಮಾತ್ರೆ, ನೀರಿನೊಂದಿಗೆ.', watch: 'ಕಾಲು ಊತ ಅಥವಾ ಬೇಗ ಎದ್ದಾಗ ತಲೆ ಸುತ್ತು ಬಂದರೆ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.' },
      hi: { purpose: 'यह आपके ब्लड प्रेशर को स्थिर रखती है।', how: 'रोज़ सुबह नाश्ते के बाद एक गोली, पानी के साथ।', watch: 'टखनों में सूजन हो या जल्दी उठने पर चक्कर आए तो डॉक्टर को बताइए।' },
      ta: { purpose: 'இது உங்கள் இரத்த அழுத்தத்தை சீராக வைக்கும்.', how: 'தினமும் காலை சிற்றுண்டிக்குப் பிறகு ஒரு மாத்திரை, தண்ணீருடன்.', watch: 'கணுக்கால் வீக்கம் அல்லது வேகமாக எழும்போது தலைசுற்றல் இருந்தால் மருத்துவரிடம் சொல்லுங்கள்.' },
      te: { purpose: 'ఇది మీ రక్తపోటును స్థిరంగా ఉంచుతుంది.', how: 'ప్రతిరోజూ ఉదయం టిఫిన్ తర్వాత ఒక మాత్ర, నీటితో.', watch: 'కాళ్ల వాపు ఉన్నా, త్వరగా లేచినప్పుడు తల తిరిగినా డాక్టర్‌కు చెప్పండి.' },
    },
  },
  {
    id: 'med_metf',
    name: 'Metformin',
    dose: '500 mg tablet',
    purposePlain: 'Keeps your blood sugar under control',
    timing: ['morning', 'evening'],
    days: [],
    withFood: 'with',
    shape: 'oval',
    colour: '#FBF8F2',
    colourName: 'white oval',
    explanation: {
      en: { purpose: 'This keeps your blood sugar under control.', how: 'One tablet with breakfast and one with dinner. Always with food.', watch: 'Never take it on an empty stomach. If your stomach is upset for many days, tell Dr. Meera.' },
      kn: { purpose: 'ಇದು ನಿಮ್ಮ ರಕ್ತದ ಸಕ್ಕರೆಯನ್ನು ನಿಯಂತ್ರಣದಲ್ಲಿ ಇಡುತ್ತದೆ.', how: 'ಬೆಳಿಗ್ಗೆ ತಿಂಡಿಯ ಜೊತೆ ಒಂದು, ರಾತ್ರಿ ಊಟದ ಜೊತೆ ಒಂದು.', watch: 'ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ. ಹೊಟ್ಟೆ ತೊಂದರೆ ಆದರೆ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.' },
      hi: { purpose: 'यह आपकी ब्लड शुगर को काबू में रखती है।', how: 'सुबह नाश्ते के साथ एक, रात के खाने के साथ एक।', watch: 'खाली पेट मत लीजिए। पेट में तकलीफ़ रहे तो डॉक्टर को बताइए।' },
      ta: { purpose: 'இது உங்கள் இரத்த சர்க்கரையை கட்டுக்குள் வைக்கும்.', how: 'காலை உணவுடன் ஒன்று, இரவு உணவுடன் ஒன்று.', watch: 'வெறும் வயிற்றில் எடுக்க வேண்டாம். வயிற்று தொந்தரவு இருந்தால் மருத்துவரிடம் சொல்லுங்கள்.' },
      te: { purpose: 'ఇది మీ రక్తంలో చక్కెరను అదుపులో ఉంచుతుంది.', how: 'ఉదయం టిఫిన్‌తో ఒకటి, రాత్రి భోజనంతో ఒకటి.', watch: 'ఖాళీ కడుపుతో వేసుకోకండి. కడుపులో ఇబ్బంది ఉంటే డాక్టర్‌కు చెప్పండి.' },
    },
  },
  {
    id: 'med_ator',
    name: 'Atorvastatin',
    dose: '10 mg tablet',
    purposePlain: 'Lowers cholesterol and protects your heart',
    timing: ['night'],
    days: [],
    withFood: 'any',
    shape: 'oval',
    colour: '#EFE3B8',
    colourName: 'pale yellow oval',
    explanation: {
      en: { purpose: 'This lowers cholesterol and protects your heart.', how: 'One tablet at night, before you sleep.', watch: 'If your muscles ache for no reason, tell Dr. Meera.' },
      kn: { purpose: 'ಇದು ಕೊಲೆಸ್ಟರಾಲ್ ಕಡಿಮೆ ಮಾಡಿ ಹೃದಯವನ್ನು ಕಾಪಾಡುತ್ತದೆ.', how: 'ರಾತ್ರಿ ಮಲಗುವ ಮುನ್ನ ಒಂದು ಮಾತ್ರೆ.', watch: 'ಕಾರಣವಿಲ್ಲದೆ ಸ್ನಾಯು ನೋವು ಬಂದರೆ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಿ.' },
      hi: { purpose: 'यह कोलेस्ट्रॉल कम करके दिल की रक्षा करती है।', how: 'रात को सोने से पहले एक गोली।', watch: 'बिना वजह मांसपेशियों में दर्द हो तो डॉक्टर को बताइए।' },
      ta: { purpose: 'இது கொலஸ்ட்ராலைக் குறைத்து இதயத்தைப் பாதுகாக்கும்.', how: 'இரவு தூங்கும் முன் ஒரு மாத்திரை.', watch: 'காரணமில்லாத தசை வலி இருந்தால் மருத்துவரிடம் சொல்லுங்கள்.' },
      te: { purpose: 'ఇది కొలెస్ట్రాల్‌ను తగ్గించి గుండెను కాపాడుతుంది.', how: 'రాత్రి పడుకునే ముందు ఒక మాత్ర.', watch: 'కారణం లేకుండా కండరాల నొప్పి ఉంటే డాక్టర్‌కు చెప్పండి.' },
    },
  },
  {
    id: 'med_calc',
    name: 'Calcium with Vitamin D3',
    dose: '500 mg tablet',
    purposePlain: 'Keeps your bones strong',
    timing: ['afternoon'],
    days: [],
    withFood: 'with',
    shape: 'capsule',
    colour: '#E9C9B8',
    colourName: 'large pink oblong',
    explanation: {
      en: { purpose: 'This keeps your bones strong.', how: 'One tablet after lunch.', watch: 'It can cause constipation. Drink plenty of water through the day.' },
      kn: { purpose: 'ಇದು ನಿಮ್ಮ ಮೂಳೆಗಳನ್ನು ಗಟ್ಟಿಯಾಗಿ ಇಡುತ್ತದೆ.', how: 'ಮಧ್ಯಾಹ್ನ ಊಟದ ನಂತರ ಒಂದು ಮಾತ್ರೆ.', watch: 'ಮಲಬದ್ಧತೆ ಆಗಬಹುದು, ದಿನವಿಡೀ ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ.' },
      hi: { purpose: 'यह आपकी हड्डियों को मज़बूत रखती है।', how: 'दोपहर के खाने के बाद एक गोली।', watch: 'कब्ज़ हो सकता है, दिन भर खूब पानी पीजिए।' },
      ta: { purpose: 'இது உங்கள் எலும்புகளை வலுவாக வைக்கும்.', how: 'மதிய உணவுக்குப் பிறகு ஒரு மாத்திரை.', watch: 'மலச்சிக்கல் வரலாம், நாள் முழுவதும் நிறைய தண்ணீர் குடியுங்கள்.' },
      te: { purpose: 'ఇది మీ ఎముకలను బలంగా ఉంచుతుంది.', how: 'మధ్యాహ్న భోజనం తర్వాత ఒక మాత్ర.', watch: 'మలబద్ధకం రావచ్చు, రోజంతా ఎక్కువ నీళ్లు తాగండి.' },
    },
  },
  {
    id: 'med_vitd',
    name: 'Vitamin D3 sachet',
    dose: '60,000 IU sachet',
    purposePlain: 'Helps your body use calcium',
    timing: ['morning'],
    days: [0],
    withFood: 'with',
    shape: 'sachet',
    colour: '#E8D9A8',
    colourName: 'yellow sachet',
    explanation: {
      en: { purpose: 'This helps your body use calcium. Good for bones and muscles.', how: 'On Sunday morning, mix one sachet into a glass of milk and drink it.', watch: 'Only once a week, never every day.' },
      kn: { purpose: 'ಇದು ದೇಹವು ಕ್ಯಾಲ್ಸಿಯಂ ಬಳಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಮೂಳೆ ಮತ್ತು ಸ್ನಾಯುಗಳಿಗೆ ಒಳ್ಳೆಯದು.', how: 'ಭಾನುವಾರ ಬೆಳಿಗ್ಗೆ ಒಂದು ಸ್ಯಾಶೆಯನ್ನು ಒಂದು ಲೋಟ ಹಾಲಿನಲ್ಲಿ ಕಲಸಿ ಕುಡಿಯಿರಿ.', watch: 'ವಾರಕ್ಕೆ ಒಮ್ಮೆ ಮಾತ್ರ, ಪ್ರತಿದಿನ ಅಲ್ಲ.' },
      hi: { purpose: 'यह शरीर को कैल्शियम इस्तेमाल करने में मदद करता है। हड्डियों और मांसपेशियों के लिए अच्छा है।', how: 'रविवार सुबह एक सैशे एक गिलास दूध में मिलाकर पीजिए।', watch: 'हफ़्ते में सिर्फ़ एक बार, रोज़ नहीं।' },
      ta: { purpose: 'இது உடல் கால்சியத்தைப் பயன்படுத்த உதவும். எலும்பு மற்றும் தசைகளுக்கு நல்லது.', how: 'ஞாயிறு காலை ஒரு சாஷேவை ஒரு டம்ளர் பாலில் கலந்து குடியுங்கள்.', watch: 'வாரத்திற்கு ஒருமுறை மட்டும், தினமும் அல்ல.' },
      te: { purpose: 'ఇది శరీరం కాల్షియంను వాడుకోవడానికి సహాయపడుతుంది. ఎముకలు, కండరాలకు మంచిది.', how: 'ఆదివారం ఉదయం ఒక సాషేను ఒక గ్లాసు పాలలో కలిపి తాగండి.', watch: 'వారానికి ఒక్కసారి మాత్రమే, ప్రతిరోజూ కాదు.' },
    },
  },
]

export function medicineDueOn(m: Medicine, day: Date) {
  return m.days.length === 0 || m.days.includes(day.getDay())
}

/** Build dose events for one day. Past slots are left pending so the caller can decide. */
export function dosesForDay(meds: Medicine[], day: Date): DoseEvent[] {
  const out: DoseEvent[] = []
  for (const m of meds) {
    if (!medicineDueOn(m, day)) continue
    for (const slot of m.timing) {
      const at = atTime(day, SLOT_TIME[slot])
      out.push({ id: `dose_${m.id}_${at.toISOString().slice(0, 10)}_${slot}`, medicineId: m.id, slot, scheduledAt: at.toISOString(), status: 'pending', snoozes: 0 })
    }
  }
  return out
}

function buildDoseHistory(now: Date): DoseEvent[] {
  const today = startOfDay(now)
  const events: DoseEvent[] = []
  for (let i = 6; i >= 0; i--) {
    const day = addDays(today, -i)
    for (const d of dosesForDay(SEED_MEDICINES, day)) {
      const at = new Date(d.scheduledAt)
      if (at > now) {
        events.push(d)
        continue
      }
      // Two misses in the week, as in the brief
      const missed = (i === 4 && d.medicineId === 'med_metf' && d.slot === 'evening') || (i === 2 && d.medicineId === 'med_ator' && d.slot === 'night')
      if (missed) {
        events.push({ ...d, status: 'missed', snoozes: 2 })
      } else {
        const lateBy = (d.slot === 'morning' ? 9 : 6) + ((i * 7 + d.slot.length * 3) % 22)
        events.push({ ...d, status: 'taken', respondedAt: new Date(at.getTime() + lateBy * 60000).toISOString() })
      }
    }
  }
  return events
}

function buildChat(now: Date): { messages: ChatMessage[]; questions: QuestionLog[] } {
  const today = startOfDay(now)
  const messages: ChatMessage[] = []
  const questions: QuestionLog[] = []
  const add = (at: Date, elder: string, reply: string, isQuestion = true) => {
    if (at > now) return
    const iso = at.toISOString()
    messages.push({ id: uid('msg'), role: 'elder', text: elder, lang: 'en', createdAt: iso })
    messages.push({ id: uid('msg'), role: 'companion', text: reply, lang: 'en', createdAt: new Date(at.getTime() + 4000).toISOString() })
    if (isQuestion) questions.push({ id: uid('q'), text: elder, createdAt: iso })
  }
  const d = (daysAgo: number, hhmm: string) => atTime(addDays(today, -daysAgo), hhmm)
  const dn = (daysAgo: number) => addDays(today, -daysAgo).toLocaleDateString('en-IN', { weekday: 'long' })

  // A normal week: one or two small questions a day
  add(d(6, '08:40'), 'Good morning. Is it going to rain today?', 'Good morning, Shanta. A little cloudy, but no rain is expected. A nice day for the garden.')
  add(d(6, '17:10'), 'Did Kavya send any photos?', 'Not today yet. She sent one of the lake last week. Shall I show it again?')
  add(d(5, '09:15'), 'What day is it today?', `It is ${dn(5)} today. Shall we water the tulsi after lunch?`)
  add(d(5, '16:05'), 'Tell me an old Rajkumar song', 'Shall I open the radio for you? There is an old film songs station you like.')
  add(d(4, '09:00'), 'Did I take my tablet?', 'Yes, you took your morning tablets at 8:10. Well done.')
  add(d(4, '13:20'), 'Has Arun called today?', 'Not yet today. He usually calls around 8 in the evening.')
  add(d(3, '10:30'), 'What day is it today?', `It is ${dn(3)} today.`)
  add(d(3, '15:45'), 'What day is it today?', `It is ${dn(3)}. A quiet afternoon.`)
  add(d(3, '18:20'), 'Did I take my tablet?', 'You took your afternoon tablet at 1:42. Your evening one is at 7:30.')
  // Unusual activity at night, two days ago
  add(d(2, '02:40'), 'Is it morning yet?', 'Not yet, Shanta. It is 2:40 at night. Shall I play some soft music to help you sleep?')
  add(d(2, '02:55'), 'Where is my blue shawl?', 'I am not sure. Last week you said you keep shawls in the steel cupboard. Shall we look in the morning?')
  add(d(2, '11:00'), 'Did I take my tablet?', 'Yes, you took your morning tablets at 8:15.')
  add(d(1, '09:30'), 'What day is it today?', `It is ${dn(1)} today.`)
  add(d(1, '19:50'), 'Has Arun called today?', 'He called at 7 this evening. You spoke about the jasmine.')

  // Today: the same question repeated several times, as in the brief
  const mins = (n: number) => new Date(now.getTime() - n * 60000)
  add(mins(390), 'Did I take my tablet?', 'Yes, you took your morning tablets at 8:12.')
  add(mins(300), 'Did I take my morning tablet?', 'Yes, you took it this morning at 8:12. Your next one is after lunch.')
  add(mins(205), 'What day is it today?', `It is ${dn(0)} today, ${today.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.`)
  add(mins(150), 'Did I take my tablet?', 'You took your morning ones at 8:12. The calcium one is after lunch.')
  add(mins(70), 'Did I take my tablets today?', 'Yes. Morning at 8:12 and after lunch at 1:40. You are doing well today.')
  add(mins(40), 'Good afternoon. The jasmine has two new buds.', 'Two new buds, how lovely. Will you pick them for the pooja tomorrow?', false)

  return { messages, questions }
}

export function buildSeed(now = new Date()): AppState {
  const { messages, questions } = buildChat(now)
  const today = startOfDay(now)
  return {
    version: 3,
    profile: {
      id: 'elder_shanta',
      name: 'Shanta Rao',
      shortName: 'Shanta',
      age: 74,
      city: 'Jayanagar, Bengaluru',
      lang: 'en',
      textSize: 2,
      checkInTime: '10:00',
      memoryTracking: true,
      fallDetection: false,
      memory: {
        family: ['Arun, son, software manager in Pune, calls around 8 pm', 'Kavya, daughter, lives in Toronto, calls on Sundays', 'Late husband Ramesh, a school headmaster', 'Neighbour Lakshmi visits on Tuesdays'],
        likes: ['old Kannada film songs, especially Dr. Rajkumar', 'her garden: jasmine, tulsi and curry leaves', 'filter coffee in the morning', 'Sunday pooja'],
        facts: ['Taught Kannada at a girls school in Mysuru for 31 years', 'Keeps her shawls in the steel cupboard', 'Walks in the park near the 4th Block market'],
      },
    },
    medicines: SEED_MEDICINES,
    doses: buildDoseHistory(now),
    routines: [
      { id: 'rt_walk', title: 'Short walk in the park', kind: 'walk', time: '07:00', days: [] },
      { id: 'rt_water1', title: 'A glass of water', kind: 'water', time: '11:00', days: [] },
      { id: 'rt_lunch', title: 'Lunch time', kind: 'meal', time: '13:00', days: [] },
      { id: 'rt_water2', title: 'A glass of water', kind: 'water', time: '16:30', days: [] },
      { id: 'rt_call', title: 'Call with Arun', kind: 'call', time: '20:00', days: [] },
    ],
    messages,
    questions,
    alerts: [
      { id: uid('al'), type: 'missed_dose', summary: 'Metformin (evening) was not taken after 2 reminders.', createdAt: atTime(addDays(today, -4), '20:10').toISOString(), status: 'resolved' },
      { id: uid('al'), type: 'missed_dose', summary: 'Atorvastatin (night) was not taken after 2 reminders.', createdAt: atTime(addDays(today, -2), '22:10').toISOString(), status: 'seen' },
    ],
    stories: [
      {
        id: uid('st'), prompt: 'Tell me about your first job.', createdAt: atTime(addDays(today, -5), '11:20').toISOString(),
        rawText: 'first job was teaching kannada at the girls school in mysuru that was 1972 i was 20 the headmistress was very strict but she gave me a sari when i got married the girls used to bring me jasmine',
        polishedText: 'My first job was teaching Kannada at the girls school in Mysuru. That was in 1972, and I was twenty years old. The headmistress was very strict, but when I got married she gave me a sari. The girls used to bring me jasmine flowers every morning.',
      },
      {
        id: uid('st'), prompt: 'How did you meet Ramesh?', createdAt: atTime(addDays(today, -3), '11:05').toISOString(),
        rawText: 'it was arranged but we met first at a wedding in chamarajanagar he was very shy he did not speak one word then later he wrote me letters every week from bangalore',
        polishedText: 'Our marriage was arranged, but we first met at a wedding in Chamarajanagar. He was very shy and did not speak a single word to me. Later he wrote me letters every week from Bangalore.',
      },
      {
        id: uid('st'), prompt: 'Who started the garden at home?', createdAt: atTime(addDays(today, -1), '10:40').toISOString(),
        rawText: 'ramesh planted the first jasmine when arun was born 1981 i added tulsi and curry leaves and the hibiscus came from my mother house',
        polishedText: 'Ramesh planted the first jasmine when Arun was born, in 1981. I added the tulsi and the curry leaves. The hibiscus came from my mother’s house.',
      },
    ],
    notes: [],
    thread: [],
    contacts: [
      { id: 'ct_arun', name: 'Arun', relation: 'Son', phone: '919845012345', isEmergency: true, portrait: 'son' },
      { id: 'ct_kavya', name: 'Kavya', relation: 'Daughter', phone: '14165550134', isEmergency: true, portrait: 'daughter' },
      { id: 'ct_meera', name: 'Dr. Meera', relation: 'Doctor', phone: '918026540000', isEmergency: false, portrait: 'doctor' },
    ],
    clips: [],
    shares: [],
    settings: { demoMode: false, onboarded: false, lastActivity: now.toISOString(), storyDayIndex: 3 },
    mood: [6, 5, 4, 3, 2, 1, 0].map((i) => ({ date: addDays(today, -i).toISOString().slice(0, 10), value: (i === 2 ? 'low' : i === 4 ? 'okay' : 'good') as 'good' | 'okay' | 'low' })),
  }
}
