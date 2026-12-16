import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

/*
 * The hero bust, in three passes:
 * 1. A 2.5D relief: the bust image pushed out by a depth map, lit by a fixed
 *    light, and turned slowly, so it reads as a real object.
 * 2. A cursor trail, drawn into a small offscreen canvas that fades each frame.
 * 3. A print pass: an ordered dot grid (Bayer) in cream. Inside the trail the
 *    dots break into fine random grain and scatter sideways, past the edges.
 */

const IMG_ASPECT = 1122 / 1402

/* ---------- pass 1: relief ---------- */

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
    vec3 p = position + vec3(0.0, 0.0, d * uDepthScale);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const reliefFragment = /* glsl */ `
  uniform sampler2D uColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec4 c = texture2D(uColor, vUv);
    if (c.a < 0.5) discard;
    vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
    float lit = 0.62 + 0.55 * max(dot(normalize(vNormal), L), 0.0);
    gl_FragColor = vec4(c.rgb * lit, 1.0);
  }
`

/* ---------- pass 3: print ---------- */

const printVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const printFragment = /* glsl */ `
  uniform sampler2D uScene;
  uniform sampler2D uTrail;
  uniform vec2 uRes;
  uniform float uCell;
  uniform float uTime;
  uniform float uDpr;
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    vec2 px = gl_FragCoord.xy;
    float t = smoothstep(0.1, 0.6, texture2D(uTrail, vUv).r);  // ignores the faint leftovers 8-bit fading leaves

    // scatter: sample from a random nearby point, mostly sideways
    float f = floor(uTime * 30.0);
    vec2 j = vec2(hash(px + f * 1.7), hash(px.yx - f * 2.3)) - 0.5;
    vec2 spx = px + j * vec2(80.0, 22.0) * uDpr * t;

    bool grain = hash(floor(px / 2.0) + 3.1) < t;
    vec2 cellId = floor(spx / uCell);
    vec2 uv = grain ? spx / uRes : (cellId + 0.5) * uCell / uRes;
    vec4 s = texture2D(uScene, uv);
    if (s.a < 0.5) discard;

    float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
    lum = clamp((lum - 0.16) / 0.74, 0.0, 1.0);
    lum *= 1.0 - 0.3 * t;

    float threshold = grain ? hash(px + f * 0.37) : bayer4(cellId) * 0.92 + 0.04;
    if (lum <= threshold) discard;

    vec3 col = grain ? mix(uInk, uAccent, 0.45 * hash(px * 0.73)) : uInk;
    gl_FragColor = vec4(col, 1.0);
  }
`

