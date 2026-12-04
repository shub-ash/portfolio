import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ProjectId } from '@/data/site'
import { stage } from '@/lib/stage'
import { BONE, LIME, Studio, hash, mix, smoothstep } from './studio'

/*
 * Concept scenes for the three case studies. Each is a pure function of one
 * scroll-driven value `p` (0 → 1), so scrolling back plays it in reverse, and
 * each illustrates only what the case study beside it says:
 *
 *   Falcon.ai   requirements → interactive prototypes → live events →
 *               a decision with an auditable evidence trail
 *   Edenred     one bundle splits into modules (payroll, transfers, leave)
 *               that land on a shared design system
 *   Tesseract   images, audio, video and 3D models join one shared media
 *               library, with real-time analytics streaming from it
 */

const dummy = new THREE.Object3D()
const va = new THREE.Vector3()
const vb = new THREE.Vector3()

export type Spin = { angle: number; velocity: number }
type SceneProps = { p: RefObject<number>; low: boolean }

function useMaterials() {
  const m = useMemo(
    () => ({
      graphite: new THREE.MeshStandardMaterial({ color: '#36372f', metalness: 0.75, roughness: 0.3 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1b1c18', metalness: 0.6, roughness: 0.35 }),
      light: new THREE.MeshStandardMaterial({ color: '#8f9087', metalness: 0.25, roughness: 0.5 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#1d1e1a',
        metalness: 0.3,
        roughness: 0.12,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
      lime: new THREE.MeshBasicMaterial({ color: LIME, toneMapped: false }),
      line: new THREE.LineBasicMaterial({ color: BONE, transparent: true, opacity: 0, depthWrite: false }),
      limeLine: new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0.85, toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  return m
}
type Materials = ReturnType<typeof useMaterials>

/* ── Falcon.ai ─────────────────────────────────────────────────────────── */

const PATHS = 6
const pathPoint = (k: number, s: number, out: THREE.Vector3) => {
  const arc = Math.pow(Math.sin(s * Math.PI), 0.8)
  return out.set(mix(-1.6, 2.05, s), (k - (PATHS - 1) / 2) * 0.42 * arc, ((k % 3) - 1) * 0.5 * arc)
}

/** A requirements document: a card with a heading and lines of text. */
function Doc({ m }: { m: Materials }) {
  return (
    <group>
      <mesh material={m.dark}>
        <boxGeometry args={[0.72, 0.95, 0.025]} />
      </mesh>
      <mesh material={m.lime} position={[-0.12, 0.33, 0.016]}>
        <boxGeometry args={[0.38, 0.05, 0.005]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} material={m.light} position={[-0.02 - (i % 2) * 0.06, 0.16 - i * 0.13, 0.016]}>
          <boxGeometry args={[0.5 - (i % 2) * 0.12, 0.03, 0.005]} />
        </mesh>
      ))}
    </group>
  )
}

function FalconScene({ p, low }: SceneProps) {
  const m = useMaterials()
  const count = low ? 90 : 160
  const docs = useRef<THREE.Group>(null)
  const dots = useRef<THREE.InstancedMesh>(null)
  const lines = useRef<THREE.LineSegments>(null)
  const panels = useRef<THREE.Group>(null)
  const node = useRef<THREE.Group>(null)
  const trail = useRef<THREE.InstancedMesh>(null)

  const geo = useMemo(() => {
    const steps = 40
    const data = new Float32Array(PATHS * steps * 6)
    let o = 0
    for (let k = 0; k < PATHS; k++) {
      for (let i = 0; i < steps; i++) {
        pathPoint(k, i / steps, va).toArray(data, o)
        pathPoint(k, (i + 1) / steps, vb).toArray(data, o + 3)
        o += 6
      }
    }
    const paths = new THREE.BufferGeometry()
    paths.setAttribute('position', new THREE.BufferAttribute(data, 3))
    return {
      paths,
      panel: new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 0.86, 0.02)),
      node: new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.42, 0)),
    }
  }, [])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const v = p.current ?? 0

    // Requirements drift in and stack up at the source of the pathways.
    docs.current?.children.forEach((card, i) => {
      const k = smoothstep(i * 0.05, 0.3 + i * 0.05, v)
      card.position.set(
        mix(-2.7 + i * 0.3, -1.95 + i * 0.07, k),
        mix((i - 1) * 1.1, (1 - i) * 0.07, k) + Math.sin(t * 0.6 + i) * 0.06 * (1 - k),
        mix(-0.6 * i, -i * 0.12, k),
      )
      card.rotation.set(mix(0.6 * (i - 1), 0, k), mix(0.9, 0.45, k), mix(0.3 * (1 - i), 0, k))
    })

    // Live events: an orbiting cloud that resolves onto the pathways.
    const mesh = dots.current
    if (mesh) {
      for (let i = 0; i < count; i++) {
        const radius = 1.45 + hash(i, 1) * 1.7
        const angle = hash(i, 2) * Math.PI * 2 + t * (0.12 + hash(i, 3) * 0.2)
        va.set(Math.cos(angle) * radius, (hash(i, 4) - 0.5) * 2.4, Math.sin(angle) * radius)
        const s = (hash(i, 5) + t * (0.035 + hash(i, 6) * 0.05)) % 1
        pathPoint(i % PATHS, s, vb)
        const k = smoothstep(hash(i, 7) * 0.35, 0.55 + hash(i, 7) * 0.4, v)
        dummy.position.lerpVectors(va, vb, k)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(mix(0.7 + hash(i, 8), 0.55, k))
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    if (lines.current) {
      ;(lines.current.material as THREE.LineBasicMaterial).opacity = smoothstep(0.35, 0.85, v) * 0.32
    }

    // Interactive prototypes the pathways pass through.
    panels.current?.children.forEach((panel, i) => {
      const k = smoothstep(0.25 + i * 0.08, 0.6 + i * 0.08, v)
      panel.scale.setScalar(Math.max(0.0001, k))
      panel.position.z = (i - 1) * mix(1.4, 0.42, k)
    })

    // The decision, and the evidence trail behind it.
    if (node.current) {
      const k = smoothstep(0.6, 1, v)
      node.current.scale.setScalar(Math.max(0.0001, k))
      node.current.rotation.set(t * 0.3, t * 0.4, 0)
    }
    const evidence = trail.current
    if (evidence) {
      for (let i = 0; i < 6; i++) {
        const k = smoothstep(0.74 + i * 0.035, 0.86 + i * 0.035, v)
        dummy.position.set(2.15 + 0.12 + i * 0.2, -0.62 - i * 0.15, 0.15)
        dummy.rotation.set(t * 0.4 + i, t * 0.3, 0)
        dummy.scale.setScalar(Math.max(0.0001, k * 0.1))
        dummy.updateMatrix()
        evidence.setMatrixAt(i, dummy.matrix)
      }
      evidence.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <group ref={docs}>
        {[0, 1, 2].map((i) => (
          <Doc key={i} m={m} />
        ))}
      </group>
      <instancedMesh ref={dots} args={[undefined, undefined, count]} material={m.lime} frustumCulled={false}>
        <sphereGeometry args={[0.028, 8, 8]} />
      </instancedMesh>
      <lineSegments ref={lines} geometry={geo.paths} material={m.line} />
      <group ref={panels} position={[0.3, 0, 0]} rotation={[0, 0.55, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <mesh material={m.glass}>
              <boxGeometry args={[1.3, 0.86, 0.02]} />
            </mesh>
            <lineSegments geometry={geo.panel} material={m.limeLine} />
            <mesh material={m.light} position={[-0.3, 0.28, 0.012]}>
              <boxGeometry args={[0.5, 0.05, 0.004]} />
            </mesh>
            <mesh material={m.dark} position={[0.18, -0.08, 0.012]}>
              <boxGeometry args={[0.7, 0.42, 0.004]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={node} position={[2.05, 0, 0]}>
        <mesh material={m.graphite}>
          <octahedronGeometry args={[0.4, 0]} />
        </mesh>
        <lineSegments geometry={geo.node} material={m.limeLine} />
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.lime}>
          <torusGeometry args={[0.7, 0.01, 8, 120]} />
        </mesh>
      </group>
      <instancedMesh ref={trail} args={[undefined, undefined, 6]} material={m.light} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
    </>
  )
}

/* ── Edenred ───────────────────────────────────────────────────────────── */

const MODULES = 3
const ROWS = 4
const TILES = MODULES * ROWS
const BAR = 6

function EdenredScene({ p }: SceneProps) {
  const m = useMaterials()
  // Satin rather than mirror-like, so flat tiles facing the camera still read.
  const tile = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#3a3b34', metalness: 0.35, roughness: 0.42 }),
    [],
  )
  useEffect(() => () => tile.dispose(), [tile])
  const tiles = useRef<THREE.InstancedMesh>(null)
  const heads = useRef<THREE.InstancedMesh>(null)
  const bar = useRef<THREE.InstancedMesh>(null)
  const lines = useRef<THREE.LineSegments>(null)
  const tilt = useRef<THREE.Group>(null)

  const layout = useMemo(() => {
    const items = Array.from({ length: TILES }, (_, i) => {
      const c = i % MODULES
      const r = Math.floor(i / MODULES)
      return {
        // Packed into one 3 × 2 × 2 block — the single bundle …
        a: new THREE.Vector3(((i % 3) - 1) * 0.47, ((Math.floor(i / 3) % 2) - 0.5) * 0.47, (Math.floor(i / 6) - 0.5) * 0.47),
        // … split into three module columns.
        b: new THREE.Vector3((c - 1) * 1.32, 1.02 - r * 0.58, 0),
        size: new THREE.Vector3(1.12, r === 0 ? 0.3 : 0.46, r === 0 ? 0.1 : 0.08 + hash(i, 4) * 0.12),
        delay: hash(i, 8) * 0.18 + c * 0.05,
      }
    })
    const seg: number[] = []
    for (let c = 0; c < MODULES; c++) seg.push((c - 1) * 1.32, -0.98, -0.05, (c - 1) * 1.32, -1.22, -0.05)
    seg.push(-2.05, -1.2, 0.09, 2.05, -1.2, 0.09)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3))
    return { items, segments: g }
  }, [])
  useEffect(() => () => layout.segments.dispose(), [layout])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const v = p.current ?? 0
    tilt.current?.rotation.set(mix(-0.4, -0.14, v), mix(0.7, 0.3, v), 0)

    const spin = t * 0.35
    const cos = Math.cos(spin)
    const sin = Math.sin(spin)
    const tileMesh = tiles.current
    if (tileMesh) {
      layout.items.forEach((item, i) => {
        const k = smoothstep(0.18 + item.delay, 0.55 + item.delay, v)
        // While bundled, the block turns as one piece.
        va.set(item.a.x * cos - item.a.z * sin, item.a.y, item.a.x * sin + item.a.z * cos)
        dummy.position.lerpVectors(va, item.b, k)
        dummy.rotation.set(0, -spin * (1 - k), 0)
        dummy.scale.set(mix(0.44, item.size.x, k), mix(0.44, item.size.y, k), mix(0.44, item.size.z, k))
        dummy.updateMatrix()
        tileMesh.setMatrixAt(i, dummy.matrix)
      })
      tileMesh.instanceMatrix.needsUpdate = true
    }

    // Each module's header lights up once its column has landed.
    const headMesh = heads.current
    if (headMesh) {
      for (let c = 0; c < MODULES; c++) {
        const item = layout.items[c]
        const k = smoothstep(0.52 + item.delay, 0.64 + item.delay, v)
        dummy.position.set(item.b.x - 0.2, item.b.y, 0.07)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(Math.max(0.0001, 0.56 * k), Math.max(0.0001, 0.07 * k), 0.01)
        dummy.updateMatrix()
        headMesh.setMatrixAt(c, dummy.matrix)
      }
      headMesh.instanceMatrix.needsUpdate = true
    }

    // The shared design system slides in underneath everything.
    const barMesh = bar.current
    if (barMesh) {
      for (let j = 0; j < BAR; j++) {
        const k = smoothstep(0.58 + j * 0.03, 0.9 + j * 0.012, v)
        const side = j < BAR / 2 ? -1 : 1
        dummy.position.set(mix(side * 7.5, (j - (BAR - 1) / 2) * 0.68, k), -1.32, 0.02)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(0.66, 0.18, 0.18)
        dummy.updateMatrix()
        barMesh.setMatrixAt(j, dummy.matrix)
      }
      barMesh.instanceMatrix.needsUpdate = true
    }
    if (lines.current) {
      ;(lines.current.material as THREE.LineBasicMaterial).opacity = smoothstep(0.7, 0.95, v) * 0.45
    }
  })

  return (
    <group ref={tilt}>
      <instancedMesh ref={tiles} args={[undefined, undefined, TILES]} material={tile} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, MODULES]} material={m.lime} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
      <instancedMesh ref={bar} args={[undefined, undefined, BAR]} material={m.light} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
      <lineSegments geometry={layout.segments} material={m.line} />
    </group>
  )
}

