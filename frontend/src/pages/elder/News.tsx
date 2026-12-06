import { useEffect, useState } from 'react'
import { useStore } from '../../lib/store'
import { ElderTitle, ListenButton, Skeleton } from '../../components/ui'
import { tx } from '../../lib/elderText'
import { useReadAloud } from './ElderLayout'

interface Item {
  title: string
  source: string
  when: string
}

/* Top headlines from Google News India in Shanta's language, fetched through rss2json. */
async function fetchNews(lang: string): Promise<Item[]> {
  const feed = `https://news.google.com/rss?hl=${lang === 'en' ? 'en-IN' : lang}&gl=IN&ceid=IN:${lang}`
  const r = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`)
  if (!r.ok) throw new Error('news')
  const d = (await r.json()) as { items?: { title: string; pubDate: string }[] }
  const items = (d.items ?? []).slice(0, 8).map((i) => {
    const cut = i.title.lastIndexOf(' - ')
    return { title: cut > 0 ? i.title.slice(0, cut) : i.title, source: cut > 0 ? i.title.slice(cut + 3) : '', when: i.pubDate }
  })
  if (!items.length) throw new Error('empty')
  return items
}

export default function News() {
  const { state } = useStore()
  const lang = state.profile.lang
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setFailed(false)
    setItems(null)
    fetchNews(lang).then(setItems).catch(() => setFailed(true))
  }, [lang, attempt])

  useReadAloud(items ? items.map((i) => i.title).join('. ') : tx(lang, 'newsLoading'))

  return (
    <div>
      <ElderTitle>{tx(lang, 'news')}</ElderTitle>
      {items ? (
        <ul className="space-y-4">
          {items.map((i, n) => (
            <li key={n} className="rounded-[20px] border border-line bg-surface p-5">
              <p className="text-e-lg font-bold leading-snug text-ink">{i.title}</p>
              {i.source && <p className="mt-1 text-e-sm text-ink2">{i.source}</p>}
              <div className="mt-3">
                <ListenButton text={i.title} lang={lang} />
              </div>
            </li>
          ))}
        </ul>
      ) : failed ? (
        <div className="card p-5">
          <p className="text-e-body">{tx(lang, 'newsOffline')}</p>
          <button className="btn-primary mt-4" onClick={() => setAttempt((a) => a + 1)}>
            {tx(lang, 'tryAgain')}
          </button>
        </div>
      ) : (
        <div role="status" aria-label={tx(lang, 'newsLoading')} className="space-y-4">
          {[0, 1, 2, 3].map((k) => (
            <Skeleton key={k} className="h-28 w-full rounded-soft" />
          ))}
          <p className="text-center text-e-body">{tx(lang, 'newsLoading')}</p>
        </div>
      )}
    </div>
  )
}
