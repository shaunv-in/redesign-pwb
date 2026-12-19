// Turns scroll position into a shot: camera, lights and the state of the paint.
// g counts beats. 2.5 means halfway through the third one. Every track below is [g, value] with eased steps between.
import { WRAPS } from "./config.js";
import signs from "./scene/sign.json";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * t * (t * (t * 6 - 15) + 10), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : mix(a, b, t));
function track(keys, g, lin) { if (g <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (g < keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i], t = (g - a) / (b - a); return lerp(x, y, lin ? t : ease(t)); } return keys.at(-1)[1]; }
const cam = (px, py, pz, tx, ty, tz, fov, sx = 0, sy = 0) => [px, py, pz, tx, ty, tz, fov, sx, sy];
const [ex, ey, ez] = signs.door.eye;

// hero 0, wash 1, swirl 2, read 3, coat 4, film 5, tint 6, wrap 7
const WIDE = [
  [0.00, cam(4.85, 1.16, 3.95, 0.0, 0.98, 0.05, 41, 0.39, -0.06)], [0.62, cam(4.6, 1.02, 3.75, 0.05, 0.94, 0.10, 41, 0.39, -0.06)],
  [1.08, cam(3.75, 0.60, 4.55, 0.1, 0.72, 0.45, 41, 0.40)], [1.72, cam(5.35, 0.90, 0.9, 0.0, 0.70, -0.10, 43, 0.42)],
  [2.06, cam(1.75, 1.38, 4.10, 0.40, 0.70, 1.75, 32, 0.40)], [2.72, cam(2.25, 1.25, 3.85, 0.42, 0.70, 1.70, 31, 0.40)],
  [3.12, cam(ex, ey, ez, 0, 0.586, 0.13, 20)], [3.88, cam(ex, ey, ez, 0, 0.586, 0.13, 20)],
  [4.10, cam(1.45, 1.22, 3.35, 0.30, 0.76, 1.85, 31, 0.44)], [4.74, cam(2.05, 1.08, 3.45, 0.30, 0.74, 1.75, 31, 0.44)],
  [5.10, cam(2.85, 0.78, 4.85, 0.10, 0.64, 1.40, 37, 0.42)], [5.74, cam(1.75, 1.10, 5.25, 0.10, 0.62, 1.40, 36, 0.42)],
  [6.10, cam(3.55, 1.16, -2.25, 0.10, 0.94, -0.30, 33, 0.46)], [6.74, cam(3.85, 1.06, -1.45, 0.10, 0.92, -0.25, 32, 0.46)],
  [7.10, cam(4.85, 1.22, 4.05, 0.0, 0.88, 0.05, 41, 0.38)], [8.00, cam(4.2, 1.55, 4.85, 0.0, 0.86, 0.05, 41, 0.38)],
];
const TALL = [
  [0.00, cam(5.70, 0.98, 2.95, 0.0, 1.30, 0.05, 61, 0.10, 0.32)], [0.62, cam(5.45, 0.88, 2.95, 0.0, 1.26, 0.10, 60, 0.10, 0.33)],
  [1.08, cam(3.2, 0.72, 5.9, 0.15, 0.74, 1.0, 42, 0, 0.46)], [1.72, cam(5.6, 0.95, 1.3, 0.0, 0.70, -0.1, 46, 0, 0.46)],
  [2.06, cam(1.35, 1.45, 4.35, 0.38, 0.72, 1.75, 36, 0, 0.46)], [2.72, cam(1.75, 1.3, 4.15, 0.40, 0.72, 1.70, 36, 0, 0.46)],
  [3.12, cam(ex, ey, ez, 0, 0.60, 0.14, 46, 0, 0.0)], [3.88, cam(ex, ey, ez, 0, 0.60, 0.14, 46, 0, 0.0)],
  [4.10, cam(1.0, 1.2, 4.3, 0.10, 0.76, 1.85, 38, 0, 0.46)], [4.74, cam(1.6, 1.05, 4.4, 0.10, 0.74, 1.75, 38, 0, 0.46)],
  [5.10, cam(2.2, 0.9, 5.4, 0.10, 0.62, 1.5, 41, 0, 0.46)], [5.74, cam(1.3, 1.15, 5.6, 0.10, 0.60, 1.5, 41, 0, 0.46)],
  [6.10, cam(4.9, 1.05, -2.6, 0.05, 0.92, -0.3, 36, 0, 0.50)], [6.74, cam(5.1, 0.95, -1.5, 0.05, 0.90, -0.3, 36, 0, 0.50)],
  [7.10, cam(4.9, 1.25, 5.7, 0.05, 0.84, 0.35, 43, 0, 0.46)], [8.00, cam(4.2, 1.6, 6.4, 0.05, 0.82, 0.35, 43, 0, 0.46)],
];
const on = (i, hi, lo) => Array.from({ length: 5 }, (_, k) => (k === i ? hi : lo)), all = (v) => [v, v, v, v, v];
const HEX = [[0, all(1)], [0.8, all(1)], [1.1, on(0, 1.2, 0.5)], [1.8, on(0, 1.2, 0.5)], [2.05, on(1, 1.0, 0.32)], [2.9, on(1, 1.0, 0.32)], [3.08, all(0.22)], [3.9, all(0.22)], [4.1, on(1, 1.2, 0.5)], [4.8, on(1, 1.2, 0.5)], [5.1, on(2, 1.2, 0.5)], [5.8, on(2, 1.2, 0.5)], [6.1, on(3, 1.2, 0.5)], [6.8, on(3, 1.2, 0.5)], [7.1, on(4, 1.2, 0.6)], [8, all(1)]];
const STRIP = [[0, 0.45], [1, 0.5], [1.8, 0.5], [2.05, 0.09], [2.9, 0.09], [3.08, 0.04], [3.9, 0.04], [4.1, 0.42], [6, 0.42], [6.15, 0.30], [6.85, 0.30], [7.1, 0.6], [8, 0.6]];
const WIN = [[0, 1.5], [1.8, 1.5], [2.05, 0.35], [2.9, 0.3], [3.06, 0], [3.9, 0], [4.1, 1.2], [8, 1.5]];
const FRONT = { wash: [[1.06, 3.6], [1.80, -3.0]], pol: [[2.30, 3.2], [2.76, 1.15], [3.16, 0.95], [3.40, -0.75], [3.44, -3]], filmZ: [[5.04, 2.75], [5.56, -0.5]], tintZ: [[6.06, 1.9], [6.34, -2.5]] };
const ROW = [[3.44, 0], [3.52, 1], [3.585, 1], [3.665, 2], [3.725, 2], [3.80, 3]];

