// Lays out the toolkit text on the parchment and renders it as an ink mask.
// Every glyph pixel also gets a "line index", so the shader can reveal the ink
// stroke by stroke as the quill moves along each line.

import { TOOL_GROUPS, TOOLKIT_SUB, TOOLKIT_TITLE } from '../../../data/toolkit'

// World size of the sheet and the rolls.
export const PW = 7.2 // paper width
export const PH = 6.0 // full paper height (the rest sits on the rolls)
export const H_OPEN = 4.7 // distance between roll centres when open
export const R_CLOSED = 0.3
export const R_OPEN = 0.22

// Ink texture size (canvas px).
export const TW = 2560
export const TH = Math.round((TW * PH) / PW)
export const PX = TW / PW // canvas px per world unit
// The layout is measured in canvas px, but the ink is drawn 1.6x finer so the letters
// stay smooth on large, high-density screens.
export const SS = 1.6
export const RW = Math.round(TW * SS)
export const RH = Math.round(TH * SS)

export const MAX_LINES = 40

export const F_TITLE = '"Pinyon Script"'
export const F_BODY = '"IM Fell English"'
export const F_CAPS = '"IM Fell English SC"'
export const F_SIG = '"Mrs Saint Delafield"'
// Long paragraphs: Caslon is a classic 18th-century book face with sturdy strokes,
// so it keeps the antique feel but reads cleanly (IM Fell is deliberately rough).
export const F_READ = '"Libre Caslon Text"'

export type LineKind = 'title' | 'sub' | 'divider' | 'heading' | 'item' | 'eyebrow' | 'head' | 'body' | 'sig' | 'swash'

export interface InkLine {
  kind: LineKind
  text: string
  red: boolean
  font: string
  family: string
  italic: boolean
  size: number
  /** text left edge, width and baseline, in canvas px */
  x: number
  w: number
  base: number
  ascent: number
  descent: number
  t0: number
  t1: number
  /** ink extents per column, used to move the quill tip over real strokes */
  bx0: number
  step: number
  top: Float32Array
  bot: Float32Array
  note?: string
}

export interface InkLayout {
  ink: Uint8Array<ArrayBuffer> // RG: dark ink, red ink
  idx: Uint8Array<ArrayBuffer> // R: line index + 1
  lines: InkLine[]
  noteBase: number
}

export const toLocal = (cx: number, cy: number): [number, number] => [cx / PX - PW / 2, PH / 2 - cy / PX]

export async function loadInkFonts() {
  await Promise.all([
    document.fonts.load(`120px ${F_TITLE}`, 'The Toolkit'),
    document.fonts.load(`44px ${F_BODY}`, 'Figma'),
    document.fonts.load(`italic 44px ${F_BODY}`, 'What'),
    document.fonts.load(`50px ${F_CAPS}`, 'Product'),
    document.fonts.load(`150px ${F_SIG}`, 'Rezwan'),
    document.fonts.load(`48px ${F_READ}`, 'For nearly'),
  ])
}

