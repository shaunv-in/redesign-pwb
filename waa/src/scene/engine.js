// The bay: one car, one light, one WebGL2 context. No library; the whole renderer is this file plus the shaders.
import { MeshoptDecoder } from "../meshopt_decoder.mjs";
import * as SH from "./shaders.js";
import { mat4, v3 } from "./math.js";
import SIGNS from "./sign.json";

const WX = -3.6, HC = [-0.35, 2.35], HEXT = [2.6, 1.95], S = 0.62, HH = (Math.sqrt(3) / 2) * S;
// z, y of each hexagon relative to the fixture centre, in reading order from the visitor's side
const CELLS = [[1.5 * S, HH], [1.5 * S, -HH], [0, 0], [-1.5 * S, HH], [-1.5 * S, -HH]];

export const defaults = () => ({
  cam: { p: [3.6, 1.2, 4.9], t: [-0.2, 0.8, 0.1], fov: 30, sx: 0, sy: 0 },
  hex: [1, 1, 1, 1, 1], strip: 0.45, door: 0, day: 1, amb: 1, win: 1.6, expo: 1.95,
  dirt: 0, washZ: 4, foam: 0, swirl: 0, polZ: 4, beads: 0, haze: 0,
  colA: [0.034, 0.039, 0.046], colB: [0.034, 0.039, 0.046], finA: [0.0016, 0.42, 0.8, 1], finB: [0.0016, 0.42, 0.8, 1], wrapZ: 9,
  filmZ: 4, film: 0, filmTint: 1, vlt: 0.88, vltFront: 0.88, band: 0, tintZ: 4, cabin: 1, head: 0, tail: 0,
  lamp: [0, 3, 3], lampOn: 0, sign: 0, signRow: 0, carZ: 0, spin: 0, steer: 0, wetFloor: 0.4, steam: 0, rim: [0.30, 0.31, 0.33], carOn: 1,
});

