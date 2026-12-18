import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import type { MotionValue } from 'framer-motion'
import { PROJECTS } from '../../data/projects'

/*
 * Concept 3: a gallery hall. Scrolling walks the camera down the hall.
 * As you pass a painting the camera turns to it. Click a painting to open its case study.
 */

const HW = 4.2 // half width of the hall
const HH = 4.6 // ceiling height
const Z0 = 7
const PIC_W = 3.2
const PIC_H = PIC_W / (1200 / 825)
const PIC_Y = 2.35
const frameZ = (i: number) => -4 - i * 6.5
const side = (i: number) => (i % 2 === 0 ? -1 : 1) // -1 left wall, 1 right wall
// the hall grows with the number of paintings
const END_Z = frameZ(PROJECTS.length - 1) - 7.8
const Z1 = END_Z - 2.2
const CAM_START = 5
const CAM_END = END_Z + 5.3
const WASH_Z = Array.from({ length: Math.ceil((2 - END_Z) / 10) }, (_, k) => 2 - k * 10)
export const FIGMA_URL =
  'https://www.figma.com/design/75wfIuNcOhQWAjq9f75Pa2/Design-Share?node-id=278-5654&t=Wg43rTOF3J7AhuE8-1'

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function useFontsReady() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    Promise.all([
      document.fonts.load("40px 'IM Fell English'"),
      document.fonts.load("40px 'IM Fell English SC'"),
      document.fonts.load("40px 'Pinyon Script'"),
    ])
      .catch(() => null)
      .then(() => setOk(true))
  }, [])
  return ok
}

/* ---------- materials shared by every frame ---------- */

function useMats() {
  return useMemo(
    () => ({
      wood: new THREE.MeshStandardMaterial({ color: '#4a2a14', roughness: 0.4, metalness: 0.3 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c9a04a', roughness: 0.3, metalness: 1 }),
      mat: new THREE.MeshStandardMaterial({ color: '#e9e1cc', roughness: 0.95 }),
      wall: new THREE.MeshStandardMaterial({ color: '#6a2219', roughness: 0.92 }),
      wainscot: new THREE.MeshStandardMaterial({ color: '#1e130c', roughness: 0.6, metalness: 0.1 }),
      ceil: new THREE.MeshStandardMaterial({ color: '#0c0b0a', roughness: 1 }),
      strip: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd9a8', emissiveIntensity: 0.45 }),
    }),
    [],
  )
}

/* ---------- one framed painting ---------- */

function Painting({
  index,
  tex,
  mats,
  hovered,
  lit,
  setHover,
  onOpen,
  fonts,
}: {
  index: number
  tex: THREE.Texture
  mats: ReturnType<typeof useMats>
  hovered: boolean
  lit: boolean
  setHover: (i: number | null) => void
  onOpen: (i: number) => void
  fonts: boolean
}) {
  const s = side(index)
  const z = frameZ(index)
  const light = useRef<THREE.SpotLight>(null)
  const target = useRef<THREE.Object3D>(null)
  const p = PROJECTS[index]

  const plaque = useMemo(
    () =>
      canvasTex(640, 240, (c) => {
        c.fillStyle = '#e8e0ca'
        c.fillRect(0, 0, 640, 240)
        c.strokeStyle = '#8a6a33'
        c.lineWidth = 3
        c.strokeRect(12, 12, 616, 216)
        c.fillStyle = '#8e1b15'
        c.font = "30px 'IM Fell English SC', serif"
        c.fillText(`No. ${index + 1}  ·  ${p.year}`, 40, 66)
        c.fillStyle = '#21150b'
        c.font = "64px 'IM Fell English', serif"
        c.fillText(p.title, 40, 140)
        c.fillStyle = '#5b4126'
        c.font = "italic 30px 'IM Fell English', serif"
        c.fillText(p.category, 40, 196)
      }),
    // fonts: redraw once the web fonts are ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, fonts],
  )

  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current
  }, [])

  useFrame((_, dt) => {
    const l = light.current
    if (!l) return
    l.intensity = THREE.MathUtils.damp(l.intensity, hovered ? 30 : lit ? 22 : 12, 5, dt)
  })

  const fw = PIC_W + 0.5
  const fh = PIC_H + 0.5
  const T = 0.16

  return (
    <group position={[s * (HW - 0.02), 0, z]} rotation={[0, -s * Math.PI * 0.5, 0]}>
      {/* the light from the ceiling, aimed at the picture */}
      <spotLight ref={light} position={[0, HH - 0.2, 2.1]} angle={0.7} penumbra={1} decay={2} distance={9} color="#ffe6c8" intensity={22} />
      <object3D ref={target} position={[0, PIC_Y, 0]} />

      {/* moulding */}
      <group position={[0, PIC_Y, 0.06]}>
        <mesh material={mats.wood} position={[0, fh / 2, 0]}>
          <boxGeometry args={[fw + T * 2, T, 0.12]} />
        </mesh>
        <mesh material={mats.wood} position={[0, -fh / 2, 0]}>
          <boxGeometry args={[fw + T * 2, T, 0.12]} />
        </mesh>
        <mesh material={mats.wood} position={[-fw / 2, 0, 0]}>
          <boxGeometry args={[T, fh, 0.12]} />
        </mesh>
        <mesh material={mats.wood} position={[fw / 2, 0, 0]}>
          <boxGeometry args={[T, fh, 0.12]} />
        </mesh>
        {/* gold fillet */}
        {[
          [0, fh / 2 - T / 2 - 0.02, fw, 0.035],
          [0, -fh / 2 + T / 2 + 0.02, fw, 0.035],
          [-fw / 2 + T / 2 + 0.02, 0, 0.035, fh],
          [fw / 2 - T / 2 - 0.02, 0, 0.035, fh],
        ].map(([x, y, w, h], k) => (
          <mesh key={k} material={mats.gold} position={[x, y, 0.065]}>
            <boxGeometry args={[w, h, 0.02]} />
          </mesh>
        ))}
        {/* mat board */}
        <mesh material={mats.mat} position={[0, 0, -0.02]}>
          <planeGeometry args={[fw, fh]} />
        </mesh>
        {/* the picture */}
        <mesh
          position={[0, 0, -0.01]}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHover(index)
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            setHover(null)
            document.body.style.cursor = ''
          }}
          onClick={(e) => {
            e.stopPropagation()
            onOpen(index)
          }}
        >
          <planeGeometry args={[PIC_W, PIC_H]} />
          {/* mostly self-lit and matte, so the design reads true instead of washing out under the spotlight */}
          <meshStandardMaterial map={tex} roughness={1} metalness={0} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={hovered ? 0.62 : lit ? 0.55 : 0.2} />
        </mesh>
      </group>

      {/* plaque */}
      <mesh position={[-(fw / 2 + 0.75), 1.6, 0.02]}>
        <planeGeometry args={[0.96, 0.36]} />
        <meshStandardMaterial map={plaque} roughness={0.7} />
      </mesh>
    </group>
  )
}