export function createDirector(scene, { reduced }) {
  const st = scene.st, q = (s) => [...document.querySelectorAll(s)], beats = q("[data-beat]").map((el) => ({ el, id: el.dataset.beat, copy: el.querySelector(".copy"), o: 1 })), film = beats.filter((b) => !["price", "out"].includes(b.id)), price = beats.find((b) => b.id === "price"), out = beats.find((b) => b.id === "out");
  const d = { g: 0, mode: "film", tall: false, vlt: 0.35, wrap: { from: WRAPS.at(-1), to: WRAPS[0], t: 0, live: false }, desk: 0, yaw: 0.95, yawTo: 0.95, sel: null, anim: {}, visible: true, washed: false, hasWiped: false, px: 0, py: 0, tx: 0, ty: 0, light: all(0), power: 0, o: 0 };
  let G = 0, outT = 0, vh = innerHeight, vw = innerWidth;

  d.measure = () => { vh = innerHeight; vw = innerWidth; d.tall = vw < 900 && vw < vh * 1.15; for (const b of beats) { const r = b.el.getBoundingClientRect(); b.top = r.top + scrollY; b.h = r.height; } const desk = document.querySelector(".desk"); d.desk = d.tall ? 0 : desk.getBoundingClientRect().width / vw; };
  d.scroll = () => {
    const y = scrollY, last = film.at(-1);
    if (y < last.top + last.h) { d.mode = "film"; d.visible = true; let i = film.findIndex((b) => y < b.top + b.h); if (i < 0) i = film.length - 1; G = i + clamp((y - film[i].top) / film[i].h);
      // text fades while its pane scrolls away, so it never has to compete with the lights above it
      for (const b of film) if (b.copy) { const o = Math.round(clamp(1 - (y - (b.top + b.h - vh)) / (vh * 0.42)) * 50) / 50; if (o !== b.o) { b.o = o; b.copy.style.opacity = o; } } }
    else if (y + vh > price.top && y < price.top + price.h) { d.mode = "price"; d.visible = true; }
    else if (y + vh > out.top) { d.mode = "out"; d.visible = true; outT = clamp((y + vh - out.top) / out.h); }
    else d.visible = false;
    d.G = G; return d.visible;
  };
  // time based moves, for things a person sets off rather than scrolls through
  const go = (k, to, dur = 1.2) => { const a = d.anim[k]; if (a && a.to === to) return; d.anim[k] = { from: a ? a.v : to, to, t: 0, dur, v: a ? a.v : to }; };
  d.setWrap = (w) => { const p = d.wrap; if (p.to === w && p.live) return; d.wrap = { from: p.live ? p.to : WRAPS.at(-1), to: w, t: 0, live: true }; };
  d.look = (yaw) => { if (Number.isFinite(yaw)) d.yawTo = yaw; };
  const put = (c, k = 1) => { if (d.cam) { c = d.cam; k = 0; } const f = c[6] * Math.PI / 360; let fov = c[6]; const asp = vw / vh; if (!d.tall && asp < 1.62) fov = Math.atan(Math.tan(f) * Math.min(1.7, 1.62 / asp)) * 360 / Math.PI; if (d.tall && asp > 0.48) fov = Math.atan(Math.tan(f) * Math.max(0.72, 0.48 / asp)) * 360 / Math.PI;
    const rx = Math.atan2(c[0] - c[3], c[2] - c[5]), ax = d.px * 0.16 * k, ay = d.py * 0.09 * k; st.cam.p = [c[0] + Math.cos(rx) * ax, Math.max(0.2, c[1] - ay), c[2] - Math.sin(rx) * ax]; st.cam.t = [c[3], c[4], c[5]]; st.cam.fov = fov; st.cam.sx = c[7]; st.cam.sy = c[8]; };
  let flick = 0, steady = "";

  d.update = (dt) => {
    const jump = Math.abs(G - d.g); d.g = reduced ? G : jump > 1.4 ? mix(d.g, G, 1 - Math.exp(-dt * 14)) : mix(d.g, G, 1 - Math.exp(-dt * 7.5)); if (Math.abs(G - d.g) < 1e-4) d.g = G;
    let g = d.g; if (reduced && d.mode === "film") { const i = Math.floor(g); g = i + (i === 3 ? 0.86 : i === 1 ? 0.45 : i === 2 ? 0.24 : 0.55); if (i === 0) g = 0; }
    const k = 1 - Math.exp(-dt * 5); d.px += (d.tx - d.px) * k; d.py += (d.ty - d.py) * k;
    for (const a of Object.values(d.anim)) { a.t = Math.min(1, a.t + dt / a.dur); a.v = mix(a.from, a.to, reduced ? 1 : ease(a.t)); }
    d.power = Math.min(4, d.power + dt); flick += dt;
    Object.assign(st, { lampOn: 0, sign: 0, carZ: 0, spin: 0, steer: 0, door: 0, beads: 0, film: 0, swirl: 0, haze: 0, foam: 0, steam: 0, head: 0, tail: 0, cabin: 1, band: 0, polZ: -4, tintZ: 4, vlt: 0.88, vltFront: 0.88, wetFloor: 0.4 });
    let hex;
    const graphite = WRAPS.at(-1); st.colA = graphite.col; st.finA = graphite.fin; st.colB = graphite.col; st.finB = graphite.fin; st.wrapZ = 9;
    const wrapNow = () => { const w = d.wrap; w.t = Math.min(1, w.t + dt / 1.5); st.colA = w.from.col; st.finA = w.from.fin; st.colB = w.to.col; st.finB = w.to.fin; st.wrapZ = mix(2.9, -2.6, ease(reduced ? 1 : w.t)); };

    if (d.mode !== "out") d.o = 0;
    if (d.mode === "film") {
      put(track(d.tall ? TALL : WIDE, g), g > 2.9 && g < 4 ? 0.22 : 1); hex = track(HEX, g); st.strip = track(STRIP, g); st.win = track(WIN, g);
      const grimy = g < 1.98; st.dirt = grimy ? 1 : 0; st.washZ = track(FRONT.wash, g, 1); st.foam = sm(1.04, 1.10, g) * (1 - sm(1.80, 1.9, g)); st.wetFloor = mix(0.35, 0.95, sm(1.05, 1.6, g)) - 0.5 * sm(2, 2.6, g); st.steam = 0.22 * sm(1.05, 1.3, g) * (1 - sm(1.7, 2.1, g));
      st.swirl = sm(1.86, 2.0, g) * (1 - sm(3.9, 4.0, g)); st.polZ = track(FRONT.pol, g, 1); if (g < 2.2) st.polZ = 4;
      st.lampOn = sm(1.98, 2.1, g) * (1 - sm(2.80, 2.98, g)); st.sign = 62 * sm(2.98, 3.1, g) * (1 - sm(3.92, 4.0, g)); st.signRow = track(ROW, g);
      st.beads = 0.86 * sm(3.98, 4.2, g) * (1 - sm(4.52, 4.84, g)); st.film = g > 5 && g < 6.06 ? 1 : 0; st.filmZ = track(FRONT.filmZ, g, 1); st.filmTint = 1 - sm(5.8, 6, g);
      st.tintZ = track(FRONT.tintZ, g, 1); st.vlt = d.vltNow ?? d.vlt; st.vltFront = Math.max(0.5, st.vlt); st.cabin = 1 + 5.5 * sm(5.95, 6.1, g) * (1 - sm(6.9, 7.1, g));
      if (g > 7.1 && !d.wrap.live) d.setWrap(d.wrap.to); if (g < 6.98 && d.wrap.live) d.wrap = { from: graphite, to: d.wrap.to === graphite ? WRAPS[0] : d.wrap.to, t: 0, live: false }; if (d.wrap.live) wrapNow();
      st.head = 0.10 * sm(7.0, 7.4, g);
      if (g > 1.9) d.washed = true; if (g < 0.85 && d.washed) { scene.clearMask(); d.washed = false; }
    } else if (d.mode === "price") {
      const s = d.sel || {}, a = d.anim, prep = s.detail || s.correct || s.ceramic || s.film || s.wrap; go("wash", prep ? -3.2 : 3.6, 1.7); go("pol", s.correct ? -3 : 3, 1.4); go("beads", s.ceramic ? 0.55 : 0, 0.9); go("film", s.film === "front" || s.film === "whole" ? -0.5 : 2.75, 1.6); go("tint", s.tint ? -2.5 : 1.9, 1.1);
      for (let i = 0; i < 5; i++) go("h" + i, s.hex?.[i] ? 1.15 : 0.10, 0.5);
      hex = [0, 1, 2, 3, 4].map((i) => a["h" + i].v); const lit = hex.reduce((x, y) => x + y, 0) / 5; st.strip = 0.22 + 0.3 * lit; st.win = 0.9;
      st.dirt = a.wash.v > -3.1 ? 1 : 0; st.washZ = a.wash.v; st.foam = a.wash.t < 1 && prep ? 1 : 0; st.swirl = 0.5; st.polZ = a.pol.v; st.beads = a.beads.v; st.film = a.film.v < 2.7 ? 1 : 0; st.filmZ = a.film.v; st.filmTint = 1; st.tintZ = a.tint.v; st.vltFront = Math.max(0.5, s.tint === "around" ? s.vlt : 0.5); st.vlt = s.tint === "around" ? s.vlt : 0.88; st.cabin = 1.8;
      if (s.wrap === "full") { d.setWrap(s.colour || WRAPS[0]); wrapNow(); } else if (d.wrap.live && d.wrap.to !== graphite) { d.setWrap(graphite); wrapNow(); } else if (d.wrap.live) wrapNow();
      d.yaw += (d.yawTo - d.yaw) * (1 - Math.exp(-dt * 4)); const R = d.tall ? 6.2 : 5.75, y = d.yaw; put(cam(Math.sin(y) * R, 1.25, Math.cos(y) * R - 0.1, 0, 0.66, -0.05, d.tall ? 60 : 50, -d.desk, d.tall ? 0.50 : 0), 0.4);
    } else {
      d.o = reduced ? outT : mix(d.o, outT, 1 - Math.exp(-dt * 3.2)); if (Math.abs(outT - d.o) < 5e-4) d.o = outT; const t = d.o; hex = all(1); st.dirt = 0; st.strip = 0.5; st.win = 1.2; st.door = sm(0.30, 0.62, t); const z = clamp((t - 0.58) / 0.42), m = z * z * (1.4 - 0.4 * z); st.carZ = m * 13.5; st.spin = st.carZ / 0.384; st.tail = 0.25 + 0.9 * (1 - sm(0.55, 0.64, t)); st.head = sm(0.40, 0.5, t); st.cabin = 1.5; st.tintZ = -3; st.vlt = 0.2; st.vltFront = 0.5; if (d.wrap.live) { d.wrap.t = 1; wrapNow(); }
      const e = ease(clamp((t - 0.4) / 0.6)); put(d.tall ? cam(mix(2.5, 2.1, e), mix(1.2, 1.35, e), mix(-6.4, -5.2, e), 0.25, 0.95, mix(1, 4, e), 50, 0, 0.30) : cam(mix(3.3, 2.5, e), mix(1.05, 1.25, e), mix(-5.4, -4.9, e), 0.35, 0.9, mix(0.6, 4, e), 40, 0.30), 0.6);
    }
    // the lights catch one at a time when the bay first opens
    const p = d.power; d.light = hex.map((v, i) => { const t = p - 0.25 - i * 0.16; const f = reduced || t > 0.55 ? 1 : t < 0 ? 0 : t < 0.05 ? 0.8 : t < 0.12 ? 0.05 : t < 0.17 ? 0.5 : t < 0.26 ? 0.1 : 0.4 + 0.6 * Math.min(1, (t - 0.26) / 0.25); return v * f; }); st.hex = d.light;
    const up = reduced ? 1 : sm(0.9, 2.2, p); st.strip *= up; st.win *= 0.15 + 0.85 * up; st.amb = 0.5 + 0.5 * up;
    // has anything actually changed since the last frame?
    const sig = [...st.cam.p, ...st.cam.t, st.cam.fov, st.washZ, st.polZ, st.sign, st.signRow, st.beads, st.filmZ, st.tintZ, st.vlt, st.wrapZ, st.carZ, st.door, st.strip, st.lampOn, st.head, ...st.hex, ...st.lamp, ...st.colA, ...st.colB].map((v) => v.toFixed(4)).join(); const moved = sig !== steady || st.foam > 0; steady = sig; return moved;
  };
  return d;
}
