/*
 * The five stages of the process section.
 * "desc" is Rezwan's existing copy. "when", "me", "ai", "input" and "output" are DRAFTS
 * that describe the usual workflow. Rezwan to confirm before the site goes live.
 */
export interface Stage {
  num: string
  title: string
  when: string
  desc: string
  input: string[]
  me: string
  ai: string
  output: string
}

export const STAGES: Stage[] = [
  {
    num: '01',
    title: 'Frame',
    when: 'Day 1',
    desc: 'Brief, funnel data and session recordings go into one shared Claude project, so anyone on the team can pick up the context, including the AI.',
    input: ['Brief', 'Funnel data', 'Session recordings'],
    me: 'Find the real problem and the one number that proves it is solved.',
    ai: 'Sums up recordings and data, spots patterns, and keeps the context for the whole team.',
    output: 'A one-page problem statement in a shared Claude project',
  },
  {
    num: '02',
    title: 'Explore',
    when: 'Day 1 to 2',
    desc: 'Several directions in hours, not days: Claude for flows and screens, Midjourney and GPT image for visual exploration. Rough work shared early.',
    input: ['Problem statement', 'Brand', 'References'],
    me: 'Set the direction, judge taste and fit, and share rough work early.',
    ai: 'Generates flows, screens and visual options in minutes.',
    output: 'Three distinct directions, one chosen with the team',
  },
  {
    num: '03',
    title: 'Prototype',
    when: 'Day 3 to 4',
    desc: 'A working, clickable prototype built with Claude in React or HTML (real flows, real wait states) in front of users the same week.',
    input: ['Chosen direction', 'Test scenarios'],
    me: 'Decide what to test, write the scenarios, and run the sessions.',
    ai: 'Builds a working prototype in React or HTML, with real wait states.',
    output: 'A clickable prototype in front of users the same week',
  },
  {
    num: '04',
    title: 'Systemise',
    when: 'Day 5',
    desc: 'The winning direction goes into Figma: auto layout, variants and variables, with token names Claude can read, so the next AI screen is on-system.',
    input: ['Tested prototype', 'Existing system'],
    me: 'Turn the winner into components, variants and tokens.',
    ai: 'Reads the token names, so the next AI-made screen stays on-system.',
    output: 'Figma components with tokens that people and AI read the same way',
  },
  {
    num: '05',
    title: 'Ship & measure',
    when: 'Week 2 onward',
    desc: 'Handoff specs engineers build from without a meeting, then A/B tests and funnel data decide what to improve next.',
    input: ['Components', 'Specs', 'Success metric'],
    me: 'Write the handoff, QA the build, and read the test results.',
    ai: 'Drafts edge cases and sums up test results.',
    output: 'A live release, and data that decides the next change',
  },
]