/* ---------- the hall ---------- */

function Hall({ mats }: { mats: ReturnType<typeof useMats> }) {
  const len = Z0 - Z1
  const mid = (Z0 + Z1) / 2
  const floorMap = useMemo(() => {
    const t = canvasTex(1024, 1024, (c) => {
      c.fillStyle = '#6b5e52'
      c.fillRect(0, 0, 1024, 1024)
      const img = c.getImageData(0, 0, 1024, 1024)
      for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * 22
        img.data[i] += n
        img.data[i + 1] += n
        img.data[i + 2] += n
      }
      c.putImageData(img, 0, 0)
      c.strokeStyle = 'rgba(20,14,10,0.9)'
      c.lineWidth = 4
      for (let k = 0; k <= 2; k++) {
        c.beginPath()
        c.moveTo(0, k * 512)
        c.lineTo(1024, k * 512)
        c.stroke()
        c.beginPath()
        c.moveTo(k * 512, 0)
        c.lineTo(k * 512, 1024)
        c.stroke()
      }
    })
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(HW / 1.6, len / 3.2)
    return t
  }, [len])

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, mid]}>
        <planeGeometry args={[HW * 2, len]} />
        <MeshReflectorMaterial
          map={floorMap}
          blur={[300, 80]}
          resolution={512}
          mixBlur={0.8}
          mixStrength={7}
          roughness={0.7}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          color="#b8a898"
          metalness={0.55}
          mirror={0.5}
        />
      </mesh>
      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HH, mid]} material={mats.ceil}>
        <planeGeometry args={[HW * 2, len]} />
      </mesh>
      {/* light strips in the ceiling */}
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, HH - 0.01, mid]} rotation={[Math.PI / 2, 0, 0]} material={mats.strip}>
          <planeGeometry args={[0.05, len]} />
        </mesh>
      ))}
      {/* soft wash of light down the hall */}
      {WASH_Z.map((z) => (
        <pointLight key={z} position={[0, HH - 0.4, z]} intensity={12} distance={16} decay={2} color="#ffd2a0" />
      ))}
      {/* walls */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * HW, HH / 2, mid]} rotation={[0, -s * Math.PI * 0.5, 0]} material={mats.wall}>
            <planeGeometry args={[len, HH]} />
          </mesh>
          <mesh position={[s * (HW - 0.03), 0.35, mid]} material={mats.wainscot}>
            <boxGeometry args={[0.06, 0.7, len]} />
          </mesh>
          <mesh position={[s * (HW - 0.06), 0.71, mid]} material={mats.gold}>
            <boxGeometry args={[0.03, 0.025, len]} />
          </mesh>
        </group>
      ))}
      {/* back wall behind the start, and the end wall */}
      <mesh position={[0, HH / 2, Z0]} rotation={[0, Math.PI, 0]} material={mats.wall}>
        <planeGeometry args={[HW * 2, HH]} />
      </mesh>
      <mesh position={[0, HH / 2, END_Z - 0.02]} material={mats.wall}>
        <planeGeometry args={[HW * 2, HH]} />
      </mesh>
    </group>
  )
}

