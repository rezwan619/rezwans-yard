import { MAX_LINES, TH, TW } from './ink'
import { MAX_ABOUT_LINES } from './about'

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){
  float s = 0., a = .5;
  for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return s;
}
`

// Where and when each bit of the About letter turns to sand. The ink shader and the
// sand particles use the same rule, so every grain leaves exactly where the ink goes.
const DISSOLVE = /* glsl */ `
uniform vec4 uAboutBox;
uniform float uD;
const float LIFE = 0.5;
float thrAt(vec2 p){
  float xn = (p.x - uAboutBox.x) / (uAboutBox.z - uAboutBox.x);
  float yn = (p.y - uAboutBox.y) / (uAboutBox.w - uAboutBox.y);
  return clamp(xn * 0.62 + (1. - yn) * 0.08 + fbm(p * 2.4 + 3.) * 0.36 - 0.1, 0., 1.);
}
`

// One-off bake of the parchment: linear albedo in rgb, height in a.
export const bakeVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`

export const bakeFragment = /* glsl */ `
uniform vec2 uSize;
varying vec2 vUv;
${NOISE}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
void main(){
  vec2 P = vUv * uSize;
  vec3 col = vec3(0.93, 0.885, 0.79);
  float st = fbm(P * 0.42 + 3.1);
  float st2 = fbm(P * 1.25 + 11.7);
  col = mix(col, vec3(0.87, 0.785, 0.63), smoothstep(0.42, 0.76, st) * 0.85);
  col = mix(col, vec3(0.83, 0.72, 0.54), smoothstep(0.56, 0.8, st2) * 0.4);
  // tide lines left by old water stains
  col *= 1. - 0.075 * (1. - smoothstep(0., 0.009, abs(st - 0.61)));
  col *= 1. - 0.05 * (1. - smoothstep(0., 0.007, abs(st2 - 0.69)));
  // vellum veins
  float v = 1. - abs(fbm(P * 0.8 + 40.) * 2. - 1.);
  col *= 1. - 0.06 * pow(v, 10.);
  // fibres
  float fa = vn(vec2(P.x * 55., P.y * 6.));
  float fb = vn(mat2(.8, .6, -.6, .8) * P * vec2(6., 60.));
  float fib = (fa + fb) * .5;
  col *= 0.965 + 0.07 * fib;
  col *= 0.985 + 0.03 * vn(P * 320.);
  // foxing spots
  vec2 g = P * 2.6; vec2 gi = floor(g);
  float hs = h21(gi + 3.7);
  if (hs > 0.8) {
    vec2 c = gi + vec2(h21(gi + 1.1), h21(gi + 2.2));
    float r = mix(0.03, 0.13, h21(gi + 5.5));
    float d = length(g - c);
    col = mix(col, vec3(0.63, 0.45, 0.28), (1. - smoothstep(r * 0.35, r, d)) * 0.5);
    col = mix(col, vec3(0.8, 0.68, 0.5), (1. - smoothstep(r, r * 2.6, d)) * 0.18);
  }
  // aged, darker left and right edges
  float ex = min(P.x, uSize.x - P.x) + (fbm(vec2(P.y * 1.7, P.x)) - 0.5) * 0.28;
  col = mix(col, vec3(0.74, 0.58, 0.38), (1. - smoothstep(0.0, 0.6, ex)) * 0.72);
  col = mix(col, vec3(0.48, 0.33, 0.19), (1. - smoothstep(0.0, 0.13, ex)) * 0.8);
  float h = 0.5 + 0.35 * (fib - 0.5) + 0.55 * (fbm(P * 2.2 + 5.) - 0.5)
          + 0.3 * pow(1. - abs(vn(P * 0.7 + 9.) * 2. - 1.), 14.);
  gl_FragColor = vec4(lin(col), h);
}
`

