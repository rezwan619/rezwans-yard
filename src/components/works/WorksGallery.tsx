import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { PROJECTS, Project } from '../../data/projects'
import Works, { ProjectModal } from '../Works'
import WorksDeck from './WorksDeck'
import { TOUCH_LAYOUT, useMedia } from '../../lib/useMedia'

/*
 * The work section: a gallery hall. Scrolling walks the camera from painting to painting.
 * Click a painting (or use the buttons) to open its case study.
 * Without WebGL, or with reduced motion, the plain project grid shows instead.
 */

const GalleryScene = lazy(() => import('../three/GalleryScene'))
const STOPS = PROJECTS.length + 2 // entrance, one per painting, the end wall
const FIGMA_URL =
  'https://www.figma.com/design/75wfIuNcOhQWAjq9f75Pa2/Design-Share?node-id=278-5654&t=Wg43rTOF3J7AhuE8-1'
const pad = (n: number) => String(n).padStart(2, '0')
const ease = [0.22, 1, 0.36, 1] as const

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export default function WorksGallery() {
  const reduced = !!useReducedMotion()
  const touch = useMedia(TOUCH_LAYOUT)
  const [gl, setGl] = useState(true)
  useEffect(() => setGl(hasWebGL()), [])
  if (touch) return <WorksDeck />
  if (!gl || reduced) return <Works />
  return <Hall />
}

