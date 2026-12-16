import * as THREE from 'three'

/*
 * Scroll-driven stone fracture for the hero bust.
 *
 * The bust is cut into jagged Voronoi pieces (smaller near the impact point
 * on the forehead). Scroll progress p runs 0 → 1:
 *   0.01 – 0.25  cracks grow out from the impact point along the piece edges,
 *                pieces shift a hair apart, dust puffs out of the cracks
 *   0.25 – 1.00  pieces break loose (near the impact first), tumble, shrink
 *                and fall, shedding stone chips and dust
 * Everything is computed on the GPU from p, so scrolling back rebuilds it.
 */

export const IMPACT: [number, number] = [566 / 1122, 1 - 360 / 1402] // forehead, image uv (y up)

const CRACK_START = 0.012
const CRACK_SPREAD = 0.2
const BREAK_START = 0.26
const BREAK_SPREAD = 0.52
const FALL_TIME = 0.3

/* ---------- helpers ---------- */

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash2(x: number, y: number) {
  const s = Math.sin(Math.round(x * 1e4) * 12.9898 + Math.round(y * 1e4) * 78.233) * 43758.5453
  return s - Math.floor(s)
}

interface Mask {
  w: number
  h: number
  a: Uint8ClampedArray
}

function readMask(img: CanvasImageSource): Mask {
  const w = 112
  const h = 140
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h).data
  const a = new Uint8ClampedArray(w * h)
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3]
  return { w, h, a }
}

/** image uv (y up) inside the bust? */
function inMask(m: Mask, u: number, v: number) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return false
  const x = Math.min(m.w - 1, Math.floor(u * m.w))
  const y = Math.min(m.h - 1, Math.floor((1 - v) * m.h))
  return m.a[y * m.w + x] > 128
}

/** 0 at the impact point, 1 at the far edge of the bust */
function impactDist(u: number, v: number, aspect: number) {
  return Math.min(1, Math.hypot((u - IMPACT[0]) * aspect, v - IMPACT[1]) / 0.78)
}

function crackTime(u: number, v: number, aspect: number) {
  return CRACK_START + CRACK_SPREAD * impactDist(u, v, aspect) + (hash2(u, v) - 0.5) * 0.03
}

type P = [number, number]

function clip(poly: P[], m: P, d: P): P[] {
  const out: P[] = []
  const side = (p: P) => (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1]
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const sa = side(a)
    const sb = side(b)
    if (sa <= 0) out.push(a)
    if ((sa <= 0) !== (sb <= 0)) {
      const t = sa / (sa - sb)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/** jagged edge: both neighbouring pieces get the very same zigzag */
function jag(a: P, b: P, depth: number, out: P[]) {
  if (depth === 0) {
    out.push(a)
    return
  }
  const swap = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])
  const A = swap ? b : a
  const B = swap ? a : b
  const len = Math.hypot(B[0] - A[0], B[1] - A[1])
  const h = (hash2(A[0] + B[0] * 3.1, A[1] + B[1] * 1.7) - 0.5) * 2
  const nx = -(B[1] - A[1]) / (len || 1)
  const ny = (B[0] - A[0]) / (len || 1)
  const mid: P = [(a[0] + b[0]) / 2 + nx * h * 0.16 * len, (a[1] + b[1]) / 2 + ny * h * 0.16 * len]
  jag(a, mid, depth - 1, out)
  jag(mid, b, depth - 1, out)
}

/* ---------- shaders ---------- */

