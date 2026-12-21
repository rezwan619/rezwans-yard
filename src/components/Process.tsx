import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { Check, RotateCcw } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { STAGES } from '../data/process'
import { TOUCH_LAYOUT, useMedia } from '../lib/useMedia'

/*
 * The process, driven by scroll. The panel stays in place while you scroll,
 * and each stretch of scrolling moves to the next of the five stages.
 * Each stage shows one idea, who does what (me or the AI), and one simple example.
 * All text is 14px or larger.
 */

const ease = [0.22, 1, 0.36, 1] as const
const GOLD = '#c9a04a'
const CORAL = '#E2725B'

/* ---------- 1. frame: find the biggest drop ---------- */

function FrameArt() {
  const funnel = [
    { k: 'Visit', v: 100 },
    { k: 'Product', v: 64 },
    { k: 'Offer', v: 27 },
    { k: 'Checkout', v: 21 },
  ]
  return (
    <div className="flex flex-col h-full justify-center gap-8">
      <div className="flex items-end gap-4 h-44">
        {funnel.map((f, i) => {
          const worst = f.k === 'Offer'
          return (
            <div key={f.k} className="flex-1 flex flex-col items-center gap-3 h-full justify-end">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${f.v}%` }}
                transition={{ delay: 0.2 + i * 0.15, duration: 0.7, ease }}
                className="w-full rounded-t-lg relative"
                style={{ background: worst ? CORAL : 'rgba(222,219,200,0.2)' }}
              >
                {worst && (
                  <motion.span
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.3 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full text-black text-sm font-medium px-3 py-1"
                    style={{ background: CORAL }}
                  >
                    Biggest drop
                  </motion.span>
                )}
              </motion.div>
              <span className="text-sm text-gray-400">{f.k}</span>
            </div>
          )
        })}
      </div>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.8, duration: 0.5 }}
        className="rounded-xl border px-5 py-4 text-gray-100 text-base leading-snug"
        style={{ borderColor: 'rgba(201,160,74,0.4)', background: 'rgba(201,160,74,0.07)' }}
      >
        Shoppers leave at the offer step because the bundles are hard to compare.
      </motion.p>
    </div>
  )
}

/* ---------- 2. explore: three directions, one chosen ---------- */

function Wire({ kind }: { kind: number }) {
  const bar = 'rounded-sm bg-white/15'
  if (kind === 0)
    return (
      <div className="flex flex-col gap-2 p-4 h-full">
        <div className={`${bar} h-2.5 w-1/2`} />
        <div className={`${bar} h-2 w-3/4 opacity-60`} />
        <div className="mt-2 grid grid-cols-3 gap-2 flex-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded bg-white/[0.07] border border-white/10" />
          ))}
        </div>
        <div className="mt-2 h-5 rounded bg-white/25 w-2/3 self-center" />
      </div>
    )
  if (kind === 1)
    return (
      <div className="flex flex-col h-full">
        <div className="h-1/2 p-4 flex flex-col justify-end gap-1.5" style={{ background: 'rgba(226,114,91,0.7)' }}>
          <div className="h-3 w-3/4 rounded-sm bg-black/50" />
          <div className="h-2 w-1/2 rounded-sm bg-black/30" />
        </div>
        <div className="flex-1 p-4 flex flex-col gap-2">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center justify-between rounded bg-white/[0.07] border border-white/10 px-2 py-2">
              <div className={`${bar} h-2 w-1/3`} />
              <div className="h-2.5 w-7 rounded-sm" style={{ background: 'rgba(226,114,91,0.8)' }} />
            </div>
          ))}
          <div className="mt-auto h-5 rounded bg-white/30" />
        </div>
      </div>
    )
  return (
    <div className="flex flex-col gap-2 p-4 h-full">
      <div className="flex gap-2">
        <div className="w-9 h-9 rounded-full" style={{ background: 'rgba(201,160,74,0.6)' }} />
        <div className="flex-1 flex flex-col gap-1.5 justify-center">
          <div className={`${bar} h-2.5 w-2/3`} />
          <div className={`${bar} h-2 w-1/2 opacity-60`} />
        </div>
      </div>
      <div className="flex-1 grid grid-cols-2 gap-2 mt-1">
        <div className="rounded-lg row-span-2" style={{ background: 'rgba(201,160,74,0.25)' }} />
        <div className="rounded-lg bg-white/[0.08]" />
        <div className="rounded-lg bg-white/[0.08]" />
      </div>
    </div>
  )
}

function ExploreArt() {
  const dirs = ['Calm', 'Bold', 'Playful']
  const [chosen, setChosen] = useState<number | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setChosen((c) => (c === null ? 1 : c)), 2200)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="grid grid-cols-3 gap-4 h-full items-stretch">
      {dirs.map((d, i) => {
        const on = chosen === i
        const dim = chosen !== null && !on
        return (
          <motion.button
            key={d}
            onClick={() => setChosen(i)}
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: dim ? 0.35 : 1, scale: on ? 1.03 : 1 }}
            transition={{ delay: chosen === null ? 0.2 + i * 0.3 : 0, duration: 0.5, ease }}
            className={`relative flex flex-col rounded-xl overflow-hidden border text-left bg-[#151513] ${
              on ? 'border-[#c9a04a]' : 'border-white/10 hover:border-white/25'
            }`}
          >
            <div className="flex-1 min-h-[180px]">
              <Wire kind={i} />
            </div>
            <p className="px-4 py-3 border-t border-white/10 text-base text-gray-200">{d}</p>
            {on && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-black"
                style={{ background: GOLD }}
              >
                <Check className="w-4 h-4" />
              </motion.span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

/* ---------- 3. prototype: a flow that really works ---------- */

function PrototypeArt() {
  const [pick, setPick] = useState(1)
  const [phase, setPhase] = useState<'pick' | 'wait' | 'done'>('pick')
  const [step, setStep] = useState(0)
  const touched = useRef(false)
  const opts = [
    { n: 'Single', p: '$29' },
    { n: 'Bundle of 3', p: '$69' },
    { n: 'Subscribe', p: '$24/mo' },
  ]
  const waits = ['Checking stock', 'Applying the price', 'Preparing your order']

  const go = () => {
    setPhase('wait')
    setStep(0)
  }
  useEffect(() => {
    if (phase !== 'wait') return
    if (step >= waits.length) {
      setPhase('done')
      return
    }
    const t = setTimeout(() => setStep((s) => s + 1), 700)
    return () => clearTimeout(t)
  }, [phase, step, waits.length])

  // While the film plays, the prototype clicks itself once.
  useEffect(() => {
    const t = setTimeout(() => !touched.current && go(), 2200)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-10 h-full">
      <div
        className="relative min-h-0 flex-1 sm:flex-none sm:h-full max-h-[440px] aspect-[25/44] w-auto shrink-0 rounded-[38px] bg-[#1b1b1a] p-2 shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
        onPointerDown={() => (touched.current = true)}
      >
        <div className="relative w-full h-full rounded-[31px] bg-[#F7F3EA] overflow-hidden text-[#1C1A15]">
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 rounded-full bg-black" />
          <AnimatePresence mode="wait">
            {phase === 'pick' && (
              <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="p-5 pt-12 h-full flex flex-col">
                <p className="text-lg font-semibold">Pick your bundle</p>
                <div className="mt-4 flex flex-col gap-2.5">
                  {opts.map((o, i) => (
                    <button
                      key={o.n}
                      onClick={() => setPick(i)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition-colors ${
                        pick === i ? 'border-[#E2725B] bg-[#E2725B]/10' : 'border-black/10 bg-white'
                      }`}
                    >
                      <span className="font-medium">{o.n}</span>
                      <span className="font-semibold">{o.p}</span>
                    </button>
                  ))}
                </div>
                <button onClick={go} className="mt-auto rounded-xl bg-[#1C1A15] text-white text-sm font-medium py-3.5">
                  Continue
                </button>
              </motion.div>
            )}
            {phase === 'wait' && (
              <motion.div key="wait" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="p-5 pt-12 h-full flex flex-col">
                <p className="text-lg font-semibold">Almost there</p>
                <div className="mt-4 h-2 rounded-full bg-black/10 overflow-hidden">
                  <motion.div
                    className="h-full"
                    style={{ background: CORAL }}
                    animate={{ width: `${(Math.min(step + 1, waits.length) / waits.length) * 100}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
                <ul className="mt-5 flex flex-col gap-3">
                  {waits.map((w, i) => (
                    <li key={w} className={`flex items-center gap-2.5 text-sm ${i <= step ? 'text-black' : 'text-black/30'}`}>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center ${i < step ? 'bg-[#1C1A15] text-white' : 'border border-black/20'}`}>
                        {i < step && <Check className="w-3 h-3" />}
                      </span>
                      {w}
                    </li>
                  ))}
                </ul>
                <button onClick={() => setPhase('pick')} className="mt-auto rounded-xl border border-black/15 text-sm py-3.5">
                  Cancel
                </button>
              </motion.div>
            )}
            {phase === 'done' && (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="p-5 pt-12 h-full flex flex-col items-center text-center">
                <span className="mt-auto w-14 h-14 rounded-full text-white flex items-center justify-center" style={{ background: CORAL }}>
                  <Check className="w-7 h-7" />
                </span>
                <p className="text-lg font-semibold mt-4">Order ready</p>
                <p className="text-sm text-black/60 mt-1">
                  {opts[pick].n} · {opts[pick].p}
                </p>
                <button
                  onClick={() => setPhase('pick')}
                  className="mt-auto inline-flex items-center justify-center gap-2 w-full rounded-xl border border-black/15 text-sm py-3.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Try it again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p className="text-[15px] sm:text-base text-gray-300 text-center sm:text-left max-w-[16rem] sm:max-w-[12rem] leading-snug shrink-0">
        This prototype works. <span className="text-primary">Click through it.</span>
      </p>
    </div>
  )
}

