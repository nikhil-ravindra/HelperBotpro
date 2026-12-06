import type { Lang } from './types'

/*
  Thin client for the FastAPI backend. Every call is optional: when VITE_API_URL is
  empty (demo mode) the app uses its local engine instead. Callers always handle a
  rejected promise by falling back to local behaviour.
*/

export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

async function post<T>(path: string, body: unknown, timeoutMs = 15000): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`${path} ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

export interface ChatRequest {
  elder_id: string
  text: string
  lang: Lang
  memory_summary: string
  recent: { role: string; text: string }[]
  context: Record<string, unknown>
}
export interface ChatResponse {
  reply: string
  audio_url?: string | null
  flag?: string | null
  actions?: string[]
}

export const apiChat = (req: ChatRequest) => post<ChatResponse>('/chat', req, 20000)

export async function apiTTS(text: string, lang: Lang): Promise<string | null> {
  const r = await post<{ audio_url: string | null }>('/tts', { text, lang })
  if (!r.audio_url) return null
  return r.audio_url.startsWith('http') || r.audio_url.startsWith('data:') ? r.audio_url : `${API_URL}${r.audio_url}`
}

export async function apiSTT(blob: Blob, lang: Lang): Promise<string> {
  const fd = new FormData()
  fd.append('audio', blob, 'speech.webm')
  fd.append('lang', lang)
  const res = await fetch(`${API_URL}/stt`, { method: 'POST', body: fd })
  if (!res.ok) throw new Error('stt')
  return ((await res.json()) as { text: string }).text
}

export interface ExtractedMedicine {
  name: string
  dose: string
  timing: string[]
  with_food: 'with' | 'without' | 'any'
  purpose_plain?: string
  confidence?: number
}
export async function apiExtract(file: File): Promise<ExtractedMedicine[]> {
  const fd = new FormData()
  fd.append('image', file)
  const res = await fetch(`${API_URL}/medicines/extract`, { method: 'POST', body: fd })
  if (!res.ok) throw new Error('extract')
  return ((await res.json()) as { items: ExtractedMedicine[] }).items
}

export async function apiExplain(name: string, dose: string, lang: Lang) {
  const res = await fetch(`${API_URL}/medicines/explain?name=${encodeURIComponent(name)}&dose=${encodeURIComponent(dose)}&lang=${lang}`)
  if (!res.ok) throw new Error('explain')
  return (await res.json()) as { purpose: string; how: string; watch: string }
}

/** SOS never depends on the LLM. This hits a plain endpoint that only sends messages. */
export const apiSOS = (body: { elder_id: string; elder_name: string; type: string; summary: string; location?: { lat: number; lng: number } }) =>
  post<{ notified: string[] }>('/alerts/sos', body, 8000)

/** Save a life story; the server tidies it with the LLM and returns the polished text. */
export const apiStory = (body: { elder_id: string; prompt: string; raw_text: string }) => post<{ polished_text: string }>('/stories', body, 20000)
