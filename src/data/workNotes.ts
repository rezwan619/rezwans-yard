/*
 * Design decisions shown as numbered notes on each full page design.
 * DRAFT: written from what is visible in each design.
 * Rezwan to confirm or correct each note before the site goes live.
 * x and y are positions on the full page image, from 0 to 1.
 */
export interface WorkNote {
  x: number
  y: number
  title: string
  text: string
}

export const WORK_NOTES: Record<string, WorkNote[]> = {
  p1: [
    {
      x: 0.5,
      y: 0.062,
      title: 'The photo sells the object',
      text: 'The product is the architecture, so a full-bleed photo carries the hero. The name is set as big as a street sign.',
    },
    {
      x: 0.62,
      y: 0.083,
      title: 'Proof before the first scroll',
      text: 'Client names sit right under the hero. A buyer sees who already trusts the product before reading any copy.',
    },
    {
      x: 0.3,
      y: 0.234,
      title: 'Four numbers on black',
      text: 'A dark band breaks the page rhythm. Each number answers one buyer question: how many, where, how safe, how long.',
    },
    {
      x: 0.6,
      y: 0.31,
      title: 'Let the buyer compare',
      text: 'A side-by-side table puts old scaffolding sheds next to the new system. The buyer makes the case, line by line.',
    },
    {
      x: 0.35,
      y: 0.91,
      title: 'One concrete promise to close',
      text: 'The last call to action promises layout, rendering and price in 24 hours. It removes the fear of a slow sales process.',
    },
  ],
  p2: [
    {
      x: 0.25,
      y: 0.055,
      title: 'Outcome-led headline',
      text: 'Three outcomes in three short lines. Every audience finds a reason to stay in the first second.',
    },
    {
      x: 0.62,
      y: 0.1,
      title: 'Proof inside the photo grid',
      text: 'Key numbers live inside the photo mosaic. The proof reads as part of the story, not as a separate stats block.',
    },
    {
      x: 0.45,
      y: 0.21,
      title: 'Offers as cards',
      text: 'Each offer is a card with its audience on top. Educators scan one row and pick their path.',
    },
    {
      x: 0.5,
      y: 0.4,
      title: 'One column per audience',
      text: 'Educators, districts and funders have different problems. Three columns let each group read only its own.',
    },
    {
      x: 0.3,
      y: 0.5,
      title: 'A teacher’s voice',
      text: 'A real classroom quote on a strong red band gives the proof a human face and resets attention.',
    },
    {
      x: 0.3,
      y: 0.9,
      title: 'One ask, repeated with intent',
      text: 'The page repeats one call to action. Each time, it follows a section that has earned it.',
    },
  ],
  p3: [
    {
      x: 0.5,
      y: 0.035,
      title: 'Calm on purpose',
      text: 'Money movement feels risky, so the hero uses soft light and open space. The card under the headline shows a real report, not a promise.',
    },
    {
      x: 0.5,
      y: 0.112,
      title: 'Trust badges up front',
      text: 'Compliance badges sit right after the hero, because a finance buyer checks them first.',
    },
    {
      x: 0.45,
      y: 0.19,
      title: 'The team as a credential',
      text: 'The founders’ background appears early. In infrastructure, the team is the first proof that the product works.',
    },
    {
      x: 0.5,
      y: 0.28,
      title: 'Show the problem in the UI',
      text: 'Three product cards show the real pain: manual checks, hidden costs, no proof. The interface explains it better than copy.',
    },
    {
      x: 0.4,
      y: 0.56,
      title: 'Five steps, nothing hidden',
      text: 'A five-step flow turns a complex system into a sequence anyone can follow.',
    },
    {
      x: 0.5,
      y: 0.65,
      title: 'Speak to each buyer',
      text: 'Three audience cards let each team see its own use case without reading the others.',
    },
  ],
  p4: [
    {
      x: 0.5,
      y: 0.024,
      title: 'Answer the fear first',
      text: 'Traders distrust prop firms. The headline answers that fear before anything else: clear terms, real payouts.',
    },
    {
      x: 0.4,
      y: 0.1,
      title: 'Live payout proof',
      text: 'Payout totals sit near the top. For this audience, proof of payment matters more than any feature.',
    },
    {
      x: 0.35,
      y: 0.19,
      title: 'A price configurator',
      text: 'Traders pick the model, platform and account size. Price and rules update live, so they compare without leaving the page.',
    },
    {
      x: 0.55,
      y: 0.29,
      title: 'Rules in plain words',
      text: 'A two-column block of what to expect and what you will not find turns fine print into a promise.',
    },
    {
      x: 0.5,
      y: 0.61,
      title: 'An honest comparison',
      text: 'A table against other firms answers the last question every trader asks before checkout.',
    },
    {
      x: 0.5,
      y: 0.82,
      title: 'Reviews where doubt peaks',
      text: 'Reviews sit just before the final calls to action, at the moment a trader decides.',
    },
  ],
  p5: [
    {
      x: 0.5,
      y: 0.05,
      title: 'The product is the hero',
      text: 'The dashboard leads. Serious researchers want to see the tool before they read about it.',
    },
    {
      x: 0.5,
      y: 0.12,
      title: 'Name the pain in one line',
      text: 'One line says what is wrong with other dashboards: too much noise. The page then shows only the metrics that matter.',
    },
    {
      x: 0.45,
      y: 0.29,
      title: 'A bento grid for features',
      text: 'Four advantages at different sizes. The most important one gets the most space.',
    },
    {
      x: 0.5,
      y: 0.42,
      title: 'A real chart, with tabs',
      text: 'A full chart with metric tabs lets visitors feel the product before they sign up.',
    },
    {
      x: 0.4,
      y: 0.82,
      title: 'Three steps to start',
      text: 'Onboarding appears as three steps with real screens, so starting feels small.',
    },
  ],
}
