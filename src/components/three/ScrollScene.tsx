import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import type { MotionValue } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import * as THREE from 'three'
import {
  H_OPEN, MAX_LINES, PH, PW, PX, R_CLOSED, RH, RW, TH, TW,
  buildInkLayout, loadInkFonts, quillTip, toLocal, type InkLayout,
} from './scroll/ink'
import { QUILL_LEN, bakeParchment, parchmentTarget, buildQuill, buildSeal, capAssets, rollGeometry } from './scroll/assets'
import { dustFragment, dustVertex, paperFragment, paperVertex, sandFragment, sandVertex } from './scroll/shaders'
import { MAX_ABOUT_LINES, buildAboutLayout, type AboutLayout } from './scroll/about'

type Ptr = { x: number; y: number; inside: boolean }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a))

// Scroll timeline (fraction of the pinned section).
// Seal breaks, scroll opens on the About letter, wind blows the letter away as sand,
// then the quill writes the toolkit.
const CRACK = [0.02, 0.05] as const
const OPEN = [0.055, 0.16] as const
const FALL = [0.055, 0.2] as const
const AWRITE = [0.16, 0.4] as const // the quill writes the letter
const BLOW_AT = 0.48 // past this point a gust blows the letter away (back above it, it returns)
const WRITE = [0.54, 0.93] as const // the quill writes the toolkit
const WRITE_MAX_RATE = 1 / 6 // the quill writes the toolkit in 6 s at most
const AWRITE_MAX_RATE = 1 / 8 // and the letter in 8 s at most
const BLOW_TIME = 2.6 // seconds for one full gust
const HURRY = 2.5 // writing speed-up while the page waits at the end of the section

// Rolled-paper radius for a given opening (paper length left on each roll).
const R_CORE2 = 0.0352
const R_K = 0.0203
const rollR = (h: number) => Math.sqrt(R_CORE2 + (R_K * (PH - h)) / 2)

const NOTE_W = 1800
const NOTE_H = 112
const NOTE_BASE = 76

/** Local-space box around all the writing (toolkit and letter), plus the hover note line. */
function textBox(L: InkLayout, A: AboutLayout) {
  let x0 = Infinity
  let x1 = -Infinity
  for (const l of L.lines) {
    x0 = Math.min(x0, l.x)
    x1 = Math.max(x1, l.x + l.w)
  }
  const first = L.lines[0]
  const [lx0, top] = toLocal(x0, first.base - first.size)
  const [lx1, bottom] = toLocal(x1, L.noteBase + 20)
  return new THREE.Vector4(
    Math.min(lx0, A.box[0]),
    Math.min(bottom, A.box[1]),
    Math.max(lx1, A.box[2]),
    Math.max(top, A.box[3]),
  )
}

const flourish = (s: number) => 0.55 * Math.sin(s * Math.PI) - 0.35 * Math.sin(s * 2 * Math.PI) * (1 - s)

