import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { MotionValue } from 'framer-motion'
import { buildFracture } from './fracture'

/*
 * Hero bust: clear marble, with a dither "lens" under the cursor.
 * 1. Relief: the bust image pushed out by a depth map, turning calmly, drawn
 *    into an offscreen image every frame.
 * 2. Marble: the relief shown as a soft cream tone on the dark page, with a
 *    light film grain. This is what visitors see most of the time.
 * 3. Lens: where the cursor passes, the marble gives way to a grid of tiny
 *    dither particles (ordered 4x4 Bayer). The cursor pushes them away like a
 *    magnet; a spring pulls them home and the marble forms again.
 * 4. Arrival: on load the particles drift in as dust, spiral home and settle,
 *    then the marble grows through them from the base up.
 */

const IMG_W = 1122
const IMG_H = 1402
const IMG_ASPECT = IMG_W / IMG_H
const EYE_L = [466, 445] // iris centres in the bust image, px
const EYE_R = [667, 446]
const LOOK_MAX = [13, 3.5] // furthest the irises move, image px
const CELL = 3 // css px per particle

/* arrival timeline, seconds */
const IN_FADE = 0.45 // dust fades in
const REVEAL_FROM = 0.85 // marble starts to form
const REVEAL_TO = 2.3 // marble is whole
const DUST_OUT = [2.0, 2.7] // dust hands over to the marble
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/* ---------- relief ---------- */

const reliefVertex = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uDepthScale;
  uniform vec2 uTexel;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    float d = texture2D(uDepth, uv).r;
    float dx = texture2D(uDepth, uv + vec2(uTexel.x, 0.0)).r - texture2D(uDepth, uv - vec2(uTexel.x, 0.0)).r;
    float dy = texture2D(uDepth, uv + vec2(0.0, uTexel.y)).r - texture2D(uDepth, uv - vec2(0.0, uTexel.y)).r;
    vec3 n = normalize(vec3(-dx * uDepthScale / (2.0 * uTexel.x * uSize.x), -dy * uDepthScale / (2.0 * uTexel.y * uSize.y), 1.0));
    vNormal = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, d * uDepthScale), 1.0);
  }
`

const reliefFragment = /* glsl */ `
  uniform sampler2D uColor;
  uniform vec2 uEye1;    // iris centres, image uv
  uniform vec2 uEye2;
  uniform vec2 uImg;     // image size, px
  uniform vec2 uLook;    // how far the irises move, image uv
  varying vec2 vUv;
  varying vec3 vNormal;

  // slide the iris as one solid piece; only the white of the eye stretches,
  // and the eye corners stay where they are
  vec2 look(vec2 uv, vec2 eye) {
    vec2 d = abs(uv - eye) * uImg;
    float w = (1.0 - smoothstep(17.0, 40.0, d.x)) * (1.0 - smoothstep(12.0, 22.0, d.y));
    return uLook * w;
  }

  void main() {
    vec2 uv = vUv - look(vUv, uEye1) - look(vUv, uEye2);
    vec4 c = texture2D(uColor, uv);
    if (c.a < 0.5) discard;
    float lit = 0.9 + 0.16 * max(dot(normalize(vNormal), normalize(vec3(-0.45, 0.55, 0.75))), 0.0);
    gl_FragColor = vec4(c.rgb * lit, 1.0);
  }
