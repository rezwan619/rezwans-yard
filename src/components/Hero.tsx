import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight } from 'lucide-react'

const BustScene = lazy(() => import('./three/BustScene'))

export const NAV_ITEMS = [
  { label: 'Work', href: '#works' },
  { label: 'Case studies', href: '#impact' },
  { label: 'AI demo', href: '#ai-demo' },
  { label: 'System', href: '#system' },
  { label: 'Contact', href: '#contact' },
]

const STATS = [
  { value: '+8%', label: 'Conversion lift', pos: 'right-[6%] top-[24%]' },
  { value: '~40%', label: 'Faster production', pos: 'right-[9%] top-[50%]' },
  { value: '~5 yrs', label: 'Shipping products', pos: 'left-[12%] top-[60%]' },
]

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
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
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.02 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className="h-[100svh] min-h-[680px] w-full p-3 md:p-6 bg-black">
      <div
        className="relative w-full h-full rounded-2xl md:rounded-[2rem] overflow-hidden"
        style={{ background: 'radial-gradient(90% 80% at 50% 55%, #221d14 0%, #12100c 55%, #0a0a0a 100%)' }}
      >
        <div className="noise-overlay absolute inset-0 opacity-[0.2] mix-blend-overlay pointer-events-none" />

        {/* the bust */}
        <div className="absolute inset-0">
          {gl ? (
            <Suspense fallback={null}>
              <BustScene reduced={reduced} active={active} />
            </Suspense>
          ) : (
            <img
              src="/bust.webp"
              alt="Marble bust of Rezwan Islam Nahid"
              className="absolute left-1/2 -translate-x-1/2 top-[20%] h-[50%] md:top-auto md:bottom-0 md:h-[94%] w-auto opacity-90 grayscale"
            />
          )}
        </div>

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

        <h1 className="sr-only">Rezwan Islam Nahid, product designer</h1>

        {/* top-left: name */}
        <motion.p
          aria-hidden
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.2, ease }}
          className="absolute left-5 sm:left-10 md:left-14 top-16 md:top-24 text-[#E1E0CC] text-[13vw] md:text-[6.4vw] xl:text-[6rem] leading-[0.88] tracking-[-0.045em] pointer-events-none"
        >
          Rezwan
          <br />
          Islam Nahid
        </motion.p>

        {/* floating stats, like small print notes */}
        {STATS.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.9 + i * 0.15 }}
            className={`hidden lg:flex absolute ${s.pos} gap-2.5 pointer-events-none`}
          >
            <span className="w-2.5 h-2.5 mt-[3px] bg-[#E2725B]" />
            <span className="leading-tight">
              <span className="block text-[#E1E0CC] text-sm font-bold">{s.value}</span>
              <span className="block text-[#E1E0CC]/55 text-[10px] uppercase tracking-[0.18em]">{s.label}</span>
            </span>
          </motion.div>
        ))}

        {/* bottom-left: pitch + actions */}
        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6, ease }}
          className="absolute left-5 sm:left-10 md:left-14 bottom-6 md:bottom-12 max-w-[20rem] md:max-w-xs"
        >
          <p className="text-[#E1E0CC]/70 text-[13px] md:text-sm leading-relaxed">
            AI-native product designer. Mobile-first UX, working prototypes built
            with Claude, and design systems in Figma — tested with real numbers.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            <a
              href="#impact"
              className="group inline-flex items-center gap-2 hover:gap-3 transition-all bg-primary rounded-full pl-5 pr-1.5 py-1.5"
            >
              <span className="text-black font-medium text-sm">See case studies</span>
              <span className="bg-black rounded-full w-8 h-8 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowDown className="w-4 h-4 text-[#E1E0CC]" />
              </span>
            </a>
            <a
              href="/Rezwan_Islam_Nahid_CV.pdf"
              download
              className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 border border-[#E1E0CC]/25 text-[#E1E0CC] text-sm hover:bg-white/5 transition-colors"
            >
              CV <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </motion.div>

        {/* bottom-right: role */}
        <motion.p
          aria-hidden
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.35, ease }}
          className="absolute right-5 sm:right-10 md:right-14 bottom-[11.5rem] md:bottom-12 text-right text-[#E1E0CC] text-[12vw] md:text-[6.4vw] xl:text-[6rem] leading-[0.88] tracking-[-0.045em] pointer-events-none"
        >
          Product
          <br />
          <span className="font-serif italic tracking-[-0.02em]">designer.</span>
        </motion.p>

        <p className="hidden md:block absolute left-1/2 -translate-x-1/2 bottom-5 text-[10px] uppercase tracking-[0.3em] text-[#E1E0CC]/35 pointer-events-none">
          Move your cursor across the bust
        </p>
      </div>
    </section>
  )
}
