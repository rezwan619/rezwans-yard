import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

/*
 * Hero bust, built the same way as the reference effect:
 * 1. Source: a short video of the bust turning on a black background
 *    (the still image is shown until the video is ready).
 * 2. Print: round halftone dots on a fixed screen grid. Each dot grows with
 *    brightness, so bright marble reads as cream with small dark holes.
 * 3. Cursor trail: where the mouse passes, the dots break into fine, calm
 *    grain that scatters sideways past the edges, then heals in about a second.
 */

const VIDEO_SRC = '/bust-turn.mp4'
const STILL_SRC = '/bust.webp'

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragment = /* glsl */ `
  uniform sampler2D uSrc;
  uniform sampler2D uTrail;
  uniform vec4 uRect;      // source rect on screen, buffer px, origin bottom-left
  uniform float uCell;
  uniform float uDpr;
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float lumAt(vec2 px) {
    vec2 uv = (px - uRect.xy) / uRect.zw;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
    vec4 c = texture2D(uSrc, uv);
    float y = dot(c.rgb, vec3(0.299, 0.587, 0.114)) * c.a;
    y = smoothstep(0.1, 0.92, y);            // black background drops out
    y *= clamp((uReveal * 1.3 - (1.0 - uv.y)) / 0.3, 0.0, 1.0);  // prints in from the top
    return y;
  }

  void main() {
    vec2 px = gl_FragCoord.xy;
    float t = smoothstep(0.1, 0.6, texture2D(uTrail, vUv).r);
    float slow = floor(uTime * 5.0);   // grain changes slowly, like hanging dust

    // pixels inside the trail switch to grain, with a dithered edge
    bool grain = hash(floor(px / 2.0) + 3.1) < t;

    if (grain) {
      vec2 g = floor(px / 2.0);
      vec2 j = vec2(hash(g + slow * 0.13), hash(g.yx - slow * 0.29)) - 0.5;
      vec2 spx = px + j * vec2(90.0, 26.0) * uDpr * t;
      float y = lumAt(spx) * (1.0 - 0.35 * t);
      if (y <= hash(floor(px / max(1.0, uDpr)) + slow * 0.07)) discard;
      gl_FragColor = vec4(mix(uInk, uAccent, 0.4 * hash(px * 0.73)), 1.0);
      return;
    }

    // halftone: one round dot per cell, its area follows brightness
    vec2 cellId = floor(px / uCell);
    vec2 centre = (cellId + 0.5) * uCell;
    float y = lumAt(centre);
    if (y < 0.03) discard;  // empty cells draw nothing, not a faint dot
    float r = sqrt(y) * uCell * 0.74;
    float d = length(px - centre);
    float aa = 0.75 * uDpr;
    float on = 1.0 - smoothstep(r - aa, r + aa, d);
    if (on < 0.02) discard;
    gl_FragColor = vec4(uInk, on);
  }
`

function hexToVec3(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

function Bust({ reduced }: { reduced: boolean }) {
  const { gl, size } = useThree()
  const pointer = useRef({ x: -1, y: -1, px: -1, py: -1 })
  const srcAspect = useRef(720 / 900)
  const videoReady = useRef(false)
  const start = useRef<number | null>(null)

  /* the still image shows first; the video takes over once it can play */
  const still = useMemo(
    () =>
      new THREE.TextureLoader().load(STILL_SRC, (t) => {
        const img = t.image as HTMLImageElement
        if (!videoReady.current) srcAspect.current = img.width / img.height
      }),
    [],
  )
  const video = useMemo(() => {
    const v = document.createElement('video')
    v.src = VIDEO_SRC
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.preload = 'auto'
    return v
  }, [])
  const videoTex = useMemo(() => {
    const t = new THREE.VideoTexture(video)
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    return t
  }, [video])

  const trail = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const tex = new THREE.CanvasTexture(c)
    tex.minFilter = THREE.LinearFilter
    return { ctx: c.getContext('2d')!, tex }
  }, [])

  const uniforms = useMemo(
    () => ({
      uSrc: { value: still as THREE.Texture },
      uTrail: { value: trail.tex },
      uRect: { value: new THREE.Vector4() },
      uCell: { value: 7 },
      uDpr: { value: 1 },
      uTime: { value: 0 },
      uReveal: { value: reduced ? 1 : 0 },
      uInk: { value: hexToVec3('#E6DFC8') },
      uAccent: { value: hexToVec3('#E2725B') },
    }),
    [still, trail, reduced],
  )

  useEffect(() => {
    const onReady = () => {
      videoReady.current = true
      srcAspect.current = video.videoWidth / video.videoHeight
      uniforms.uSrc.value = videoTex
    }
    video.addEventListener('canplay', onReady, { once: true })
    if (!reduced) video.play().catch(() => null)
    return () => {
      video.removeEventListener('canplay', onReady)
      video.pause()
    }
  }, [video, videoTex, uniforms, reduced])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect()
      pointer.current.x = (e.clientX - r.left) / r.width
      pointer.current.y = (e.clientY - r.top) / r.height
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [gl])

  useFrame((state, dt) => {
    const dpr = gl.getPixelRatio()
    const W = size.width
    const H = size.height
    if (start.current === null) start.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - start.current

    /* big, centred, standing on the bottom edge */
    const h = H * 0.97
    const w = h * srcAspect.current
    uniforms.uRect.value.set((W / 2 - w / 2) * dpr, 0, w * dpr, h * dpr)
    uniforms.uDpr.value = dpr
    uniforms.uCell.value = Math.round(3.4 * dpr) // about 3.4 css px per dot
    uniforms.uTime.value = t
    uniforms.uReveal.value = reduced ? 1 : Math.min(1, t / 1.6)

    /* trail: fade, then draw along the path the cursor moved */
    const { ctx, tex } = trail
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.max(0.04, dt * 3))})`
    ctx.fillRect(0, 0, 256, 256)
    const p = pointer.current
    if (!reduced && p.px >= 0 && (p.x !== p.px || p.y !== p.py)) {
      const aspect = W / H
      const steps = Math.ceil((Math.hypot((p.x - p.px) * aspect, p.y - p.py) * 256) / 3) + 1
      const r = 26
      for (let i = 0; i <= steps; i++) {
        const k = i / steps
        const x = (p.px + (p.x - p.px) * k) * 256
        const y = (p.py + (p.y - p.py) * k) * 256
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
        g.addColorStop(0, 'rgba(255,255,255,0.5)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1 / aspect, 1) // round on screen
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    p.px = p.x
    p.py = p.y
    tex.needsUpdate = true
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthTest={false}
      />
    </mesh>
  )
}

export default function BustScene({ reduced, active }: { reduced: boolean; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      gl={{ antialias: false, alpha: true }}
      role="img"
      aria-label="Marble bust of Rezwan Islam Nahid, printed in halftone dots. Move your cursor across it."
    >
      <Bust reduced={reduced} />
    </Canvas>
  )
}
