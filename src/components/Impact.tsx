import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { CASES } from '../data/cases'

const ease = [0.22, 1, 0.36, 1] as const
const pad = (n: number) => String(n).padStart(2, '0')
const label = 'text-gray-500 text-[11px] uppercase tracking-[0.25em]'

export default function Impact() {
  const [i, setI] = useState(0)
  const c = CASES[i]
  const next = CASES[(i + 1) % CASES.length]

  return (
    <section id="impact" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 md:mb-14 flex flex-col items-center gap-1">
          <WordsPullUpMultiStyle
            className="display-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl"
            segments={[
              { text: 'Problem.', className: 'text-primary' },
              { text: 'Process.', className: 'text-primary' },
              { text: 'Result.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-4 max-w-lg">
            Four problems I solve again and again, with the approach and the numbers behind each one.
          </p>
        </div>

        {/* problem types */}
        <div role="tablist" aria-label="Case studies" className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3 mb-4 md:mb-5">
          {CASES.map((cs, j) => {
            const on = i === j
            return (
              <button
                key={cs.id}
                role="tab"
                aria-selected={on}
                aria-controls={`case-${cs.id}`}
                onClick={() => setI(j)}
                className={`group relative text-left rounded-2xl border p-4 md:p-5 transition-colors ${
                  on ? 'border-primary/40 bg-[#141412]' : 'border-white/[0.07] hover:border-white/15 hover:bg-white/[0.02]'
                }`}
              >
                <span className="absolute left-4 right-4 md:left-5 md:right-5 top-0 h-px overflow-hidden">
                  {on && <motion.span layoutId="case-line" className="absolute inset-0 bg-primary" />}
                </span>
                <span className={`block font-mono text-[10px] ${on ? 'text-[#c9a04a]' : 'text-gray-600'}`}>{pad(j + 1)}</span>
                <span className={`block mt-2 text-sm md:text-base ${on ? 'text-primary' : 'text-gray-400 group-hover:text-gray-200'}`}>
                  {cs.tab}
                </span>
                <span className="block mt-1 text-xs text-gray-600 truncate">{cs.context}</span>
              </button>
            )
          })}
        </div>

        <div className="relative bg-[#0d0d0d] border border-white/[0.06] rounded-2xl md:rounded-[2rem] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.article
              key={c.id}
              id={`case-${c.id}`}
              role="tabpanel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease }}
            >
              {/* header: title and the headline number */}
              <header className="grid lg:grid-cols-12 gap-8 p-7 sm:p-10 md:p-12 pb-8 md:pb-10">
                <div className="lg:col-span-8">
                  <p className={label}>
                    Case {pad(i + 1)} · {c.context}
                  </p>
                  <h3 className="display-heading text-primary text-3xl sm:text-4xl md:text-5xl mt-4 max-w-2xl">{c.title}</h3>
                </div>
                <div className="lg:col-span-4 lg:text-right">
                  <motion.p
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.1, ease }}
                    className="font-serif italic text-[#E1E0CC] text-7xl md:text-8xl leading-none origin-left lg:origin-right"
                  >
                    {c.metric}
                  </motion.p>
                  <p className="text-gray-400 text-sm mt-3 lg:ml-auto max-w-[17rem]">{c.metricLabel}</p>
                </div>
              </header>

              {/* key facts */}
              <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.07]">
                {c.meta.map((m, k) => (
                  <div
                    key={m.label}
                    className={`px-7 sm:px-10 md:px-12 py-5 border-white/[0.07] ${k % 2 ? 'border-l' : ''} ${
                      k > 1 ? 'border-t lg:border-t-0' : ''
                    } ${k === 2 ? 'lg:border-l' : ''}`}
                  >
                    <dt className={label}>{m.label}</dt>
                    <dd className="text-gray-200 text-sm mt-1.5">{m.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="grid lg:grid-cols-12">
                {/* left: problem, insight, result */}
                <div className="lg:col-span-5 p-7 sm:p-10 md:p-12 lg:border-r border-white/[0.07] flex flex-col gap-10">
                  <div>
                    <p className={`${label} mb-3`}>The problem</p>
                    <p className="text-[#E1E0CC] text-lg md:text-xl leading-snug">{c.problem}</p>
                  </div>
                  <figure className="relative rounded-xl bg-white/[0.03] border border-white/[0.06] p-5 md:p-6">
                    <p className="text-[#c9a04a] text-[11px] uppercase tracking-[0.25em] mb-2">Key insight</p>
                    <blockquote className="text-gray-200 text-base leading-relaxed">{c.insight}</blockquote>
                  </figure>
                  <div className="mt-auto">
                    <p className={`${label} mb-2`}>Result</p>
                    <p className="text-primary text-lg leading-snug">{c.outcome}</p>
                  </div>
                </div>

                {/* right: approach and tools */}
                <div className="lg:col-span-7 p-7 sm:p-10 md:p-12 border-t lg:border-t-0 border-white/[0.07] flex flex-col">
                  <p className={`${label} mb-4`}>The approach</p>
                  <ol>
                    {c.steps.map((s, k) => (
                      <motion.li
                        key={s.title}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.12 + k * 0.06, duration: 0.4 }}
                        className="grid grid-cols-[2.25rem_1fr] gap-x-3 py-4 border-t border-white/[0.07] first:border-t-0 first:pt-0"
                      >
                        <span className="font-mono text-[11px] text-[#c9a04a] pt-1.5">{pad(k + 1)}</span>
                        <div>
                          <p className="text-primary text-base md:text-lg">{s.title}</p>
                          <p className="text-gray-400 text-sm leading-relaxed mt-1">{s.text}</p>
                        </div>
                      </motion.li>
                    ))}
                  </ol>

                  <div className="mt-auto pt-8">
                    <p className={`${label} mb-3`}>Tools</p>
                    <ul className="flex flex-wrap gap-2">
                      {c.tools.map((t) => (
                        <li key={t} className="rounded-full border border-white/10 px-3 py-1 text-xs text-gray-300">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <footer className="flex items-center justify-between gap-4 px-7 sm:px-10 md:px-12 py-5 border-t border-white/[0.07]">
                <p className="text-gray-600 text-xs font-mono">
                  {pad(i + 1)} / {pad(CASES.length)}
                </p>
                <button
                  onClick={() => setI((i + 1) % CASES.length)}
                  className="group inline-flex items-center gap-2 text-sm text-gray-300 hover:text-primary transition-colors"
                >
                  Next: {next.tab}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </footer>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
