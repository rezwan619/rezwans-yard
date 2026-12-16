/*
 * Project write-ups.
 * DRAFT: "brief" and "designed" describe what is visible in each design.
 * Rezwan to confirm or correct each one, and to add "role" and "outcome"
 * (real numbers only). Empty fields are hidden on the site.
 */
export interface Project {
  id: string
  title: string
  category: string
  year: string
  cover: string
  full: string
  pdf: string
  brief: string
  designed: string[]
  role?: string
  outcome?: string
}

export const PROJECTS: Project[] = [
  {
    id: 'p1',
    title: 'Urban Umbrella',
    category: 'Infrastructure · Brand site',
    year: '2026',
    cover: '/work/p1-cover.webp',
    full: '/work/p1-full.webp',
    pdf: '/p1.pdf',
    brief:
      'A brand site for a company that turns construction scaffolding into urban architecture. The site had to make an infrastructure product feel premium — and prove it beats the old way.',
    designed: [
      'Editorial hero and brand story',
      'Proof band with key numbers',
      'Side-by-side comparison against traditional sheds',
      'Project portfolio and client roster',
    ],
  },
  {
    id: 'p2',
    title: 'Eight Strands Literacy',
    category: 'Education · Platform site',
    year: '2025',
    cover: '/work/p2-cover.webp',
    full: '/work/p2-full.webp',
    pdf: '/p2.pdf',
    brief:
      'A platform site for a literacy organisation that serves schools, districts and funders. Three different audiences had to find their own path quickly.',
    designed: [
      'Audience-based navigation into solutions',
      'Problem-to-solution content structure',
      'Testimonials and FAQ to answer objections',
      'One clear call to action, repeated with intent',
    ],
  },
  {
    id: 'p3',
    title: 'Bluefyn',
    category: 'Fintech · SaaS product site',
    year: '2026',
    cover: '/work/p3-cover.webp',
    full: '/work/p3-full.webp',
    pdf: '/p3.pdf',
    brief:
      'A product site for fintech infrastructure. Complex compliance and money-movement tools had to read as simple, calm and trustworthy.',
    designed: [
      'Calm, product-led hero',
      'Product UI cards that explain features',
      'A five-step "how it works" flow',
      'Audience sections for the teams that buy it',
    ],
  },
  {
    id: 'p4',
    title: 'PineX',
    category: 'Trading · Web app + pricing',
    year: '2026',
    cover: '/work/p4-cover.webp',
    full: '/work/p4-full.webp',
    pdf: '/p4.pdf',
    brief:
      'A site for a prop-trading firm with funded accounts. Traders needed to compare plans, prices and rules without friction, then start checkout.',
    designed: [
      'Interactive account and pricing configurator',
      'Plain-language rules section',
      'Competitor comparison table',
      'Social proof and reviews',
    ],
  },
  {
    id: 'p5',
    title: 'Block Horizon',
    category: 'Crypto · Analytics product',
    year: '2025',
    cover: '/work/p5-cover.webp',
    full: '/work/p5-full.webp',
    pdf: '/p5.pdf',
    brief:
      'A product site for a Bitcoin analytics tool. Dense charts and data had to feel approachable for serious researchers.',
    designed: [
      'Product-first hero with live-style UI',
      'Metrics and chart showcase',
      'Three-step onboarding story',
      'Feature suite overview',
    ],
  },
]

/* Case studies built from the facts in Rezwan's CV. */
export interface Story {
  id: string
  company: string
  role: string
  period: string
  metric: string
  metricLabel: string
  problem: string
  process: string[]
  result: string
}

export const STORIES: Story[] = [
  {
    id: 'apex',
    company: 'ApexCRO',
    role: 'UX/UI Marketing Designer',
    period: '2025 – 2026',
    metric: '+8%',
    metricLabel: 'landing-page conversion rate',
    problem:
      'DTC brands like Serene Herbs, KOS, Mode Cold Brew and Sesh were losing buyers on mobile. Offers were unclear and the main action got lost.',
    process: [
      'Turned customer objections into test ideas',
      'Designed headline, hero, social-proof and offer variants',
      'Made bundles, subscribe-and-save and guarantees easy to compare',
      'Explored product imagery fast with Midjourney, GPT image and Photoshop',
      'Took Figma designs into responsive Shopify pages, with live QA',
    ],
    result:
      'A/B tests lifted landing-page conversion by 8%, with less buying friction on mobile.',
  },
  {
    id: 'loudface',
    company: 'Loudface',
    role: 'Senior UX/UI Designer',
    period: '2023 – 2025',
    metric: '~40%',
    metricLabel: 'faster production per new site',
    problem:
      'Each new consumer or SaaS site started from scratch. Work was slow, and quality changed from project to project.',
    process: [
      'Built a reusable Figma system: components, variables and shared styles',
      'Set repeatable patterns for heroes, landing pages and test variants',
      'Led visual design from audience flows to production-ready UI',
      'Worked with writers and developers on Webflow, Shopify and WordPress',
    ],
    result:
      'Production time for new sites dropped by about 40%, and A/B-tested heroes raised lead and signup volume.',
  },
  {
    id: 'aliens',
    company: 'Creative Aliens',
    role: 'Product Designer',
    period: '2022 – 2023',
    metric: '↑',
    metricLabel: 'task completion in checkout + onboarding',
    problem:
      'US booking, fintech and e-commerce products had friction in checkout and onboarding, where users dropped off.',
    process: [
      'Mapped information architecture and wireframed the key flows',
      'Designed high-fidelity web and mobile UI',
      'Used post-launch feedback and analytics to find friction',
      'Presented design reasoning to international stakeholders',
    ],
    result:
      'Checkout and onboarding flows with higher task completion and less friction.',
  },
]