`

/* ---------- particles ---------- */

const pointsVertex = /* glsl */ `
  uniform sampler2D uScene;
  uniform sampler2D uTrail;
  uniform vec2 uRes;     // canvas size, css px
  uniform float uCell;   // css px
  uniform float uDpr;
  uniform float uShow;   // arrival: every particle shows while the bust forms
  uniform float uIn;     // arrival: dust fades in
  attribute vec2 aHome;   // css px, origin bottom-left
  attribute vec2 aOffset; // css px
  varying float vAlpha;
  varying float vTint;

  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    float moved = length(aOffset);
    float m = smoothstep(0.08, 0.5, texture2D(uTrail, aHome / uRes).r);
    float lens = (m > hash(aHome) * 0.9 + 0.05 || moved > 0.8) ? 1.0 : 0.0;
    float vis = max(lens, uShow) * uIn;
    bool inLens = vis > 0.001;
    vec4 s = texture2D(uScene, aHome / uRes);
    float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
    lum = clamp((lum - 0.16) / 0.74, 0.0, 1.0);
    float threshold = bayer4(floor(aHome / uCell)) * 0.92 + 0.04;
    if (!inLens || s.a < 0.5 || lum <= threshold) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0); // hidden
      gl_PointSize = 0.0;
      return;
    }
    vec2 p = aHome + aOffset;
    gl_Position = vec4(p / uRes * 2.0 - 1.0, 0.0, 1.0);
    vTint = smoothstep(6.0, 60.0, moved);
    // scattered particles turn into finer, fainter dust
    gl_PointSize = uCell * uDpr * mix(1.0, 0.55, smoothstep(1.5, 24.0, moved));
    vAlpha = (1.0 - 0.3 * smoothstep(10.0, 120.0, moved)) * vis;
  }
`

const pointsFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying float vAlpha;
  varying float vTint;
  void main() {
    // particles that fly far pick up a hint of terracotta
    gl_FragColor = vec4(mix(uInk, uAccent, 0.35 * vTint), vAlpha);
  }
`

/* ---------- marble ---------- */

const marbleVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const marbleFragment = /* glsl */ `
  uniform sampler2D uScene;
  uniform sampler2D uTrail;
  uniform vec3 uInk;
  uniform float uTime;
  uniform float uReveal; // arrival: 0 = no marble yet, 1 = whole
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec4 s = texture2D(uScene, vUv);
    if (s.a < 0.01) discard;
    float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
    lum = clamp((lum - 0.1) / 0.82, 0.0, 1.0);
    float grain = (hash(floor(gl_FragCoord.xy) + floor(uTime * 12.0)) - 0.5) * 0.09;
    float m = smoothstep(0.08, 0.5, texture2D(uTrail, vUv).r);
    float a = s.a * clamp(lum + grain, 0.0, 1.0) * (1.0 - m);
    // arrival: the stone forms grain by grain, from the base up
    float th = hash(floor(gl_FragCoord.xy / 4.0)) * 0.55 + vUv.y * 0.45;
    a *= clamp((uReveal * 1.3 - th) / 0.3, 0.0, 1.0);
    gl_FragColor = vec4(uInk, a);
  }
`

function hexToVec3(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

interface Field {
  count: number
  home: Float32Array
  off: Float32Array
  vel: Float32Array
  str: Float32Array
  cos: Float32Array
  sin: Float32Array
  geo: THREE.BufferGeometry
  offAttr: THREE.BufferAttribute
}

function buildField(x0: number, x1: number, y0: number, y1: number): Field {
  const cols = Math.ceil((x1 - x0) / CELL)
  const rows = Math.ceil((y1 - y0) / CELL)
  const count = cols * rows
  const home = new Float32Array(count * 2)
  const str = new Float32Array(count)
  const cos = new Float32Array(count)
  const sin = new Float32Array(count)
  // snap to the global grid so the dither pattern stays fixed on screen
  const gx0 = Math.floor(x0 / CELL) * CELL
  const gy0 = Math.floor(y0 / CELL) * CELL
  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      home[i * 2] = gx0 + c * CELL + CELL / 2
      home[i * 2 + 1] = gy0 + r * CELL + CELL / 2
      str[i] = 0.25 + Math.random() * 1.5
      const a = (Math.random() - 0.5) * 1.4 // up to ±40° off the straight push
      cos[i] = Math.cos(a)
      sin[i] = Math.sin(a)
      i++
    }
  }
  const off = new Float32Array(count * 2)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('aHome', new THREE.BufferAttribute(home, 2))
  const offAttr = new THREE.BufferAttribute(off, 2)
  offAttr.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('aOffset', offAttr)
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9)
  return { count, home, off, vel: new Float32Array(count * 2), str, cos, sin, geo, offAttr }
}

