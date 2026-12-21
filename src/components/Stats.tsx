import { useEffect, useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

interface Stat {
  label: string
  value: string
  desc: string
}

const STATS: Stat[] = [
  {
    label: 'Delivered',
    value: '80+',
    desc: 'Projects shipped across DTC, e-commerce, SaaS, and fintech.',
  },
  {
    label: 'Lift',
    value: '+8%',
    desc: 'Landing-page conversion lift from A/B-tested offers, headlines, and CTAs.',
  },
  {
    label: 'Faster',
    value: '~40%',
    desc: 'Faster design production from a reusable Figma design-system workflow.',
  },
  {
    label: 'Tenure',
    value: '~5',
    desc: 'Years designing web and mobile products, end to end.',
  },
]

const RADIUS = 32 // matches rounded-[2rem]

/** the border as a list of points, 1 px apart, clockwise from the top-left */
function borderPath(w: number, h: number, r: number) {
  const pts: [number, number][] = []
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)))
    for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n])
  }
  const arc = (cx: number, cy: number, a0: number) => {
    const n = Math.max(1, Math.round((Math.PI / 2) * r))
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.PI / 2) * (i / n)
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
    }
  }
  line(r, 0, w - r, 0)
  arc(w - r, r, -Math.PI / 2)
  line(w, r, w, h - r)
  arc(w - r, h - r, 0)
  line(w - r, h, r, h)
  arc(r, h - r, Math.PI / 2)
  line(0, h - r, 0, r)
  arc(r, r, Math.PI)
  return pts
}

