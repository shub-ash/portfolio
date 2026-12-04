import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

export const LIME = new THREE.Color('#c8ff2e')
export const BONE = new THREE.Color('#ecebe4')

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Deterministic pseudo-random 0…1, so scenes look the same on every visit. */
export const hash = (i: number, salt = 0) => {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * A dark photo studio built procedurally — a black room with a few softboxes
 * and strip lights — baked once into a PMREM environment map, so glossy
 * surfaces get believable reflections without downloading an HDRI.
 */
function createStudioEnvironment(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene()
  const disposables: { dispose: () => void }[] = []

  const room = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide }),
  )
  scene.add(room)
  disposables.push(room.geometry, room.material)

  // [x, y, z, width, height, intensity, lime?]
  const lights: [number, number, number, number, number, number, boolean][] = [
    [0, 11, 2, 14, 9, 3.2, false], // overhead softbox
    [-10, 3, 5, 2.2, 12, 9, false], // key strip, camera left
    [11, 1, -2, 1.4, 13, 6, true], // rim strip, camera right — a touch of accent
    [3, -7, 8, 12, 1.6, 1.6, false], // low front fill
    [-2, 4, -12, 16, 3, 1.4, false], // back wash
  ]
  for (const [x, y, z, w, h, intensity, lime] of lights) {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })
    if (lime) material.color.copy(LIME).multiplyScalar(intensity * 0.5)
    else material.color.setScalar(intensity)
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    scene.add(panel)
    disposables.push(panel.geometry, material)
  }

  const pmrem = new THREE.PMREMGenerator(gl)
  const target = pmrem.fromScene(scene, 0.035)
  pmrem.dispose()
  disposables.forEach((d) => d.dispose())
  return target
}

/** Lights a scene: studio reflections plus a soft key so matte parts still read. */
export function Studio() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    const target = createStudioEnvironment(gl)
    scene.environment = target.texture
    const ambient = new THREE.AmbientLight(0xffffff, 0.35)
    const key = new THREE.DirectionalLight(0xffffff, 1.4)
    key.position.set(3, 6, 4)
    scene.add(ambient, key)
    invalidate() // on-demand canvases (reduced motion) need a fresh frame
    return () => {
      scene.environment = null
      scene.remove(ambient, key)
      target.dispose()
    }
  }, [gl, scene, invalidate])

  return null
}

/** Soft additive glow for planes — a radial falloff from the centre. */
export const glowVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
export const glowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d);
  gl_FragColor = vec4(uColor, a * a * uOpacity);
}
`
