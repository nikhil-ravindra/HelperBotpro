import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PaperPlaneRight, BookOpenText } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { Companion } from '../../three'
import type { CompanionMood } from '../../three/Companion3D'
import { MicIcon, PhoneIcon, PillIcon, RadioIcon, SpeakerIcon } from '../../components/icons'
import { Skeleton, useSpeaking } from '../../components/ui'
import { photoSrc } from '../../components/illustrations'
import { canListen, listen, playUrl, speak } from '../../lib/speech'
import type { Listener } from '../../lib/speech'
import { detectIntent, detectSafety, localReply, memorySummary, polishLocally, STORY_PROMPTS } from '../../lib/companion'
import { API_URL, apiChat, apiStory } from '../../lib/api'
import { uid } from '../../lib/seed'
import { chatSince } from '../../lib/session'
import { tx } from '../../lib/elderText'
import type { ChatMessage } from '../../lib/types'
import { useReadAloud } from './ElderLayout'

const QUESTION = /\?\s*$|^(did|do|does|is|are|was|what|when|where|who|why|how|which|has|have|can|will)\b/i

export default function Talk() {
  const { t } = useTranslation()
  const { state, update, raiseAlert } = useStore()
  const lang = state.profile.lang
  const [listening, setListening] = useState(false)
  const [partial, setPartial] = useState('')
  const [thinking, setThinking] = useState(false)
  const [text, setText] = useState('')
  const [storyMode, setStoryMode] = useState(false)
  const [notice, setNotice] = useState('')
  const listener = useRef<Listener | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const speaking = useSpeaking()
  const mood: CompanionMood = listening ? 'listening' : speaking ? 'talking' : 'idle'
  const family = state.contacts.find((c) => c.isEmergency)

  // Only this sitting's chat: no old pre-written conversations
  const since = chatSince()
  const transcript = useMemo(() => state.messages.filter((m) => new Date(m.createdAt).getTime() >= since).slice(-12), [state.messages, since])
  const note = state.notes.find((n) => !n.deliveredAt)
  const storyPrompt = STORY_PROMPTS[state.settings.storyDayIndex % STORY_PROMPTS.length]

  useReadAloud(transcript.length ? transcript[transcript.length - 1].text : t('talkTitle'))
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [transcript.length, thinking])

  async function send(raw: string) {
    const said = raw.trim()
    if (!said) return
    setText('')
    setPartial('')
    const now = new Date().toISOString()
    const elderMsg: ChatMessage = { id: uid('msg'), role: 'elder', text: said, lang, createdAt: now }

    // Life story mode: save the answer, polish it, thank her
    if (storyMode) {
      setStoryMode(false)
      const polished = polishLocally(said)
      const reply: ChatMessage = { id: uid('msg'), role: 'companion', text: t('storySaved'), lang, createdAt: new Date(Date.now() + 1000).toISOString() }
      update((s) => {
        s.messages.push(elderMsg, reply)
        s.stories.push({ id: uid('st'), prompt: storyPrompt.en, rawText: said, polishedText: polished, createdAt: now })
        s.settings.storyDayIndex += 1
      })
      speak(reply.text, lang)
      if (API_URL) {
        const storyId = state.stories.length
        apiStory({ elder_id: state.profile.id, prompt: storyPrompt.en, raw_text: said })
          .then((r) =>
            update((s) => {
              const st = s.stories.find((x) => x.createdAt === now) ?? s.stories[storyId]
              if (st) st.polishedText = r.polished_text
            }),
          )
          .catch(() => {})
      }
      return
    }

    // Safety first, with no AI involved
    const safety = detectSafety(said)
    const isQuestion = QUESTION.test(said) || ['took', 'day', 'time'].includes(detectIntent(said))
    update((s) => {
      s.messages.push(elderMsg)
      if (isQuestion && s.profile.memoryTracking) s.questions.push({ id: uid('q'), text: said, createdAt: now })
    })
    if (safety) {
      raiseAlert(safety === 'scam' ? 'scam' : 'chat_flag', `${safety === 'scam' ? 'Possible scam call' : `Said something worrying (${safety})`}: “${said}”`)
    }

    setThinking(true)
    let reply = localReply(said, state, lang)
    if (API_URL && !safety) {
      try {
        const r = await apiChat({
          elder_id: state.profile.id,
          text: said,
          lang,
          memory_summary: memorySummary(state),
          recent: state.messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          context: { now: new Date().toString(), next_doses: reply.text },
        })
        reply = { text: r.reply, actions: (r.actions as ChatMessage['actions']) ?? reply.actions }
      } catch {
        /* the local engine answers instead */
      }
    }
    setThinking(false)
    const msg: ChatMessage = { id: uid('msg'), role: 'companion', text: reply.text, lang, createdAt: new Date().toISOString(), actions: reply.actions, flag: safety ? (safety === 'scam' ? 'scam' : 'chat_flag') : undefined }
    update((s) => {
      s.messages.push(msg)
    })
    speak(reply.text, lang)
  }

  const startTalk = () => {
    if (!canListen()) {
      setNotice(t('noSpeech'))
      return
    }
    setNotice('')
    setListening(true)
    listener.current = listen(
      lang,
      (p) => setPartial(p),
      (final) => {
        setListening(false)
        if (final) send(final)
      },
      () => {
        setListening(false)
        setNotice(t('noSpeech'))
      },
    )
  }
  const stopTalk = () => {
    listener.current?.stop()
    listener.current = null
  }

  const playNote = async () => {
    if (!note) return
    update((s) => {
      const n = s.notes.find((x) => x.id === note.id)
      if (n) n.deliveredAt = new Date().toISOString()
    })
    if (note.audioUrl) await playUrl(note.audioUrl)
    else await speak(note.transcript, 'en')
  }

  return (
    <div className="pt-0">
      <h1 className="sr-only">{t('talkTitle')}</h1>
      <div className="-mx-5 -mt-2 rounded-b-[32px] bg-sky-home">
        <Companion mood={mood} height={260} />
      </div>
      {transcript.length === 0 && !storyMode && !listening && <p className="mt-4 rounded-[20px] bg-surface p-5 text-center text-e-body text-ink">{tx(lang, 'talkHint')}</p>}

      {note && (
        <section className="card mb-5 p-5" aria-label={t('messageFrom', { name: note.fromName })}>
          <p className="text-e-lg font-bold text-ink">{t('messageFrom', { name: note.fromName })}</p>
          {note.photoUrl && <img src={photoSrc(note.photoUrl, 'house')} alt="" className="mt-3 aspect-[4/3] w-full rounded-soft border border-line object-cover" />}
          <button className="btn-primary mt-4 w-full text-e-lg" onClick={playNote}>
            <SpeakerIcon />
            {t('playMessage')}
          </button>
        </section>
      )}

      <ol className="space-y-4" aria-live="polite">
        {transcript.map((m) => (
          <li key={m.id} className={m.role === 'elder' ? 'ml-10' : 'mr-6'}>
            <p className="mb-1 text-e-sm font-bold text-ink">{m.role === 'elder' ? state.profile.shortName : 'HelperBot'}</p>
            <div className={`rounded-soft border p-4 text-e-body ${m.role === 'elder' ? 'border-line bg-paper' : 'border-line bg-surface'}`}>{m.text}</div>
            {m.actions && m.actions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {m.actions.includes('call_family') && family && (
                  <a className="btn-primary text-e-body" href={`tel:+${family.phone}`}>
                    <PhoneIcon />
                    {t('callFamily', { name: family.name })}
                  </a>
                )}
                {m.actions.includes('call_112') && (
                  <a className="btn-quiet border-alert text-e-body text-alert" href="tel:112">
                    <PhoneIcon />
                    112
                  </a>
                )}
                {m.actions.includes('radio') && (
                  <Link className="btn-quiet text-e-body" to="/app/radio">
                    <RadioIcon />
                    {t('radio')}
                  </Link>
                )}
                {m.actions.includes('medicines') && (
                  <Link className="btn-quiet text-e-body" to="/app/medicines">
                    <PillIcon />
                    {t('tileMedicines')}
                  </Link>
                )}
              </div>
            )}
          </li>
        ))}
        {storyMode && (
          <li className="mr-6">
            <p className="mb-1 text-e-sm font-bold text-ink">HelperBot</p>
            <div className="rounded-soft border border-line bg-surface p-4 text-e-lg font-display">{storyPrompt[lang]}</div>
          </li>
        )}
        {(listening || partial) && (
          <li className="ml-10">
            <div className="rounded-soft border border-dashed border-primary p-4 text-e-body text-ink">{partial || t('listening')}</div>
          </li>
        )}
        {thinking && (
          <li className="mr-6" role="status" aria-label={t('thinking')}>
            <div className="space-y-2 rounded-soft border border-line bg-surface p-4">
              <Skeleton className="h-5 w-11/12" />
              <Skeleton className="h-5 w-7/12" />
            </div>
          </li>
        )}
      </ol>
      <div ref={bottom} />

      {notice && (
        <p role="alert" className="mt-5 rounded-soft border border-line bg-surface p-4 text-e-body text-ink">
          {notice}
        </p>
      )}

      <div className="mt-8 space-y-4">
        <button
          type="button"
          className={`flex min-h-[104px] w-full select-none items-center justify-center gap-4 rounded-soft text-e-h2 font-bold bg-primary text-surface ${listening ? 'outline outline-4 outline-offset-4 outline-accent' : ''}`}
          onPointerDown={startTalk}
          onPointerUp={stopTalk}
          onPointerLeave={() => listening && stopTalk()}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !listening && (e.preventDefault(), startTalk())}
          onKeyUp={stopTalk}
          style={{ touchAction: 'none' }}
          aria-pressed={listening}
        >
          <MicIcon size={40} />
          {listening ? t('listening') : t('holdToTalk')}
        </button>

        <form
          className="flex gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            send(text)
          }}
        >
          <label className="sr-only" htmlFor="talk-input">
            {t('typeInstead')}
          </label>
          <input id="talk-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('typeInstead')} className="min-h-tap min-w-0 flex-1 rounded-soft border border-line bg-surface px-4 text-e-body text-ink placeholder:text-ink2" />
          <button type="submit" className="btn-quiet px-4 text-e-body" aria-label={t('send')}>
            <PaperPlaneRight size={28} aria-hidden="true" />
          </button>
        </form>

        {!storyMode && (
          <button
            className="btn-quiet w-full text-e-body"
            onClick={() => {
              setStoryMode(true)
              speak(storyPrompt[lang], lang)
            }}
          >
            <BookOpenText size={28} aria-hidden="true" />
            {t('storyOfTheDay')}
          </button>
        )}
      </div>
    </div>
  )
}
