// Water on the real hood. Drops are drawn into a small height-and-slope map, then the photo is bent through it.
// Sizes and positions are in pixels of the photo (1080 x 1920), so beads shrink with distance the way the hood does.
const IW = 1080, IH = 1920, DOWN = [0.46, 0.888];                                              // which way is downhill on this hood
const PAINT = [[0, 246], [272, 236], [372, 296], [486, 372], [610, 446], [712, 512], [806, 590], [842, 634], [770, 630], [735, 668], [738, 800], [750, 880], [728, 985], [838, 1208], [872, 1276], [912, 1346], [944, 1350], [990, 1280], [1030, 1150], [1046, 1230], [1046, 1330], [1020, 1440], [960, 1600], [880, 1750], [780, 1920], [0, 1920]];
const far = (y) => 0.34 + 0.66 * Math.min(1, Math.max(0, (y - 240) / 1250));
const QUAD = `#version 300 es
in vec2 q; out vec2 uv; void main(){ uv=q; gl_Position=vec4(q*2.-1.,0,1); }`;
const DROP = `#version 300 es
in vec2 q; in vec4 d; in vec2 s; uniform vec4 view; out vec2 p;
void main(){ p=q*2.-1.; vec2 r=p*d.z*vec2(s.y,1./s.y); float c=cos(s.x),n=sin(s.x); r=mat2(c,n,-n,c)*r; vec2 v=((d.xy+r)-view.xy)/view.zw; gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0,1); }`;
const DROPF = `#version 300 es
precision highp float; in vec2 p; uniform float rub; out vec4 o;
void main(){ float d=length(p); if(d>1.) discard; if(rub>.5){ o=vec4(0,0,0,1.-smoothstep(.72,1.,d)); return; } float a=1.-d*d; a=a*a*(3.-2.*a); vec2 n=d>0.?p/d*min(1.,d/.8):vec2(0); o=vec4((n*.5+.5)*a,a,a); }`;
const COPYF = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; out vec4 o; void main(){ o=texture(t,uv); }`;
const LOOKF = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D photo,water; uniform vec4 view; uniform vec2 px; out vec4 o;
vec3 ph(vec2 i){ return texture(photo,clamp(i/vec2(${IW}.,${IH}.),0.,1.)).rgb; }
void main(){
  vec2 i=view.xy+vec2(uv.x,1.-uv.y)*view.zw; vec4 w=texture(water,uv); vec3 base=ph(i);
  float s=texture(water,uv+vec2(-.45,.9)*px*5.).a; base*=1.-.34*smoothstep(.2,.75,s);               // the bead's own shade on the paint
  float a=smoothstep(.34,.48,w.a); if(a<=0.){ o=vec4(base,1); return; }
  vec2 n=w.rg/max(w.a,1e-3)*2.-1.; float d=min(1.,length(n)); float z=sqrt(max(0.,1.-d*d)); vec3 N=vec3(n,z);
  vec3 lens=ph(i-n*(26.+120.*d*d)); float l=dot(N,normalize(vec3(-.42,-.72,.50)));                     // seen through a bead the world is upside down
  vec3 c=lens*(.80-.46*smoothstep(.0,1.,l))+vec3(.90,.95,1.)*pow(max(0.,-l*.5+.5),3.2)*.42;            // dark towards the light, bright where it leaves
  c*=mix(1.,.40,smoothstep(.80,1.,d)); c+=pow(max(0.,dot(reflect(-normalize(vec3(-.42,-.72,.50)),N),vec3(0,0,1))),46.)*1.1;
  o=vec4(mix(base,c,a),1);
}`;