export function drawDivider(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#fff'
  ctx.lineCap = 'round'
  // centre lozenge
  ctx.beginPath()
  ctx.moveTo(cx, cy - 11)
  ctx.lineTo(cx + 9, cy)
  ctx.lineTo(cx, cy + 11)
  ctx.lineTo(cx - 9, cy)
  ctx.closePath()
  ctx.fill()
  for (const s of [-1, 1]) {
    // tapered swell: several passes, thinner towards the tips
    for (let k = 0; k < 3; k++) {
      ctx.lineWidth = 3.2 - k
      ctx.beginPath()
      ctx.moveTo(cx + s * 22, cy)
      ctx.bezierCurveTo(cx + s * 90, cy - 16, cx + s * 170, cy + 14, cx + s * (250 - k * 4), cy + 1)
      ctx.stroke()
    }
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(cx + s * 246, cy + 1)
    ctx.bezierCurveTo(cx + s * 290, cy - 6, cx + s * 300, cy - 22, cx + s * 282, cy - 24)
    ctx.bezierCurveTo(cx + s * 268, cy - 25, cx + s * 266, cy - 12, cx + s * 278, cy - 10)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx + s * 40, cy + 9, 2.6, 0, Math.PI * 2)
    ctx.arc(cx + s * 200, cy - 9, 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** A tapered flourish under a signature: thin, swelling, thin, ending in a small hook. */
export function drawSwash(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = '#fff'
  const N = 90
  const pt = (k: number) => {
    const px = x + w * k
    const py = y - Math.sin(k * Math.PI) * 18 + k * k * 10 - Math.pow(Math.max(0, k - 0.86) / 0.14, 2) * 30
    return [px, py]
  }
  const width = (k: number) => 0.6 + 6.5 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.08)), 1.4)
  const up: number[][] = []
  const dn: number[][] = []
  for (let i = 0; i <= N; i++) {
    const k = i / N
    const [ax, ay] = pt(k)
    const [bx, by] = pt(Math.min(1, k + 0.002))
    const len = Math.hypot(bx - ax, by - ay) || 1
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    // a broad nib: strokes swell where they run sideways
    const h = width(k) * (0.55 + 0.45 * Math.abs(nx === 0 ? 1 : ny))
    up.push([ax + nx * h, ay + ny * h])
    dn.push([ax - nx * h, ay - ny * h])
  }
  ctx.beginPath()
  ctx.moveTo(up[0][0], up[0][1])
  for (const q of up) ctx.lineTo(q[0], q[1])
  for (let i = dn.length - 1; i >= 0; i--) ctx.lineTo(dn[i][0], dn[i][1])
  ctx.closePath()
  ctx.fill()
}

/** Makes ink lines that share one measuring context. */
export function lineMaker(lines: InkLine[]) {
  const meas = document.createElement('canvas').getContext('2d')!
  const make = (
    kind: LineKind,
    text: string,
    family: string,
    size: number,
    italic: boolean,
    red: boolean,
    x: number | 'center',
    base: number,
    note?: string,
  ) => {
    const font = `${italic ? 'italic ' : ''}${size}px ${family}`
    meas.font = font
    const m = meas.measureText(text)
    const w = kind === 'divider' ? 600 : kind === 'swash' ? size : m.width
    const ascent = m.fontBoundingBoxAscent || size * 0.9
    const descent = m.fontBoundingBoxDescent || size * 0.3
    const l: InkLine = {
      kind,
      text,
      red,
      font,
      family,
      italic,
      size,
      x: x === 'center' ? (TW - w) / 2 : x,
      w,
      base,
      ascent,
      descent,
      t0: 0,
      t1: 0,
      bx0: 0,
      step: 4,
      top: new Float32Array(0),
      bot: new Float32Array(0),
      note,
    }
    lines.push(l)
    return l
  }
  return { make, meas }
}

export function buildInkLayout(): InkLayout {
  const lines: InkLine[] = []
  const { make, meas } = lineMaker(lines)

  // Vertical rhythm, centred in the part of the sheet that is visible when open.
  const visHalf = (H_OPEN / 2 - R_OPEN) * PX
  let y = TH / 2 - visHalf + 0.2 * PX + 8

  const titleBase = y + 122
  make('title', TOOLKIT_TITLE, F_TITLE, 140, false, false, 'center', titleBase)
  const subBase = titleBase + 74
  make('sub', TOOLKIT_SUB, F_BODY, 46, true, false, 'center', subBase)
  const divY = subBase + 52
  make('divider', '', F_BODY, 30, false, true, 'center', divY)

  // Two columns, two rows of groups.
  const colW = [0, 0]
  TOOL_GROUPS.forEach((g, gi) => {
    meas.font = `58px ${F_CAPS}`
    let w = meas.measureText(g.label).width
    meas.font = `50px ${F_BODY}`
    for (const t of g.tools) w = Math.max(w, meas.measureText(t.name).width)
    colW[gi % 2] = Math.max(colW[gi % 2], w)
  })
  const gap = 230
  const x0 = (TW - (colW[0] + gap + colW[1])) / 2
  const colX = [x0, x0 + colW[0] + gap]

  const ITEM = 66
  const row1Head = divY + 100
  const row2Head = row1Head + 82 + ITEM * 5 + 112
  TOOL_GROUPS.forEach((g, gi) => {
    const cx = colX[gi % 2]
    const hb = gi < 2 ? row1Head : row2Head
    make('heading', g.label, F_CAPS, 58, false, true, cx, hb)
    g.tools.forEach((t, ti) => make('item', t.name, F_BODY, 50, false, false, cx, hb + 82 + ti * ITEM, t.note))
  })
  // Reading order: title, sub, divider, then group by group (heading, items).
  // `make` already pushed them in that order.
  y = row2Head + 82 + ITEM * 5
  const noteBase = y + 92

  const { ink, idx } = renderLines(lines)
  timeLines(lines)
  return { ink, idx, lines, noteBase }
}

