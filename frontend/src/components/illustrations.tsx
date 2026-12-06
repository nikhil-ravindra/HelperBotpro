/*
  Hand-drawn style placeholder art in the HelperBot palette. Used for seeded family
  "photos" until the family uploads real ones, and for the games. Built as SVG
  strings so the jigsaw can slice them as images.
  Every tone is a palette colour, sometimes at reduced opacity over paper.
*/

const C = { paper: '#F6F1E7', surface: '#FBF8F2', ink: '#2A2522', ink2: '#5E554D', primary: '#1F5C52', accent: '#C0623D', line: '#E2D8C7' }

const wrap = (body: string, bg: string = C.paper) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="${bg}"/>${body}</svg>`

const skin = `fill="${C.accent}" fill-opacity="0.42"`

const PORTRAITS: Record<string, string> = {
  son: wrap(
    `<circle cx="120" cy="120" r="104" fill="${C.primary}" fill-opacity="0.12"/>
     <path d="M48 232c6-46 36-70 72-70s66 24 72 70z" fill="${C.primary}"/>
     <path d="M104 162l16 22 16-22" fill="none" stroke="${C.surface}" stroke-width="4" stroke-linejoin="round"/>
     <rect x="108" y="140" width="24" height="26" rx="8" ${skin}/>
     <ellipse cx="120" cy="104" rx="38" ry="44" ${skin}/>
     <path d="M82 98c0-30 18-44 40-44s38 14 38 40c-8-10-26-16-44-14-14 1-26 8-34 18z" fill="${C.ink}"/>
     <path d="M98 128c6 6 14 9 22 9s16-3 22-9" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
     <rect x="92" y="98" width="22" height="15" rx="6" fill="none" stroke="${C.ink}" stroke-width="3"/>
     <rect x="126" y="98" width="22" height="15" rx="6" fill="none" stroke="${C.ink}" stroke-width="3"/>
     <path d="M114 104h12" stroke="${C.ink}" stroke-width="3"/>`,
  ),
  daughter: wrap(
    `<circle cx="120" cy="120" r="104" fill="${C.accent}" fill-opacity="0.12"/>
     <path d="M70 92c0-34 22-50 50-50s50 16 50 50v74H70z" fill="${C.ink}"/>
     <path d="M48 232c6-46 36-70 72-70s66 24 72 70z" fill="${C.accent}"/>
     <rect x="108" y="140" width="24" height="26" rx="8" ${skin}/>
     <ellipse cx="120" cy="106" rx="36" ry="42" ${skin}/>
     <path d="M84 96c6-22 20-32 36-32 18 0 32 10 36 32-14-12-46-14-72 0z" fill="${C.ink}"/>
     <circle cx="104" cy="106" r="3.5" fill="${C.ink}"/><circle cx="136" cy="106" r="3.5" fill="${C.ink}"/>
     <path d="M104 126c5 6 11 8 16 8s11-2 16-8" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="120" cy="84" r="3" fill="${C.accent}"/>`,
  ),
  doctor: wrap(
    `<circle cx="120" cy="120" r="104" fill="${C.primary}" fill-opacity="0.10"/>
     <path d="M76 96c0-32 20-48 44-48s44 16 44 48c0 20-6 30-6 30H82s-6-10-6-30z" fill="${C.ink2}"/>
     <path d="M48 232c6-46 36-70 72-70s66 24 72 70z" fill="${C.surface}" stroke="${C.line}" stroke-width="3"/>
     <path d="M104 164l16 30 16-30" fill="${C.primary}"/>
     <path d="M92 172c-4 20 0 34 10 38M148 172c4 20 0 30-8 34" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="140" cy="208" r="6" fill="none" stroke="${C.ink}" stroke-width="3"/>
     <rect x="108" y="140" width="24" height="26" rx="8" ${skin}/>
     <ellipse cx="120" cy="106" rx="35" ry="41" ${skin}/>
     <path d="M86 98c4-24 18-34 34-34s32 10 34 34c-10-10-22-14-34-14s-24 4-34 14z" fill="${C.ink2}"/>
     <circle cx="105" cy="108" r="3.5" fill="${C.ink}"/><circle cx="135" cy="108" r="3.5" fill="${C.ink}"/>
     <path d="M106 126c4 5 9 7 14 7s10-2 14-7" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
  ),
  other: wrap(
    `<circle cx="120" cy="120" r="104" fill="${C.ink2}" fill-opacity="0.10"/>
     <path d="M48 232c6-46 36-70 72-70s66 24 72 70z" fill="${C.ink2}"/>
     <circle cx="120" cy="104" r="40" ${skin}/>`,
  ),
}