/* ---------- 4. systemise: tokens drive the components ---------- */

function SystemiseArt() {
  const tokens = [
    { n: 'color.accent', v: CORAL, sw: true },
    { n: 'radius.button', v: '12px' },
    { n: 'space.inset', v: '16px' },
  ]
  const [hot, setHot] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setHot((h) => (h + 1) % tokens.length), 1400)
    return () => clearInterval(t)
  }, [tokens.length])
  const radius = hot === 1 ? 999 : 12
  const pad = hot === 2 ? '16px 0' : '12px 0'
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 h-full content-center sm:items-center">
      <ul className="flex flex-col gap-2.5 sm:gap-3">
        {tokens.map((t, i) => (
          <li
            key={t.n}
            className={`flex items-center justify-between rounded-xl px-4 py-3 sm:py-3.5 font-mono text-sm border transition-colors duration-300 ${
              hot === i ? 'border-[#c9a04a]/60 bg-[#c9a04a]/[0.08] text-gray-100' : 'border-white/[0.08] text-gray-400'
            }`}
          >
            <span>{t.n}</span>
            <span className="flex items-center gap-2">
              {t.sw && <span className="w-3.5 h-3.5 rounded" style={{ background: t.v }} />}
              {t.sw ? '' : t.v}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 sm:gap-4 rounded-2xl border border-dashed border-white/15 p-4 sm:p-6">
        <span
          className="text-center text-base font-semibold text-black transition-all duration-500"
          style={{ background: CORAL, borderRadius: radius, padding: pad, boxShadow: hot === 0 ? `0 0 0 3px rgba(201,160,74,0.5)` : 'none' }}
        >
          Continue
        </span>
        <span
          className="text-center text-base font-semibold text-gray-200 border border-white/25 transition-all duration-500"
          style={{ borderRadius: radius, padding: pad }}
        >
          Not now
        </span>
        <p className="text-sm text-gray-500 text-center">Change a token, every screen follows.</p>
      </div>
    </div>
  )
}

/* ---------- 5. ship and measure: the test decides ---------- */

function ShipArt() {
  const A = 'M0,70 C40,66 80,64 120,62 C160,60 200,61 240,58 C280,56 320,57 360,55'
  const B = 'M0,70 C40,62 80,52 120,46 C160,40 200,36 240,31 C280,27 320,24 360,20'
  return (
    <div className="flex flex-col justify-center h-full gap-6">
      <div className="relative rounded-xl bg-white/[0.02] border border-white/[0.07] p-6">
        <svg viewBox="0 0 360 80" className="w-full h-40 overflow-visible">
          {[20, 40, 60].map((y) => (
            <line key={y} x1="0" x2="360" y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
          ))}
          <motion.path d={A} fill="none" stroke="rgba(222,219,200,0.45)" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease }} />
          <motion.path d={B} fill="none" stroke={CORAL} strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.2, ease }} />
        </svg>
        <div className="flex flex-wrap items-center gap-6 mt-4 text-sm">
          <span className="flex items-center gap-2 text-gray-400">
            <span className="w-4 h-0.5 bg-[#DEDBC8]/50" /> Current page
          </span>
          <span className="flex items-center gap-2 text-gray-200">
            <span className="w-4 h-0.5" style={{ background: CORAL }} /> New design
          </span>
          <span className="ml-auto text-gray-500">Example data</span>
        </div>
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.8 }}
          className="absolute top-5 right-5 rounded-full text-black text-sm font-semibold px-3 py-1"
          style={{ background: CORAL }}
        >
          New design wins
        </motion.span>
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.2 }}
        className="flex items-center gap-2.5 text-base text-gray-300"
      >
        <RotateCcw className="w-4 h-4" style={{ color: GOLD }} />
        The result becomes the next brief.
      </motion.p>
    </div>
  )
}