export const paperVertex = /* glsl */ `
uniform float uH, uLift, uWind, uTime;
uniform vec2 uLiftP, uSize;
varying vec2 vUv;
varying vec3 vL;
varying vec3 vN;
float disp(vec2 p){
  float vis = smoothstep(0.0, 0.7, uH - abs(p.y));
  float w = sin(p.x * 0.85 + 1.3) * sin(p.y * 0.6 + 0.4) * 0.5 + sin(p.x * 1.9 - 0.7 + p.y * 1.2) * 0.22;
  float ex = uSize.x * 0.5 - abs(p.x);
  float curl = pow(1. - smoothstep(0.0, 0.45, ex), 2.) * 0.07;
  vec2 d = p - uLiftP;
  float lift = uLift * exp(-dot(d, d) / 0.35);
  float gust = uWind * (0.03 * sin(p.x * 2.2 - uTime * 5.5 + p.y * 0.8) + 0.015 * sin(p.x * 4.7 - uTime * 8.3 - p.y * 1.7));
  return (0.03 * w + lift + gust) * vis + curl * smoothstep(0., 0.3, uH - abs(p.y));
}
void main(){
  vUv = uv;
  vec2 p = position.xy;
  float z = disp(p);
  float e = 0.02;
  float dx = (disp(p + vec2(e, 0.)) - disp(p - vec2(e, 0.))) / (2. * e);
  float dy = (disp(p + vec2(0., e)) - disp(p - vec2(0., e))) / (2. * e);
  vN = normalize(vec3(-dx, -dy, 1.));
  vL = vec3(p, z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, z, 1.);
}
`

