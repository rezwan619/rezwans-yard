import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll } from 'framer-motion'
import { ArrowDown } from 'lucide-react'

const BustScene = lazy(() => import('./three/BustScene'))

export const NAV_ITEMS = [
  { label: 'Work', href: '#works' },
  { label: 'Case studies', href: '#impact' },
  { label: 'AI demo', href: '#ai-demo' },
  { label: 'System', href: '#system' },
  { label: 'Contact', href: '#contact' },
]

const STATS: { value: string; label: string; pos: string; href?: string }[] = [
  { value: '+8%', label: 'Conversion lift', pos: 'right-[7%] top-[24%]' },
  { value: '~40%', label: 'Faster production', pos: 'right-[9%] top-[52%]' },
  { value: '~5 yrs', label: 'Shipping products', pos: 'left-[10%] top-[63%]' },
  { value: 'AI-native', label: 'Workflow', pos: 'left-[5%] top-[42%]' },
  { value: 'Mobile-first', label: 'Approach', pos: 'right-[20%] top-[38%]' },
  { value: 'Design systems', label: 'Craft', pos: 'left-[21%] top-[51%]' },
  {
    value: 'rezwannahid1996@gmail.com',
    label: 'Email me',
    pos: 'right-[5%] top-[11%]',
    href: 'mailto:rezwannahid1996@gmail.com',
  },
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

  // The hero stays pinned while you scroll through it; that scroll breaks the bust.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })

  // Stop drawing the 3D scene when it is off screen, to save battery.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.02 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className={`relative w-full bg-black ${reduced ? '' : 'h-[260svh]'}`}>
      <div className="sticky top-0 h-[100svh] min-h-[680px] w-full p-3 md:p-6">
      <div
        className="relative w-full h-full rounded-2xl md:rounded-[2rem] overflow-hidden"
        style={{ background: 'radial-gradient(90% 80% at 50% 50%, #9C2A17 0%, #8A2212 55%, #721A0D 100%)' }}
      >
        <div className="noise-overlay absolute inset-0 opacity-[0.2] mix-blend-overlay pointer-events-none" />

        {/* the bust */}
        <div className="absolute inset-0">
          {gl ? (
            <Suspense fallback={null}>
              <BustScene reduced={reduced} active={active} progress={scrollYProgress} />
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
        {STATS.map((s, i) => {
          const inner = (
            <>
              <span className="w-2.5 h-2.5 mt-[3px] bg-[#F2A93B]" />
              <span className="leading-tight">
                <span className="block text-[#E1E0CC] text-sm font-bold">{s.value}</span>
                <span className="block text-[#E1E0CC]/70 text-[10px] uppercase tracking-[0.18em]">{s.label}</span>
              </span>
            </>
          )
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.9 + i * 0.12 }}
              className={`hidden lg:block absolute ${s.pos} z-10 ${s.href ? '' : 'pointer-events-none'}`}
            >
              {s.href ? (
                <a href={s.href} className="flex gap-2.5 hover:opacity-80 transition-opacity">
                  {inner}
                </a>
              ) : (
                <div className="flex gap-2.5">{inner}</div>
              )}
            </motion.div>
          )
        })}

        {/* bottom-left: pitch + actions */}
        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6, ease }}
          className="absolute left-5 sm:left-10 md:left-14 bottom-6 md:bottom-12 max-w-[20rem] md:max-w-xs"
        >
          <p className="text-[#E1E0CC]/80 text-[13px] md:text-sm leading-relaxed">
            AI-native product designer. Mobile-first UX, working prototypes built
            with Claude, and design systems in Figma, tested with real numbers.
          </p>
          <div className="mt-5">
            <a
              href="/Rezwan_Islam_Nahid_CV.pdf"
              download
              className="group inline-flex items-center gap-2 hover:gap-3 transition-all bg-primary rounded-full pl-5 pr-1.5 py-1.5"
            >
              <span className="text-black font-medium text-sm">Download CV</span>
              <span className="bg-black rounded-full w-8 h-8 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowDown className="w-4 h-4 text-[#E1E0CC]" />
              </span>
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

      </div>
      </div>
    </section>
  )
}
