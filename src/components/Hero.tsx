import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight } from 'lucide-react'

const CardScene = lazy(() => import('./three/CardScene'))

export const NAV_ITEMS = [
  { label: 'Work', href: '#works' },
  { label: 'Case studies', href: '#impact' },
  { label: 'AI demo', href: '#ai-demo' },
  { label: 'System', href: '#system' },
  { label: 'Contact', href: '#contact' },
]

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/* Shown while the 3D scene loads, and on devices without WebGL. */
function StaticCard() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div
        className="w-[42%] max-w-[240px] aspect-[5/7] rounded-md shadow-2xl rotate-[-6deg] flex flex-col justify-end p-5"
        style={{ background: '#ECE6D2', color: '#1c1a15' }}
      >
        <p className="font-serif italic text-4xl leading-[0.9]">
          Rezwan's
          <br />
          yard*
        </p>
      </div>
    </div>
  )
}

const ease = [0.16, 1, 0.3, 1] as const

export default function Hero() {
  const reduced = !!useReducedMotion()
  const [gl, setGl] = useState(true)
  const [active, setActive] = useState(true)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => setGl(hasWebGL()), [])

  // Stop drawing the 3D scene when it is off screen, to save battery.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      threshold: 0.02,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className="h-[100svh] min-h-[640px] w-full p-3 md:p-6 bg-black">
      <div
        className="relative w-full h-full rounded-2xl md:rounded-[2rem] overflow-hidden"
        style={{
          background:
            'radial-gradient(120% 90% at 75% 35%, #2a2418 0%, #14120d 45%, #0a0a0a 100%)',
        }}
      >
        <div className="noise-overlay absolute inset-0 opacity-[0.25] mix-blend-overlay pointer-events-none" />

        <nav
          aria-label="Main"
          className="absolute top-0 left-1/2 -translate-x-1/2 z-20 bg-black rounded-b-2xl md:rounded-b-3xl px-4 py-2.5 md:px-8"
        >
          <ul className="flex items-center gap-3 sm:gap-6 md:gap-10">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className="text-[11px] sm:text-xs md:text-sm whitespace-nowrap text-[#E1E0CC]/75 hover:text-[#E1E0CC] transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* 3D card: top half on phones, right half on desktop */}
        <div className="absolute inset-x-0 top-10 h-[52%] lg:top-0 lg:h-full lg:left-[47%]">
          {gl ? (
            <Suspense fallback={<StaticCard />}>
              <CardScene reduced={reduced} active={active} />
            </Suspense>
          ) : (
            <StaticCard />
          )}
          <p className="hidden lg:block absolute bottom-10 left-1/2 -translate-x-1/2 text-[11px] uppercase tracking-[0.25em] text-[#E1E0CC]/40 pointer-events-none">
            Click the card · move your mouse
          </p>
        </div>

        <div className="absolute bottom-0 left-0 right-0 lg:right-auto lg:w-[52%] px-6 sm:px-10 md:px-14 pb-8 md:pb-14 pointer-events-none">
          <motion.p
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease }}
            className="text-[#E1E0CC]/60 text-[11px] sm:text-xs uppercase tracking-[0.25em] mb-5"
          >
            Rezwan Islam Nahid · Product designer · Remote
          </motion.p>
          <motion.h1
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.3, ease }}
            className="text-[#E1E0CC] text-[11vw] sm:text-6xl md:text-7xl xl:text-[5.6rem] font-normal leading-[0.92] tracking-[-0.035em]"
          >
            I design AI products people{' '}
            <span className="font-serif italic">love</span> to use.
          </motion.h1>
          <motion.p
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5, ease }}
            className="text-[#E1E0CC]/65 text-sm md:text-base max-w-md mt-6 leading-relaxed"
          >
            Mobile-first product design, AI-native prototypes and design systems —
            built with Claude and Figma, tested with real users and real numbers.
          </motion.p>
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.65, ease }}
            className="flex flex-wrap gap-3 mt-7 pointer-events-auto"
          >
            <a
              href="#impact"
              className="group inline-flex items-center gap-2 hover:gap-3 transition-all bg-primary rounded-full pl-5 sm:pl-6 pr-1.5 py-1.5"
            >
              <span className="text-black font-medium text-sm sm:text-base">
                See case studies
              </span>
              <span className="bg-black rounded-full w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5 text-[#E1E0CC]" />
              </span>
            </a>
            <a
              href="/Rezwan_Islam_Nahid_CV.pdf"
              download
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 border border-[#E1E0CC]/25 text-[#E1E0CC] text-sm sm:text-base hover:bg-white/5 transition-colors"
            >
              Download CV
              <ArrowRight className="w-4 h-4" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