export async function createScene(canvas, { car: carUrl, shadow: shadowUrl, mobile = false, step = () => {} } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", desynchronized: false });
  if (!gl) return null;
  const [carBuf, shadowImg] = await Promise.all([loadCar(carUrl).then((r) => (step(1), r)), loadBitmap(shadowUrl)]);
  await MeshoptDecoder.ready;

  // ---- programs
  const compile = (vs, fs) => {
    const p = gl.createProgram(), src = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]];
    for (const [t, s] of src) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); p["_" + t] = sh; }
    gl.linkProgram(p); return p;
  };
  const finish = (p) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t) => gl.getShaderInfoLog(p["_" + t])).join("\n") + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const raw = { paint: compile(SH.CAR_VS, SH.PAINT_FS), glass: compile(SH.CAR_VS, SH.GLASS_FS), misc: compile(SH.CAR_VS, SH.MISC_FS), room: compile(SH.ROOM_VS, SH.ROOM_FS), part: compile(SH.PART_VS, SH.PART_FS),
    noise: compile(SH.QUAD_VS, SH.NOISE_FS), line: compile(SH.LINE_VS, SH.LINE_FS), drop: compile(SH.DROP_VS, SH.DROP_FS), stamp: compile(SH.STAMP_VS, SH.STAMP_FS), warp: compile(SH.WARP_VS, SH.WARP_FS), sky: compile(SH.SKY_VS, SH.SKY_FS) };
  const par = gl.getExtension("KHR_parallel_shader_compile");        // let the driver compile off the main thread when it can
  if (par) while (!Object.values(raw).every((p) => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 12));
  const P = Object.fromEntries(Object.entries(raw).map(([k, p]) => [k, finish(p)])); step(2);

  // ---- textures
  const tex = (w, h, ifmt, fmt, type, data, { mip = false, wrap = gl.REPEAT, aniso = 0 } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (data && data.width && !ArrayBuffer.isView(data)) gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, fmt, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (aniso && af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  };
  const af = gl.getExtension("EXT_texture_filter_anisotropic");
  const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  const C = gl.CLAMP_TO_EDGE;

  // distance field of the light: one channel per hexagon, half float so the tubes stay smooth up close
  const W = 208, H = 156, A = new Float32Array(W * H * 4), B = new Float32Array(W * H * 4);
  const segs = CELLS.map(([cz, cy]) => Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3, b = ((i + 1) * Math.PI) / 3; return [cz + S * Math.cos(a), cy + S * Math.sin(a), cz + S * Math.cos(b), cy + S * Math.sin(b)]; }));
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) {
    const z = ((i + 0.5) / W * 2 - 1) * HEXT[0], y = ((j + 0.5) / H * 2 - 1) * HEXT[1];
    for (let c = 0; c < 5; c++) {
      let m = 1e9; for (const [ax, ay, bx, by] of segs[c]) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((z - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), ex = z - ax - dx * t, ey = y - ay - dy * t; m = Math.min(m, ex * ex + ey * ey); }
      m = Math.sqrt(m); if (c < 4) A[k + c] = m; else B[k] = m;
    }
  }
  const sdfA = tex(W, H, gl.RGBA16F, gl.RGBA, gl.FLOAT, A, { wrap: C }), sdfB = tex(W, H, gl.RGBA16F, gl.RGBA, gl.FLOAT, B, { wrap: C });
  const shadow = tex(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, shadowImg, { wrap: C });

  const vaoEmpty = gl.createVertexArray();
  const bake = (size, draw, { mip = true, aniso = 8 } = {}) => { const t = tex(size, size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { mip, aniso }), f = fbo(t); gl.viewport(0, 0, size, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); draw(); gl.bindTexture(gl.TEXTURE_2D, t); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); return t; };
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  gl.disable(gl.DEPTH_TEST);
  const noise = bake(512, () => { gl.useProgram(P.noise.p); gl.bindVertexArray(vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3); });

  const tris = (data, sizes, prog, setup) => { const va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const st = sizes.reduce((a, b) => a + b) * 4; let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, st, o); o += s * 4; }); gl.useProgram(prog.p); setup && setup(); gl.drawArrays(gl.TRIANGLES, 0, (data.byteLength / st) | 0); gl.bindVertexArray(null); gl.deleteBuffer(vb); gl.deleteVertexArray(va); };
  // wash marks: fine arcs, sorted into twelve direction bins across three textures
  const SZ = mobile ? 512 : 1024, scr = [0, 1, 2].map((ti) => bake(SZ, () => {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let ch = 0; ch < 4; ch++) {
      const out = [], bin = ti * 4 + ch;
      for (let s = 0; s < 210; s++) {
        let x = rnd(), y = rnd(), th = ((bin + rnd()) * Math.PI) / 12; const len = 0.04 + 0.26 * rnd() ** 2, seg = 5, cur = (rnd() - 0.5) * 0.5, w = (0.55 + rnd() * rnd() * 1.9) / 1024, al = 0.2 + 0.8 * rnd() ** 2.4, pts = [];
        for (let i = 0; i <= seg; i++) { pts.push([x, y, th]); x += (Math.cos(th) * len) / seg; y += (Math.sin(th) * len) / seg; th += cur / seg; }
        for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) {
          if (!pts.some(([a, b]) => a + ox > -0.01 && a + ox < 1.01 && b + oy > -0.01 && b + oy < 1.01)) continue;
          for (let i = 0; i < seg; i++) { const [ax, ay, at] = pts[i], [bx, by, bt] = pts[i + 1], fa = al * Math.sin((Math.PI * (i + 0.15)) / (seg + 0.3)), fb = al * Math.sin((Math.PI * (i + 1.15)) / (seg + 0.3)); const a1 = [ax + ox - Math.sin(at) * w, ay + oy + Math.cos(at) * w, -1, fa], a2 = [ax + ox + Math.sin(at) * w, ay + oy - Math.cos(at) * w, 1, fa], b1 = [bx + ox - Math.sin(bt) * w, by + oy + Math.cos(bt) * w, -1, fb], b2 = [bx + ox + Math.sin(bt) * w, by + oy - Math.cos(bt) * w, 1, fb]; out.push(...a1, ...a2, ...b1, ...b1, ...a2, ...b2); }
        }
      }
      gl.colorMask(ch === 0, ch === 1, ch === 2, ch === 3); tris(new Float32Array(out), [4], P.line);
    }
    gl.colorMask(true, true, true, true); gl.disable(gl.BLEND);
  }));
  const drops = bake(mobile ? 512 : 1024, () => {
    const out = [], placed = [];
    for (let i = 0; i < 5200 && placed.length < 620; i++) { const r = (0.0035 + 0.017 * rnd() ** 2.6) * (i < 900 ? 1.2 : 0.75), x = rnd(), y = rnd(); if (placed.some(([a, b, c]) => { let dx = Math.abs(a - x), dy = Math.abs(b - y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); return dx * dx + dy * dy < (c + r + 0.0015) ** 2; })) continue; placed.push([x, y, r]);
      const id = 0.02 + 0.97 * rnd(), sx = 1 + rnd() * 0.12; for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) { const cx = x + ox, cy = y + oy; if (cx < -r || cx > 1 + r || cy < -r || cy > 1 + r) continue; const q = (a, b) => [cx + a * r * 1.1 * sx, cy + (b * r * 1.1) / sx, a * 1.1, b * 1.1, id, 0]; out.push(...q(-1, -1), ...q(1, -1), ...q(-1, 1), ...q(-1, 1), ...q(1, -1), ...q(1, 1)); } }
    tris(new Float32Array(out), [4, 2], P.drop);
  });
  const MASK = 1024, mask = tex(MASK, MASK, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { wrap: C }), maskF = fbo(mask);
  const quadVA = gl.createVertexArray(); { gl.bindVertexArray(quadVA); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
  const clearMask = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, maskF); gl.viewport(0, 0, MASK, MASK); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  clearMask();
  const canvasTex = (cv, opt) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = tex(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv, opt); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (opt.mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  const blank = document.createElement("canvas"); blank.width = blank.height = 4; { const g = blank.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 4, 4); }
  let finger = canvasTex(blank, { wrap: C }), sign = canvasTex(blank, { wrap: C, mip: true });

  // ---- car
  const car = decodeCar(carBuf), R = car.ranges;
  const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, car.vb, gl.STATIC_DRAW);
  const carVao = (first) => { const va = gl.createVertexArray(), o = first * 12; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, o); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 12, o + 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.SHORT, true, 12, o + 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); return va; };
  const carVA = carVao(0), wheelVA = carVao(R.wheel.vstart); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, car.ib, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const draw = (r) => gl.drawElements(gl.TRIANGLES, r.icount, gl.UNSIGNED_SHORT, r.istart * 2);

  // ---- room box (five faces are enough, the sixth is behind the visitor)
  const [x0, y0, z0, x1, y1, z1] = [-3.6, 0, -8, 6.2, 4.2, 9], roomVA = gl.createVertexArray(); gl.bindVertexArray(roomVA);
  { const q = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], v = new Float32Array([...q([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]), ...q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]), ...q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]), ...q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]), ...q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]), ...q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]), ...q([-24, 0, z1], [24, 0, z1], [24, 0, 38], [-24, 0, 38])]);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }

  // ---- particles: a ring buffer of births, everything after that is worked out in the vertex shader
  const NP = mobile ? 700 : 1600, pdata = new Float32Array(NP * 8).fill(-99), partVA = gl.createVertexArray(), pb = gl.createBuffer(); let pi = 0, pdirty = 0, plast = -99;
  gl.bindVertexArray(partVA); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pdata, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
  const emit = (p, v, type, size = Math.random()) => { const o = (pi++ % NP) * 8; pdata.set([p[0], p[1], p[2], time, v[0], v[1], v[2], type + Math.min(0.99, size)], o); pdirty = 1; plast = time; };

  // ---- the copy of the car that shows in the wet floor, rendered small
  const mir = { w: 0, h: 0, t: null, f: null, d: null };
  const sizeMirror = (w, h) => { if (mir.w === w && mir.h === h) return; if (mir.t) { gl.deleteTexture(mir.t); gl.deleteFramebuffer(mir.f); gl.deleteRenderbuffer(mir.d); } mir.w = w; mir.h = h; mir.t = tex(w, h, hdr ? gl.RGBA16F : gl.RGBA8, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null, { mip: true, wrap: C }); mir.f = fbo(mir.t); mir.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, mir.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mir.d); };
  const hdr = !!(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float")); gl.getExtension("OES_texture_float_linear");

  const st = defaults(); let time = 0, vp = null, ivp = null, eye = [0, 0, 0]; const cuts = [];
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const SG = SIGNS.door, SP = [SG.plane.x, SG.plane.cz, SG.plane.cy, 4], SZ2 = [SG.plane.hz, SG.plane.hy];

  const common = (pr, cheap) => {
    const u = pr.u; gl.useProgram(pr.p); const t = (n, i, tx) => { if (u[n] !== undefined) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(u[n], i); } };
    t("uSdfA", 0, sdfA); t("uSdfB", 1, sdfB); t("uNoise", 2, noise); t("uShadow", 3, shadow); t("uSign", 4, sign); t("uMask", 5, mask); t("uFinger", 6, finger); t("uScrA", 7, scr[0]); t("uScrB", 8, scr[1]); t("uScrC", 9, scr[2]); t("uDrops", 10, drops); if (!cheap) t("uMirror", 11, mir.t);
    const f = (n, v) => u[n] !== undefined && gl.uniform1f(u[n], v), v = (n, a) => u[n] !== undefined && gl[`uniform${a.length}fv`](u[n], a);
    if (u.uVP !== undefined) gl.uniformMatrix4fv(u.uVP, false, vp); v("uCam", cheap ? [eye[0], -eye[1], eye[2]] : eye); f("uTime", time % 1000); f("uPix", pixAng); f("uExpo", st.expo); if (u.uHex !== undefined) gl.uniform1fv(u.uHex, st.hex); f("uStrip", st.strip); f("uDoor", st.door); f("uCarZ", st.carZ); f("uAmb", st.amb); f("uWin", st.win); f("uDay", st.day);
    v("uLamp", st.lamp); f("uLampOn", st.lampOn); f("uSignI", st.sign); f("uSignRow", st.signRow); v("uSignP", SP); v("uSignH", SZ2);
    f("uDirt", st.dirt); f("uWashZ", st.washZ); f("uFoam", st.foam); f("uCheap", cheap ? 1 : 0); f("uFlip", cheap ? -1 : 1);
    if (u.uR !== undefined) { gl.uniformMatrix3fv(u.uR, false, I3); gl.uniform3f(u.uT, 0, 0, 0); } return { u, f, v };
  };
  const wheel = (u, key, right) => { const [x, y, z] = car.wheels[key], a = st.spin * (right ? -1 : 1), s = key.includes("Front") ? st.steer : 0, ca = Math.cos(a), sa = Math.sin(a), cs = Math.cos(s), ss = Math.sin(s), m = right ? -1 : 1;
    // columns of steer * mirror * spin
    gl.uniformMatrix3fv(u.uR, false, [m * cs, 0, -m * ss, sa * ss, ca, sa * cs, ca * ss, -sa, ca * cs]); gl.uniform3f(u.uT, x, y, z); draw(R.wheel); };
  const drawCar = (cheap) => {
    if (!st.carOn) return; gl.bindVertexArray(carVA);
    let c = common(P.paint, cheap); const g = c;
    g.f("uSwirl", st.swirl); g.f("uPolZ", st.polZ); g.f("uBeads", st.beads); g.f("uHaze", st.haze); g.f("uFilmZ", st.filmZ); g.f("uFilmOn", st.film); g.f("uFilmTint", st.filmTint); g.f("uWrapZ", st.wrapZ);
    const nc = Math.min(24, cuts.length); if (g.u.uCuts !== undefined) gl.uniform1i(g.u.uCuts, nc); if (nc) gl.uniform4fv(g.u.uCut, cuts.slice(-24).flatMap((k) => [k.p[0], k.p[1], k.p[2], k.brk ? 0 : Math.max(0, 1 - ((time - k.t) / 2.6) ** 2)]));
    g.v("uColA", st.colA); g.v("uColB", st.colB); g.v("uFinA", st.finA); g.v("uFinB", st.finB); draw(R.paint);
    const bl = [0.006, 0.006, 0.007], bf = [0.002, 0.3, 0, 1]; g.v("uColA", bl); g.v("uColB", bl); g.v("uFinA", bf); g.v("uFinB", bf); g.f("uWrapZ", 9); draw(R.gloss);
    c = common(P.misc, cheap); c.f("uCabin", st.cabin * (0.25 + 0.75 * Math.sqrt((st.vlt + st.vltFront) / 2))); c.f("uHead", st.head); c.f("uTail", st.tail); c.v("uTrimC", st.rim);
    c.f("uKind", 0); draw(R.misc); gl.bindVertexArray(wheelVA); wheel(c.u, "WheelFrontL"); wheel(c.u, "WheelRearL"); wheel(c.u, "WheelFrontR", 1); wheel(c.u, "WheelRearR", 1); gl.bindVertexArray(carVA);
    gl.uniformMatrix3fv(c.u.uR, false, I3); gl.uniform3f(c.u.uT, 0, 0, 0); c.f("uKind", 1); draw(R.lamps);
  };
  const drawGlass = (cheap) => {
    if (!st.carOn) return; const c = common(P.glass, cheap); gl.bindVertexArray(carVA); c.f("uTintZ", st.tintZ);
    if (!cheap) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); }
    const order = eye[2] - st.carZ > 0 ? ["rearglass", "frontglass", "windshield"] : ["windshield", "frontglass", "rearglass"];
    for (const k of order) { c.f("uVlt", k === "windshield" ? 0.88 : k === "frontglass" ? st.vltFront : st.vlt); c.f("uBand", k === "windshield" ? st.band : 0); draw(R[k]); }
    if (!cheap) { gl.disable(gl.BLEND); gl.depthMask(true); }
  };

  let pixAng = 0.001, dpr = 1;
  const api = {
    st, cuts, gl, emit, clearMask, car,
    get time() { return time; }, get eye() { return eye; },
    setFinger(cv) { gl.deleteTexture(finger); finger = canvasTex(cv, { wrap: C }); },
    // bend each flat phrase through the solved reflection into one row of the light texture
    setSign(flats) {
      const W = mobile ? 1024 : 2048, H = flats.length * (mobile ? 256 : 512), { nu, nv, g } = SG, tri = [], at = (i, j) => { const k = (j * (nu + 1) + i) * 2; return [g[k], g[k + 1], i / nu, j / nv]; };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]; if (q.some((c) => c[0] === null)) continue; tri.push(...q[0], ...q[1], ...q[2], ...q[2], ...q[1], ...q[3]); }
      gl.deleteTexture(sign); sign = tex(W, H, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, { mip: true, aniso: 8, wrap: C }); const f = fbo(sign); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      flats.forEach((cv, r) => { const t = canvasTex(cv, { wrap: C, mip: true }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); tris(new Float32Array(tri), [4], P.warp, () => { gl.uniform1i(P.warp.u.uTex, 0); gl.uniform2f(P.warp.u.uRow, flats.length - 1 - r, flats.length); }); gl.deleteTexture(t); });
      gl.deleteFramebuffer(f); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, sign); gl.generateMipmap(gl.TEXTURE_2D);
    },
    signEye: SG.eye,
    resize(w, h, ratio) { dpr = ratio; const W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } },
    ray(nx, ny) { const a = mat4.mulP(ivp, [nx, ny, -1]), b = mat4.mulP(ivp, [nx, ny, 1]); return [a, v3.norm(v3.sub(b, a))]; },
    pick(nx, ny) { if (!ivp) return null; const [o, d] = api.ray(nx, ny); return cast(car.proxy, [o[0], o[1], o[2] - st.carZ], d); },
    castFrom(o, d) { return cast(car.proxy, [o[0], o[1], o[2] - st.carZ], d); },
    // rub a spot: ch 0 washes, ch 1 polishes
    stamp(p, n, r, ch, str) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskF); gl.viewport(0, 0, MASK, MASK); gl.useProgram(P.stamp.p); gl.bindVertexArray(quadVA); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(ch === 0, ch === 1, false, false); gl.uniform2f(P.stamp.u.uAt, MASK, MASK); gl.uniform1f(P.stamp.u.uStr, str);
      const u = (p[2] + 2.6) / 5.2, go = (row, cu, cv, ru, rv) => { gl.uniform4f(P.stamp.u.uS, ru, rv * 0.25, row, 0); gl.uniform2f(P.stamp.u.uC, cu, (row + cv) * 0.25); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const a = n.map(Math.abs); if (a[0] > 0.2) go(p[0] > 0 ? 0 : 1, u, p[1] / 1.3, r / 5.2, r / 1.3); if (a[1] > 0.2) go(2, u, (p[0] + 1.3) / 2.6, r / 5.2, r / 2.6); if (a[2] > 0.2) go(3, ((p[0] + 1.3) / 2.6) * 0.5 + (n[2] > 0 ? 0 : 0.5), p[1] / 1.3, r / 5.2, r / 1.3);
      gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    render(dt) {
      time += dt; const w = canvas.width, h = canvas.height, c = st.cam, asp = w / h; if (gl.isContextLost()) return;
      const proj = mat4.persp((c.fov * Math.PI) / 180, asp, 0.08, 40); proj[8] = -c.sx; proj[9] = -c.sy; eye = c.p; const view = mat4.look(c.p, c.t, c.roll || 0);
      vp = mat4.mul(proj, view); ivp = mat4.inv(vp); pixAng = ((c.fov * Math.PI) / 180 / h) * 0.6;
      if (pdirty) { gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pdata); pdirty = 0; }
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      sizeMirror(Math.max(2, w >> 2), Math.max(2, h >> 2)); gl.bindFramebuffer(gl.FRAMEBUFFER, mir.f); gl.viewport(0, 0, mir.w, mir.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawCar(true); drawGlass(true); gl.bindTexture(gl.TEXTURE_2D, mir.t); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0.03, 0.03, 0.035, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawCar(false);
      if (st.door > 0) { const k = common(P.sky, false); gl.uniformMatrix4fv(k.u.uIVP, false, ivp); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.bindVertexArray(vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.depthFunc(gl.LESS); }
      const r = common(P.room, false); gl.uniform2f(r.u.uRes, w, h); r.f("uWetFloor", st.wetFloor); r.f("uSteam", st.steam); gl.bindVertexArray(roomVA); gl.drawArrays(gl.TRIANGLES, 0, st.door > 0 ? 42 : 36);
      drawGlass(false);
      if (time - plast < 2) { const p = common(P.part, false); p.f("uPx", h / Math.tan((c.fov * Math.PI) / 360) / 2); gl.bindVertexArray(partVA); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, NP); gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
    },
  };
  return api;
}

