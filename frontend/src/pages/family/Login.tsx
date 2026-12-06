import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isDemo, supabase } from '../../lib/supabase'

export const SESSION_KEY = 'hb-family-session'

export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('arun@example.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (isDemo) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: 'Arun Rao', role: 'caregiver', demo: true }))
      nav('/family')
      return
    }
    setBusy(true)
    const { data, error } = await supabase!.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setError('That email and password did not match. Please try again.')
    const role = (data.user?.app_metadata?.role as string) ?? 'caregiver'
    if (role !== 'caregiver') return setError('This login is for family members. Doctors use the link the family shares.')
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: data.user?.user_metadata?.name ?? email, role }))
    nav('/family')
  }

  return (
    <div className="min-h-screen bg-paper text-[17px] text-ink">
      <div className="mx-auto grid max-w-5xl gap-12 px-6 py-16 md:grid-cols-[1fr_380px]">
        <div>
          <Link to="/" className="font-display text-2xl">
            HelperBot
          </Link>
          <h1 className="mt-10 text-4xl leading-tight">Family dashboard</h1>
          <p className="mt-4 max-w-md text-lg">See how Amma is doing today, manage her medicines, send her a voice note and read the stories she has been telling.</p>
          <p className="mt-6 max-w-md text-ink2">Doctors do not need an account. The family shares a read-only link from the dashboard.</p>
        </div>
        <form onSubmit={submit} className="card p-6">
          <h2 className="text-2xl">Sign in</h2>
          {isDemo && <p className="mt-2 rounded-soft border border-line bg-paper p-3 text-[15px]">Demo mode: no account needed. You will sign in as Arun Rao, Shanta&rsquo;s son.</p>}
          <label className="mt-5 block font-bold" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 min-h-[48px] w-full rounded-soft border border-line bg-paper px-3" required />
          <label className="mt-4 block font-bold" htmlFor="pw">
            Password
          </label>
          <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 min-h-[48px] w-full rounded-soft border border-line bg-paper px-3" placeholder={isDemo ? 'Not needed in demo mode' : ''} required={!isDemo} />
          {error && (
            <p role="alert" className="mt-3 font-bold text-alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-primary mt-6 w-full">
            {busy ? 'Signing in' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
