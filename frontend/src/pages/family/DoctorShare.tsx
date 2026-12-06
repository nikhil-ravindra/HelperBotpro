import { useState } from 'react'
import { Copy, LinkSimple } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { PageTitle, Section, btn, btnPrimary } from './ui'

function token() {
  const a = new Uint8Array(18)
  crypto.getRandomValues(a)
  return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]!)
}

export default function DoctorShare() {
  const { state, update } = useStore()
  const [days, setDays] = useState(7)
  const [copied, setCopied] = useState('')
  const now = Date.now()
  const live = state.shares.filter((s) => new Date(s.expiresAt).getTime() > now)
  const link = (t: string) => `${location.origin}/doctor/${t}`

  return (
    <div>
      <PageTitle sub="A read-only summary for Dr. Meera: medicines, how regularly they were taken, memory patterns and alerts from the last 30 days.">Doctor link</PageTitle>
      <Section title="Create a link">
        <div className="card flex flex-wrap items-end gap-4 p-5">
          <label>
            <span className="block font-bold">Link works for</span>
            <select className="mt-1 min-h-[44px] rounded-soft border border-line bg-surface px-3" value={days} onChange={(e) => setDays(+e.target.value)}>
              <option value={1}>1 day</option>
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
            </select>
          </label>
          <button
            className={btnPrimary}
            onClick={() =>
              update((s) => void s.shares.unshift({ token: token(), createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + days * 864e5).toISOString() }))
            }
          >
            <LinkSimple size={20} aria-hidden="true" /> Create link
          </button>
          <p className="basis-full text-[15px] text-ink2">Anyone with the link can read the summary until it expires. Row-level security on the server stops the link from showing anything else.</p>
        </div>
      </Section>
      <Section title="Active links">
        {live.length === 0 ? (
          <p className="card p-4">No active links.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {live.map((s) => (
              <li key={s.token} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <a className="break-all underline" href={link(s.token)} target="_blank" rel="noreferrer">
                    {link(s.token)}
                  </a>
                  <p className="text-ink2">Expires {new Date(s.expiresAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    className={btn}
                    onClick={() => {
                      navigator.clipboard?.writeText(link(s.token))
                      setCopied(s.token)
                    }}
                  >
                    <Copy size={18} aria-hidden="true" /> {copied === s.token ? 'Copied' : 'Copy'}
                  </button>
                  <button className={btn} onClick={() => update((d) => void (d.shares = d.shares.filter((x) => x.token !== s.token)))}>
                    Stop sharing
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  )
}
