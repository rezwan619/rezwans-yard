import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { STORIES } from '../data/projects'

const ease = [0.22, 1, 0.36, 1] as const

export default function Impact() {
  const [i, setI] = useState(0)
  const s = STORIES[i]

  return (
    <section id="impact" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14 md:mb-16 flex flex-col items-center gap-1">
          <WordsPullUpMultiStyle
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
            segments={[
              { text: 'Problem.', className: 'text-primary' },
              { text: 'Process.', className: 'italic font-serif text-primary' },
              { text: 'Result.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-4 max-w-md">
            Three case studies from the last four years, with the numbers behind them.
          </p>
        </div>

        <div role="tablist" aria-label="Case studies" className="flex flex-wrap justify-center gap-2 mb-8 md:mb-10">
          {STORIES.map((st, j) => (
            <button
              key={st.id}
              role="tab"
              aria-selected={i === j}
              onClick={() => setI(j)}
              className={`relative rounded-full px-5 py-2.5 text-sm transition-colors ${
                i === j ? 'text-black' : 'text-primary/70 hover:text-primary border border-white/10'
              }`}
            >
              {i === j && (
                <motion.span layoutId="impact-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
              )}
              <span className="relative">{st.company}</span>
            </button>
          ))}
        </div>

        <div className="relative bg-[#0d0d0d] border border-white/5 rounded-2xl md:rounded-[2rem] overflow-hidden min-h-[520px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={s.id}
              role="tabpanel"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease }}
              className="grid lg:grid-cols-12"
            >
              <div className="lg:col-span-5 p-7 sm:p-10 md:p-14 lg:border-r border-white/10 flex flex-col">
                <p className="text-gray-500 text-[11px] uppercase tracking-[0.25em]">
                  {s.role} · {s.period}
                </p>
                <motion.p
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.1, ease }}
                  className="font-serif italic text-[#E1E0CC] text-8xl md:text-9xl leading-none mt-8 origin-left"
                >
                  {s.metric}
                </motion.p>
                <p className="text-gray-400 text-sm mt-3">{s.metricLabel}</p>
                <div className="mt-auto pt-10">
                  <p className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-2">Result</p>
                  <p className="text-primary text-lg leading-snug">{s.result}</p>
                </div>
              </div>
              <div className="lg:col-span-7 p-7 sm:p-10 md:p-14 border-t lg:border-t-0 border-white/10">
                <p className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">Problem</p>
                <p className="text-[#E1E0CC] text-xl md:text-2xl leading-snug">{s.problem}</p>
                <p className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mt-10 mb-4">Process</p>
                <ol className="space-y-0">
                  {s.process.map((p, k) => (
                    <motion.li
                      key={p}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + k * 0.07, duration: 0.4 }}
                      className="flex gap-4 py-3 border-t border-white/10 text-gray-300 text-sm md:text-base"
                    >
                      <span className="font-serif italic text-primary/50 w-6">{String(k + 1).padStart(2, '0')}</span>
                      {p}
                    </motion.li>
                  ))}
                </ol>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
