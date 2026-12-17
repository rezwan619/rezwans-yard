import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { PROJECTS, Project } from '../../data/projects'
import { WORK_NOTES } from '../../data/workNotes'
import { ProjectModal } from '../Works'
import ConceptTag from './ConceptTag'

/*
 * Concept 2: the blueprint lens.
 * Each full page design sits in a browser frame. Under the lens the page turns
 * into a technical drawing, and numbered notes explain the design decisions.
 */

const R = 128 // lens radius in px
const blue = (p: Project) => p.full.replace('-full.', '-blue.')
const pad = (n: number) => String(n).padStart(2, '0')

export default function WorksLens() {
  const [idx, setIdx] = useState(0)
  const [note, setNote] = useState<number | null>(null)
  const [open, setOpen] = useState<Project | null>(null)
  const project = PROJECTS[idx]
  const notes = WORK_NOTES[project.id] ?? []

  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const scanLayer = useRef<HTMLImageElement>(null)
  const scanLine = useRef<HTMLDivElement>(null)

  // Lens position in content px. The view position is the content position minus the scroll.
  const lens = useRef({ x: 0, y: 0, vx: 0, vy: 0, on: false, pinned: false })
  const noteRef = useRef<number | null>(null)
  const notesRef = useRef(notes)
  notesRef.current = notes

  const paint = useCallback(() => {
    const s = scroller.current
    const c = content.current
    const r = ring.current
    if (!s || !c || !r) return
    const L = lens.current
    c.style.setProperty('--lx', `${L.x}px`)
    c.style.setProperty('--ly', `${L.y}px`)
    c.style.setProperty('--lo', L.on ? '1' : '0')
    r.style.transform = `translate3d(${L.x - R}px, ${L.y - s.scrollTop - R}px, 0)`
    r.style.opacity = L.on ? '1' : '0'

    // Nearest note inside the lens becomes the active note.
    const w = c.offsetWidth
    const h = c.offsetHeight
    let best: number | null = null
    let bd = R * 0.9
    notesRef.current.forEach((n, i) => {
      const d = Math.hypot(n.x * w - L.x, n.y * h - L.y)
      if (d < bd) {
        bd = d
        best = i
      }
    })
    if (L.on && best !== noteRef.current && (best !== null || !L.pinned)) {
      noteRef.current = best
      setNote(best)
    }
    if (readout.current) {
      const natural = h ? (L.y / h) * 100 : 0
      readout.current.textContent = `Y ${natural.toFixed(1)}%`
    }
  }, [])

  const onMove = (e: React.PointerEvent) => {
    const s = scroller.current
    if (!s) return
    const rect = s.getBoundingClientRect()
    const L = lens.current
    L.vx = e.clientX - rect.left
    L.vy = e.clientY - rect.top
    L.x = L.vx
    L.y = L.vy + s.scrollTop
    L.on = true
    L.pinned = false
    paint()
  }

  const onScroll = () => {
    const s = scroller.current
    const L = lens.current
    if (s && L.on && !L.pinned) L.y = L.vy + s.scrollTop
    paint()
  }

  const focusNote = (i: number) => {
    const s = scroller.current
    const c = content.current
    if (!s || !c) return
    const n = notes[i]
    const L = lens.current
    L.x = n.x * c.offsetWidth
    L.y = n.y * c.offsetHeight
    L.on = true
    L.pinned = true
    noteRef.current = i
    setNote(i)
    s.scrollTo({ top: L.y - s.clientHeight * 0.45, behavior: 'smooth' })
    paint()
  }

  // A blueprint sweep runs down the frame each time a project opens.
  useEffect(() => {
    const s = scroller.current
    const img = scanLayer.current
    const line = scanLine.current
    if (!s || !img || !line) return
    s.scrollTop = 0
    lens.current.on = false
    noteRef.current = null
    setNote(null)
    paint()
    const H = s.clientHeight
    let raf = 0
    let t0 = 0
    const tick = (t: number) => {
      if (!t0) t0 = t
      const k = Math.min(1, (t - t0) / 1500)
      const e = 1 - Math.pow(1 - k, 3)
      const y = e * (H + 40)
      img.style.clipPath = `inset(${y}px 0 0 0)`
      line.style.transform = `translate3d(0, ${y}px, 0)`
      line.style.opacity = k < 1 ? '1' : '0'
      if (k < 1) raf = requestAnimationFrame(tick)
      else img.style.clipPath = 'inset(100% 0 0 0)'
    }
    img.style.clipPath = 'inset(0 0 0 0)'
    const start = () => (raf = requestAnimationFrame(tick))
    if (img.complete) start()
    else img.onload = start
    return () => cancelAnimationFrame(raf)
  }, [idx, paint])

  const active = note !== null ? notes[note] : null

  return (
    <section id="works-lens" className="relative bg-black py-24 md:py-28 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col items-start gap-5 mb-10 md:mb-12">
          <ConceptTag n={2} name="Blueprint lens" />
          <div className="flex flex-wrap items-end justify-between gap-6 w-full">
            <h2 className="text-primary text-4xl md:text-6xl font-normal tracking-tight">
              Inside the <span className="italic font-serif">decisions.</span>
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-sm">
              Move the lens over a design. Under it, the page turns into a drawing, and each number
              explains why it looks that way.
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] gap-6 lg:gap-8">
          {/* Left: projects, then the notes for the active project */}
          <aside className="flex flex-col min-h-0 lg:h-[min(80vh,860px)]">
            <div className="flex flex-col gap-1 pb-5 border-b border-white/10">
              {PROJECTS.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setIdx(i)}
                  className={`group flex items-baseline gap-3 text-left rounded-lg px-3 py-2 transition-colors ${
                    i === idx ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <span className={`font-mono text-[11px] ${i === idx ? 'text-[#7fb2ff]' : 'text-gray-600'}`}>{pad(i + 1)}</span>
                  <span className={`text-base ${i === idx ? 'text-primary' : 'text-gray-400 group-hover:text-gray-200'}`}>{p.title}</span>
                  <span className="ml-auto text-[10px] uppercase tracking-[0.18em] text-gray-600 truncate max-w-[45%]">
                    {p.category.split(' · ')[0]}
                  </span>
                </button>
              ))}
            </div>

            <p className="text-gray-500 text-[11px] uppercase tracking-[0.22em] mt-6 mb-3 px-3">
              {notes.length} design decisions
            </p>
            <ol className="flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin] space-y-1">
              {notes.map((n, i) => (
                <li key={n.title}>
                  <button
                    onClick={() => focusNote(i)}
                    className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors ${
                      note === i ? 'bg-[#0e2a52]/70 ring-1 ring-[#7fb2ff]/40' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="flex items-baseline gap-3">
                      <span className={`font-mono text-[11px] ${note === i ? 'text-[#9cc4ff]' : 'text-gray-600'}`}>{pad(i + 1)}</span>
                      <span className={`text-sm ${note === i ? 'text-primary' : 'text-gray-300'}`}>{n.title}</span>
                    </span>
                    <AnimatePresence initial={false}>
                      {note === i && (
                        <motion.span
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className="block overflow-hidden"
                        >
                          <span className="block pl-[30px] pt-2 text-[13px] leading-relaxed text-gray-400">{n.text}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </li>
              ))}
            </ol>

            <button
              onClick={() => setOpen(project)}
              className="mt-5 self-start inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-sm font-medium px-4 py-2 hover:bg-white transition-colors"
            >
              Open the {project.title} case study <ArrowUpRight className="w-4 h-4" />
            </button>
          </aside>

          {/* Right: the browser frame with the lens */}
          <div className="relative flex flex-col h-[min(80vh,860px)] min-h-[560px] rounded-xl overflow-hidden border border-white/10 bg-[#0b0b0b]">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-white/10 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 flex-1 truncate rounded-md bg-white/5 px-3 py-1 text-[11px] text-gray-400">
                {project.title.toLowerCase().replace(/\s+/g, '')}.com
              </span>
              <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.2em] text-[#7fb2ff]/80">
                Lens: blueprint
              </span>
            </div>

            <div className="relative flex-1 min-h-0">
              <div
                ref={scroller}
                onScroll={onScroll}
                onPointerMove={onMove}
                onPointerLeave={() => {
                  if (!lens.current.pinned) {
                    lens.current.on = false
                    paint()
                  }
                }}
                className="absolute inset-0 overflow-y-auto [scrollbar-width:thin] cursor-none"
              >
                <div ref={content} className="relative" style={{ ['--lx' as string]: '-999px', ['--ly' as string]: '-999px' }}>
                  <img
                    key={project.full}
                    src={project.full}
                    alt={`${project.title}: full page design`}
                    className="w-full block select-none"
                    draggable={false}
                  />
                  {/* Blueprint under the lens */}
                  <img
                    key={blue(project)}
                    src={blue(project)}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="absolute inset-0 w-full h-full select-none pointer-events-none transition-opacity duration-200"
                    style={{
                      clipPath: `circle(${R}px at var(--lx) var(--ly))`,
                      opacity: 'var(--lo)' as unknown as number,
                    }}
                  />
                  {/* Blueprint sweep when a project opens */}
                  <img
                    ref={scanLayer}
                    key={`scan-${project.id}`}
                    src={blue(project)}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="absolute inset-0 w-full h-full select-none pointer-events-none"
                    style={{ clipPath: 'inset(0 0 0 0)' }}
                  />
                  <div
                    ref={scanLine}
                    className="absolute left-0 right-0 top-0 h-px pointer-events-none"
                    style={{ background: '#bcd8ff', boxShadow: '0 0 14px 3px rgba(127,178,255,0.75)' }}
                  />

                  {/* Numbered pins */}
                  {notes.map((n, i) => (
                    <button
                      key={n.title}
                      onClick={() => focusNote(i)}
                      aria-label={`Decision ${i + 1}: ${n.title}`}
                      className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
                    >
                      {note === i && (
                        <span className="absolute inset-0 rounded-full bg-[#7fb2ff]/50 animate-ping" />
                      )}
                      <span
                        className={`relative flex items-center justify-center w-7 h-7 rounded-full font-mono text-[11px] border transition-colors ${
                          note === i
                            ? 'bg-[#e8f1ff] text-[#0b2a55] border-white'
                            : 'bg-[#0b1a33]/85 text-[#cfe2ff] border-[#7fb2ff]/70 backdrop-blur'
                        }`}
                      >
                        {pad(i + 1)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Lens ring, drawn in frame space */}
              <div
                ref={ring}
                aria-hidden
                className="absolute left-0 top-0 pointer-events-none transition-opacity duration-200"
                style={{ width: R * 2, height: R * 2, opacity: 0 }}
              >
                <svg viewBox="0 0 256 256" className="absolute inset-0 w-full h-full overflow-visible">
                  <circle cx="128" cy="128" r="127" fill="none" stroke="#e8f1ff" strokeWidth="1.5" />
                  <circle cx="128" cy="128" r="122" fill="none" stroke="#7fb2ff" strokeOpacity="0.35" strokeWidth="1" />
                  {Array.from({ length: 48 }).map((_, i) => {
                    const a = (i / 48) * Math.PI * 2
                    const l = i % 4 === 0 ? 9 : 4
                    return (
                      <line
                        key={i}
                        x1={128 + Math.cos(a) * 127}
                        y1={128 + Math.sin(a) * 127}
                        x2={128 + Math.cos(a) * (127 - l)}
                        y2={128 + Math.sin(a) * (127 - l)}
                        stroke="#e8f1ff"
                        strokeOpacity={i % 4 === 0 ? 0.9 : 0.45}
                        strokeWidth="1"
                      />
                    )
                  })}
                  <line x1="116" y1="128" x2="140" y2="128" stroke="#e8f1ff" strokeWidth="1" />
                  <line x1="128" y1="116" x2="128" y2="140" stroke="#e8f1ff" strokeWidth="1" />
                </svg>
                <span
                  ref={readout}
                  className="absolute left-1/2 -bottom-7 -translate-x-1/2 whitespace-nowrap rounded bg-[#0b1a33]/90 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[#cfe2ff]"
                />
              </div>

              {/* Caption for the active note, pinned to the frame */}
              <AnimatePresence>
                {active && (
                  <motion.div
                    key={active.title}
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -8, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-4 top-4 w-[min(360px,calc(100%-2rem))] pointer-events-none rounded-lg border border-[#7fb2ff]/30 bg-[#081427]/90 backdrop-blur px-4 py-3"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7fb2ff]">
                      Decision {pad((note ?? 0) + 1)}
                    </p>
                    <p className="text-primary text-sm mt-1">{active.title}</p>
                    <p className="text-gray-400 text-[13px] leading-relaxed mt-1">{active.text}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
      <ProjectModal project={open} onClose={() => setOpen(null)} />
    </section>
  )
}
