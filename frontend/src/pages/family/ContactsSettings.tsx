import { useState } from 'react'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/seed'
import { photoSrc } from '../../components/illustrations'
import type { Contact } from '../../lib/types'
import { PageTitle, Section, btn, btnPrimary, input } from './ui'

async function shrink(file: File) {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  await img.decode()
  const s = Math.min(1, 640 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = img.width * s
  c.height = img.height * s
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  URL.revokeObjectURL(url)
  return c.toDataURL('image/jpeg', 0.82)
}

export default function ContactsSettings() {
  const { state, update } = useStore()
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<Contact>({ id: '', name: '', relation: '', phone: '', isEmergency: false, portrait: 'other' })
  const [removing, setRemoving] = useState<string | null>(null)
  const p = state.profile
  const patch = (id: string, fn: (c: Contact) => void) => update((s) => fn(s.contacts.find((c) => c.id === id)!))

  return (
    <div>
      <PageTitle sub="The first four people appear as big photo tiles on Shanta's People screen.">Contacts and settings</PageTitle>

      <Section title="People" aside={<button className={btn} onClick={() => setAdding(true)}>Add a person</button>}>
        <ul className="divide-y divide-line border-y border-line">
          {state.contacts.map((c) => (
            <li key={c.id} className="grid gap-4 py-4 md:grid-cols-[96px_1fr_auto] md:items-center">
              <label className="group relative block w-24 cursor-pointer">
                <img src={photoSrc(c.photoUrl, c.portrait)} alt={c.name} className="h-24 w-24 rounded-soft border border-line object-cover" />
                <span className="mt-1 block text-center text-[14px] underline">Change photo</span>
                <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    const u = await shrink(f)
                    patch(c.id, (x) => void (x.photoUrl = u))
                  }} />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label>
                  <span className="text-[14px] text-ink2">Name</span>
                  <input className={input} value={c.name} onChange={(e) => patch(c.id, (x) => void (x.name = e.target.value))} />
                </label>
                <label>
                  <span className="text-[14px] text-ink2">Relation</span>
                  <input className={input} value={c.relation} onChange={(e) => patch(c.id, (x) => void (x.relation = e.target.value))} />
                </label>
                <label>
                  <span className="text-[14px] text-ink2">Phone with country code</span>
                  <input className={input} inputMode="tel" value={`+${c.phone}`} onChange={(e) => patch(c.id, (x) => void (x.phone = e.target.value.replace(/\D/g, '')))} />
                </label>
                <label className="flex min-h-[44px] items-center gap-2 sm:col-span-3">
                  <input type="checkbox" className="h-5 w-5 accent-[#1F5C52]" checked={c.isEmergency} onChange={(e) => patch(c.id, (x) => void (x.isEmergency = e.target.checked))} />
                  Emergency contact: gets an SMS or WhatsApp message when Shanta presses Help, misses the check-in, or a fall or scam is detected
                </label>
              </div>
              <div className="text-right">
                {removing === c.id ? (
                  <span className="flex flex-col items-end gap-2">
                    <span>Remove {c.name} from her People screen?</span>
                    <span className="flex gap-2">
                      <button className={btn} onClick={() => (update((s) => void (s.contacts = s.contacts.filter((x) => x.id !== c.id))), setRemoving(null))}>
                        Yes, remove
                      </button>
                      <button className={btn} onClick={() => setRemoving(null)}>
                        Keep
                      </button>
                    </span>
                  </span>
                ) : (
                  <button className={btn} onClick={() => setRemoving(c.id)}>
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {adding && (
          <form
            className="card mt-4 grid gap-3 p-5 sm:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.name || !draft.phone) return
              update((s) => void s.contacts.push({ ...draft, id: uid('ct') }))
              setAdding(false)
              setDraft({ id: '', name: '', relation: '', phone: '', isEmergency: false, portrait: 'other' })
            }}
          >
            <input className={input} placeholder="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            <input className={input} placeholder="Relation" value={draft.relation} onChange={(e) => setDraft({ ...draft, relation: e.target.value })} />
            <input className={input} placeholder="+91 98450 00000" inputMode="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value.replace(/\D/g, '') })} required />
            <div className="flex gap-3 sm:col-span-3">
              <button className={btnPrimary} type="submit">
                Save person
              </button>
              <button className={btn} type="button" onClick={() => setAdding(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </Section>

      <Section title="Check-ins and safety">
        <div className="card grid gap-5 p-5 md:grid-cols-2">
          <label>
            <span className="font-bold">Morning check-in time</span>
            <input type="time" className={`${input} mt-1`} value={p.checkInTime} onChange={(e) => update((s) => void (s.profile.checkInTime = e.target.value))} />
            <span className="mt-1 block text-[15px] text-ink2">If Shanta has not used HelperBot by this time, it asks &ldquo;Good morning, are you okay?&rdquo;. No answer in 30 minutes, and her emergency contacts are told.</span>
          </label>
          <div>
            <p className="font-bold">Memory help</p>
            <p className="mt-1">{p.memoryTracking ? 'On, with her consent.' : 'Off.'}</p>
            <p className="mt-1 text-[15px] text-ink2">Only Shanta can switch this, from her own Settings screen. It was explained to her in plain words in her language.</p>
          </div>
          <div>
            <p className="font-bold">Fall check</p>
            <p className="mt-1">{p.fallDetection ? 'On (experimental)' : 'Off'}</p>
            <p className="mt-1 text-[15px] text-ink2">Uses the phone&rsquo;s motion sensor. It can miss falls and can be set off by a dropped phone, so it is only an extra layer.</p>
          </div>
        </div>
      </Section>

      <Section title="What HelperBot knows about Shanta">
        <p className="mb-3 max-w-2xl text-ink2">A short profile sent with each conversation, so the companion remembers names, likes and small details. Edit it freely, one item per line.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {(['family', 'likes', 'facts'] as const).map((k) => (
            <label key={k}>
              <span className="font-bold capitalize">{k}</span>
              <textarea
                className={`${input} mt-1 min-h-[180px] py-2`}
                value={p.memory[k].join('\n')}
                onChange={(e) => update((s) => void (s.profile.memory[k] = e.target.value.split('\n')))}
              />
            </label>
          ))}
        </div>
      </Section>
    </div>
  )
}
