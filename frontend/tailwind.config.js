/** @type {import('tailwindcss').Config} */
// Only the HelperBot palette exists. Tailwind's default colours are removed on purpose.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      paper: 'var(--paper)',
      surface: 'var(--surface)',
      ink: 'var(--ink)',
      ink2: 'var(--ink-2)',
      primary: 'var(--primary)',
      accent: 'var(--accent)',
      alert: 'var(--alert)',
      line: 'var(--line)',
      coral: '#E8604C',
      sun: '#F5B83D',
      leaf: '#3FA66B',
      sky: '#3B8FD9',
      grape: '#8B5CC7',
      rose: '#E0577F',
      ocean: '#1F7A8C',
      cream: '#FFF8EC',
    },
    fontFamily: {
      display: ['Fraunces', 'Noto Sans Kannada', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Telugu', 'Georgia', 'serif'],
      body: ['"Atkinson Hyperlegible"', 'Noto Sans Kannada', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
    },
    extend: {
      fontSize: {
        // Elder sizes scale with the 3-level text size control (--ts)
        'e-sm': ['calc(1.25rem * var(--ts, 1))', { lineHeight: '1.5' }],
        'e-body': ['calc(1.375rem * var(--ts, 1))', { lineHeight: '1.5' }],
        'e-lg': ['calc(1.625rem * var(--ts, 1))', { lineHeight: '1.35' }],
        'e-h2': ['calc(1.75rem * var(--ts, 1))', { lineHeight: '1.25' }],
        'e-h1': ['calc(2.25rem * var(--ts, 1))', { lineHeight: '1.15' }],
      },
      minHeight: { tap: '56px' },
      minWidth: { tap: '56px' },
      borderRadius: { soft: '14px' },
      maxWidth: { elder: '34rem' },
    },
  },
  plugins: [],
}
