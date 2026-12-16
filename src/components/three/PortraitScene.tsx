import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

/*
 * Two-tone print portrait.
 * - An ordered (Bayer) dot grid draws the photo in cream on the dark hero.
 * - Around the cursor, a "lens" switches to finer, moving grain with a warm tint.
 * - The face turns slightly toward the cursor (a fake 3D bulge in the image).
 * With no mouse (phones), the lens drifts over the face by itself.
 */

const vertex = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec4 uRect;     // portrait x, y, w, h in buffer px (origin bottom-left)
  uniform vec2 uLens;     // lens centre in buffer px
  uniform vec2 uTilt;     // -1..1
  uniform float uLensR;
  uniform float uCell;
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uInk;
  uniform vec3 uAccent;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    vec2 px = gl_FragCoord.xy;

    float d = distance(px, uLens);
    float lens = 1.0 - smoothstep(uLensR * 0.45, uLensR, d);
    bool inLens = hash(floor(px / 2.0) + 0.17) < lens;

    float cell = inLens ? max(1.0, floor(uCell * 0.5)) : uCell;
    vec2 cellId = floor(px / cell);
    vec2 c = (cellId + 0.5) * cell;
    vec2 uv = (c - uRect.xy) / uRect.zw;

    // fake 3D: the face bulges, so it shifts more than the edges
    float bulge = exp(-dot((uv - vec2(0.5, 0.58)) * vec2(1.7, 1.25), (uv - vec2(0.5, 0.58)) * vec2(1.7, 1.25)) * 3.0);
    uv -= uTilt * vec2(0.05, 0.03) * bulge;

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    vec4 t = texture2D(uTex, uv);
    if (t.a < 0.08) discard;

    float lum = pow(smoothstep(0.08, 0.95, t.r), 1.4);  // darker mid-tones keep eyes and brows readable
    lum *= smoothstep(0.0, 0.2, uv.y);                                  // soft fade at the shoulders
    lum *= clamp((uReveal * 1.35 - (1.0 - uv.y)) / 0.35, 0.0, 1.0);    // prints in from the top

    float threshold = inLens ? hash(cellId + floor(uTime * 14.0)) : bayer4(cellId) * 0.94 + 0.03;
    if (lum <= threshold) discard;

    vec3 col = inLens ? mix(uInk, uAccent, 0.25 + 0.5 * hash(cellId * 1.31)) : uInk;
    gl_FragColor = vec4(col, t.a);
  }
`

function Portrait({ reduced }: { reduced: boolean }) {
  const tex = useTexture('/portrait.webp')
  const { size, gl } = useThree()
  const pointer = useRef({ x: -1e4, y: -1e4, at: -1e9 })
  const lens = useRef({ x: -1e4, y: -1e4 })
  const tilt = useRef({ x: 0, y: 0 })
  const start = useRef<number | null>(null)

  const uniforms = useMemo(
    () => ({
      uTex: { value: tex },
      uRect: { value: new THREE.Vector4() },
      uLens: { value: new THREE.Vector2(-1e4, -1e4) },
      uTilt: { value: new THREE.Vector2() },
      uLensR: { value: 150 },
      uCell: { value: 4 },
      uTime: { value: 0 },
      uReveal: { value: reduced ? 1 : 0 },
      uInk: { value: new THREE.Color('#E6DFC8') },
      uAccent: { value: new THREE.Color('#E2725B') },
    }),
    [tex, reduced],
  )

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect()
      pointer.current = { x: e.clientX - r.left, y: r.bottom - e.clientY, at: performance.now() }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [gl])

  useFrame((state, dt) => {
    const dpr = state.gl.getPixelRatio()
    const W = size.width
    const H = size.height
    const img = tex.image as HTMLImageElement
    const aspect = img.width / img.height
    const mobile = W < 768

    let h = mobile ? H * 0.37 : H * 0.97
    let w = h * aspect
    if (!mobile && w > W * 0.5) {
      w = W * 0.5
      h = w / aspect
    }
    const cx = mobile ? W * 0.5 : W * 0.74
    const by = mobile ? H * 0.565 : 0
    const faceY = by + h * 0.6

    if (start.current === null) start.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - start.current

    const p = pointer.current
    const inside = p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H
    const active = inside && performance.now() - p.at < 2500

    let tx = -1e4
    let ty = -1e4
    if (active) {
      tx = p.x
      ty = p.y
    } else if (!reduced) {
      tx = cx + Math.sin(t * 0.45) * w * 0.28
      ty = faceY + Math.sin(t * 0.31) * h * 0.18
    }
    const k = Math.min(1, dt * 7)
    if (lens.current.x < -1e3) lens.current = { x: tx, y: ty }
    lens.current.x += (tx - lens.current.x) * k
    lens.current.y += (ty - lens.current.y) * k

    const ttx = active ? THREE.MathUtils.clamp((p.x - cx) / (W * 0.4), -1, 1) : reduced ? 0 : Math.sin(t * 0.3) * 0.35
    const tty = active ? THREE.MathUtils.clamp((p.y - faceY) / (H * 0.5), -1, 1) : 0
    tilt.current.x += (ttx - tilt.current.x) * Math.min(1, dt * 3)
    tilt.current.y += (tty - tilt.current.y) * Math.min(1, dt * 3)

    const u = uniforms
    u.uRect.value.set((cx - w / 2) * dpr, by * dpr, w * dpr, h * dpr)
    u.uLens.value.set(lens.current.x * dpr, lens.current.y * dpr)
    u.uTilt.value.set(tilt.current.x, tilt.current.y)
    u.uLensR.value = (mobile ? 90 : 150) * dpr
    u.uCell.value = Math.max(2, Math.round((mobile ? 2.5 : 4) * dpr))
    u.uTime.value = reduced ? 0 : t
    u.uReveal.value = reduced ? 1 : Math.min(1, t / 1.8)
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

export default function PortraitScene({ reduced, active }: { reduced: boolean; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      gl={{ antialias: false, alpha: true }}
      role="img"
      aria-label="Portrait of Rezwan Islam Nahid, drawn in printed dots. Move your cursor over it."
    >
      <Portrait reduced={reduced} />
    </Canvas>
  )
}
