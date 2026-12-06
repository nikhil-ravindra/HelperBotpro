import { bcp47 } from '../i18n'
import type { Lang } from './types'
import { API_URL, apiTTS, apiSTT } from './api'

/*
  Speech layer.
  Text to speech: Sarvam AI through FastAPI when VITE_API_URL is set, otherwise the
  browser's speechSynthesis. Speech to text: browser SpeechRecognition when present,
  otherwise a recording sent to FastAPI /stt.
  A tiny event bus publishes a 0..1 "level" so the 3D companion can bounce in time.
*/

type LevelListener = (level: number, speaking: boolean) => void
const listeners = new Set<LevelListener>()
export function onSpeechLevel(fn: LevelListener) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
function emit(level: number, speaking: boolean) {
  listeners.forEach((fn) => fn(level, speaking))
}

/* Told when the device has no voice for a language, so the screen can say so. */
const noVoiceListeners = new Set<(lang: Lang) => void>()
export function onNoVoice(fn: (lang: Lang) => void) {
  noVoiceListeners.add(fn)
  return () => noVoiceListeners.delete(fn)
}

let currentAudio: HTMLAudioElement | null = null
let raf = 0
let fakeTimer = 0

export function stopSpeaking() {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }
  cancelAnimationFrame(raf)
  clearInterval(fakeTimer)
  emit(0, false)
}

/**
 * Work out which language a piece of text is written in, from its script, so typed or
 * pasted text is read with the right voice whatever the app language is set to.
 */
export function detectLang(text: string, fallback: Lang): Lang {
  const count = { kn: 0, hi: 0, ta: 0, te: 0, en: 0 }
  for (const ch of text) {
    const c = ch.codePointAt(0)!
    if (c >= 0x0c80 && c <= 0x0cff) count.kn++
    else if (c >= 0x0900 && c <= 0x097f) count.hi++
    else if (c >= 0x0b80 && c <= 0x0bff) count.ta++
    else if (c >= 0x0c00 && c <= 0x0c7f) count.te++
    else if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a)) count.en++
  }
  const best = (Object.keys(count) as Lang[]).reduce((a, b) => (count[b] > count[a] ? b : a), fallback)
  return count[best] === 0 ? fallback : best
}

/** Browsers fill their voice list a moment after loading; wait for it. */
function voicesReady(): Promise<void> {
  if (typeof speechSynthesis === 'undefined' || speechSynthesis.getVoices().length) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done)
      resolve()
    }
    speechSynthesis.addEventListener('voiceschanged', done)
    setTimeout(done, 1500)
  })
}

function pickVoice(lang: Lang) {
  if (typeof speechSynthesis === 'undefined') return undefined
  const tag = bcp47(lang)
  const voices = speechSynthesis.getVoices()
  return voices.find((v) => v.lang === tag) ?? voices.find((v) => v.lang.startsWith(tag.slice(0, 2))) ?? undefined
}

function speakBrowser(text: string, lang: Lang): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = bcp47(lang)
    const v = pickVoice(lang)
    if (v) u.voice = v
    else if (lang !== 'en') {
      // An English voice would skip the non-Latin text and read only the Latin words
      noVoiceListeners.forEach((fn) => fn(lang))
      return resolve()
    }
    u.rate = 0.88 // a little slower for older listeners
    u.pitch = 1.05
    let pulse = 0
    u.onstart = () => {
      // speechSynthesis gives no audio stream, so word boundaries drive a soft pulse
      fakeTimer = window.setInterval(() => {
        pulse *= 0.82
        emit(0.25 + pulse * 0.75, true)
      }, 50)
    }
    u.onboundary = () => {
      pulse = 1
    }
    const done = () => {
      clearInterval(fakeTimer)
      emit(0, false)
      resolve()
    }
    u.onend = done
    u.onerror = done
    speechSynthesis.speak(u)
  })
}

function playWithLevels(url: string): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.src = url
    currentAudio = audio
    let ctx: AudioContext | null = null
    try {
      ctx = new AudioContext()
      const src = ctx.createMediaElementSource(audio)
      const an = ctx.createAnalyser()
      an.fftSize = 256
      src.connect(an)
      an.connect(ctx.destination)
      const buf = new Uint8Array(an.frequencyBinCount)
      const tick = () => {
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (const b of buf) sum += Math.abs(b - 128)
        emit(Math.min(1, (sum / buf.length) / 24), true)
        raf = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      /* no Web Audio: still play the sound */
    }
    const done = () => {
      cancelAnimationFrame(raf)
      emit(0, false)
      ctx?.close()
      resolve()
    }
    audio.onended = done
    audio.onerror = done
    audio.play().catch(done)
  })
}

/** Speak text in the elder's language. Resolves when finished. */
export async function speak(text: string, appLang: Lang) {
  stopSpeaking()
  const lang = detectLang(text, appLang) // read it in the language it is written in
  if (API_URL) {
    const url = await apiTTS(text, lang).catch(() => null)
    if (url) return playWithLevels(url)
  }
  await voicesReady()
  return speakBrowser(text, lang)
}

export async function playUrl(url: string) {
  stopSpeaking()
  return playWithLevels(url)
}

// ---------- Listening ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SR: any = typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null

export const canListen = () => Boolean(SR) || (Boolean(API_URL) && typeof MediaRecorder !== 'undefined')

export interface Listener {
  stop: () => void
}

/**
 * Push-to-talk. Call on press; call stop() on release. onResult gets the final text.
 */
export function listen(lang: Lang, onPartial: (t: string) => void, onResult: (t: string) => void, onError: () => void): Listener {
  stopSpeaking()
  if (SR) {
    const rec = new SR()
    rec.lang = bcp47(lang)
    rec.interimResults = true
    rec.continuous = true
    let finalText = ''
    let latest = ''
    rec.onresult = (e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalText += r[0].transcript
        else interim += r[0].transcript
      }
      latest = (finalText + ' ' + interim).trim()
      onPartial(latest)
    }
    rec.onerror = () => onError()
    let ended = false
    rec.onend = () => {
      if (ended) return
      ended = true
      onResult((finalText || latest).trim())
    }
    rec.start()
    return { stop: () => rec.stop() }
  }
  if (API_URL && typeof MediaRecorder !== 'undefined') {
    let recorder: MediaRecorder | null = null
    const chunks: Blob[] = []
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        recorder = new MediaRecorder(stream)
        recorder.ondataavailable = (e) => chunks.push(e.data)
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop())
          const text = await apiSTT(new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' }), lang).catch(() => '')
          onResult(text)
        }
        recorder.start()
      })
      .catch(onError)
    return { stop: () => recorder?.state === 'recording' && recorder.stop() }
  }
  onError()
  return { stop: () => {} }
}
