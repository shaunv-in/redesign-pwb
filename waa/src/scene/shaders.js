// All GLSL for the bay. The idea that makes it work: the paint is close to a mirror, and the room is a box, so every
// reflection is solved exactly. A reflected ray is intersected with the wall that carries the five-hex light, and the
// light is evaluated from a distance field. Nothing is baked into an environment map, so highlights stay sharp at any zoom.

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;

export const ROOM = `
const vec3 BMIN = vec3(-3.6, 0., -8.), BMAX = vec3(6.2, 4.2, 9.);
const vec2 HC = vec2(-.35, 2.35), HEXT = vec2(2.6, 1.95);
const float S = .62, HH = .5369;                       // hexagon side, half height
uniform vec3 uCam; uniform float uTime, uPix, uExpo;
uniform sampler2D uSdfA, uSdfB, uNoise, uShadow;
uniform float uHex[5]; uniform float uStrip, uDoor, uCarZ, uAmb, uWin, uDay;
uniform vec3 uLamp; uniform float uLampOn;
uniform sampler2D uSign; uniform vec4 uSignP; uniform vec2 uSignH; uniform float uSignI, uSignRow;   // plane x, centre z, centre y, rows | half sizes

const vec3 LED = vec3(.90, .965, 1.), WARM = vec3(1., .93, .82);

float sat(float x){ return clamp(x, 0., 1.); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// a light line of half width w, seen through a blur of radius a
float box(float d, float w, float a){ a = max(a, 1e-4); return smoothstep(-a, a, d + w) - smoothstep(-a, a, d - w); }
vec4 box4(vec4 d, float w, float a){ a = max(a, 1e-4); return smoothstep(-a, a, d + w) - smoothstep(-a, a, d - w); }

void hexDist(vec2 q, out vec4 A, out float B){
  vec2 e = (q - HC) / HEXT, c = clamp(e, -1., 1.); float ex = length((e - c) * HEXT);
  vec2 uv = c * .5 + .5; A = texture(uSdfA, uv) + ex; B = texture(uSdfB, uv).r + ex;
}
vec4 H4(){ return vec4(uHex[0], uHex[1], uHex[2], uHex[3]); }
// x = the tubes themselves, y = the bloom a camera would see around them
vec2 hexLight(vec2 q, float a){
  vec4 A; float B; hexDist(q, A, B); vec4 h = H4(), c = box4(A, .023, a) * h;
  float core = max(max(max(c.x, c.y), max(c.z, c.w)), box(B, .023, a) * uHex[4]);
  float k = 1. / (.05 + a);
  vec4 g = exp(-A * 13. * .05 * k * 1.6) * h; float halo = max(max(max(g.x, g.y), max(g.z, g.w)), exp(-B * 13. * .05 * k * 1.6) * uHex[4]);
  return vec2(core, halo);
}
// light landing on the block wall around the tubes
float hexWash(vec2 q){
  vec4 A; float B; hexDist(q, A, B); vec4 g = H4() / (1. + pow(A * 5.2, vec4(1.55)));
  return dot(g, vec4(1.)) + uHex[4] / (1. + pow(B * 5.2, 1.55));
}
// diffuse light arriving at a point in the room: five hexagons as area lights, strips, and a little bounce
vec3 irr(vec3 p, vec3 n){
  float e = 0.;
  for(int i = 0; i < 5; i++){
    vec2 o = i == 0 ? vec2(1.5*S, HH) : i == 1 ? vec2(1.5*S, -HH) : i == 2 ? vec2(0.) : i == 3 ? vec2(-1.5*S, HH) : vec2(-1.5*S, -HH);
    vec3 l = vec3(BMIN.x + .05, HC.y + o.y, HC.x + o.x) - p; float d2 = dot(l, l); l /= sqrt(d2);
    e += uHex[i] * sat(dot(n, l) * .82 + .18) * sat(-l.x) / (d2 + .25);
  }
  vec3 c = LED * e * 5.2;
  c += WARM * uStrip * (.95 * sat(n.y * .7 + .3) + .16);
  c += vec3(.62, .80, 1.) * uWin * .11 * sat(n.x * .7 + .35) * smoothstep(-4.5, 5., p.x);
  c += vec3(.80, .9, 1.) * uDoor * uDay * (2.6 * sat(n.z * .75 + .25) * smoothstep(-6., 8., p.z) + .25);
  return c + uAmb * vec3(.075, .08, .09) * (1.2 + n.y * .5);
}
vec3 ceiling(vec2 q, float a){
  float pl = abs(fract(q.x / .145) - .5) * .145, ln = mix(1. - smoothstep(.0, .006 + a * .5, .0725 - pl), .06, sat(a * 9.));
  float g = texture(uNoise, vec2(floor(q.x / .145) * .137, q.y * .09)).r;
  vec3 c = vec3(.36, .185, .078) * (.55 + .9 * g) * (1. - .75 * ln);
  float tz = abs(fract(q.y / 1.7) - .5) * 1.7, tr = 1. - smoothstep(.05, .06 + a, .85 - tz); c *= 1. - .82 * tr;
  c *= smoothstep(9.2, 3., abs(q.y)) * smoothstep(6.4, 3.2, q.x);
  c *= .16 * uStrip + .05 * uAmb + .055 * (uHex[0] + uHex[1] + uHex[2] + uHex[3] + uHex[4]) * exp(-(q.x - BMIN.x) * .42);
  float s = 0.; for(int i = 0; i < 2; i++){ float x = i == 0 ? 1.9 : -1.1, z = q.y - 3.2 * clamp(round(q.y / 3.2), -2., 2.); s += box(q.x - x, .055, a) * box(z, 1.1, a); }
  return c + WARM * uStrip * s * 13.;
}
vec3 outside(vec3 p, vec3 r){                            // McPhillips in December, a stop or two overexposed from in here
  float e = r.y / max(length(r.xz), 1e-3), az = r.x / max(abs(r.z), 1e-3) + p.x * .006;
  vec3 haze = vec3(.86, .93, 1.) * 2.35, sky = mix(haze * .96, vec3(.30, .53, .92) * 1.6, smoothstep(0., .34, e));
  float w = az * 5.2 + 40.3, k = floor(w), f = fract(w), hh = hash(vec2(k, 3.)), rf = (.030 + .050 * hh * hh) * smoothstep(0., .012, f) * smoothstep(1., .988, f);
  vec3 brick = mix(vec3(.30, .34, .40), vec3(.42, .27, .21), step(.62, hash(vec2(k, 1.)))) * (.9 + .5 * hash(vec2(k, 8.)));
  vec2 wg = vec2(fract(f * (3. + floor(hh * 4.))), fract(e * 46.)); float win = smoothstep(.22, .28, wg.x) * smoothstep(.78, .72, wg.x) * smoothstep(.30, .40, wg.y) * smoothstep(.86, .78, wg.y) * step(e, rf * .86); brick = mix(brick, vec3(1., .78, .46) * 1.5, win * step(.72, hash(vec2(k + floor(f * 7.), floor(e * 46.)))) ); brick *= 1. - .35 * win;
  vec3 c = mix(mix(brick, haze, .30), sky, smoothstep(rf - .0016, rf + .0016, e));
  c = mix(c, vec3(1.02, 1.06, 1.1) * 2.5, smoothstep(.0035, .0015, abs(e - rf)) * step(.012, rf) * .7);        // snow along the rooflines
  float pole = smoothstep(.0028, .0016, abs(az + .165)) * step(e, .205) + smoothstep(.0016, .0008, abs(e - .186)) * step(abs(az + .165), .034) + smoothstep(.0010, .0004, abs(e - .180 + (az + .165) * (az + .165) * .05)) * .55;
  c = mix(c, vec3(.16, .17, .19), sat(pole) * .82);
  float dz = 1.5 / max(-e, .002); vec3 snow = mix(vec3(.80, .89, 1.) * 2.25, haze, smoothstep(8., 60., dz)); snow *= .90 + .20 * texture(uNoise, vec2(az * dz * .05, dz * .05)).r;
  float road = smoothstep(15., 17., dz) * smoothstep(34., 29., dz); snow = mix(snow, vec3(.33, .36, .41) * 1.3, road * .62); snow += vec3(.5) * smoothstep(1.4, .2, abs(dz - 14.6)) * .5;
  return mix(snow, c, smoothstep(-.0012, .0012, e)) * uDay;
}
vec3 doorWall(vec2 q, float a, float open, vec3 p, vec3 r){
  float w = box(q.x - .6, 2.15, a + .01), top = 3.35, lift = open * top;
  float ln = abs(fract(q.y / .56) - .5) * .56; float seam = 1. - smoothstep(.0, .012 + a, .28 - ln);
  vec3 panel = vec3(.30, .31, .33) * (.05 + .24 * uStrip + .05 * uAmb) * (1. - .5 * seam);
  vec3 block = vec3(.035, .037, .041) * (.25 + uStrip);
  float inDoor = w * smoothstep(top + a, top - a, q.y);
  vec3 c = mix(block, panel, inDoor);
  return mix(c, outside(p, r), inDoor * smoothstep(lift + a, lift - a, q.y) * step(.001, open));
}
vec3 wallFar(vec2 q, float a){                             // the hex wall without block detail, for reflections
  vec2 L = hexLight(q, a); return vec3(.052, .055, .061) * (hexWash(q) * .95 + .30 * uStrip + .08 * uAmb) + LED * (L.x * 34. + L.y * .5);
}
// street side: a run of shop windows. These are what give the near flank its long soft highlights
vec3 nearWall(vec2 q, float a){
  float z = q.x - 2.7 * clamp(round(q.x / 2.7), -2., 2.); float w = box(z, 1.12, a + .02) * smoothstep(-a - .02, a + .02, q.y - 1.0) * smoothstep(a + .02, -a - .02, q.y - 2.75);
  float bar = 1. - .8 * box(z, .025, a + .004) * step(a, .4);
  return vec3(.030, .032, .036) * (.15 + 1.3 * uStrip) * (.5 + .7 * smoothstep(0., 3.4, q.y)) + vec3(.62, .80, 1.) * uWin * w * bar * mix(.65, 1.25, smoothstep(1., 2.7, q.y));
}
float signRow(vec2 uv, float row, vec2 o, float lod){
  if(uv.y < .004 || uv.y > .996) return 0.; float n = uSignP.w; vec2 c = vec2(uv.x, (n - 1. - row + uv.y) / n); o.y /= n; 
  return textureLod(uSign, c, lod).r * .28 + (textureLod(uSign, c + o * vec2(1, .4), lod).r + textureLod(uSign, c + o * vec2(-.4, 1), lod).r + textureLod(uSign, c - o * vec2(1, .4), lod).r + textureLod(uSign, c - o * vec2(-.4, 1), lod).r) * .18;
}
vec3 signPlane(vec3 p, vec3 r, float ap){
  if(uSignI <= 0. || r.x <= .02) return vec3(0.);
  float t = (uSignP.x - p.x) / r.x; vec3 h = p + r * t; vec2 uv = vec2((uSignP.y - h.z) / uSignH.x, (h.y - uSignP.z) / uSignH.y) * .5 + .5; if(uv.x < 0. || uv.x > 1.) return vec3(0.);
  vec2 sz = vec2(textureSize(uSign, 0)); float a = t * ap / r.x, lod = min(log2(max(a * sz.x / (2. * uSignH.x), 1.)) - .6, 4.5); vec2 o = vec2(a) / (2. * uSignH) * .62; lod = max(lod, 0.);
  float k = floor(uSignRow), f = uSignRow - k; f = f * f * (3. - 2. * f);                // phrases roll past like a departure board
  float v = signRow(uv + vec2(0., -f * 1.06), k, o, lod) * (1. - f) + (f > 0. ? signRow(uv + vec2(0., 1.06 - f * 1.06), min(k + 1., uSignP.w - 1.), o, lod) * f : 0.);
  return LED * v * uSignI;
}
// radiance arriving at p from direction r. cone = blur angle, pix = angle covered by one pixel
vec3 env(vec3 p, vec3 r, float cone, float pix){
  r += vec3(equal(r, vec3(0.))) * 1e-5; vec3 tt = (mix(BMIN, BMAX, step(0., r)) - p) / r; float t = min(tt.x, min(tt.y, tt.z)), ap = cone + pix;
  vec3 h = p + r * t, c; float a = t * ap;
  if(tt.x <= tt.y && tt.x <= tt.z){
    if(r.x < 0.) c = wallFar(h.zy, a);
    else c = nearWall(h.zy, a);
  } else if(tt.y <= tt.z){
    if(r.y > 0.) c = ceiling(h.xz, a);
    else {
      vec3 sh = texture(uShadow, vec2((h.x + 4.) / 8., (h.z - uCarZ + 4.24) / 8.)).rgb; sh *= sh;
      c = vec3(.085, .071, .052) * irr(h, vec3(0, 1, 0)) * .32 * mix(sh.b, sh.r, .5);
    }
  } else c = doorWall(h.xy, a, r.z > 0. ? uDoor : 0., p, r);
  if(uLampOn > 0.){ vec3 l = uLamp - p; float b = dot(l, r); if(b > 0.){ float d = length(l - r * b); c += uLampOn * vec3(1., .985, .95) * (box(d, .042, b * ap) * 30. + exp(-d * 22.) * .16); } }
  return c;
}
float fres(float nv, float f0){ float k = 1. - nv, k2 = k * k; return f0 + (1. - f0) * k2 * k2 * k; }
vec3 tone(vec3 v){                                          // AgX (Troy Sobotka), minimal fit by Benjamin Wrensch, with a firmer contrast look
  v *= uExpo;
  v = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * v;
  v = (clamp(log2(max(v, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 x2 = v * v, x4 = x2 * x2;
  v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + .4298 * x2 + .1191 * v - .00232;
  float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v, 0.), vec3(1.28)); v = l + (v - l) * 1.0 + (v - dot(v, vec3(.2126, .7152, .0722))) * .22 + (dot(v, vec3(.2126, .7152, .0722)) - l) * .0;
  v = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * v;
  return v;
}
vec3 glare(vec3 c, vec3 p){ return uDoor > 0. ? mix(c, vec3(.86, .93, 1.) * 2.3, smoothstep(10., 34., p.z) * .8) + vec3(.8, .9, 1.) * .05 * smoothstep(5., 11., p.z) : c; }
vec3 outc(vec3 c, vec2 fc){ return tone(c) + (hash(fc + fract(uTime) * 61.) - .5) / 170.; }
`;

