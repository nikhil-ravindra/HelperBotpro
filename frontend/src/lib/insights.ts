import type { AppState, QuestionLog } from './types'
import { addDays, startOfDay } from './seed'
import { detectIntent } from './companion'

/*
  Memory pattern notes for family and doctor. Never shown to the elder.
  In demo mode, near-duplicate questions are grouped with a token-overlap score.
  The backend does the same with sentence-transformer embeddings
  (paraphrase-multilingual-MiniLM-L12-v2) and pgvector; see backend/app/insights.py.
*/

const STOP = new Set('a an the i my me is it was did do does have has had to of for at in on today now please tell yet what am are you your ji amma'.split(' '))
const CANON: Record<string, string> = { tablets: 'tablet', medicine: 'tablet', medicines: 'tablet', pill: 'tablet', pills: 'tablet', took: 'take', taken: 'take', morning: '', date: 'day' }

export function tokens(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .map((w) => (w in CANON ? CANON[w] : w))
      .filter((w) => w && !STOP.has(w)),
  )
}

export function similarity(a: string, b: string) {
  const A = tokens(a)
  const B = tokens(b)
  if (!A.size || !B.size) return 0
  let inter = 0
  A.forEach((x) => B.has(x) && inter++)
  return inter / (A.size + B.size - inter)
}

export interface Cluster {
  label: string
  items: QuestionLog[]
}

export function cluster(qs: QuestionLog[], threshold = 0.5): Cluster[] {
  const clusters: Cluster[] = []
  for (const q of qs) {
    const hit = clusters.find((c) => similarity(c.items[0].text, q.text) >= threshold)
    if (hit) hit.items.push(q)
    else clusters.push({ label: q.text, items: [q] })
  }
  for (const c of clusters) {
    const counts = new Map<string, number>()
    c.items.forEach((i) => counts.set(i.text, (counts.get(i.text) ?? 0) + 1))
    c.label = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
  }
  return clusters.sort((a, b) => b.items.length - a.items.length)
}

export interface InsightNote {
  id: string
  type: 'repeat_today' | 'repeat_week' | 'orientation' | 'night' | 'missed' | 'names'
  summary: string
  detail?: string
  count: number
  window: '24h' | '7d'
}

const dayLabel = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'long' })
const timeLabel = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export function computeInsights(state: AppState, now = new Date()): InsightNote[] {
  if (!state.profile.memoryTracking) return []
  const notes: InsightNote[] = []
  const since24 = now.getTime() - 24 * 3600e3
  const today0 = startOfDay(now).getTime()
  const week0 = addDays(startOfDay(now), -6).getTime()
  const week = state.questions.filter((q) => new Date(q.createdAt).getTime() >= week0)
  const last24 = week.filter((q) => new Date(q.createdAt).getTime() >= since24)

  const todayLabels: string[] = []
  // 1. Same question many times in the last 24 hours, compared with the usual day
  for (const c of cluster(last24)) {
    if (c.items.length < 3) continue
    const before = week.filter((q) => new Date(q.createdAt).getTime() < today0 && similarity(q.text, c.label) >= 0.5).length
    const usual = Math.max(1, Math.round(before / 6))
    todayLabels.push(c.label)
    notes.push({
      id: `rep_${c.label}`,
      type: 'repeat_today',
      summary: `Asked “${c.label}” ${c.items.length} times today, usually about ${usual === 1 ? 'once' : `${usual} times`}.`,
      detail: `Times: ${c.items.map((i) => timeLabel(new Date(i.createdAt))).join(', ')}`,
      count: c.items.length,
      window: '24h',
    })
  }

  // 2. Asking for the day or date across the week
  const dayQs = week.filter((q) => detectIntent(q.text) === 'day')
  if (dayQs.length >= 3) {
    notes.push({ id: 'orient', type: 'orientation', summary: `Asked what day it is ${dayQs.length} times this week.`, detail: [...new Set(dayQs.map((q) => dayLabel(new Date(q.createdAt))))].join(', '), count: dayQs.length, window: '7d' })
  }

  // 3. Repeats across the week that are not already covered today
  for (const c of cluster(week)) {
    if (c.items.length < 4 || todayLabels.some((l) => similarity(l, c.label) >= 0.5) || detectIntent(c.label) === 'day') continue
    const days = new Set(c.items.map((i) => startOfDay(new Date(i.createdAt)).getTime())).size
    notes.push({ id: `wk_${c.label}`, type: 'repeat_week', summary: `Asked “${c.label}” ${c.items.length} times over ${days} days.`, count: c.items.length, window: '7d' })
  }

  // 4. Forgetting recently mentioned names
  const nameQs = week.filter((q) => /who is \w+|what('?s| is) (my )?(son|daughter|doctor)'?s? name/i.test(q.text))
  if (nameQs.length) notes.push({ id: 'names', type: 'names', summary: `Asked who a family member is ${nameQs.length} time${nameQs.length > 1 ? 's' : ''} this week.`, count: nameQs.length, window: '7d' })

  // 5. Activity at night (midnight to 5 am)
  const night = state.messages.filter((m) => m.role === 'elder' && new Date(m.createdAt).getTime() >= week0 && new Date(m.createdAt).getHours() < 5)
  if (night.length) {
    const first = new Date(night[0].createdAt)
    notes.push({ id: 'night', type: 'night', summary: `Was awake and talking at ${timeLabel(first)} early on ${dayLabel(first)}.`, detail: `${night.length} messages between midnight and 5 am this week.`, count: night.length, window: '7d' })
  }

  // 6. Missed reminders
  const missed = state.doses.filter((d) => d.status === 'missed' && new Date(d.scheduledAt).getTime() >= week0)
  if (missed.length) {
    const medName = (id: string) => state.medicines.find((m) => m.id === id)?.name ?? 'Medicine'
    notes.push({
      id: 'missed',
      type: 'missed',
      summary: `${missed.length} dose${missed.length > 1 ? 's' : ''} missed this week after two reminders.`,
      detail: missed.map((d) => `${medName(d.medicineId)} (${d.slot}, ${dayLabel(new Date(d.scheduledAt))})`).join('; '),
      count: missed.length,
      window: '7d',
    })
  }
  return notes
}

/** Questions per day for the last 7 days, with how many were repeats. */
export function weeklyStrip(state: AppState, now = new Date()) {
  return [6, 5, 4, 3, 2, 1, 0].map((i) => {
    const d0 = addDays(startOfDay(now), -i)
    const d1 = addDays(d0, 1)
    const qs = state.questions.filter((q) => {
      const t = new Date(q.createdAt)
      return t >= d0 && t < d1
    })
    const repeats = cluster(qs).reduce((n, c) => n + Math.max(0, c.items.length - 1), 0)
    return { date: d0, total: qs.length, repeats }
  })
}
