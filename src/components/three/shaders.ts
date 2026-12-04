/** Ashima / Ian McEwan 3D simplex noise (MIT). */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`

/**
 * Morphing core: a sphere displaced by layered noise. Normals are rebuilt from
 * displaced neighbours so lighting follows the surface, and the fragment stage
 * draws topographic contour lines along the displacement field.
 */
export const coreVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uRadius;
varying vec3 vNormal;
varying vec3 vViewPos;
varying float vField;
${SIMPLEX}
float field(vec3 n){
  float a = snoise(n * uFreq + vec3(0.0, uTime * 0.22, uTime * 0.12));
  float b = snoise(n * uFreq * 2.4 - vec3(uTime * 0.18, 0.0, 0.0));
  return a + b * 0.28;
}
vec3 displaced(vec3 n){ return n * (uRadius + field(n) * uAmp); }
void main(){
  vec3 n = normalize(position);
  vec3 up = abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 t = normalize(cross(up, n));
  vec3 b = cross(n, t);
  float e = 0.012;
  vec3 p  = displaced(n);
  vec3 pt = displaced(normalize(n + t * e));
  vec3 pb = displaced(normalize(n + b * e));
  vec3 dn = normalize(cross(pt - p, pb - p));
  vField = field(n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vViewPos = mv.xyz;
  vNormal = normalize(normalMatrix * dn);
  gl_Position = projectionMatrix * mv;
}
`

export const coreFragment = /* glsl */ `
uniform vec3 uAccent;
uniform float uLines;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vViewPos;
varying float vField;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(-vViewPos);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  vec3 L = normalize(vec3(0.55, 0.8, 0.6));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 48.0);

  vec3 base = mix(vec3(0.022, 0.023, 0.02), vec3(0.11, 0.115, 0.1), diff);

  float f = vField * uLines;
  float band = abs(fract(f) - 0.5);
  float w = fwidth(f);
  float line = 1.0 - smoothstep(w * 0.7, w * 1.9, band);

  vec3 col = base;
  col += uAccent * line * (0.16 + fres * 0.9 + diff * 0.18);
  col += uAccent * fres * 0.5;
  col += vec3(0.9, 0.92, 0.85) * spec * 0.22;
  gl_FragColor = vec4(col, uOpacity);
}
`

export const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
attribute float aScale;
attribute float aPhase;
varying float vAlpha;
varying float vTint;
void main(){
  vec3 p = position;
  p.y += sin(uTime * 0.35 + aPhase) * 0.12;
  p.x += cos(uTime * 0.25 + aPhase * 1.7) * 0.08;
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
