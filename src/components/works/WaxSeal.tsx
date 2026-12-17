import { useId, useMemo } from 'react'
import { motion } from 'framer-motion'

/* A red wax seal with a pressed monogram. When `broken` is true it splits in two and falls. */

function blob(seed: number) {
  const pts: string[] = []
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const r =
      50 *
      (1 +
        0.035 * Math.sin(5 * a + seed) +
        0.025 * Math.sin(11 * a + seed * 2.3) +
        0.018 * Math.sin(17 * a + seed * 0.7) +
        0.05 * Math.max(0, Math.sin(3 * a + seed * 1.7)) ** 8)
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

// Jagged crack from top to bottom, used to split the seal in two.
const CRACK = [
  [4, -70],
  [-3, -38],
  [7, -18],
  [-5, 4],
  [6, 22],
  [-4, 44],
  [3, 70],
]
const LEFT = `M-80,-80 L${CRACK.map((p) => p.join(',')).join(' L')} L-80,80 Z`
const RIGHT = `M80,-80 L${CRACK.map((p) => p.join(',')).join(' L')} L80,80 Z`

function Face({ id, letter, d }: { id: string; letter: string; d: string }) {
  return (
    <g>
      <path d={d} fill={`url(#${id}-g)`} />
      <path d={d} fill="none" stroke="#2a0504" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle r="35" fill={`url(#${id}-in)`} />
      <circle r="35" fill="none" stroke="#3a0907" strokeOpacity="0.7" strokeWidth="1.6" />
      <circle r="33.5" fill="none" stroke="#ff9b84" strokeOpacity="0.28" strokeWidth="0.9" transform="translate(0.6,0.9)" />
      <circle r="29" fill="none" stroke="#3a0907" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="1.5 2.6" />
      <text
        y="1"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'IM Fell English', serif"
        fontSize="40"
        fill="#ff9e86"
        fillOpacity="0.32"
        transform="translate(0.8,1.3)"
      >
        {letter}
      </text>
      <text y="1" textAnchor="middle" dominantBaseline="central" fontFamily="'IM Fell English', serif" fontSize="40" fill="#3d0806">
        {letter}
      </text>
      <ellipse cx="-17" cy="-24" rx="14" ry="6" fill="#fff" fillOpacity="0.16" transform="rotate(-28 -17 -24)" />
    </g>
  )
}

export default function WaxSeal({
  letter,
  size = 64,
  broken = false,
  seed = 1,
}: {
  letter: string
  size?: number
  broken?: boolean
  seed?: number
}) {
  const id = useId().replace(/:/g, '')
  const d = useMemo(() => blob(seed), [seed])
  const ease = [0.5, 0, 0.75, 0.4] as const

  return (
    <svg viewBox="-60 -60 120 120" width={size} height={size} className="overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={`${id}-g`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#c23a2c" />
          <stop offset="0.45" stopColor="#8e1b15" />
          <stop offset="1" stopColor="#4a0907" />
        </radialGradient>
        <radialGradient id={`${id}-in`} cx="60%" cy="65%" r="75%">
          <stop offset="0" stopColor="#a52419" />
          <stop offset="1" stopColor="#5c0d0a" />
        </radialGradient>
        <clipPath id={`${id}-l`}>
          <path d={LEFT} />
        </clipPath>
        <clipPath id={`${id}-r`}>
          <path d={RIGHT} />
        </clipPath>
        <filter id={`${id}-s`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#1a0500" floodOpacity="0.55" />
        </filter>
      </defs>
      <g filter={`url(#${id}-s)`}>
        <motion.g
          clipPath={`url(#${id}-l)`}
          animate={broken ? { x: -16, y: 70, rotate: -32, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
          transition={{ duration: broken ? 0.75 : 0, ease }}
        >
          <Face id={id} letter={letter} d={d} />
        </motion.g>
        <motion.g
          clipPath={`url(#${id}-r)`}
          animate={broken ? { x: 18, y: 78, rotate: 38, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
          transition={{ duration: broken ? 0.8 : 0, ease, delay: broken ? 0.04 : 0 }}
        >
          <Face id={id} letter={letter} d={d} />
        </motion.g>
        {broken &&
          [-1, 1, -0.4, 0.6, 0.1].map((k, i) => (
            <motion.circle
              key={i}
              r={2 + (i % 3)}
              fill="#7a1510"
              initial={{ cx: k * 6, cy: -10 + i * 8, opacity: 1 }}
              animate={{ cx: k * 40, cy: 60 + i * 10, opacity: 0 }}
              transition={{ duration: 0.7, ease }}
            />
          ))}
      </g>
    </svg>
  )
}
