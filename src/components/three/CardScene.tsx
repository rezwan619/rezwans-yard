import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

/* A greeting card that opens. Spine sits at x = 0. */
const W = 1.6
const H = 2.24
const INK = '#1c1a15'
const CREAM = '#ECE6D2'

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

function paper(ctx: CanvasRenderingContext2D, w: number, h: number, base: string) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  // fibre speckle, so it reads as paper and not a flat plane
  for (let i = 0; i < 9000; i++) {
    const a = Math.random() * 0.05
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 1.4})`
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6)
  }
}

function makeTexture(draw: Draw) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = Math.round((1024 * H) / W)
  const ctx = c.getContext('2d')!
  draw(ctx, c.width, c.height)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const front: Draw = (ctx, w, h) => {
  paper(ctx, w, h, CREAM)
  ctx.strokeStyle = 'rgba(28,26,21,0.25)'
  ctx.lineWidth = 3
  ctx.strokeRect(48, 48, w - 96, h - 96)
  ctx.fillStyle = INK
  ctx.textAlign = 'left'
  ctx.font = "italic 210px 'Instrument Serif'"
  ctx.fillText("Rezwan's", 96, h * 0.6)
  ctx.font = "italic 210px 'Instrument Serif'"
  ctx.fillText('yard*', 96, h * 0.6 + 190)
  ctx.font = "700 30px 'Almarai'"
  ctx.fillStyle = 'rgba(28,26,21,0.6)'
  ctx.fillText('A PORTFOLIO, MADE TO OPEN', 100, 150)
  // gold stamp
  ctx.save()
  ctx.translate(w - 210, h - 230)
  ctx.rotate(-0.25)
  const g = ctx.createLinearGradient(-110, -110, 110, 110)
  g.addColorStop(0, '#b8893a')
  g.addColorStop(0.5, '#f1d28a')
  g.addColorStop(1, '#a27628')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, 112, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.font = "700 34px 'Almarai'"
  ctx.fillText('OPEN', 0, -6)
  ctx.fillText('ME', 0, 34)
  ctx.restore()
}

const insideLeft: Draw = (ctx, w, h) => {
  paper(ctx, w, h, '#E9D9C6')
  ctx.fillStyle = INK
  ctx.textAlign = 'left'
  ctx.font = "italic 170px 'Instrument Serif'"
  ctx.fillText('Hello —', 90, 330)
  ctx.font = "400 46px 'Almarai'"
  const lines = [
    'Thanks for opening this.',
    '',
    'Inside: AI-native product',
    'design, shipped for real',
    'brands — with the numbers',
    'to prove it.',
  ]
  lines.forEach((l, i) => ctx.fillText(l, 96, 470 + i * 66))
  ctx.font = "italic 64px 'Instrument Serif'"
  ctx.fillText('— Rezwan', 96, h - 150)
}

const insideRight: Draw = (ctx, w, h) => {
  paper(ctx, w, h, CREAM)
  ctx.fillStyle = 'rgba(28,26,21,0.55)'
  ctx.textAlign = 'left'
  ctx.font = "700 30px 'Almarai'"
  ctx.fillText('PRODUCT DESIGNER · AI-NATIVE', 90, 150)
  ctx.fillStyle = INK
  ctx.font = "italic 120px 'Instrument Serif'"
  ctx.fillText('Rezwan', 86, 300)
  ctx.fillText('Islam Nahid', 86, 410)
  const facts: [string, string][] = [
    ['+8%', 'conversion lift, A/B tested'],
    ['~40%', 'faster production via design system'],
    ['~5 yrs', 'shipping web + mobile products'],
  ]
  facts.forEach(([n, d], i) => {
    const y = 600 + i * 190
    ctx.strokeStyle = 'rgba(28,26,21,0.2)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(90, y - 90)
    ctx.lineTo(w - 90, y - 90)
    ctx.stroke()
    ctx.fillStyle = INK
    ctx.font = "italic 96px 'Instrument Serif'"
    ctx.fillText(n, 90, y + 10)
    ctx.font = "400 34px 'Almarai'"
    ctx.fillStyle = 'rgba(28,26,21,0.7)'
    ctx.fillText(d, 90, y + 62)
  })
  ctx.font = "700 26px 'Almarai'"
  ctx.fillStyle = 'rgba(28,26,21,0.45)'
  ctx.fillText('BUILT WITH CLAUDE + THREE.JS', 90, h - 110)
}

const back: Draw = (ctx, w, h) => {
  paper(ctx, w, h, CREAM)
  ctx.fillStyle = 'rgba(28,26,21,0.5)'
  ctx.textAlign = 'center'
  ctx.font = "italic 70px 'Instrument Serif'"
  ctx.fillText("Rezwan's yard*", w / 2, h - 160)
}

function useCardTextures() {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([
      document.fonts.load("italic 100px 'Instrument Serif'"),
      document.fonts.load("400 40px 'Almarai'"),
      document.fonts.load("700 40px 'Almarai'"),
    ])
      .catch(() => null)
      .then(() => {
        if (alive) setTex([front, insideLeft, insideRight, back].map(makeTexture))
      })
    return () => {
      alive = false
    }
  }, [])
  return tex
}

function Card({ reduced }: { reduced: boolean }) {
  const tex = useCardTextures()
  const tilt = useRef<THREE.Group>(null!)
  const root = useRef<THREE.Group>(null!)
  const cover = useRef<THREE.Group>(null!)
  const openness = useRef(reduced ? 1 : 0)
  const [open, setOpen] = useState(reduced)
  const [hover, setHover] = useState(false)
  const { viewport } = useThree()

  useEffect(() => {
    if (reduced || !tex) return
    const t = setTimeout(() => setOpen(true), 900)
    return () => clearTimeout(t)
  }, [reduced, tex])

  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hover])

  const scale = Math.min(1, viewport.width / (W * 2 * 1.18), viewport.height / (H * 1.35))

  useFrame((state, dt) => {
    if (!root.current) return
    openness.current = reduced
      ? Number(open)
      : THREE.MathUtils.damp(openness.current, Number(open), 2.6, dt)
    const o = openness.current
    cover.current.rotation.y = -Math.PI * 0.86 * o
    cover.current.position.z = Math.sin(o * Math.PI) * 0.08
    // keep the card centred: closed it spans [0, W], open it spans [-W, W]
    root.current.position.x = (-W / 2) * (1 - o)
    if (!reduced) {
      const p = state.pointer
      tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, -p.y * 0.22, 4, dt)
      tilt.current.rotation.y = THREE.MathUtils.damp(tilt.current.rotation.y, p.x * 0.38 - 0.12 * o, 4, dt)
      tilt.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.045
    }
  })

  if (!tex) return null
  const [tFront, tInL, tInR, tBack] = tex
  const mat = (map: THREE.Texture) => (
    <meshStandardMaterial map={map} roughness={0.82} metalness={0.02} />
  )

  return (
    <group scale={scale}>
      <group ref={tilt}>
        <group
          ref={root}
          onClick={(e) => {
            e.stopPropagation()
            setOpen((v) => !v)
          }}
          onPointerOver={() => setHover(true)}
          onPointerOut={() => setHover(false)}
        >
          {/* inside right page + back of card */}
          <mesh position={[W / 2, 0, 0]}>
            <planeGeometry args={[W, H]} />
            {mat(tInR)}
          </mesh>
          <mesh position={[W / 2, 0, -0.004]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[W, H]} />
            {mat(tBack)}
          </mesh>
          {/* the cover, hinged on the spine */}
          <group ref={cover}>
            <mesh position={[W / 2, 0, 0.008]}>
              <planeGeometry args={[W, H]} />
              {mat(tFront)}
            </mesh>
            <mesh position={[W / 2, 0, 0.004]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[W, H]} />
              {mat(tInL)}
            </mesh>
          </group>
        </group>
      </group>
      <ContactShadows
        position={[0, -H / 2 - 0.28, 0]}
        opacity={0.55}
        scale={7}
        blur={2.6}
        far={3}
        resolution={512}
        color="#000000"
      />
    </group>
  )
}

const CONFETTI = ['#E1E0CC', '#E2725B', '#C9A44C', '#8FA98A', '#E9D9C6']

function Confetti({ count = 60, reduced }: { count?: number; reduced: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 9,
        y: (Math.random() - 0.5) * 6,
        z: -1.5 - Math.random() * 3,
        s: 0.04 + Math.random() * 0.07,
        speed: 0.08 + Math.random() * 0.18,
        spin: (Math.random() - 0.5) * 2,
        phase: Math.random() * Math.PI * 2,
      })),
    [count],
  )

  useEffect(() => {
    const c = new THREE.Color()
    seeds.forEach((_, i) => ref.current.setColorAt(i, c.set(CONFETTI[i % CONFETTI.length])))
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [seeds])

  useFrame((state) => {
    const t = reduced ? 0 : state.clock.elapsedTime
    const p = state.pointer
    seeds.forEach((s, i) => {
      const y = ((s.y - t * s.speed + 3) % 6 + 6) % 6 - 3
      dummy.position.set(s.x + Math.sin(t * 0.6 + s.phase) * 0.25 + p.x * 0.3, y, s.z)
      dummy.rotation.set(t * s.spin + s.phase, t * s.spin * 0.7, s.phase)
      dummy.scale.setScalar(s.s)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1.4]} />
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.7} />
    </instancedMesh>
  )
}

function PointerLight() {
  const ref = useRef<THREE.PointLight>(null!)
  useFrame((state) => {
    ref.current.position.set(state.pointer.x * 3, state.pointer.y * 2, 2.5)
  })
  return <pointLight ref={ref} intensity={3.5} distance={8} color="#ffd9a8" />
}

export default function CardScene({
  reduced,
  active,
}: {
  reduced: boolean
  active: boolean
}) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
      aria-label="A 3D greeting card. Click it to open or close."
      role="img"
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={1.25} />
      <directionalLight position={[-4, -2, 2]} intensity={0.35} color="#9fb4ff" />
      <PointerLight />
      <Confetti reduced={reduced} />
      <Card reduced={reduced} />
    </Canvas>
  )
}
