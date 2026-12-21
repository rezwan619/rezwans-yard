import { useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { ABOUT_BODY, ABOUT_EYEBROW, ABOUT_HEADLINE, ABOUT_SIGNATURE } from '../data/about'
import { TOOL_GROUPS, TOOLKIT_SUB, TOOLKIT_TITLE } from '../data/toolkit'

/*
 * Phones: the 3D scroll's writing is too small to read on a narrow screen,
 * so the same letter is set as real text on paper. Each part inks in as it
 * scrolls into view, the signature is written left to right, and the toolkit
 * becomes a row of cards you swipe through.
 */

const INK = '#2b1b0e'
const RED = '#8e1b15'
const ease = [0.22, 1, 0.36, 1] as const

function Ink({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const on = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 10, filter: 'blur(5px)' }}
      animate={on ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
      transition={{ duration: 0.9, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function Signature() {
  const ref = useRef<HTMLParagraphElement>(null)
  const on = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  return (
    <motion.p
      ref={ref}
      aria-hidden
      initial={{ clipPath: 'inset(0 100% 0 0)' }}
      animate={on ? { clipPath: 'inset(0 0% 0 0)' } : {}}
      transition={{ duration: 1.6, ease: 'easeInOut' }}
      className="text-[3.6rem] leading-none mt-6 -rotate-3 origin-left"
      style={{ fontFamily: '"Mrs Saint Delafield", cursive', color: RED }}
    >
      {ABOUT_SIGNATURE}
    </motion.p>
  )
}

function Rule() {
  return (
    <svg aria-hidden viewBox="0 0 300 14" className="w-full h-3.5 my-10" preserveAspectRatio="none">
      <path d="M2,7 C80,2 220,12 298,7" fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="1.2" />
      <circle cx="150" cy="7" r="3" fill={RED} />
    </svg>
  )
}

function ToolCards() {
  const [at, setAt] = useState(0)
  const row = useRef<HTMLUListElement>(null)
  return (
    <div>
      <ul
        ref={row}
        onScroll={(e) => {
          const el = e.currentTarget
          const w = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 12 : 1
          setAt(Math.round(el.scrollLeft / w))
        }}
        aria-label="Toolkit"
        className="-mx-6 px-6 sm:-mx-14 sm:px-14 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-6 sm:scroll-px-14 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TOOL_GROUPS.map((g, gi) => (
          <li
            key={g.label}
            className="snap-start shrink-0 w-[82%] sm:w-[47%] rounded-xl border p-5"
            style={{ borderColor: 'rgba(43,27,14,0.18)', background: 'rgba(255,250,236,0.45)' }}
          >
            <p className="text-sm uppercase tracking-[0.16em]" style={{ color: RED, fontFamily: '"IM Fell English SC", serif' }}>
              {String(gi + 1).padStart(2, '0')} · {g.label}
            </p>
            <ul className="mt-4 flex flex-col gap-3.5">
              {g.tools.map((t) => (
                <li key={t.name}>
                  <p className="text-[16px] leading-snug" style={{ color: INK }}>
                    {t.name}
                  </p>
                  <p className="text-sm italic leading-snug mt-0.5" style={{ color: 'rgba(43,27,14,0.62)' }}>
                    {t.note}
                  </p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-center gap-2 mt-5" aria-hidden>
        {TOOL_GROUPS.map((g, i) => (
          <span
            key={g.label}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{ width: at === i ? 22 : 6, background: at === i ? RED : 'rgba(43,27,14,0.25)' }}
          />
        ))}
      </div>
      <p className="text-center text-sm italic mt-3" style={{ color: 'rgba(43,27,14,0.55)' }}>
        Swipe for more
      </p>
    </div>
  )
}

export default function AboutLetter() {
  return (
    <div className="px-3 sm:px-8 pt-14 sm:pt-20 pb-20 sm:pb-28">
      {/* hidden from screen readers: the section already has the same text for them */}
      <article
        aria-hidden
        className="font-letter relative max-w-2xl mx-auto rounded-[1.4rem] px-6 sm:px-14 pt-[4.5rem] sm:pt-24 pb-12 sm:pb-16 overflow-hidden"
        style={{
          color: INK,
          background:
            'radial-gradient(120% 90% at 50% 40%, #f3ead3 0%, #ead9b5 70%, #d9c095 100%)',
          boxShadow: 'inset 0 0 60px rgba(120,80,30,0.35), 0 30px 80px rgba(0,0,0,0.5)',
        }}
      >
        <div className="noise-overlay absolute inset-0 opacity-[0.35] mix-blend-multiply pointer-events-none" />

        {/* wax seal */}
        <div
          aria-hidden
          className="absolute left-1/2 -translate-x-1/2 top-4 w-11 h-11 rounded-full flex items-center justify-center text-[#f3d9c4] text-lg italic"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #c2372a, #8e1b15 60%, #5e0f0a)',
            boxShadow: '0 3px 8px rgba(80,10,5,0.45), inset 0 -2px 4px rgba(0,0,0,0.3)',
            fontFamily: '"IM Fell English", serif',
          }}
        >
          R
        </div>

        <div className="relative">
          <Ink>
            <p className="text-sm uppercase tracking-[0.22em] text-center" style={{ color: RED, fontFamily: '"IM Fell English SC", serif' }}>
              {ABOUT_EYEBROW}
            </p>
          </Ink>
          <Ink delay={0.1}>
            <p className="text-[1.5rem] sm:text-[2rem] leading-[1.28] mt-6">
              {ABOUT_HEADLINE.map((h) => (
                <span key={h.text} className={h.em ? 'italic' : undefined} style={h.em ? { color: RED, fontFamily: '"IM Fell English", serif' } : undefined}>
                  {h.text}{' '}
                </span>
              ))}
            </p>
          </Ink>
          <Ink delay={0.1}>
            <p className="text-[16px] sm:text-[18px] leading-[1.75] mt-6" style={{ color: 'rgba(43,27,14,0.86)' }}>
              {ABOUT_BODY}
            </p>
          </Ink>
          <Signature />

          <Rule />

          <Ink>
            <p className="text-[3rem] leading-none text-center" style={{ fontFamily: '"Pinyon Script", cursive' }}>
              {TOOLKIT_TITLE}
            </p>
            <p className="text-[15px] italic text-center mt-4 mb-8 leading-relaxed" style={{ color: 'rgba(43,27,14,0.7)' }}>
              {TOOLKIT_SUB}
            </p>
          </Ink>
          <Ink delay={0.1}>
            <ToolCards />
          </Ink>
        </div>
      </article>
    </div>
  )
}
