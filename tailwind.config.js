/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg-rgb) / <alpha-value>)',
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        surface2: 'rgb(var(--surface-2-rgb) / <alpha-value>)',
        line: 'rgb(var(--line-rgb) / <alpha-value>)',
        fg: 'rgb(var(--text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--muted-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        accentInk: 'rgb(var(--accent-ink-rgb) / <alpha-value>)',
        accentSoft: 'rgb(var(--accent-rgb) / 0.13)',
        ink: { DEFAULT: '#0D1117', soft: '#161B22', line: '#21262D' },
        mint: { DEFAULT: '#3DF0A5', dim: '#2BC98A', deep: '#0E3B2A' },
        paper: { DEFAULT: '#F6F8FA', soft: '#FFFFFF', line: '#E4E8ED' },
        danger: '#EF4444',
        good: '#22C55E',
        warn: '#F59E0B',
      },
      fontFamily: {
        sans: ['Inter', 'Cairo', 'system-ui', 'sans-serif'],
        ar: ['Cairo', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl: '16px', '2xl': '20px', '3xl': '26px' },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 8px 24px -12px rgba(16,24,40,.12)',
        lift: '0 12px 32px -12px rgba(0,0,0,.35)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pop': { '0%': { opacity: '0', transform: 'scale(.96)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        'ring': { '0%': { boxShadow: '0 0 0 0 rgba(61,240,165,.35)' }, '100%': { boxShadow: '0 0 0 14px rgba(61,240,165,0)' } },
        'draw': { '0%': { strokeDashoffset: '1000' }, '100%': { strokeDashoffset: '0' } },
        'shimmer': { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.2,.8,.2,1)',
        pop: 'pop .2s ease-out both',
        ring: 'ring 1.6s ease-out infinite',
        draw: 'draw 1.1s ease-out both',
      },
    },
  },
  plugins: [],
}
