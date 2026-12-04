import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sendStackRequest, stage } from '@/lib/stage'
import { BONE, LIME, glowFragment, glowVertex, hash, mix, smoothstep } from './studio'

/*
 * The hero object: a full-stack application as an architectural model.
 * Four glass plates — Interface, API, Real-time & cloud, Data — with request
 * packets travelling down one corner and responses climbing another.
 *
 *   hover  a plate lifts, lights up and names itself
 *   click  sends a request down through every layer and back up
 *   drag   spins the model; it keeps its momentum
 *   scroll (stage.explode) pulls the plates apart into an exploded view
 */

const W = 2.5 // plate width (x)
const D = 2.5 // plate depth (z)
const H = 0.06 // plate thickness
const T = H / 2 // top surface of a plate
const COUNT = 4
const AMBIENT = 12
const TRAIL = 5
export const FOV = 36
export const CAMERA_Z = 7
const HALF_H = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z
const EDGE = W / 2 - 0.12
const PIPES = {
  request: [EDGE, -EDGE],
  response: [-EDGE, EDGE],
  trace: [EDGE, EDGE],
} as const

type V3 = [number, number, number]
type Part = { p: V3; s: V3 }
const part = (p: V3, s: V3): Part => ({ p, s })

const tmp = new THREE.Object3D()
const v3 = new THREE.Vector3()
const ndc = new THREE.Vector2()
const raycaster = new THREE.Raycaster()
const CORNERS: V3[] = [
  [-W / 2, 0, -D / 2],
  [W / 2, 0, -D / 2],
  [W / 2, 0, D / 2],
  [-W / 2, 0, D / 2],
]

