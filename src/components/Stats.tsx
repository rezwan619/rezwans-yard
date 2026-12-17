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

/** nearest point on the card's rounded border, in card px, plus the outward normal */
function nearestOnBorder(x: number, y: number, w: number, h: number, r: number) {
  const cx = Math.min(Math.max(x, r), w - r)
  const cy = Math.min(Math.max(y, r), h - r)
  const dx = x - cx
  const dy = y - cy
  const d = Math.hypot(dx, dy)
  if (d > 0) return { x: cx + (dx / d) * r, y: cy + (dy / d) * r, nx: dx / d, ny: dy / d }
  // inside: snap to the closest straight edge
  const edges = [
    { d: x, x: 0, y, nx: -1, ny: 0 },
    { d: w - x, x: w, y, nx: 1, ny: 0 },
    { d: y, x, y: 0, nx: 0, ny: -1 },
    { d: h - y, x, y: h, nx: 0, ny: 1 },
  ]
  edges.sort((a, b) => a.d - b.d)
  return edges[0]
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  hue: number
}

export default function Stats() {
  const ref = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const reduced = !!useReducedMotion()

  /* cursor light on the glass rim, glitter along the border, gentle 3D tilt */
  useEffect(() => {
    const el = card.current
    const cv = canvas.current
    if (!el || !cv) return
    const ctx = cv.getContext('2d')!
    const PAD = 24 // canvas spills past the card so sparks can drift out
    const sparks: Spark[] = []
    let raf = 0
    let last = performance.now()
    let near = 0 // 0..1, how close the cursor is to the border
    let target: ReturnType<typeof nearestOnBorder> | null = null
    let carry = 0

    const resize = () => {
      const r = el.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round((r.width + PAD * 2) * dpr)
      cv.height = Math.round((r.height + PAD * 2) * dpr)
      cv.style.width = `${r.width + PAD * 2}px`
      cv.style.height = `${r.height + PAD * 2}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const r = el.getBoundingClientRect()

      // emit glitter near the cursor's spot on the border
      if (!reduced && target && near > 0) {
        carry += dt * 70 * near
        while (carry >= 1) {
          carry -= 1
          const along = (Math.random() - 0.5) * 90
          const tx = -target.ny
          const ty = target.nx
          sparks.push({
            x: target.x + tx * along + (Math.random() - 0.5) * 3,
            y: target.y + ty * along + (Math.random() - 0.5) * 3,
            vx: target.nx * (1 + Math.random() * 6) + tx * (Math.random() - 0.5) * 8,
            vy: target.ny * (1 + Math.random() * 6) + ty * (Math.random() - 0.5) * 8,
            age: 0,
            life: 0.5 + Math.random() * 0.9,
            size: 0.6 + Math.random() * 1.8,
            hue: Math.random(),
          })
        }
      }

      ctx.clearRect(0, 0, r.width + PAD * 2, r.height + PAD * 2)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.age += dt
        if (s.age >= s.life) {
          sparks.splice(i, 1)
          continue
        }
        s.x += s.vx * dt
        s.y += s.vy * dt
        const k = s.age / s.life
        const tw = Math.sin(k * Math.PI) * (0.55 + 0.45 * Math.sin(s.age * 40 + s.hue * 9))
        const x = s.x + PAD
        const y = s.y + PAD
        const col = s.hue < 0.6 ? '255,244,222' : '242,169,59'
        // soft glow
        const g = ctx.createRadialGradient(x, y, 0, x, y, s.size * 5)
        g.addColorStop(0, `rgba(${col},${0.55 * tw})`)
        g.addColorStop(1, `rgba(${col},0)`)
        ctx.fillStyle = g
        ctx.fillRect(x - s.size * 5, y - s.size * 5, s.size * 10, s.size * 10)
        // four-point glint
        ctx.strokeStyle = `rgba(255,250,240,${0.9 * tw})`
        ctx.lineWidth = 0.7
        const L = s.size * 3.2 * tw
        ctx.beginPath()
        ctx.moveTo(x - L, y)
        ctx.lineTo(x + L, y)
        ctx.moveTo(x, y - L)
        ctx.lineTo(x, y + L)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'

      if (sparks.length || near > 0) raf = requestAnimationFrame(loop)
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
      const b = nearestOnBorder(x, y, r.width, r.height, RADIUS)
      const dist = Math.hypot(x - b.x, y - b.y)
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
      near = inside || dist < 140 ? Math.max(0, 1 - dist / 140) : 0
      target = b
      el.style.setProperty('--glow', inside || dist < 200 ? '1' : '0')
      if (!reduced) {
        const rx = inside ? ((y / r.height - 0.5) * -2.4).toFixed(2) : '0'
        const ry = inside ? ((x / r.width - 0.5) * 2.4).toFixed(2) : '0'
        el.style.transform = `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg)`
      }
      if (near > 0) kick()
    }
    const onLeave = () => {
      near = 0
      el.style.setProperty('--glow', '0')
      el.style.transform = 'perspective(1400px) rotateX(0deg) rotateY(0deg)'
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
    <section className="relative bg-black px-3 md:px-6 pt-3 md:pt-6 pb-24 md:pb-32 overflow-hidden">
      {/* soft colour behind the glass, so the frosting has something to blur */}
      <div aria-hidden className="pointer-events-none absolute left-3 right-3 md:left-6 md:right-6 top-3 md:top-6 bottom-24 md:bottom-32">
        <div className="absolute left-[8%] top-[10%] w-[38%] h-[70%] rounded-full bg-[#9C2A17] opacity-50 blur-[90px]" />
        <div className="absolute right-[10%] top-[25%] w-[26%] h-[55%] rounded-full bg-[#F2A93B] opacity-[0.18] blur-[90px]" />
        <div className="absolute left-[42%] top-[30%] w-[22%] h-[50%] rounded-full bg-[#E6DFC8] opacity-[0.07] blur-[80px]" />
      </div>

      <div ref={ref} className="relative">
        <div
          ref={card}
          className="glass-card relative rounded-[2rem] px-6 sm:px-10 md:px-14 py-12 md:py-16 transition-transform duration-300 ease-out will-change-transform"
        >
          {/* rim light that follows the cursor around the border */}
          <div aria-hidden className="glass-rim-wrap pointer-events-none absolute inset-0 rounded-[inherit]">
            <div className="glass-rim absolute rounded-[inherit]" />
          </div>
          {/* faint light inside the glass under the cursor */}
          <div aria-hidden className="glass-sheen pointer-events-none absolute inset-0 rounded-[inherit]" />
          {/* glitter */}
          <canvas
            ref={canvas}
            aria-hidden
            className="pointer-events-none absolute -left-6 -top-6"
          />

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-6 lg:gap-0">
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
                className={`relative px-2 lg:px-8 ${i > 0 ? 'lg:border-l lg:border-white/10' : ''}`}
              >
                <p className="text-[#E1E0CC]/55 text-xs sm:text-sm mb-4">{s.label}</p>
                <p
                  className="font-serif italic text-5xl sm:text-6xl md:text-7xl leading-none mb-5"
                  style={{ color: '#E1E0CC' }}
                >
                  {s.value}
                </p>
                <p className="text-[#E1E0CC]/70 text-xs sm:text-sm max-w-[16rem] leading-snug">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
