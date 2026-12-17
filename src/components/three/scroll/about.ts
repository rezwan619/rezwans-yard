// Lays out "About me" as a signed letter that the quill writes on the parchment, and
// picks the sand grains that will blow away from its strokes.

import { ABOUT_BODY, ABOUT_EYEBROW, ABOUT_HEADLINE, ABOUT_SIGNATURE } from '../../../data/about'
import { F_BODY, F_CAPS, F_READ, F_SIG, RH, RW, SS, TH, TW, lineMaker, renderLines, timeLines, toLocal, type InkLine } from './ink'

export interface AboutLayout {
  ink: Uint8Array<ArrayBuffer> // RG: dark ink, red ink
  idx: Uint8Array<ArrayBuffer> // R: line index + 1
  /** the letter as quill strokes, in writing order */
  lines: InkLine[]
  /** local box around the letter: x0, y0 (bottom), x1, y1 (top) */
  box: [number, number, number, number]
  /** sand grains: home position (local xy) */
  grains: Float32Array
  /** per grain: random, random, dust (0 = grain, 1 = fine dust) */
  seeds: Float32Array
}

export const MAX_ABOUT_LINES = 32
const GRAINS = 90000

type Word = { text: string; italic: boolean; red: boolean; w: number; space: number }

export function buildAboutLayout(): AboutLayout {
  const lines: InkLine[] = []
  const { make, meas } = lineMaker(lines)

  // Wrap mixed-style text into lines of words.
  const wrap = (parts: { text: string; italic: boolean; red: boolean }[], size: number, maxW: number, family = F_BODY) => {
    const words: Word[] = []
    for (const p of parts) {
      meas.font = `${p.italic ? 'italic ' : ''}${size}px ${family}`
      const space = meas.measureText(' ').width
      for (const t of p.text.split(' ')) words.push({ text: t, italic: p.italic, red: p.red, w: meas.measureText(t).width, space })
    }
    const out: Word[][] = []
    let cur: Word[] = []
    let w = 0
    for (const wd of words) {
      const add = (cur.length ? cur[cur.length - 1].space : 0) + wd.w
      if (cur.length && w + add > maxW) {
        out.push(cur)
        cur = [wd]
        w = wd.w
      } else {
        cur.push(wd)
        w += add
      }
    }
    if (cur.length) out.push(cur)
    return out
  }

  // One centred line becomes one quill stroke per style run (dark, then red italic, ...).
  const placeLine = (kind: 'head' | 'body', line: Word[], base: number, size: number, family = F_BODY) => {
    const lw = line.reduce((acc, wd, i) => acc + wd.w + (i ? line[i - 1].space : 0), 0)
    let x = (TW - lw) / 2
    let i = 0
    while (i < line.length) {
      let j = i
      let text = line[i].text
      while (j + 1 < line.length && line[j + 1].italic === line[i].italic && line[j + 1].red === line[i].red) {
        j++
        text += ' ' + line[j].text
      }
      const l = make(kind, text, family, size, line[i].italic, line[i].red, x, base)
      x += l.w + (j + 1 < line.length ? line[j].space : 0)
      i = j + 1
    }
    return lw
  }

  const HEAD = 90
  const HEAD_LH = 108
  const BODY = 51
  const BODY_LH = 84
  const EYEBROW = 56
  const SIG = 220
  const headLines = wrap(ABOUT_HEADLINE.map((h) => ({ text: h.text, italic: !!h.em, red: !!h.em })), HEAD, 1900)
  // Balanced paragraph: the narrowest width that keeps the same number of lines,
  // so the last line is never a lonely word or two.
  const bodyPart = [{ text: ABOUT_BODY, italic: false, red: false }]
  let bodyLines = wrap(bodyPart, BODY, 2080, F_READ)
  for (let w = 2060; w > 1500; w -= 20) {
    const tryLines = wrap(bodyPart, BODY, w, F_READ)
    if (tryLines.length > bodyLines.length) break
    bodyLines = tryLines
  }

  const total = EYEBROW + 70 + headLines.length * HEAD_LH + 40 + 60 + bodyLines.length * BODY_LH + 70 + SIG * 0.7
  let y = TH / 2 - total / 2 - 10
  const topY = y - 20

  y += EYEBROW
  make('eyebrow', ABOUT_EYEBROW, F_CAPS, EYEBROW, false, true, 'center', y)
  y += 70
  let minX = TW
  let maxX = 0
  for (const l of headLines) {
    y += HEAD_LH * 0.82
    const lw = placeLine('head', l, y, HEAD)
    minX = Math.min(minX, (TW - lw) / 2)
    maxX = Math.max(maxX, (TW + lw) / 2)
    y += HEAD_LH * 0.18
  }
  y += 40
  make('divider', '', F_BODY, 30, false, true, 'center', y)
  y += 60
  let bodyRight = 0
  for (const l of bodyLines) {
    y += BODY_LH * 0.8
    const lw = placeLine('body', l, y, BODY, F_READ)
    minX = Math.min(minX, (TW - lw) / 2)
    maxX = Math.max(maxX, (TW + lw) / 2)
    bodyRight = Math.max(bodyRight, (TW + lw) / 2)
    y += BODY_LH * 0.2
  }
  // Signature, bottom right, with a flourish swept under it.
  y += 70 + SIG * 0.55
  meas.font = `${SIG}px ${F_SIG}`
  const sw = meas.measureText(ABOUT_SIGNATURE).width
  const sx = bodyRight - sw + 10
  make('sig', ABOUT_SIGNATURE, F_SIG, SIG, false, false, sx, y)
  make('swash', '', F_BODY, sw * 1.1, false, false, sx - sw * 0.08, y + 40)
  const bottomY = y + 80

  const { ink, idx } = renderLines(lines)
  timeLines(lines)

  // Sand grains sit on the ink strokes (textures start at the bottom row).
  const cand: number[] = []
  for (let i = 0; i < RW * RH; i++) if (ink[i * 2] > 120 || ink[i * 2 + 1] > 120) cand.push(i)
  const grains = new Float32Array(GRAINS * 3)
  const seeds = new Float32Array(GRAINS * 3)
  for (let g = 0; g < GRAINS; g++) {
    const k = cand[(Math.random() * cand.length) | 0]
    const cy = (RH - 1 - Math.floor(k / RW) + Math.random()) / SS
    const cx = ((k % RW) + Math.random()) / SS
    const [lx, ly] = toLocal(cx, cy)
    grains.set([lx, ly, 0], g * 3)
    seeds.set([Math.random(), Math.random(), Math.random() < 0.38 ? 1 : 0], g * 3)
  }

  const [bx0, by1] = toLocal(minX - 40, topY)
  const [bx1, by0] = toLocal(maxX + 40, bottomY)
  return { ink, idx, lines, box: [bx0, by0, bx1, by1], grains, seeds }
}
