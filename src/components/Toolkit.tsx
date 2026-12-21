import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll } from 'framer-motion'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'
import { TOOL_GROUPS, TOOLKIT_SUB, type ToolGroup } from '../data/toolkit'
import { ABOUT_BODY, ABOUT_EYEBROW, ABOUT_HEADLINE } from '../data/about'
import AboutLetter from './AboutLetter'
import { LETTER, useMedia } from '../lib/useMedia'

const ScrollScene = lazy(() => import('./three/ScrollScene'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}

/* Plain list, used when the browser cannot draw the 3D scroll. */
function ToolColumn({ group, index }: { group: ToolGroup; index: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div
      ref={ref}
      initial={{ y: 24, opacity: 0 }}
      animate={inView ? { y: 0, opacity: 1 } : {}}
      transition={{ duration: 0.7, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-[0.25em] mb-5 pb-4 border-b border-white/10">
        {group.label}
      </p>
      <ul className="space-y-2.5">
        {group.tools.map((t) => (
          <li key={t.name} className="text-primary text-sm sm:text-base font-medium">
            {t.name}
          </li>
        ))}
      </ul>
    </motion.div>
  )
}

function FallbackList() {
  return (
    <div className="py-24 md:py-32 px-4 md:px-6 max-w-7xl mx-auto">
      <div aria-hidden="true" className="text-center max-w-3xl mx-auto mb-28">
        <p className="text-primary text-xs uppercase tracking-[0.25em] mb-8">{ABOUT_EYEBROW}</p>
        <p className="text-primary text-3xl md:text-5xl leading-tight">
          {ABOUT_HEADLINE.map((h) => (
            <span key={h.text} className={h.em ? 'italic font-serif' : undefined}>
              {h.text}{' '}
            </span>
          ))}
        </p>
        <p className="text-gray-400 text-sm md:text-base mt-10 leading-relaxed">{ABOUT_BODY}</p>
      </div>
      <div className="text-center mb-16 md:mb-20 flex flex-col items-center gap-1">
        <WordsPullUpMultiStyle
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
          segments={[
            { text: 'The', className: 'text-primary' },
            { text: 'toolkit.', className: 'italic font-serif text-primary' },
          ]}
        />
        <p className="text-gray-500 text-xs sm:text-sm md:text-base mt-4 max-w-md">{TOOLKIT_SUB}</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12 lg:gap-16">
        {TOOL_GROUPS.map((g, i) => (
          <ToolColumn key={g.label} group={g} index={i} />
        ))}
      </div>
    </div>
  )
}

export default function Toolkit() {
  const reduced = !!useReducedMotion()
  const phone = useMedia(LETTER)
  const ref = useRef<HTMLElement>(null)
  const [gl, setGl] = useState(true)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => setGl(hasWebGL()), [])

  // The section stays pinned while you scroll: the seal breaks, the scroll opens, the quill writes.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })

  /* The story gate. Scrolling fast must not skip the story: at the end of the pinned
     section the page holds until the letter, the wind and the toolkit have finished.
     The scene hurries its writing while the page waits. Links in the menu still jump,
     scrolling back up is never held, and the hold lets go after 10 s whatever happens. */
  const done = useRef(true)
  const gated = gl && !phone && !reduced
  useEffect(() => {
    if (!gated) return
    done.current = false
    let bypassUntil = 0
    let heldSince = 0
    let lastY = window.scrollY
    const gateY = () => {
      const el = ref.current
      if (!el) return Infinity
      return el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight
    }
    const holding = () => {
      if (done.current || performance.now() < bypassUntil) {
        heldSince = 0
        return false
      }
      if (!heldSince) heldSince = performance.now()
      return performance.now() - heldSince < 10000
    }
    // stop downward input at the gate
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY <= 0) return
      const g = gateY()
      const y = window.scrollY
      if (y > g + 2 || y + e.deltaY < g - 1) return
      if (!holding()) return
      e.preventDefault()
      if (y < g) window.scrollTo({ top: g, behavior: 'instant' as ScrollBehavior })
    }
    let touchY = 0
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0)
    const onTouchMove = (e: TouchEvent) => {
      const dy = touchY - (e.touches[0]?.clientY ?? touchY)
      if (dy <= 0) return
      const g = gateY()
      const y = window.scrollY
      if (y > g + 2 || y + dy < g - 1) return
      if (holding()) e.preventDefault()
    }
    const onKey = (e: KeyboardEvent) => {
      if (!['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return
      const g = gateY()
      if (Math.abs(window.scrollY - g) > 2 && !(window.scrollY < g && e.key === 'End')) return
      if (holding()) {
        e.preventDefault()
        window.scrollTo({ top: g, behavior: 'instant' as ScrollBehavior })
      }
    }
    // anything else that carries the page past the gate (a fling, the scrollbar) is set back
    const onScroll = () => {
      const y = window.scrollY
      const g = gateY()
      if (y < g - 4) heldSince = 0 // away from the gate: the 10 s safety starts over
      if (lastY <= g + 2 && y > g + 2 && holding()) {
        window.scrollTo({ top: g, behavior: 'instant' as ScrollBehavior })
        lastY = g
        return
      }
      lastY = y
    }
    // menu links jump straight to their section
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]')
      if (a) bypassUntil = performance.now() + 2500
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('click', onClick, true)
      done.current = true
    }
  }, [gated])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const preload = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), {
      rootMargin: '1500px 0px',
    })
    const vis = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0 })
    preload.observe(el)
    vis.observe(el)
    return () => {
      preload.disconnect()
      vis.disconnect()
    }
  }, [])

  return (
    <section
      ref={ref}
      id="toolkit"
      aria-labelledby="about-title"
      className={`relative bg-black ${gl && !phone ? (reduced ? 'h-[240svh]' : 'h-[560svh]') : ''}`}
    >
      {phone ? (
        <AboutLetter />
      ) : gl ? (
        <div className="sticky top-0 h-[100svh] min-h-[640px] w-full overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(55% 60% at 50% 52%, rgba(120,62,24,0.2) 0%, rgba(40,18,8,0.1) 45%, rgba(0,0,0,0) 75%)',
            }}
          />
          <div className="noise-overlay absolute inset-0 opacity-[0.12] mix-blend-overlay pointer-events-none" />
          {near && (
            <Suspense fallback={null}>
              <ScrollScene progress={scrollYProgress} active={active} reduced={reduced} doneRef={done} />
            </Suspense>
          )}
        </div>
      ) : (
        <FallbackList />
      )}

      {/* Same content for screen readers and search engines. */}
      <div className="sr-only">
        <h2 id="about-title">{ABOUT_EYEBROW}</h2>
        <p>{ABOUT_HEADLINE.map((h) => h.text).join(' ')}</p>
        <p>{ABOUT_BODY}</p>
        <h2>The toolkit</h2>
        <p>{TOOLKIT_SUB}</p>
        {TOOL_GROUPS.map((g) => (
          <div key={g.label}>
            <h3>{g.label}</h3>
            <ul>
              {g.tools.map((t) => (
                <li key={t.name}>
                  {t.name}: {t.note}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
