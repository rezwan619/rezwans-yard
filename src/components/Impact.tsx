import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { Plus } from 'lucide-react'
import { CASES } from '../data/cases'

/*
 * Case studies as an editorial index on the hero's red.
 * Four big rows: the problem and the number. Hover wipes a row cream with red text,
 * a red cursor says Open or Close, and a click opens the case in place.
 * Each open case shows only three things: the problem, what I did, the result.
 * All text is 14px or larger.
 */

const ease = [0.22, 1, 0.36, 1] as const
const AMBER = '#F2A93B'
const pad = (n: number) => String(n).padStart(2, '0')

function Marker({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-sm text-[#E1E0CC]/75">
      <span className="w-2.5 h-2.5 shrink-0" style={{ background: AMBER }} />
      {children}
    </p>
  )
}

export default function Impact() {
  const [open, setOpen] = useState<number | null>(0)
  const [hover, setHover] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // The cream cursor that follows the pointer over the rows.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const x = useSpring(mx, { stiffness: 500, damping: 40, mass: 0.4 })
  const y = useSpring(my, { stiffness: 500, damping: 40, mass: 0.4 })
  const track = (e: React.PointerEvent) => {
    const r = listRef.current?.getBoundingClientRect()
    if (!r) return
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }

  return (
    <section id="impact" className="bg-black px-3 md:px-6 pt-24 md:pt-40 pb-3 md:pb-6 -scroll-mt-20 md:-scroll-mt-[8.5rem]">
      <div
        className="relative rounded-2xl md:rounded-[2rem] overflow-hidden text-[#E1E0CC]"
        style={{ background: 'radial-gradient(90% 80% at 50% 50%, #9C2A17 0%, #8A2212 55%, #721A0D 100%)' }}
      >
        <div className="noise-overlay absolute inset-0 opacity-[0.2] mix-blend-overlay pointer-events-none" />

        <div className="relative px-5 sm:px-10 md:px-14 pt-12 md:pt-16 pb-8 md:pb-10">
          {/* header */}
          <div className="grid lg:grid-cols-12 gap-8 items-end mb-10 md:mb-12">
            <div className="lg:col-span-8">
              <Marker>Case studies</Marker>
              <h2 className="mt-5 text-[11vw] md:text-[4.6vw] xl:text-[4.5rem] leading-[0.88] tracking-[-0.045em]">
                Problem. Process.
                <br />
                <span className="font-serif italic tracking-[-0.02em]">Result.</span>
              </h2>
            </div>
            <p className="lg:col-span-4 text-base text-[#E1E0CC]/80 leading-snug max-w-xs lg:justify-self-end">
              Four problems I solve again and again. Open one to see how, and what it changed.
            </p>
          </div>

          {/* the index */}
          <div
            ref={listRef}
            className="relative border-t border-[#E1E0CC]/25"
            onPointerMove={track}
            onPointerLeave={() => setHover(null)}
          >
            {CASES.map((c, k) => {
              const isOpen = open === k
              const dim = hover !== null && hover !== k && !isOpen
              return (
                <article key={c.id} id={`case-${c.id}`} className="border-b border-[#E1E0CC]/25">
                  <button
                    onClick={() => setOpen(isOpen ? null : k)}
                    onPointerEnter={() => setHover(k)}
                    onPointerLeave={() => setHover(null)}
                    aria-expanded={isOpen}
                    aria-controls={`case-body-${c.id}`}
                    className="group relative w-full text-left lg:cursor-none"
                  >
                    {/* black wipe on hover */}
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-[#E1E0CC] origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                    <span
                      className={`relative grid grid-cols-12 items-center gap-4 py-5 md:py-6 px-1 md:px-4 transition-[opacity,color] duration-300 group-hover:text-[#8A2212] ${
                        dim ? 'opacity-45' : 'opacity-100'
                      }`}
                    >
                      <span className="hidden sm:block sm:col-span-2 md:col-span-1 font-mono text-sm text-[#E1E0CC]/60 transition-colors duration-300 group-hover:text-[#8A2212]/70">{pad(k + 1)}</span>
                      <span className="col-span-12 sm:col-span-10 md:col-span-7 flex flex-col gap-1.5">
                        <span className="text-2xl md:text-[2.5rem] leading-[1] tracking-[-0.03em] transition-transform duration-500 group-hover:translate-x-2">
                          {c.title}
                        </span>
                        <span className="text-sm md:text-base text-[#E1E0CC]/65 transition-colors duration-300 group-hover:text-[#8A2212]/75">{c.tab}</span>
                      </span>
                      <span className="col-span-12 sm:col-span-10 sm:col-start-3 md:col-start-auto md:col-span-4 flex items-center justify-start md:justify-end gap-5">
                        <span className="flex flex-col items-start md:items-end gap-1.5">
                          <span className="font-serif italic text-4xl md:text-[3.5rem] leading-none tracking-[-0.02em]">{c.metric}</span>
                          <span className="text-sm text-[#E1E0CC]/65 transition-colors duration-300 group-hover:text-[#8A2212]/75">{c.metricShort}</span>
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: 0.4, ease }}
                          className="lg:hidden w-10 h-10 rounded-full border border-[#E1E0CC]/40 group-hover:border-[#8A2212]/40 flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </motion.span>
                      </span>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`case-body-${c.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.6, ease }}
                        className="overflow-hidden"
                      >
                        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10 sm:gap-8 px-1 md:px-4 pt-1 pb-10 md:pb-12">
                          {/* the problem */}
                          <motion.div
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.15, duration: 0.5, ease }}
                            className="lg:col-span-4 lg:col-start-2"
                          >
                            <Marker>The problem</Marker>
                            <p className="mt-4 text-base md:text-lg leading-snug">{c.problem}</p>
                            <p className="mt-5 text-sm text-[#E1E0CC]/65 leading-relaxed">
                              {c.meta.find((m) => m.label === 'Role')?.value} ·{' '}
                              {c.meta.find((m) => m.label === 'Platform')?.value} ·{' '}
                              {c.meta.find((m) => m.label === 'Timeline')?.value}
                            </p>
                          </motion.div>

                          {/* what I did */}
                          <motion.div
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.25, duration: 0.5, ease }}
                            className="lg:col-span-3"
                          >
                            <Marker>What I did</Marker>
                            <ol className="mt-4 flex flex-col">
                              {c.steps.map((s, n) => (
                                <li
                                  key={s.title}
                                  className="flex items-baseline gap-3 py-2 border-b border-[#E1E0CC]/15 last:border-0 text-base"
                                >
                                  <span className="font-mono text-sm text-[#E1E0CC]/55">{n + 1}</span>
                                  {s.title}
                                </li>
                              ))}
                            </ol>
                          </motion.div>

                          {/* the result */}
                          <motion.div
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.35, duration: 0.5, ease }}
                            className="sm:col-span-2 lg:col-span-4"
                          >
                            <Marker>The result</Marker>
                            <p className="mt-4 text-base md:text-lg leading-snug">{c.outcome}</p>
                            <blockquote className="mt-6 rounded-2xl bg-black/85 p-5 md:p-6">
                              <p className="font-serif italic text-xl md:text-[1.4rem] leading-[1.25] tracking-[-0.01em]">
                                “{c.insight}”
                              </p>
                            </blockquote>
                          </motion.div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              )
            })}

            {/* the cream cursor */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-10 hidden lg:flex items-center justify-center w-24 h-24 -ml-12 -mt-12 rounded-full text-[#E1E0CC] text-sm font-medium"
              style={{ x, y, background: '#8A2212' }}
              animate={{ scale: hover !== null ? 1 : 0, opacity: hover !== null ? 1 : 0 }}
              transition={{ duration: 0.25, ease }}
            >
              {hover !== null && open === hover ? 'Close' : 'Open'}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
