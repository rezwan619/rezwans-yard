// Lays out "About me" as a finished, signed letter on the parchment, renders it to an
// ink mask, and picks the sand grains that will blow away from its strokes.

import { ABOUT_BODY, ABOUT_EYEBROW, ABOUT_HEADLINE, ABOUT_SIGNATURE } from '../../../data/about'
import { F_BODY, F_CAPS, F_TITLE, TH, TW, drawDivider, toLocal } from './ink'

export interface AboutRun {
  text: string
  family: string
  italic: boolean
  size: number
  x: number
  base: number
  ascent: number
  descent: number
}

export interface AboutLayout {
  ink: Uint8Array<ArrayBuffer> // RG: dark ink, red ink
  runs: AboutRun[]
  /** local box around the letter: x0, y0 (bottom), x1, y1 (top) */
  box: [number, number, number, number]
  /** sand grains: home position (local xy) */
  grains: Float32Array
  /** per grain: random, random, dust (0 = grain, 1 = fine dust) */
  seeds: Float32Array
}

const GRAINS = 90000

type Word = { text: string; font: string; family: string; italic: boolean; red: boolean; w: number; space: number }

export function buildAboutLayout(): AboutLayout {
  const c = document.createElement('canvas')
  c.width = TW
  c.height = TH
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const runs: AboutRun[] = []
  const metrics = (font: string, size: number) => {
    ctx.font = font
    const m = ctx.measureText('Hg')
    return { a: m.fontBoundingBoxAscent || size * 0.9, d: m.fontBoundingBoxDescent || size * 0.3 }
  }

  // Wrap mixed-style text into centred lines.
  const wrap = (parts: { text: string; italic: boolean; red: boolean }[], size: number, maxW: number) => {
    const words: Word[] = []
    for (const p of parts) {
      const font = `${p.italic ? 'italic ' : ''}${size}px ${F_BODY}`
      ctx.font = font
      const space = ctx.measureText(' ').width
      for (const t of p.text.split(' ')) words.push({ text: t, font, family: F_BODY, italic: p.italic, red: p.red, w: ctx.measureText(t).width, space })
    }
    const lines: Word[][] = []
    let cur: Word[] = []
    let w = 0
    for (const wd of words) {
      const add = (cur.length ? cur[cur.length - 1].space : 0) + wd.w
      if (cur.length && w + add > maxW) {
        lines.push(cur)
        cur = [wd]
        w = wd.w
      } else {
        cur.push(wd)
        w += add
      }
    }
    if (cur.length) lines.push(cur)
    return lines
  }

  const HEAD = 90
  const HEAD_LH = 108
  const BODY = 50
  const BODY_LH = 74
  const headLines = wrap(ABOUT_HEADLINE.map((h) => ({ text: h.text, italic: !!h.em, red: !!h.em })), HEAD, 1900)
  const bodyLines = wrap([{ text: ABOUT_BODY, italic: false, red: false }], BODY, 2020)

  const EYEBROW = 56
  const SIG = 112
  const total = EYEBROW + 70 + headLines.length * HEAD_LH + 40 + 60 + bodyLines.length * BODY_LH + 30 + SIG
  let y = TH / 2 - total / 2 - 10

  const drawLine = (line: Word[], base: number, size: number) => {
    const lw = line.reduce((acc, wd, i) => acc + wd.w + (i ? line[i - 1].space : 0), 0)
    let x = (TW - lw) / 2
    let run: AboutRun | null = null
    line.forEach((wd, i) => {
      if (i) x += line[i - 1].space
      ctx.font = wd.font
      ctx.fillStyle = wd.red ? 'rgb(0,255,0)' : 'rgb(255,0,0)'
      ctx.fillText(wd.text, x, base)
      if (run && run.italic === wd.italic) run.text += ' ' + wd.text
      else {
        const m = metrics(wd.font, size)
        run = { text: wd.text, family: wd.family, italic: wd.italic, size, x, base, ascent: m.a, descent: m.d }
        runs.push(run)
      }
      x += wd.w
    })
    return lw
  }

  ctx.textBaseline = 'alphabetic'
  // eyebrow
  y += EYEBROW
  {
    const font = `${EYEBROW}px ${F_CAPS}`
    ctx.font = font
    const w = ctx.measureText(ABOUT_EYEBROW).width
    ctx.fillStyle = 'rgb(0,255,0)'
    ctx.fillText(ABOUT_EYEBROW, (TW - w) / 2, y)
    const m = metrics(font, EYEBROW)
    runs.push({ text: ABOUT_EYEBROW, family: F_CAPS, italic: false, size: EYEBROW, x: (TW - w) / 2, base: y, ascent: m.a, descent: m.d })
  }
  y += 70
  let minX = TW
  let maxX = 0
  for (const l of headLines) {
    y += HEAD_LH * 0.82
    const lw = drawLine(l, y, HEAD)
    minX = Math.min(minX, (TW - lw) / 2)
    maxX = Math.max(maxX, (TW + lw) / 2)
    y += HEAD_LH * 0.18
  }
  y += 40
  ctx.save()
  ctx.strokeStyle = 'rgb(0,255,0)'
  ctx.fillStyle = 'rgb(0,255,0)'
  drawDivider(ctx, TW / 2, y)
  ctx.restore()
  y += 60
  let bodyRight = 0
  for (const l of bodyLines) {
    y += BODY_LH * 0.8
    const lw = drawLine(l, y, BODY)
    minX = Math.min(minX, (TW - lw) / 2)
    maxX = Math.max(maxX, (TW + lw) / 2)
    bodyRight = Math.max(bodyRight, (TW + lw) / 2)
    y += BODY_LH * 0.2
  }
  // signature, bottom right, like a signed letter
  y += 30 + SIG * 0.75
  {
    const font = `${SIG}px ${F_TITLE}`
    ctx.font = font
    const w = ctx.measureText(ABOUT_SIGNATURE).width
    const x = bodyRight - w - 40
    ctx.fillStyle = 'rgb(255,0,0)'
    ctx.fillText(ABOUT_SIGNATURE, x, y)
    const m = metrics(font, SIG)
    runs.push({ text: ABOUT_SIGNATURE, family: F_TITLE, italic: false, size: SIG, x, base: y, ascent: m.a, descent: m.d })
  }
  const topY = y - total - 20
  const bottomY = y + SIG * 0.35

  // Ink buffer (rows flipped for the texture) and candidate pixels for grains.
  const data = ctx.getImageData(0, 0, TW, TH).data
  const ink = new Uint8Array(TW * TH * 2)
  const cand: number[] = []
  for (let r = 0; r < TH; r++) {
    const fy = TH - 1 - r
    for (let col = 0; col < TW; col++) {
      const i = (r * TW + col) * 4
      const a = data[i + 3]
      if (!a) continue
      const red = data[i + 1] > data[i]
      ink[(fy * TW + col) * 2 + (red ? 1 : 0)] = a
      if (a > 120) cand.push(r * TW + col)
    }
  }

  const grains = new Float32Array(GRAINS * 3)
  const seeds = new Float32Array(GRAINS * 3)
  for (let g = 0; g < GRAINS; g++) {
    const k = cand[(Math.random() * cand.length) | 0]
    const cy = Math.floor(k / TW) + Math.random()
    const cx = (k % TW) + Math.random()
    const [lx, ly] = toLocal(cx, cy)
    grains.set([lx, ly, 0], g * 3)
    seeds.set([Math.random(), Math.random(), Math.random() < 0.38 ? 1 : 0], g * 3)
  }

  const [bx0, by1] = toLocal(minX - 40, topY)
  const [bx1, by0] = toLocal(maxX + 40, bottomY)
  return { ink, runs, box: [bx0, by0, bx1, by1], grains, seeds }
}