const shardVertex = /* glsl */ `
  uniform vec4 uRect;   // bust rect on screen, css px, origin bottom-left
  uniform vec2 uRes;
  uniform float uP;
  attribute vec2 aHome;    // image uv
  attribute vec2 aCenter;  // image uv
  attribute float aEdge;   // 0 at the piece centre, 1 on its rim
  attribute float aCrackT; // when the crack reaches this point
  attribute vec4 aMove;    // fall direction xy, speed, break time
  attribute vec2 aSpin;    // spin, flip
  varying vec2 vUv;
  varying float vEdge;
  varying float vCrack;
  varying float vT;
  varying float vShade;

  void main() {
    float t = clamp((uP - aMove.w) / ${FALL_TIME.toFixed(3)}, 0.0, 1.0);
    float cracked = smoothstep(aCrackT, aCrackT + 0.05, uP);
    float H = uRect.w;
    vec2 h = uRect.xy + aHome * uRect.zw;
    vec2 c = uRect.xy + aCenter * uRect.zw;
    vec2 local = h - c;

    // tumble: turn in the screen plane and flip about the vertical axis
    float flip = cos(aSpin.y * t * 3.4);
    local.x *= flip;
    float ang = aSpin.x * t * 3.0;
    local = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * local;
    local *= 1.0 - 0.5 * t * t;

    vec2 drift = aMove.xy * (aMove.z * t * H + cracked * 0.0012 * H);
    vec2 fall = vec2(0.0, -1.0) * t * t * H * 0.95;
    vec2 pos = c + local + drift + fall;
    gl_Position = vec4(pos / uRes * 2.0 - 1.0, 0.0, 1.0);

    vUv = h / uRes;
    vEdge = aEdge;
    vCrack = aCrackT;
    vT = t;
    vShade = 0.62 + 0.38 * abs(flip);
  }
`

const shardFragment = /* glsl */ `
  uniform sampler2D uScene;
  uniform vec3 uInk;
  uniform vec3 uCrackCol;
  uniform float uP;
  uniform float uTime;
  varying vec2 vUv;
  varying float vEdge;
  varying float vCrack;
  varying float vT;
  varying float vShade;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec4 s = texture2D(uScene, vUv);
    if (s.a < 0.5) discard;
    float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
    lum = clamp((lum - 0.1) / 0.82, 0.0, 1.0);
    float grain = (hash(floor(gl_FragCoord.xy) + floor(uTime * 12.0)) - 0.5) * 0.09;
    float a = clamp(lum + grain, 0.0, 1.0);
    vec3 col = uInk * vShade;

    // crack line on the rim, growing out from the impact point
    float fw = fwidth(vEdge);
    float rim = 1.0 - vEdge;
    float line = 1.0 - smoothstep(fw * 0.25, fw * 1.25, rim);
    float grown = smoothstep(vCrack, vCrack + 0.035, uP);
    line *= grown;
    // a soft dark halo beside fresh cracks, like stress in the stone
    float halo = (1.0 - smoothstep(fw * 1.25, fw * 5.0, rim)) * grown * 0.16;
    col *= 1.0 - halo * (1.0 - vT);
    col = mix(col, uCrackCol, line * (1.0 - vT));
    a = max(a, line * 0.95 * (1.0 - vT));

    a *= 1.0 - smoothstep(0.72, 1.0, vT);
    gl_FragColor = vec4(col, a);
  }
`

const debrisVertex = /* glsl */ `
  uniform vec4 uRect;
  uniform vec2 uRes;
  uniform float uP;
  uniform float uDpr;
  uniform sampler2D uScene;
  attribute vec2 aPos;   // image uv
  attribute vec2 aVel;   // in bust heights per life
  attribute vec4 aLife;  // birth, life length, size px, kind (0 chip, 1 dust)
  varying float vA;
  varying float vKind;
  varying float vShade;

  void main() {
    float age = (uP - aLife.x) / aLife.y;
    if (age <= 0.0 || age >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    float H = uRect.w;
    vec2 p0 = uRect.xy + aPos * uRect.zw;
    vec2 pos;
    if (aLife.w < 0.5) {
      // stone chip: thrown out, then gravity takes it
      pos = p0 + aVel * age * H + vec2(0.0, -1.0) * age * age * H * 0.75;
      gl_PointSize = aLife.z * uDpr * (1.0 - 0.4 * age);
      vA = 1.0 - age * age;
      vec4 s = texture2D(uScene, p0 / uRes);
      vShade = 0.5 + 0.5 * clamp(dot(s.rgb, vec3(0.299, 0.587, 0.114)) * 1.2, 0.0, 1.0);
    } else {
      // dust: puffs out, spreads, hangs, fades
      pos = p0 + aVel * (1.0 - (1.0 - age) * (1.0 - age)) * H + vec2(0.0, 0.03) * age * H;
      gl_PointSize = aLife.z * (1.0 + age * 2.6) * uDpr;
      vA = 0.2 * sin(3.14159 * age) * (1.0 - age * 0.4);
      vShade = 1.0;
    }
    vKind = aLife.w;
    gl_Position = vec4(pos / uRes * 2.0 - 1.0, 0.0, 1.0);
  }
`