// ------------------------------------------------------------------ car vertex stage, shared
export const CAR_VS = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aAm; layout(location=2) in vec2 aNrm;
uniform mat4 uVP; uniform float uCarZ, uFlip; uniform mat3 uR; uniform vec3 uT;
centroid out vec3 vP, vO, vN; centroid out float vAo; flat out float vM;
void main(){
  vec3 n = vec3(aNrm, 1. - abs(aNrm.x) - abs(aNrm.y)); if(n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.);
  vO = uR * (aPos * 2.6) + uT; vN = uR * n; vP = vO + vec3(0, 0, uCarZ); vAo = aAm.x; vM = aAm.y * 255.;
  gl_Position = uVP * vec4(vP * vec3(1, uFlip, 1), 1);
}`;

// surface state shared by paint, glass and wheels: where the grime, foam and water are
const SURFACE = `
uniform sampler2D uMask, uFinger; uniform float uDirt, uWashZ, uFoam;
struct Proj { vec2 uv, gx, gy; vec3 T, B; vec2 at; int k; };
Proj project3(vec3 p, vec3 n){
  Proj q; vec3 a = abs(n), dx = dFdx(p), dy = dFdy(p);
  if(a.y > max(a.x, a.z) * .92){ q.uv = p.xz; q.gx = dx.xz; q.gy = dy.xz; q.T = vec3(1,0,0); q.B = vec3(0,0,1); q.k = 2; q.at = vec2((p.z + 2.6) / 5.2, (2. + (p.x + 1.3) / 2.6) * .25); }
  else if(a.x > a.z){ q.uv = p.zy; q.gx = dx.zy; q.gy = dy.zy; q.T = vec3(0,0,1); q.B = vec3(0,1,0); q.k = n.x > 0. ? 0 : 1; q.at = vec2((p.z + 2.6) / 5.2, (float(q.k) + clamp(p.y / 1.3, .004, .996)) * .25); }
  else { q.uv = p.xy; q.gx = dx.xy; q.gy = dy.xy; q.T = vec3(1,0,0); q.B = vec3(0,1,0); q.k = 3; q.at = vec2((p.x + 1.3) / 2.6 * .5 + (n.z > 0. ? 0. : .5), (3. + clamp(p.y / 1.3, .004, .996)) * .25); }
  q.T = normalize(q.T - n * dot(q.T, n)); q.B = normalize(q.B - n * dot(q.B, n)); return q;
}
vec4 nz(Proj q, float s, vec2 o){ return textureGrad(uNoise, q.uv * s + o, q.gx * s, q.gy * s); }
vec4 nz2(Proj q, vec2 s, vec2 o){ return textureGrad(uNoise, q.uv * s + o, q.gx * s, q.gy * s); }
// road film, salt and wheel throw. A Winnipeg winter, roughly.
float grime(vec3 p, vec3 n, Proj q, vec4 n1, vec4 n2){
  float side = smoothstep(.72, .30, abs(n.y)), low = smoothstep(1.02, .20, p.y + (n1.r - .5) * .55);
  float w1 = smoothstep(1.25, .25, length((p.zy - vec2(.78, .30)) * vec2(.85, 1.2))), w2 = smoothstep(1.2, .2, length((p.zy - vec2(-1.85, .32)) * vec2(.9, 1.15)));
  float d = .30 + .62 * low + .50 * max(w1, w2) * side + .16 * smoothstep(.5, -1.8, p.z);
  float run = nz2(q, vec2(3.1, .22), vec2(.2, .1)).g, run2 = nz2(q, vec2(7.7, .35), vec2(.7, .3)).r;
  d -= side * (smoothstep(.50, .66, run) * .34 + smoothstep(.52, .7, run2) * .16) * smoothstep(.25, .7, p.y);
  d -= (1. - side) * smoothstep(.50, .72, nz(q, 2.6, vec2(.31)).g) * .20;
  return clamp(d * (.66 + .62 * n2.g), 0., 1.);
}
// returns x = grime left, y = foam, z = freshly wet
vec3 washState(vec3 p, vec4 n1, vec4 n2, vec4 m){
  float s = p.z + .42 * (p.y - .55) + (n1.r - .5) * .42 + (n2.g - .5) * .12, e = s - uWashZ;
  float clean = smoothstep(-.02, .10, e), foam = smoothstep(-.62, -.42, e) * (1. - smoothstep(.02, .16, e)) * uFoam;
  return vec3(1. - max(clean, m.r), foam * (1. - m.r), max(clean * smoothstep(1.6, .1, e), m.r));
}
float finger(vec3 p, vec3 n, vec4 n2){                     // two words, written with one finger on the door
  if(n.x < .35) return 0.; vec2 u = vec2((.56 - p.z) / 1.22, (p.y - .40) / .40); if(u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return 0.;
  return texture(uFinger, u).r;
}
vec3 DIRT(float n){ return mix(vec3(.30, .265, .215), vec3(.56, .52, .455), n); }
`;

// ------------------------------------------------------------------ paint
export const PAINT_FS = HEAD + `#define PAINT\n` + ROOM + SURFACE + `
centroid in vec3 vP, vO, vN; centroid in float vAo; flat in float vM; out vec4 o;
uniform sampler2D uScrA, uScrB, uScrC, uDrops;
uniform vec3 uColA, uColB; uniform vec4 uFinA, uFinB;      // finish = (clear coat blur, base roughness, metal, clear coat weight)
uniform float uWrapZ, uSwirl, uPolZ, uCoat, uBeads, uFilmZ, uFilmOn, uCheap, uHaze, uFilmTint; uniform vec4 uCut[24]; uniform int uCuts;
vec3 slope(vec3 p, vec3 L, vec3 V, vec3 N){ vec3 H = normalize(normalize(L - p) + V); return H - N * dot(N, H); }
// scratches are stored in twelve direction bins. A groove only flashes when it lies across the light, which is why swirls draw circles.
float glint(vec4 a, vec4 b, vec4 c, vec2 s){
  float m = length(s) + 1e-5; float th = atan(s.y, s.x) + 1.5708; vec4 k0 = vec4(0, 1, 2, 3) * .2618 + .1309;
  vec4 wa = cos(th - k0), wb = cos(th - k0 - 1.0472), wc = cos(th - k0 - 2.0944);
  wa = exp((wa * wa - 1.) * 62.); wb = exp((wb * wb - 1.) * 62.); wc = exp((wc * wc - 1.) * 62.);
  return (dot(a, wa) + dot(b, wb) + dot(c, wc)) * exp(-m * m * 11.) * smoothstep(.002, .02, m);
}
void main(){
  vec3 N = normalize(vN), V = normalize(uCam - vP); if(dot(N, V) < 0.) N = -N * 1.; float nv = max(dot(N, V), .02);
  vec3 nf = normalize(vN);
  vec3 Rg = reflect(-V, N); float pix = max(length(dFdx(Rg)), length(dFdy(Rg))) * .75 + uPix;
  if(uCheap > .5){                                         // the copy seen in the wet floor
    float f = fres(nv, .04); vec3 c = env(vP, Rg, .012, pix) * f + irr(vP, N) * mix(uColA, uColB, step(uWrapZ, vO.z)) * .28 * vAo;
    o = vec4(c, 1); return; }
  Proj q = project3(vO, nf); vec4 n1 = nz(q, .34, vec2(0)), n2 = nz(q, 1.7, vec2(.37)), m = texture(uMask, q.at);
  vec3 ws = washState(vO, n1, n2, m);
  float d = uDirt > 0. ? grime(vO, nf, q, n1, n2) * uDirt * ws.x : 0.;
  float fg = uDirt > 0. ? finger(vO, nf, n2) : 0.; float ridge = smoothstep(.10, .34, fg) * (1. - smoothstep(.36, .62, fg)); d *= 1. - .90 * smoothstep(.34, .62, fg); d = min(1., d * (1. + ridge * .5));

  // --- what colour is this panel right now
  float wr = smoothstep(-.015, .015, vO.z - uWrapZ + (n1.r - .5) * .05); vec3 base = mix(uColA, uColB, wr); vec4 fin = mix(uFinA, uFinB, wr);
  float edge = exp(-pow((vO.z - uWrapZ + (n1.r - .5) * .05) / .035, 2.));

  // --- surface detail in the clear coat
  vec3 Nc = N; float peel = (n2.a - .5) * .0016; Nc = normalize(Nc + q.T * peel + q.B * (n1.a - .5) * .0016);
  float cone = fin.x + uHaze, coatW = fin.w;
  float pol = max(smoothstep(-.06, .06, vO.z - uPolZ + (n1.r - .5) * .1), m.g), sw = uSwirl * (1. - pol); cone += sw * .030;
  float drop = 0.; vec3 dropN = Nc;
  if(uBeads > 0.){
    vec2 du = q.uv * 1.75; vec4 b1 = textureGrad(uDrops, du, q.gx * 1.75, q.gy * 1.75), b2 = textureGrad(uDrops, du * 2.4 + .41, q.gx * 4.2, q.gy * 4.2);
    float k1 = step(1. - uBeads, b1.a) * smoothstep(.02, .22, b1.b), k2 = step(1. - uBeads * 1.1, b2.a) * smoothstep(.02, .22, b2.b) * (1. - k1);
    drop = max(k1, k2); vec2 g = (k1 > 0. ? b1.rg : b2.rg) * 2. - 1.; dropN = normalize(Nc + (q.T * g.x + q.B * g.y) * 1.15 * drop); }
  float film = 0., fe = 0., soap = 0.;
  if(uFilmOn > 0.){
    float cov = vM / 255., e = uFilmZ - vO.z + (n1.r - .5) * .16; film = cov * smoothstep(-.02, .02, -e) * uFilmOn;
    float band = cov * smoothstep(.0, .02, -e) * smoothstep(.34, .05, -e); fe = cov * exp(-pow(e / .012, 2.));
    float cells = nz2(q, vec2(6.5, 3.1), vec2(.1, uTime * .03)).g, fine = nz(q, 15., vec2(.2)).r;
    soap = band * clamp(smoothstep(.44, .56, cells) * .85 + smoothstep(.50, .60, fine) * .55 * smoothstep(.36, .5, cells), 0., 1.); }

  vec3 Nr = drop > 0. ? dropN : Nc, R = reflect(-V, Nr); float f = fres(max(dot(Nr, V), .02), .04) * coatW;
  float px = drop > 0. ? pix + .05 : pix;
  vec3 E = irr(vP, N), clear = env(vP, R, cone, px);
  if(sw > .01) clear = mix(clear, env(vP, R, .16, px), sw * .42);
  if(uSignI > 0.){ float cl = .655 + (.72 - vO.z) * .040, keep = mix(1., .16, max(smoothstep(cl, cl + .015, vO.y), max(smoothstep(.49, .46, vO.y), smoothstep(-.52, -.66, vO.z)))) * smoothstep(1.16, .95, vO.z);
    clear += signPlane(vP, R, cone * 1.6 + px * .45 + sw * .11) * (1. - sw * .35) * keep; }
  vec3 spec = clear * f * mix(1., vAo, .75) * mix(1., .35, smoothstep(.25, 1.1, pix));

  // --- the colour coat under it: soft metallic lobe plus diffuse
  vec3 c2 = env(vP, reflect(-V, N), fin.y * .62, pix); float fl = textureGrad(uNoise, q.uv * 23., q.gx * 23., q.gy * 23.).a;
  vec3 body = base * (c2 * mix(.05, .62, fin.z) * (.8 + .4 * smoothstep(.62, .78, fl) * fin.z) + E * mix(.30, .13, fin.z)) * vAo;
  vec3 c = body * (1. - f) + spec;

  if(drop > 0.){ float rim = 1. - max(dot(dropN, V), 0.); c = mix(c, c * .55, smoothstep(.15, .6, rim) * .8) + E * .05 * pow(sat(dot(dropN, normalize(vec3(-.6, -.45, .3)))), 3.); }
  if(sw > .01){
    vec2 su = q.uv * 2.9, gx = q.gx * 2.9, gy = q.gy * 2.9; vec4 a = textureGrad(uScrA, su, gx, gy), b = textureGrad(uScrB, su, gx, gy), e = textureGrad(uScrC, su, gx, gy);
    vec3 s1 = slope(vP, vec3(BMIN.x, HC.y, HC.x), V, N); float hx = (uHex[0] + uHex[1] + uHex[2] + uHex[3] + uHex[4]) * .2;
    vec3 gl = LED * glint(a, b, e, vec2(dot(s1, q.T), dot(s1, q.B))) * hx * 2.2;
    if(uLampOn > 0.){ vec3 s2 = slope(vP, uLamp, V, N); float ld = length(uLamp - vP); gl += vec3(1., .98, .94) * uLampOn * glint(a, b, e, vec2(dot(s2, q.T), dot(s2, q.B))) * 5.2 / (.30 + ld * ld); }
    c += gl * sw * vAo; }
  if(uFilmOn > 0.){
    c = mix(c, vec3(.72, .80, .84) * (E * .42 + .012) + env(vP, normalize(R + (n2.rgb - .5) * .5), .12, pix) * .12, soap * .88) + LED * fe * (.55 + E * .5);
    c += film * vec3(.05, .42, .42) * (.0017 + .05 * pow(1. - nv, 4.)) * uFilmTint;
    float sc = 0.; for(int i = 0; i + 1 < uCuts; i++){ vec4 k = uCut[i], j = uCut[i + 1]; if(k.w > 0. && j.w > 0.){ vec3 ab = j.xyz - k.xyz, ap = vO - k.xyz; float h = sat(dot(ap, ab) / max(dot(ab, ab), 1e-6)); vec3 dv = ap - ab * h; float off = dot(dv, nf); dv -= nf * off;   // the touch shell sits a few mm off the paint
      float ds = length(dv), w = .0011 + .5 * length(fwidth(vO)); sc = max(sc, step(abs(off), .05) * (exp(-ds * ds / (w * w)) * .8 + exp(-ds * ds * 9000.) * .04) * j.w); } } c += film * LED * sc; }
  c += edge * step(.001, abs(uWrapZ) - 3. < 0. ? 1. : 0.) * (LED * .10 + clear * .05);

  // --- water, foam and grime sit on top
  if(uDirt > 0.){
    float wet = ws.z * uDirt * smoothstep(.0, .3, uFoam + m.r) * .6;
    vec3 dl = E * .34 * mix(.55, 1., vAo); float th = smoothstep(.04, .62, d);
    vec3 dc = DIRT(n2.r * .6 + n1.g * .4) * (.72 + .5 * nz(q, 9., vec2(.6)).b) * dl;
    c = mix(c * (1. - .75 * sat(d * 2.2)), dc, th);
    if(ws.y > 0.){ vec4 fb = nz(q, 6.5, vec2(0, uTime * .03)), fc2 = nz(q, 2.4, vec2(0, uTime * .06)); float t = ws.y * smoothstep(.30, .52, fc2.r * .6 + fb.g * .4 + ws.y * .22);
      c = mix(c, vec3(.86, .90, .93) * E * (.30 + .16 * fb.b) * mix(.6, 1., vAo), t * .94); } }
  o = vec4(outc(glare(c, vP), gl_FragCoord.xy), 1);
}`;

// ------------------------------------------------------------------ glass
export const GLASS_FS = HEAD + ROOM + SURFACE + `
centroid in vec3 vP, vO, vN; centroid in float vAo; flat in float vM; out vec4 o;
uniform float uVlt, uCheap, uBand, uTintZ, uChame; 
float wiped(vec2 q){ float a = length(q - vec2(.50, 1.50)), b = length(q - vec2(-.22, 1.56)); return max(smoothstep(1.02, .995, a) * smoothstep(.14, .18, a) * step(q.x - .86, 0.), smoothstep(.93, .905, b) * smoothstep(.14, .18, b)); }
void main(){
  vec3 nf = normalize(vN), N = nf, V = normalize(uCam - vP); if(dot(N, V) < 0.) N = -N; float nv = max(dot(N, V), .02);
  vec3 R = reflect(-V, N); float pix = max(length(dFdx(R)), length(dFdy(R))) * .75 + uPix;
  if(uCheap > .5){ o = vec4(env(vP, R, .01, pix) * fres(nv, .045), 1); return; }
  Proj q = project3(vO, nf); vec4 n1 = nz(q, .34, vec2(0)), n2 = nz(q, 1.7, vec2(.37)), m = texture(uMask, q.at); vec3 ws = washState(vO, n1, n2, m);
  float d = uDirt > 0. ? grime(vO, nf, q, n1, n2) * uDirt * ws.x * .86 : 0.; if(vM < 1.5) d *= 1. - .93 * wiped(vO.xz) * step(vO.z, 1.56);
  vec3 refl = env(vP, R, .0015 + d * .05, pix) * fres(nv, .05) * (1. - .85 * sat(d * 1.8));
  float on = smoothstep(-.03, .03, vO.z - uTintZ + (n1.r - .5) * .06), vlt = mix(.88, uVlt, on);
  if(vM < 1.5 && uBand > 0.){ vlt = mix(vlt, .22, uBand * smoothstep(.205, .195, vO.z)); }
  vec3 tr = vec3(vlt); vec3 c = refl; float a = 1. - vlt * (1. - fres(nv, .05));
  c += LED * exp(-pow((vO.z - uTintZ + (n1.r - .5) * .06) / .012, 2.)) * step(.02, 1. - uVlt) * .10;
  vec3 E = irr(vP, N); float th = smoothstep(.05, .66, d); vec3 dc = DIRT(n2.r * .6 + n1.g * .4) * E * .30;
  c = mix(c, dc, th); a = mix(a, 1., th * .96);
  if(ws.y > 0.){ float t = ws.y * smoothstep(.34, .56, nz(q, 2.4, vec2(0, uTime * .06)).r * .6 + n2.g * .4 + ws.y * .2); c = mix(c, vec3(.86, .9, .93) * E * .36, t * .9); a = mix(a, 1., t * .9); }
  o = vec4(outc(glare(c, vP), gl_FragCoord.xy), sat(a));
}`;

// ------------------------------------------------------------------ trim, cabin, wheels, lamps
export const MISC_FS = HEAD + ROOM + SURFACE + `
centroid in vec3 vP, vO, vN; centroid in float vAo; flat in float vM; out vec4 o;
uniform float uCheap, uCabin, uKind, uHead, uTail; uniform vec3 uTrimC;
void main(){
  vec3 nf = normalize(vN), N = nf, V = normalize(uCam - vP); if(dot(N, V) < 0.) N = -N; float nv = max(dot(N, V), .02); int k = int(vM + .5);
  if(uKind > .5){ vec3 e = k == 1 ? vec3(.82, .92, 1.) * (.05 + 16. * uHead) : k == 2 ? vec3(1., .035, .02) * (.06 + 5. * uTail) : vec3(1., .36, .04) * (.05 + 1. * uTail); o = uCheap > .5 ? vec4(e, 1) : vec4(outc(e + env(vP, reflect(-V, N), .01, uPix) * fres(nv, .05), gl_FragCoord.xy), 1); return; }
  vec3 alb = vec3(.016, .016, .018); float ro = .30, me = 0., f0 = .04;
  if(k == 1) alb = vec3(.030, .031, .034); else if(k == 2) alb = vec3(.060, .062, .067); else if(k == 3) alb = vec3(.16, .165, .175);
  else if(k == 4){ alb = vec3(.017); ro = .42; } else if(k == 5){ alb = vec3(.013); ro = .5; } else if(k == 6){ alb = uTrimC; ro = .10; me = 1.; } else if(k == 7){ alb = vec3(.035); ro = .14; me = .6; }
  else if(k == 8){ alb = vec3(.30); ro = .20; me = 1.; } else if(k == 9){ alb = vec3(.8); ro = .0; me = 1.; } else if(k == 10){ alb = vec3(.02); ro = .05; } else if(k == 11){ alb = vec3(.02, .42, .42); ro = .12; }
  bool cabin = k == 1 || k == 2 || k == 3 || k == 10; vec3 E = irr(vP, N), R = reflect(-V, N); float pix = max(length(dFdx(R)), length(dFdy(R))) + uPix;
  vec3 F = mix(vec3(f0), alb, me); F += (1. - F) * pow(1. - nv, 5.) * (1. - ro);
  vec3 c = alb * (1. - me) * E * .32 * vAo + env(vP, R, ro * .7, pix) * F * vAo * (cabin ? .5 : 1.);
  if(cabin || (vO.y > .5 && abs(vO.x) < .8 && k == 0)) c *= uCabin;
  if(k == 10) c += vec3(.25, .8, .85) * .006 * uCabin;
  if(uCheap > .5){ o = vec4(c, 1); return; }
  if(uDirt > 0. && !cabin){ Proj q = project3(vO, nf); vec4 n1 = nz(q, .34, vec2(0)), n2 = nz(q, 1.7, vec2(.37)); vec3 ws = washState(vO, n1, n2, vec4(0)); float out1 = smoothstep(.55, .9, abs(vO.x));
    float d = sat((.55 + .6 * n2.g) * uDirt) * ws.x * out1 * (k == 5 ? .55 : .9); c = mix(c, DIRT(n2.r) * .9 * E * .32 * mix(.35, 1., vAo), smoothstep(.05, .75, d)); }
  o = vec4(outc(glare(c, vP), gl_FragCoord.xy), 1);
}`;

// ------------------------------------------------------------------ the bay
export const ROOM_VS = HEAD + `layout(location=0) in vec3 aPos; uniform mat4 uVP; out vec3 vP; void main(){ vP = aPos; gl_Position = uVP * vec4(aPos, 1); }`;
export const ROOM_FS = HEAD + ROOM + `
in vec3 vP; out vec4 o; uniform sampler2D uMirror; uniform vec2 uRes; uniform float uWetFloor, uSteam;
vec3 blockWall(vec2 q){
  vec2 b = q / vec2(.40, .20); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b), id = floor(b), e = min(f, 1. - f) * vec2(.40, .20); float px = length(fwidth(q));
  float m = min(e.x, e.y), jt = smoothstep(.002 - px * .3, .010 + px, m); vec2 dir = e.x < e.y ? vec2(sign(f.x - .5), 0.) : vec2(0., sign(f.y - .5));
  vec4 n = texture(uNoise, q * .9), n2 = texture(uNoise, q * 3.7 + .3); vec2 g = vec2(n2.r - texture(uNoise, q * 3.7 + .3 + vec2(.012, 0)).r, n2.r - texture(uNoise, q * 3.7 + .3 + vec2(0, .012)).r) * 5.;
  vec2 t = dir * (1. - jt) * .9 + g * .55;
  vec4 A; float B; hexDist(q, A, B); float d0 = min(min(A.x, A.y), min(min(A.z, A.w), B)); vec4 A1, A2; float B1, B2; hexDist(q + vec2(.05, 0), A1, B1); hexDist(q + vec2(0, .05), A2, B2);
  vec2 L = -vec2(min(min(A1.x, A1.y), min(min(A1.z, A1.w), B1)) - d0, min(min(A2.x, A2.y), min(min(A2.z, A2.w), B2)) - d0) / .05;
  float e1 = hexWash(q) * 1.15 * max(.0, .62 + dot(t, L) * 1.4), e2 = .30 * uStrip * (.7 + t.y * .9) + .08 * uAmb;
  vec3 alb = vec3(.052, .055, .061) * (.82 + .36 * hash(id)) * (.72 + .56 * n.g) * mix(.45, 1., jt) * mix(.72, 1., smoothstep(.0, .5, q.y + n.r * .3));
  vec2 l = hexLight(q, px * .6); return alb * (LED * e1 + WARM * e2 + vec3(.8, .9, 1.) * uDoor * .5 * smoothstep(-2., 9., q.x)) + LED * (l.x * 34. + l.y * .16);
}
void main(){
  vec3 V = normalize(uCam - vP), c; float px = length(fwidth(vP)); 
  if(vP.y < .0005 && vP.z > BMAX.z){
    vec3 sh = texture(uShadow, vec2((vP.x + 4.) / 8., (vP.z - uCarZ + 4.24) / 8.)).rgb; sh *= sh; c = outside(uCam, -V) * mix(.36, 1., sh.b);
    float tk = smoothstep(.17, .10, abs(abs(vP.x - .0) - .98)); c *= 1. - .22 * tk * smoothstep(9., 9.6, vP.z) * step(vP.z, uCarZ + .6);
  }
  else if(vP.y < .0005){
    vec2 q = vP.xz; vec4 n1 = texture(uNoise, q * .085), n2 = texture(uNoise, q * .41 + .2), n3 = texture(uNoise, q * 2.3), n4 = texture(uNoise, q * 9.);
    float st = smoothstep(.40, .62, n1.r * .62 + n2.r * .38), pud = smoothstep(.50 + uWetFloor * .10, .43 + uWetFloor * .10, n1.r * .55 + n2.g * .45);
    vec3 alb = mix(vec3(.060, .050, .038), vec3(.165, .136, .099), st) * (.74 + .52 * n3.g) * (.86 + .28 * n4.a) * mix(1., .46, pud);
    vec2 jn = abs(fract(q / vec2(3.1, 3.4) + vec2(.37, .22)) - .5) * vec2(3.1, 3.4); float jl = min(1.55 - jn.x, 1.7 - jn.y); alb *= mix(.4, 1., smoothstep(.004, .014 + px, jl));
    float ro = mix(.23, .010, pud); vec3 N = normalize(vec3((n3.r - .5) * mix(.10, .010, pud), 1., (n2.g - .5) * mix(.10, .010, pud)));
    vec3 sh = texture(uShadow, vec2((q.x + 4.) / 8., (q.y - uCarZ + 4.24) / 8.)).rgb; sh *= sh;
    vec3 E = irr(vP, vec3(0, 1, 0)); float hx = (uHex[0] + uHex[1] + uHex[2] + uHex[3] + uHex[4]) * .2; float sw = mix(sh.g, sh.r, hx / (hx + uStrip * .9 + .05)); E *= sw * mix(1., sh.b, .65);
    vec3 R = reflect(-V, N); float nv = max(V.y, .02), F = fres(nv, .025) * mix(.55, 1., pud);
    vec3 e = env(vP, R, ro, px * .35 / max(length(uCam - vP), 1.)); vec4 mr = textureLod(uMirror, (gl_FragCoord.xy + N.xz * vec2(90., 60.) * (uRes.y / 900.)) / uRes, mix(3.6, .6, pud)); 
    vec3 rf = e * (1. - mr.a) + mr.rgb; c = alb * E * .34 + rf * F * mix(.6, 1., pud);
  }
  else if(vP.x < BMIN.x + .001) c = blockWall(vP.zy);
  else if(vP.x > BMAX.x - .001) c = nearWall(vP.zy, px);
  else if(vP.y > BMAX.y - .001) c = ceiling(vP.xz, px);
  else { if(vP.z > 0. && uDoor > 0. && abs(vP.x - .6) < 2.15 && vP.y < uDoor * 3.35) discard; c = doorWall(vP.xy, px, 0., uCam, -V); }
  float dist = length(uCam - vP); c += LED * uSteam * .012 * dist * (uHex[0] + uHex[1] + uHex[2] + uHex[3] + uHex[4]) * .2;
  o = vec4(outc(c, gl_FragCoord.xy), 1);
}`;

export const SKY_VS = HEAD + `out vec2 vU; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vU = p * 2. - 1.; gl_Position = vec4(vU, .99999, 1); }`;
export const SKY_FS = HEAD + ROOM + `in vec2 vU; uniform mat4 uIVP; out vec4 o; void main(){ vec4 a = uIVP * vec4(vU, 1, 1); o = vec4(outc(outside(uCam, normalize(a.xyz / a.w - uCam)), gl_FragCoord.xy), 1); }`;

// ------------------------------------------------------------------ spray, mist, gravel, snow
export const PART_VS = HEAD + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform mat4 uVP; uniform float uTime, uPx; out float vL; flat out float vT; out vec3 vP;
void main(){
  float t = uTime - aA.w, ty = floor(aB.w), life = ty == 0. ? 1.5 : ty == 1. ? .62 : 1.1; vec3 p = aA.xyz, v = aB.xyz; float sz = fract(aB.w); vT = ty;
  if(ty == 0.){ p += v * (1. - exp(-t * 2.6)) / 2.6 + vec3(0, -.12 * t * t, 0); sz = mix(.07, .42, sz) * (1. + t * 1.9); }
  else if(ty == 1.){ p += v * t + vec3(0, -4.9 * t * t, 0); sz = mix(.006, .016, sz); }
  else { float hit = .34; vec3 q = p + v * min(t, hit); if(t > hit){ float u = t - hit; q += vec3(v.x * .18 + (sz - .5) * 1.4, .9 + sz * 1.4, -v.z * .10) * u + vec3(0, -4.9 * u * u, 0); } p = q; p.y = max(p.y, .012); sz = mix(.012, .030, sz); }
  vL = t / life; vP = p; gl_Position = uVP * vec4(p, 1); gl_PointSize = t < 0. || t > life ? 0. : max(sz * uPx / gl_Position.w, ty == 0. ? 1. : 1.6); if(t < 0. || t > life) gl_Position = vec4(2, 2, 2, 1);
}`;
export const PART_FS = HEAD + ROOM + `in float vL; flat in float vT; in vec3 vP; out vec4 o;
void main(){ vec2 u = gl_PointCoord * 2. - 1.; float r = dot(u, u); if(r > 1.) discard; vec3 E = irr(vP, vec3(-.5, .7, .4));
  if(vT == 0.){ float a = (1. - r) * (1. - r) * smoothstep(0., .12, vL) * pow(1. - vL, 1.6) * .10; o = vec4(tone(E * 1.1) * a, a * .35); }
  else if(vT == 1.){ float a = (1. - r) * (1. - vL) * .8; o = vec4(tone(E * 1.6 + .03) * a, 0); }
  else { float a = smoothstep(1., .7, r) * smoothstep(1., .85, vL); o = vec4(tone(vec3(.23, .2, .165) * E * (.5 - u.y * .4)) * a, a); } }`;

