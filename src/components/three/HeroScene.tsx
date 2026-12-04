import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { coreFragment, coreVertex, dustFragment, dustVertex } from './shaders'

const ACCENT = new THREE.Color('#c8ff2e')

/** Pointer + scroll state shared with the render loop without re-rendering React. */
const input = { x: 0, y: 0, energy: 0, scroll: 0 }

function useSceneInput() {
  useEffect(() => {
    let lastX = 0
    let lastY = 0
    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1
      const y = -((e.clientY / window.innerHeight) * 2 - 1)
      input.energy = Math.min(1, input.energy + Math.hypot(x - lastX, y - lastY) * 1.6)
      lastX = input.x = x
      lastY = input.y = y
    }
    const onScroll = () => {
      input.scroll = Math.min(1, window.scrollY / Math.max(1, window.innerHeight))
    }
    onScroll()
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
}

function Core({ detail }: { detail: number }) {
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.Mesh>(null)
  const cage = useRef<THREE.LineSegments>(null)
  const ringA = useRef<THREE.Mesh>(null)
  const ringB = useRef<THREE.Mesh>(null)
  const { viewport } = useThree()

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.3 },
      uFreq: { value: 1.15 },
      uRadius: { value: 1.25 },
      uLines: { value: 7 },
      uOpacity: { value: 1 },
      uAccent: { value: ACCENT },
    }),
    [],
  )
  const cageGeometry = useMemo(
    () => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.05, 1)),
    [],
  )
  useEffect(() => () => cageGeometry.dispose(), [cageGeometry])

  // Sit the object right of centre on wide screens, upper-centre on portrait.
  const portrait = viewport.aspect < 1
  const home = portrait ? [0, viewport.height * 0.14, 0] : [viewport.width * 0.24, 0.15, 0]
  const fit = portrait ? Math.min(1, viewport.width / 4.6) : Math.min(1.12, viewport.height / 4.4)

  useFrame((state, delta) => {
    const g = group.current
    if (!g || !mesh.current) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    input.energy *= Math.pow(0.08, dt)

    uniforms.uTime.value = t
    uniforms.uAmp.value += (0.28 + input.energy * 0.32 - uniforms.uAmp.value) * Math.min(1, dt * 4)
    uniforms.uFreq.value = 1.15 + input.energy * 0.35

    const k = Math.min(1, dt * 2.2)
    g.position.x += (home[0] + input.x * 0.22 - g.position.x) * k
    g.position.y += (home[1] + input.y * 0.16 + input.scroll * 1.3 - g.position.y) * k
    const s = fit * (1 + input.scroll * 0.35)
    g.scale.setScalar(g.scale.x + (s - g.scale.x) * k)

    mesh.current.rotation.y += dt * 0.12
    mesh.current.rotation.x += (input.y * -0.35 - mesh.current.rotation.x) * k
    mesh.current.rotation.z += (input.x * -0.2 - mesh.current.rotation.z) * k

    if (cage.current) {
      cage.current.rotation.y = -t * 0.05 + input.x * 0.25
      cage.current.rotation.x = t * 0.03 + input.y * -0.2
    }
    if (ringA.current) ringA.current.rotation.z = t * 0.12
    if (ringB.current) ringB.current.rotation.z = -t * 0.08
  })

  return (
    <group ref={group} position={home as [number, number, number]} scale={fit}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1, detail]} />
        <shaderMaterial vertexShader={coreVertex} fragmentShader={coreFragment} uniforms={uniforms} />
      </mesh>
      <lineSegments ref={cage} geometry={cageGeometry}>
        <lineBasicMaterial color="#ecebe4" transparent opacity={0.07} depthWrite={false} />
      </lineSegments>
      <group rotation={[1.25, 0.2, 0]}>
        <mesh ref={ringA}>
          <torusGeometry args={[2.35, 0.004, 6, 220]} />
          <meshBasicMaterial color="#c8ff2e" transparent opacity={0.55} />
        </mesh>
      </group>
      <group rotation={[1.9, -0.5, 0.3]}>
        <mesh ref={ringB}>
          <torusGeometry args={[2.75, 0.003, 6, 220, Math.PI * 1.4]} />
          <meshBasicMaterial color="#ecebe4" transparent opacity={0.22} />
        </mesh>
      </group>
    </group>
  )
}

function Dust({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null)
  const pixelRatio = useThree((s) => s.viewport.dpr)

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const phases = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      // Wide, shallow slab so particles fill the frame at any aspect ratio.
      positions[i * 3] = (Math.random() - 0.5) * 18
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1
      scales[i] = 0.4 + Math.pow(Math.random(), 3) * 1.8
      phases[i] = Math.random() * Math.PI * 2
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    return g
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSize: { value: 26 }, uAccent: { value: ACCENT } }),
    [],
  )

  useFrame((state, delta) => {
    const p = points.current
    if (!p) return
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uSize.value = 26 * pixelRatio
    const k = Math.min(1, delta * 1.5)
    p.rotation.y += (input.x * 0.08 - p.rotation.y) * k
    p.rotation.x += (input.y * -0.05 - p.rotation.x) * k
    p.position.y += (input.scroll * 0.8 - p.position.y) * k
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={dustVertex}
        fragmentShader={dustFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/**
 * Hero WebGL scene. Rendering pauses when the hero is off-screen or the tab is
 * hidden, and reduced-motion users get a single static frame.
 */
export default function HeroScene({
  reducedMotion,
  onReady,
}: {
  reducedMotion: boolean
  onReady?: () => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [lowPower] = useState(
    () => window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4,
  )
  useSceneInput()

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: '10% 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={[1, lowPower ? 1.5 : 2]}
        camera={{ position: [0, 0, 7], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={reducedMotion ? 'demand' : inView ? 'always' : 'never'}
        onCreated={() => onReady?.()}
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <Core detail={lowPower ? 28 : 56} />
        <Dust count={lowPower ? 450 : 1100} />
      </Canvas>
    </div>
  )
}