function EndPiece({
  mats,
  fonts,
  setHover: report,
}: {
  mats: ReturnType<typeof useMats>
  fonts: boolean
  setHover: (i: number | null) => void
}) {
  const [hover, setHover] = useState(false)
  const light = useRef<THREE.SpotLight>(null)
  const target = useRef<THREE.Object3D>(null)
  const tex = useMemo(
    () =>
      canvasTex(1280, 720, (c) => {
        const g = c.createRadialGradient(640, 330, 50, 640, 360, 760)
        g.addColorStop(0, '#2b0f0c')
        g.addColorStop(1, '#120605')
        c.fillStyle = g
        c.fillRect(0, 0, 1280, 720)
        c.textAlign = 'center'
        c.fillStyle = '#c9a04a'
        c.font = "38px 'IM Fell English SC', serif"
        c.fillText('The archive continues', 640, 220)
        c.fillStyle = '#efe6cf'
        c.font = "150px 'Pinyon Script', cursive"
        c.fillText('More in Figma', 640, 400)
        c.fillStyle = '#c9b48a'
        c.font = "italic 40px 'IM Fell English', serif"
        c.fillText('Click to open the full design file', 640, 520)
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fonts],
  )
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current
  }, [])
  useFrame((_, dt) => {
    if (light.current) light.current.intensity = THREE.MathUtils.damp(light.current.intensity, hover ? 80 : 45, 6, dt)
  })
  const w = 4.4
  const h = w * (720 / 1280)
  return (
    <group position={[0, 2.15, END_Z]}>
      <spotLight ref={light} position={[0, HH - 2.35, 3]} angle={0.6} penumbra={0.8} decay={2} distance={10} color="#ffe0b8" intensity={45} />
      <object3D ref={target} position={[0, 0, 0]} />
      <mesh material={mats.wood} position={[0, 0, 0.02]}>
        <boxGeometry args={[w + 0.36, h + 0.36, 0.1]} />
      </mesh>
      <mesh
        position={[0, 0, 0.08]}
        onPointerOver={() => {
          setHover(true)
          report(PROJECTS.length)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHover(false)
          report(null)
          document.body.style.cursor = ''
        }}
        onClick={() => window.open(FIGMA_URL, '_blank', 'noopener')}
      >
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.8} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={hover ? 0.35 : 0.18} />
      </mesh>
    </group>
  )
}

/* ---------- camera walk ---------- */

/*
 * The walk stops at the entrance, in front of each painting, and at the end wall.
 * Scroll moves between stops, and the camera rests at each stop for a while,
 * so a painting stays still while you look at it.
 */
export const STOPS = PROJECTS.length + 2
type Pose = { x: number; z: number; yaw: number }

function stopPose(k: number): Pose {
  if (k <= 0) return { x: 0, z: CAM_START, yaw: 0 }
  if (k >= STOPS - 1) return { x: 0, z: CAM_END, yaw: 0 }
  const i = k - 1
  const sd = side(i)
  const x = -sd * 0.9
  const z = frameZ(i) + 2.0
  // look at the centre of the painting
  const dx = sd * HW - x
  const dz = frameZ(i) - z
  return { x, z, yaw: Math.atan2(-dx, -dz) }
}

function closePose(i: number): Pose {
  const sd = side(i)
  return { x: sd * (HW - 3.1), z: frameZ(i), yaw: -sd * Math.PI * 0.5 }
}

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