function useMaterials() {
  const m = useMemo(
    () => ({
      graphite: new THREE.MeshStandardMaterial({ color: '#34352f', metalness: 0.72, roughness: 0.3 }),
      light: new THREE.MeshStandardMaterial({ color: '#8f9087', metalness: 0.25, roughness: 0.5 }),
      lime: new THREE.MeshBasicMaterial({ color: LIME, toneMapped: false }),
      spoke: new THREE.LineBasicMaterial({ color: BONE, transparent: true, opacity: 0.22, depthWrite: false }),
      pipe: new THREE.LineBasicMaterial({ color: BONE, transparent: true, opacity: 0.16, depthWrite: false }),
      packet: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  return m
}
type Materials = ReturnType<typeof useMaterials>
type LayerProps = { m: Materials; act: RefObject<number[]> }

/** Static boxes drawn as one instanced mesh. */
function Boxes({ parts, material }: { parts: Part[]; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    parts.forEach((item, i) => {
      tmp.position.set(...item.p)
      tmp.rotation.set(0, 0, 0)
      tmp.scale.set(...item.s)
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [parts])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, parts.length]} material={material}>
      <boxGeometry />
    </instancedMesh>
  )
}

/* Small accent pins in each plate's corners. */
const PINS: Part[] = CORNERS.map(([x, , z]) =>
  part([x * 0.94, T + 0.004, z * 0.94], [0.05, 0.008, 0.05]),
)

/* ── 01 Interface: a browser window — bar, sidebar, banner, cards, table ── */
const UI_DARK: Part[] = [
  part([0, T + 0.02, -0.98], [2.1, 0.04, 0.24]),
  part([-0.79, T + 0.03, 0.13], [0.5, 0.06, 1.66]),
  part([0.27, T + 0.045, -0.5], [1.56, 0.09, 0.5]),
  part([-0.23, T + 0.04, 0.16], [0.46, 0.08, 0.5]),
  part([0.27, T + 0.07, 0.16], [0.46, 0.14, 0.5]),
  part([0.77, T + 0.05, 0.16], [0.46, 0.1, 0.5]),
  part([0.27, T + 0.03, 0.72], [1.56, 0.06, 0.34]),
]
const UI_LIGHT: Part[] = [
  ...[0, 1, 2, 3].map((i) => part([-0.79, T + 0.066, -0.45 + i * 0.26], [0.32, 0.012, 0.07])),
  part([0.02, T + 0.096, -0.6], [0.8, 0.012, 0.07]),
  part([-0.13, T + 0.096, -0.44], [0.5, 0.012, 0.05]),
  part([-0.8, T + 0.046, -0.98], [0.06, 0.012, 0.06]),
  part([-0.68, T + 0.046, -0.98], [0.06, 0.012, 0.06]),
  ...[0, 1, 2].map((i) => part([0.27, T + 0.066, 0.62 + i * 0.1], [1.36, 0.008, 0.03])),
]
const UI_LIME: Part[] = [part([-0.92, T + 0.046, -0.98], [0.06, 0.012, 0.06])]

function InterfaceLayer({ m, act }: LayerProps) {
  const cta = useRef<THREE.Mesh>(null)
  useFrame(() => {
    cta.current?.scale.set(1, 1 + (act.current?.[0] ?? 0) * 4, 1)
  })
  return (
    <>
      <Boxes parts={UI_DARK} material={m.graphite} />
      <Boxes parts={UI_LIGHT} material={m.light} />
      <Boxes parts={UI_LIME} material={m.lime} />
      {/* Call-to-action button on the banner — it presses when a request starts */}
      <mesh ref={cta} position={[0.7, T + 0.1, -0.5]} material={m.lime}>
        <boxGeometry args={[0.36, 0.03, 0.12]} />
      </mesh>
    </>
  )
}

/* ── 02 API: a gateway hub routing to six endpoints ────────────────────── */
const ENDPOINTS = 6
const API_R = 0.86
const endpointAngle = (i: number) => (i / ENDPOINTS) * Math.PI * 2 + Math.PI / 6

function ApiLayer({ m, act }: LayerProps) {
  const ring = useRef<THREE.Mesh>(null)
  const pulses = useRef<THREE.InstancedMesh>(null)
  const caps = useRef<THREE.InstancedMesh>(null)
  const spokes = useMemo(() => {
    const pts: number[] = []
    for (let i = 0; i < ENDPOINTS; i++) {
      const a = endpointAngle(i)
      pts.push(Math.cos(a) * 0.3, T + 0.02, Math.sin(a) * 0.3, Math.cos(a) * API_R, T + 0.02, Math.sin(a) * API_R)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  useEffect(() => () => spokes.dispose(), [spokes])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const a = act.current?.[1] ?? 0
    if (ring.current) ring.current.rotation.z += Math.min(delta, 0.05) * (0.5 + a * 6)
    for (let i = 0; i < ENDPOINTS; i++) {
      const angle = endpointAngle(i)
      const s = (t * (0.35 + a * 1.4) + hash(i, 3)) % 1
      const r = mix(0.3, API_R, s)
      tmp.position.set(Math.cos(angle) * r, T + 0.03, Math.sin(angle) * r)
      tmp.rotation.set(0, 0, 0)
      tmp.scale.setScalar(Math.max(0.0001, Math.sin(s * Math.PI)))
      tmp.updateMatrix()
      pulses.current?.setMatrixAt(i, tmp.matrix)

      const on = a > 0.25 || (t * 0.8 + hash(i, 5)) % 1 < 0.55
      tmp.position.set(Math.cos(angle) * API_R, T + 0.076, Math.sin(angle) * API_R)
      tmp.scale.setScalar(on ? 1 : 0.0001)
      tmp.updateMatrix()
      caps.current?.setMatrixAt(i, tmp.matrix)
    }
    if (pulses.current) pulses.current.instanceMatrix.needsUpdate = true
    if (caps.current) caps.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <mesh position={[0, T + 0.07, 0]} material={m.graphite}>
        <cylinderGeometry args={[0.26, 0.26, 0.14, 40]} />
      </mesh>
      <mesh ref={ring} position={[0, T + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.lime}>
        <torusGeometry args={[0.37, 0.012, 8, 64, Math.PI * 1.55]} />
      </mesh>
      {Array.from({ length: ENDPOINTS }, (_, i) => (
        <mesh
          key={i}
          position={[Math.cos(endpointAngle(i)) * API_R, T + 0.035, Math.sin(endpointAngle(i)) * API_R]}
          material={m.graphite}
        >
          <cylinderGeometry args={[0.11, 0.11, 0.07, 28]} />
        </mesh>
      ))}
      <lineSegments geometry={spokes} material={m.spoke} />
      <instancedMesh ref={pulses} args={[undefined, undefined, ENDPOINTS]} material={m.lime} frustumCulled={false}>
        <sphereGeometry args={[0.03, 10, 10]} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, ENDPOINTS]} material={m.lime} frustumCulled={false}>
        <cylinderGeometry args={[0.045, 0.045, 0.012, 16]} />
      </instancedMesh>
    </>
  )
}

/* ── 03 Real-time & cloud: a grid of containers with status lights ──────── */
const GRID = [-0.68, 0, 0.68]
const CONTAINERS: Part[] = GRID.flatMap((x) => GRID.map((z) => part([x, T + 0.12, z], [0.44, 0.24, 0.44])))
const PORTS: Part[] = CONTAINERS.flatMap(({ p }) =>
  [0, 1].map((k) => part([p[0] + 0.08, T + 0.243, p[2] - 0.1 + k * 0.09], [0.18, 0.006, 0.03])),
)

function ServiceLayer({ m, act }: LayerProps) {
  const leds = useRef<THREE.InstancedMesh>(null)
  const links = useMemo(() => {
    const y = T + 0.02
    const pts: number[] = []
    for (const a of GRID) pts.push(-0.68, y, a, 0.68, y, a, a, y, -0.68, a, y, 0.68)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  useEffect(() => () => links.dispose(), [links])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const a = act.current?.[2] ?? 0
    const mesh = leds.current
    if (!mesh) return
    CONTAINERS.forEach(({ p }, i) => {
      const on = a > 0.25 || Math.sin(t * (1.2 + hash(i, 2) * 2.2) + i * 1.7) > -0.2
      tmp.position.set(p[0] - 0.12, T + 0.246, p[2] + 0.15)
      tmp.rotation.set(0, 0, 0)
      tmp.scale.set(on ? 0.1 : 0.0001, 0.012, 0.04)
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <Boxes parts={CONTAINERS} material={m.graphite} />
      <Boxes parts={PORTS} material={m.light} />
      <lineSegments geometry={links} material={m.spoke} />
      <instancedMesh ref={leds} args={[undefined, undefined, CONTAINERS.length]} material={m.lime} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
    </>
  )
}

/* ── 04 Data: three databases, each a stack of disks ───────────────────── */
const DISCS = [-0.72, 0, 0.72].flatMap((x) => [0, 1, 2].map((k) => ({ x, y: T + 0.07 + k * 0.155 })))

function DataLayer({ m, act }: LayerProps) {
  const discs = useRef<THREE.InstancedMesh>(null)
  const rings = useRef<THREE.InstancedMesh>(null)
  const ringMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: LIME, toneMapped: false, transparent: true, opacity: 0.35 }),
    [],
  )
  useEffect(() => () => ringMaterial.dispose(), [ringMaterial])

  useLayoutEffect(() => {
    DISCS.forEach(({ x, y }, i) => {
      tmp.position.set(x, y, 0)
      tmp.rotation.set(0, 0, 0)
      tmp.scale.setScalar(1)
      tmp.updateMatrix()
      discs.current?.setMatrixAt(i, tmp.matrix)
      tmp.position.set(x, y + 0.06, 0)
      tmp.rotation.set(Math.PI / 2, 0, 0)
      tmp.updateMatrix()
      rings.current?.setMatrixAt(i, tmp.matrix)
    })
    for (const mesh of [discs.current, rings.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [])

  useFrame((state) => {
    const a = act.current?.[3] ?? 0
    ringMaterial.opacity = Math.min(1, 0.3 + a * 0.75 + 0.1 * Math.sin(state.clock.elapsedTime * 2))
  })

  return (
    <>
      <instancedMesh ref={discs} args={[undefined, undefined, DISCS.length]} material={m.graphite}>
        <cylinderGeometry args={[0.3, 0.3, 0.12, 40]} />
      </instancedMesh>
      <instancedMesh ref={rings} args={[undefined, undefined, DISCS.length]} material={ringMaterial}>
        <torusGeometry args={[0.302, 0.008, 6, 48]} />
      </instancedMesh>
    </>
  )
}

const LAYER_VIEWS = [InterfaceLayer, ApiLayer, ServiceLayer, DataLayer]

export function Stack({ fine }: { fine: boolean }) {
  const m = useMaterials()
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const root = useRef<THREE.Group>(null)
  const iso = useRef<THREE.Group>(null)
  const turntable = useRef<THREE.Group>(null)
  const pipes = useRef<THREE.Group>(null)
  const ambient = useRef<THREE.InstancedMesh>(null)
  const tracer = useRef<THREE.InstancedMesh>(null)
  const layers = useRef<(THREE.Group | null)[]>([])
  const hits = useRef<THREE.Mesh[]>([])
  const act = useRef([0, 0, 0, 0])
  const lift = useRef([0, 0, 0, 0])
  const motion = useRef({ spin: 0, tip: 0, gap: 0.6, px: 0, py: 0 })
  const labels = useRef<HTMLElement[]>([])
  const labelSize = useRef<{ w: number; h: number }[]>([])
  const hero = useRef<HTMLElement | null>(null)

  const geo = useMemo(() => {
    const slab = new THREE.BoxGeometry(W, H, D)
    const edges = new THREE.EdgesGeometry(slab)
    const gridPts: number[] = []
    for (let i = 1; i < 10; i++) {
      const o = -W / 2 + (i * W) / 10
      gridPts.push(o, T + 0.001, -D / 2, o, T + 0.001, D / 2, -W / 2, T + 0.001, o, W / 2, T + 0.001, o)
    }
    const grid = new THREE.BufferGeometry()
    grid.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3))
    const pipePts: number[] = []
    for (const [x, z] of [
      [EDGE, EDGE],
      [EDGE, -EDGE],
      [-EDGE, EDGE],
      [-EDGE, -EDGE],
    ]) {
      pipePts.push(x, 0.5, z, x, -0.5, z)
    }
    const pipe = new THREE.BufferGeometry()
    pipe.setAttribute('position', new THREE.Float32BufferAttribute(pipePts, 3))
    return {
      slab,
      edges,
      grid,
      pipe,
      glow: new THREE.PlaneGeometry(W * 1.8, D * 1.8),
      hit: new THREE.BoxGeometry(W, 0.44, D),
    }
  }, [])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])

  const plates = useMemo(
    () =>
      Array.from({ length: COUNT }, () => ({
        slab: new THREE.MeshStandardMaterial({
          color: '#121310',
          metalness: 0.6,
          roughness: 0.26,
          transparent: true,
          opacity: 0.88,
          emissive: LIME.clone(),
          emissiveIntensity: 0,
        }),
        edge: new THREE.LineBasicMaterial({ color: BONE.clone(), transparent: true, opacity: 0.36, toneMapped: false }),
        grid: new THREE.LineBasicMaterial({ color: BONE, transparent: true, opacity: 0.05, depthWrite: false }),
        glow: new THREE.ShaderMaterial({
          vertexShader: glowVertex,
          fragmentShader: glowFragment,
          uniforms: { uColor: { value: LIME }, uOpacity: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      })),
    [],
  )
  useEffect(() => () => plates.forEach((p) => Object.values(p).forEach((x) => x.dispose())), [plates])

  // Requests are lime, responses bone.
  useLayoutEffect(() => {
    const mesh = ambient.current
    if (!mesh) return
    for (let i = 0; i < AMBIENT; i++) mesh.setColorAt(i, i % 2 === 0 ? LIME : BONE)
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  /** Which layer is under a viewport point, or -1. */
  const pick = (x: number, y: number) => {
    const r = gl.domElement.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return -1
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObjects(hits.current, false)[0]
    return hit ? (hit.object.userData.layer as number) : -1
  }
  const pickRef = useRef(pick)
  pickRef.current = pick

  useEffect(() => {
    labels.current = Array.from(document.querySelectorAll<HTMLElement>('[data-stack-label]'))
    const heroEl = document.getElementById('top')
    hero.current = heroEl
    const measure = () => {
      labelSize.current = labels.current.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }))
    }
    measure()
    document.fonts?.ready.then(measure)
    window.addEventListener('resize', measure)

    // A click on the model (not a drag, not a link) sends a request through it.
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a, button, input, textarea')) return
      if (stage.dragTravel > 6) return
      if (pickRef.current(e.clientX, e.clientY) >= 0) sendStackRequest()
    }
    heroEl?.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('resize', measure)
      heroEl?.removeEventListener('click', onClick)
      if (heroEl) delete heroEl.dataset.cursor
      stage.hover = -1
    }
  }, [])

  useFrame((state, delta) => {
    const g = root.current
    const isoGroup = iso.current
    const table = turntable.current
    if (!g || !isoGroup || !table) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const { width, height } = state.size
    const aspect = width / height
    const portrait = aspect < 0.9
    const halfW = HALF_H * aspect
    const e = stage.explode
    const mo = motion.current

    // ── Placement: assembled on the right → exploded view, centre-right
    mo.px += (stage.px - mo.px) * Math.min(1, dt * 3)
    mo.py += (stage.py - mo.py) * Math.min(1, dt * 3)
    const homeScale = portrait
      ? Math.min(0.6, (halfW * 2 * 0.9) / 3.6)
      : Math.min(0.78, (HALF_H * 2 * 0.55) / 3.3)
    const outScale = portrait ? homeScale * 0.96 : Math.min(0.7, (HALF_H * 2 * 0.78) / 5.2)
    const homeX = portrait ? 0 : halfW * 0.5
    const homeY = portrait ? HALF_H * 0.3 : 0.02
    const outX = portrait ? 0 : halfW * 0.26
    const outY = portrait ? HALF_H * 0.2 : -0.1
    mo.gap = mix(portrait ? 0.55 : 0.6, portrait ? 1.0 : 1.25, e)
    g.position.set(mix(homeX, outX, e) + mo.px * 0.1, mix(homeY, outY, e) + mo.py * 0.07, 0)
    g.scale.setScalar(mix(homeScale, outScale, e))
    g.rotation.set(-mo.py * 0.12, mo.px * 0.2, 0)

    // ── Turntable: idle rotation plus drag momentum; tipping springs back
    mo.spin += stage.spinY + dt * 0.08
    stage.spinY *= Math.pow(0.05, dt)
    mo.tip = THREE.MathUtils.clamp(mo.tip + stage.spinX, -0.35, 0.35)
    stage.spinX *= Math.pow(0.05, dt)
    mo.tip *= Math.pow(0.15, dt)
    isoGroup.rotation.x = mix(0.5, 0.62, e) + mo.tip
    table.rotation.y = -Math.PI / 4 + mo.spin

    // ── Opening shot: the camera starts close over the model and pulls back
    const k = stage.intro
    const cam = state.camera
    cam.position.set(mix(0, g.position.x + 0.35, k), mix(0, g.position.y + 0.9, k), mix(CAMERA_Z, 2.5, k))
    cam.lookAt(g.position.x * k, g.position.y * k, 0)
    cam.updateMatrixWorld()

    // ── Hover
    let hover = -1
    if (fine && stage.inHero && !stage.overUI && k < 0.3) {
      g.updateWorldMatrix(false, true)
      hover = pick(stage.clientX, stage.clientY)
    }
    if (hover !== stage.hover) {
      stage.hover = hover
      if (hero.current) {
        if (hover >= 0) hero.current.dataset.cursor = 'Request'
        else delete hero.current.dataset.cursor
      }
    }

    // ── Request trace: down the front corner, back up the same pipe
    const top = 1.5 * mo.gap
    const bottom = -1.5 * mo.gap
    const tr = stage.trace
    const traceY =
      tr < 0 ? 99 : tr < 0.5 ? mix(top + 0.3, bottom, tr / 0.5) : mix(bottom, top + 0.3, (tr - 0.5) / 0.5)

    layers.current.forEach((layer, i) => {
      if (!layer) return
      const y = (1.5 - i) * mo.gap
      const near = tr >= 0 ? smoothstep(mo.gap * 0.45, 0, Math.abs(traceY - y)) : 0
      act.current[i] = Math.max(act.current[i] * Math.pow(0.12, dt), near)
      const hl = Math.max(act.current[i], hover === i ? 0.6 : 0)
      lift.current[i] += ((hover === i ? 0.14 : 0) + act.current[i] * 0.06 - lift.current[i]) * Math.min(1, dt * 8)
      layer.position.y = y + lift.current[i]
      const p = plates[i]
      p.edge.color.copy(BONE).lerp(LIME, hl)
      p.edge.opacity = mix(0.36, 1, hl)
      p.grid.opacity = mix(0.05, 0.22, hl)
      p.slab.emissiveIntensity = hl * 0.09
      p.glow.uniforms.uOpacity.value = hl * 0.55
    })

    if (pipes.current) pipes.current.scale.y = 3 * mo.gap + 0.5

    const amb = ambient.current
    if (amb) {
      for (let i = 0; i < AMBIENT; i++) {
        const down = i % 2 === 0
        const s = (hash(i, 1) + t * (0.1 + hash(i, 2) * 0.08)) % 1
        const [x, z] = down ? PIPES.request : PIPES.response
        const y = down ? mix(top + 0.25, bottom - 0.25, s) : mix(bottom - 0.25, top + 0.25, s)
        tmp.position.set(x, y, z)
        tmp.rotation.set(0, 0, 0)
        tmp.scale.setScalar(Math.max(0.0001, Math.sin(s * Math.PI)))
        tmp.updateMatrix()
        amb.setMatrixAt(i, tmp.matrix)
      }
      amb.instanceMatrix.needsUpdate = true
    }

    const trc = tracer.current
    if (trc) {
      const behind = tr < 0.5 ? 1 : -1
      for (let i = 0; i < TRAIL; i++) {
        tmp.position.set(PIPES.trace[0], traceY + behind * i * 0.075, PIPES.trace[1])
        tmp.rotation.set(0, 0, 0)
        tmp.scale.setScalar(tr >= 0 ? 1 - i * 0.18 : 0.0001)
        tmp.updateMatrix()
        trc.setMatrixAt(i, tmp.matrix)
      }
      trc.instanceMatrix.needsUpdate = true
    }

    // ── Labels: DOM elements pinned beside each plate's outermost corner
    const showAll = smoothstep(0.45, 0.8, e)
    labels.current.forEach((el, i) => {
      const layer = layers.current[i]
      if (!layer) return
      const vis = Math.max(showAll, hover === i ? 1 : 0) * (1 - k)
      el.style.opacity = vis.toFixed(3)
      const active = act.current[i] > 0.35 ? 'true' : 'false'
      if (el.dataset.active !== active) el.dataset.active = active
      if (vis < 0.01) return
      layer.updateWorldMatrix(true, false)
      let minX = Infinity
      let maxX = -Infinity
      let minY = 0
      let maxY = 0
      for (const c of CORNERS) {
        v3.set(c[0], 0, c[2])
        layer.localToWorld(v3)
        v3.project(cam)
        const sx = (v3.x * 0.5 + 0.5) * width
        const sy = (-v3.y * 0.5 + 0.5) * height
        if (sx < minX) {
          minX = sx
          minY = sy
        }
        if (sx > maxX) {
          maxX = sx
          maxY = sy
        }
      }
      const size = labelSize.current[i] ?? { w: 220, h: 34 }
      let x = minX - 10 - size.w
      let y = minY
      let side = 'left'
      if (x < 12) {
        side = 'right'
        x = Math.min(maxX + 10, width - 12 - size.w)
        y = maxY
      }
      if (el.dataset.side !== side) el.dataset.side = side
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - size.h / 2).toFixed(1)}px, 0)`
    })
  })

  return (
    <group ref={root}>
      <group ref={iso}>
        <group ref={turntable}>
          {LAYER_VIEWS.map((View, i) => (
            <group
              key={i}
              ref={(el) => {
                layers.current[i] = el
              }}
            >
              <mesh geometry={geo.slab} material={plates[i].slab} />
              <lineSegments geometry={geo.edges} material={plates[i].edge} />
              <lineSegments geometry={geo.grid} material={plates[i].grid} />
              <mesh
                geometry={geo.glow}
                material={plates[i].glow}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -H, 0]}
              />
              <Boxes parts={PINS} material={m.lime} />
              <mesh
                ref={(el) => {
                  if (el) hits.current[i] = el
                }}
                geometry={geo.hit}
                position={[0, 0.16, 0]}
                visible={false}
                userData={{ layer: i }}
              />
              <View m={m} act={act} />
            </group>
          ))}
          <group ref={pipes}>
            <lineSegments geometry={geo.pipe} material={m.pipe} />
          </group>
          <instancedMesh ref={ambient} args={[undefined, undefined, AMBIENT]} material={m.packet} frustumCulled={false}>
            <boxGeometry args={[0.045, 0.045, 0.045]} />
          </instancedMesh>
          <instancedMesh ref={tracer} args={[undefined, undefined, TRAIL]} material={m.lime} frustumCulled={false}>
            <boxGeometry args={[0.085, 0.085, 0.085]} />
          </instancedMesh>
        </group>
      </group>
    </group>
  )
}
