import * as THREE from 'three'
import { PH, PW } from './ink'
import { bakeFragment, bakeVertex } from './shaders'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function blurred(src: HTMLCanvasElement, px: number) {
  const [c, ctx] = canvas(src.width, src.height)
  ctx.filter = `blur(${px}px)`
  ctx.drawImage(src, 0, 0)
  // Browsers without canvas filters just get the sharp version.
  return c
}

/* ---------------------------------------------------------------- parchment */

export function parchmentTarget() {
  const w = 2048
  const h = Math.round((w * PH) / PW)
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  })
  rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping
  return rt
}

/** Paints the parchment into the target. Call again if the target was disposed. */
export function bakeParchment(gl: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget) {
  const scene = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const mat = new THREE.ShaderMaterial({
    vertexShader: bakeVertex,
    fragmentShader: bakeFragment,
    uniforms: { uSize: { value: new THREE.Vector2(PW, PH) } },
    toneMapped: false,
  })
  const geo = new THREE.PlaneGeometry(2, 2)
  scene.add(new THREE.Mesh(geo, mat))
  const prev = gl.getRenderTarget()
  gl.setRenderTarget(rt)
  gl.render(scene, cam)
  gl.setRenderTarget(prev)
  mat.dispose()
  geo.dispose()
}

/** The rolled-up paper: a cylinder along X with the parchment wrapped round it. */
export function rollGeometry() {
  const g = new THREE.CylinderGeometry(1, 1, PW - 0.03, 96, 1, true)
  g.rotateZ(Math.PI / 2)
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i)
    const v = uv.getY(i)
    uv.setXY(i, 1 - v, 0.02 + u * 0.12)
  }
  return g
}

/* ---------------------------------------------------------------- gold caps */

// Turned profile of an ornate finial: [radius, position along the axis].
const CAP: [number, number][] = [
  [0.18, 0.0],
  [0.335, 0.0],
  [0.375, 0.006], [0.393, 0.022], [0.393, 0.052], [0.375, 0.066], // 2-5 rope collar
  [0.352, 0.074],
  [0.366, 0.084], [0.379, 0.098], [0.366, 0.112], // 7-9 bead row
  [0.35, 0.12],
  [0.356, 0.132], [0.361, 0.222], [0.356, 0.312], // 11-13 engraved body
  [0.345, 0.32],
  [0.372, 0.332], [0.381, 0.348], [0.372, 0.364], // 15-17 bead row
  [0.33, 0.374],
  [0.3, 0.392], [0.296, 0.414],
  [0.318, 0.43], [0.327, 0.452], [0.317, 0.478], // 21-23 fluted ring
  [0.272, 0.505], [0.19, 0.528], [0.1, 0.542], [0.03, 0.548], [0.0, 0.549], // 24- dome
]
export const CAP_LEN = 0.549

