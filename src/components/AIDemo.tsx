import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, RefreshCw, Sparkles, X, AlertTriangle } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'

/* ---------- a tiny, deterministic "model" ---------- */

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const OCCASIONS = [
  { words: ['birthday', 'bday', 'turning'], heads: ['Another lap around the sun', 'Happy birthday, legend', 'Cake first, questions later', 'Older. Wiser. Same chaos.'] },
  { words: ['thank', 'grateful'], heads: ['You made it easier', 'Thank you, truly', 'Owe you one (or ten)', 'Grateful for you'] },
  { words: ['wedding', 'married', 'engage'], heads: ['Two hearts, one playlist', 'Happily ever after starts now', 'Cheers to forever', 'I do, you do, we do'] },
  { words: ['baby', 'born', 'newborn'], heads: ['Tiny human, huge love', 'Welcome to the world', 'Small feet, big news'] },
  { words: ['christmas', 'holiday', 'new year', 'xmas', 'season'], heads: ['Merry everything', 'Warm wishes, cold hands', 'Here’s to the new year', 'Joy, delivered'] },
  { words: ['sorry', 'apolog'], heads: ['I messed up. Sorry.', 'Can we start over?', 'Sorry, truly'] },
  { words: ['grad', 'degree'], heads: ['You did the thing', 'Caps off to you', 'Next stop: everywhere'] },
]
const ANY = ['Thinking of you', 'Just because', 'Sending good things', 'You, me, a card']
const FUNNY = ['Legally required to send this', 'Proof I remembered', 'Card. Feelings. Done.', 'This counts as a hug']

type Tone = 'warmer' | 'funnier' | 'simpler' | 'festive'
const PALETTES = {
  warm: [
    { bg: '#F4D9C6', ink: '#3a1f14', accent: '#E2725B' },
    { bg: '#FBE7A1', ink: '#2a2412', accent: '#E2725B' },
    { bg: '#E9C7B6', ink: '#2b1a12', accent: '#9C3D27' },
  ],
  cool: [
    { bg: '#D7E3EA', ink: '#102330', accent: '#3E6C8A' },
    { bg: '#1F2A44', ink: '#F3E9D2', accent: '#E8B04B' },
    { bg: '#DDE7D5', ink: '#1e2a1a', accent: '#5E7F4F' },
  ],
  bold: [
    { bg: '#141414', ink: '#F3E9D2', accent: '#E2725B' },
    { bg: '#E2725B', ink: '#1b0f0a', accent: '#FBE7A1' },
    { bg: '#5B3FE0', ink: '#ffffff', accent: '#FFD84D' },
  ],
}
const STYLES = ['type', 'arch', 'confetti', 'sun', 'stripe'] as const
type Style = (typeof STYLES)[number]

interface Spec {
  id: string
  head: string
  style: Style
  bg: string
  ink: string
  accent: string
  serif: boolean
  bits: number
  seed: number
}

function makeSpecs(prompt: string, round: number, tones: Tone[], slot?: number, salt = 999): Spec[] {
  const lower = prompt.toLowerCase()
  const occ = OCCASIONS.find((o) => o.words.some((w) => lower.includes(w)))
  let heads = occ ? occ.heads : ANY
  if (tones.includes('funnier')) heads = [...FUNNY, ...heads.slice(0, 1)]
  const pool = tones.includes('warmer')
    ? PALETTES.warm
    : [...PALETTES.warm, ...PALETTES.cool, ...PALETTES.bold]
  const base = Math.floor(rng(hash(prompt) + round * 13)() * heads.length)
  return [0, 1, 2].map((i) => {
    const r = rng(hash(prompt) + round * 101 + i * 7 + (slot === i ? salt : 0))
    const pal = pool[Math.floor(r() * pool.length)]
    let style = STYLES[(Math.floor(r() * STYLES.length) + i) % STYLES.length]
    if (tones.includes('simpler')) style = i % 2 ? 'type' : 'arch'
    return {
      id: `${round}-${i}-${slot ?? ''}-${Math.round(r() * 1e6)}`,
      head: slot === i ? heads[Math.floor(r() * heads.length)] : heads[(base + i) % heads.length],
      style,
      ...pal,
      serif: r() > 0.35,
      bits: tones.includes('festive') ? 26 : tones.includes('simpler') ? 0 : 10,
      seed: Math.floor(r() * 1e6),
    }
  })
}

/* ---------- card art ---------- */

