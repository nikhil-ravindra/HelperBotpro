import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { SESSION_KEY } from './family/Login'

/*
  One short page: the problem, the real app running live in a phone frame, and how
  it works for families. No feature-card rows, no stock marketing lines.
*/
export default function Landing() {
  useEffect(() => {
    // Lets the embedded dashboard preview open without a login in demo mode
    if (!sessionStorage.getItem(SESSION_KEY)) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: 'Arun Rao', role: 'caregiver', demo: true }))
  }, [])

  return (
    <div className="min-h-screen bg-paper text-[18px] text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <span className="font-display text-2xl">HelperBot</span>
          <nav className="flex items-center gap-6 text-[16px]">
            <a href="#how" className="underline-offset-4 hover:underline">
              How it works
            </a>
            <Link to="/family" className="underline-offset-4 hover:underline">
              Family dashboard
            </Link>
            <Link to="/app" className="btn-primary min-h-[44px] px-4 text-[16px]">
              Open the elder app
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-14 lg:grid-cols-[1fr_400px]">
          <div>
            <p className="eyebrow">Innovation and Design Thinking project, BMS College of Engineering</p>
            <h1 className="mt-4 max-w-xl text-[2.9rem] leading-[1.08]">A kind voice in the house, and a quiet window for the family.</h1>
            <p className="mt-6 max-w-xl text-[1.2rem] leading-relaxed">
              Many parents in Indian cities spend most of the day alone while their children work long hours or live in another city. HelperBot talks with them in Kannada, Hindi, Tamil, Telugu or English, explains their medicines in plain words, and lets the family know when something is wrong.
            </p>
            <p className="mt-6 max-w-xl leading-relaxed text-ink2">The phone on the right is the real app, running now with demo data for Shanta Rao, 74, from Jayanagar. Tap around. Hold the Help button for two seconds to see the emergency flow.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/app" className="btn-primary">
                Open the elder app full screen
              </Link>
              <Link to="/family" className="btn-quiet">
                See what Arun sees
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[400px]">
            <div className="rounded-[44px] border-[10px] border-ink bg-ink p-0">
              <iframe title="HelperBot elder app, live" src="/app" className="block h-[760px] w-full rounded-[34px] bg-paper" loading="lazy" />
            </div>
            <figcaption className="mt-3 text-center text-[15px] text-ink2">Live demo. Changes here appear on the family dashboard.</figcaption>
          </figure>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[320px_1fr]">
            <h2 className="text-[2rem] leading-tight">What we heard from families</h2>
            <ol className="space-y-6 text-[1.1rem] leading-relaxed">
              <li>
                <strong>Long, quiet days.</strong> With children at work or abroad, the phone rings once in the evening. Loneliness wears down mood and health.
              </li>
              <li>
                <strong>Medicines get mixed up.</strong> Five tablets a day, small print on the strip, and no clear idea which one is for what.
              </li>
              <li>
                <strong>Memory changes are noticed late.</strong> The same question asked four times in a morning is easy to miss from another city.
              </li>
              <li>
                <strong>Emergencies are found out slowly.</strong> After a fall, nobody may know for hours.
              </li>
              <li>
                <strong>Scam calls target elders.</strong> &ldquo;The bank needs your OTP&rdquo; sounds official to someone living alone.
              </li>
            </ol>
          </div>
        </section>

        <section id="how" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <h2 className="text-[2rem] leading-tight">How it works for the family</h2>
            <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_1.4fr]">
              <ol className="space-y-8">
                {[
                  ['Set it up together', 'Photograph the prescription. HelperBot reads it, and you confirm every medicine before it is saved. Add the people Amma calls most.'],
                  ['She talks, it listens', 'One big button to talk. It answers patiently in her language, reminds her about tablets and water, plays the old film songs she loves, and asks one question a day about her life.'],
                  ['You see the day at a glance', 'Medicines taken or missed, the last time she used the app, her mood, and any alerts. Voice notes you send are delivered at a good moment.'],
                  ['The doctor gets the facts', 'Share a read-only link with Dr. Meera: medicines, adherence and gentle memory notes for the last 30 days. It expires on its own.'],
                ].map(([h, p], i) => (
                  <li key={h} className="grid grid-cols-[48px_1fr] gap-4">
                    <span className="font-display text-[2.2rem] leading-none text-primary">{i + 1}</span>
                    <div>
                      <h3 className="text-[1.3rem]">{h}</h3>
                      <p className="mt-1 leading-relaxed">{p}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <figure>
                <div className="overflow-hidden rounded-soft border border-line bg-surface">
                  <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-[14px] text-ink2">Family dashboard, live</div>
                  <div className="relative h-[560px] overflow-hidden">
                    <iframe title="Family dashboard, live" src="/family" className="absolute left-0 top-0 h-[800px] w-[143%] origin-top-left scale-[0.7] border-0" loading="lazy" />
                  </div>
                </div>
              </figure>
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[320px_1fr]">
            <h2 className="text-[2rem] leading-tight">Consent and safety</h2>
            <div className="space-y-4 text-[1.1rem] leading-relaxed">
              <p>Memory notes are only switched on with the elder&rsquo;s consent, explained in her own language, and she can turn them off. She never sees them, and HelperBot never corrects or shames her.</p>
              <p>HelperBot explains medicines in plain words but never changes a dose or makes a diagnosis. Everything points back to the doctor.</p>
              <p>The Help button works even when the AI services are down. It sends the alert, her location and a message to the family without any AI in the path.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-8 text-[15px] text-ink2">
          <p>HelperBot, a student project. Not a medical device.</p>
          <Link to="/about" className="underline">
            About, credits and licences
          </Link>
        </div>
      </footer>
    </div>
  )
}