export default function Stats() {
  const ref = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const reduced = !!useReducedMotion()

  /* a shiny line that runs along the border after the cursor, its tail fading to 0 */
  useEffect(() => {
    const el = card.current
    const cv = canvas.current
    if (!el || !cv) return
    const ctx = cv.getContext('2d')!
    const PAD = 24 // canvas spills past the card so the glow is not cut off
    let path: [number, number][] = []
    let P = 1
    let raf = 0
    let last = performance.now()
    let want = 0 // how lit the line should be, 0..1
    let lit = 0
    let target = -1 // arc position the head chases, px along the border
    let head = -1
    let tail = -1
    let dir = 1

    const wrap = (d: number) => ((((d + P / 2) % P) + P) % P) - P / 2
    const at = (s: number) => path[((Math.round(s) % P) + P) % P]

    const resize = () => {
      const r = el.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round((w + PAD * 2) * dpr)
      cv.height = Math.round((h + PAD * 2) * dpr)
      cv.style.width = `${w + PAD * 2}px`
      cv.style.height = `${h + PAD * 2}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      path = borderPath(w - 1, h - 1, RADIUS).map(([x, y]) => [x + 0.5, y + 0.5])
      P = path.length
      void r
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      lit += (want - lit) * Math.min(1, dt * 5)

      if (target >= 0) {
        if (head < 0) head = tail = target
        const d = wrap(target - head)
        if (Math.abs(d) > 0.5) dir = Math.sign(d)
        head = (head + d * Math.min(1, dt * 9) + P) % P
        tail = (tail + wrap(head - tail) * Math.min(1, dt * 2.6) + P) % P
      }

      const w = el.offsetWidth
      const h = el.offsetHeight
      ctx.clearRect(0, 0, w + PAD * 2, h + PAD * 2)
      if (lit > 0.005 && head >= 0) {
        const len = Math.max(70, Math.min(P * 0.45, Math.abs(wrap(head - tail)) + 70))
        const N = Math.ceil(len / 2)
        ctx.globalCompositeOperation = 'lighter'
        ctx.lineCap = 'round'
        // two passes: a soft wide glow, then the thin bright line
        for (const pass of [0, 1]) {
          for (let i = 0; i < N; i++) {
            const k0 = i / N
            const k1 = (i + 1) / N
            const a = Math.pow(k1, 1.8) * lit // 0 at the tail, full at the head
            const p0 = at(head - dir * len * (1 - k0))
            const p1 = at(head - dir * len * (1 - k1))
            if (!p0 || !p1) continue
            ctx.beginPath()
            ctx.moveTo(p0[0] + PAD, p0[1] + PAD)
            ctx.lineTo(p1[0] + PAD, p1[1] + PAD)
            if (pass === 0) {
              ctx.strokeStyle = `rgba(242,169,59,${0.16 * a})`
              ctx.lineWidth = 7
            } else {
              const warm = 1 - k1 // cream at the head, amber along the tail
              ctx.strokeStyle = `rgba(255,${Math.round(246 - 60 * warm)},${Math.round(228 - 150 * warm)},${0.95 * a})`
              ctx.lineWidth = 1.6
            }
            ctx.stroke()
          }
        }
        // a bright point at the head
        const hp = at(head)
        if (hp) {
          const x = hp[0] + PAD
          const y = hp[1] + PAD
          const g = ctx.createRadialGradient(x, y, 0, x, y, 16)
          g.addColorStop(0, `rgba(255,248,235,${0.75 * lit})`)
          g.addColorStop(0.35, `rgba(242,169,59,${0.25 * lit})`)
          g.addColorStop(1, 'rgba(242,169,59,0)')
          ctx.fillStyle = g
          ctx.fillRect(x - 16, y - 16, 32, 32)
        }
        ctx.globalCompositeOperation = 'source-over'
      }

      const settling = Math.abs(wrap(head - tail)) > 0.5 || Math.abs(want - lit) > 0.005
      if (want > 0 || settling) raf = requestAnimationFrame(loop)
      else raf = 0
    }
    const kick = () => {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    }

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      el.style.setProperty('--mx', `${x}px`)
      el.style.setProperty('--my', `${y}px`)
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
      // distance to the border, from inside or outside
      const ox = Math.max(-x, 0, x - r.width)
      const oy = Math.max(-y, 0, y - r.height)
      const dist = inside ? Math.min(x, y, r.width - x, r.height - y) : Math.hypot(ox, oy)
      want = inside ? 1 : Math.max(0, 1 - dist / 160)
      el.style.setProperty('--glow', want > 0 ? '1' : '0')
      if (want > 0 && P > 1) {
        // nearest point on the border path (the card may be tilted a little; close enough)
        const sx = (x / r.width) * el.offsetWidth
        const sy = (y / r.height) * el.offsetHeight
        let best = 0
        let bd = Infinity
        for (let i = 0; i < P; i += 2) {
          const dx = path[i][0] - sx
          const dy = path[i][1] - sy
          const d2 = dx * dx + dy * dy
          if (d2 < bd) {
            bd = d2
            best = i
          }
        }
        target = best
        kick()
      } else if (raf === 0 && lit > 0.005) kick()
      if (!reduced) {
        const rx = inside ? ((y / r.height - 0.5) * -2.4).toFixed(2) : '0'
        const ry = inside ? ((x / r.width - 0.5) * 2.4).toFixed(2) : '0'
        el.style.transform = `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg)`
      }
    }
    const onLeave = () => {
      want = 0
      el.style.setProperty('--glow', '0')
      el.style.transform = 'perspective(1400px) rotateX(0deg) rotateY(0deg)'
      kick()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [reduced])

  return (
    <section className="relative bg-black px-3 md:px-6 pt-3 md:pt-6 pb-16 md:pb-32 overflow-hidden">
      {/* soft colour behind the glass, so the frosting has something to blur */}
      <div aria-hidden className="pointer-events-none absolute left-3 right-3 md:left-6 md:right-6 top-3 md:top-6 bottom-16 md:bottom-32">
        <div className="absolute left-[8%] top-[10%] w-[38%] h-[70%] rounded-full bg-[#9C2A17] opacity-50 blur-[90px]" />
        <div className="absolute right-[10%] top-[25%] w-[26%] h-[55%] rounded-full bg-[#F2A93B] opacity-[0.18] blur-[90px]" />
        <div className="absolute left-[42%] top-[30%] w-[22%] h-[50%] rounded-full bg-[#E6DFC8] opacity-[0.07] blur-[80px]" />
      </div>

      <div ref={ref} className="relative">
        <div
          ref={card}
          className="glass-card relative rounded-[1.5rem] md:rounded-[2rem] px-5 sm:px-10 md:px-14 py-8 sm:py-12 md:py-16 transition-transform duration-300 ease-out will-change-transform"
        >
                    {/* faint light inside the glass under the cursor */}
          <div aria-hidden className="glass-sheen pointer-events-none absolute inset-0 rounded-[inherit]" />
          {/* the light line on the border */}
          <canvas
            ref={canvas}
            aria-hidden
            className="pointer-events-none absolute -left-6 -top-6"
          />

          <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8 sm:gap-x-8 sm:gap-y-10 lg:gap-0">
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ y: 24, opacity: 0 }}
                animate={inView ? { y: 0, opacity: 1 } : {}}
                transition={{
                  duration: 0.7,
                  delay: i * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`relative px-0 sm:px-2 lg:px-8 ${i > 0 ? 'lg:border-l lg:border-white/10' : ''}`}
              >
                <p className="text-[#E1E0CC]/55 text-sm mb-2 sm:mb-4">{s.label}</p>
                <p
                  className="font-serif italic text-[2.6rem] sm:text-6xl md:text-7xl leading-none mb-3 sm:mb-5"
                  style={{ color: '#E1E0CC' }}
                >
                  {s.value}
                </p>
                <p className="text-[#E1E0CC]/70 text-sm max-w-[16rem] leading-snug">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