function CardArt({ s }: { s: Spec }) {
  const r = useMemo(() => rng(s.seed), [s.seed])
  const bits = useMemo(
    () =>
      Array.from({ length: s.style === 'confetti' ? s.bits + 14 : s.bits }, () => ({
        x: r() * 100,
        y: r() * 100,
        rot: r() * 180,
        w: 4 + r() * 8,
        round: r() > 0.5,
      })),
    [r, s.bits, s.style],
  )
  const font = s.serif ? 'font-serif italic' : 'font-bold tracking-tight'
  return (
    <div
      className="relative w-full aspect-[5/7] rounded-[6px] overflow-hidden shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6)]"
      style={{ background: s.bg, color: s.ink, containerType: 'inline-size' }}
    >
      {bits.map((b, i) => (
        <span
          key={i}
          className="absolute"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: b.w,
            height: b.round ? b.w : b.w * 1.6,
            borderRadius: b.round ? 999 : 1,
            background: i % 2 ? s.accent : s.ink,
            opacity: 0.55,
            transform: `rotate(${b.rot}deg)`,
          }}
        />
      ))}
      {s.style === 'arch' && (
        <div
          className="absolute left-[18%] right-[18%] top-[14%] h-[46%] rounded-t-full"
          style={{ background: s.accent }}
        />
      )}
      {s.style === 'sun' && (
        <svg viewBox="0 0 100 100" className="absolute left-[15%] top-[10%] w-[70%]">
          {Array.from({ length: 16 }).map((_, i) => (
            <rect key={i} x="49" y="2" width="2" height="14" fill={s.accent} transform={`rotate(${i * 22.5} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="24" fill={s.accent} />
        </svg>
      )}
      {s.style === 'stripe' && (
        <div
          className="absolute inset-x-[-20%] top-[22%] h-[26%] rotate-[-12deg]"
          style={{
            background: `repeating-linear-gradient(90deg, ${s.accent} 0 10px, transparent 10px 20px)`,
          }}
        />
      )}
      <p
        className={`absolute left-[9%] right-[9%] ${
          s.style === 'type' ? 'top-[9%] leading-[1]' : 'bottom-[10%] leading-[1.05]'
        } ${font}`}
        style={{ fontSize: s.style === 'type' ? '15cqw' : '12cqw' }}
      >
        {s.head}
      </p>
    </div>
  )
}

/* ---------- the flow ---------- */

type Phase = 'idle' | 'generating' | 'results'
const STEPS = ['Reading your idea', 'Choosing a mood and palette', 'Setting the words', 'Making 3 options']
const STARTERS = ['Birthday card for my sister who loves plants', 'Thank-you card for my team', 'Wedding card for two coffee nerds']
const TONES: { key: Tone; label: string }[] = [
  { key: 'warmer', label: 'Warmer' },
  { key: 'funnier', label: 'Funnier' },
  { key: 'simpler', label: 'Simpler' },
  { key: 'festive', label: 'More festive' },
]

const NOTES = [
  { t: 'No blank page', d: 'Starter ideas remove the hardest moment: the first word.' },
  { t: 'An honest wait', d: 'Real progress steps and a Cancel button, never a silent spinner.' },
  { t: 'Compare, then choose', d: 'Three options side by side. More would slow the decision.' },
  { t: 'Recover without blame', d: 'If one result misses, keep the good ones and retry just that one. Refine with taps, not prompts.' },
]

export default function AIDemo() {
  const [prompt, setPrompt] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [step, setStep] = useState(0)
  const [round, setRound] = useState(0)
  const [tones, setTones] = useState<Tone[]>([])
  const [specs, setSpecs] = useState<Spec[]>([])
  const [failed, setFailed] = useState<number | null>(null)
  const [retrying, setRetrying] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [simulateMiss, setSimulateMiss] = useState(true)
  const [done, setDone] = useState(false)
  const timers = useRef<number[]>([])

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])

  const run = (nextTones: Tone[] = tones) => {
    const p = prompt.trim() || STARTERS[0]
    if (!prompt.trim()) setPrompt(p)
    clear()
    setPhase('generating')
    setStep(0)
    setPicked(null)
    setDone(false)
    STEPS.forEach((_, i) =>
      timers.current.push(window.setTimeout(() => setStep(i), i * 620)),
    )
    timers.current.push(
      window.setTimeout(() => {
        const nr = round + 1
        setRound(nr)
        setSpecs(makeSpecs(p, nr, nextTones))
        setFailed(simulateMiss && nr === 1 ? 1 : null)
        setPhase('results')
      }, STEPS.length * 620 + 200),
    )
  }

  const cancel = () => {
    clear()
    setPhase(specs.length ? 'results' : 'idle')
  }

  const retryOne = (i: number) => {
    setRetrying(i)
    timers.current.push(
      window.setTimeout(() => {
        setSpecs((prev) => {
          const taken = prev.filter((_, j) => j !== i).map((s) => s.head)
          let fresh = makeSpecs(prompt, round, tones, i)[i]
          for (let salt = 1000; taken.includes(fresh.head) && salt < 1020; salt++) {
            fresh = makeSpecs(prompt, round, tones, i, salt)[i]
          }
          return prev.map((s, j) => (j === i ? fresh : s))
        })
        setFailed(null)
        setRetrying(null)
      }, 1100),
    )
  }

  const refine = (t: Tone) => {
    const next = tones.includes(t) ? tones.filter((x) => x !== t) : [...tones, t]
    setTones(next)
    run(next)
  }

  const activeNote = phase === 'idle' ? 0 : phase === 'generating' ? 1 : failed !== null || round > 1 ? 3 : 2

  return (
    <section id="ai-demo" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14 md:mb-20 flex flex-col items-center gap-1">
          <p className="text-primary/60 text-[11px] uppercase tracking-[0.25em] mb-4">
            Live prototype · try it
          </p>
          <WordsPullUpMultiStyle
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
            segments={[
              { text: 'Designing for', className: 'text-primary' },
              { text: 'the wait,', className: 'italic font-serif text-primary' },
              { text: 'the choice and the miss.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-5 max-w-xl">
            A working AI card-maker flow I prototyped with Claude. Type an idea,
            watch it generate, compare three results, and fix one that misses.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* phone */}
          <div className="lg:col-span-6 xl:col-span-5 flex justify-center">
            <div className="w-full max-w-[390px] sm:rounded-[3rem] sm:border-[10px] sm:border-[#1d1d1d] sm:shadow-[0_40px_80px_-30px_rgba(226,114,91,0.35)] bg-[#F7F3EA] text-[#1c1a15] overflow-hidden rounded-3xl">
              <div className="hidden sm:flex justify-center pt-2.5">
                <div className="w-24 h-6 rounded-full bg-black" />
              </div>
              <div className="h-[640px] overflow-y-auto px-5 pt-4 pb-6 [scrollbar-width:none]">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[28px] font-bold tracking-tight">New card</p>
                  <span className="w-9 h-9 rounded-full bg-[#1c1a15] text-[#F7F3EA] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                </div>

                <label htmlFor="ai-prompt" className="text-xs font-bold uppercase tracking-wider text-black/50">
                  Who is it for, and what's the moment?
                </label>
                <textarea
                  id="ai-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={2}
                  placeholder="e.g. Birthday card for my sister who loves plants"
                  className="mt-2 w-full resize-none rounded-2xl bg-white border border-black/10 px-4 py-3 text-[15px] outline-none focus:border-[#E2725B] focus:ring-4 focus:ring-[#E2725B]/15"
                />
                {phase === 'idle' && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        onClick={() => setPrompt(s)}
                        className="text-[12px] rounded-full bg-black/5 hover:bg-black/10 px-3 py-1.5 text-left transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {phase !== 'generating' && (
                  <button
                    onClick={() => run()}
                    className="mt-4 w-full rounded-2xl bg-[#1c1a15] text-[#F7F3EA] py-3.5 font-bold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  >
                    <Sparkles className="w-4 h-4" />
                    {specs.length ? 'Make 3 new ones' : 'Make my card'}
                  </button>
                )}

                <AnimatePresence mode="wait">
                  {phase === 'generating' && (
                    <motion.div
                      key="gen"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-5"
                      aria-live="polite"
                    >
                      <div className="grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="aspect-[5/7] rounded-[6px] bg-black/[0.06] overflow-hidden relative">
                            <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 h-1.5 rounded-full bg-black/10 overflow-hidden">
                        <motion.div
                          className="h-full bg-[#E2725B]"
                          animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                      <ul className="mt-3 space-y-1.5">
                        {STEPS.map((s, i) => (
                          <li key={s} className={`text-[13px] flex items-center gap-2 ${i <= step ? 'text-black' : 'text-black/30'}`}>
                            {i < step ? <Check className="w-3.5 h-3.5 text-[#5E7F4F]" /> : <span className={`w-3.5 h-3.5 rounded-full border ${i === step ? 'border-[#E2725B] animate-pulse' : 'border-black/20'}`} />}
                            {s}
                          </li>
                        ))}
                      </ul>
                      <button onClick={cancel} className="mt-4 text-[13px] underline underline-offset-4 text-black/60">
                        Cancel
                      </button>
                    </motion.div>
                  )}

                  {phase === 'results' && (
                    <motion.div key={`res-${round}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-black/50 mb-2">
                        Pick one{round > 1 ? ` · round ${round}` : ''}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {specs.map((s, i) =>
                          failed === i ? (
                            <div key={s.id} className="aspect-[5/7] rounded-[6px] border-2 border-dashed border-[#E2725B]/50 bg-[#E2725B]/5 flex flex-col items-center justify-center text-center p-2 gap-2">
                              {retrying === i ? (
                                <RefreshCw className="w-5 h-5 text-[#E2725B] animate-spin" />
                              ) : (
                                <>
                                  <AlertTriangle className="w-4 h-4 text-[#E2725B]" />
                                  <p className="text-[11px] leading-tight">This one came out blurry.</p>
                                  <button onClick={() => retryOne(i)} className="text-[11px] font-bold rounded-full bg-[#1c1a15] text-white px-2.5 py-1">
                                    Try again
                                  </button>
                                </>
                              )}
                            </div>
                          ) : (
                            <motion.button
                              key={s.id}
                              initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                              animate={{ opacity: 1, scale: 1, rotate: 0 }}
                              transition={{ delay: i * 0.12, type: 'spring', stiffness: 260, damping: 20 }}
                              whileHover={{ y: -4, rotate: i === 1 ? 0 : i === 0 ? -1.5 : 1.5 }}
                              onClick={() => setPicked(i)}
                              aria-pressed={picked === i}
                              aria-label={`Option ${i + 1}: ${s.head}`}
                              className={`relative rounded-[8px] p-0.5 transition-shadow ${picked === i ? 'ring-2 ring-[#E2725B] ring-offset-2 ring-offset-[#F7F3EA]' : ''}`}
                            >
                              <CardArt s={s} />
                              {picked === i && (
                                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#E2725B] text-white flex items-center justify-center">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </motion.button>
                          ),
                        )}
                      </div>

                      <p className="text-xs font-bold uppercase tracking-wider text-black/50 mt-5 mb-2">Not quite? Nudge it</p>
                      <div className="flex flex-wrap gap-2">
                        {TONES.map((t) => (
                          <button
                            key={t.key}
                            onClick={() => refine(t.key)}
                            aria-pressed={tones.includes(t.key)}
                            className={`text-[12px] rounded-full px-3 py-1.5 border transition-colors ${tones.includes(t.key) ? 'bg-[#1c1a15] text-white border-[#1c1a15]' : 'border-black/15 hover:bg-black/5'}`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      <button
                        disabled={picked === null}
                        onClick={() => setDone(true)}
                        className="mt-5 w-full rounded-2xl bg-[#E2725B] text-white py-3.5 font-bold text-[15px] disabled:opacity-35 transition-opacity"
                      >
                        {picked === null ? 'Pick a design to continue' : 'Use this design'}
                      </button>
                      <AnimatePresence>
                        {done && (
                          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 text-[13px] text-center text-black/70">
                            Nice pick. Next: write the message inside.
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* design notes */}
          <div className="lg:col-span-6 xl:col-span-7">
            <p className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-6">Design notes · follow along</p>
            <ol className="space-y-3">
              {NOTES.map((n, i) => (
                <li
                  key={n.t}
                  className={`rounded-2xl border p-5 md:p-6 transition-all duration-500 ${
                    activeNote === i ? 'border-[#E2725B]/60 bg-[#E2725B]/[0.07]' : 'border-white/10 bg-white/[0.02] opacity-60'
                  }`}
                >
                  <div className="flex gap-4">
                    <span className="font-serif italic text-3xl text-primary/70 leading-none w-8">{i + 1}</span>
                    <div>
                      <p className="text-primary text-lg font-medium">{n.t}</p>
                      <p className="text-gray-400 text-sm mt-1 leading-relaxed">{n.d}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <label className="mt-6 inline-flex items-center gap-3 text-sm text-gray-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={simulateMiss}
                onChange={(e) => setSimulateMiss(e.target.checked)}
                className="w-4 h-4 accent-[#E2725B]"
              />
              Show what happens when the AI misses
            </label>
            {phase !== 'idle' && (
              <button
                onClick={() => {
                  clear()
                  setPhase('idle')
                  setSpecs([])
                  setRound(0)
                  setTones([])
                  setPrompt('')
                }}
                className="ml-6 text-sm text-gray-500 hover:text-primary inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Start over
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