/** Renders each line on its own small canvas and merges it into the big ink and index buffers. */
export function renderLines(lines: InkLine[]) {
  const ink = new Uint8Array(RW * RH * 2)
  const idx = new Uint8Array(RW * RH)
  const idxA = new Uint8Array(RW * RH)
  const scratch = document.createElement('canvas')
  const sc = scratch.getContext('2d', { willReadFrequently: true })!
  const step = 4 // quill path sampling, in layout px
  let ux0 = RW, ux1 = 0, uy0 = RH, uy1 = 0

  lines.forEach((l, li) => {
    const script = l.kind === 'title' || l.kind === 'sig'
    const flat = l.kind === 'divider' || l.kind === 'swash'
    const padX = script ? l.size * 0.6 : flat ? 20 : l.size * 0.3
    // bounds in render px
    const bx0 = Math.max(0, Math.floor((l.x - padX) * SS))
    const bx1 = Math.min(RW, Math.ceil((l.x + l.w + padX) * SS))
    const by0 = Math.max(0, Math.floor((l.base - (script ? l.size * 1.25 : flat ? 60 : l.size * 1.15)) * SS))
    const by1 = Math.min(RH, Math.ceil((l.base + (script ? l.size * 0.9 : flat ? 40 : l.size * 0.6)) * SS))
    const bw = bx1 - bx0
    const bh = by1 - by0
    ux0 = Math.min(ux0, bx0)
    ux1 = Math.max(ux1, bx1)
    uy0 = Math.min(uy0, by0)
    uy1 = Math.max(uy1, by1)
    scratch.width = bw
    scratch.height = bh
    // draw in layout px, scaled up into this patch
    sc.setTransform(SS, 0, 0, SS, -bx0, -by0)
    if (l.kind === 'divider') {
      drawDivider(sc, l.x + l.w / 2, l.base)
    } else if (l.kind === 'swash') {
      drawSwash(sc, l.x, l.base, l.w)
    } else {
      sc.font = l.font
      sc.fillStyle = '#fff'
      sc.textBaseline = 'alphabetic'
      sc.fillText(l.text, l.x, l.base)
    }
    sc.setTransform(1, 0, 0, 1, 0, 0)
    const data = sc.getImageData(0, 0, bw, bh).data
    const ch = l.red ? 1 : 0

    const lx0 = bx0 / SS
    const cols = Math.ceil(bw / SS / step) + 1
    const top = new Float32Array(cols).fill(NaN)
    const bot = new Float32Array(cols).fill(NaN)

    for (let r = 0; r < bh; r++) {
      const gy = by0 + r
      const fy = RH - 1 - gy // textures start at the bottom row
      const ly = gy / SS
      for (let c = 0; c < bw; c++) {
        const a = data[(r * bw + c) * 4 + 3]
        if (!a) continue
        const gi = fy * RW + bx0 + c
        if (a > ink[gi * 2 + ch]) ink[gi * 2 + ch] = a
        if (a > idxA[gi]) {
          idxA[gi] = a
          idx[gi] = li + 1
        }
        if (a > 110) {
          const k = (c / SS / step) | 0
          if (Number.isNaN(top[k]) || ly < top[k]) top[k] = ly
          if (Number.isNaN(bot[k]) || ly > bot[k]) bot[k] = ly
        }
      }
    }
    l.bx0 = lx0
    l.step = step
    l.top = top
    l.bot = bot
  })
  // Grow each line's index a few texels past its ink. The shader reads the index with a
  // sharp (nearest) lookup but the ink with a smooth one; without this margin, thin
  // strokes (the bar of an "e", the top of an "f") land on empty index texels and vanish.
  dilateIndex(idx, Math.max(1, ux0), Math.min(RW - 1, ux1), RH - Math.min(RH - 1, uy1), RH - Math.max(1, uy0), 4)
  return { ink: ink as Uint8Array<ArrayBuffer>, idx: idx as Uint8Array<ArrayBuffer> }
}

