import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { SESSION_KEY } from './family/Login'
import { TEAM, CHAT_SINCE_KEY } from '../lib/session'

const NAME_COLOURS = ['#E8604C', '#3B8FD9', '#3FA66B', '#8B5CC7', '#E0577F']

/*
  Step 1: the title and five names. Step 2: a "who is watching" style choice
  between Shanta's app and Arun's dashboard.
*/
export default function Login() {
  const nav = useNavigate()
  const [step, setStep] = useState<'start' | 'profiles'>('start')

  const openShanta = () => {
    sessionStorage.setItem(CHAT_SINCE_KEY, String(Date.now()))
    nav('/app')
  }
  const openArun = () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: 'Arun Rao', role: 'caregiver', demo: true }))
    nav('/family')
  }

  return (
    <div className="bg-aurora flex min-h-screen flex-col items-center justify-center px-6 py-12 text-ink">
      <AnimatePresence mode="wait">
        {step === 'start' ? (
          <motion.div key="start" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-xl text-center">
            <h1 className="font-display text-6xl">HelperBot</h1>
            <div className="mx-auto mt-10 w-full max-w-sm rounded-[24px] border border-line bg-surface/80 px-8 py-7 text-left shadow-sm">
              <p className="text-center text-sm font-bold uppercase tracking-[0.2em] text-ink2">Made by</p>
              <ul className="mt-5 space-y-3" aria-label="Made by">
                {TEAM.map((name, i) => (
                  <li key={name} className="flex items-center gap-4 text-2xl">
                    <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: NAME_COLOURS[i] }} />
                    {name}
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => setStep('profiles')}
              className="tile-lift mt-10 inline-flex min-h-[72px] items-center justify-center rounded-full bg-gradient-to-r from-coral to-rose px-16 text-3xl font-bold text-surface shadow-lg"
            >
              Start
            </button>
          </motion.div>
        ) : (
          <motion.div key="profiles" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-3xl text-center">
            <h1 className="font-display text-5xl">Who is using HelperBot?</h1>
            <div className="mt-12 grid gap-6 sm:grid-cols-2">
              <Profile label="Shanta" sub="The elder app" colour="#F5B83D" colour2="#E8604C" letter="S" onClick={openShanta} />
              <Profile label="Arun" sub="Family dashboard" colour="#3B8FD9" colour2="#8B5CC7" letter="A" onClick={openArun} />
            </div>
            <button onClick={() => setStep('start')} className="mt-12 text-lg underline underline-offset-4">
              Back
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Profile({ label, sub, colour, colour2, letter, onClick }: { label: string; sub: string; colour: string; colour2: string; letter: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-4 rounded-[28px] p-4 outline-offset-4">
      <span
        className="tile-lift flex aspect-square w-full max-w-[240px] items-center justify-center rounded-[28px] font-display text-8xl text-surface shadow-lg"
        style={{ background: `linear-gradient(135deg, ${colour}, ${colour2})` }}
      >
        {letter}
      </span>
      <span className="text-3xl font-bold">{label}</span>
      <span className="-mt-3 text-lg text-ink2">{sub}</span>
    </button>
  )
}