function Hall() {
  const ref = useRef<HTMLElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const [stop, setStop] = useState<number | null>(0)
  const [focus, setFocus] = useState<number | null>(null)
  const [open, setOpen] = useState<Project | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const lastStop = useRef(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '1500px 0px' })
    const vis = new IntersectionObserver(([e]) => setActive(e.isIntersecting))
    pre.observe(el)
    vis.observe(el)
    return () => {
      pre.disconnect()
      vis.disconnect()
    }
  }, [])

  const goTo = useCallback((k: number) => {
    const el = ref.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const run = el.offsetHeight - window.innerHeight
    const kk = Math.max(0, Math.min(STOPS - 1, k))
    window.scrollTo({ top: top + (run * kk) / (STOPS - 1), behavior: 'smooth' })
  }, [])

  const onStop = useCallback((k: number | null) => {
    setStop(k)
    if (k !== null) lastStop.current = k
  }, [])

  // Click a painting: the camera walks up to it, then the case study opens.
  const openTimer = useRef<ReturnType<typeof setTimeout>>()
  const onOpen = useCallback((i: number) => {
    setFocus(i)
    setHover(null)
    document.body.style.cursor = ''
    clearTimeout(openTimer.current)
    openTimer.current = setTimeout(() => setOpen(PROJECTS[i]), 750)
  }, [])
  const onClose = useCallback(() => {
    setOpen(null)
    setFocus(null)
  }, [])
  useEffect(() => () => clearTimeout(openTimer.current), [])

  // Left and right arrow keys move between rooms while the hall is on screen.
  useEffect(() => {
    if (!active || open) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goTo(lastStop.current + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goTo(lastStop.current - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, open, goTo])

  const onReady = useCallback(() => setReady(true), [])
  const room = stop !== null && stop >= 1 && stop <= PROJECTS.length ? stop - 1 : null
  const atEnd = stop === STOPS - 1
  const atStart = stop === 0

  return (
    <section
      ref={ref}
      id="works"
      aria-labelledby="works-title"
      className="relative bg-[#070605] border-t border-white/5"
      style={{ height: `${STOPS * 100}svh` }}
    >
      <div
        className="sticky top-0 h-[100svh] min-h-[640px] w-full overflow-hidden"
        onPointerMove={(e) => {
          const el = tip.current
          if (el) el.style.transform = `translate3d(${e.clientX + 18}px, ${e.clientY + 18}px, 0)`
        }}
      >
        {near && (
          <Suspense fallback={null}>
            <GalleryScene
              progress={scrollYProgress}
              active={active}
              focus={focus}
              stop={stop}
              onOpen={onOpen}
              onStop={onStop}
              onHover={setHover}
              onReady={onReady}
            />
          </Suspense>
        )}

        {/* vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(120% 95% at 50% 50%, transparent 52%, rgba(0,0,0,0.62) 100%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-56 pointer-events-none bg-gradient-to-t from-black/75 to-transparent" />

        {/* loading */}
        <AnimatePresence>
          {!ready && (
            <motion.div
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 flex items-center justify-center bg-[#070605] pointer-events-none"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="w-40 h-px bg-white/10 overflow-hidden relative">
                  <span className="absolute inset-y-0 left-0 w-1/3 bg-primary/70 animate-[shimmer_1.4s_ease-in-out_infinite] -translate-x-full" />
                </div>
                <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500">Opening the gallery</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* entrance: shade behind the title */}
        <motion.div
          animate={{ opacity: atStart && focus === null ? 1 : 0 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 32%, transparent 55%)' }}
        />

        {/* entrance: title */}
        <motion.div
          animate={{ opacity: atStart && focus === null ? 1 : 0, y: atStart ? 0 : -12 }}
          transition={{ duration: 0.5, ease }}
          className={`absolute inset-x-0 top-0 pt-24 md:pt-28 px-6 md:px-10 ${atStart ? '' : 'pointer-events-none'}`}
        >
          <div className="max-w-[1400px] mx-auto">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#c9a04a] mb-4">Selected work</p>
            <h2 id="works-title" className="display-heading text-primary text-5xl md:text-7xl">
              Shipped work.
            </h2>
            <p className="text-gray-300/80 text-sm md:text-base mt-5 max-w-md leading-relaxed">
              Online stores, product sites and AI products. Walk the hall and open any piece to scroll the full
              design.
            </p>
            <button
              onClick={() => goTo(1)}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary text-black text-sm font-medium pl-5 pr-4 py-2.5 hover:bg-white transition-colors"
            >
              Enter the gallery <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* room caption */}
        <div className="absolute left-6 md:left-10 bottom-8 md:bottom-10 w-[min(440px,calc(100%-3rem))]">
          <AnimatePresence mode="wait">
            {room !== null && focus === null && (
              <motion.div
                key={PROJECTS[room].id}
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.45, ease }}
              >
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#c9a04a]">
                  Room {pad(room + 1)} <span className="text-gray-500">/ {pad(PROJECTS.length)}</span>
                </p>
                <h3 className="display-heading text-primary text-4xl md:text-5xl mt-2">
                  {PROJECTS[room].title}
                </h3>
                <p className="text-gray-400 text-xs uppercase tracking-[0.18em] mt-3">
                  {PROJECTS[room].category} · {PROJECTS[room].year}
                </p>
                <p className="text-gray-300/85 text-sm leading-relaxed mt-4 line-clamp-3">{PROJECTS[room].brief}</p>
                <div className="flex items-center gap-2 mt-6">
                  <button
                    onClick={() => onOpen(room)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-sm font-medium pl-4 pr-3.5 py-2 hover:bg-white transition-colors"
                  >
                    View case study <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => goTo(room)}
                    aria-label="Previous room"
                    className="w-9 h-9 rounded-full border border-white/15 text-primary flex items-center justify-center hover:bg-white/10 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => goTo(room + 2)}
                    aria-label="Next room"
                    className="w-9 h-9 rounded-full border border-white/15 text-primary flex items-center justify-center hover:bg-white/10 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
            {atEnd && (
              <motion.div
                key="end"
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.45, ease }}
              >
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#c9a04a]">End of the hall</p>
                <h3 className="display-heading text-primary text-4xl md:text-5xl mt-2">More in Figma</h3>
                <p className="text-gray-300/85 text-sm leading-relaxed mt-4">
                  The full design file holds more screens, flows and systems.
                </p>
                <div className="flex items-center gap-2 mt-6">
                  <a
                    href={FIGMA_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-sm font-medium pl-4 pr-3.5 py-2 hover:bg-white transition-colors"
                  >
                    Open the Figma file <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => goTo(0)}
                    className="rounded-full border border-white/15 text-primary text-sm px-4 py-2 hover:bg-white/10 transition-colors"
                  >
                    Back to the entrance
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* room index */}
        <motion.nav
          aria-label="Gallery rooms"
          animate={{ opacity: atStart || focus !== null ? 0 : 1, x: atStart ? 12 : 0 }}
          transition={{ duration: 0.5, ease }}
          className={`absolute right-6 md:right-10 top-1/2 -translate-y-1/2 hidden md:block ${
            atStart || focus !== null ? 'pointer-events-none' : ''
          }`}
        >
          <ol className="flex flex-col gap-1">
            {PROJECTS.map((p, i) => (
              <li key={p.id}>
                <button
                  onClick={() => goTo(i + 1)}
                  className="group flex items-center justify-end gap-3 py-1.5 w-full text-right"
                  aria-current={room === i ? 'true' : undefined}
                >
                  <span
                    className={`text-xs transition-colors ${
                      room === i ? 'text-primary' : 'text-gray-500 group-hover:text-gray-300'
                    }`}
                  >
                    {p.title}
                  </span>
                  <span className={`font-mono text-[10px] ${room === i ? 'text-[#c9a04a]' : 'text-gray-600'}`}>
                    {pad(i + 1)}
                  </span>
                  <span
                    className={`h-px transition-all duration-500 ${room === i ? 'w-8 bg-[#c9a04a]' : 'w-3 bg-white/25'}`}
                  />
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => goTo(STOPS - 1)} className="group flex items-center justify-end gap-3 py-1.5 w-full">
                <span className={`text-xs ${atEnd ? 'text-primary' : 'text-gray-500 group-hover:text-gray-300'}`}>
                  More in Figma
                </span>
                <span className={`font-mono text-[10px] ${atEnd ? 'text-[#c9a04a]' : 'text-gray-600'}`}>+</span>
                <span className={`h-px transition-all duration-500 ${atEnd ? 'w-8 bg-[#c9a04a]' : 'w-3 bg-white/25'}`} />
              </button>
            </li>
          </ol>
        </motion.nav>

        {/* progress and skip */}
        <div className="absolute right-6 md:right-10 bottom-8 md:bottom-10 flex flex-col items-end gap-3">
          <a
            href="#impact"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.25em] text-gray-500 hover:text-primary transition-colors"
          >
            Skip the gallery <ArrowDown className="w-3.5 h-3.5" />
          </a>
          <div className="flex items-center gap-3 pointer-events-none">
            <span className="text-[10px] uppercase tracking-[0.3em] text-gray-600">Scroll or use ← →</span>
            <div className="w-28 h-px bg-white/15 relative overflow-hidden">
              <motion.div className="absolute inset-y-0 left-0 bg-primary" style={{ width: bar }} />
            </div>
          </div>
        </div>

        {/* cursor hint over a painting */}
        <div ref={tip} className="fixed left-0 top-0 z-30 pointer-events-none">
          <AnimatePresence>
            {hover !== null && focus === null && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-xs font-medium px-3 py-1.5 shadow-lg"
              >
                {hover < PROJECTS.length ? 'View case study' : 'Open the Figma file'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* the same work, as a plain list for screen readers and search engines */}
      <ul className="sr-only">
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <button onClick={() => setOpen(p)}>
              {p.title}: {p.category}, {p.year}. {p.brief}
            </button>
          </li>
        ))}
        <li>
          <a href={FIGMA_URL}>More work in Figma</a>
        </li>
      </ul>

      <ProjectModal project={open} onClose={onClose} />
    </section>
  )
}