function dilateIndex(idx: Uint8Array, x0: number, x1: number, y0: number, y1: number, passes: number) {
  const src = new Uint8Array(idx.length)
  for (let p = 0; p < passes; p++) {
    src.set(idx)
    for (let y = y0; y < y1; y++) {
      const row = y * RW
      for (let x = x0; x < x1; x++) {
        const i = row + x
        if (src[i]) continue
        const v = src[i - 1] || src[i + 1] || src[i - RW] || src[i + RW]
        if (v) idx[i] = v
      }
    }
  }
}

const COST: Record<LineKind, number> = {
  title: 1.6,
  heading: 1.1,
  divider: 0.7,
  sub: 0.8,
  item: 1,
  eyebrow: 1,
  head: 1.1,
  body: 0.85,
  sig: 2.2,
  swash: 0.45,
}

/** Timing: each line costs its width (slower for big script), plus travel between lines. */
export function timeLines(lines: InkLine[]) {
  const LEAD = 340
  const cost = (l: InkLine) => l.w * COST[l.kind]
  let t = LEAD
  lines.forEach((l, i) => {
    if (i > 0) {
      const p = lines[i - 1]
      t += 60 + 0.3 * Math.hypot(l.x - (p.x + p.w), l.base - p.base)
    }
    l.t0 = t
    t += cost(l)
    l.t1 = t
  })
  for (const l of lines) {
    l.t0 /= t
    l.t1 /= t
  }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

/** Where the quill should touch for write progress W (0..1), in sheet-local units. */
export function quillTip(L: { lines: InkLine[] }, W: number, out: { x: number; y: number; z: number }) {
  const lines = L.lines
  const first = lines[0]
  if (W <= first.t0) {
    const k = ease(Math.max(0, W / first.t0))
    const [sx, sy] = toLocal(first.x, first.base - first.size * 0.35)
    out.x = lerp(PW * 0.62, sx, k)
    out.y = lerp(1.9, sy, k)
    out.z = lerp(1.6, 0.04, k)
    return
  }
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (W > l.t1) continue
    if (W >= l.t0) {
      const s = (W - l.t0) / (l.t1 - l.t0)
      const cx = l.x + s * l.w
      const f = (cx - l.bx0) / l.step
      const k0 = Math.max(0, Math.min(l.top.length - 1, Math.floor(f)))
      const tp = l.top[k0]
      const bt = l.bot[k0]
      let cy = l.base - l.size * 0.35
      let z = 0.035
      if (!Number.isNaN(tp)) {
        const phase = ((cx - l.x) / (l.size * 0.22)) * Math.PI
        const m = 0.5 - 0.5 * Math.cos(phase)
        cy = lerp(bt, tp, m)
        z = 0
      }
      const [x, y] = toLocal(cx, cy)
      out.x = x
      out.y = y
      out.z = z
      return
    }
    // travelling between the previous line and this one
    const p = lines[i - 1]
    const k = (W - p.t1) / (l.t0 - p.t1)
    const e = ease(k)
    const [ax, ay] = toLocal(p.x + p.w, p.base - p.size * 0.35)
    const [bx, by] = toLocal(l.x, l.base - l.size * 0.35)
    const d = Math.hypot(bx - ax, by - ay)
    out.x = lerp(ax, bx, e)
    out.y = lerp(ay, by, e)
    out.z = Math.sin(Math.PI * k) * Math.min(0.4, 0.06 + d * 0.1)
    return
  }
  const l = lines[lines.length - 1]
  const [x, y] = toLocal(l.x + l.w, l.base - l.size * 0.35)
  out.x = x
  out.y = y
  out.z = 0.04
}
