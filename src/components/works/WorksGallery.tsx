import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { PROJECTS, Project } from '../../data/projects'
import { ProjectModal } from '../Works'
import ConceptTag from './ConceptTag'

/* Concept 3: a gallery hall. Scroll to walk; click a painting to open its case study. */

const GalleryScene = lazy(() => import('../three/GalleryScene'))
const roman = ['I', 'II', 'III', 'IV', 'V']

export default function WorksGallery() {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const [room, setRoom] = useState<number | null>(null)
  const [open, setOpen] = useState<Project | null>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const introOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0])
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

  const onOpen = useCallback((i: number) => setOpen(PROJECTS[i]), [])
  const onRoom = useCallback((i: number | null) => setRoom(i), [])
  const r = room !== null ? PROJECTS[room] : null

  return (
    <section ref={ref} id="works-gallery" className="relative bg-[#070605] h-[620svh] border-t border-white/5">
      <div className="sticky top-0 h-[100svh] min-h-[640px] w-full overflow-hidden">
        {near && (
          <Suspense fallback={null}>
            <GalleryScene progress={scrollYProgress} active={active} onOpen={onOpen} onRoom={onRoom} />
          </Suspense>
        )}

        {/* soft vignette over the hall */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.6) 100%)' }}
        />

        <motion.div
          style={{ opacity: introOpacity }}
          className="absolute inset-x-0 top-0 pt-24 md:pt-28 px-4 md:px-6 pointer-events-none"
        >
          <div className="max-w-[1400px] mx-auto flex flex-col items-start gap-5">
            <ConceptTag n={3} name="Gallery hall" />
            <h2 className="text-primary text-4xl md:text-6xl font-normal tracking-tight">
              The <span className="italic font-serif">gallery.</span>
            </h2>
            <p className="text-gray-400 text-sm md:text-base max-w-sm">
              Scroll to walk down the hall. Click a painting to open the case study.
            </p>
          </div>
        </motion.div>

        {/* room caption */}
        <div className="absolute left-6 md:left-10 bottom-8 md:bottom-10 pointer-events-none">
          <AnimatePresence mode="wait">
            {r && room !== null && (
              <motion.div
                key={r.id}
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#c9a04a]">Room {roman[room]}</p>
                <p className="text-primary text-3xl md:text-4xl mt-1 font-serif italic">{r.title}</p>
                <p className="text-gray-400 text-sm mt-1">
                  {r.category} · {r.year}
                </p>
                <button
                  onClick={() => setOpen(r)}
                  className="pointer-events-auto mt-4 inline-flex items-center gap-1.5 rounded-full border border-primary/30 px-3.5 py-1.5 text-xs text-primary hover:bg-primary/10 transition-colors"
                >
                  Open the case study
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* walk progress */}
        <div className="absolute right-6 md:right-10 bottom-10 flex items-center gap-3 pointer-events-none">
          <span className="text-[10px] uppercase tracking-[0.3em] text-gray-500">Scroll to walk</span>
          <div className="w-28 h-px bg-white/15 relative overflow-hidden">
            <motion.div className="absolute inset-y-0 left-0 bg-primary" style={{ width: bar }} />
          </div>
        </div>
      </div>
      <ProjectModal project={open} onClose={() => setOpen(null)} />
    </section>
  )
}