export function capAssets() {
  const pts = CAP.map(([r, y]) => new THREE.Vector2(r, y))
  const arc = [0]
  for (let j = 1; j < pts.length; j++) arc.push(arc[j - 1] + pts[j].distanceTo(pts[j - 1]))
  const total = arc[arc.length - 1]
  const SEG = 128
  const geo = new THREE.LatheGeometry(pts, SEG)
  const uv = geo.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i <= SEG; i++)
    for (let j = 0; j < pts.length; j++) uv.setY(i * pts.length + j, arc[j] / total)
  geo.computeVertexNormals()

  // Height map of the engraving.
  const W = 2048
  const H = 512
  const [c, ctx] = canvas(W, H)
  const r = rng(11)
  const vy = (j: number) => (1 - arc[j] / total) * H // canvas y of profile point j
  ctx.fillStyle = 'rgb(128,128,128)'
  ctx.fillRect(0, 0, W, H)
  const band = (a: number, b: number) => [vy(b), vy(a)] as const // top, bottom in canvas y
  const pxU = W / (2 * Math.PI * 0.37)
  const pxV = H / total

  // rope collar: slanted ridges
  {
    const [t, b] = band(2, 5)
    ctx.strokeStyle = 'rgb(215,215,215)'
    ctx.lineWidth = 10
    for (let k = -2; k < 60; k++) {
      const x = (k / 56) * W
      ctx.beginPath()
      ctx.moveTo(x, b)
      ctx.lineTo(x + (b - t) * 1.1, t)
      ctx.stroke()
    }
  }
  // bead rows
  for (const [a, bb, n] of [[7, 9, 40], [15, 17, 44]] as const) {
    const [t, b] = band(a, bb)
    const cy = (t + b) / 2
    const ry = (b - t) * 0.42
    const rx = (ry / pxV) * pxU
    ctx.fillStyle = 'rgb(225,225,225)'
    for (let k = 0; k < n; k++) {
      ctx.beginPath()
      ctx.ellipse(((k + 0.5) / n) * W, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // engraved body: recessed, matted ground with raised spiral bosses
  {
    const [t, b] = band(11, 13)
    ctx.fillStyle = 'rgb(78,78,78)'
    ctx.fillRect(0, t + 8, W, b - t - 16)
    for (let k = 0; k < 2600; k++) {
      ctx.fillStyle = `rgb(${50 + r() * 40},${50 + r() * 40},${50 + r() * 40})`
      ctx.fillRect(r() * W, t + 8 + r() * (b - t - 16), 3, 3)
    }
    ctx.fillStyle = 'rgb(210,210,210)'
    ctx.fillRect(0, t, W, 7)
    ctx.fillRect(0, b - 7, W, 7)
    const n = 8
    const cy = (t + b) / 2
    const ry = (b - t) * 0.38
    const rx = (ry / pxV) * pxU
    ctx.strokeStyle = 'rgb(230,230,230)'
    ctx.lineCap = 'round'
    for (let k = 0; k < n; k++) {
      const cx = ((k + 0.5) / n) * W
      for (const dir of [1, -1]) {
        ctx.lineWidth = 9
        ctx.beginPath()
        for (let a = 0; a <= Math.PI * 4.6; a += 0.08) {
          const rr = a / (Math.PI * 4.6)
          const x = cx + dir * rx * 0.5 + Math.cos(a * dir) * rx * 0.48 * rr
          const y = cy + Math.sin(a) * ry * rr * dir
          if (a === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      // leaf between bosses
      const lx = cx + W / n / 2
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.ellipse(lx, cy, rx * 0.18, ry * 0.7, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  // fluted ring
  {
    const [t, b] = band(21, 23)
    ctx.strokeStyle = 'rgb(70,70,70)'
    ctx.lineWidth = 12
    for (let k = 0; k < 40; k++) {
      const x = ((k + 0.5) / 40) * W
      ctx.beginPath()
      ctx.moveTo(x, t + 4)
      ctx.lineTo(x, b - 4)
      ctx.stroke()
    }
  }
  // dome petals
  {
    const [t, b] = band(24, CAP.length - 1)
    ctx.strokeStyle = 'rgb(220,220,220)'
    ctx.lineWidth = 8
    for (let k = 0; k < 12; k++) {
      const x = ((k + 0.5) / 12) * W
      ctx.beginPath()
      ctx.ellipse(x, (t + b) / 2 + (b - t) * 0.1, W / 12 / 2.6, (b - t) * 0.42, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  // grooves between every element
  ctx.fillStyle = 'rgb(40,40,40)'
  for (const j of [6, 10, 14, 18, 20, 24]) ctx.fillRect(0, vy(j) - 3, W, 6)

  const hc = blurred(c, 1.6)
  const hd = hc.getContext('2d')!.getImageData(0, 0, W, H)
  const [ac, actx] = canvas(W, H)
  const [rc, rctx] = canvas(W, H)
  const ad = actx.createImageData(W, H)
  const rd = rctx.createImageData(W, H)
  for (let i = 0; i < W * H; i++) {
    const hv = hd.data[i * 4] / 255
    const occ = 0.35 + 0.65 * Math.min(1, Math.max(0, (hv - 0.18) / 0.45))
    const rough = 0.1 + (1 - occ) * 0.45
    ad.data[i * 4] = ad.data[i * 4 + 1] = ad.data[i * 4 + 2] = occ * 255
    ad.data[i * 4 + 3] = 255
    rd.data[i * 4] = rd.data[i * 4 + 1] = rd.data[i * 4 + 2] = rough * 255
    rd.data[i * 4 + 3] = 255
  }
  actx.putImageData(ad, 0, 0)
  rctx.putImageData(rd, 0, 0)

  const tex = (cv: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(cv)
    t.wrapS = THREE.RepeatWrapping
    t.anisotropy = 8
    return t
  }
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color().setRGB(1.0, 0.75, 0.33),
    metalness: 1,
    roughness: 1,
    roughnessMap: tex(rc),
    aoMap: tex(ac),
    aoMapIntensity: 1,
    bumpMap: tex(hc),
    bumpScale: 3,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.8,
  })
  return { geo, mat }
}

/* ---------------------------------------------------------------- wax seal */

export function buildSeal() {
  const Rs = 0.36
  const rand = rng(5)
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const rad = (a: number) =>
    Rs *
    (1 +
      0.045 * Math.sin(3 * a + 1) +
      0.035 * Math.sin(5 * a + 2.2) +
      0.02 * Math.sin(11 * a + 0.3) +
      0.13 * Math.exp(-(wrap(a + 1.2) ** 2) / 0.035) +
      0.08 * Math.exp(-(wrap(a - 2.6) ** 2) / 0.02))
  const at = (a: number) => new THREE.Vector2(Math.cos(a) * rad(a), Math.sin(a) * rad(a))

  // jagged crack across the middle
  const J = 40
  const jag: number[] = []
  let yv = 0
  for (let i = 0; i <= J; i++) {
    yv += (rand() - 0.5) * 0.03
    yv *= 0.8
    jag.push(yv + (rand() - 0.5) * 0.012)
  }
  const jagAt = (x: number) => {
    const f = ((x / (Rs * 1.4) + 1) / 2) * J
    const i = Math.max(0, Math.min(J - 1, Math.floor(f)))
    const k = Math.min(1, Math.max(0, f - i))
    return jag[i] * (1 - k) + jag[i + 1] * k
  }
  const cross = (lo: number, hi: number) => {
    const f = (a: number) => {
      const p = at(a)
      return p.y - jagAt(p.x)
    }
    let a = lo
    let b = hi
    const fa = f(a)
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2
      if (Math.sign(f(m)) === Math.sign(fa)) a = m
      else b = m
    }
    return (a + b) / 2
  }
  const aR = cross(-0.5, 0.5)
  const aL = cross(Math.PI - 0.5, Math.PI + 0.5)
  const PR = at(aR)
  const PL = at(aL)
  const jagLine = (from: number, to: number) => {
    const out: THREE.Vector2[] = []
    const n = 24
    for (let i = 1; i < n; i++) {
      const x = from + ((to - from) * i) / n
      out.push(new THREE.Vector2(x, jagAt(x)))
    }
    return out
  }
  const N = 120
  const arcPts = (a0: number, a1: number) => {
    const out: THREE.Vector2[] = []
    const n = Math.max(8, Math.round((N * (a1 - a0)) / (Math.PI * 2)))
    for (let i = 1; i < n; i++) out.push(at(a0 + ((a1 - a0) * i) / n))
    return out
  }
  const full: THREE.Vector2[] = []
  for (let i = 0; i < N; i++) full.push(at((i / N) * Math.PI * 2))
  const topPts = [PR, ...arcPts(aR, aL), PL, ...jagLine(PL.x, PR.x)]
  const botPts = [PL, ...arcPts(aL, aR + Math.PI * 2), PR, ...jagLine(PR.x, PL.x)]

  const ext = {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 6,
    curveSegments: 1,
  }
  const make = (p: THREE.Vector2[]) => new THREE.ExtrudeGeometry(new THREE.Shape(p), ext)

  // Stamp impression as a bump map: a ring, beads and a monogram.
  const S = 512
  const [c, ctx] = canvas(S, S)
  const Rb = Rs * 1.3
  const k = S / (2 * Rb)
  ctx.fillStyle = 'rgb(150,150,150)'
  ctx.fillRect(0, 0, S, S)
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? 255 : 0},0,0,0.05)`
    ctx.beginPath()
    ctx.arc(rand() * S, rand() * S, 4 + rand() * 14, 0, Math.PI * 2)
    ctx.fill()
  }
  const cx = S / 2
  ctx.fillStyle = 'rgb(96,96,96)'
  ctx.beginPath()
  ctx.arc(cx, cx, Rs * 0.8 * k, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgb(190,190,190)'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(cx, cx, Rs * 0.72 * k, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgb(200,200,200)'
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * Rs * 0.62 * k, cx + Math.sin(a) * Rs * 0.62 * k, 4.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.font = `italic ${Math.round(Rs * 1.05 * k)}px "Instrument Serif", serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgb(215,215,215)'
  ctx.fillText('R', cx, cx + 6)
  const bump = new THREE.CanvasTexture(blurred(c, 2))
  bump.repeat.set(1 / (2 * Rb), 1 / (2 * Rb))
  bump.offset.set(0.5, 0.5)

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7c140b'),
    roughness: 0.4,
    clearcoat: 0.55,
    clearcoatRoughness: 0.35,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ff5a3a'),
    bumpMap: bump,
    bumpScale: 7,
    emissive: new THREE.Color('#2a0300'),
  })

  const group = new THREE.Group()
  const intact = new THREE.Mesh(make(full), mat)
  group.add(intact)
  const halves = [make(topPts), make(botPts)].map((g) => {
    g.computeBoundingBox()
    const c3 = new THREE.Vector3()
    g.boundingBox!.getCenter(c3)
    c3.z = 0
    g.translate(-c3.x, -c3.y, 0)
    const m = new THREE.Mesh(g, mat)
    m.userData.home = c3.clone()
    m.position.copy(c3)
    m.visible = false
    group.add(m)
    return m
  })

  // wax crumbs
  const CRUMBS = 30
  const crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat, CRUMBS)
  const seeds = Array.from({ length: CRUMBS }, () => ({
    p: new THREE.Vector3((rand() - 0.5) * Rs * 1.6, (rand() - 0.5) * 0.04, 0.14 + rand() * 0.06),
    v: new THREE.Vector3((rand() - 0.5) * 1.3, 0.1 + rand() * 1.1, 0.4 + rand() * 0.9),
    s: 0.008 + rand() * 0.02,
    r: new THREE.Vector3(rand() * 6, rand() * 6, rand() * 6),
  }))
  crumbs.visible = false
  group.add(crumbs)

  return { group, intact, halves, crumbs, seeds, depthFront: ext.depth + ext.bevelThickness }
}

/* ---------------------------------------------------------------- quill */

export const QUILL_LEN = 2.9

/** Colour (with alpha) and height maps for a barred wing feather, drawn barb by barb. */
function featherMaps() {
  const W = 512
  const H = 2048
  const [cc, cx] = canvas(W, H)
  const [hc, hx] = canvas(W, H)
  hx.fillStyle = 'rgb(110,110,110)'
  hx.fillRect(0, 0, W, H)
  const r = rng(21)
  const tbl = Array.from({ length: 512 }, () => r())
  const n1 = (x: number) => {
    const i = Math.floor(x)
    const f = x - i
    const k = f * f * (3 - 2 * f)
    return tbl[i & 511] * (1 - k) + tbl[(i + 1) & 511] * k
  }
  const fbm1 = (x: number) => n1(x) * 0.6 + n1(x * 2.3 + 17) * 0.28 + n1(x * 5.1 + 41) * 0.12
  const mixc = (a: number[], b: number[], k: number) => {
    const t = Math.min(1, Math.max(0, k))
    return a.map((v, i) => v + (b[i] - v) * t)
  }
  const umber = [62, 41, 26]
  const brown = [118, 84, 52]
  const pale = [208, 186, 150]
  const fluff = [214, 204, 186]
  // Splits: barbs either side of each split bend apart and leave a V-shaped gap.
  const splits: Record<number, number[]> = { [-1]: [0.58], [1]: [0.42, 0.76] }
  const FLUFF = 0.16
  cx.lineCap = 'round'
  hx.lineCap = 'round'
  for (const side of [-1, 1]) {
    const nB = 1150
    for (let b = 0; b < nB; b++) {
      const v = b / nB
      const fluffy = v < FLUFF
      // ragged ends: a few barbs fall short
      const len = (fluffy ? 1.05 : 0.97) - 0.05 * n1(b * 0.7) - (r() < 0.04 ? 0.08 * r() : 0)
      let bendSplit = 0
      for (const sv of splits[side]) {
        const dv = v - sv
        if (Math.abs(dv) < 0.014) bendSplit += Math.sign(dv) * (0.014 - Math.abs(dv)) * 0.7
      }
      const jit = 0.9 + r() * 0.2
      const SEG = 18
      const pts: [number, number][] = []
      for (let k = 0; k <= SEG; k++) {
        const d = (k / SEG) * len
        const curl = fluffy ? Math.sin(d * 9 + b * 1.7) * 0.006 * d * (1 - v / FLUFF) : 0
        const vv = v + 0.012 * Math.pow(d, 1.5) + bendSplit * Math.pow(d, 1.4) + curl
        pts.push([W / 2 + side * d * (W / 2 - 3), (1 - vv) * H])
      }
      // colour along the barb
      for (let k = 1; k <= SEG; k++) {
        const d = (k / SEG) * len
        const bar = fbm1(v * 13 - d * 2.4 + (side > 0 ? 7 : 0))
        let col = mixc(brown, umber, (v - 0.3) * 1.4 + (0.5 - bar) * 1.2)
        col = mixc(col, pale, (bar - 0.62) * 5)
        col = mixc(col, pale, (d - 0.86) * 3.5)
        if (fluffy) col = mixc(col, fluff, 1 - (v - 0.06) / (FLUFF - 0.06))
        const a = fluffy ? 0.35 + 0.5 * (v / FLUFF) : 0.97
        cx.strokeStyle = `rgba(${(col[0] * jit) | 0},${(col[1] * jit) | 0},${(col[2] * jit) | 0},${a})`
        cx.lineWidth = fluffy ? 1.3 : 2.1
        cx.beginPath()
        cx.moveTo(pts[k - 1][0], pts[k - 1][1])
        cx.lineTo(pts[k][0], pts[k][1])
        cx.stroke()
      }
      // height: every barb is a little ridge
      hx.strokeStyle = `rgba(230,230,230,${fluffy ? 0.3 : 0.75})`
      hx.lineWidth = 1.1
      hx.beginPath()
      pts.forEach(([x, y], k) => (k ? hx.lineTo(x, y) : hx.moveTo(x, y)))
      hx.stroke()
    }
  }
  // rachis: a raised, paler ridge
  for (let i = 0; i < 80; i++) {
    const v0 = i / 80
    const v1 = (i + 1) / 80
    const w = 5 - v0 * 4
    cx.strokeStyle = `rgb(${226 - v0 * 70},${212 - v0 * 76},${186 - v0 * 80})`
    cx.lineWidth = w
    hx.strokeStyle = 'rgb(255,255,255)'
    hx.lineWidth = w
    for (const c of [cx, hx]) {
      c.beginPath()
      c.moveTo(W / 2, (1 - v0) * H)
      c.lineTo(W / 2, (1 - v1) * H)
      c.stroke()
    }
  }
  const map = new THREE.CanvasTexture(cc)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const bump = new THREE.CanvasTexture(blurred(hc, 0.6))
  bump.anisotropy = 8
  return { map, bump }
}

export function buildQuill() {
  const L = QUILL_LEN
  const V0 = 0.95 // where the vane starts
  // a real quill curves gently away from the writer
  const bend = (y: number) => -0.2 * Math.pow(y / L, 2)
  const group = new THREE.Group()

  // Shaft: cut nib, translucent barrel, then the tapering rachis, as one turned profile.
  const prof: [number, number][] = [
    [0.0, 0.0], [0.006, 0.012], [0.012, 0.04], [0.018, 0.09], [0.024, 0.15], [0.029, 0.23], [0.032, 0.32],
    [0.034, 0.5], [0.034, 0.88], [0.026, 1.02], [0.018, 1.6], [0.011, 2.2], [0.005, 2.75], [0.0, L],
  ]
  const shaft = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28)
  const pos = shaft.attributes.position as THREE.BufferAttribute
  const cols = new Float32Array(pos.count * 3)
  const inkC = [0.02, 0.018, 0.022]
  const horn = [0.86, 0.78, 0.6]
  const pale = [0.9, 0.85, 0.74]
  const NIB = 0.3
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    let z = pos.getZ(i)
    // the nib is a scooped half-tube: the front of the barrel is cut away towards the point
    if (y < NIB && z > 0) {
      const k = Math.pow(y / NIB, 1.3)
      z = z * (-0.55 + 1.55 * k)
    }
    pos.setZ(i, z)
    pos.setX(i, pos.getX(i) + bend(y))
    const inkK = Math.min(1, Math.max(0, (y - 0.06) / 0.16))
    let c3 = inkC.map((v, k) => v + (horn[k] - v) * inkK)
    if (y > 0.85) c3 = horn.map((v, k) => v + (pale[k] - v) * Math.min(1, (y - 0.85) / 0.3))
    cols.set(c3, i * 3)
  }
  shaft.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  shaft.computeVertexNormals()
  const shaftMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.3,
    sheenColor: new THREE.Color('#fff0d0'),
    side: THREE.DoubleSide,
  })
  group.add(new THREE.Mesh(shaft, shaftMat))

  // Vane: asymmetric, cupped, slightly twisted; fluffy down at the base.
  const NT = 170
  const NS = 48
  const P: number[] = []
  const UV: number[] = []
  const IDX: number[] = []
  const widthAt = (t: number, right: boolean) => {
    const base = 0.55 + 0.45 * Math.min(1, t / 0.18)
    const tipK = Math.max(0, (t - (right ? 0.55 : 0.45)) / (right ? 0.45 : 0.55))
    const tip = Math.sqrt(Math.max(0, 1 - Math.pow(tipK, right ? 1.8 : 1.4)))
    return (right ? 0.3 : 0.12) * base * tip
  }
  for (let j = 0; j <= NT; j++) {
    const t = j / NT
    const y = V0 + t * (L - 0.03 - V0)
    const tw = 0.3 * t + 0.1
    for (let i = 0; i <= NS; i++) {
      const s = -1 + (2 * i) / NS
      const w = widthAt(t, s > 0)
      const off = s * w
      const sweep = Math.abs(s) * w * 0.7 // barbs angle towards the tip
      const zc = -0.08 * s * s * (w / 0.3) + 0.012 * (1 - Math.abs(s)) // cupped, rachis raised
      const x = off * Math.cos(tw) - zc * Math.sin(tw)
      const z = off * Math.sin(tw) + zc * Math.cos(tw)
      P.push(bend(y + sweep) + x, y + sweep, z)
      UV.push((s + 1) / 2, t)
    }
  }
  for (let j = 0; j < NT; j++)
    for (let i = 0; i < NS; i++) {
      const a = j * (NS + 1) + i
      const b = a + NS + 1
      IDX.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const vane = new THREE.BufferGeometry()
  vane.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  vane.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2))
  vane.setIndex(IDX)
  vane.computeVertexNormals()
  const fm = featherMaps()
  const vaneMat = new THREE.MeshPhysicalMaterial({
    map: fm.map,
    bumpMap: fm.bump,
    bumpScale: 2.2,
    side: THREE.DoubleSide,
    alphaTest: 0.4,
    alphaToCoverage: true,
    roughness: 0.55,
    // barbules give feathers a silky, streaked highlight across the barbs
    anisotropy: 0.75,
    anisotropyRotation: 0,
    sheen: 0.8,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#e9cf9f'),
  })
  group.add(new THREE.Mesh(vane, vaneMat))
  return group
}