function hexToVec3(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

function Bust({ reduced }: { reduced: boolean }) {
  const [color, depth] = useTexture(['/bust.webp', '/bust-depth.jpg'])
  const { gl, size, viewport, camera, scene } = useThree()
  const mesh = useRef<THREE.Mesh>(null!)
  const pointer = useRef({ x: -1, y: -1, px: -1, py: -1, at: -1e9 })
  const tilt = useRef({ x: 0, y: 0 })

  /* offscreen render target for pass 1 */
  const rt = useMemo(
    () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, samples: 0 }),
    [],
  )
  useEffect(() => () => rt.dispose(), [rt])

  /* the trail canvas for pass 2 */
  const trail = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const tex = new THREE.CanvasTexture(c)
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    return { c, ctx: c.getContext('2d')!, tex }
  }, [])

  /* the full-screen print pass */
  const print = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      vertexShader: printVertex,
      fragmentShader: printFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uScene: { value: rt.texture },
        uTrail: { value: trail.tex },
        uRes: { value: new THREE.Vector2(1, 1) },
        uCell: { value: 4 },
        uTime: { value: 0 },
        uDpr: { value: 1 },
        uInk: { value: hexToVec3('#E6DFC8') },
        uAccent: { value: hexToVec3('#E2725B') },
      },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    quad.frustumCulled = false
    const s = new THREE.Scene()
    s.add(quad)
    return { scene: s, material, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }
  }, [rt, trail])

  const reliefUniforms = useMemo(
    () => ({
      uColor: { value: color },
      uDepth: { value: depth },
      uDepthScale: { value: 0.55 },
      uTexel: { value: new THREE.Vector2(1 / 560, 1 / 700) },
      uSize: { value: new THREE.Vector2(IMG_ASPECT, 1) },
    }),
    [color, depth],
  )

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect()
      const p = pointer.current
      p.x = (e.clientX - r.left) / r.width
      p.y = (e.clientY - r.top) / r.height
      p.at = performance.now()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [gl])

  useFrame((state, dt) => {
    const dpr = gl.getPixelRatio()
    const bw = Math.floor(size.width * dpr)
    const bh = Math.floor(size.height * dpr)
    if (rt.width !== bw || rt.height !== bh) rt.setSize(bw, bh)
    const mobile = size.width < 768
    const t = state.clock.elapsedTime

    /* place the bust: big and centred, standing on the bottom edge on desktop */
    const h = viewport.height * (mobile ? 0.5 : 0.94)
    const w = h * IMG_ASPECT
    mesh.current.scale.set(w / IMG_ASPECT, h, 1)
    mesh.current.position.set(0, mobile ? viewport.height * 0.06 : -viewport.height / 2 + h / 2, 0)
    reliefUniforms.uDepthScale.value = h * 0.32
    reliefUniforms.uSize.value.set(w, h)

    /* slow turn, plus a lean toward the cursor */
    const p = pointer.current
    const active = performance.now() - p.at < 3000 && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1
    tilt.current.x += ((active ? (p.x - 0.5) * 0.5 : 0) - tilt.current.x) * Math.min(1, dt * 2.5)
    tilt.current.y += ((active ? (p.y - 0.5) * 0.18 : 0) - tilt.current.y) * Math.min(1, dt * 2.5)
    const sway = reduced ? 0 : Math.sin((t / 11) * Math.PI * 2) * 0.42
    mesh.current.rotation.set(tilt.current.y, sway + tilt.current.x, 0)

    /* trail: fade, then draw along the path the cursor moved */
    const { ctx, tex } = trail
    const aspect = size.width / size.height
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.max(0.04, dt * 3))})`
    ctx.fillRect(0, 0, 256, 256)
    if (!reduced && p.px >= 0 && (p.x !== p.px || p.y !== p.py)) {
      const steps = Math.ceil(Math.hypot((p.x - p.px) * aspect, p.y - p.py) * 256 / 3) + 1
      const r = mobile ? 22 : 24
      for (let i = 0; i <= steps; i++) {
        const k = i / steps
        const x = (p.px + (p.x - p.px) * k) * 256
        const y = (p.py + (p.y - p.py) * k) * 256
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(255,255,255,0.5)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1 / Math.max(aspect, 0.5), 1) // keep blobs round on screen
        ctx.translate(-x, -y)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    p.px = p.x
    p.py = p.y
    tex.needsUpdate = true

    /* pass 1 → render target, pass 3 → screen */
    const u = print.material.uniforms
    u.uRes.value.set(bw, bh)
    u.uDpr.value = dpr
    u.uCell.value = Math.max(2, Math.round((mobile ? 2.5 : 3.5) * dpr))
    u.uTime.value = t

    gl.setRenderTarget(rt)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    gl.clear()
    gl.render(print.scene, print.cam)
  }, 1)

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[IMG_ASPECT, 1, 180, 225]} />
      <shaderMaterial vertexShader={reliefVertex} fragmentShader={reliefFragment} uniforms={reliefUniforms} />
    </mesh>
  )
}

export default function BustScene({ reduced, active }: { reduced: boolean; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6], fov: 30 }}
      gl={{ antialias: false, alpha: true, premultipliedAlpha: false }}
      role="img"
      aria-label="Marble bust of Rezwan Islam Nahid, printed in dots. Move your cursor across it."
    >
      <Bust reduced={reduced} />
    </Canvas>
  )
}
