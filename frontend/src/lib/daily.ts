import type { Lang } from './types'

type P = Record<Lang, string>

/* A few dated notes. Anything not listed falls back to a gentle general line. */
const EVENTS: Record<string, P> = {
  '12-06': {
    en: 'On this day in 1956, Dr. B. R. Ambedkar passed away. India remembers him as the main author of its Constitution.',
    kn: '1956 ರ ಇದೇ ದಿನ ಡಾ. ಬಿ. ಆರ್. ಅಂಬೇಡ್ಕರ್ ನಿಧನರಾದರು. ಭಾರತ ಅವರನ್ನು ಸಂವಿಧಾನದ ಮುಖ್ಯ ಶಿಲ್ಪಿಯಾಗಿ ನೆನೆಯುತ್ತದೆ.',
    hi: '1956 में आज ही के दिन डॉ. बी. आर. आंबेडकर का निधन हुआ था। भारत उन्हें संविधान के मुख्य निर्माता के रूप में याद करता है।',
    ta: '1956 இல் இதே நாளில் டாக்டர் பி. ஆர். அம்பேத்கர் மறைந்தார். இந்தியா அவரை அரசியலமைப்பின் முதன்மைச் சிற்பியாக நினைவுகூர்கிறது.',
    te: '1956 లో ఇదే రోజున డా. బి. ఆర్. అంబేద్కర్ మరణించారు. భారతదేశం ఆయనను రాజ్యాంగ ముఖ్య రూపకర్తగా గుర్తుంచుకుంటుంది.',
  },
  '11-01': {
    en: 'Today is Kannada Rajyotsava, the day Karnataka state was formed in 1956.',
    kn: 'ಇಂದು ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವ. 1956 ರಲ್ಲಿ ಇದೇ ದಿನ ಕರ್ನಾಟಕ ರಾಜ್ಯ ರಚನೆಯಾಯಿತು.',
    hi: 'आज कन्नड़ राज्योत्सव है, 1956 में इसी दिन कर्नाटक राज्य बना था।',
    ta: 'இன்று கன்னட ராஜ்யோத்சவம். 1956 இல் இதே நாளில் கர்நாடக மாநிலம் உருவானது.',
    te: 'ఈరోజు కన్నడ రాజ్యోత్సవం. 1956 లో ఇదే రోజున కర్ణాటక రాష్ట్రం ఏర్పడింది.',
  },
  '04-24': {
    en: 'Dr. Rajkumar was born on this day in 1929. A good day for his old songs.',
    kn: '1929 ರ ಇದೇ ದಿನ ಡಾ. ರಾಜ್‌ಕುಮಾರ್ ಹುಟ್ಟಿದರು. ಅವರ ಹಳೆಯ ಹಾಡುಗಳನ್ನು ಕೇಳಲು ಒಳ್ಳೆಯ ದಿನ.',
    hi: '1929 में आज ही के दिन डॉ. राजकुमार का जन्म हुआ था। उनके पुराने गाने सुनने का अच्छा दिन है।',
    ta: '1929 இல் இதே நாளில் டாக்டர் ராஜ்குமார் பிறந்தார். அவரது பழைய பாடல்களைக் கேட்க நல்ல நாள்.',
    te: '1929 లో ఇదే రోజున డా. రాజ్‌కుమార్ జన్మించారు. ఆయన పాత పాటలు వినడానికి మంచి రోజు.',
  },
  '01-26': { en: 'Today is Republic Day.', kn: 'ಇಂದು ಗಣರಾಜ್ಯೋತ್ಸವ.', hi: 'आज गणतंत्र दिवस है।', ta: 'இன்று குடியரசு தினம்.', te: 'ఈరోజు గణతంత్ర దినోత్సవం.' },
  '08-15': { en: 'Today is Independence Day.', kn: 'ಇಂದು ಸ್ವಾತಂತ್ರ್ಯ ದಿನಾಚರಣೆ.', hi: 'आज स्वतंत्रता दिवस है।', ta: 'இன்று சுதந்திர தினம்.', te: 'ఈరోజు స్వాతంత్ర్య దినోత్సవం.' },
  '10-02': { en: 'Today is Gandhi Jayanti.', kn: 'ಇಂದು ಗಾಂಧಿ ಜಯಂತಿ.', hi: 'आज गांधी जयंती है।', ta: 'இன்று காந்தி ஜெயந்தி.', te: 'ఈరోజు గాంధీ జయంతి.' },
}

