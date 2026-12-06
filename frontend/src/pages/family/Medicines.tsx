import { useState } from 'react'
import { Camera, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { API_URL, apiExtract } from '../../lib/api'
import type { ExtractedMedicine } from '../../lib/api'
import { PillGlyph, Skeleton } from '../../components/ui'
import { SLOTS } from '../../lib/types'
import type { Medicine, Routine, Slot } from '../../lib/types'
import { dosesForDay, uid } from '../../lib/seed'
import { PageTitle, Section, btn, btnPrimary, input } from './ui'

const COLOURS = [
  { hex: '#F3EFE6', name: 'white' },
  { hex: '#EFE3B8', name: 'pale yellow' },
  { hex: '#E9C9B8', name: 'pink' },
  { hex: '#E8B27A', name: 'orange' },
  { hex: '#BFD0DE', name: 'light blue' },
  { hex: '#C9DCC4', name: 'light green' },
]

type Draft = Omit<Medicine, 'id' | 'explanation'> & { id?: string }

const blank: Draft = { name: '', dose: '', purposePlain: '', timing: ['morning'], days: [], withFood: 'with', shape: 'round', colour: COLOURS[0].hex, colourName: 'white round' }

function fromExtract(x: ExtractedMedicine): Draft {
  return {
    ...blank,
    name: x.name,
    dose: x.dose,
    timing: x.timing.filter((t): t is Slot => (SLOTS as string[]).includes(t)),
    withFood: x.with_food,
    purposePlain: x.purpose_plain ?? '',
  }
}

/* Without a backend, show what the extraction step looks like on a sample strip. */
const DEMO_EXTRACT: ExtractedMedicine[] = [
  { name: 'Pantoprazole', dose: '40 mg tablet', timing: ['morning'], with_food: 'without', purpose_plain: 'Reduces stomach acid', confidence: 0.92 },
  { name: 'Telmisartan', dose: '40 mg tablet', timing: ['night'], with_food: 'any', purpose_plain: 'Keeps blood pressure steady', confidence: 0.81 },
]

function MedicineForm({ initial, onSave, onCancel, note }: { initial: Draft; onSave: (d: Draft) => void; onCancel: () => void; note?: string }) {
  const [d, setD] = useState<Draft>(initial)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  return (
    <form
      className="card grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!d.name.trim() || !d.timing.length) return
        onSave(d)
      }}
    >
      {note && <p className="md:col-span-2 font-bold">{note}</p>}
      <label className="block">
        <span className="font-bold">Name</span>
        <input className={`${input} mt-1`} value={d.name} onChange={(e) => set('name', e.target.value)} required />
      </label>
      <label className="block">
        <span className="font-bold">Dose</span>
        <input className={`${input} mt-1`} value={d.dose} onChange={(e) => set('dose', e.target.value)} placeholder="5 mg tablet" />
      </label>
      <label className="block md:col-span-2">
        <span className="font-bold">What it is for, in plain words</span>
        <input className={`${input} mt-1`} value={d.purposePlain} onChange={(e) => set('purposePlain', e.target.value)} placeholder="Keeps your blood pressure steady" />
      </label>
      <fieldset>
        <legend className="font-bold">When</legend>
        <div className="mt-1 flex flex-wrap gap-3">
          {SLOTS.map((s) => (
            <label key={s} className="flex min-h-[44px] items-center gap-2 capitalize">
              <input type="checkbox" checked={d.timing.includes(s)} onChange={(e) => set('timing', e.target.checked ? [...d.timing, s] : d.timing.filter((x) => x !== s))} className="h-5 w-5 accent-[#1F5C52]" />
              {s}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="font-bold">Food</span>
        <select className={`${input} mt-1`} value={d.withFood} onChange={(e) => set('withFood', e.target.value as Draft['withFood'])}>
          <option value="with">With food</option>
          <option value="without">Empty stomach</option>
          <option value="any">Either</option>
        </select>
      </label>
      <label className="block">
        <span className="font-bold">How often</span>
        <select className={`${input} mt-1`} value={d.days.length ? 'weekly' : 'daily'} onChange={(e) => set('days', e.target.value === 'weekly' ? [0] : [])}>
          <option value="daily">Every day</option>
          <option value="weekly">Once a week, Sunday</option>
        </select>
      </label>
      <div className="flex items-end gap-4">
        <label className="block flex-1">
          <span className="font-bold">Looks like</span>
          <div className="mt-1 flex gap-2">
            <select className={input} value={d.shape} onChange={(e) => set('shape', e.target.value as Draft['shape'])}>
              <option value="round">Round</option>
              <option value="oval">Oval</option>
              <option value="capsule">Long capsule</option>
              <option value="sachet">Sachet</option>
            </select>
            <select className={input} value={d.colour} onChange={(e) => set('colour', e.target.value)} aria-label="Colour">
              {COLOURS.map((c) => (
                <option key={c.hex} value={c.hex}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </label>
        <PillGlyph med={d} size={52} />
      </div>
      <div className="flex gap-3 md:col-span-2">
        <button type="submit" className={btnPrimary}>
          Confirm and save
        </button>
        <button type="button" className={btn} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function FamilyMedicines() {
  const { state, update } = useStore()
  const [editing, setEditing] = useState<Draft | null>(null)
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [extracting, setExtracting] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [demoExtract, setDemoExtract] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)

  const save = (d: Draft) => {
    const colourName = `${COLOURS.find((c) => c.hex === d.colour)?.name ?? ''} ${d.shape === 'capsule' ? 'oblong' : d.shape}`.trim()
    const food = d.withFood === 'with' ? 'with food' : d.withFood === 'without' ? 'on an empty stomach' : 'with or without food'
    update((s) => {
      if (d.id) {
        const m = s.medicines.find((x) => x.id === d.id)!
        Object.assign(m, { ...d, colourName })
        // Clear cached translations so the explanation is rebuilt for the new details
        m.explanation = { en: { purpose: d.purposePlain || m.explanation.en?.purpose || '', how: `${d.timing.join(' and ')}, ${food}.`, watch: m.explanation.en?.watch ?? 'Ask Dr. Meera what to watch for.' } }
      } else {
        const m: Medicine = { ...d, id: uid('med'), colourName, explanation: { en: { purpose: d.purposePlain ? `${d.purposePlain}.` : '', how: `One, ${d.timing.join(' and ')}, ${food}.`, watch: 'Ask Dr. Meera what to watch for.' } } }
        s.medicines.push(m)
        const later = dosesForDay([m], new Date()).filter((x) => new Date(x.scheduledAt) > new Date())
        s.doses.push(...later)
      }
    })
  }

  const onFile = async (f: File) => {
    setPreview(URL.createObjectURL(f))
    setExtracting(true)
    setDrafts(null)
    try {
      if (!API_URL) throw new Error('demo')
      const items = await apiExtract(f)
      setDemoExtract(false)
      setDrafts(items.map(fromExtract))
    } catch {
      await new Promise((r) => setTimeout(r, 1200))
      setDemoExtract(true)
      setDrafts(DEMO_EXTRACT.map(fromExtract))
    } finally {
      setExtracting(false)
    }
  }

  return (
    <div>
      <PageTitle
        sub="Every medicine added from a photo is checked by you before it is saved."
        action={
          <div className="flex gap-3">
            <label className={`${btn} cursor-pointer`}>
              <Camera size={20} aria-hidden="true" /> Photograph prescription
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            </label>
            <button className={btnPrimary} onClick={() => setEditing({ ...blank })}>
              <Plus size={20} aria-hidden="true" /> Add by typing
            </button>
          </div>
        }
      >
        Medicines
      </PageTitle>

      {(extracting || drafts) && (
        <Section title="From the prescription photo">
          <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
            {preview && <img src={preview} alt="Prescription you uploaded" className="w-full rounded-soft border border-line object-cover" />}
            <div className="space-y-4">
              {extracting && (
                <div className="space-y-3" role="status" aria-label="Reading the prescription">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              )}
              {demoExtract && <p className="rounded-soft border border-line bg-surface p-3">No backend is connected, so this shows a sample result. With FastAPI running, Gemini vision reads your photo (Tesseract is the fallback).</p>}
              {drafts?.map((d, i) => (
                <MedicineForm
                  key={`${d.name}${i}`}
                  initial={d}
                  note={`Found: ${d.name}. Please check every field.`}
                  onSave={(x) => {
                    save(x)
                    setDrafts((ds) => ds!.filter((_, j) => j !== i))
                  }}
                  onCancel={() => setDrafts((ds) => ds!.filter((_, j) => j !== i))}
                />
              ))}
              {drafts && drafts.length === 0 && <p>All done. Nothing left to check.</p>}
            </div>
          </div>
        </Section>
      )}

      {editing && (
        <Section title={editing.id ? `Edit ${editing.name}` : 'New medicine'}>
          <MedicineForm
            initial={editing}
            onSave={(d) => {
              save(d)
              setEditing(null)
            }}
            onCancel={() => setEditing(null)}
          />
        </Section>
      )}

      <Section title="Current medicines">
        <table className="w-full text-left">
          <thead className="text-ink2">
            <tr className="border-b border-line">
              <th className="py-2 font-normal" colSpan={2}>
                Medicine
              </th>
              <th className="py-2 font-normal">When</th>
              <th className="py-2 font-normal">For</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {state.medicines.map((m) => (
              <tr key={m.id} className="border-b border-line align-top hover:bg-surface">
                <td className="w-12 py-3">
                  <PillGlyph med={m} size={36} />
                </td>
                <td className="py-3 pr-4">
                  <p className="font-bold">{m.name}</p>
                  <p className="text-ink2">{m.dose}</p>
                </td>
                <td className="py-3 pr-4 capitalize">
                  {m.timing.join(', ')}
                  <p className="normal-case text-ink2">{m.days.length ? 'Sundays only' : 'every day'}, {m.withFood === 'with' ? 'with food' : m.withFood === 'without' ? 'empty stomach' : 'any time'}</p>
                </td>
                <td className="py-3 pr-4">{m.purposePlain}</td>
                <td className="py-3 text-right">
                  {removing === m.id ? (
                    <span className="flex flex-wrap justify-end gap-2">
                      <span className="w-full text-right">Stop reminding about {m.name}?</span>
                      <button
                        className={btn}
                        onClick={() => {
                          update((s) => {
                            s.medicines = s.medicines.filter((x) => x.id !== m.id)
                            s.doses = s.doses.filter((x) => x.medicineId !== m.id || x.status !== 'pending')
                          })
                          setRemoving(null)
                        }}
                      >
                        Yes, remove
                      </button>
                      <button className={btn} onClick={() => setRemoving(null)}>
                        Keep
                      </button>
                    </span>
                  ) : (
                    <span className="flex justify-end gap-2">
                      <button className={btn} aria-label={`Edit ${m.name}`} onClick={() => setEditing({ ...m })}>
                        <PencilSimple size={18} aria-hidden="true" /> Edit
                      </button>
                      <button className={btn} aria-label={`Remove ${m.name}`} onClick={() => setRemoving(m.id)}>
                        <Trash size={18} aria-hidden="true" />
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[15px] text-ink2">HelperBot explains medicines in plain words and never changes doses. Follow Dr. Meera&rsquo;s instructions.</p>
      </Section>

      <Routines routines={state.routines} />
    </div>
  )
}

function Routines({ routines }: { routines: Routine[] }) {
  const { update } = useStore()
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('17:00')
  const [kind, setKind] = useState<Routine['kind']>('water')
  return (
    <Section title="Daily routine reminders">
      <ul className="divide-y divide-line border-y border-line">
        {routines
          .slice()
          .sort((a, b) => (a.time < b.time ? -1 : 1))
          .map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 py-3 hover:bg-surface">
              <span>
                <strong className="mr-3 tabular-nums">{r.time}</strong>
                {r.title}
              </span>
              <button className={btn} onClick={() => update((s) => void (s.routines = s.routines.filter((x) => x.id !== r.id)))}>
                Remove
              </button>
            </li>
          ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          update((s) => void s.routines.push({ id: uid('rt'), title: title.trim(), time, kind, days: [] }))
          setTitle('')
        }}
      >
        <label>
          <span className="block font-bold">Reminder</span>
          <input className={`${input} mt-1 w-64`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A glass of buttermilk" />
        </label>
        <label>
          <span className="block font-bold">Type</span>
          <select className={`${input} mt-1`} value={kind} onChange={(e) => setKind(e.target.value as Routine['kind'])}>
            <option value="water">Water</option>
            <option value="walk">Walk</option>
            <option value="meal">Meal</option>
            <option value="call">Call</option>
          </select>
        </label>
        <label>
          <span className="block font-bold">Time</span>
          <input type="time" className={`${input} mt-1`} value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <button className={btnPrimary} type="submit">
          Add reminder
        </button>
      </form>
    </Section>
  )
}
