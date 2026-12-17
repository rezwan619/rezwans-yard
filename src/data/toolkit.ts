export interface Tool {
  name: string
  /** Short margin note the scroll shows when you hover the tool. */
  note: string
}

export interface ToolGroup {
  label: string
  tools: Tool[]
}

export const TOOLKIT_TITLE = 'The Toolkit'
export const TOOLKIT_SUB =
  'What is open every day, from the first prompt to the A/B test that proves it worked.'

export const TOOL_GROUPS: ToolGroup[] = [
  {
    label: 'Product design',
    tools: [
      { name: 'Figma: auto layout, variants, variables', note: 'Files built to hand off cleanly' },
      { name: 'Design systems + tokens', note: 'One source of truth for every screen' },
      { name: 'Mobile-first + iOS patterns', note: 'Designed for the thumb first' },
      { name: 'Information architecture', note: 'Structure before pixels' },
      { name: 'Interaction design', note: 'States, motion and feedback' },
      { name: 'Accessibility', note: 'Contrast, focus and screen readers' },
    ],
  },
  {
    label: 'AI-native workflow',
    tools: [
      { name: 'Claude + Claude Code', note: 'Working prototypes, and this very site' },
      { name: 'Figma via MCP', note: 'Claude reads and edits the design files' },
      { name: 'Midjourney', note: 'Mood boards and concept images' },
      { name: 'GPT image generation', note: 'Quick visuals and assets' },
      { name: 'Figma AI', note: 'Faster first drafts' },
      { name: 'AI UX: waits, variations, recovery', note: 'Designing for slow or wrong answers' },
    ],
  },
  {
    label: 'Prototype & build',
    tools: [
      { name: 'React + HTML/CSS prototypes', note: 'Real code to test real flows' },
      { name: 'three.js / WebGL', note: 'This scroll, and the marble bust above' },
      { name: 'Framer Motion', note: 'Motion with a purpose' },
      { name: 'Shopify', note: 'Stores and checkout flows' },
      { name: 'Webflow', note: 'Marketing sites, shipped fast' },
      { name: 'WordPress', note: 'Content-heavy sites' },
    ],
  },
  {
    label: 'Research & CRO',
    tools: [
      { name: 'A/B testing', note: 'Every change tested with real numbers' },
      { name: 'Funnel + checkout analysis', note: 'Find where people drop off' },
      { name: 'Session recordings', note: 'Watch what people really do' },
      { name: 'Heuristic reviews', note: 'Quick expert audits' },
      { name: 'Offer + CTA testing', note: 'Words and offers that convert' },
      { name: 'Usability feedback', note: 'Hear it from real users' },
    ],
  },
]
