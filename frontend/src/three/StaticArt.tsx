/* Static drawings shown while a 3D scene loads, or when WebGL is unavailable. */

export function CompanionStatic({ height = 240 }: { height?: number | string }) {
  return (
    <svg viewBox="0 0 240 240" style={{ height }} className="mx-auto block" aria-hidden="true">
      <circle cx="120" cy="118" r="92" fill="#FFB347" fillOpacity="0.3" />
      <ellipse cx="120" cy="214" rx="64" ry="8" fill="#5E554D" fillOpacity="0.18" />
      <circle cx="120" cy="130" r="74" fill="#22B5A5" />
      <ellipse cx="62" cy="132" rx="18" ry="38" fill="#7B5BD6" transform="rotate(20 62 132)" />
      <ellipse cx="178" cy="132" rx="18" ry="38" fill="#7B5BD6" transform="rotate(-20 178 132)" />
      <ellipse cx="120" cy="150" rx="46" ry="44" fill="#FFF1D0" />
      <circle cx="96" cy="110" r="10" fill="#2A2522" />
      <circle cx="144" cy="110" r="10" fill="#2A2522" />
      <circle cx="99" cy="106" r="3" fill="#FBF8F2" />
      <circle cx="147" cy="106" r="3" fill="#FBF8F2" />
      <path d="M112 122l8 14 8-14z" fill="#FF9F1C" />
      <path d="M112 56l-8-18M120 54v-20M128 56l8-18" stroke="#FF5E8A" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

export function PillBoxStatic({ height = 300 }: { height?: number }) {
  return (
    <svg viewBox="0 0 420 220" style={{ height }} className="mx-auto block w-full" aria-hidden="true">
      <rect x="10" y="30" width="400" height="170" rx="12" fill="#EDE4D3" />
      {Array.from({ length: 7 }).map((_, d) =>
        Array.from({ length: 4 }).map((__, r) => (
          <rect key={`${d}${r}`} x={20 + d * 56} y={40 + r * 39} width="50" height="33" rx="7" fill="#9FBDB4" fillOpacity="0.7" stroke="#E2D8C7" />
        )),
      )}
    </svg>
  )
}

export function RadioStatic({ height = 300 }: { height?: number }) {
  return (
    <svg viewBox="0 0 320 200" style={{ height }} className="mx-auto block w-full" aria-hidden="true">
      <ellipse cx="160" cy="190" rx="130" ry="7" fill="#5E554D" fillOpacity="0.2" />
      <rect x="20" y="30" width="280" height="155" rx="24" fill="#6E4330" />
      <rect x="34" y="44" width="252" height="127" rx="14" fill="#5A3626" />
      <rect x="46" y="58" width="128" height="94" rx="10" fill="#E2D2B4" />
      {[78, 94, 110, 126].map((y) => (
        <rect key={y} x="46" y={y} width="128" height="4" fill="#6E4330" />
      ))}
      <rect x="190" y="62" width="84" height="30" rx="4" fill="#F4E6C8" />
      <rect x="222" y="64" width="3" height="26" fill="#A8322A" />
      <circle cx="232" cy="126" r="24" fill="#EDE2CC" />
      <rect x="230" y="106" width="4" height="14" fill="#2A2522" />
    </svg>
  )
}
