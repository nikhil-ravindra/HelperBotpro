import { Link } from 'react-router-dom'
import { Printer } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import Summary from '../doctor/Summary'

/* One-page weekly summary to print or save as PDF for a doctor visit. */
export default function WeeklyReport() {
  const { state } = useStore()
  return (
    <div className="min-h-screen bg-paper px-4 py-10 text-ink">
      <div className="no-print mx-auto mb-6 flex max-w-3xl items-center justify-between">
        <Link to="/family" className="underline">
          Back to all tiles
        </Link>
        <button className="inline-flex min-h-[44px] items-center gap-2 rounded-soft bg-primary px-4 font-bold text-surface" onClick={() => window.print()}>
          <Printer size={20} aria-hidden="true" /> Print or save as PDF
        </button>
      </div>
      <Summary state={state} days={7} title="Weekly summary for the doctor" />
    </div>
  )
}
