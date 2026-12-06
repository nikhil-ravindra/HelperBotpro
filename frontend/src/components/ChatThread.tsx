import { useEffect, useMemo, useRef } from 'react'
import { useStore } from '../lib/store'
import { photoSrc } from './illustrations'

export interface ThreadItem {
  id: string
  from: 'arun' | 'shanta'
  text: string
  createdAt: string
  audioUrl?: string
  photoUrl?: string
}

/** Typed messages and voice notes/photos merged into one conversation, oldest first. */
export function useThreadItems(): ThreadItem[] {
  const { state } = useStore()
  return useMemo(() => {
    const typed: ThreadItem[] = state.thread.map((m) => ({ ...m }))
    const notes: ThreadItem[] = state.notes.filter((n) => n.fromId === 'cg_arun').map((n) => ({ id: n.id, from: 'arun', text: n.audioUrl && !n.transcript.startsWith('A voice') ? n.transcript : n.audioUrl ? '' : n.transcript, createdAt: n.createdAt, audioUrl: n.audioUrl, photoUrl: n.photoUrl }))
    return [...typed, ...notes].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
  }, [state.thread, state.notes])
}

const stamp = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

/**
  A chat. `me` decides which side is "mine". Sizes are passed in so Shanta's screen can
  use bigger type than Arun's.
*/
export function ChatThread({ me, big = false, empty }: { me: 'arun' | 'shanta'; big?: boolean; empty: string }) {
  const items = useThreadItems()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [items.length])
  const text = big ? 'text-e-body' : 'text-[18px]'
  return (
    <ol className="space-y-3" aria-live="polite">
      {items.length === 0 && <li className={`rounded-[20px] bg-surface p-6 text-center text-ink2 ${text}`}>{empty}</li>}
      {items.map((m) => {
        const mine = m.from === me
        return (
          <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-[22px] px-5 py-3 ${mine ? 'rounded-br-md bg-sky text-surface' : 'rounded-bl-md bg-surface text-ink border border-line'} ${text}`}>
              <p className={`text-[14px] font-bold opacity-80 ${big ? 'text-e-sm' : ''}`}>{m.from === 'arun' ? 'Arun' : 'Shanta'}</p>
              {m.photoUrl && <img src={photoSrc(m.photoUrl, 'house')} alt="" className="mt-2 max-h-64 rounded-soft object-cover" />}
              {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
              {m.audioUrl && <audio controls src={m.audioUrl} className="mt-2 w-full max-w-xs" />}
              <p className="mt-1 text-right text-[13px] opacity-75">{stamp(m.createdAt)}</p>
            </div>
          </li>
        )
      })}
      <div ref={end} />
    </ol>
  )
}

/** Type and press Enter (or the big button): the message is in the other app straight away. */
export function Composer({ onSend, placeholder, big = false, label = 'Send' }: { onSend: (text: string) => void; placeholder: string; big?: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <form
      className="flex gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        const v = ref.current?.value.trim()
        if (!v) return
        onSend(v)
        if (ref.current) ref.current.value = ''
      }}
    >
      <input ref={ref} autoComplete="off" aria-label={placeholder} placeholder={placeholder} className={`min-h-[56px] min-w-0 flex-1 rounded-[20px] border-2 border-line bg-surface px-5 text-ink placeholder:text-ink2 focus:border-sky ${big ? 'text-e-body' : 'text-[18px]'}`} />
      <button type="submit" className={`min-h-[56px] rounded-[20px] bg-sky px-7 font-bold text-surface ${big ? 'text-e-lg' : 'text-[18px]'}`}>
        {label}
      </button>
    </form>
  )
}