async function loadCar(url) { const r = await fetch(url); if (!r.ok) throw new Error("car " + r.status); const s = r.body.pipeThrough(new DecompressionStream("gzip")); return new Response(s).arrayBuffer(); }
async function loadBitmap(url) { const r = await fetch(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }

function decodeCar(buf) {
  const n = new DataView(buf).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const vb = new Uint8Array(m.vcount * m.stride), ib = new Uint8Array(m.icount * 2);
  MeshoptDecoder.decodeGltfBuffer(vb, m.vcount, m.stride, new Uint8Array(buf, 4 + n, m.vbytes), "ATTRIBUTES");
  MeshoptDecoder.decodeGltfBuffer(ib, m.icount, 2, new Uint8Array(buf, 4 + n + m.vbytes, m.ibytes), "TRIANGLES");
  const p = m.ranges.proxy, s = new Int16Array(vb.buffer), idx = new Uint16Array(ib.buffer, p.istart * 2, p.icount), tri = new Float32Array(p.icount * 3), k = m.scale / 32767;
  for (let i = 0; i < p.icount; i++) { const o = (p.vstart + idx[i]) * 6; tri[i * 3] = s[o] * k; tri[i * 3 + 1] = s[o + 1] * k; tri[i * 3 + 2] = s[o + 2] * k; }
  return { ...m, vb, ib: ib.subarray(0, p.istart * 2), proxy: tri };
}

// nearest hit on the touch shell (Moller-Trumbore, both sides)
function cast(t, o, d) {
  let best = 1e9, bi = -1;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], ay = t[i + 1], az = t[i + 2], e1x = t[i + 3] - ax, e1y = t[i + 4] - ay, e1z = t[i + 5] - az, e2x = t[i + 6] - ax, e2y = t[i + 7] - ay, e2z = t[i + 8] - az;
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
    const iv = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) * iv; if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * iv; if (v < 0 || u + v > 1) continue;
    const h = (e2x * qx + e2y * qy + e2z * qz) * iv; if (h > 0.02 && h < best) { best = h; bi = i; }
  }
  if (bi < 0) return null;
  const i = bi, a = [t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], b = [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]]; let n = v3.norm(v3.cross(a, b)); if (v3.dot(n, d) > 0) n = n.map((x) => -x);
  return { p: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], n, t: best };
}
