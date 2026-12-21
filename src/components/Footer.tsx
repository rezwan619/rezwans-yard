import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'

const YEAR = new Date().getFullYear()

// The cliff-top video from the first version of the hero.
const VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260405_170732_8a9ccda6-5cff-4628-b164-059c500a2b41.mp4'

const LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rezwannahid' },
  { label: 'Dribbble', href: 'https://dribbble.com/rezwandesign' },
  { label: 'Email', href: 'mailto:rezwannahid1996@gmail.com' },
  { label: 'WhatsApp', href: 'https://wa.me/8801775201332' },
]

const NAV = [
  { label: 'Work', href: '#works' },
  { label: 'Case studies', href: '#impact' },
  { label: 'Process', href: '#process' },
]

export default function Footer() {
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()

  // Play the video only while the footer is on screen.
  useEffect(() => {
    const v = video.current
    if (!v || reduced) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {})
        else v.pause()
      },
      { rootMargin: '200px' },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [reduced])

  return (
    <footer id="contact" className="bg-black px-3 md:px-6 pb-3 md:pb-6">
      <div className="relative rounded-2xl md:rounded-[2rem] overflow-hidden bg-[#0a0a0a]">
        <video
          ref={video}
          src={VIDEO}
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="noise-overlay absolute inset-0 opacity-[0.7] mix-blend-overlay pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/85 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 sm:px-10 md:px-14 pt-20 md:pt-28 pb-10 md:pb-14">
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-12 gap-6 md:gap-8 pb-12 md:pb-16 border-b border-[#E1E0CC]/20"
          >
            <div className="col-span-12 lg:col-span-7">
              <p className="text-[#E1E0CC]/75 text-sm uppercase tracking-[0.25em] mb-4">
                Have something to ship?
              </p>
              <h2
                className="display-heading text-4xl sm:text-5xl md:text-6xl lg:text-7xl"
                style={{ color: '#E1E0CC' }}
              >
                Let's build a{' '}
                product
                <br />
                people{' '}
                love.
              </h2>
            </div>
            <div className="col-span-12 lg:col-span-5 lg:pt-4 flex flex-col gap-4">
              <a
                href="mailto:rezwannahid1996@gmail.com"
                className="group inline-flex items-center gap-2 hover:gap-3 transition-all bg-primary rounded-full pl-5 sm:pl-6 pr-1.5 py-1.5 self-start"
              >
                <span className="text-black font-medium text-sm sm:text-base">
                  rezwannahid1996@gmail.com
                </span>
                <span className="bg-black rounded-full w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ArrowUpRight
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    style={{ color: '#E1E0CC' }}
                  />
                </span>
              </a>
              <p className="text-[#E1E0CC]/80 text-sm max-w-sm leading-relaxed">
                Remote, with daily overlap with US Eastern hours. Worked with teams
                across the US, UAE, UK, Australia and Europe. Replies within one
                business day.
              </p>
            </div>
          </motion.div>

          <div className="grid grid-cols-12 gap-x-6 gap-y-10 md:gap-8 pt-10 md:pt-12 items-start md:items-end">
            <div className="col-span-12 md:col-span-5">
              <p
                className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-[-0.04em]"
                style={{ color: '#E1E0CC' }}
              >
                Rezwan's yard
                <sup className="text-[0.31em] -top-[1em] relative ml-0.5">
                  *
                </sup>
              </p>
              <p className="text-[#E1E0CC]/75 text-sm mt-3 max-w-sm">
                The portfolio of Rezwan Islam Nahid, product designer for
                AI-native consumer products.
              </p>
            </div>

            <div className="col-span-6 md:col-span-3">
              <p className="text-[#E1E0CC]/70 text-sm uppercase tracking-[0.25em] mb-4">
                Sitemap
              </p>
              <ul className="md:space-y-1">
                {NAV.map((n) => (
                  <li key={n.label}>
                    <a
                      href={n.href}
                      className="inline-block py-2 md:py-1 text-primary text-[15px] md:text-sm hover:text-white transition-colors"
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-6 md:col-span-4">
              <p className="text-[#E1E0CC]/70 text-sm uppercase tracking-[0.25em] mb-4">
                Elsewhere
              </p>
              <ul className="md:space-y-1">
                {LINKS.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 md:py-1 text-primary text-[15px] md:text-sm hover:text-white transition-colors inline-flex items-center gap-1.5 group"
                    >
                      {l.label}
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-12 md:mt-16 pt-6 border-t border-[#E1E0CC]/20">
            <p className="text-[#E1E0CC]/70 text-sm">
              © {YEAR} Rezwan Islam Nahid. All rights reserved.
            </p>
            <p className="text-[#E1E0CC]/70 text-sm">
              Designed in Figma. Built with Claude Code, React and three.js.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
