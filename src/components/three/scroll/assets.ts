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

export const QUILL_LEN = 2.5

function featherTexture() {
  const W = 512
  const H = 2048
  const [c, ctx] = canvas(W, H)
  const r = rng(21)
  // smooth 1D value noise for soft, irregular markings
  const tbl = Array.from({ length: 256 }, () => r())
  const n1 = (x: number) => {
    const i = Math.floor(x)
    const f = x - i
    const k = f * f * (3 - 2 * f)
    return tbl[i & 255] * (1 - k) + tbl[(i + 1) & 255] * k
  }
  const splits: Record<number, [number, number][]> = {
    [-1]: [[0.47, 0.478]],
    [1]: [[0.36, 0.368], [0.63, 0.636]],
  }
  const mixc = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)))
  const base = [150, 112, 74]
  const dark = [78, 54, 36]
  const edge = [206, 180, 140]
  const down = [228, 216, 192]
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    const nB = 1100
    for (let b = 0; b < nB; b++) {
      const v = b / nB
      let len = 1 - 0.05 * r()
      for (const [a0, a1] of splits[side]) if (v > a0 && v < a1) len *= 0.45 + 0.25 * r()
      const fluffy = v < 0.12
      const jit = 0.92 + r() * 0.16
      const SEG = 5
      let px = W / 2
      let py = (1 - v) * H
      for (let s = 1; s <= SEG; s++) {
        const d = (s / SEG) * len
        const x = W / 2 + side * d * (W / 2 - 2)
        const curve = 0.01 * Math.pow(d, 1.6) + (fluffy ? Math.sin(d * 10 + b * 0.7) * 0.004 : 0)
        const y = (1 - (v + curve)) * H
        const mark = n1(v * 16 - d * 1.4 + (side > 0 ? 40 : 0))
        let col = mixc(base, dark, (mark - 0.45) * 2.2 + v * 0.35)
        col = mixc(col, edge, (d - 0.78) * 3)
        if (fluffy) col = mixc(col, down, 1 - v / 0.12)
        ctx.strokeStyle = `rgba(${col[0] * jit},${col[1] * jit},${col[2] * jit},${fluffy ? 0.5 : 0.96})`
        ctx.lineWidth = fluffy ? 1.5 : 2.2
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(x, y)
        ctx.stroke()
        px = x
        py = y
      }
    }
  }
  // rachis
  for (let i = 0; i < 60; i++) {
    const v0 = i / 60
    const v1 = (i + 1) / 60
    ctx.strokeStyle = `rgb(${236 - v0 * 30},${224 - v0 * 34},${200 - v0 * 40})`
    ctx.lineWidth = 4.5 - v0 * 3.5
    ctx.beginPath()
    ctx.moveTo(W / 2, (1 - v0) * H)
    ctx.lineTo(W / 2, (1 - v1) * H)
    ctx.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function buildQuill() {
  const L = QUILL_LEN
  const V0 = 0.82
  const bend = (y: number) => -0.08 * Math.pow(y / L, 2.2)
  const group = new THREE.Group()

  // shaft: nib, barrel, then the rachis, as one turned profile
  const prof: [number, number][] = [
    [0.0, 0.0], [0.004, 0.006], [0.01, 0.035], [0.017, 0.085], [0.024, 0.16], [0.029, 0.26],
    [0.031, 0.4], [0.032, 0.78], [0.022, 0.95], [0.015, 1.5], [0.009, 2.1], [0.004, 2.45], [0.0, L],
  ]
  const shaft = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 18)
  const pos = shaft.attributes.position as THREE.BufferAttribute
  const cols = new Float32Array(pos.count * 3)
  const inkC = [0.03, 0.025, 0.025]
  const horn = [0.78, 0.68, 0.5]
  const pale = [0.86, 0.8, 0.68]
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    pos.setX(i, pos.getX(i) + bend(y))
    let c3 = y < 0.1 ? inkC : y < 0.24 ? inkC.map((v, k) => v + (horn[k] - v) * ((y - 0.1) / 0.14)) : horn
    if (y > 0.7) c3 = horn.map((v, k) => v + (pale[k] - v) * Math.min(1, (y - 0.7) / 0.25))
    cols.set(c3, i * 3)
  }
  shaft.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  shaft.computeVertexNormals()
  const shaftMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  })
  group.add(new THREE.Mesh(shaft, shaftMat))

  // vane: two asymmetric blades swept towards the tip, cupped and slightly twisted
  const NT = 120
  const NS = 40
  const P: number[] = []
  const UV: number[] = []
  const IDX: number[] = []
  const shape = (t: number) => {
    const a = Math.min(1, t / 0.14)
    const grow = a * a * (3 - 2 * a)
    const tip = Math.max(0, (t - 0.5) / 0.5)
    return grow * Math.sqrt(Math.max(0, 1 - tip * tip))
  }
  for (let j = 0; j <= NT; j++) {
    const t = j / NT
    const y = V0 + t * (L - 0.04 - V0)
    const sh = shape(t)
    const tw = 0.35 * t
    for (let i = 0; i <= NS; i++) {
      const s = -1 + (2 * i) / NS
      const w = (s < 0 ? 0.14 : 0.27) * sh
      const off = s * w
      const sweep = Math.abs(s) * w * 0.6
      const zc = -0.07 * s * s * (w / 0.27)
      const x = off * Math.cos(tw) - zc * Math.sin(tw)
      const z = off * Math.sin(tw) + zc * Math.cos(tw)
      P.push(bend(y) + x, y + sweep, z)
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
  const ft = featherTexture()
  const vaneMat = new THREE.MeshPhysicalMaterial({
    map: ft,
    bumpMap: ft,
    bumpScale: 1.5,
    side: THREE.DoubleSide,
    alphaTest: 0.45,
    alphaToCoverage: true,
    roughness: 0.68,
    sheen: 0.7,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#e3c393'),
  })
  group.add(new THREE.Mesh(vane, vaneMat))
  return group
}