function Walker({
  progress,
  focus,
  onStop,
}: {
  progress: MotionValue<number>
  focus: number | null
  onStop: (k: number | null) => void
}) {
  const { camera, pointer } = useThree()
  const st = useRef({ x: 0, z: CAM_START, yaw: 0, stop: -2 as number | null, look: 0 })

  useFrame((_, dt) => {
    const p = THREE.MathUtils.clamp(progress.get(), 0, 1)
    const seg = p * (STOPS - 1)
    const k = Math.min(STOPS - 2, Math.floor(seg))
    const u = seg - k
    // rest for the first and last quarter of each segment, travel in the middle
    const e = smoother(THREE.MathUtils.clamp((u - 0.25) / 0.5, 0, 1))
    const a = stopPose(k)
    const b = stopPose(k + 1)
    let tx = a.x + (b.x - a.x) * e
    let tz = a.z + (b.z - a.z) * e
    let tyaw = a.yaw + (b.yaw - a.yaw) * e

    const s = st.current
    if (focus !== null) {
      const c = closePose(focus)
      tx = c.x
      tz = c.z
      tyaw = c.yaw
    }
    const rate = focus !== null ? 3.2 : 4.5
    s.x = THREE.MathUtils.damp(s.x, tx, rate, dt)
    s.z = THREE.MathUtils.damp(s.z, tz, rate, dt)
    s.yaw = THREE.MathUtils.damp(s.yaw, tyaw, rate, dt)
    s.look = THREE.MathUtils.damp(s.look, focus !== null ? 0 : 1, 4, dt)

    camera.position.set(s.x + pointer.x * 0.1 * s.look, 1.95 + pointer.y * 0.05 * s.look, s.z)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = s.yaw - pointer.x * 0.06 * s.look
    camera.rotation.x = (0.02 + pointer.y * 0.035) * s.look + (1 - s.look) * 0.08

    const near = Math.round(seg)
    const resting = Math.abs(seg - near) < 0.32 ? near : null
    if (resting !== s.stop) {
      s.stop = resting
      onStop(resting)
    }
  })
  return null
}

function Gallery({
  progress,
  focus,
  stop,
  onOpen,
  onStop,
  onHover,
  onReady,
}: {
  progress: MotionValue<number>
  focus: number | null
  stop: number | null
  onOpen: (i: number) => void
  onStop: (k: number | null) => void
  onHover: (i: number | null) => void
  onReady: () => void
}) {
  const covers = useTexture(PROJECTS.map((p) => p.cover))
  const { gl } = useThree()
  useMemo(
    () =>
      covers.forEach((t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = gl.capabilities.getMaxAnisotropy()
      }),
    [covers, gl],
  )
  const mats = useMats()
  const fonts = useFontsReady()
  const [hover, setHoverState] = useState<number | null>(null)
  const setHover = (i: number | null) => {
    setHoverState(i)
    onHover(i)
  }
  useEffect(() => {
    const t = setTimeout(onReady, 250)
    return () => clearTimeout(t)
  }, [onReady])

  const room = focus ?? (stop !== null && stop >= 1 && stop <= PROJECTS.length ? stop - 1 : null)

  return (
    <>
      <Walker progress={progress} focus={focus} onStop={onStop} />
      <Hall mats={mats} />
      {PROJECTS.map((_, i) => (
        <Painting
          key={i}
          index={i}
          tex={covers[i]}
          mats={mats}
          hovered={hover === i}
          lit={room === null || room === i}
          setHover={setHover}
          onOpen={onOpen}
          fonts={fonts}
        />
      ))}
      <EndPiece mats={mats} fonts={fonts} setHover={setHover} />
    </>
  )
}

export default function GalleryScene({
  progress,
  active,
  focus,
  stop,
  onOpen,
  onStop,
  onHover,
  onReady,
}: {
  progress: MotionValue<number>
  active: boolean
  focus: number | null
  stop: number | null
  onOpen: (i: number) => void
  onStop: (k: number | null) => void
  onHover: (i: number | null) => void
  onReady: () => void
}) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ fov: 52, near: 0.1, far: 60, position: [0, 1.95, CAM_START] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onPointerMissed={() => (document.body.style.cursor = '')}
    >
      <color attach="background" args={['#070605']} />
      <fog attach="fog" args={['#070605', 16, 46]} />
      <ambientLight intensity={0.4} color="#ffe9d2" />
      <hemisphereLight args={['#5a4232', '#000000', 0.6]} />
      <Suspense fallback={null}>
        <Gallery
          progress={progress}
          focus={focus}
          stop={stop}
          onOpen={onOpen}
          onStop={onStop}
          onHover={onHover}
          onReady={onReady}
        />
      </Suspense>
    </Canvas>
  )
}