// ------------------------------------------------------------------ one-off texture generators
export const QUAD_VS = HEAD + `out vec2 vU; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vU = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
export const NOISE_FS = HEAD + `in vec2 vU; out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(mod(i, per)), h(mod(i + vec2(1, 0), per)), f.x), mix(h(mod(i + vec2(0, 1), per)), h(mod(i + 1., per)), f.x), f.y); }
float fbm(vec2 u, float per, float s){ float a = .5, r = 0., n = 0.; for(int i = 0; i < 6; i++){ r += a * vn(u * per + s * 17., per); n += a; a *= .54; per *= 2.; } return r / n; }
float cell(vec2 u, float per){ vec2 p = u * per, i = floor(p), f = fract(p); float d = 9.; for(int y = -1; y < 2; y++) for(int x = -1; x < 2; x++){ vec2 g = vec2(x, y), c = mod(i + g, per); d = min(d, length(g + vec2(h(c), h(c + 41.)) - f) / (.4 + .9 * h(c + 9.))); } return smoothstep(.5, .05, d); }
void main(){ o = vec4(fbm(vU, 4., 1.), fbm(vU, 14., 3.), cell(vU, 46.), fbm(vU, 64., 7.)); }`;
export const LINE_VS = HEAD + `layout(location=0) in vec4 aP; out float vS; out float vA; void main(){ vS = aP.z; vA = aP.w; gl_Position = vec4(aP.xy * 2. - 1., 0, 1); }`;
export const LINE_FS = HEAD + `in float vS, vA; out vec4 o; void main(){ o = vec4(vA * smoothstep(1., .25, abs(vS))); }`;
export const DROP_VS = HEAD + `layout(location=0) in vec4 aP; layout(location=1) in vec2 aQ; out vec2 vQ; flat out vec2 vI; void main(){ vQ = aP.zw; vI = aQ; gl_Position = vec4(aP.xy * 2. - 1., 0, 1); }`;
export const DROP_FS = HEAD + `in vec2 vQ; flat in vec2 vI; out vec4 o; void main(){ float w = 1. + .10 * sin(atan(vQ.y, vQ.x) * 3. + vI.x * 40.); vec2 q = vQ * w; float r = dot(q, q); if(r > 1.) discard; float z = sqrt(1. - r); o = vec4(q * (1.1 - .35 * z) * .5 + .5, z, vI.x); }`;
export const WARP_VS = HEAD + `layout(location=0) in vec4 aP; uniform vec2 uRow; out vec2 vU; void main(){ vU = aP.zw; gl_Position = vec4(aP.x, (uRow.x + (aP.y * .5 + .5)) / uRow.y * 2. - 1., 0, 1); }`;
export const WARP_FS = HEAD + `in vec2 vU; uniform sampler2D uTex; out vec4 o; void main(){ o = vec4(texture(uTex, vU).rrr, 1); }`;
export const STAMP_VS = HEAD + `layout(location=0) in vec2 aQ; uniform vec4 uS; uniform vec2 uC; out vec2 vQ; flat out vec4 vR; void main(){ vQ = aQ; vec2 p = uC + aQ * uS.xy; vR = vec4(0, uS.z * .25, 1, uS.z * .25 + .25); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
export const STAMP_FS = HEAD + `in vec2 vQ; flat in vec4 vR; uniform vec2 uAt; uniform float uStr; out vec4 o; void main(){ vec2 f = gl_FragCoord.xy / uAt; if(f.y < vR.y || f.y > vR.w) discard; float r = dot(vQ, vQ); if(r > 1.) discard; float a = smoothstep(1., .35, r) * uStr; o = vec4(a); }`;
