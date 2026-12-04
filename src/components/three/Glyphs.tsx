import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { stage } from '@/lib/stage'
import { LIME } from './studio'

/** Code punctuation drifting through the scene, drawn from a small texture atlas. */
const GLYPHS = ['{ }', '</>', '=>', '( )', '[ ]', '&&', '//', ';']
const COLS = 4
const ROWS = 2

function createAtlas() {
  const cell = 128
  const canvas = document.createElement('canvas')
  canvas.width = cell * COLS
  canvas.height = cell * ROWS
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.flipY = false
  const draw = () => {
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `500 ${cell * 0.4}px "Geist Mono Variable", ui-monospace, monospace`
    GLYPHS.forEach((g, i) => {
      ctx.fillText(g, ((i % COLS) + 0.5) * cell, (Math.floor(i / COLS) + 0.5) * cell)
    })
    texture.needsUpdate = true
  }
  draw()
  document.fonts?.ready.then(draw)
  return texture
}

const vertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform vec2 uPointer;
attribute float aScale;
attribute float aPhase;
attribute float aGlyph;
varying float vAlpha;
varying float vGlyph;
varying float vTint;
void main(){
  vec3 p = position;
  // Rise slowly and wrap, so the field never empties.
  p.y = mod(position.y + uTime * (0.05 + fract(aPhase * 7.1) * 0.06) + 5.0, 10.0) - 5.0;
  p.x += sin(uTime * 0.2 + aPhase) * 0.12;
  vec2 away = p.xy - uPointer;
  float push = smoothstep(1.8, 0.0, length(away));
  p.xy += normalize(away + 0.0001) * push * 0.7;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale / -mv.z;
  vAlpha = smoothstep(5.0, 3.6, abs(p.y)) * (0.35 + 0.65 * fract(aPhase * 1.37));
  vGlyph = aGlyph;
  vTint = step(0.8, fract(aPhase * 2.31));
}
`

const fragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uAccent;
varying float vAlpha;
varying float vGlyph;
varying float vTint;
void main(){
  float col = mod(vGlyph, ${COLS}.0);
  float row = floor(vGlyph / ${COLS}.0);
  vec2 uv = vec2((col + gl_PointCoord.x) / ${COLS}.0, (row + gl_PointCoord.y) / ${ROWS}.0);
  float a = texture2D(uAtlas, uv).a * vAlpha;
  if (a < 0.01) discard;
  vec3 c = mix(vec3(0.93, 0.92, 0.89), uAccent, vTint);
  gl_FragColor = vec4(c, a * 0.42);
}
`

export function Glyphs({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null)
  const dpr = useThree((s) => s.viewport.dpr)
  const viewport = useThree((s) => s.viewport)

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const phases = new Float32Array(count)
    const glyphs = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10
      positions[i * 3 + 2] = -1 - Math.random() * 7
      scales[i] = 0.55 + Math.random() * 0.8
      phases[i] = Math.random() * Math.PI * 2
      glyphs[i] = Math.floor(Math.random() * GLYPHS.length)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    g.setAttribute('aGlyph', new THREE.BufferAttribute(glyphs, 1))
    return g
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])

  const atlas = useMemo(createAtlas, [])
  useEffect(() => () => atlas.dispose(), [atlas])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 260 },
      uPointer: { value: new THREE.Vector2(99, 99) },
      uAtlas: { value: atlas },
      uAccent: { value: LIME },
    }),
    [atlas],
  )

  useFrame((state, delta) => {
    const p = points.current
    if (!p) return
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uSize.value = 260 * dpr
    uniforms.uPointer.value.set((stage.px * viewport.width) / 2, (stage.py * viewport.height) / 2)
    const k = Math.min(1, delta * 1.5)
    p.rotation.y += (stage.px * 0.06 - p.rotation.y) * k
    p.rotation.x += (stage.py * -0.04 - p.rotation.x) * k
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