/* ── Reliance Jio Tesseract ────────────────────────────────────────────── */

const HOME: [number, number, number][] = [
  [-1.55, 0.95, 0.35],
  [1.55, 0.95, -0.35],
  [-1.55, -0.95, -0.35],
  [1.55, -0.95, 0.35],
]
const LINKS: [number, number][] = [
  [-1, 0],
  [-1, 1],
  [-1, 2],
  [-1, 3],
  [0, 1],
  [1, 3],
  [3, 2],
  [2, 0],
]
const BARS = 7

function TesseractScene({ p }: SceneProps) {
  const m = useMaterials()
  const objects = useRef<THREE.Group>(null)
  const hub = useRef<THREE.Group>(null)
  const lines = useRef<THREE.LineSegments>(null)
  const pulses = useRef<THREE.InstancedMesh>(null)
  const bars = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => {
    const links = new THREE.BufferGeometry()
    links.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINKS.length * 6), 3))
    return { links, model: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.56, 0)) }
  }, [])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const v = p.current ?? 0
    const group = objects.current
    if (!group) return

    group.children.forEach((child, i) => {
      const k = smoothstep(i * 0.06, 0.6 + i * 0.06, v)
      const spread = mix(2.05, 1, k)
      child.position.set(
        HOME[i][0] * spread,
        HOME[i][1] * spread + Math.sin(t * 0.6 + i * 1.7) * 0.14,
        HOME[i][2] * spread * 2,
      )
      child.rotation.set(t * 0.2 + i, t * 0.27 + i * 0.5, 0)
    })

    const link = smoothstep(0.4, 0.9, v)
    if (hub.current) {
      hub.current.scale.setScalar(Math.max(0.0001, smoothstep(0.3, 0.8, v)))
      hub.current.rotation.y = t * 0.5
    }
    const at = (index: number, out: THREE.Vector3) =>
      index < 0 ? out.set(0, 0, 0) : out.copy(group.children[index].position)

    if (lines.current) {
      const attribute = geo.links.getAttribute('position') as THREE.BufferAttribute
      LINKS.forEach(([from, to], i) => {
        at(from, va).toArray(attribute.array, i * 6)
        at(to, vb).toArray(attribute.array, i * 6 + 3)
      })
      attribute.needsUpdate = true
      ;(lines.current.material as THREE.LineBasicMaterial).opacity = link * 0.5
    }
    // Real-time traffic along every link.
    const pulseMesh = pulses.current
    if (pulseMesh) {
      LINKS.forEach(([from, to], i) => {
        at(from, va)
        at(to, vb)
        const s = (t * 0.35 + i * 0.37) % 1
        dummy.position.lerpVectors(va, vb, s)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(Math.max(0.0001, link * Math.sin(s * Math.PI)))
        dummy.updateMatrix()
        pulseMesh.setMatrixAt(i, dummy.matrix)
      })
      pulseMesh.instanceMatrix.needsUpdate = true
    }
    // A live analytics readout under the library.
    const barMesh = bars.current
    if (barMesh) {
      const k = smoothstep(0.65, 1, v)
      for (let i = 0; i < BARS; i++) {
        const h = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 0.9))) * 0.62 * k
        dummy.position.set((i - (BARS - 1) / 2) * 0.17, -1.98 + h / 2, 0.4)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(0.1, Math.max(0.0001, h), 0.1)
        dummy.updateMatrix()
        barMesh.setMatrixAt(i, dummy.matrix)
      }
      barMesh.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <group ref={objects}>
        {/* Image */}
        <group>
          <mesh material={m.graphite}>
            <boxGeometry args={[1.15, 0.8, 0.07]} />
          </mesh>
          <mesh material={m.lime} position={[0.3, 0.18, 0.04]}>
            <circleGeometry args={[0.09, 24]} />
          </mesh>
          <mesh material={m.dark} position={[-0.1, -0.16, 0.04]} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[0.5, 0.5]} />
          </mesh>
        </group>
        {/* Audio */}
        <mesh material={m.graphite}>
          <torusGeometry args={[0.42, 0.14, 28, 80]} />
        </mesh>
        {/* Video */}
        <group>
          <mesh material={m.graphite} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.52, 0.52, 0.24, 3]} />
          </mesh>
        </group>
        {/* GLB 3D model */}
        <group>
          <mesh material={m.graphite}>
            <icosahedronGeometry args={[0.56, 0]} />
          </mesh>
          <lineSegments geometry={geo.model} material={m.limeLine} />
        </group>
      </group>
      {/* The shared library */}
      <group ref={hub}>
        <mesh material={m.graphite}>
          <sphereGeometry args={[0.4, 48, 48]} />
        </mesh>
        <mesh rotation={[Math.PI / 2.6, 0.3, 0]} material={m.lime}>
          <torusGeometry args={[0.58, 0.012, 8, 96]} />
        </mesh>
      </group>
      <lineSegments ref={lines} geometry={geo.links} material={m.line} frustumCulled={false} />
      <instancedMesh ref={pulses} args={[undefined, undefined, LINKS.length]} material={m.lime} frustumCulled={false}>
        <sphereGeometry args={[0.055, 12, 12]} />
      </instancedMesh>
      <instancedMesh ref={bars} args={[undefined, undefined, BARS]} material={m.lime} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
    </>
  )
}