const FALLBACK: P = {
  en: 'A good day to call an old friend and share a memory.',
  kn: 'ಹಳೆಯ ಗೆಳೆಯರಿಗೆ ಕರೆ ಮಾಡಿ ಒಂದು ನೆನಪು ಹಂಚಿಕೊಳ್ಳಲು ಒಳ್ಳೆಯ ದಿನ.',
  hi: 'किसी पुराने दोस्त को फ़ोन करके कोई याद बाँटने का अच्छा दिन है।',
  ta: 'பழைய நண்பரை அழைத்து ஒரு நினைவைப் பகிர நல்ல நாள்.',
  te: 'పాత స్నేహితుడికి కాల్ చేసి ఒక జ్ఞాపకం పంచుకోవడానికి మంచి రోజు.',
}

export function eventFor(d: Date, lang: Lang) {
  const key = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return (EVENTS[key] ?? FALLBACK)[lang]
}

/* Short readings, retold in our own words from old folk tales. */
const READINGS: P[] = [
  {
    en: 'A thirsty crow found a pot with a little water at the bottom. It could not reach. So it dropped in pebbles, one by one, until the water rose. Patience found a way.',
    kn: 'ಬಾಯಾರಿದ ಕಾಗೆಗೆ ತಳದಲ್ಲಿ ಸ್ವಲ್ಪ ನೀರಿದ್ದ ಮಡಕೆ ಸಿಕ್ಕಿತು. ಅದಕ್ಕೆ ನೀರು ಎಟುಕಲಿಲ್ಲ. ಅದು ಒಂದೊಂದೇ ಕಲ್ಲು ಹಾಕಿತು, ನೀರು ಮೇಲೆ ಬಂತು. ತಾಳ್ಮೆ ದಾರಿ ತೋರಿತು.',
    hi: 'एक प्यासे कौए को एक घड़ा मिला, जिसके तले में थोड़ा पानी था। चोंच नहीं पहुँची। उसने एक एक कंकड़ डाले, और पानी ऊपर आ गया। धीरज ने रास्ता दिखाया।',
    ta: 'தாகமான காகத்துக்கு அடியில் கொஞ்சம் தண்ணீர் உள்ள ஒரு பானை கிடைத்தது. எட்டவில்லை. ஒவ்வொரு கல்லாகப் போட்டது, தண்ணீர் மேலே வந்தது. பொறுமை வழி காட்டியது.',
    te: 'దాహంతో ఉన్న కాకికి అడుగున కొంచెం నీళ్లున్న కుండ దొరికింది. అందలేదు. ఒక్కొక్క రాయి వేసింది, నీళ్లు పైకి వచ్చాయి. ఓర్పు దారి చూపింది.',
  },
  {
    en: 'An old man planted a mango tree. A boy laughed: you will never eat its fruit. The old man smiled: I eat fruit from trees others planted. This one is for you.',
    kn: 'ಒಬ್ಬ ಮುದುಕ ಮಾವಿನ ಸಸಿ ನೆಟ್ಟ. ಒಬ್ಬ ಹುಡುಗ ನಕ್ಕ: ನೀವು ಇದರ ಹಣ್ಣು ತಿನ್ನುವುದಿಲ್ಲ. ಮುದುಕ ನಗುತ್ತಾ ಹೇಳಿದ: ಬೇರೆಯವರು ನೆಟ್ಟ ಮರಗಳ ಹಣ್ಣು ನಾನು ತಿಂದೆ. ಇದು ನಿನಗಾಗಿ.',
    hi: 'एक बूढ़े आदमी ने आम का पौधा लगाया। एक लड़का हँसा: आप इसका फल कभी नहीं खाएँगे। बूढ़ा मुस्कराया: मैंने दूसरों के लगाए पेड़ों के फल खाए। यह तुम्हारे लिए है।',
    ta: 'ஒரு முதியவர் மாங்கன்று நட்டார். ஒரு சிறுவன் சிரித்தான்: இதன் பழத்தை நீங்கள் சாப்பிட மாட்டீர்கள். முதியவர் புன்னகைத்தார்: மற்றவர்கள் நட்ட மரங்களின் பழத்தை நான் சாப்பிட்டேன். இது உனக்காக.',
    te: 'ఒక ముసలాయన మామిడి మొక్క నాటాడు. ఒక పిల్లవాడు నవ్వాడు: మీరు దీని పండు తినరు. ముసలాయన నవ్వి అన్నాడు: ఇతరులు నాటిన చెట్ల పండ్లు నేను తిన్నాను. ఇది నీ కోసం.',
  },
]

