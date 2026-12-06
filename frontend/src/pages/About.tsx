import { Link } from 'react-router-dom'

const CREDITS: [string, string, string][] = [
  ['3D companion bird, pill organiser, vintage radio', 'Built procedurally for HelperBot with React Three Fiber and drei', 'Project licence (MIT)'],
  ['Lighting environment', 'drei Lightformer, generated in the browser', 'MIT (pmndrs/drei)'],
  ['Fraunces typeface', 'Undercase Type, via Fontsource', 'SIL Open Font License 1.1'],
  ['Atkinson Hyperlegible typeface', 'Braille Institute of America, via Fontsource', 'SIL Open Font License 1.1'],
  ['Noto Sans Kannada, Devanagari, Tamil, Telugu', 'Google, via Fontsource', 'SIL Open Font License 1.1'],
  ['Phosphor Icons (regular weight)', 'Helena Zhang and Tobias Fried', 'MIT'],
  ['Custom line icons, illustrations and portraits', 'Drawn for HelperBot', 'Project licence (MIT)'],
  ['Radio stations', 'Radio Browser community database (radio-browser.info)', 'Public API, station streams belong to their owners'],
  ['Weather', 'Open-Meteo (open-meteo.com)', 'CC BY 4.0'],
]

export default function About() {
  return (
    <div className="min-h-screen bg-paper px-6 py-14 text-[17px] text-ink">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="underline">
          HelperBot
        </Link>
        <h1 className="mt-6 text-[2.4rem]">About and credits</h1>
        <p className="mt-4 leading-relaxed">HelperBot is an Innovation and Design Thinking project from BMS College of Engineering, Bengaluru. It is a student prototype, not a medical device. In an emergency, call 112.</p>
        <h2 className="mt-10 text-2xl">Assets and licences</h2>
        <table className="mt-4 w-full text-left">
          <thead className="text-ink2">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">Asset</th>
              <th className="py-2 font-normal">Author or source</th>
              <th className="py-2 font-normal">Licence</th>
            </tr>
          </thead>
          <tbody>
            {CREDITS.map(([a, b, c]) => (
              <tr key={a} className="border-b border-line align-top">
                <td className="py-3 pr-4 font-bold">{a}</td>
                <td className="py-3 pr-4">{b}</td>
                <td className="py-3">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-6 text-ink2">If you swap in downloaded models (Poly Pizza, Kenney, Quaternius, Sketchfab), add each author and licence to this table and to CREDITS.md.</p>
      </div>
    </div>
  )
}