const SCENES: Record<ProjectId, (props: SceneProps) => React.JSX.Element> = {
  falcon: FalconScene,
  edenred: EdenredScene,
  tesseract: TesseractScene,
}

function Rig({
  id,
  progress,
  spin,
  low,
}: {
  id: ProjectId
  progress: RefObject<number>
  spin: RefObject<Spin>
  low: boolean
}) {
  const root = useRef<THREE.Group>(null)
  const eased = useRef(progress.current ?? 0)
  const Scene = SCENES[id]

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    eased.current += ((progress.current ?? 0) - eased.current) * (1 - Math.pow(0.002, dt))
    const s = spin.current
    if (s) {
      s.angle += s.velocity
      s.velocity *= Math.pow(0.05, dt)
    }
    const g = root.current
    if (!g) return
    const aspect = state.size.width / state.size.height
    g.scale.setScalar(Math.min(1, aspect * 0.62))
    g.rotation.set(
      -stage.py * 0.1,
      Math.sin(state.clock.elapsedTime * 0.18) * 0.14 + stage.px * 0.18 + (s?.angle ?? 0),
      0,
    )
  })

  return (
    <group ref={root}>
      <Scene p={eased} low={low} />
    </group>
  )
}

/** One case study's scene. Renders only while `active` (on screen). */
export default function ProjectScene({
  id,
  progress,
  spin,
  active,
  onReady,
}: {
  id: ProjectId
  progress: RefObject<number>
  spin: RefObject<Spin>
  active: boolean
  onReady: () => void
}) {
  const [low] = useState(
    () => window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4,
  )
  return (
    <Canvas
      dpr={[1, low ? 1.5 : 2]}
      camera={{ position: [0, 0, 7.4], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={active ? 'always' : 'never'}
      onCreated={onReady}
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <Studio />
      <Rig id={id} progress={progress} spin={spin} low={low} />
    </Canvas>
  )
}