export function createWater(box, { reduced }) {
  const img = box.querySelector("img"), cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return null;
  cv.setAttribute("aria-hidden", "true");
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, "q"); gl.bindAttribLocation(p, 1, "d"); gl.bindAttribLocation(p, 2, "s"); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  const drop = prog(DROP, DROPF), copy = prog(QUAD, COPYF), look = prog(QUAD, LOOKF), MAX = 700, data = new Float32Array(MAX * 6);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const inst = gl.createBuffer(), vd = gl.createVertexArray(); gl.bindVertexArray(vd); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(2, 1);
  const tex = (mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const photo = tex(true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  const layer = () => { const t = tex(false), f = gl.createFramebuffer(); return { t, f }; }, still = layer(), all = layer();

  // is this spot paint, or wall, ground and headlight?
  const m = document.createElement("canvas"); m.width = IW / 8; m.height = IH / 8; const g = m.getContext("2d", { willReadFrequently: true }); g.beginPath(); PAINT.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x / 8, y / 8)); g.fill(); const md = g.getImageData(0, 0, m.width, m.height).data;
  const paint = (x, y) => x >= 0 && y >= 0 && x < IW && y < IH && md[((y >> 3) * m.width + (x >> 3)) * 4 + 3] > 128;

  let W = 0, H = 0, MW = 0, MH = 0, view = [0, 0, 1, 1], beads = [], rubs = [], run = [], raf = 0, on = false, last = 0, seeded = false, wet = 0;
  const bind = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); };
  function size() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || (w === W && Math.abs(h - H) < 2)) return false; W = w; H = h; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const k = Math.max(w / IW, h / IH), [ox, oy] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100); view = [((IW * k - w) * ox) / k, ((IH * k - h) * oy) / k, w / k, h / k];
    const q = Math.min(1, 1100 / Math.max(cv.width, cv.height)); MW = Math.round(cv.width * q); MH = Math.round(cv.height * q);
    for (const l of [still, all]) { gl.bindTexture(gl.TEXTURE_2D, l.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, MW, MH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); bind(l.f, MW, MH); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, l.t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    return true;
  }
  const R = Math.random, bead = (x, y, r) => paint(x, y) && beads.push(x, y, r * far(y), 0, R() * 6.3, 1 + (R() - 0.5) * 0.12);
  const size1 = () => 5 + 11 * R() ** 2.6, spot = () => [view[0] + R() * view[2], view[1] + R() * view[3]];
  const runner = (x, y, r) => paint(x, y) && run.length < 26 && run.push({ x, y, r, v: 0, w: R() * 6.3, hold: R() * 0.5, left: 0 });
  function seed() { const n = Math.round((view[2] * view[3]) / 2100); for (let i = 0; i < n; i++) bead(...spot(), size1()); seeded = true; }
  function pour(x, y, n = 34) { for (let i = 0; i < n; i++) { const a = R() * 6.3, q = 130 * Math.sqrt(R()) * far(y); bead(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7, size1() * 1.15); } for (let i = 0; i < 3; i++) runner(x + (R() - 0.5) * 120 * far(y), y + (R() - 0.5) * 60 * far(y), 15 + R() * 8); wet = 1; wake(); }

  function step(dt) {
    if (R() < dt * 26) bead(...spot(), size1()); if (R() < dt * 0.95) { const [x, y] = spot(); runner(x, y, 13 + R() * 7); }
    for (const b of run) {
      const s = far(b.y); if (b.hold > 0) { b.hold -= dt; b.v *= 0.86; } else { b.v += ((70 + (b.r - 12) * 62) * s - b.v) * Math.min(1, dt * 3.2); if (R() < dt * 0.55) b.hold = 0.12 + R() * 0.5; }
      b.w += dt * 2.1; const wob = Math.sin(b.w) * 0.16, dx = DOWN[0] * Math.cos(wob) - DOWN[1] * Math.sin(wob), dy = DOWN[0] * Math.sin(wob) + DOWN[1] * Math.cos(wob), go = b.v * dt; b.x += dx * go; b.y += dy * go; b.a = Math.atan2(dy, dx) - Math.PI / 2; b.left += go;
      if (go > 0.05) rubs.push(b.x, b.y, b.r * s * 1.22, 0, 0, 1); b.r = Math.min(27, b.r + go * 0.0042); if (b.left > 26 * s && R() < 0.5) { b.left = 0; beads.push(b.x - dx * b.r * s * 1.9 + (R() - 0.5) * 5, b.y - dy * b.r * s * 1.9, (2.6 + R() * 3) * s, 0, 0, 1); b.r -= 0.12; }
    }
    run = run.filter((b) => paint(b.x, b.y) && b.y < view[1] + view[3] + 40);
  }
  function put(list, rub) { for (let i = 0; i < list.length; i += MAX * 6) { const n = Math.min(MAX * 6, list.length - i); data.set(list.slice(i, i + n)); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n); gl.uniform1f(drop.u.rub, rub); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / 6); } }
  function draw() {
    gl.useProgram(drop.p); gl.uniform4f(drop.u.view, ...view); gl.bindVertexArray(vd); gl.enable(gl.BLEND); bind(still.f, MW, MH);
    if (rubs.length) { gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); put(rubs, 1); rubs = []; } gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (beads.length) { put(beads, 0); beads = []; }
    gl.disable(gl.BLEND); bind(all.f, MW, MH); gl.useProgram(copy.p); gl.bindVertexArray(vq); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, still.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (run.length) { gl.enable(gl.BLEND); gl.useProgram(drop.p); gl.bindVertexArray(vd); put(run.flatMap((b) => [b.x, b.y, b.r * far(b.y) * 1.18, 0, b.a || 0, 0.9 - Math.min(0.14, b.v / 5200)]), 0); gl.disable(gl.BLEND); }
    bind(null, cv.width, cv.height); gl.useProgram(look.p); gl.bindVertexArray(vq); gl.uniform1i(look.u.photo, 0); gl.uniform1i(look.u.water, 1); gl.uniform4f(look.u.view, ...view); gl.uniform2f(look.u.px, 1 / W, 1 / H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, all.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, photo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function tick(t) { raf = 0; if (!on) return; const dt = Math.min(0.04, (t - (last || t)) / 1000); last = t; if (!reduced) step(dt); draw(); if (!reduced) raf = requestAnimationFrame(tick); }
  const wake = () => { if (!raf && on) { last = 0; raf = requestAnimationFrame(tick); } };
  const fit = () => { if (size()) { run = []; seed(); if (on) wake(); } };
  fit(); if (reduced) for (let i = 0; i < 200; i++) step(0.04); draw(); box.append(cv);
  new ResizeObserver(fit).observe(box); new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) wake(); }).observe(box);
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; cv.remove(); });
  const at = (e) => { const r = box.getBoundingClientRect(); return [view[0] + ((e.clientX - r.left) / r.width) * view[2], view[1] + ((e.clientY - r.top) / r.height) * view[3]]; }; let drag = null;
  box.addEventListener("pointerdown", (e) => { if (e.button) return; drag = at(e); pour(...drag); }); box.addEventListener("pointermove", (e) => { if (!drag) return; const p = at(e); if (Math.hypot(p[0] - drag[0], p[1] - drag[1]) > 90) { drag = p; pour(...p, 20); } }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(t, () => (drag = null));
  return { pour };
}