export const readingFor = (d: Date, lang: Lang) => READINGS[d.getDate() % READINGS.length][lang]

export interface Weather {
  temp: number
  max: number
  min: number
  rainChance: number
}

export async function fetchWeather(lat = 12.925, lng = 77.583): Promise<Weather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=Asia%2FKolkata`
  const r = await fetch(url)
  if (!r.ok) throw new Error('weather')
  const j = await r.json()
  return { temp: Math.round(j.current.temperature_2m), max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), rainChance: j.daily.precipitation_probability_max[0] ?? 0 }
}

export function weatherAdvice(w: Weather, lang: Lang) {
  const A: Record<'hot' | 'rain' | 'cool' | 'fine', P> = {
    hot: { en: 'Hot today. Drink more water and stay in the shade after noon.', kn: 'ಇಂದು ಬಿಸಿಲು ಹೆಚ್ಚು. ಹೆಚ್ಚು ನೀರು ಕುಡಿಯಿರಿ, ಮಧ್ಯಾಹ್ನ ನೆರಳಿನಲ್ಲಿರಿ.', hi: 'आज गर्मी है। ज़्यादा पानी पीजिए और दोपहर में छाँव में रहिए।', ta: 'இன்று வெயில் அதிகம். நிறைய தண்ணீர் குடியுங்கள், மதியம் நிழலில் இருங்கள்.', te: 'ఈరోజు ఎండ ఎక్కువ. ఎక్కువ నీళ్లు తాగండి, మధ్యాహ్నం నీడలో ఉండండి.' },
    rain: { en: 'Rain is likely. Keep an umbrella near the door and walk slowly on wet floors.', kn: 'ಮಳೆ ಬರಬಹುದು. ಬಾಗಿಲ ಬಳಿ ಛತ್ರಿ ಇಡಿ, ಒದ್ದೆ ನೆಲದಲ್ಲಿ ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ.', hi: 'बारिश हो सकती है। दरवाज़े के पास छाता रखिए और गीले फ़र्श पर धीरे चलिए।', ta: 'மழை வரலாம். வாசல் அருகே குடை வையுங்கள், ஈரமான தரையில் மெதுவாக நடங்கள்.', te: 'వర్షం రావచ్చు. గుమ్మం దగ్గర గొడుగు ఉంచండి, తడి నేలపై నెమ్మదిగా నడవండి.' },
    cool: { en: 'A cool day. Keep a shawl close, especially in the evening.', kn: 'ಇಂದು ತಂಪು. ಶಾಲು ಹತ್ತಿರ ಇಟ್ಟುಕೊಳ್ಳಿ, ಮುಖ್ಯವಾಗಿ ಸಂಜೆ.', hi: 'आज ठंडक है। शॉल पास रखिए, ख़ासकर शाम को।', ta: 'இன்று குளிர். சால்வையை அருகில் வையுங்கள், முக்கியமாக மாலையில்.', te: 'ఈరోజు చల్లగా ఉంది. శాలువా దగ్గర ఉంచుకోండి, ముఖ్యంగా సాయంత్రం.' },
    fine: { en: 'A pleasant day. A short walk in the morning would be nice.', kn: 'ಹಿತವಾದ ದಿನ. ಬೆಳಿಗ್ಗೆ ಸ್ವಲ್ಪ ನಡೆದರೆ ಚೆನ್ನ.', hi: 'सुहाना दिन है। सुबह थोड़ी सैर अच्छी रहेगी।', ta: 'இனிமையான நாள். காலையில் கொஞ்சம் நடந்தால் நல்லது.', te: 'ఆహ్లాదకరమైన రోజు. ఉదయం కొంచెం నడిస్తే బాగుంటుంది.' },
  }
  const k = w.max >= 32 ? 'hot' : w.rainChance >= 50 ? 'rain' : w.min <= 17 ? 'cool' : 'fine'
  return A[k][lang]
}
