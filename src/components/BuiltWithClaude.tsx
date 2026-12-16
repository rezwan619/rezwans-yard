import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'

/*
 * The real conversation that rebuilt this site (prompts lightly trimmed).
 * "Differently" is a DRAFT for Rezwan to rewrite in his own words.
 */
const CHAT: { who: 'me' | 'claude'; text: string }[] = [
  { who: 'me', text: 'I need your help with my portfolio website — like a real professional.' },
  { who: 'claude', text: 'Reviewed the live site on desktop and phone. 5 problems. The worst: on phones, every project card is an empty grey box.' },
  { who: 'me', text: 'Align it to this UX/UI design lead role. Most elements should be interactive — three.js, WebGL, whatever it takes.' },
  { who: 'claude', text: 'Mapped each must-have in the job post to the site. Proposed 6 interactive parts, each proving one skill. About 20 hours.' },
  { who: 'me', text: "Let's do it." },
  { who: 'claude', text: 'Built the dot-print marble bust, the AI flow, the token playground and the case studies. Cut 31 MB of PDFs to 1.7 MB of images. Tested on desktop and phone.' },
]

const SPLIT = [
  {
    title: 'What I did',
    items: [
      'Chose the story: prove skills, don’t decorate',
      'Decided which skill each interactive part proves',
      'Wrote and fact-checked every case study',
      'Reviewed each screen and cut what didn’t earn its place',
    ],
  },
  {
    title: 'What Claude did',
    items: [
      'Audited the live site and the job post',
      'Wrote the React and three.js code',
      'Compressed the project files for phones',
      'Tested layouts at desktop and phone sizes',
    ],
  },
  {
    title: 'What I’d do differently',
    items: [
      'Start with a context doc of my tokens, so the first build is on-system',
      'Connect Figma through MCP from day one, not halfway',
    ],
  },
]

export default function BuiltWithClaude() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-120px' })
  const [shown, setShown] = useState(0)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (!inView) return
    setShown(0)
    const ids = CHAT.map((_, i) => window.setTimeout(() => setShown(i + 1), 400 + i * 900))
    return () => ids.forEach(clearTimeout)
  }, [inView, run])

  return (
    <section id="claude" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14 md:mb-20 flex flex-col items-center gap-1">
          <p className="text-primary/60 text-[11px] uppercase tracking-[0.25em] mb-4">How this site was made</p>
          <WordsPullUpMultiStyle
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
            segments={[
              { text: 'Two days.', className: 'text-primary' },
              { text: 'One designer.', className: 'italic font-serif text-primary' },
              { text: 'One Claude.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-5 max-w-xl">
            I rebuilt this portfolio with Claude Code — from audit to working 3D
            code. Here is the real conversation, and who did what.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-14">
          <div ref={ref} className="lg:col-span-6 rounded-2xl bg-[#0d0d0d] border border-white/10 p-4 sm:p-6 min-h-[560px] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <p className="text-sm text-primary">claude — rezwans-yard</p>
              <button onClick={() => setRun((r) => r + 1)} className="text-xs text-gray-500 hover:text-primary inline-flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" /> Replay
              </button>
            </div>
            <div className="flex-1 space-y-3" aria-live="polite">
              <AnimatePresence>
                {CHAT.slice(0, shown).map((m, i) => (
                  <motion.div
                    key={`${run}-${i}`}
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.who === 'me' ? 'ml-auto bg-primary text-black rounded-br-md' : 'bg-white/[0.06] text-gray-200 rounded-bl-md'
                    }`}
                  >
                    <span className={`block text-[10px] uppercase tracking-[0.2em] mb-1 ${m.who === 'me' ? 'text-black/50' : 'text-[#E2725B]'}`}>
                      {m.who === 'me' ? 'Me' : 'Claude'}
                    </span>
                    {m.text}
                  </motion.div>
                ))}
              </AnimatePresence>
              {shown < CHAT.length && inView && (
                <div className="flex gap-1 px-4 py-3">
                  {[0, 1, 2].map((d) => (
                    <motion.span key={d} className="w-1.5 h-1.5 rounded-full bg-gray-500" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: d * 0.15 }} />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 grid gap-4">
            {SPLIT.map((col, k) => (
              <motion.div
                key={col.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: k * 0.1, duration: 0.6 }}
                className="rounded-2xl border border-white/10 p-6"
              >
                <p className="font-serif italic text-2xl text-primary mb-3">{col.title}</p>
                <ul className="space-y-2">
                  {col.items.map((it) => (
                    <li key={it} className="text-gray-400 text-sm flex gap-2">
                      <span className="text-primary/50">—</span>
                      {it}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
