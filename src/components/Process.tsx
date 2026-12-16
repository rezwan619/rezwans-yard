import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'

interface Step {
  num: string
  title: string
  desc: string
}

const STEPS: Step[] = [
  {
    num: '01',
    title: 'Frame',
    desc: 'Brief, funnel data and session recordings go into one shared Claude project, so anyone on the team can pick up the context — including the AI.',
  },
  {
    num: '02',
    title: 'Explore',
    desc: 'Several directions in hours, not days: Claude for flows and screens, Midjourney and GPT image for visual exploration. Rough work shared early.',
  },
  {
    num: '03',
    title: 'Prototype',
    desc: 'A working, clickable prototype built with Claude in React or HTML — real flows, real wait states — in front of users the same week.',
  },
  {
    num: '04',
    title: 'Systemise',
    desc: 'The winning direction goes into Figma: auto layout, variants and variables, with token names Claude can read, so the next AI screen is on-system.',
  },
  {
    num: '05',
    title: 'Ship & measure',
    desc: 'Handoff specs engineers build from without a meeting, then A/B tests and funnel data decide what to improve next.',
  },
]

interface RowProps {
  step: Step
  index: number
}

function StepRow({ step, index }: RowProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <motion.div
      ref={ref}
      initial={{ y: 30, opacity: 0 }}
      animate={inView ? { y: 0, opacity: 1 } : {}}
      transition={{
        duration: 0.7,
        delay: index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="grid grid-cols-12 gap-4 md:gap-8 py-8 md:py-10 border-t border-white/10 group"
    >
      <div className="col-span-2 md:col-span-1">
        <p className="font-serif italic text-2xl sm:text-3xl md:text-4xl text-gray-500 group-hover:text-primary transition-colors">
          {step.num}
        </p>
      </div>
      <div className="col-span-10 md:col-span-3">
        <h3 className="text-primary text-xl sm:text-2xl md:text-3xl font-medium">
          {step.title}
        </h3>
      </div>
      <div className="col-span-12 md:col-span-7 md:col-start-6">
        <p className="text-gray-400 text-sm sm:text-base leading-relaxed max-w-2xl">
          {step.desc}
        </p>
      </div>
    </motion.div>
  )
}

export default function Process() {
  return (
    <section className="bg-black py-24 md:py-32 px-4 md:px-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16 md:mb-20 flex flex-col items-center gap-1">
          <WordsPullUpMultiStyle
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal"
            segments={[
              { text: 'How the', className: 'text-primary' },
              { text: 'work', className: 'italic font-serif text-primary' },
              { text: 'gets made.', className: 'text-primary' },
            ]}
          />
          <p className="text-gray-500 text-xs sm:text-sm md:text-base mt-4 max-w-md">
            Five phases, AI in every one — not bolted on at the end. One
            designer accountable from prompt to production.
          </p>
        </div>

        <div className="border-b border-white/10">
          {STEPS.map((s, i) => (
            <StepRow key={s.num} step={s} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
