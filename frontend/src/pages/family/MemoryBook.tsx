import { useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { API_URL } from '../../lib/api'
import { PageTitle, btn, btnPrimary } from './ui'

/*
  Shanta answers one question a day in Talk. HelperBot tidies each answer
  (the LLM on the server, a light clean-up in demo mode) and keeps it here.
*/
export default function MemoryBook() {
  const { state } = useStore()
  const [showRaw, setShowRaw] = useState(false)
  const stories = [...state.stories].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
  const pdf = () => {
    if (API_URL) window.open(`${API_URL}/memory-book/${state.profile.id}.pdf`, '_blank')
    else window.print()
  }
  return (
    <div>
      <div className="no-print">
        <PageTitle
          sub={`${stories.length} stories so far, in Shanta's own words.`}
          action={
            <div className="flex gap-3">
              <button className={btn} onClick={() => setShowRaw((x) => !x)}>
                {showRaw ? 'Show tidied text' : 'Show what she said'}
              </button>
              <button className={btnPrimary} onClick={pdf}>
                <DownloadSimple size={20} aria-hidden="true" /> Download as PDF
              </button>
            </div>
          }
        >
          Memory Book
        </PageTitle>
      </div>
      <article className="print-page mx-auto max-w-2xl rounded-soft border border-line bg-surface px-8 py-10 md:px-14">
        <header className="border-b border-line pb-8 text-center">
          <p className="eyebrow">A Memory Book</p>
          <h2 className="mt-3 text-[2.6rem] leading-tight">The life of {state.profile.name}</h2>
          <p className="mt-2 text-ink2">Told to HelperBot, {state.profile.city}</p>
        </header>
        {stories.map((s, i) => (
          <section key={s.id} className="border-b border-line py-8 last:border-0" style={{ breakInside: 'avoid' }}>
            <p className="eyebrow">Chapter {i + 1}</p>
            <h3 className="mt-2 text-2xl">{s.prompt}</h3>
            <p className="mt-4 font-display text-[1.15rem] leading-relaxed">{showRaw ? s.rawText : s.polishedText}</p>
            <p className="mt-3 text-[14px] text-ink2">{new Date(s.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </section>
        ))}
      </article>
    </div>
  )
}
