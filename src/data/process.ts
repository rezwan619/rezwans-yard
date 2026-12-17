/*
 * The five stages of the process section, kept short on purpose.
 * "summary", "me" and "ai" are DRAFTS based on Rezwan's earlier copy.
 * Rezwan to confirm before the site goes live.
 */
export interface Stage {
  num: string
  title: string
  when: string
  summary: string
  me: string
  ai: string
}

export const STAGES: Stage[] = [
  {
    num: '01',
    title: 'Frame',
    when: 'Day 1',
    summary: 'Find the real problem before designing anything.',
    me: 'Pick the problem and the number that proves it is solved.',
    ai: 'Sums up the data and session recordings.',
  },
  {
    num: '02',
    title: 'Explore',
    when: 'Day 1 to 2',
    summary: 'Several directions in hours, not days.',
    me: 'Judge taste and fit, then choose with the team.',
    ai: 'Generates flows, screens and visuals fast.',
  },
  {
    num: '03',
    title: 'Prototype',
    when: 'Day 3 to 4',
    summary: 'A working prototype in front of users the same week.',
    me: 'Decide what to test and run the sessions.',
    ai: 'Builds the clickable prototype with real wait states.',
  },
  {
    num: '04',
    title: 'Systemise',
    when: 'Day 5',
    summary: 'The winner becomes components and tokens in Figma.',
    me: 'Build the components, variants and tokens.',
    ai: 'Reads the token names, so new screens stay on-system.',
  },
  {
    num: '05',
    title: 'Ship & measure',
    when: 'Week 2 onward',
    summary: 'Ship it, test it, and let the data pick the next step.',
    me: 'Write the handoff and read the test results.',
    ai: 'Drafts edge cases and sums up the results.',
  },
]
