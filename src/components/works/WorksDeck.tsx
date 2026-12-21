import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { FIGMA_URL, PROJECTS, Project } from '../../data/projects'
import { ProjectModal } from '../Works'

/*
 * Phones and tablets: the 3D hall is hard to steer with a thumb, so the work
 * becomes a row of cards you swipe. The card in focus plays a slow live preview
 * of the whole page, like scrolling the real site. Tap a card to open it.
 */

const pad = (n: number) => String(n).padStart(2, '0')
const GOLD = '#c9a04a'

function Preview({ project, live }: { project: Project; live: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const [dist, setDist] = useState(0)
  const reduced = !!useReducedMotion()
  const measure = useCallback(() => {
    if (box.current && img.current) setDist(Math.max(0, img.current.offsetHeight - box.current.offsetHeight))
  }, [])
  useEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])
  const run = live && !reduced && dist > 0
  return (
    <div ref={box} className="relative aspect-square sm:aspect-[5/6] short:!aspect-[2/1] overflow-hidden bg-[#141210]">
      <motion.img
        ref={img}
        src={project.full}
        alt=""
        loading="lazy"
        draggable={false}
        onLoad={measure}
        className="absolute inset-x-0 top-0 w-full block select-none"
        animate={{ y: run ? -dist : 0 }}
        transition={
          run
            ? { duration: dist / 55, ease: 'linear', repeat: Infinity, repeatType: 'reverse', repeatDelay: 1.2 }
            : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
        }
      />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0f0e0c] to-transparent pointer-events-none" />
    </div>
  )
}

export default function WorksDeck() {
  const rail = useRef<HTMLUListElement>(null)
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState<Project | null>(null)
  const total = PROJECTS.length + 1 // the projects and the Figma card

  const onScroll = () => {
    const el = rail.current
    if (!el) return
    const first = el.children[0] as HTMLElement | undefined
    const step = first ? first.offsetWidth + 16 : 1
    setAt(Math.max(0, Math.min(total - 1, Math.round(el.scrollLeft / step))))
  }

  const go = (k: number) => {
    const el = rail.current
    const card = el?.children[Math.max(0, Math.min(total - 1, k))] as HTMLElement | undefined
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft), behavior: 'smooth' })
  }

  return (
    <section id="works" aria-labelledby="works-title" className="bg-[#070605] border-t border-white/5 py-16 sm:py-24 overflow-hidden">
      <div className="px-5 sm:px-10">
        <p className="text-sm uppercase tracking-[0.3em]" style={{ color: GOLD }}>
          Selected work
        </p>
        <h2 id="works-title" className="display-heading text-primary text-5xl sm:text-6xl mt-3">
          Shipped work.
        </h2>
        <p className="text-gray-300/85 text-[15px] sm:text-base mt-4 max-w-md leading-relaxed">
          Online stores, product sites and AI products. Swipe through, and tap any piece to scroll the full design.
        </p>
      </div>

      <div className="px-5 sm:px-10 mt-8 flex items-center justify-between">
        <p className="font-mono text-sm text-gray-400" aria-live="polite">
          <span className="text-primary">{pad(at + 1)}</span> / {pad(total)}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => go(at - 1)}
            disabled={at === 0}
            aria-label="Previous project"
            className="w-11 h-11 rounded-full border border-white/15 text-primary flex items-center justify-center disabled:opacity-30 active:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => go(at + 1)}
            disabled={at === total - 1}
            aria-label="Next project"
            className="w-11 h-11 rounded-full border border-white/15 text-primary flex items-center justify-center disabled:opacity-30 active:bg-white/10"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <ul
        ref={rail}
        onScroll={onScroll}
        className="mt-5 px-5 sm:px-10 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-5 sm:scroll-px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PROJECTS.map((p, i) => (
          <li key={p.id} className="snap-start shrink-0 w-[84%] sm:w-[58%] short:!w-[44%]">
            <button
              onClick={() => setOpen(p)}
              className={`block w-full text-left rounded-2xl overflow-hidden border bg-[#0f0e0c] transition-[opacity,transform,border-color] duration-500 active:scale-[0.985] ${
                at === i ? 'border-white/15 opacity-100' : 'border-white/[0.06] opacity-55'
              }`}
            >
              <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b border-white/[0.07]">
                <span className="w-2 h-2 rounded-full bg-white/20" />
                <span className="w-2 h-2 rounded-full bg-white/20" />
                <span className="w-2 h-2 rounded-full bg-white/20" />
                <span className="ml-2 text-[13px] text-gray-500 truncate">{p.title.toLowerCase().replace(/\s+/g, '')}.com</span>
              </div>
              <Preview project={p} live={at === i} />
              <div className="p-5">
                <p className="text-[13px] uppercase tracking-[0.18em] text-gray-400 truncate">
                  <span style={{ color: GOLD }}>{pad(i + 1)}</span> · {p.category}
                </p>
                <h3 className="display-heading text-primary text-3xl mt-2">{p.title}</h3>
                <p className="text-gray-300/85 text-[15px] leading-relaxed mt-2 line-clamp-2 short:!line-clamp-1">{p.brief}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-sm font-medium pl-4 pr-3.5 py-2.5">
                  View case study <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          </li>
        ))}
        <li className="snap-start shrink-0 w-[84%] sm:w-[58%] short:!w-[44%]">
          <a
            href={FIGMA_URL}
            target="_blank"
            rel="noreferrer"
            className={`h-full min-h-[420px] rounded-2xl border border-dashed flex flex-col items-start justify-end p-6 transition-opacity duration-500 ${
              at === total - 1 ? 'border-white/25 opacity-100' : 'border-white/10 opacity-55'
            }`}
            style={{ background: 'radial-gradient(90% 70% at 50% 30%, rgba(201,160,74,0.14), transparent 70%)' }}
          >
            <p className="text-sm uppercase tracking-[0.3em]" style={{ color: GOLD }}>
              The archive continues
            </p>
            <p className="font-serif italic text-primary text-5xl mt-3">More in Figma</p>
            <p className="text-gray-300/85 text-[15px] mt-3 leading-relaxed">
              The full design file holds more screens, flows and systems.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary text-black text-sm font-medium pl-4 pr-3.5 py-2.5">
              Open the Figma file <ArrowUpRight className="w-4 h-4" />
            </span>
          </a>
        </li>
      </ul>

      {/* progress */}
      <div className="px-5 sm:px-10 mt-6 flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, k) => (
          <button
            key={k}
            tabIndex={-1}
            onClick={() => go(k)}
            className="h-1 flex-1 rounded-full transition-colors duration-300"
            style={{ background: k === at ? GOLD : k < at ? 'rgba(201,160,74,0.35)' : 'rgba(255,255,255,0.12)' }}
          />
        ))}
      </div>

      <ProjectModal project={open} onClose={() => setOpen(null)} />
    </section>
  )
}