const ARTS = [FrameArt, ExploreArt, PrototypeArt, SystemiseArt, ShipArt]

/* ---------- section ---------- */

/* ---------- phones and tablets: the stages as a column of cards ---------- */

function StageCard({ k }: { k: number }) {
  const ref = useRef<HTMLLIElement>(null)
  const seen = useInView(ref, { once: true, margin: '0px 0px -20% 0px' })
  const s = STAGES[k]
  const Art = ARTS[k]
  return (
    <li ref={ref} className="relative pl-12 sm:pl-16 pb-8 last:pb-0">
      <span
        className={`absolute left-0 top-5 w-[35px] h-[35px] rounded-full border flex items-center justify-center font-mono text-sm transition-colors duration-500 ${
          seen ? 'bg-[#c9a04a] border-[#c9a04a] text-black' : 'bg-black border-white/20 text-gray-500'
        }`}
      >
        {k + 1}
      </span>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={seen ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, ease }}
        className="bg-[#0d0d0d] border border-white/[0.06] rounded-2xl overflow-hidden"
      >
        <div className="p-5 sm:p-8">
          <p className="text-sm uppercase tracking-[0.18em]" style={{ color: GOLD }}>
            {s.when}
          </p>
          <h3 className="display-heading text-primary text-3xl sm:text-4xl mt-2">{s.title}</h3>
          <p className="text-gray-300 text-[17px] sm:text-lg leading-snug mt-3">{s.summary}</p>
          <dl className="mt-5 grid sm:grid-cols-2 sm:gap-6">
            <div className="py-3 border-t border-white/[0.08]">
              <dt className="text-sm text-gray-500">Me</dt>
              <dd className="text-gray-100 text-[15px] mt-1">{s.me}</dd>
            </div>
            <div className="py-3 border-t border-white/[0.08]">
              <dt className="text-sm" style={{ color: CORAL }}>
                AI
              </dt>
              <dd className="text-gray-300 text-[15px] mt-1">{s.ai}</dd>
            </div>
          </dl>
        </div>
        <div className="px-3 pb-3 sm:px-5 sm:pb-5">
          <div
            className="relative h-[420px] sm:h-[460px] short:!h-[330px] rounded-xl p-4 sm:p-6"
            style={{
              backgroundColor: '#0a0a0a',
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            {/* the example starts when the card scrolls into view */}
            {seen && <Art />}
          </div>
        </div>
      </motion.div>
    </li>
  )
}

function ProcessStack() {
  const list = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 70%', 'end 70%'] })
  const fill = useTransform(scrollYProgress, (v) => `${Math.min(100, Math.max(0, v * 100))}%`)
  return (
    <div className="relative max-w-3xl mx-auto mt-10 sm:mt-14 pb-20 sm:pb-28">
      {/* the rail, filled by scroll */}
      <div className="absolute left-[17px] top-5 bottom-20 sm:bottom-28 w-px bg-white/10">
        <motion.div className="absolute inset-x-0 top-0" style={{ height: fill, background: GOLD }} />
      </div>
      <ol ref={list} aria-label="Process stages" className="relative">
        {STAGES.map((st, k) => (
          <StageCard key={st.num} k={k} />
        ))}
      </ol>
    </div>
  )
}

export default function Process() {
  const touch = useMedia(TOUCH_LAYOUT)
  const track = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const N = STAGES.length
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] })
  const fill = useTransform(scrollYProgress, (v) => `${Math.min(100, Math.max(0, ((v * N - 0.5) / (N - 1)) * 100))}%`)
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const k = Math.min(N - 1, Math.max(0, Math.floor(v * N)))
    setI((x) => (x === k ? x : k))
  })
  const s = STAGES[i]
  const Art = ARTS[i]

  // A click on the timeline scrolls to that stage.
  const goTo = (k: number) => {
    const el = track.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const run = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (run * (k + 0.3)) / N, behavior: 'smooth' })
  }

  return (
    <section className="bg-black pt-20 md:pt-32 px-4 md:px-6 border-t border-white/5">
      <div className="text-center mb-4 flex flex-col items-center gap-1">
        <WordsPullUpMultiStyle
          className="display-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl"
          segments={[
            { text: 'How the', className: 'text-primary' },
            { text: 'work', className: 'text-primary' },
            { text: 'gets made.', className: 'text-primary' },
          ]}
        />
        <p className="text-gray-400 text-base mt-4 max-w-md">
          Five phases, AI in every one, not bolted on at the end. One designer accountable from prompt to production.
        </p>
      </div>

      {touch ? (
        <ProcessStack />
      ) : (
      <div ref={track} className="relative h-[300svh]">
        <div className="sticky top-0 h-[100svh] min-h-[680px] flex flex-col justify-center">
          <div className="max-w-7xl w-full mx-auto">
            {/* the timeline, filled by scroll */}
            <div className="relative mb-6 md:mb-8">
              <div className="absolute left-[10%] right-[10%] top-[17px] h-px bg-white/10">
                <motion.div className="absolute inset-y-0 left-0" style={{ width: fill, background: GOLD }} />
              </div>
              <ol aria-label="Process stages" className="relative grid grid-cols-5">
                {STAGES.map((st, k) => {
                  const done = k < i
                  const on = k === i
                  return (
                    <li key={st.num} className="flex justify-center">
                      <button
                        onClick={() => goTo(k)}
                        aria-current={on ? 'step' : undefined}
                        className="group flex flex-col items-center gap-3 px-2"
                      >
                        <span
                          className={`relative w-[35px] h-[35px] rounded-full border flex items-center justify-center font-mono text-sm transition-colors duration-300 ${
                            on
                              ? 'bg-[#c9a04a] border-[#c9a04a] text-black'
                              : done
                                ? 'bg-black border-[#c9a04a] text-[#c9a04a]'
                                : 'bg-black border-white/20 text-gray-500 group-hover:border-white/50'
                          }`}
                        >
                          {k + 1}
                        </span>
                        <span
                          className={`text-base md:text-lg transition-colors ${on ? 'text-primary' : 'text-gray-500 group-hover:text-gray-300'}`}
                        >
                          {st.title}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>

            {/* the workbench */}
            <div className="relative bg-[#0d0d0d] border border-white/[0.06] rounded-2xl md:rounded-[2rem] overflow-hidden">
              {/* Keyed, no exit wait: fast scrolling can never leave an old stage on screen. */}
              <motion.div
                  key={s.num}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease }}
                  className="grid lg:grid-cols-12"
                >
                  <div className="lg:col-span-4 p-8 sm:p-10 md:p-12 lg:border-r border-white/[0.07] flex flex-col justify-center">
                    <p className="text-sm uppercase tracking-[0.18em]" style={{ color: GOLD }}>
                      {s.when}
                    </p>
                    <h3 className="display-heading text-primary text-4xl md:text-5xl mt-3">{s.title}</h3>
                    <p className="text-gray-300 text-lg md:text-xl leading-snug mt-4">{s.summary}</p>

                    <dl className="mt-8 flex flex-col">
                      <div className="py-4 border-t border-white/[0.08]">
                        <dt className="text-sm text-gray-500">Me</dt>
                        <dd className="text-gray-100 text-base mt-1">{s.me}</dd>
                      </div>
                      <div className="py-4 border-t border-white/[0.08]">
                        <dt className="text-sm" style={{ color: CORAL }}>
                          AI
                        </dt>
                        <dd className="text-gray-300 text-base mt-1">{s.ai}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="lg:col-span-8 p-6 md:p-8 border-t lg:border-t-0 border-white/[0.07] flex flex-col h-[min(580px,66svh)] min-h-[500px]">
                    <div
                      className="relative flex-1 min-h-0 rounded-xl p-6"
                      style={{
                        backgroundColor: '#0a0a0a',
                        backgroundImage:
                          'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                      }}
                    >
                      <Art />
                    </div>
                  </div>
                </motion.div>
            </div>
          </div>
        </div>
      </div>
      )}
    </section>
  )
}
