import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { hasFinePointer } from '@/lib/env'
import { stage } from '@/lib/stage'
import { dustFragment, dustVertex } from './shaders'
import { Glyphs } from './Glyphs'
import { CAMERA_Z, FOV, Stack } from './Stack'
import { LIME, Studio } from './studio'

/**
 * Pointer and drag input for the hero, written into the shared `stage`.
 * Dragging is mouse-only so touch scrolling is never hijacked.
 */
function useSceneInput() {
  useEffect(() => {
    const hero = document.getElementById('top')
    let dragging = false
    let lastX = 0
    let lastY = 0

    const onMove = (e: PointerEvent) => {
      stage.px = (e.clientX / window.innerWidth) * 2 - 1
      stage.py = -((e.clientY / window.innerHeight) * 2 - 1)
      stage.clientX = e.clientX
      stage.clientY = e.clientY
      const target = e.target as Element | null
      stage.inHero = !!hero && !!target && hero.contains(target)
      stage.overUI = !!target?.closest?.('a, button, input, textarea, [role="dialog"]')
      if (!dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      stage.dragTravel += Math.abs(dx) + Math.abs(dy)
      stage.spinY += dx * 0.0028
      stage.spinX += dy * 0.0016
    }
    const onDown = (e: PointerEvent) => {
      stage.dragTravel = 0
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      if ((e.target as Element).closest('a, button, input, textarea')) return
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
      hero?.classList.add('select-none')
    }
    const onUp = () => {
      dragging = false
      hero?.classList.remove('select-none')
    }
    const onLeave = () => {
      stage.inHero = false
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    hero?.addEventListener('pointerdown', onDown)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      hero?.removeEventListener('pointerdown', onDown)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])
}

/** Fine dust for depth, parting around the cursor. */
function Dust({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null)
  const dpr = useThree((s) => s.viewport.dpr)
  const viewport = useThree((s) => s.viewport)

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const phases = new Float32Array(count)
    for (let i = 0; i < count; i++) {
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
    () => ({
      uTime: { value: 0 },
      uSize: { value: 26 },
      uAccent: { value: LIME },
      uPointer: { value: new THREE.Vector2(99, 99) },
    }),
    [],
  )

  useFrame((state, delta) => {
    const p = points.current
    if (!p) return
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uSize.value = 26 * dpr
    uniforms.uPointer.value.set((stage.px * viewport.width) / 2, (stage.py * viewport.height) / 2)
    const k = Math.min(1, delta * 1.5)
    p.rotation.y += (stage.px * 0.08 - p.rotation.y) * k
    p.rotation.x += (stage.py * -0.05 - p.rotation.x) * k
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
  const [fine] = useState(hasFinePointer)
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
        camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={reducedMotion ? 'demand' : inView ? 'always' : 'never'}
        onCreated={() => onReady?.()}
        style={{ pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <Studio />
        <Stack fine={fine && !reducedMotion} />
        <Glyphs count={lowPower ? 26 : 56} />
        <Dust count={lowPower ? 320 : 700} />
      </Canvas>
    </div>
  )
}
