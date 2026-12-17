import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValue, useTransform } from 'framer-motion'
import { ArrowRight, Check, Pause, Play, RotateCcw } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { STAGES } from '../data/process'

/*
 * The process as a workbench. The five stages play in order like a short film.
 * Each stage shows what goes in, who does what (me or the AI), and a live
 * example of what comes out. Pick a stage to stop the film and look closer.
 */

const DUR = 8000 // ms per stage while playing
const ease = [0.22, 1, 0.36, 1] as const
const GOLD = '#c9a04a'
const label = 'text-gray-500 text-[11px] uppercase tracking-[0.25em]'

/* ---------- stage 1: frame ---------- */

function FrameArt() {
  const funnel = [
    { k: 'Visit', v: 100 },
    { k: 'Product', v: 64 },
    { k: 'Offer', v: 27 },
    { k: 'Checkout', v: 21 },
  ]
  return (
    <div className="grid grid-cols-5 gap-4 h-full">
      <div className="col-span-2 flex flex-col gap-2">
        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-1">Shared Claude project</p>
        {['brief.md', 'funnel-data.csv', 'session-recordings/'].map((f, i) => (
          <motion.div
            key={f}
            initial={{ x: -14, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 + i * 0.25, duration: 0.45, ease }}
            className="flex items-center gap-2 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 py-2 font-mono text-[11px] text-gray-300"
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} />
            {f}
          </motion.div>
        ))}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
          className="mt-1 text-[11px] text-gray-500 leading-relaxed"
        >
          The whole team, and the AI, works from the same context.
        </motion.div>
      </div>

      <div className="col-span-3 flex flex-col">
        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-3">Where people drop off</p>
        <div className="flex items-end gap-3 h-36">
          {funnel.map((f, i) => {
            const worst = f.k === 'Offer'
            return (
              <div key={f.k} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${f.v}%` }}
                  transition={{ delay: 0.4 + i * 0.15, duration: 0.7, ease }}
                  className="w-full rounded-t-md relative"
                  style={{ background: worst ? '#E2725B' : 'rgba(222,219,200,0.22)' }}
                >
                  {worst && (
                    <motion.span
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.6 }}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#E2725B] text-black text-[10px] font-medium px-2 py-0.5"
                    >
                      Biggest drop
                    </motion.span>
                  )}
                </motion.div>
                <span className="text-[10px] text-gray-500">{f.k}</span>
              </div>
            )
          })}
        </div>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.1, duration: 0.5 }}
          className="mt-5 rounded-lg border px-4 py-3"
          style={{ borderColor: 'rgba(201,160,74,0.35)', background: 'rgba(201,160,74,0.06)' }}
        >
          <p className="text-[10px] uppercase tracking-[0.2em] mb-1" style={{ color: GOLD }}>
            Problem statement
          </p>
          <p className="text-gray-200 text-sm leading-snug">
            Shoppers leave at the offer step because the bundles are hard to compare.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------- stage 2: explore ---------- */

function Wire({ kind }: { kind: number }) {
  const bar = 'rounded-sm bg-white/15'
  if (kind === 0)
    return (
      <div className="flex flex-col gap-1.5 p-3 h-full">
        <div className={`${bar} h-2 w-1/2`} />
        <div className={`${bar} h-1.5 w-3/4 opacity-60`} />
        <div className="mt-2 grid grid-cols-3 gap-1.5 flex-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded bg-white/[0.07] border border-white/10" />
          ))}
        </div>
        <div className="mt-2 h-4 rounded bg-white/25 w-2/3 self-center" />
      </div>
    )
  if (kind === 1)
    return (
      <div className="flex flex-col h-full">
        <div className="h-1/2 bg-[#E2725B]/70 p-3 flex flex-col justify-end gap-1">
          <div className="h-2.5 w-3/4 rounded-sm bg-black/50" />
          <div className="h-1.5 w-1/2 rounded-sm bg-black/30" />
        </div>
        <div className="flex-1 p-3 flex flex-col gap-1.5">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center justify-between rounded bg-white/[0.07] border border-white/10 px-2 py-1.5">
              <div className={`${bar} h-1.5 w-1/3`} />
              <div className="h-2 w-6 rounded-sm bg-[#E2725B]/80" />
            </div>
          ))}
          <div className="mt-auto h-4 rounded bg-white/30" />
        </div>
      </div>
    )
  return (
    <div className="flex flex-col gap-1.5 p-3 h-full">
      <div className="flex gap-1.5">
        <div className="w-8 h-8 rounded-full bg-[#c9a04a]/60" />
        <div className="flex-1 flex flex-col gap-1 justify-center">
          <div className={`${bar} h-2 w-2/3`} />
          <div className={`${bar} h-1.5 w-1/2 opacity-60`} />
        </div>
      </div>
      <div className="flex-1 grid grid-cols-2 gap-1.5 mt-1">
        <div className="rounded-lg bg-[#c9a04a]/25 row-span-2" />
        <div className="rounded-lg bg-white/[0.08]" />
        <div className="rounded-lg bg-white/[0.08]" />
      </div>
    </div>
  )
}

function ExploreArt() {
  const dirs = [
    { name: 'A · Calm', src: 'Claude flow' },
    { name: 'B · Bold', src: 'Claude + GPT image' },
    { name: 'C · Playful', src: 'Midjourney' },
  ]
  const [chosen, setChosen] = useState<number | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setChosen((c) => (c === null ? 1 : c)), 2600)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="flex flex-col h-full">
      <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
        {dirs.map((d, i) => {
          const on = chosen === i
          const dim = chosen !== null && !on
          return (
            <motion.button
              key={d.name}
              onClick={() => setChosen(i)}
              initial={{ y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: dim ? 0.35 : 1, scale: on ? 1.03 : 1 }}
              transition={{ delay: chosen === null ? 0.25 + i * 0.35 : 0, duration: 0.5, ease }}
              className={`relative flex flex-col rounded-xl overflow-hidden border text-left bg-[#151513] ${
                on ? 'border-[#c9a04a]' : 'border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex-1 min-h-[150px]">
                <Wire kind={i} />
              </div>
              <div className="px-3 py-2.5 border-t border-white/10">
                <p className="text-xs text-gray-200">{d.name}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">{d.src}</p>
              </div>
              {on && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-black"
                  style={{ background: GOLD }}
                >
                  <Check className="w-3.5 h-3.5" />
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </div>
      <p className="text-[11px] text-gray-500 mt-4">
        {chosen === null ? 'Three directions, generated in hours.' : 'Pick another direction. Rough work is cheap to change.'}
      </p>
    </div>
  )
}

/* ---------- stage 3: prototype (it really works) ---------- */

function PrototypeArt() {
  const [pick, setPick] = useState(1)
  const [phase, setPhase] = useState<'pick' | 'wait' | 'done'>('pick')
  const [step, setStep] = useState(0)
  const touched = useRef(false)
  const opts = [
    { n: 'Single', p: '$29' },
    { n: 'Bundle of 3', p: '$69', tag: 'Best value' },
    { n: 'Subscribe', p: '$24/mo' },
  ]
  const waits = ['Checking stock', 'Applying the bundle price', 'Preparing your order']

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
    const t = setTimeout(() => !touched.current && go(), 2400)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="flex items-center gap-8 h-full">
      <div
        className="relative w-[210px] h-[380px] shrink-0 rounded-[34px] bg-[#1b1b1a] p-[7px] shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
        onPointerDown={() => (touched.current = true)}
      >
        <div className="relative w-full h-full rounded-[28px] bg-[#F7F3EA] overflow-hidden text-[#1C1A15]">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black" />
          <AnimatePresence mode="wait">
            {phase === 'pick' && (
              <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="p-4 pt-10 h-full flex flex-col">
                <p className="text-[9px] uppercase tracking-[0.15em] text-black/50">Step 1 of 2</p>
                <p className="text-base font-semibold mt-1">Pick your bundle</p>
                <div className="mt-3 flex flex-col gap-2">
                  {opts.map((o, i) => (
                    <button
                      key={o.n}
                      onClick={() => setPick(i)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        pick === i ? 'border-[#E2725B] bg-[#E2725B]/10' : 'border-black/10 bg-white'
                      }`}
                    >
                      <span>
                        <span className="block text-[11px] font-medium">{o.n}</span>
                        {o.tag && <span className="block text-[9px] text-[#E2725B] font-medium">{o.tag}</span>}
                      </span>
                      <span className="text-[11px] font-semibold">{o.p}</span>
                    </button>
                  ))}
                </div>
                <button onClick={go} className="mt-auto rounded-xl bg-[#1C1A15] text-white text-xs font-medium py-3">
                  Continue
                </button>
              </motion.div>
            )}
            {phase === 'wait' && (
              <motion.div key="wait" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="p-4 pt-10 h-full flex flex-col">
                <p className="text-base font-semibold">Almost there</p>
                <div className="mt-4 h-1.5 rounded-full bg-black/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-[#E2725B]"
                    animate={{ width: `${(Math.min(step + 1, waits.length) / waits.length) * 100}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
                <ul className="mt-4 flex flex-col gap-2">
                  {waits.map((w, i) => (
                    <li key={w} className={`flex items-center gap-2 text-[11px] ${i <= step ? 'text-black' : 'text-black/30'}`}>
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center ${i < step ? 'bg-[#1C1A15] text-white' : 'border border-black/20'}`}>
                        {i < step && <Check className="w-2.5 h-2.5" />}
                      </span>
                      {w}
                    </li>
                  ))}
                </ul>
                <button onClick={() => setPhase('pick')} className="mt-auto rounded-xl border border-black/15 text-xs py-3">
                  Cancel
                </button>
              </motion.div>
            )}
            {phase === 'done' && (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="p-4 pt-10 h-full flex flex-col items-center text-center">
                <span className="mt-10 w-12 h-12 rounded-full bg-[#E2725B] text-white flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </span>
                <p className="text-base font-semibold mt-4">Order ready</p>
                <p className="text-[11px] text-black/55 mt-1">{opts[pick].n} · {opts[pick].p}</p>
                <button
                  onClick={() => setPhase('pick')}
                  className="mt-auto inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-black/15 text-xs py-3"
                >
                  <RotateCcw className="w-3 h-3" /> Try it again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="flex flex-col gap-3 max-w-[15rem]">
        <p className="text-sm text-gray-200 leading-snug">This prototype works. Click through it.</p>
        {['Real choices, not a static mock', 'An honest wait, with a Cancel button', 'A clear end state'].map((t, i) => (
          <motion.p
            key={t}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.2 }}
            className="flex items-start gap-2 text-[12px] text-gray-400"
          >
            <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: GOLD }} />
            {t}
          </motion.p>
        ))}
      </div>
    </div>
  )
}

/* ---------- stage 4: systemise ---------- */

function SystemiseArt() {
  const tokens = [
    { n: 'color.accent.primary', v: '#E2725B', sw: '#E2725B' },
    { n: 'radius.control', v: '12px' },
    { n: 'space.inset', v: '16px' },
    { n: 'type.label.weight', v: '600' },
  ]
  const [hot, setHot] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setHot((h) => (h + 1) % tokens.length), 1300)
    return () => clearInterval(t)
  }, [tokens.length])
  const variants = [
    { n: 'Primary', s: 'Default', cls: 'bg-[#E2725B] text-black' },
    { n: 'Primary', s: 'Hover', cls: 'bg-[#cf6350] text-black' },
    { n: 'Secondary', s: 'Default', cls: 'border border-white/25 text-gray-200' },
    { n: 'Secondary', s: 'Hover', cls: 'border border-white/50 bg-white/5 text-white' },
  ]
  return (
    <div className="grid grid-cols-2 gap-6 h-full">
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-3">Component · Button</p>
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-dashed border-[#9b7bff]/50 p-4">
          {variants.map((v, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.12 }}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                className={`w-full text-center text-xs font-semibold py-2 transition-all duration-500 ${v.cls}`}
                style={{
                  borderRadius: hot === 1 ? 999 : 12,
                  padding: hot === 2 ? '12px 0' : undefined,
                }}
              >
                Continue
              </span>
              <span className="text-[9px] text-gray-500">
                {v.n} / {v.s}
              </span>
            </motion.div>
          ))}
        </div>
        <div className="mt-4 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2.5 font-mono text-[11px] text-gray-400">
          <span className="text-gray-600">// what Claude writes</span>
          <br />
          {'<Button variant="primary" />'}
        </div>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-3">Tokens · named for people and AI</p>
        <ul className="flex flex-col gap-2">
          {tokens.map((t, i) => (
            <li
              key={t.n}
              className={`flex items-center justify-between rounded-lg px-3 py-2.5 font-mono text-[11px] border transition-colors duration-300 ${
                hot === i ? 'border-[#c9a04a]/60 bg-[#c9a04a]/[0.07] text-gray-100' : 'border-white/[0.06] text-gray-400'
              }`}
            >
              <span>{t.n}</span>
              <span className="flex items-center gap-2">
                {t.sw && <span className="w-3 h-3 rounded-sm" style={{ background: t.sw }} />}
                {t.v}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-gray-500 mt-4 leading-relaxed">
          Clear names mean an AI-made screen uses the same parts as a hand-made one.
        </p>
      </div>
    </div>
  )
}

/* ---------- stage 5: ship and measure ---------- */

function ShipArt() {
  const A = 'M0,70 C40,66 80,64 120,62 C160,60 200,61 240,58 C280,56 320,57 360,55'
  const B = 'M0,70 C40,62 80,52 120,46 C160,40 200,36 240,31 C280,27 320,24 360,20'
  return (
    <div className="grid grid-cols-5 gap-6 h-full">
      <div className="col-span-2">
        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-3">Handoff checklist</p>
        <ul className="flex flex-col gap-2.5">
          {['States: default, loading, error, empty', 'Spacing and tokens annotated', 'Edge cases and long text', 'Live QA on real devices'].map((t, i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.3 }}
              className="flex items-start gap-2.5 text-[12px] text-gray-300"
            >
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.45 + i * 0.3, type: 'spring', stiffness: 400, damping: 18 }}
                className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center text-black shrink-0"
                style={{ background: GOLD }}
              >
                <Check className="w-2.5 h-2.5" />
              </motion.span>
              {t}
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="col-span-3 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500">A/B test · conversion</p>
          <span className="text-[10px] text-gray-600">Example data</span>
        </div>
        <div className="relative rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
          <svg viewBox="0 0 360 80" className="w-full h-32 overflow-visible">
            {[20, 40, 60].map((y) => (
              <line key={y} x1="0" x2="360" y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
            ))}
            <motion.path d={A} fill="none" stroke="rgba(222,219,200,0.45)" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease }} />
            <motion.path d={B} fill="none" stroke="#E2725B" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.2, ease }} />
          </svg>
          <div className="flex items-center gap-4 mt-2 text-[11px]">
            <span className="flex items-center gap-1.5 text-gray-400">
              <span className="w-3 h-0.5 bg-[#DEDBC8]/50" /> A · current page
            </span>
            <span className="flex items-center gap-1.5 text-gray-200">
              <span className="w-3 h-0.5 bg-[#E2725B]" /> B · new design
            </span>
          </div>
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.9 }}
            className="absolute top-3 right-3 rounded-full bg-[#E2725B] text-black text-[10px] font-semibold px-2.5 py-1"
          >
            B wins
          </motion.span>
        </div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.3 }}
          className="mt-4 flex items-center gap-2 text-[12px] text-gray-400"
        >
          <RotateCcw className="w-3.5 h-3.5" style={{ color: GOLD }} />
          The result becomes the next brief, and the loop starts again.
        </motion.p>
      </div>
    </div>
  )
}

const ARTS = [FrameArt, ExploreArt, PrototypeArt, SystemiseArt, ShipArt]

/* ---------- section ---------- */

export default function Process() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-25% 0px -25% 0px' })
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hold, setHold] = useState(false)
  const p = useMotionValue(0)
  const fill = useTransform(p, (v) => `${Math.min(100, ((i + v) / (STAGES.length - 1)) * 100)}%`)
  const s = STAGES[i]
  const Art = ARTS[i]

  // The film: advance through the stages while the section is on screen.
  useEffect(() => {
    if (!playing || !inView || hold) return
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      const v = p.get() + (t - last) / DUR
      last = t
      if (v >= 1) {
        p.set(0)
        setI((x) => (x + 1) % STAGES.length)
        return
      }
      p.set(v)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, inView, hold, i, p])

  const pick = (k: number) => {
    setPlaying(false)
    p.set(0)
    setI(k)
  }

  return (
    <section className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto" ref={ref}>
        <div className="text-center mb-14 md:mb-16 flex flex-col items-center gap-1">
          <WordsPullUpMultiStyle
            className="display-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl"
            segments={[
              { text: 'How the', className: 'text-primary' },
              { text: 'work', className: 'text-primary' },
              { text: 'gets made.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-500 text-xs sm:text-sm md:text-base mt-4 max-w-md">
            Five phases, AI in every one, not bolted on at the end. One designer accountable from prompt to production.
          </p>
        </div>

        {/* the timeline */}
        <div className="relative mb-8 md:mb-10">
          <div className="absolute left-[10%] right-[10%] top-[15px] h-px bg-white/10">
            <motion.div className="absolute inset-y-0 left-0" style={{ width: fill, background: GOLD }} />
          </div>
          <ol role="tablist" aria-label="Process stages" className="relative grid grid-cols-5">
            {STAGES.map((st, k) => {
              const done = k < i
              const on = k === i
              return (
                <li key={st.num} className="flex justify-center">
                  <button
                    role="tab"
                    aria-selected={on}
                    onClick={() => pick(k)}
                    className="group flex flex-col items-center gap-3 px-2"
                  >
                    <span
                      className={`relative w-[31px] h-[31px] rounded-full border flex items-center justify-center font-mono text-[10px] transition-colors duration-300 ${
                        on
                          ? 'bg-[#c9a04a] border-[#c9a04a] text-black'
                          : done
                            ? 'bg-black border-[#c9a04a] text-[#c9a04a]'
                            : 'bg-black border-white/20 text-gray-500 group-hover:border-white/50'
                      }`}
                    >
                      {on && <span className="absolute inset-0 rounded-full animate-ping bg-[#c9a04a]/30" />}
                      {st.num}
                    </span>
                    <span className={`text-sm md:text-base transition-colors ${on ? 'text-primary' : 'text-gray-500 group-hover:text-gray-300'}`}>
                      {st.title}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-gray-600 -mt-2">{st.when}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        {/* the workbench */}
        <div
          className="relative bg-[#0d0d0d] border border-white/[0.06] rounded-2xl md:rounded-[2rem] overflow-hidden"
          onPointerEnter={() => setHold(true)}
          onPointerLeave={() => setHold(false)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={s.num}
              role="tabpanel"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease }}
              className="grid lg:grid-cols-12"
            >
              <div className="lg:col-span-5 p-7 sm:p-10 md:p-12 lg:border-r border-white/[0.07] flex flex-col">
                <p className={label}>
                  Stage {s.num} · {s.when}
                </p>
                <h3 className="display-heading text-primary text-4xl md:text-5xl mt-3">{s.title}</h3>
                <p className="text-gray-400 text-sm md:text-base leading-relaxed mt-4">{s.desc}</p>

                <div className="mt-8 flex flex-col gap-3">
                  <div className="rounded-xl border border-white/[0.07] p-4">
                    <p className="text-[11px] uppercase tracking-[0.22em] mb-1.5" style={{ color: GOLD }}>
                      Me
                    </p>
                    <p className="text-gray-200 text-sm leading-snug">{s.me}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] p-4 bg-white/[0.02]">
                    <p className="text-[11px] uppercase tracking-[0.22em] mb-1.5 text-[#E2725B]">AI</p>
                    <p className="text-gray-300 text-sm leading-snug">{s.ai}</p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-2 text-xs">
                  {s.input.map((x) => (
                    <span key={x} className="rounded-full border border-white/10 px-2.5 py-1 text-gray-400">
                      {x}
                    </span>
                  ))}
                  <ArrowRight className="w-3.5 h-3.5 text-gray-600" />
                  <span className="rounded-full px-2.5 py-1 text-black font-medium" style={{ background: '#DEDBC8' }}>
                    {s.output}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 p-7 sm:p-10 md:p-12 border-t lg:border-t-0 border-white/[0.07] flex flex-col min-h-[460px]">
                <div className="flex items-center justify-between mb-6">
                  <p className={label}>What comes out</p>
                  <span className="text-[10px] text-gray-600">Example</span>
                </div>
                <div
                  className="relative flex-1 rounded-xl p-5 md:p-6"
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
          </AnimatePresence>

          <div className="flex items-center justify-between gap-4 px-7 sm:px-10 md:px-12 py-4 border-t border-white/[0.07]">
            <button
              onClick={() => {
                if (!playing) p.set(0)
                setPlaying((v) => !v)
              }}
              className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-primary transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? (hold ? 'Paused while you look' : 'Playing') : 'Play the process'}
            </button>
            <button
              onClick={() => pick((i + 1) % STAGES.length)}
              className="group inline-flex items-center gap-2 text-sm text-gray-300 hover:text-primary transition-colors"
            >
              Next: {STAGES[(i + 1) % STAGES.length].title}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