const SCENES: Record<string, string> = {
  jasmine: wrap(
    `<rect y="160" width="240" height="80" fill="${C.primary}" fill-opacity="0.18"/>
     <circle cx="192" cy="48" r="22" fill="${C.accent}" fill-opacity="0.55"/>
     <path d="M78 228h84l10-56H68z" fill="${C.accent}"/>
     <path d="M64 172h112" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
     <g fill="none" stroke="${C.primary}" stroke-width="5" stroke-linecap="round">
       <path d="M120 170c0-40-6-70-30-104"/><path d="M120 170c2-44 18-76 44-100"/><path d="M120 170c-4-30-26-48-54-56"/><path d="M122 140c18-18 40-24 62-22"/>
     </g>
     <g fill="${C.primary}"><ellipse cx="96" cy="96" rx="14" ry="7" transform="rotate(-40 96 96)"/><ellipse cx="148" cy="92" rx="14" ry="7" transform="rotate(30 148 92)"/><ellipse cx="78" cy="126" rx="13" ry="6" transform="rotate(20 78 126)"/><ellipse cx="168" cy="122" rx="13" ry="6" transform="rotate(-20 168 122)"/><ellipse cx="110" cy="130" rx="12" ry="6" transform="rotate(-60 110 130)"/></g>
     ${[[90, 66], [164, 70], [66, 110], [184, 118], [128, 108], [104, 82]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="9" fill="${C.surface}" stroke="${C.line}" stroke-width="2"/><circle r="3" fill="${C.accent}" fill-opacity="0.6"/></g>`).join('')}`,
  ),
  snow: wrap(
    `<rect width="240" height="240" fill="${C.primary}" fill-opacity="0.16"/>
     <path d="M0 196c50-20 120-22 240-6v50H0z" fill="${C.surface}"/>
     <path d="M60 196v-60l50-40 50 40v60z" fill="${C.accent}" fill-opacity="0.8"/>
     <path d="M50 140l60-50 60 50" fill="none" stroke="${C.surface}" stroke-width="12" stroke-linejoin="round"/>
     <rect x="96" y="156" width="28" height="40" fill="${C.ink}" fill-opacity="0.7"/>
     <rect x="134" y="146" width="18" height="18" fill="${C.surface}"/>
     ${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 47) % 236 + 4}" cy="${(i * 29) % 120 + 10}" r="${2 + (i % 3)}" fill="${C.surface}"/>`).join('')}`,
  ),
  coffee: wrap(
    `<circle cx="120" cy="120" r="96" fill="${C.accent}" fill-opacity="0.12"/>
     <path d="M70 168h100l-8 26H78z" fill="${C.ink2}"/>
     <ellipse cx="120" cy="168" rx="50" ry="8" fill="${C.line}"/>
     <path d="M94 92h52l-6 76h-40z" fill="${C.ink2}" fill-opacity="0.85"/>
     <ellipse cx="120" cy="92" rx="26" ry="6" fill="${C.accent}" fill-opacity="0.7"/>
     <path d="M108 74c-6-10 6-14 0-26M124 72c-6-10 6-14 0-26M138 74c-6-10 6-14 0-26" fill="none" stroke="${C.ink2}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`,
  ),
  temple: wrap(
    `<rect y="200" width="240" height="40" fill="${C.primary}" fill-opacity="0.2"/>
     <path d="M70 200h100l-6-28H76z" fill="${C.accent}" fill-opacity="0.85"/>
     <path d="M80 172h80l-6-26H86z" fill="${C.accent}" fill-opacity="0.7"/>
     <path d="M90 146h60l-6-26H96z" fill="${C.accent}" fill-opacity="0.85"/>
     <path d="M100 120h40l-6-24h-28z" fill="${C.accent}" fill-opacity="0.7"/>
     <path d="M108 96h24c0-14-6-24-12-30-6 6-12 16-12 30z" fill="${C.accent}"/>
     <path d="M112 200v-20a8 8 0 0 1 16 0v20z" fill="${C.ink}"/>
     <circle cx="56" cy="60" r="18" fill="${C.surface}"/>`,
  ),
  house: wrap(
    `<rect y="180" width="240" height="60" fill="${C.primary}" fill-opacity="0.18"/>
     <path d="M44 182V110l76-56 76 56v72z" fill="${C.surface}" stroke="${C.line}" stroke-width="3"/>
     <path d="M30 118l90-70 90 70" fill="none" stroke="${C.accent}" stroke-width="10" stroke-linejoin="round"/>
     <rect x="104" y="132" width="32" height="50" fill="${C.primary}"/>
     <rect x="62" y="124" width="28" height="24" fill="${C.primary}" fill-opacity="0.35"/>
     <rect x="150" y="124" width="28" height="24" fill="${C.primary}" fill-opacity="0.35"/>
     <circle cx="34" cy="176" r="16" fill="${C.primary}"/><circle cx="210" cy="172" r="20" fill="${C.primary}"/>`,
  ),
}

export type IllustrationName = keyof typeof SCENES | keyof typeof PORTRAITS
const cache = new Map<string, string>()

export function illustrationUrl(name: string) {
  const key = name.replace('illustration:', '')
  if (!cache.has(key)) {
    const svg = SCENES[key] ?? PORTRAITS[key] ?? PORTRAITS.other
    cache.set(key, `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' '))}`)
  }
  return cache.get(key)!
}

/** Resolve either a real uploaded photo URL or an illustration reference. */
export function photoSrc(url: string | undefined, fallback: string) {
  if (!url) return illustrationUrl(fallback)
  if (url.startsWith('illustration:')) return illustrationUrl(url)
  return url
}