const debrisFragment = /* glsl */ `
  uniform vec3 uInk;
  varying float vA;
  varying float vKind;
  varying float vShade;
  void main() {
    if (vKind < 0.5) {
      gl_FragColor = vec4(uInk * vShade, vA);
      return;
    }
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(uInk, vA * smoothstep(0.5, 0.0, d));
  }
`

/* ---------- build ---------- */

export interface Fracture {
  shards: THREE.Mesh
  debris: THREE.Points
  uniforms: {
    uRect: { value: THREE.Vector4 }
    uRes: { value: THREE.Vector2 }
    uP: { value: number }
    uDpr: { value: number }
    uTime: { value: number }
  }
  dispose: () => void
}

export function buildFracture(img: CanvasImageSource, aspect: number, scene: THREE.Texture, ink: THREE.Vector3): Fracture {
  const mask = readMask(img)
  const rand = rng(20261217)

  /* seeds: a jittered grid over the bust, plus a dense cluster at the impact */
  const seeds: P[] = []
  const cols = 9
  const rows = 11
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.15 + rand() * 0.7) / cols
      const v = (r + 0.15 + rand() * 0.7) / rows
      const near =
        inMask(mask, u, v) ||
        inMask(mask, u + 0.05, v) ||
        inMask(mask, u - 0.05, v) ||
        inMask(mask, u, v + 0.05) ||
        inMask(mask, u, v - 0.05)
      if (near) seeds.push([u * aspect, v])
    }
  }
  for (let k = 0; k < 38; k++) {
    const ang = rand() * Math.PI * 2
    const rad = Math.sqrt(rand()) * 0.15
    const u = IMPACT[0] + (Math.cos(ang) * rad) / aspect
    const v = IMPACT[1] + Math.sin(ang) * rad * 1.15
    if (inMask(mask, u, v)) seeds.push([u * aspect, v])
  }

  /* Voronoi pieces by clipping a box with each neighbour's half-plane */
  const box: P[] = [
    [-0.05 * aspect, -0.05],
    [1.05 * aspect, -0.05],
    [1.05 * aspect, 1.05],
    [-0.05 * aspect, 1.05],
  ]
  const home: number[] = []
  const center: number[] = []
  const edge: number[] = []
  const crackT: number[] = []
  const move: number[] = []
  const spin: number[] = []

  for (let i = 0; i < seeds.length; i++) {
    const si = seeds[i]
    let poly = box
    for (let j = 0; j < seeds.length; j++) {
      if (j === i) continue
      const sj = seeds[j]
      const dx = sj[0] - si[0]
      const dy = sj[1] - si[1]
      if (dx * dx + dy * dy > 0.12) continue
      poly = clip(poly, [(si[0] + sj[0]) / 2, (si[1] + sj[1]) / 2], [dx, dy])
      if (poly.length < 3) break
    }
    if (poly.length < 3) continue

    const ring: P[] = []
    for (let k = 0; k < poly.length; k++) jag(poly[k], poly[(k + 1) % poly.length], 2, ring)

    let cx = 0
    let cy = 0
    for (const p of poly) {
      cx += p[0]
      cy += p[1]
    }
    cx /= poly.length
    cy /= poly.length
    const cu = cx / aspect
    const cv = cy

    const nd = impactDist(cu, cv, aspect)
    const breakT = BREAK_START + BREAK_SPREAD * (0.62 * nd + 0.38 * rand())
    let dx = cu - IMPACT[0]
    let dy = cv - IMPACT[1]
    const dl = Math.hypot(dx, dy) || 1
    const spread = (rand() - 0.5) * 1.3
    const ca = Math.cos(spread)
    const sa = Math.sin(spread)
    ;[dx, dy] = [(dx / dl) * ca - (dy / dl) * sa, (dx / dl) * sa + (dy / dl) * ca]
    const speed = 0.12 + rand() * 0.32
    const sp = (rand() - 0.5) * 2.4
    const fl = 0.6 + rand() * 1.6

    const push = (p: P, e: number) => {
      const u = p[0] / aspect
      const v = p[1]
      home.push(u, v)
      center.push(cu, cv)
      edge.push(e)
      crackT.push(crackTime(u, v, aspect))
      move.push(dx, dy, speed, breakT)
      spin.push(sp, fl)
    }
    for (let k = 0; k < ring.length; k++) {
      push([cx, cy], 0)
      push(ring[k], 1)
      push(ring[(k + 1) % ring.length], 1)
    }
  }

  const shardGeo = new THREE.BufferGeometry()
  shardGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((home.length / 2) * 3), 3))
  shardGeo.setAttribute('aHome', new THREE.Float32BufferAttribute(home, 2))
  shardGeo.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 2))
  shardGeo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1))
  shardGeo.setAttribute('aCrackT', new THREE.Float32BufferAttribute(crackT, 1))
  shardGeo.setAttribute('aMove', new THREE.Float32BufferAttribute(move, 4))
  shardGeo.setAttribute('aSpin', new THREE.Float32BufferAttribute(spin, 2))
  shardGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9)

  const uniforms = {
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uP: { value: 0 },
    uDpr: { value: 1 },
    uTime: { value: 0 },
  }

  const shardMat = new THREE.ShaderMaterial({
    vertexShader: shardVertex,
    fragmentShader: shardFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      uScene: { value: scene },
      uInk: { value: ink },
      uCrackCol: { value: new THREE.Vector3(0.16, 0.05, 0.03) },
    },
  })
  const shards = new THREE.Mesh(shardGeo, shardMat)
  shards.frustumCulled = false
  shards.renderOrder = 0

  /* debris: stone chips and dust, each born at a crack or a break */
  const pos: number[] = []
  const vel: number[] = []
  const life: number[] = []
  const randomInMask = (): P => {
    for (let k = 0; k < 40; k++) {
      const u = rand()
      const v = rand()
      if (inMask(mask, u, v)) return [u, v]
    }
    return [0.5, 0.5]
  }
  const outward = (u: number, v: number, s: number): P => {
    let dx = u - IMPACT[0] + (rand() - 0.5) * 0.6
    let dy = v - IMPACT[1] + (rand() - 0.5) * 0.6
    const l = Math.hypot(dx, dy) || 1
    dx /= l
    dy /= l
    return [dx * s, dy * s]
  }
  const add = (n: number, kind: 0 | 1, atBreak: boolean) => {
    for (let k = 0; k < n; k++) {
      const [u, v] = randomInMask()
      const nd = impactDist(u, v, aspect)
      const birth = atBreak
        ? BREAK_START + BREAK_SPREAD * (0.62 * nd + 0.38 * rand()) + rand() * 0.04
        : crackTime(u, v, aspect) + rand() * 0.03
      pos.push(u, v)
      if (kind === 0) {
        const [vx, vy] = outward(u, v, atBreak ? 0.05 + rand() * 0.22 : 0.02 + rand() * 0.06)
        vel.push(vx, vy + (atBreak ? rand() * 0.1 : 0.03))
        life.push(birth, atBreak ? 0.16 + rand() * 0.22 : 0.08 + rand() * 0.08, 1.2 + rand() * (atBreak ? 2.6 : 1.4), 0)
      } else {
        const [vx, vy] = outward(u, v, 0.02 + rand() * 0.07)
        vel.push(vx, vy)
        life.push(birth, atBreak ? 0.18 + rand() * 0.2 : 0.1 + rand() * 0.12, 8 + rand() * (atBreak ? 22 : 12), 1)
      }
    }
  }
  add(500, 1, false) // dust out of the cracks
  add(350, 0, false) // grit out of the cracks
  add(700, 1, true) // dust when pieces break
  add(3200, 0, true) // stone chips when pieces break

  const debrisGeo = new THREE.BufferGeometry()
  debrisGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((pos.length / 2) * 3), 3))
  debrisGeo.setAttribute('aPos', new THREE.Float32BufferAttribute(pos, 2))
  debrisGeo.setAttribute('aVel', new THREE.Float32BufferAttribute(vel, 2))
  debrisGeo.setAttribute('aLife', new THREE.Float32BufferAttribute(life, 4))
  debrisGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9)
  const debrisMat = new THREE.ShaderMaterial({
    vertexShader: debrisVertex,
    fragmentShader: debrisFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...uniforms, uScene: { value: scene }, uInk: { value: ink } },
  })
  const debris = new THREE.Points(debrisGeo, debrisMat)
  debris.frustumCulled = false
  debris.renderOrder = 2

  return {
    shards,
    debris,
    uniforms,
    dispose: () => {
      shardGeo.dispose()
      shardMat.dispose()
      debrisGeo.dispose()
      debrisMat.dispose()
    },
  }
}