export const paperFragment = /* glsl */ `
uniform sampler2D uBake, uInk, uIdx, uNote, uAbout, uAIdx;
uniform float uTkFade, uAWrite, uADry;
uniform vec4 uALine[${MAX_ABOUT_LINES}];
uniform vec4 uLine[${MAX_LINES}];
uniform vec2 uSize, uTexel;
uniform float uH, uR, uWrite, uDry;
uniform vec3 uKeyDir, uKeyCol, uCandle, uCandleCol, uAmb, uCam;
uniform vec4 uQS;   // quill shadow segment (tip xy, far end xy)
uniform float uQOn;
uniform vec4 uUL;   // underline: x0, x1, y, amp
uniform vec3 uULs;  // reveal, alpha, dryness
uniform vec4 uNoteBox; // x0, y0, x1, y1 (local)
uniform vec2 uNoteS;   // reveal, alpha
uniform vec4 uTextBox; // area that holds the writing (local)
varying vec2 vUv;
varying vec3 vL;
varying vec3 vN;
${NOISE}
${DISSOLVE}

float segD(vec2 p, vec2 a, vec2 b, out float s){
  vec2 pa = p - a, ba = b - a;
  s = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0., 1.);
  return length(pa - ba * s);
}

void main(){
  if (abs(vL.y) > uH) discard;
  // ragged deckle edge on the left and right
  float ex = uSize.x * 0.5 - abs(vL.x);
  float sd = sign(vL.x);
  float rag = 0.02 + 0.035 * vn(vec2(vL.y * 5., sd * 3.)) + 0.014 * vn(vec2(vL.y * 40., sd * 7.));
  float aw = fwidth(ex);
  float alpha = smoothstep(rag - aw, rag + aw, ex);
  if (alpha < 0.01) discard;

  vec4 bk = texture2D(uBake, vUv);
  vec3 alb = bk.rgb;
  float hL = texture2D(uBake, vUv - vec2(uTexel.x, 0.)).a;
  float hR = texture2D(uBake, vUv + vec2(uTexel.x, 0.)).a;
  float hD = texture2D(uBake, vUv - vec2(0., uTexel.y)).a;
  float hU = texture2D(uBake, vUv + vec2(0., uTexel.y)).a;
  vec3 N = normalize(vN + vec3(hL - hR, hD - hU, 0.) * 1.6);

  // ---- ink written so far
  float inkA = 0., redA = 0., wet = 0.;
  int li = int(floor(texture2D(uIdx, vUv).r * 255. + 0.5)) - 1;
  if (li >= 0) {
    vec4 L = uLine[li];
    float s = clamp((vUv.x - L.x) / max(L.y - L.x, 1e-5), 0., 1.);
    float t = mix(L.z, L.w, s);
    float rev = clamp((uWrite - t) / 0.0007, 0., 1.);
    vec2 ik = texture2D(uInk, vUv, -0.5).rg;
    float dens = 0.93 + 0.07 * vn(vL.xy * 40.);
    inkA = ik.r * rev * dens;
    redA = ik.g * rev * dens;
    wet = smoothstep(uDry - 0.0004, uDry + 0.003, t) * rev;
    inkA *= uTkFade;
    redA *= uTkFade;
  }

  // ---- the About letter, until the wind takes it
  float sandK = 0.;
  int ai = int(floor(texture2D(uAIdx, vUv).r * 255. + 0.5)) - 1;
  if (ai >= 0) {
    vec4 L = uALine[ai];
    float s = clamp((vUv.x - L.x) / max(L.y - L.x, 1e-5), 0., 1.);
    float t = mix(L.z, L.w, s);
    float rev = clamp((uAWrite - t) / 0.0007, 0., 1.);
    float dens = 0.93 + 0.07 * vn(vL.xy * 40.);
    vec2 ab = texture2D(uAbout, vUv, -0.5).rg * rev * dens;
    float e = thrAt(vL.xy) + 0.06 - uD * (1.06 + LIFE);
    float crumb = smoothstep(0., 0.035, e);
    float grain = h21(floor(vUv * vec2(${TW.toFixed(1)}, ${TH.toFixed(1)}) / 2.));
    float keep = smoothstep(0., 0.003, e) * step(grain, crumb * 1.02 - 0.01);
    inkA = max(inkA, ab.r * keep);
    redA = max(redA, ab.g * keep);
    sandK = (1. - crumb) * keep;
    wet = max(wet, smoothstep(uADry - 0.0004, uADry + 0.003, t) * rev * keep);
  }

  // ---- hover flourish under an item
  if (uULs.y > 0.001) {
    float span = uUL.y - uUL.x;
    float s = (vL.x - uUL.x) / span;
    if (s > 0. && s < uULs.x) {
      float PI = 3.14159265;
      float f = uUL.z + uUL.w * (0.55 * sin(s * PI) - 0.35 * sin(s * 2. * PI) * (1. - s));
      float df = uUL.w * (0.55 * PI * cos(s * PI) - 0.35 * (2. * PI * cos(s * 2. * PI) * (1. - s) - sin(s * 2. * PI))) / span;
      float d = abs(vL.y - f) / sqrt(1. + df * df);
      float th = 0.012 * (0.2 + 0.8 * pow(sin(s * PI), 0.5)) * (1. + 0.7 * clamp(-df * 4., 0., 1.));
      float a = (1. - smoothstep(th * 0.45, th, d)) * uULs.y * uTkFade;
      redA = max(redA, a);
      wet = max(wet, a * (1. - uULs.z));
    }
  }

  // ---- faded margin note
  float noteA = 0.;
  if (uNoteS.y > 0.001) {
    vec2 nb = (vL.xy - uNoteBox.xy) / (uNoteBox.zw - uNoteBox.xy);
    if (nb.x > 0. && nb.x < 1. && nb.y > 0. && nb.y < 1.) {
      float a = texture2D(uNote, nb).a;
      noteA = a * clamp((uNoteS.x - nb.x) / 0.04, 0., 1.) * uNoteS.y * 0.9 * uTkFade;
    }
  }

  // ---- lighting
  vec3 V = normalize(uCam - vL);
  vec3 Lk = normalize(uKeyDir);
  float dk = max(dot(N, Lk), 0.);
  vec3 Lc = uCandle - vL;
  float dc2 = dot(Lc, Lc);
  Lc *= inversesqrt(dc2);
  float att = 1. / (1. + dc2 * 0.3);
  // Keep the warm cursor light off the writing so the text stays readable:
  // it glows on the margins and fades to a faint wash over the text block.
  vec2 tb = max(max(uTextBox.xy - vL.xy, vL.xy - uTextBox.zw), 0.);
  float inText = 1. - smoothstep(0., 0.5, length(tb));
  float cmask = mix(1., 0.18, inText);
  float dcan = max(dot(N, Lc), 0.) * att * cmask;

  float sh = 1.;
  float dR = uH - abs(vL.y);
  sh *= 1. - (vL.y > 0. ? 0.6 : 0.32) * (1. - smoothstep(uR * 0.85, uR + 0.45, dR));
  if (uQOn > 0.001) {
    float s;
    float d = segD(vL.xy, uQS.xy, uQS.zw, s);
    float w = mix(0.02, 0.15, smoothstep(0.3, 0.65, s)) * (1. - smoothstep(0.85, 1., s) * 0.7);
    float a = (1. - smoothstep(0., w + 0.05 + 0.08 * s, d)) * mix(0.32, 0.16, s) * smoothstep(0., 0.06, s + 0.02) * uQOn;
    sh *= 1. - a;
  }

  vec3 baseLight = uAmb * (0.7 + 0.3 * N.z) + uKeyCol * dk * sh;
  vec3 light = baseLight + uCandleCol * dcan * mix(1., sh, 0.6);
  vec3 col = alb * light;

  vec3 inkDry = vec3(0.016, 0.011, 0.008), inkWet = vec3(0.004, 0.005, 0.016);
  vec3 redDry = vec3(0.32, 0.045, 0.022), redWet = vec3(0.42, 0.02, 0.012);
  float tot = clamp(inkA + redA, 0., 1.);
  float rr = redA / max(inkA + redA, 1e-3);
  vec3 ic = mix(mix(inkDry, inkWet, wet), mix(redDry, redWet, wet), rr);
  ic = mix(ic, vec3(0.16, 0.1, 0.055), sandK * 0.5); // ink loosening into sand
  col = mix(col, ic * baseLight, clamp(tot * 1.15, 0., 0.97));
  col = mix(col, vec3(0.2, 0.11, 0.06) * baseLight, noteA);

  // wet ink catches the light; the paper has a soft sheen
  vec3 Nw = normalize(mix(N, vN, 0.85));
  float spec = pow(max(dot(Nw, normalize(Lk + V)), 0.), 60.) * 0.8
             + pow(max(dot(Nw, normalize(Lc + V)), 0.), 40.) * att * 2.4 * cmask;
  col += (spec + 0.03) * wet * tot * vec3(1.0, 0.88, 0.7);
  col += alb * pow(max(dot(N, normalize(Lc + V)), 0.), 6.) * att * 0.05 * cmask * uCandleCol;

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export const dustVertex = /* glsl */ `
uniform float uTime, uDpr;
uniform vec3 uCandle;
attribute vec4 aSeed;
varying float vA;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.13 * (0.6 + aSeed.x) + aSeed.y * 6.28) * 0.35;
  p.y += sin(uTime * 0.09 * (0.6 + aSeed.z) + aSeed.w * 6.28) * 0.3 + mod(uTime * 0.04 * aSeed.x, 1.) * 0.2;
  p.z += sin(uTime * 0.11 + aSeed.x * 9.) * 0.2;
  float d = length(p - uCandle);
  vA = (0.15 + 0.85 * exp(-d * d * 0.35)) * (0.5 + 0.5 * sin(uTime * (0.8 + aSeed.y) + aSeed.z * 9.));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = (1.2 + aSeed.w * 2.2) * uDpr * (12. / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`

export const dustFragment = /* glsl */ `
varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(c));
  gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * a * vA * 0.55, 1.);
}
`

export const sandVertex = /* glsl */ `
attribute vec3 aSeed;
uniform float uTime, uDpr;
uniform vec3 uCandle;
varying float vA;
varying vec3 vCol;
${NOISE}
${DISSOLVE}
void main(){
  vec2 home = position.xy;
  float a = (uD * (1.06 + LIFE) - thrAt(home) - 0.06) / LIFE;
  if (a <= 0. || a >= 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
  float dust = aSeed.z;
  float tt = a * mix(1.0, 1.6, dust);
  vec3 p = vec3(home, 0.004);
  // The gust blows left to right and up off the sheet: grains skip low and sink,
  // fine dust rises, curls and drifts towards you.
  float sp = mix(0.7, 1.4, aSeed.x);
  p.x += (tt * 2.3 + tt * tt * 4.8) * sp;
  p.y += tt * mix(0.15, 1.1, dust) + (aSeed.y - 0.5) * tt * 1.7 - (1. - dust) * tt * tt * 1.1;
  p.z += tt * mix(0.5, 2.2, dust) * (0.35 + aSeed.x);
  float ph = uTime * 0.8;
  p.x += sin(home.y * 3.1 + tt * 5. + ph + aSeed.y * 6.28) * 0.22 * tt;
  p.y += cos(home.x * 2.7 + tt * 4.3 - ph + aSeed.x * 6.28) * 0.28 * tt * (0.4 + dust);
  p.z += sin(home.x * 1.9 + tt * 3.1 + ph) * 0.18 * tt;

  vec3 ink = vec3(0.02, 0.015, 0.012);
  vec3 sand = mix(vec3(0.2, 0.12, 0.06), vec3(0.8, 0.66, 0.46), dust);
  float d = length(p - uCandle);
  float light = 0.8 + 1.2 * exp(-d * d * 0.3);
  vCol = mix(ink, sand, smoothstep(0.0, 0.3, a)) * mix(1., light, dust);
  vA = smoothstep(0., 0.03, a) * (1. - smoothstep(0.4, 1., a)) * mix(0.95, 0.45, dust);

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = mix(1.6 + aSeed.y * 1.5, 0.9 + aSeed.y * 1.1, dust) * uDpr * (11.5 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`

export const sandFragment = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
