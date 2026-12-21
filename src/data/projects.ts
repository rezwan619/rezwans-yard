/*
 * Project write-ups.
 * DRAFT: "brief", "designed" and "year" describe what is visible in each design.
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
  pdf?: string
  brief: string
  designed: string[]
  role?: string
  outcome?: string
}

/* the full design file, shown at the end of the work section */
export const FIGMA_URL =
  'https://www.figma.com/design/75wfIuNcOhQWAjq9f75Pa2/Design-Share?node-id=278-5654&t=Wg43rTOF3J7AhuE8-1'

export const PROJECTS: Project[] = [
  {
    id: 'snaap',
    title: 'SNAAP',
    category: 'E-commerce · Camera store',
    year: '2026',
    cover: '/work/snaap-cover.webp',
    full: '/work/snaap-full.webp',
    brief:
      'An online store for cameras, lenses and gear. It had to sell like a store, but feel like the memories people make with a camera.',
    designed: [
      'Warm, editorial hero with one clear action',
      'Shop by category, from first camera to full kit',
      'A "Cameras that tell a story" moment built around a dated photo',
      'Bestsellers with ratings, sale prices and quick add to cart',
    ],
  },
  {
    id: 'claritymd',
    title: 'ClarityMD',
    category: 'E-commerce · Supplements',
    year: '2026',
    cover: '/work/claritymd-cover.webp',
    full: '/work/claritymd-full.webp',
    brief:
      'A store for a range of daily supplements. Shoppers had to find the right formula for how they feel, without reading every label.',
    designed: [
      'A "What would you like to feel better?" goal picker',
      'Buy box with bundles, subscribe and save, and free gifts',
      'Side-by-side comparison against other brands',
      'Video reviews and results after 30 days',
    ],
  },
  {
    id: 'serene',
    title: 'Serene Herbs',
    category: 'E-commerce · Herbal wellness',
    year: '2026',
    cover: '/work/serene-cover.webp',
    full: '/work/serene-full.webp',
    brief:
      'A store and ad set for a herbal wellness brand. People had to start from what bothers them and land on the right product fast.',
    designed: [
      'Shop by concern: "Start with what\'s bothering you"',
      'A short quiz to find the right formula',
      'Buy 2 Get 1 offer with a clear guarantee',
      'Social ads with AI-made product imagery',
    ],
  },
  {
    id: 'stepprs',
    title: 'Stepprs',
    category: 'E-commerce · Comfort insoles',
    year: '2025',
    cover: '/work/stepprs-cover.webp',
    full: '/work/stepprs-full.webp',
    brief:
      'A store for comfort insoles. A simple product had to earn trust quickly and push shoppers to the right kit.',
    designed: [
      'Bold product hero with proof right under it',
      '"Find the relief that fits you" product range',
      'Video reviews from real customers',
      'Bundles, guarantee and FAQ to remove doubt',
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
]
