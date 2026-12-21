import plugin from 'tailwindcss/plugin'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#DEDBC8',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'serif'],
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
    },
  },
  plugins: [
    /* desk: the full desktop layout. Wide screens, plus 1024+ screens held sideways.
       A tall iPad Pro (1024 wide, upright) gets the tablet layout instead. */
    plugin(({ addVariant }) => {
      addVariant('desk', '@media (min-width: 1024px) and (orientation: landscape), (min-width: 1280px)')
      addVariant('wide', '@media (min-width: 1400px)')
      /* short: a phone held sideways. Wide but low, below the desktop layout. */
      addVariant('short', '@media (orientation: landscape) and (max-height: 520px) and (max-width: 1023px)')
    }),
  ],
}
