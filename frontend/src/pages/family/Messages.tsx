import { useRef, useState } from 'react'
import { Microphone, Stop, ImageSquare } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/seed'
import { ChatThread, Composer } from '../../components/ChatThread'
import { btn, btnPrimary } from './ui'

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(b)
  })

/** Shrink photos before storing them, so the demo stays within browser storage. */
async function shrinkImage(file: File, max = 900): Promise<string> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  await img.decode()
  const scale = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * scale)
  c.height = Math.round(img.height * scale)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  URL.revokeObjectURL(url)
  return c.toDataURL('image/jpeg', 0.8)
}

export default function Messages() {
  const { update } = useStore()
  const [recording, setRecording] = useState(false)
  const [audio, setAudio] = useState<string | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [error, setError] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const timer = useRef(0)

  const start = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        setAudio(await toDataUrl(new Blob(chunks, { type: r.mimeType })))
        setRecording(false)
      }
      r.start()
      rec.current = r
      setRecording(true)
      timer.current = window.setTimeout(() => r.state === 'recording' && r.stop(), 30_000) // short notes, 30 s max
    } catch {
      setError('The browser did not allow the microphone.')
    }
  }
  const stop = () => {
    clearTimeout(timer.current)
    rec.current?.state === 'recording' && rec.current.stop()
  }

  const sendText = (text: string) =>
    update((s) => {
      s.thread.push({ id: uid('th'), from: 'arun', text, createdAt: new Date().toISOString() })
    })

  const sendMedia = () => {
    if (!audio && !photo) return
    update((s) => {
      s.notes.unshift({ id: uid('note'), fromName: 'Arun', fromId: 'cg_arun', transcript: 'A voice message from Arun.', audioUrl: audio ?? undefined, photoUrl: photo ?? undefined, createdAt: new Date().toISOString() })
    })
    setAudio(null)
    setPhoto(null)
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="rounded-[28px] bg-gradient-to-br from-sky to-grape p-6 text-surface">
        <h1 className="font-display text-3xl">Chat with Amma</h1>
        <p className="mt-1 text-lg opacity-95">Whatever you type shows up at once in the Messages tab on her screen.</p>
      </div>

      <div className="min-h-[320px] rounded-[24px] border border-line bg-cream p-4">
        <ChatThread me="arun" empty="No messages yet. Type something below to say hello." />
      </div>

      <Composer onSend={sendText} placeholder="Type a message to Amma and press Enter" />

      <details className="rounded-[20px] border border-line bg-surface p-5">
        <summary className="cursor-pointer text-lg font-bold">Send a voice note or a photo instead</summary>
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {recording ? (
              <button className={btnPrimary} onClick={stop}>
                <Stop size={20} weight="fill" aria-hidden="true" /> Stop recording
              </button>
            ) : (
              <button className={btn} onClick={start}>
                <Microphone size={20} aria-hidden="true" /> {audio ? 'Record again' : 'Record a voice note'}
              </button>
            )}
            <label className={`${btn} cursor-pointer`}>
              <ImageSquare size={20} aria-hidden="true" /> {photo ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={async (e) => e.target.files?.[0] && setPhoto(await shrinkImage(e.target.files[0]))} />
            </label>
            {recording && <span className="font-bold">Recording, up to 30 seconds</span>}
          </div>
          {audio && <audio controls src={audio} className="w-full" />}
          {photo && <img src={photo} alt="Photo to send" className="max-h-56 rounded-soft border border-line" />}
          {error && <p className="font-bold text-alert">{error}</p>}
          <button className={btnPrimary} onClick={sendMedia} disabled={recording || (!audio && !photo)}>
            Send to Amma
          </button>
        </div>
      </details>
    </div>
  )
}