function Bust({ reduced, progress }: { reduced: boolean; progress?: MotionValue<number> }) {
  const [color, depth] = useTexture(['/bust.webp', '/bust-depth.jpg'])
  const { gl, size, viewport, camera, scene } = useThree()
  const mesh = useRef<THREE.Mesh>(null!)
  const pointer = useRef({ x: 0, y: 0, lx: 0, ly: 0, inside: false, at: -1e9 })
  const field = useRef<Field | null>(null)
  const fieldKey = useRef('')

  const rt = useMemo(() => new THREE.WebGLRenderTarget(4, 4), [])
  useEffect(() => () => rt.dispose(), [rt])

  const reliefUniforms = useMemo(
    () => ({
      uColor: { value: color },
      uDepth: { value: depth },
      uDepthScale: { value: 0.2 },
      uTexel: { value: new THREE.Vector2(1 / 560, 1 / 700) },
      uSize: { value: new THREE.Vector2(IMG_ASPECT, 1) },
      uEye1: { value: new THREE.Vector2(EYE_L[0] / IMG_W, 1 - EYE_L[1] / IMG_H) },
      uEye2: { value: new THREE.Vector2(EYE_R[0] / IMG_W, 1 - EYE_R[1] / IMG_H) },
      uImg: { value: new THREE.Vector2(IMG_W, IMG_H) },
      uLook: { value: new THREE.Vector2() },
    }),
    [color, depth],
  )

  /* cursor mask: a small canvas, painted where the cursor goes, fading out */
  const trail = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const tex = new THREE.CanvasTexture(c)
    tex.minFilter = THREE.LinearFilter
    return { ctx: c.getContext('2d')!, tex, lx: -1, ly: -1 }
  }, [])

  const pts = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      vertexShader: pointsVertex,
      fragmentShader: pointsFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uScene: { value: rt.texture },
        uRes: { value: new THREE.Vector2(1, 1) },
        uCell: { value: CELL },
        uDpr: { value: 1 },
        uInk: { value: hexToVec3('#E6DFC8') },
        uAccent: { value: hexToVec3('#F2A93B') },
        uTrail: { value: trail.tex },
        uShow: { value: reduced ? 0 : 1 },
        uIn: { value: reduced ? 1 : 0 },
      },
    })
    const marble = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: marbleVertex,
        fragmentShader: marbleFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uScene: { value: rt.texture },
          uTrail: { value: trail.tex },
          uInk: { value: hexToVec3('#E6DFC8') },
          uTime: { value: 0 },
          uReveal: { value: reduced ? 1 : 0 },
        },
      }),
    )
    marble.frustumCulled = false
    marble.renderOrder = 0
    const points = new THREE.Points(new THREE.BufferGeometry(), material)
    points.frustumCulled = false
    points.renderOrder = 1
    const s = new THREE.Scene()
    s.add(marble)
    s.add(points)
    return { scene: s, points, material, marble, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }
  }, [rt, trail, reduced])

  /* scroll fracture: stone pieces, chips and dust */
  const fracture = useMemo(
    () => buildFracture(color.image as CanvasImageSource, IMG_ASPECT, rt.texture, hexToVec3('#E6DFC8')),
    [color, rt],
  )
  useEffect(() => {
    pts.scene.add(fracture.shards, fracture.debris)
    return () => {
      pts.scene.remove(fracture.shards, fracture.debris)
      fracture.dispose()
    }
  }, [pts, fracture])
  const smoothP = useRef(0)
  const arrival = useRef(reduced ? 99 : 0) // seconds since the bust first drew

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect()
      const p = pointer.current
      p.x = e.clientX - r.left
      p.y = r.bottom - e.clientY
      p.inside = p.x >= 0 && p.x <= r.width && p.y >= 0 && p.y <= r.height
      p.at = performance.now()
    }
    const onLeave = (e: PointerEvent) => {
      if (!e.relatedTarget) pointer.current.inside = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onLeave)
    }
  }, [gl])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30) // keep the physics stable after a hiccup
    const dpr = gl.getPixelRatio()
    const W = size.width
    const H = size.height
    const bw = Math.floor(W * dpr)
    const bh = Math.floor(H * dpr)
    if (rt.width !== bw || rt.height !== bh) rt.setSize(bw, bh)
    const t = state.clock.elapsedTime

    /* bust placement: big, centred, standing on the bottom edge.
       On tall screens (phones, tablets) it is sized to the width and lifted,
       so the face stays whole and the text below has room. */
    const aspect = W / H
    const portrait = aspect < 0.95
    const lift = portrait ? viewport.height * (aspect < 0.65 ? 0.2 : 0.12) : 0
    /* On tall screens the head starts just under the name, so the two never collide.
       The name's size and place mirror the Hero classes (13vw / 10.5vw, top 64 / 80px). */
    const vw = window.innerWidth
    const nameBottom = (vw < 640 ? 64 : 80) + 1.76 * vw * (vw < 640 ? 0.13 : 0.105)
    const headroom = 0.95 // the top of the picture is mostly empty
    const underName = ((H - (lift / viewport.height) * H - nameBottom) / headroom) * (viewport.height / H)
    const h = portrait
      ? Math.min(viewport.height * 0.94, (viewport.width * 1.12) / IMG_ASPECT, underName)
      : Math.min(viewport.height * 0.94, viewport.width * 0.56)
    const w = h * IMG_ASPECT
    /* a phone held sideways: the text takes the left side, the bust stands on the right
       (matches the Hero's short: layout) */
    const short = !portrait && vw < 1024 && window.innerHeight <= 520
    const shift = short ? 0.25 : 0 // share of the width the bust moves right
    mesh.current.scale.set(h, h, 1)
    mesh.current.position.set(viewport.width * shift, -viewport.height / 2 + h / 2 + lift, 0)
    reliefUniforms.uDepthScale.value = 0
    reliefUniforms.uSize.value.set(w, h)

    /* the bust stays still and flat: no turn, no lean */
    const p = pointer.current
    mesh.current.rotation.set(0, 0, 0)

    /* eyes follow the cursor */
    {
      const pxH = (h / viewport.height) * H
      const pxW = pxH * IMG_ASPECT
      const ex = W / 2 + W * shift - pxW / 2 + (((EYE_L[0] + EYE_R[0]) / 2) / IMG_W) * pxW
      const ey = (lift / viewport.height) * H + pxH * (1 - (EYE_L[1] + EYE_R[1]) / 2 / IMG_H)
      let tx = 0
      let ty = 0
      if (!reduced && p.inside) {
        const dx = p.x - ex
        const dy = p.y - ey
        const k = 1 / (Math.hypot(dx, dy) + 180) // saturates far from the face
        tx = dx * k
        ty = dy * k
      }
      const look = reliefUniforms.uLook.value
      const ease = Math.min(1, dt * 7)
      look.x += ((tx * LOOK_MAX[0]) / IMG_W - look.x) * ease
      look.y += ((ty * LOOK_MAX[1]) / IMG_H - look.y) * ease
    }

    /* particle grid over the bust area (rebuilt on resize) */
    const pxPerUnit = H / viewport.height
    const hPx = h * pxPerUnit
    const wPx = w * pxPerUnit
    const liftPx = lift * pxPerUnit
    const cx = W / 2 + W * shift
    const key = `${W}x${H}`
    if (fieldKey.current !== key) {
      field.current?.geo.dispose()
      const nf = buildField(cx - wPx * 0.62, cx + wPx * 0.62, liftPx, Math.min(H, liftPx + hPx * 1.04))
      /* arrival: start every particle as loose dust, below and around the bust,
         turning, so the spring draws it home in a slow spiral */
      if (arrival.current < 0.1) {
        for (let i = 0; i < nf.count; i++) {
          const j = i * 2
          const ang = Math.random() * Math.PI * 2
          const dist = 50 + Math.pow(Math.random(), 1.6) * Math.min(420, H * 0.55)
          const ox = Math.cos(ang) * dist
          const oy = Math.sin(ang) * dist * 0.7 - 60 - Math.random() * 90
          nf.off[j] = ox
          nf.off[j + 1] = oy
          nf.vel[j] = -oy * 1.1 // a quarter turn of swirl
          nf.vel[j + 1] = ox * 1.1
        }
      }
      field.current = nf
      pts.points.geometry = nf.geo
      fieldKey.current = key
    }

    /* arrival timeline */
    // real time, so a slow first frame does not stretch the arrival
    if (arrival.current < 99) arrival.current += Math.min(rawDt, 0.1)
    const at = arrival.current
    pts.material.uniforms.uIn.value = smooth(0, IN_FADE, at)
    pts.material.uniforms.uShow.value = 1 - smooth(DUST_OUT[0], DUST_OUT[1], at)
    ;(pts.marble.material as THREE.ShaderMaterial).uniforms.uReveal.value = smooth(REVEAL_FROM, REVEAL_TO, at)

    /* magnet physics */
    const f = field.current!
    if (!reduced) {
      const R = 80
      const R2 = R * R
      const pvx = (p.x - p.lx) / Math.max(dt, 1e-3)
      const pvy = (p.y - p.ly) / Math.max(dt, 1e-3)
      const speed = Math.min(2500, Math.hypot(pvx, pvy))
      p.lx = p.x
      p.ly = p.y
      const gather = smooth(0, 1.6, arrival.current) // arrival: a softer pull at first
      const K = 4 + 12 * gather // spring home
      const damp = Math.exp(-(2.6 + 2.9 * gather) * dt)
      const { home, off, vel, str, cos, sin } = f
      const active = p.inside
      let moving = false
      /* arrival on a slow or busy device: frames come late, so step the spring through
         the missing time too. The dust then lands on cue with the marble. */
      if (arrival.current < 3) {
        let left = Math.min(rawDt, 0.25) - dt
        while (left > 1e-4) {
          const sd = Math.min(left, 1 / 30)
          left -= sd
          const sdamp = Math.exp(-(2.6 + 2.9 * gather) * sd)
          for (let j = 0; j < f.count * 2; j += 2) {
            const ox = off[j]
            const oy = off[j + 1]
            if (ox === 0 && oy === 0 && vel[j] === 0 && vel[j + 1] === 0) continue
            vel[j] = (vel[j] - ox * K * sd) * sdamp
            vel[j + 1] = (vel[j + 1] - oy * K * sd) * sdamp
            off[j] = ox + vel[j] * sd
            off[j + 1] = oy + vel[j + 1] * sd
          }
          moving = true
        }
      }
      for (let i = 0; i < f.count; i++) {
        const j = i * 2
        let ox = off[j]
        let oy = off[j + 1]
        let vx = vel[j]
        let vy = vel[j + 1]
        let pushed = false
        if (active) {
          const dx = home[j] + ox - p.x
          const dy = home[j + 1] + oy - p.y
          if (dx > -R && dx < R && dy > -R && dy < R) {
            const d2 = dx * dx + dy * dy
            if (d2 < R2) {
              const d = Math.sqrt(d2) + 0.01
              const fall = 1 - d / R
              const push = fall * fall * str[i] * (1100 + speed * 0.7) * dt
              const ux = dx / d
              const uy = dy / d
              vx += (ux * cos[i] - uy * sin[i]) * push
              vy += (ux * sin[i] + uy * cos[i]) * push
              // a little drag along the cursor's path makes a trail
              vx += pvx * fall * str[i] * 0.5 * dt
              vy += pvy * fall * str[i] * 0.5 * dt
              pushed = true
            }
          }
        }
        if (!pushed && ox === 0 && oy === 0 && vx === 0 && vy === 0) continue
        vx = (vx - ox * K * dt) * damp
        vy = (vy - oy * K * dt) * damp
        ox += vx * dt
        oy += vy * dt
        if (!pushed && Math.abs(ox) < 0.05 && Math.abs(oy) < 0.05 && Math.abs(vx) < 0.5 && Math.abs(vy) < 0.5) {
          ox = oy = vx = vy = 0
        }
        off[j] = ox
        off[j + 1] = oy
        vel[j] = vx
        vel[j + 1] = vy
        moving = true
      }
      if (moving) f.offAttr.needsUpdate = true
    }

    /* cursor mask: fade, then paint along the path the cursor moved */
    const { ctx } = trail
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.max(0.03, dt * 2))})`
    ctx.fillRect(0, 0, 256, 256)
    if (!reduced && p.inside) {
      const x = (p.x / W) * 256
      const y = (1 - p.y / H) * 256
      if (trail.lx >= 0 && (x !== trail.lx || y !== trail.ly)) {
        const aspect = W / H
        const steps = Math.ceil(Math.hypot((x - trail.lx) * aspect, y - trail.ly) / 3) + 1
        const r = (60 / H) * 256 // about 60 css px
        for (let i = 0; i <= steps; i++) {
          const k = i / steps
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
          g.addColorStop(0, 'rgba(255,255,255,0.55)')
          g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.save()
          ctx.translate(trail.lx + (x - trail.lx) * k, trail.ly + (y - trail.ly) * k)
          ctx.scale(1 / aspect, 1)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(0, 0, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      }
      trail.lx = x
      trail.ly = y
    } else {
      trail.lx = -1
    }
    trail.tex.needsUpdate = true
    ;(pts.marble.material as THREE.ShaderMaterial).uniforms.uTime.value = t

    /* scroll fracture: ease toward the scroll position so it feels weighty */
    const target = reduced || !progress ? 0 : progress.get()
    smoothP.current += (target - smoothP.current) * Math.min(1, dt * 7)
    if (Math.abs(target - smoothP.current) < 1e-4) smoothP.current = target
    const fp = smoothP.current
    const fu = fracture.uniforms
    fu.uP.value = fp
    fu.uRect.value.set(cx - wPx / 2, liftPx, wPx, hPx)
    fu.uRes.value.set(W, H)
    fu.uDpr.value = dpr
    fu.uTime.value = t
    const broken = fp > 0.003
    pts.marble.visible = !broken
    fracture.shards.visible = broken
    fracture.debris.visible = broken
    pts.points.visible = fp < 0.02

    /* draw: relief → offscreen, then marble + particles → screen */
    const u = pts.material.uniforms
    u.uRes.value.set(W, H)
    u.uDpr.value = dpr

    gl.setRenderTarget(rt)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.clear()
    gl.render(pts.scene, pts.cam)
  }, 1)

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[IMG_ASPECT, 1, 180, 225]} />
      <shaderMaterial vertexShader={reliefVertex} fragmentShader={reliefFragment} uniforms={reliefUniforms} />
    </mesh>
  )
}

export default function BustScene({
  reduced,
  active,
  progress,
}: {
  reduced: boolean
  active: boolean
  progress?: MotionValue<number>
}) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6], fov: 30 }}
      gl={{ antialias: false, alpha: true }}
      role="img"
      aria-label="Marble bust of Rezwan Islam Nahid. Move your cursor over it to break it into dither particles. Scroll and it cracks and crumbles to dust."
    >
      <Bust reduced={reduced} progress={progress} />
    </Canvas>
  )
}
