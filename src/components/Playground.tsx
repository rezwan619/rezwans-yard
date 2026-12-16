import { useState } from 'react'
import { motion } from 'framer-motion'
import { Home, Search, Plus, Heart, User, ChevronRight } from 'lucide-react'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'

const ACCENTS = [
  { name: 'terracotta', value: '#E2725B' },
  { name: 'ink-blue', value: '#3E6C8A' },
  { name: 'sage', value: '#5E7F4F' },
  { name: 'violet', value: '#5B3FE0' },
  { name: 'gold', value: '#C9A44C' },
]

const THEMES = {
  light: { surface: '#F7F3EA', raised: '#FFFFFF', text: '#1C1A15', muted: '#1C1A1599' },
  dark: { surface: '#121212', raised: '#1E1E1E', text: '#F3EEDF', muted: '#F3EEDF99' },
}

type ThemeKey = keyof typeof THEMES

export default function Playground() {
  const [accent, setAccent] = useState(ACCENTS[0])
  const [radius, setRadius] = useState(16)
  const [space, setSpace] = useState(16)
  const [serif, setSerif] = useState(true)
  const [theme, setTheme] = useState<ThemeKey>('light')
  const t = THEMES[theme]

  const tokens = [
    ['color.accent.primary', accent.value],
    ['color.surface.base', t.surface],
    ['color.text.primary', t.text],
    ['radius.card', `${radius}px`],
    ['space.inset', `${space}px`],
    ['type.display.family', serif ? 'Instrument Serif' : 'System Sans'],
  ]

  const display = serif ? 'font-serif italic font-normal' : 'font-bold tracking-tight'
  const spring = { type: 'spring', stiffness: 300, damping: 30 } as const

  return (
    <section id="system" className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14 md:mb-20 flex flex-col items-center gap-1">
          <p className="text-primary/60 text-[11px] uppercase tracking-[0.25em] mb-4">Design system · play with it</p>
          <WordsPullUpMultiStyle
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
            segments={[
              { text: 'One set of tokens.', className: 'text-primary' },
              { text: 'Every screen follows.', className: 'italic font-serif text-primary' },
            ]}
          />
          <p className="text-gray-400 text-sm md:text-base mt-5 max-w-xl">
            I name tokens so people and AI tools read them the same way. Change one
            and the whole screen updates — that is how AI-made screens stay on-system.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* controls */}
          <div className="lg:col-span-5 space-y-8 order-2 lg:order-1">
            <fieldset>
              <legend className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">Accent</legend>
              <div className="flex gap-3">
                {ACCENTS.map((a) => (
                  <button
                    key={a.name}
                    onClick={() => setAccent(a)}
                    aria-label={a.name}
                    aria-pressed={accent.name === a.name}
                    className={`w-10 h-10 rounded-full transition-transform hover:scale-110 ${accent.name === a.name ? 'ring-2 ring-offset-4 ring-offset-black ring-primary' : ''}`}
                    style={{ background: a.value }}
                  />
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="tk-radius" className="flex justify-between text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">
                Corner radius <span className="text-primary normal-case tracking-normal">{radius}px</span>
              </label>
              <input id="tk-radius" type="range" min={0} max={28} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full accent-[#DEDBC8]" />
            </div>

            <div>
              <label htmlFor="tk-space" className="flex justify-between text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">
                Spacing <span className="text-primary normal-case tracking-normal">{space}px</span>
              </label>
              <input id="tk-space" type="range" min={8} max={24} step={4} value={space} onChange={(e) => setSpace(+e.target.value)} className="w-full accent-[#DEDBC8]" />
            </div>

            <div className="flex flex-wrap gap-6">
              <fieldset>
                <legend className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">Display type</legend>
                <div className="inline-flex rounded-full border border-white/10 p-1">
                  {[true, false].map((v) => (
                    <button key={String(v)} onClick={() => setSerif(v)} aria-pressed={serif === v} className={`px-4 py-1.5 rounded-full text-sm ${serif === v ? 'bg-primary text-black' : 'text-primary/70'}`}>
                      {v ? 'Serif' : 'Sans'}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-gray-500 text-[11px] uppercase tracking-[0.25em] mb-3">Mode</legend>
                <div className="inline-flex rounded-full border border-white/10 p-1">
                  {(['light', 'dark'] as ThemeKey[]).map((v) => (
                    <button key={v} onClick={() => setTheme(v)} aria-pressed={theme === v} className={`px-4 py-1.5 rounded-full text-sm capitalize ${theme === v ? 'bg-primary text-black' : 'text-primary/70'}`}>
                      {v}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="rounded-xl bg-[#0d0d0d] border border-white/10 p-4 font-mono text-[12px] leading-6 overflow-x-auto">
              <p className="text-gray-600">{'// tokens.json — read by Figma and by Claude'}</p>
              {tokens.map(([k, v]) => (
                <p key={k}>
                  <span className="text-[#8FA98A]">{k}</span>
                  <span className="text-gray-600">: </span>
                  <motion.span key={v} initial={{ backgroundColor: 'rgba(226,114,91,0.35)' }} animate={{ backgroundColor: 'rgba(226,114,91,0)' }} transition={{ duration: 0.8 }} className="text-primary rounded px-0.5">
                    {v}
                  </motion.span>
                </p>
              ))}
            </div>
          </div>

          {/* phone preview — iOS patterns: large title, list rows, tab bar */}
          <div className="lg:col-span-7 flex justify-center order-1 lg:order-2">
            <motion.div
              layout
              className="w-[320px] sm:w-[340px] rounded-[3rem] border-[10px] border-[#1d1d1d] overflow-hidden shadow-2xl"
              animate={{ backgroundColor: t.surface }}
              transition={spring}
            >
              <div className="h-[640px] flex flex-col" style={{ color: t.text }}>
                <div className="flex justify-center pt-2.5">
                  <div className="w-24 h-6 rounded-full bg-black" />
                </div>
                <div className="flex-1 overflow-hidden" style={{ padding: space }}>
                  <p className="text-[12px] font-bold uppercase tracking-wider" style={{ color: t.muted }}>Tuesday, 16 Dec</p>
                  <p className={`text-[34px] leading-tight ${display}`}>For you</p>

                  <motion.div
                    animate={{ borderRadius: radius, backgroundColor: accent.value }}
                    transition={spring}
                    className="mt-4 relative overflow-hidden text-white"
                    style={{ padding: space }}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">Coming up · 3 days</p>
                    <p className={`text-[26px] leading-[1.05] mt-1 ${display}`}>Maya's birthday</p>
                    <motion.button animate={{ borderRadius: radius * 0.75 }} className="mt-4 bg-white text-black text-[13px] font-bold px-4 py-2">
                      Make a card
                    </motion.button>
                    <div className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/20" />
                  </motion.div>

                  <motion.div animate={{ borderRadius: radius, backgroundColor: t.raised }} transition={spring} className="mt-4 overflow-hidden">
                    {['Thank-you cards', 'Invitations', 'Drafts (2)'].map((row, k) => (
                      <div key={row} className="flex items-center justify-between text-[15px]" style={{ padding: `${space * 0.75}px ${space}px`, borderTop: k ? `1px solid ${t.text}14` : 'none' }}>
                        {row}
                        <ChevronRight className="w-4 h-4" style={{ color: t.muted }} />
                      </div>
                    ))}
                  </motion.div>

                  <div className="mt-4 flex gap-2 flex-wrap">
                    {['Funny', 'Heartfelt', 'Minimal'].map((c, k) => (
                      <motion.span
                        key={c}
                        animate={{ borderRadius: radius, backgroundColor: k === 0 ? accent.value : 'rgba(0,0,0,0)', color: k === 0 ? '#fff' : t.text }}
                        className="text-[13px] px-3 py-1.5 border"
                        style={{ borderColor: k === 0 ? accent.value : `${t.text}26` }}
                      >
                        {c}
                      </motion.span>
                    ))}
                  </div>
                </div>
                <div className="flex justify-around items-center py-3 border-t" style={{ borderColor: `${t.text}14`, background: t.raised }}>
                  {[Home, Search, Plus, Heart, User].map((Icon, k) => (
                    <span key={k} className="w-10 h-10 flex items-center justify-center rounded-full" style={k === 2 ? { background: accent.value, color: '#fff' } : { color: k === 0 ? accent.value : t.muted }}>
                      <Icon className="w-5 h-5" />
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
