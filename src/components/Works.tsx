import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion'
import { ArrowRight, ArrowUpRight, Pause, Play, X } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { PROJECTS, Project } from '../data/projects'

/* ---------- card with 3D tilt + light glare ---------- */

function ProjectCard({ project, index, onOpen }: { project: Project; index: number; onOpen: (p: Project) => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rx = useSpring(useTransform(my, [0, 1], [7, -7]), { stiffness: 200, damping: 18 })
  const ry = useSpring(useTransform(mx, [0, 1], [-9, 9]), { stiffness: 200, damping: 18 })
  const glare = useTransform(
    [mx, my],
    ([x, y]: number[]) =>
      `radial-gradient(500px circle at ${x * 100}% ${y * 100}%, rgba(255,240,210,0.16), transparent 45%)`,
  )

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={inView ? { y: 0, opacity: 1 } : {}}
      transition={{ duration: 0.8, delay: (index % 3) * 0.1, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1000 }}
      className={index === 0 ? 'md:col-span-2 lg:col-span-2' : ''}
    >
      <motion.button
        ref={ref}
        onClick={() => onOpen(project)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          mx.set((e.clientX - r.left) / r.width)
          my.set((e.clientY - r.top) / r.height)
        }}
        onPointerLeave={() => {
          mx.set(0.5)
          my.set(0.5)
        }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
        className="group relative w-full h-full text-left bg-[#101010] rounded-2xl overflow-hidden border border-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        aria-label={`Open ${project.title} case study`}
      >
        <div className={`relative overflow-hidden bg-[#1a1a1a] ${index === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
          <img
            src={project.cover}
            alt={`${project.title}: homepage design`}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <motion.div className="absolute inset-0 pointer-events-none" style={{ background: glare }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur px-3 py-1.5 text-xs text-primary opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
            View case study <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
        <div className="p-5 md:p-6 flex items-end justify-between gap-4" style={{ transform: 'translateZ(30px)' }}>
          <div className="min-w-0">
            <p className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-[0.2em] mb-1">{project.category}</p>
            <h3 className="display-heading text-primary text-lg md:text-xl truncate">{project.title}</h3>
          </div>
          <span className="text-gray-500 text-xs sm:text-sm shrink-0">{project.year}</span>
        </div>
      </motion.button>
    </motion.div>
  )
}

/* ---------- full-page viewer with a draggable mini-map ---------- */

function PageViewer({ project }: { project: Project }) {
  const scroller = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, size: 0.2 })
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)

  const sync = useCallback(() => {
    const el = scroller.current
    if (!el || !el.scrollHeight) return
    setPos({ top: el.scrollTop / el.scrollHeight, size: el.clientHeight / el.scrollHeight })
  }, [])

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    setPlaying(false)
  }, [])

  const play = () => {
    const el = scroller.current
    if (!el) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) el.scrollTop = 0
    setPlaying(true)
    let last = performance.now()
    const tick = (now: number) => {
      el.scrollTop += (now - last) * 0.45
      last = now
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) return setPlaying(false)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const scrub = (clientY: number) => {
    const m = map.current
    const el = scroller.current
    if (!m || !el) return
    const r = m.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientY - r.top) / r.height))
    el.scrollTop = ratio * el.scrollHeight - el.clientHeight / 2
  }

  return (
    <div className="relative flex h-full min-h-0">
      <div className="flex-1 flex flex-col min-w-0 rounded-xl overflow-hidden border border-white/10 bg-[#0d0d0d]">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-white/10 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 flex-1 truncate rounded-md bg-white/5 px-3 py-1 text-[11px] text-gray-400">
            {project.title.toLowerCase().replace(/\s+/g, '')}.com
          </span>
          <button
            onClick={playing ? stop : play}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-[11px] font-medium px-3 py-1"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? 'Pause' : 'Auto-scroll'}
          </button>
        </div>
        <div
          ref={scroller}
          onScroll={sync}
          onWheel={stop}
          onTouchStart={stop}
          className="flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        >
          <img src={project.full} alt={`${project.title}: full page design`} className="w-full block" onLoad={sync} />
        </div>
      </div>
      <div
        ref={map}
        onPointerDown={(e) => {
          stop()
          e.currentTarget.setPointerCapture(e.pointerId)
          scrub(e.clientY)
        }}
        onPointerMove={(e) => e.buttons && scrub(e.clientY)}
        className="hidden md:block relative w-16 ml-3 shrink-0 cursor-ns-resize select-none touch-none"
        aria-hidden
      >
        <img src={project.full} alt="" className="w-full h-full object-fill opacity-50 rounded" draggable={false} />
        <div
          className="absolute left-0 right-0 border-2 border-primary rounded bg-primary/10"
          style={{ top: `${pos.top * 100}%`, height: `${pos.size * 100}%` }}
        />
      </div>
    </div>
  )
}

export function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  useEffect(() => {
    if (!project) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [project, onClose])

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} case study`}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-7xl h-full bg-[#101010] rounded-2xl overflow-hidden flex flex-col lg:flex-row"
          >
            <aside className="lg:w-[34%] shrink-0 p-5 sm:p-8 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto max-h-[42%] lg:max-h-none">
              <div className="flex items-start justify-between gap-4">
                <p className="text-gray-500 text-[11px] uppercase tracking-[0.2em]">
                  {project.category} · {project.year}
                </p>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 -mt-1 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-primary shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 className="display-heading text-primary text-3xl sm:text-4xl mt-2">{project.title}</h2>

              <p className="text-gray-500 text-[11px] uppercase tracking-[0.2em] mt-8 mb-2">The brief</p>
              <p className="text-gray-300 text-sm leading-relaxed">{project.brief}</p>

              {project.role && (
                <>
                  <p className="text-gray-500 text-[11px] uppercase tracking-[0.2em] mt-6 mb-2">My role</p>
                  <p className="text-gray-300 text-sm leading-relaxed">{project.role}</p>
                </>
              )}

              <p className="text-gray-500 text-[11px] uppercase tracking-[0.2em] mt-6 mb-2">What I designed</p>
              <ul className="space-y-2">
                {project.designed.map((d) => (
                  <li key={d} className="text-gray-300 text-sm flex gap-2">
                    <span className="text-primary/60">·</span>
                    {d}
                  </li>
                ))}
              </ul>

              {project.outcome && (
                <>
                  <p className="text-gray-500 text-[11px] uppercase tracking-[0.2em] mt-6 mb-2">Outcome</p>
                  <p className="text-primary text-base">{project.outcome}</p>
                </>
              )}

              {project.pdf && (
                <a
                  href={project.pdf}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-8 inline-flex items-center gap-1.5 text-primary text-xs border border-white/15 rounded-full px-3 py-1.5 hover:bg-white/5"
                >
                  Open full-resolution file <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </aside>
            <div className="flex-1 min-h-0 p-3 sm:p-5">
              <PageViewer project={project} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function Works() {
  const [active, setActive] = useState<Project | null>(null)
  const close = useCallback(() => setActive(null), [])

  return (
    <section id="works" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14 md:mb-20 flex flex-col items-center gap-1">
          <WordsPullUpMultiStyle
            className="display-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl"
            segments={[
              { text: 'Shipped', className: 'text-primary' },
              { text: 'work.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-4 max-w-md">
            Online stores, product sites and AI products. Open one to scroll the full
            design.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {PROJECTS.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} onOpen={setActive} />
          ))}
          <a
            href="https://www.figma.com/design/75wfIuNcOhQWAjq9f75Pa2/Design-Share?node-id=278-5654&t=Wg43rTOF3J7AhuE8-1"
            target="_blank"
            rel="noreferrer"
            className="group rounded-2xl border border-dashed border-white/15 hover:border-primary/50 flex flex-col items-center justify-center gap-3 p-10 min-h-[240px] transition-colors"
          >
            <span className="display-heading text-3xl text-primary">More in Figma</span>
            <span className="inline-flex items-center gap-2 text-sm text-gray-400 group-hover:text-primary transition-colors">
              Open the full design file <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </a>
        </div>
      </div>
      <ProjectModal project={active} onClose={close} />
    </section>
  )
}
