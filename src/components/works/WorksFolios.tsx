import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, X } from 'lucide-react'
import { PROJECTS, Project } from '../../data/projects'
import { ProjectModal } from '../Works'
import ConceptTag from './ConceptTag'
import WaxSeal from './WaxSeal'

/*
 * Concept 1: sealed folios.
 * Each project is a sealed letter on a leather desk. Pick one: it comes to you,
 * the seal breaks, the flap opens, the letter rises and unrolls into the case study.
 */

const INK = '#2b1a0e'
const RED = '#8e1b15'
const SPOT = [
  { x: -390, y: -150, r: -5 },
  { x: 0, y: -175, r: 2.5 },
  { x: 390, y: -140, r: -2 },
  { x: -200, y: 135, r: 4 },
  { x: 215, y: 145, r: -3.5 },
]
const roman = ['I', 'II', 'III', 'IV', 'V']

/* ---------- the envelope, drawn from its back (flap side) ---------- */

function Envelope({
  project,
  index,
  w,
  h,
  stage = 0,
  withLetter = false,
}: {
  project: Project
  index: number
  w: number
  h: number
  stage?: number
  withLetter?: boolean
}) {
  const flapOpen = stage >= 2
  const fs = w / 320

  return (
    <div className="relative" style={{ width: w, height: h }}>
      {/* inside wall */}
      <div className="absolute inset-0 rounded-[3px]" style={{ background: 'linear-gradient(#bda57a, #cdb88f)' }} />

      {/* the letter inside */}
      {withLetter && (
        <motion.div
          className="parchment absolute rounded-[2px] overflow-hidden"
          style={{ left: w * 0.05, width: w * 0.9, top: h * 0.05, height: h * 0.9, zIndex: 2, boxShadow: '0 -2px 10px rgba(60,35,10,0.25)' }}
          initial={false}
          animate={{ y: stage >= 3 ? -h * 0.74 : 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="relative z-[1] flex flex-col items-center pt-[7%]">
            <p style={{ fontFamily: "'IM Fell English SC', serif", color: RED, fontSize: 13 * fs, letterSpacing: '0.2em' }}>
              Folio {roman[index]}
            </p>
            <p style={{ fontFamily: "'Pinyon Script', cursive", color: INK, fontSize: 30 * fs, lineHeight: 1.2 }}>{project.title}</p>
          </div>
        </motion.div>
      )}

      {/* pocket: side and bottom flaps */}
      <div className="absolute inset-0" style={{ zIndex: 3, filter: 'drop-shadow(0 0 2px rgba(70,42,12,0.35))' }}>
        <div className="parchment absolute inset-0" style={{ clipPath: 'polygon(0 0, 52% 50%, 0 100%)' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(255,250,235,0.18), rgba(90,58,20,0.2))' }} />
        </div>
        <div className="parchment absolute inset-0" style={{ clipPath: 'polygon(100% 0, 48% 50%, 100% 100%)' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(270deg, rgba(255,250,235,0.1), rgba(90,58,20,0.24))' }} />
        </div>
      </div>
      <div className="absolute inset-0" style={{ zIndex: 3, filter: 'drop-shadow(0 -2px 2.5px rgba(70,42,12,0.42))' }}>
        <div className="parchment absolute inset-0 rounded-b-[3px]" style={{ clipPath: 'polygon(0 100%, 0 97%, 50% 44%, 100% 97%, 100% 100%)' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(90,58,20,0.08), rgba(255,250,235,0.16) 60%, rgba(90,58,20,0.1))' }} />
        </div>
      </div>

      {/* handwritten label on the bottom flap */}
      <div className="absolute left-0 right-0 flex flex-col items-center" style={{ zIndex: 4, bottom: h * 0.06 }}>
        <p style={{ fontFamily: "'Pinyon Script', cursive", color: INK, fontSize: 26 * fs, lineHeight: 1.05, opacity: 0.9 }}>
          {project.title}
        </p>
        <p
          style={{
            fontFamily: "'IM Fell English SC', serif",
            color: '#5b4126',
            fontSize: 11 * fs,
            letterSpacing: '0.22em',
            marginTop: 4 * fs,
          }}
        >
          No. {roman[index]} · {project.year}
        </p>
      </div>

      {/* top flap, hinged on the top edge */}
      <motion.div
        className="absolute inset-0"
        style={{ zIndex: flapOpen ? 1 : 5, transformOrigin: '50% 0%', transformStyle: 'preserve-3d', transformPerspective: 900 }}
        initial={false}
        animate={{ rotateX: flapOpen ? 180 : 0 }}
        transition={{ duration: 0.75, ease: [0.45, 0, 0.2, 1] }}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', filter: 'drop-shadow(0 3px 3.5px rgba(60,35,10,0.5))' }}>
          <div className="parchment absolute inset-0 rounded-t-[3px]" style={{ clipPath: 'polygon(0 0, 100% 0, 50% 52%)' }}>
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(255,250,235,0.22), rgba(90,58,20,0.12) 50%)' }} />
          </div>
        </div>
        {/* inside of the flap: a printed liner */}
        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateX(180deg)',
            clipPath: 'polygon(0 100%, 100% 100%, 50% 48%)',
            background:
              'repeating-linear-gradient(45deg, #6d1712 0 6px, #7d1d16 6px 12px), linear-gradient(#6d1712, #4a0d0a)',
            backgroundBlendMode: 'multiply',
          }}
        />
      </motion.div>

      {/* wax seal on the flap tip */}
      <div
        className="absolute"
        style={{ zIndex: 6, left: w / 2, top: h * 0.49, transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}
      >
        <WaxSeal letter={project.title[0]} size={w * 0.17} seed={index * 1.9 + 0.4} broken={stage >= 1} />
      </div>
    </div>
  )
}

/* ---------- the unrolled letter with the case study ---------- */

function Folio({ project, index, onClose, onCase }: { project: Project; index: number; onClose: () => void; onCase: () => void }) {
  const view = useRef<HTMLDivElement>(null)
  const auto = useRef(true)

  useEffect(() => {
    const el = view.current
    if (!el) return
    let raf = 0
    let last = 0
    const start = performance.now() + 1500
    const tick = (t: number) => {
      if (last && auto.current && t > start) {
        el.scrollTop += (t - last) * 0.045
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) auto.current = false
      }
      last = t
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const roller = (
    <div
      className="absolute left-[-26px] right-[-26px] h-[26px] rounded-full"
      style={{
        background: 'linear-gradient(#2a1608, #6b3f1c 30%, #9a6232 45%, #4a2a10 70%, #1c0e05)',
        boxShadow: '0 6px 14px rgba(0,0,0,0.6)',
      }}
    >
      {[0, 1].map((s) => (
        <span
          key={s}
          className="absolute top-[-4px] w-[22px] h-[34px] rounded-[6px]"
          style={{
            [s ? 'right' : 'left']: -10,
            background: 'linear-gradient(#5c4210, #e2c26f 35%, #fff1b8 48%, #b48a2c 65%, #4d360b)',
          }}
        />
      ))}
    </div>
  )

  return (
    <div className="relative w-[min(1180px,92vw)] h-[min(82vh,820px)]">
      <div className="absolute top-[-13px] left-0 right-0 z-20">{roller}</div>
      <motion.div
        className="parchment absolute inset-0 overflow-hidden"
        style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.6), inset 0 0 60px rgba(110,70,20,0.35)' }}
        initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
      >
        <div className="relative z-[1] h-full grid grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-10 p-10 pt-12">
          <div className="flex flex-col min-h-0 overflow-y-auto pr-2 [scrollbar-width:thin]" style={{ color: INK }}>
            <p style={{ fontFamily: "'IM Fell English SC', serif", color: RED, letterSpacing: '0.25em', fontSize: 13 }}>
              Folio {roman[index]} · {project.year}
            </p>
            <h3 style={{ fontFamily: "'Pinyon Script', cursive", fontSize: 64, lineHeight: 1.05, marginTop: 10 }}>{project.title}</h3>
            <p style={{ fontFamily: "'IM Fell English', serif", fontStyle: 'italic', fontSize: 17, color: '#5b4126', marginTop: 6 }}>
              {project.category}
            </p>
            <div className="my-6 h-px w-24" style={{ background: RED, opacity: 0.7 }} />
            <p style={{ fontFamily: "'IM Fell English SC', serif", letterSpacing: '0.2em', fontSize: 12, color: '#6b4c2c' }}>The brief</p>
            <p style={{ fontFamily: "'Libre Caslon Text', serif", fontSize: 15.5, lineHeight: 1.7, marginTop: 8 }}>{project.brief}</p>
            <p style={{ fontFamily: "'IM Fell English SC', serif", letterSpacing: '0.2em', fontSize: 12, color: '#6b4c2c', marginTop: 26 }}>
              What I designed
            </p>
            <ul className="mt-2 space-y-1.5">
              {project.designed.map((d) => (
                <li key={d} className="flex gap-3" style={{ fontFamily: "'Libre Caslon Text', serif", fontSize: 15 }}>
                  <span style={{ color: RED, fontFamily: "'IM Fell English', serif" }}>❧</span>
                  {d}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8 flex flex-wrap gap-3">
              <button
                onClick={onCase}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-colors"
                style={{ background: INK, color: '#efe4c8', fontFamily: "'IM Fell English', serif" }}
              >
                Open the full case study <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="rounded-full px-4 py-2 text-sm border transition-colors hover:bg-black/5"
                style={{ borderColor: 'rgba(43,26,14,0.35)', color: INK, fontFamily: "'IM Fell English', serif" }}
              >
                Back to the desk
              </button>
            </div>
          </div>

          {/* the design, tipped in like an old print */}
          <div className="relative min-h-0 p-3" style={{ background: 'rgba(60,35,12,0.08)' }}>
            <div
              ref={view}
              onWheel={() => (auto.current = false)}
              onPointerDown={() => (auto.current = false)}
              className="h-full overflow-y-auto [scrollbar-width:thin]"
              style={{ boxShadow: '0 2px 10px rgba(50,28,8,0.35)' }}
            >
              <img src={project.full} alt={`${project.title}: full page design`} className="w-full block" />
            </div>
            {[
              'left-0 top-0',
              'right-0 top-0 rotate-90',
              'right-0 bottom-0 rotate-180',
              'left-0 bottom-0 -rotate-90',
            ].map((c) => (
              <span
                key={c}
                className={`absolute ${c} w-9 h-9 pointer-events-none`}
                style={{ background: 'linear-gradient(135deg, #2b1a0e 0 50%, transparent 50%)', opacity: 0.85 }}
              />
            ))}
          </div>
        </div>
      </motion.div>
      <motion.div
        className="absolute left-0 right-0 z-20"
        initial={{ top: -13 }}
        animate={{ top: 'calc(100% - 13px)' }}
        transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
      >
        {roller}
      </motion.div>
    </div>
  )
}

/* ---------- section ---------- */

export default function WorksFolios() {
  const [sel, setSel] = useState<number | null>(null)
  const [stage, setStage] = useState(0)
  const [caseOpen, setCaseOpen] = useState<Project | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 40) / 1240))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // The opening sequence: arrive, break the seal, open the flap, lift the letter, unroll.
  useEffect(() => {
    if (sel === null) return
    setStage(0)
    const t = [
      setTimeout(() => setStage(1), 850),
      setTimeout(() => setStage(2), 1350),
      setTimeout(() => setStage(3), 2050),
      setTimeout(() => setStage(4), 2950),
    ]
    return () => t.forEach(clearTimeout)
  }, [sel])

  const close = () => setSel(null)

  useEffect(() => {
    if (sel === null) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !caseOpen && close()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [sel, caseOpen])

  const p = sel !== null ? PROJECTS[sel] : null

  return (
    <section id="works-folios" className="relative desk-wood overflow-hidden border-t border-white/5">
      <div className="noise-overlay absolute inset-0 opacity-[0.1] mix-blend-overlay pointer-events-none" />
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-6 pt-24 md:pt-28">
        <div className="flex flex-col items-start gap-5">
          <ConceptTag n={1} name="Sealed folios" />
          <div className="flex flex-wrap items-end justify-between gap-6 w-full">
            <h2 className="text-primary text-4xl md:text-6xl font-normal tracking-tight">
              Sealed and <span className="italic font-serif">delivered.</span>
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-sm">
              Each project is a letter on my desk. Pick one and break the seal to read it.
            </p>
          </div>
        </div>
      </div>

      <div className="relative h-[760px] flex items-center justify-center">
        {/* leather blotter */}
        <div style={{ transform: `scale(${scale})` }} className="relative w-[1240px] h-[680px]">
          <div
            className="absolute inset-[30px] rounded-[18px]"
            style={{
              background: 'radial-gradient(80% 70% at 35% 30%, #3a1511, #220a08 70%)',
              boxShadow: '0 40px 80px rgba(0,0,0,0.65), inset 0 0 70px rgba(0,0,0,0.55)',
            }}
          >
            <div className="absolute inset-[12px] rounded-[12px] border border-dashed border-[#b8914a]/35" />
            <div className="absolute inset-[22px] rounded-[8px] border border-[#b8914a]/20" />
          </div>

          {PROJECTS.map((proj, i) => {
            const s = SPOT[i]
            const hidden = sel === i
            return (
              <motion.button
                key={proj.id}
                layoutId={`env-${proj.id}`}
                onClick={() => setSel(i)}
                aria-label={`Open the ${proj.title} letter`}
                className="absolute left-1/2 top-1/2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                style={{
                  x: s.x - 160,
                  y: s.y - 107,
                  rotate: s.r,
                  visibility: hidden ? 'hidden' : 'visible',
                  filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.55))',
                }}
                whileHover={{ y: s.y - 119, rotate: s.r * 0.4, scale: 1.04 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              >
                <Envelope project={proj} index={i} w={320} h={214} />
              </motion.button>
            )
          })}
        </div>
      </div>

      <AnimatePresence>
        {p && sel !== null && (
          <motion.div
            key="folio-overlay"
            className="fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${p.title} letter`}
          >
            <div
              className="absolute inset-0"
              onClick={close}
              style={{ background: 'radial-gradient(60% 60% at 50% 45%, rgba(60,30,10,0.75), rgba(0,0,0,0.94))', backdropFilter: 'blur(6px)' }}
            />
            <button
              onClick={close}
              aria-label="Close"
              className="absolute top-5 right-5 z-30 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-primary"
            >
              <X className="w-4 h-4" />
            </button>

            <motion.div
              layoutId={`env-${p.id}`}
              className="relative z-10"
              style={{ filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))' }}
              initial={{ rotate: SPOT[sel].r }}
              animate={stage >= 4 ? { rotate: 0, y: 260, opacity: 0, scale: 0.9 } : { rotate: 0, y: 60, opacity: 1, scale: 1 }}
              transition={{ duration: stage >= 4 ? 0.6 : 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <Envelope project={p} index={sel} w={540} h={361} stage={stage} withLetter />
            </motion.div>

            {stage >= 4 && (
              <motion.div
                className="absolute z-20"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <Folio project={p} index={sel} onClose={close} onCase={() => setCaseOpen(p)} />
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <ProjectModal project={caseOpen} onClose={() => setCaseOpen(null)} />
    </section>
  )
}
