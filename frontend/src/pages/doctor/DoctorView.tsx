import { useParams } from 'react-router-dom'
import { Printer } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import Summary from './Summary'

/*
  Read-only view for the doctor. In production the token is checked by FastAPI
  (GET /doctor/{token}) against doctor_shares, and Postgres row-level security
  limits the query to this elder until expires_at. In demo mode the token is
  checked against the links created in this browser.
*/
export default function DoctorView() {
  const { token } = useParams()
  const { state } = useStore()
  const share = state.shares.find((s) => s.token === token)
  const valid = share && new Date(share.expiresAt).getTime() > Date.now()

  if (!valid) {
    return (
      <div className="min-h-screen bg-paper px-6 py-20 text-[17px] text-ink">
        <div className="mx-auto max-w-lg">
          <h1 className="text-3xl">This link has expired</h1>
          <p className="mt-4">Please ask the family for a new link. Links stop working after the time they chose, to keep health details private.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen bg-paper px-4 py-10">
      <div className="no-print mx-auto mb-6 flex max-w-3xl items-center justify-between text-ink">
        <p>Read-only summary, shared by Arun Rao. Expires {new Date(share.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.</p>
        <button className="inline-flex min-h-[44px] items-center gap-2 rounded-soft bg-primary px-4 font-bold text-surface" onClick={() => window.print()}>
          <Printer size={20} aria-hidden="true" /> Print
        </button>
      </div>
      <Summary state={state} days={30} title="Last 30 days" />
    </div>
  )
}
