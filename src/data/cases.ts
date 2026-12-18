/*
 * Case studies, grouped by the problem they solve (no company or client names).
 * Every fact comes from Rezwan's CV. Rezwan to confirm before the site goes live.
 */
export interface CaseStep {
  title: string
  text: string
}

export interface CaseStudy {
  id: string
  tab: string
  title: string
  metric: string
  metricLabel: string
  /** A two or three word label shown under the big number. */
  metricShort: string
  context: string
  meta: { label: string; value: string }[]
  problem: string
  steps: CaseStep[]
  insight: string
  outcome: string
  tools: string[]
}

export const CASES: CaseStudy[] = [
  {
    id: 'conversion',
    tab: 'Conversion',
    title: 'Turning mobile visitors into buyers',
    metric: '+8%',
    metricShort: 'conversion lift',
    metricLabel: 'landing-page conversion rate, A/B tested',
    context: 'DTC brands, mobile-first traffic',
    meta: [
      { label: 'Role', value: 'UX/UI marketing designer' },
      { label: 'Scope', value: 'Landing pages, offers, product visuals' },
      { label: 'Platform', value: 'Shopify, mobile first' },
      { label: 'Timeline', value: '2025 to 2026' },
    ],
    problem:
      'Shoppers arrived on mobile, but offers were hard to understand and the main action got lost. Interest did not turn into orders.',
    steps: [
      {
        title: 'Start from objections',
        text: 'I turned real customer objections and offer ideas into a list of test hypotheses.',
      },
      {
        title: 'Make the offer easy to compare',
        text: 'Bundles, subscribe-and-save, guarantees and comparisons became clear, side-by-side choices.',
      },
      {
        title: 'One clear action',
        text: 'I fixed the call-to-action hierarchy and placement, so the next step is always obvious on a phone.',
      },
      {
        title: 'Test, then refine',
        text: 'I designed headline, hero, social-proof and offer variants, and kept what the A/B tests proved.',
      },
      {
        title: 'Ship it as designed',
        text: 'I took Figma designs into responsive Shopify pages, with live QA, brand accuracy and correct claim disclosures.',
      },
    ],
    insight: 'Clarity beats persuasion. Most lost sales came from confusion about the offer, not from a lack of desire.',
    outcome: 'Landing-page conversion rose 8% in A/B tests, with less buying friction on mobile.',
    tools: ['Figma', 'Shopify', 'A/B testing', 'Midjourney', 'GPT image', 'Photoshop'],
  },
  {
    id: 'systems',
    tab: 'Design systems',
    title: 'Making every new site faster to build',
    metric: '~40%',
    metricShort: 'faster to build',
    metricLabel: 'faster production for each new site',
    context: 'Consumer and SaaS websites and mobile',
    meta: [
      { label: 'Role', value: 'Senior UX/UI designer, visual lead' },
      { label: 'Scope', value: 'Design system, landing pages, test variants' },
      { label: 'Platform', value: 'Webflow, Shopify, WordPress' },
      { label: 'Timeline', value: '2023 to 2025' },
    ],
    problem:
      'Every new site started from a blank file. Work was slow, quality changed from project to project, and release deadlines were tight.',
    steps: [
      {
        title: 'Build the foundation',
        text: 'I created reusable Figma components, variables and shared styles for the whole team.',
      },
      {
        title: 'Turn wins into patterns',
        text: 'Heroes, landing pages and test variants became repeatable patterns, not one-off designs.',
      },
      {
        title: 'Design from the audience',
        text: 'I led each project from audience flows to production-ready UI, then pre-launch QA.',
      },
      {
        title: 'One system, three platforms',
        text: 'I worked with copywriters and developers to keep the same quality on Webflow, Shopify and WordPress.',
      },
    ],
    insight: 'A design system is a speed tool first. Every reusable decision is one less decision under deadline.',
    outcome: 'New sites took about 40% less time to produce, and A/B-tested heroes raised lead and signup volume.',
    tools: ['Figma components', 'Figma variables', 'Webflow', 'Shopify', 'WordPress'],
  },
  {
    id: 'flows',
    tab: 'Product flows',
    title: 'Removing friction from checkout and onboarding',
    metric: '4',
    metricShort: 'product categories',
    metricLabel: 'product categories: booking, fintech, e-commerce, digital products',
    context: 'Consumer web and mobile products for US clients',
    meta: [
      { label: 'Role', value: 'Product designer' },
      { label: 'Scope', value: 'Information architecture to high-fidelity UI' },
      { label: 'Platform', value: 'Web and mobile' },
      { label: 'Timeline', value: '2022 to 2023' },
    ],
    problem:
      'Users dropped off in checkout and onboarding, the two flows where a product earns or loses its customers.',
    steps: [
      {
        title: 'Map the structure',
        text: 'I mapped the information architecture and wireframed the key flows before any visual design.',
      },
      {
        title: 'Design for both screens',
        text: 'I designed high-fidelity web and mobile UI from one set of reusable components.',
      },
      {
        title: 'Find the friction',
        text: 'I used post-launch feedback and analytics to see exactly where users got stuck.',
      },
      {
        title: 'Explain every decision',
        text: 'I presented the design reasoning to international stakeholders, so changes were approved fast.',
      },
    ],
    insight: 'Launch is the start of design, not the end. The real friction only shows up in live data.',
    outcome: 'Checkout and onboarding flows with higher task completion and less friction.',
    tools: ['Figma', 'Wireframes', 'Analytics', 'User feedback'],
  },
  {
    id: 'ai',
    tab: 'AI-native creative',
    title: 'Exploring creative directions in hours, not weeks',
    metric: 'AI',
    metricShort: 'imagery and video',
    metricLabel: 'imagery and UGC-style video in the everyday workflow',
    context: 'DTC campaigns and marketing pages',
    meta: [
      { label: 'Role', value: 'Designer and creative producer' },
      { label: 'Scope', value: 'Product, packaging and lifestyle visuals, short video' },
      { label: 'Platform', value: 'Landing pages and social' },
      { label: 'Timeline', value: '2025 to 2026' },
    ],
    problem:
      'Testing new creative directions with photo shoots and video production is slow and expensive, so teams test too few ideas.',
    steps: [
      {
        title: 'Explore with AI imagery',
        text: 'I produced hero, product, packaging and lifestyle imagery with Midjourney, GPT image and Photoshop.',
      },
      {
        title: 'Make video without a shoot',
        text: 'I created AI-generated UGC-style short videos with Higgsfield and edited selected clips in CapCut.',
      },
      {
        title: 'Feed the tests',
        text: 'Alternate visual treatments went straight into page and campaign variants for testing.',
      },
      {
        title: 'Prototype with Claude',
        text: 'I build working prototypes with Claude, so ideas are tested with users before anyone writes a spec.',
      },
    ],
    insight: 'AI does not replace taste. It makes ideas cheap enough to test, and the tests decide.',
    outcome: 'More creative directions explored per campaign, with the best ones chosen by real test results.',
    tools: ['Midjourney', 'GPT image', 'Higgsfield', 'CapCut', 'Photoshop', 'Claude'],
  },
]
