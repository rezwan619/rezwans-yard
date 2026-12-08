import { useRef } from 'react'
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion'
import WordsPullUpMultiStyle from './WordsPullUpMultiStyle'

const BODY_TEXT =
  'For nearly five years, I have worked with DTC, SaaS, fintech, and e-commerce brands from the UAE to the US — at ApexCRO, Loudface, and Creative Aliens. I design conversion-led landing pages, AI product visuals, and UGC-style video with Figma, Midjourney, Higgsfield, and CapCut, then refine each idea with A/B tests — including an 8% landing-page conversion lift.'

interface AnimatedLetterProps {
  char: string
  progress: MotionValue<number>
  range: [number, number]
}

function AnimatedLetter({ char, progress, range }: AnimatedLetterProps) {
  const opacity = useTransform(progress, range, [0.2, 1])
  return (
    <motion.span style={{ opacity }} className="inline">
      {char}
    </motion.span>
  )
}

export default function About() {
  const ref = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.8', 'end 0.2'],
  })

  const chars = BODY_TEXT.split('')

  return (
    <section className="bg-black py-24 md:py-32 px-4 md:px-6">
      <div className="bg-[#101010] rounded-2xl md:rounded-[2rem] max-w-6xl mx-auto px-6 sm:px-10 md:px-16 py-20 md:py-28 text-center">
        <p className="text-primary text-[10px] sm:text-xs uppercase tracking-[0.25em] mb-8 md:mb-12">
          Performance creative
        </p>

        <WordsPullUpMultiStyle
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl max-w-3xl mx-auto leading-[0.95] sm:leading-[0.9]"
          segments={[
            { text: 'I am Rezwan Islam Nahid,', className: 'font-normal' },
            {
              text: 'a performance creative designer.',
              className: 'italic font-serif font-normal',
            },
            {
              text: 'Fluent in conversion-led UX/UI, AI marketing visuals, and UGC-style video — creative built to test and to sell.',
              className: 'font-normal',
            },
          ]}
        />

        <p
          ref={ref}
          className="mt-10 md:mt-14 text-xs sm:text-sm md:text-base max-w-3xl mx-auto"
          style={{ color: '#DEDBC8', lineHeight: 1.6 }}
        >
          {chars.map((c, i) => {
            const charProgress = i / chars.length
            return (
              <AnimatedLetter
                key={i}
                char={c}
                progress={scrollYProgress}
                range={[
                  Math.max(0, charProgress - 0.1),
                  Math.min(1, charProgress + 0.05),
                ]}
              />
            )
          })}
        </p>
      </div>
    </section>
  )
}