/** CSS matrix3d that maps a w×h element onto a projected quad (TL, TR, BR, BL). */
function quadTransform(w: number, h: number, q: number[][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
  const den = dx1 * dy2 - dx2 * dy1
  const g = (dx3 * dy2 - dx2 * dy3) / den
  const hh = (dx1 * dy3 - dx3 * dy1) / den
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${c},${f},0,1)`
}

interface SceneProps {
  layout: InkLayout
  about: AboutLayout
  progress?: MotionValue<number>
  ptr: MutableRefObject<Ptr>
  hover: MutableRefObject<number>
  overlay: RefObject<HTMLDivElement>
  reduced: boolean
  doneRef?: MutableRefObject<boolean>
}

function Scene({ layout, about, progress, ptr, hover, overlay, reduced, doneRef }: SceneProps) {
  const gl = useThree((s) => s.gl)
  const root = useRef<THREE.Group>(null!)
  const topRoll = useRef<THREE.Group>(null!)
  const botRoll = useRef<THREE.Group>(null!)
  const topSpin = useRef<THREE.Group>(null!)
  const botSpin = useRef<THREE.Group>(null!)
  const topMesh = useRef<THREE.Mesh>(null!)
  const botMesh = useRef<THREE.Mesh>(null!)
  const key = useRef<THREE.DirectionalLight>(null!)
  const candle = useRef<THREE.PointLight>(null!)

  const bake = useMemo(() => {
    const rt = parchmentTarget()
    bakeParchment(gl, rt)
    return rt
  }, [gl])
  const cap = useMemo(() => capAssets(), [])
  const rollGeo = useMemo(() => rollGeometry(), [])
  const rollMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: bake.texture,
        color: new THREE.Color().setRGB(0.9, 0.82, 0.7),
        roughness: 0.85,
        envMapIntensity: 0.35,
      }),
    [bake],
  )
  const seal = useMemo(() => buildSeal(), [])
  const quill = useMemo(() => buildQuill(), [])

  const tex = useMemo(() => {
    const ink = new THREE.DataTexture(layout.ink, RW, RH, THREE.RGFormat, THREE.UnsignedByteType)
    ink.generateMipmaps = true
    ink.minFilter = THREE.LinearMipmapLinearFilter
    ink.magFilter = THREE.LinearFilter
    ink.anisotropy = 8
    ink.needsUpdate = true
    const idx = new THREE.DataTexture(layout.idx, RW, RH, THREE.RedFormat, THREE.UnsignedByteType)
    idx.minFilter = THREE.NearestFilter
    idx.magFilter = THREE.NearestFilter
    idx.needsUpdate = true
    const nc = document.createElement('canvas')
    nc.width = NOTE_W
    nc.height = NOTE_H
    const note = new THREE.CanvasTexture(nc)
    note.anisotropy = 4
    const ab = new THREE.DataTexture(about.ink, RW, RH, THREE.RGFormat, THREE.UnsignedByteType)
    ab.generateMipmaps = true
    ab.minFilter = THREE.LinearMipmapLinearFilter
    ab.magFilter = THREE.LinearFilter
    ab.anisotropy = 8
    ab.needsUpdate = true
    const aIdx = new THREE.DataTexture(about.idx, RW, RH, THREE.RedFormat, THREE.UnsignedByteType)
    aIdx.minFilter = THREE.NearestFilter
    aIdx.magFilter = THREE.NearestFilter
    aIdx.needsUpdate = true
    return { ink, idx, note, nc, ab, aIdx }
  }, [layout, about])

  const aboutBox = useMemo(() => new THREE.Vector4(...about.box), [about])
  const paperMat = useMemo(() => {
    const lines = Array.from({ length: MAX_LINES }, () => new THREE.Vector4(0, 0, 2, 2))
    layout.lines.forEach((l, i) => lines[i].set(l.x / TW, (l.x + l.w) / TW, l.t0, l.t1))
    const aLines = Array.from({ length: MAX_ABOUT_LINES }, () => new THREE.Vector4(0, 0, 2, 2))
    about.lines.forEach((l, i) => aLines[i].set(l.x / TW, (l.x + l.w) / TW, l.t0, l.t1))
    const nx = NOTE_W / 2 / PX
    const ny0 = PH / 2 - (layout.noteBase + (NOTE_H - NOTE_BASE)) / PX
    const ny1 = PH / 2 - (layout.noteBase - NOTE_BASE) / PX
    return new THREE.ShaderMaterial({
      vertexShader: paperVertex,
      fragmentShader: paperFragment,
      transparent: true,
      uniforms: {
        uBake: { value: bake.texture },
        uInk: { value: tex.ink },
        uIdx: { value: tex.idx },
        uNote: { value: tex.note },
        uLine: { value: lines },
        uSize: { value: new THREE.Vector2(PW, PH) },
        uTexel: { value: new THREE.Vector2(1 / bake.width, 1 / bake.height) },
        uH: { value: R_CLOSED },
        uR: { value: R_CLOSED },
        uWrite: { value: 0 },
        uDry: { value: 0 },
        uLift: { value: 0 },
        uLiftP: { value: new THREE.Vector2(0, 0) },
        uKeyDir: { value: new THREE.Vector3(-0.4, 0.55, 0.75) },
        uKeyCol: { value: new THREE.Vector3(1.0, 0.86, 0.7).multiplyScalar(1.05) },
        uCandle: { value: new THREE.Vector3(-2.5, 2.2, 2) },
        uCandleCol: { value: new THREE.Vector3(1.0, 0.58, 0.28).multiplyScalar(1.6) },
        uAmb: { value: new THREE.Vector3(0.2, 0.16, 0.13) },
        uCam: { value: new THREE.Vector3(0, 0, 12) },
        uQS: { value: new THREE.Vector4() },
        uQOn: { value: 0 },
        uUL: { value: new THREE.Vector4() },
        uULs: { value: new THREE.Vector3() },
        uNoteBox: { value: new THREE.Vector4(-nx, ny0, nx, ny1) },
        uNoteS: { value: new THREE.Vector2() },
        uTextBox: { value: textBox(layout, about) },
        uAbout: { value: tex.ab },
        uAIdx: { value: tex.aIdx },
        uALine: { value: aLines },
        uAWrite: { value: 0 },
        uADry: { value: 0 },
        uAboutBox: { value: aboutBox },
        uD: { value: 0 },
        uTkFade: { value: 1 },
        uWind: { value: 0 },
        uTime: { value: 0 },
      },
    })
  }, [bake, tex, layout, about, aboutBox])
  const paperGeo = useMemo(() => new THREE.PlaneGeometry(PW, PH, 220, 180), [])

  const dust = useMemo(() => {
    const N = 170
    const pos = new Float32Array(N * 3)
    const seed = new Float32Array(N * 4)
    for (let i = 0; i < N; i++) {
      pos.set([(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, 0.2 + Math.random() * 2.6], i * 3)
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    const m = new THREE.ShaderMaterial({
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uDpr: { value: 1 }, uCandle: { value: new THREE.Vector3() } },
    })
    return { g, m }
  }, [])

  const sand = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(about.grains, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(about.seeds, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50) // grains fly far; never cull
    const m = new THREE.ShaderMaterial({
      vertexShader: sandVertex,
      fragmentShader: sandFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uD: { value: 0 },
        uAboutBox: { value: aboutBox },
        uTime: { value: 0 },
        uDpr: { value: 1 },
        uCandle: { value: new THREE.Vector3() },
      },
    })
    return { g, m }
  }, [about, aboutBox])

  useEffect(() => {
    // The bake lives only on the GPU: paint it again if a remount disposed it.
    bakeParchment(gl, bake)
    return () => {
      bake.dispose()
      rollGeo.dispose()
      rollMat.dispose()
      paperMat.dispose()
      paperGeo.dispose()
      tex.ink.dispose()
      tex.idx.dispose()
      tex.note.dispose()
      dust.g.dispose()
      dust.m.dispose()
      tex.ab.dispose()
      tex.aIdx.dispose()
      sand.g.dispose()
      sand.m.dispose()
    }
  }, [gl, bake, rollGeo, rollMat, paperMat, paperGeo, tex, dust, sand])

  // Per-frame state that must not trigger React renders.
  const st = useRef({
    sp: reduced ? 1 : 0,
    W: 0,
    D: 0,
    gust: 0,
    tkFade: 1,
    wind: 0,
    hist: [] as [number, number][],
    aW: 0,
    aHist: [] as [number, number][],
    lastAW: 0,
    lastW: 0,
    idle: 0,
    tip: new THREE.Vector3(PW * 0.8, 2.2, 2.6),
    tipT: { x: 0, y: 0, z: 0 },
    lift: 0,
    candle: new THREE.Vector3(-2.5, 2.2, 2),
    paperLift: 0,
    liftP: new THREE.Vector2(),
    tilt: new THREE.Vector2(),
    hov: { i: -1, reveal: 0, alpha: 0, dry: 0, note: 0, noteA: 0 },
    shown: false,
    prevTip: new THREE.Vector3(PW * 0.8, 2.2, 2.6),
    tipVel: new THREE.Vector3(),
    qdir: new THREE.Vector3(0.42, 0.62, 0.66).normalize(),
    qvel: new THREE.Vector3(),
  })

  const tmp = useMemo(
    () => ({
      v: new THREE.Vector3(),
      v2: new THREE.Vector3(),
      inv: new THREE.Matrix4(),
      ray: new THREE.Ray(),
      rc: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      X: new THREE.Vector3(),
      Y: new THREE.Vector3(),
      Z: new THREE.Vector3(),
      m: new THREE.Matrix4(),
      e: new THREE.Euler(),
      q: new THREE.Quaternion(),
    }),
    [],
  )

  const drawNote = (text: string) => {
    const ctx = tex.nc.getContext('2d')!
    ctx.clearRect(0, 0, NOTE_W, NOTE_H)
    ctx.font = 'italic 54px "IM Fell English"'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff'
    ctx.fillText(text, NOTE_W / 2, NOTE_BASE)
    tex.note.needsUpdate = true
  }

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const t = state.clock.elapsedTime
    const cam = state.camera as THREE.PerspectiveCamera
    const u = paperMat.uniforms

    // ---- scroll
    const p = reduced ? 1 : progress ? progress.get() : 1
    s.sp += (p - s.sp) * (1 - Math.exp(-dt * 7))
    const sp = reduced ? 1 : s.sp
    const crack = range(sp, CRACK[0], CRACK[1])
    const open = ease(range(sp, OPEN[0], OPEN[1]))
    const fall = range(sp, FALL[0], FALL[1])
    const wTarget = range(sp, WRITE[0], WRITE[1])
    // At the end of the section the page waits for the story to finish (see Toolkit),
    // so the quill and the wind hurry a little while the visitor waits.
    const hurry = p > 0.97 ? HURRY : 1

    // The letter: written once by the quill, never un-written.
    const aTarget = open > 0.97 ? range(sp, AWRITE[0], AWRITE[1]) : 0
    if (reduced) s.aW = open > 0.97 ? 1 : 0
    else if (aTarget > s.aW) s.aW = Math.min(aTarget, s.aW + dt * AWRITE_MAX_RATE * hurry)
    const aW = s.aW
    s.aHist.push([t, aW])
    while (s.aHist.length > 2 && s.aHist[1][0] < t - 1.2) s.aHist.shift()
    u.uAWrite.value = aW
    u.uADry.value = reduced ? 1 : s.aHist[0][0] <= t - 1.2 ? s.aHist[0][1] : 0

    // The wind: follows the scroll both ways, but never faster than a real gust.
    // A small dead zone around the trigger so a tiny scroll does not flip it back and forth.
    // The wind comes only once the letter is finished and its ink has had a moment.
    if (p > BLOW_AT + 0.01 && aW >= 1 && u.uADry.value >= 1) s.gust = 1
    else if (p < BLOW_AT - 0.01) s.gust = 0
    const dGoal = s.gust
    const rate = (reduced ? 3 : (1 / BLOW_TIME) * Math.min(hurry, 1.6)) * dt
    s.D += THREE.MathUtils.clamp(dGoal - s.D, -rate, rate)
    const blowing = s.D > 0.001 && s.D < 0.999
    s.wind += ((blowing ? 1 : 0) - s.wind) * (1 - Math.exp(-dt * 3))

    // The quill writes only on clean paper. If the letter comes back (scrolling up),
    // the toolkit ink fades away first and the writing starts over next time.
    if (s.D < 0.999) {
      if (s.W > 0) {
        s.tkFade -= dt / 0.45
        if (s.tkFade <= 0) {
          s.W = 0
          s.hist.length = 0
          s.tkFade = 1
        }
      }
    } else if (wTarget > s.W) {
      // Ink never un-writes while the paper stays clean.
      s.W = reduced ? 1 : Math.min(wTarget, s.W + dt * WRITE_MAX_RATE * hurry)
    }
    const W = s.W
    u.uD.value = s.D
    u.uTkFade.value = s.tkFade
    u.uWind.value = s.wind
    u.uTime.value = t
    sand.m.uniforms.uD.value = s.D
    sand.m.uniforms.uTime.value = t
    sand.m.uniforms.uDpr.value = state.gl.getPixelRatio()

    // wet ink dries ~1.2 s after the quill passes
    s.hist.push([t, W])
    while (s.hist.length > 2 && s.hist[1][0] < t - 1.2) s.hist.shift()
    const dry = s.hist[0][0] <= t - 1.2 ? s.hist[0][1] : 0
    u.uWrite.value = W
    u.uDry.value = reduced ? 1 : dry
    // the whole story is told: letter, wind, toolkit written and dry
    if (doneRef) doneRef.current = reduced || (s.D >= 0.999 && W >= 1 && dry >= 1)

    // ---- camera framing
    const aspect = state.size.width / state.size.height
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const dist = Math.max((5.6 * 1.1) / 2 / tan, (8.4 * 1.06) / 2 / tan / aspect)
    cam.position.set(0, lerp(-0.25, 0, open), dist * lerp(0.97, 1, open))
    cam.lookAt(0, 0, 0)

    // ---- pointer on the sheet
    const pr = ptr.current
    let hit: THREE.Vector3 | null = null
    if (pr.inside) {
      tmp.ndc.set(pr.x, pr.y)
      tmp.rc.setFromCamera(tmp.ndc, cam)
      root.current.updateMatrixWorld()
      tmp.inv.copy(root.current.matrixWorld).invert()
      tmp.ray.copy(tmp.rc.ray).applyMatrix4(tmp.inv)
      if (Math.abs(tmp.ray.direction.z) > 1e-4) {
        const k = -tmp.ray.origin.z / tmp.ray.direction.z
        hit = tmp.v.copy(tmp.ray.origin).addScaledVector(tmp.ray.direction, k)
      }
    }

    // ---- whole scroll: turned in 3D while closed, faces you when open, tilts with the cursor
    s.tilt.x += ((pr.inside ? pr.x : 0) - s.tilt.x) * (1 - Math.exp(-dt * 3))
    s.tilt.y += ((pr.inside ? pr.y : 0) - s.tilt.y) * (1 - Math.exp(-dt * 3))
    const g = root.current
    g.rotation.set(
      lerp(0.18, 0, open) - s.tilt.y * 0.035,
      lerp(-0.3, 0, open) + s.tilt.x * 0.05,
      lerp(0.05, 0, open),
    )

    // ---- rolls
    const h = lerp(R_CLOSED * 2, H_OPEN, open)
    const r = rollR(h)
    const travel = h / 2 - R_CLOSED
    topRoll.current.position.set(0, h / 2, r)
    botRoll.current.position.set(0, -h / 2, r)
    topSpin.current.rotation.x = -travel / 0.26
    botSpin.current.rotation.x = travel / 0.26
    topMesh.current.scale.set(1, r, r)
    botMesh.current.scale.set(1, r, r)
    u.uH.value = h / 2
    u.uR.value = r

    // ---- seal: cracks, splits, falls
    const sealGroup = seal.group
    seal.group.position.set(0, 0, 2 * R_CLOSED + 0.06 - seal.depthFront)
    seal.intact.visible = crack <= 0
    sealGroup.visible = fall < 1
    const tf = fall * 1.35
    const G = 6.5
    seal.halves.forEach((m, i) => {
      m.visible = crack > 0
      const home = m.userData.home as THREE.Vector3
      const sg = i === 0 ? 1 : -1
      const v0 = i === 0 ? [0.3, 0.45, 1.25] : [-0.3, -0.15, 1.05]
      m.position.set(
        home.x + v0[0] * tf,
        home.y + sg * crack * 0.018 + v0[1] * tf - 0.5 * G * tf * tf,
        home.z + v0[2] * tf,
      )
      m.rotation.set(-sg * crack * 0.09 + (i === 0 ? -2.2 : 1.8) * tf, (i === 0 ? 0.5 : -0.4) * tf, (i === 0 ? -0.9 : 0.7) * tf)
    })
    seal.crumbs.visible = crack > 0.4 && fall < 1
    if (seal.crumbs.visible) {
      const tc = (crack - 0.4) * 0.35 + tf
      seal.seeds.forEach((sd, i) => {
        tmp.v2.copy(sd.p).addScaledVector(sd.v, tc)
        tmp.v2.y -= 0.5 * G * tc * tc
        tmp.e.set(sd.r.x + tc * 8, sd.r.y + tc * 6, sd.r.z)
        tmp.q.setFromEuler(tmp.e)
        tmp.m.compose(tmp.v2, tmp.q, tmp.X.setScalar(sd.s * Math.min(1, (crack - 0.4) * 4)))
        seal.crumbs.setMatrixAt(i, tmp.m)
      })
      seal.crumbs.instanceMatrix.needsUpdate = true
    }

    // ---- candle light follows the cursor
    const over = hit && Math.abs(hit.x) < PW / 2 + 0.6 && Math.abs(hit.y) < h / 2 + 0.6
    const ct = over ? tmp.v2.set(hit!.x, hit!.y, 1.8) : tmp.v2.set(-2.6, 2.3, 2.2)
    s.candle.lerp(ct, 1 - Math.exp(-dt * 5))
    const flick = 1 + 0.035 * Math.sin(t * 13.1) + 0.025 * Math.sin(t * 7.3 + 1.7) + 0.02 * Math.sin(t * 23.7)
    u.uCandle.value.copy(s.candle)
    u.uCandleCol.value.set(1.0, 0.58, 0.28).multiplyScalar(1.6 * flick)
    candle.current.position.copy(s.candle).applyMatrix4(g.matrixWorld)
    candle.current.intensity = 5 * flick
    dust.m.uniforms.uCandle.value.copy(s.candle)
    dust.m.uniforms.uTime.value = t
    sand.m.uniforms.uCandle.value.copy(s.candle)
    dust.m.uniforms.uDpr.value = state.gl.getPixelRatio()

    // key light and camera in sheet space
    g.updateMatrixWorld()
    tmp.inv.copy(g.matrixWorld).invert()
    u.uKeyDir.value.copy(key.current.position).normalize().transformDirection(tmp.inv)
    u.uCam.value.copy(cam.position).applyMatrix4(tmp.inv)

    // paper lifts a little under the cursor
    const liftOn = over && open > 0.95 && hit && Math.abs(hit.y) < h / 2 - r
    s.paperLift += ((liftOn ? 0.035 : 0) - s.paperLift) * (1 - Math.exp(-dt * 4))
    if (hit) s.liftP.lerp(tmp.ndc.set(hit.x, hit.y), 1 - Math.exp(-dt * 8))
    u.uLift.value = s.paperLift
    u.uLiftP.value.copy(s.liftP)

    // ---- hover: flourish + margin note (after the writing is done)
    const live = W >= 1 && open > 0.98 && s.D >= 0.999
    if (overlay.current) overlay.current.dataset.phase = live ? 'toolkit' : aW >= 1 && s.D < 0.02 ? 'about' : ''
    const hv = s.hov
    const want = live ? hover.current : -1
    if (want >= 0 && want !== hv.i) {
      hv.i = want
      hv.reveal = 0
      hv.alpha = 1
      hv.dry = 0
      hv.note = 0
      hv.noteA = 1
      const l = layout.lines[want]
      drawNote(l.note ?? '')
      const [x0] = toLocal(l.x - 10, 0)
      const [x1] = toLocal(l.x + l.w + 16, 0)
      const [, y0] = toLocal(0, l.base + 13)
      u.uUL.value.set(x0, x1, y0, 8 / PX)
    }
    if (hv.i >= 0) {
      if (want === hv.i) {
        hv.reveal = Math.min(1, hv.reveal + dt / 0.6)
        if (hv.reveal >= 1) hv.dry = Math.min(1, hv.dry + dt / 1.2)
        hv.note = Math.min(1, hv.note + dt / 0.9)
      } else {
        hv.alpha -= dt / 0.5
        hv.noteA -= dt / 0.4
        if (hv.alpha <= 0) hv.i = -1
      }
    }
    u.uULs.value.set(hv.reveal, Math.max(0, hv.alpha), hv.dry)
    u.uNoteS.value.set(hv.note, Math.max(0, hv.noteA))

    // ---- quill
    const tip = s.tipT
    let snap = false
    let lift = 0
    if (open < 0.97 || (aW >= 1 && (s.gust > 0 || s.D > 0) && s.D < 0.999)) {
      // away while the scroll opens and while the wind blows
      tip.x = PW * 0.8
      tip.y = 2.3
      tip.z = 2.8
    } else if (aW < 1) {
      quillTip(about, aW, tip)
      snap = true
      if (Math.abs(aW - s.lastAW) < 1e-6) s.idle += dt
      else s.idle = 0
      lift = s.idle > 0.25 ? 0.07 : 0
    } else if (s.D < 0.999) {
      // the letter is signed: the quill rests in the margin
      tip.x = PW / 2 - 0.6
      tip.y = -1.75
      tip.z = 0.28 + Math.sin(t * 0.8) * 0.02
    } else if (W < 1) {
      quillTip(layout, W, tip)
      snap = true
      if (Math.abs(W - s.lastW) < 1e-6) s.idle += dt
      else s.idle = 0
      lift = s.idle > 0.25 ? 0.07 : 0
    } else if (hv.i >= 0 && want === hv.i) {
      const v = u.uUL.value
      const k = hv.reveal
      tip.x = lerp(v.x, v.y, k)
      tip.y = v.z + v.w * flourish(k)
      tip.z = k >= 1 ? 0.1 : 0
      snap = hv.reveal > 0.02 && hv.reveal < 1
    } else {
      tip.x = PW / 2 - 0.75
      tip.y = -1.65
      tip.z = 0.28 + Math.sin(t * 0.8) * 0.02
    }
    s.lastW = W
    s.lastAW = aW
    s.lift += (lift - s.lift) * (1 - Math.exp(-dt * 6))
    const target = tmp.v2.set(tip.x, tip.y, tip.z + s.lift)
    if (snap && s.tip.distanceTo(target) < 0.35) s.tip.copy(target)
    else s.tip.lerp(target, 1 - Math.exp(-dt * (snap ? 9 : 4)))
    quill.position.copy(s.tip)

    // Hand-held motion: the feather end lags behind the nib and settles with a soft
    // spring, so the quill leans into each stroke instead of sliding rigidly.
    const vel = tmp.v.copy(s.tip).sub(s.prevTip).divideScalar(Math.max(dt, 1e-3))
    s.prevTip.copy(s.tip)
    s.tipVel.lerp(vel.clampLength(0, 12), 1 - Math.exp(-dt * 10))
    const lean = tmp.Y.set(0.42, 0.62, 0.66)
      .addScaledVector(s.tipVel, -0.035)
      .add(tmp.X.set(Math.sin(t * 0.7) * 0.015, Math.sin(t * 0.53 + 1) * 0.012, 0))
      .normalize()
    // damped spring on the direction
    tmp.X.copy(lean).sub(s.qdir).multiplyScalar(70).addScaledVector(s.qvel, -11)
    s.qvel.addScaledVector(tmp.X, dt)
    s.qdir.addScaledVector(s.qvel, dt).normalize()
    tmp.Y.copy(s.qdir)
    tmp.X.crossVectors(tmp.Y, tmp.Z.set(0, 0, 1)).normalize()
    // roll a little around the shaft as the hand moves up and down
    tmp.X.applyAxisAngle(tmp.Y, THREE.MathUtils.clamp(s.tipVel.y * 0.05, -0.25, 0.25))
    tmp.Z.crossVectors(tmp.X, tmp.Y)
    tmp.m.makeBasis(tmp.X, tmp.Y, tmp.Z)
    quill.quaternion.setFromRotationMatrix(tmp.m)
    quill.visible = s.tip.x < PW * 0.78 || open >= 0.97

    // quill shadow on the sheet (cast by the key light)
    const kd = u.uKeyDir.value
    const top = tmp.v.copy(s.tip).addScaledVector(tmp.Y, QUILL_LEN * 0.85)
    const sx0 = s.tip.x - (kd.x * s.tip.z) / kd.z
    const sy0 = s.tip.y - (kd.y * s.tip.z) / kd.z
    u.uQS.value.set(sx0, sy0, top.x - (kd.x * top.z) / kd.z, top.y - (kd.y * top.z) / kd.z)
    u.uQOn.value = quill.visible ? clamp01(1 - s.tip.z * 0.6) : 0

    // ---- invisible text layer on top of the sheet, for selection and hover
    const el = overlay.current
    if (el) {
      const W2 = state.size.width
      const H2 = state.size.height
      const corners = [
        [-PW / 2, PH / 2],
        [PW / 2, PH / 2],
        [PW / 2, -PH / 2],
        [-PW / 2, -PH / 2],
      ].map(([x, y]) => {
        const w = tmp.v.set(x, y, 0).applyMatrix4(g.matrixWorld).project(cam)
        return [((w.x + 1) / 2) * W2, ((1 - w.y) / 2) * H2]
      })
      el.style.transform = quadTransform(TW, TH, corners)
      if (!s.shown) {
        el.style.visibility = 'visible'
        s.shown = true
      }
    }
  })

  const capX = PW / 2 - 0.015
  const rollParts = (spin: RefObject<THREE.Group>, mesh: RefObject<THREE.Mesh>) => (
    <group ref={spin}>
      <mesh ref={mesh} geometry={rollGeo} material={rollMat} />
      <mesh geometry={cap.geo} material={cap.mat} position={[capX, 0, 0]} rotation={[0, 0, -Math.PI / 2]} />
      <mesh geometry={cap.geo} material={cap.mat} position={[-capX, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  )

  return (
    <>
      <ambientLight intensity={0.12} color="#ffe2c4" />
      <directionalLight ref={key} position={[-4, 6, 8]} intensity={1.7} color="#ffe4c4" />
      <pointLight ref={candle} intensity={5} decay={2} color="#ffaa66" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} color="#ffd9a8" position={[0, 5, 5]} scale={[12, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#fff0dc" position={[-7, 1, 3]} scale={[2, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#ff9e5c" position={[7, -1, 3]} scale={[2, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.6} color="#ffcf90" position={[0, -2, 9]} scale={3} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.7} color="#ffc98a" position={[0, 0, 10]} scale={[16, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.2} color="#fff4e4" position={[0, 7, -2]} scale={[12, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#ffb36b" position={[0, -7, 2]} scale={[12, 2, 1]} target={[0, 0, 0]} />
      </Environment>
      <group ref={root}>
        <mesh geometry={paperGeo} material={paperMat} renderOrder={1} />
        <group ref={topRoll}>{rollParts(topSpin, topMesh)}</group>
        <group ref={botRoll}>{rollParts(botSpin, botMesh)}</group>
        <primitive object={seal.group} />
        <primitive object={quill} />
        <points geometry={dust.g} material={dust.m} renderOrder={3} />
        {!reduced && <points geometry={sand.g} material={sand.m} renderOrder={2} />}
      </group>
    </>
  )
}

function Overlay({
  layout,
  about,
  hover,
  elRef,
}: {
  layout: InkLayout
  about: AboutLayout
  hover: MutableRefObject<number>
  elRef: RefObject<HTMLDivElement>
}) {
  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="ink-overlay absolute left-0 top-0"
      style={{ width: TW, height: TH, transformOrigin: '0 0', visibility: 'hidden' }}
    >
      {about.lines.map((r, i) =>
        r.kind === 'divider' || r.kind === 'swash' ? null : (
          <span
            key={`a${i}`}
            className="ab"
            style={{
              position: 'absolute',
              left: r.x,
              top: r.base - r.ascent,
              fontFamily: r.family,
              fontStyle: r.italic ? 'italic' : 'normal',
              fontSize: r.size,
              lineHeight: `${r.ascent + r.descent}px`,
              whiteSpace: 'nowrap',
            }}
          >
            {r.text}
          </span>
        ),
      )}
      {layout.lines.map((l, i) =>
        l.kind === 'divider' ? null : (
          <span
            key={i}
            className={l.kind === 'item' ? 'tk ink-item' : 'tk'}
            style={{
              position: 'absolute',
              left: l.x,
              top: l.base - l.ascent,
              fontFamily: l.family,
              fontStyle: l.italic ? 'italic' : 'normal',
              fontSize: l.size,
              lineHeight: `${l.ascent + l.descent}px`,
              whiteSpace: 'nowrap',
            }}
            onPointerEnter={l.kind === 'item' ? () => (hover.current = i) : undefined}
            onPointerLeave={
              l.kind === 'item'
                ? () => {
                    if (hover.current === i) hover.current = -1
                  }
                : undefined
            }
          >
            {l.text}
          </span>
        ),
      )}
    </div>
  )
}

export default function ScrollScene({
  progress,
  active,
  reduced,
  doneRef,
}: {
  progress?: MotionValue<number>
  active: boolean
  reduced: boolean
  doneRef?: MutableRefObject<boolean>
}) {
  const [layout, setLayout] = useState<{ ink: InkLayout; about: AboutLayout } | null>(null)
  const ptr = useRef<Ptr>({ x: 0, y: 0, inside: false })
  const hover = useRef(-1)
  const overlay = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let dead = false
    loadInkFonts()
      .catch(() => undefined)
      .then(() => {
        if (!dead) setLayout({ ink: buildInkLayout(), about: buildAboutLayout() })
      })
    return () => {
      dead = true
    }
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = wrap.current?.getBoundingClientRect()
      if (!r) return
      ptr.current.x = ((e.clientX - r.left) / r.width) * 2 - 1
      ptr.current.y = -((e.clientY - r.top) / r.height) * 2 + 1
      ptr.current.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    }
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) ptr.current.inside = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerout', onOut)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onOut)
    }
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 2]}
        camera={{ position: [0, 0, 12], fov: 30, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: true }}
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        {layout && (
          <Scene
            layout={layout.ink}
            about={layout.about}
            progress={progress}
            ptr={ptr}
            hover={hover}
            overlay={overlay}
            reduced={reduced}
            doneRef={doneRef}
          />
        )}
      </Canvas>
      {layout && <Overlay layout={layout.ink} about={layout.about} hover={hover} elRef={overlay} />}
    </div>
  )
}

