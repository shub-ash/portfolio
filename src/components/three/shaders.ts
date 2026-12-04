/** Fine dust particles for the hero: drift, twinkle and part around the cursor. */
export const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform vec2 uPointer;
attribute float aScale;
attribute float aPhase;
varying float vAlpha;
varying float vTint;
void main(){
  vec3 p = position;
  p.y += sin(uTime * 0.35 + aPhase) * 0.12;
  p.x += cos(uTime * 0.25 + aPhase * 1.7) * 0.08;
  // Particles part around the cursor.
  vec2 away = p.xy - uPointer;
  float push = smoothstep(1.7, 0.0, length(away));
  p.xy += normalize(away + 0.0001) * push * 0.75;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale / -mv.z;
  vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.3 + aPhase * 6.0));
  vTint = step(0.82, fract(aPhase * 3.17));
}
`

export const dustFragment = /* glsl */ `
uniform vec3 uAccent;
varying float vAlpha;
varying float vTint;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vAlpha;
  vec3 col = mix(vec3(0.93, 0.92, 0.89), uAccent, vTint);
  gl_FragColor = vec4(col, a * 0.75);
}
`
