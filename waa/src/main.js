import { createScene } from "./scene/engine.js";
import { fingerCanvas } from "./scene/finger.js";
import { flatPhrases } from "./scene/sign.js";
import { createDirector } from "./director.js";
import { createQuote, swatches, mark } from "./quote.js";
import { createTruck } from "./truck.js";
import { WRAPS } from "./config.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;

// ---------------------------------------------------------------- the five cells: loading, then where you are
const cellEls = $$(".cells path"); let cellKey = "";
const cells = (on) => { const k = on.map(Number).join(""); if (k !== cellKey) { cellKey = k; cellEls.forEach((c, i) => c.classList.toggle("on", !!on[i])); } };
const ALL = [1, 1, 1, 1, 1], only = (i) => ALL.map((_, k) => k === i);
cells([1, 0, 0, 0, 0]);

// ---------------------------------------------------------------- menu
const menuBtn = $(".cells"), menu = $("#menu");
const openMenu = (o) => { menu.hidden = !o; menuBtn.setAttribute("aria-expanded", o); document.body.style.overflow = o ? "hidden" : ""; if (o) menu.focus({ preventScroll: true }); }; menu.tabIndex = -1;
menuBtn.onclick = () => openMenu(menu.hidden);
menu.addEventListener("click", (e) => e.target.closest("a") && openMenu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { openMenu(false); menuBtn.focus(); } });

new IntersectionObserver(([e]) => $(".bar").classList.toggle("loud", e.isIntersecting), { rootMargin: "-32px 0px -94% 0px" }).observe($(".straight"));
const inView = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("in", e.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" }); $$(".beat").forEach((b) => inView.observe(b));

// ---------------------------------------------------------------- real photos
createTruck($("#truck"), $("#truck-reset"), reduced);
const reel = $(".reel"); let grab = null;
reel.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 0) grab = { x: e.clientX, s: reel.scrollLeft }; });
addEventListener("pointermove", (e) => { if (grab) { const dx = e.clientX - grab.x; if (Math.abs(dx) > 4) reel.classList.add("drag"); reel.scrollLeft = grab.s - dx; } }, { passive: true });
addEventListener("pointerup", () => { grab = null; reel.classList.remove("drag"); });
const vid = $("video", reel); if (!reduced) new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: 0.3 }).observe(vid);

// ---------------------------------------------------------------- controls that also move the car
const hooks = {}; const wrapBox = $("#wrap .swatches"); wrapBox.innerHTML = swatches(WRAPS); mark(wrapBox, WRAPS[0]);
wrapBox.onclick = (e) => { const b = e.target.closest(".swatch"); if (b) { mark(wrapBox, WRAPS[+b.dataset.w]); hooks.wrap?.(WRAPS[+b.dataset.w]); } };
const vlt = $("#vlt"), SHADES = [50, 35, 20, 5], setVlt = () => { const v = SHADES[+vlt.value]; $("#vlt-out").textContent = v + "%"; vlt.setAttribute("aria-valuetext", v + " percent"); hooks.vlt?.(v / 100); }; vlt.addEventListener("input", setVlt); setVlt();
let picked = null; createQuote($("#quote"), $("#sum"), $("#fine"), (s, last) => { picked = s; hooks.pick?.(s, last); });

// ---------------------------------------------------------------- the bay
boot().catch((e) => { console.warn("3D bay unavailable:", e); flat(); });
function flat() { root.classList.add("flat"); cells(ALL); $("#hint").hidden = true; }

async function boot() {
  const canvas = $("#bay"), stage = $("#stage"), mobile = coarse || innerWidth < 900;
  const scene = await createScene(canvas, { car: ASSETS["car.bin"], shadow: ASSETS["shadow.webp"], mobile, step: (n) => cells(ALL.map((_, i) => i <= n)) });
  if (!scene) return flat();
  scene.setFinger(fingerCanvas()); cells([1, 1, 1, 1, 0]); scene.setSign(await flatPhrases("Anybody"));
  const d = createDirector(scene, { reduced }), st = scene.st; if (location.hostname === "127.0.0.1") window.__waa = { scene, d };

  // size: follow the width, ignore the few pixels a phone's address bar adds and removes
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, mobile ? 1.8 : 2);
  const size = () => { const r = stage.getBoundingClientRect(); if (r.width !== W || Math.abs(r.height - H) > 120) { W = r.width; H = r.height; scene.resize(W, H, dpr); busy = performance.now() + 400; } d.measure(); };
  let busy = 0; addEventListener("resize", size); new ResizeObserver(() => d.measure()).observe(document.body); size(); document.fonts.ready.then(() => d.measure());

  hooks.wrap = (w) => d.setWrap(w); hooks.vlt = (v) => { d.vlt = v; }; d.vlt = SHADES[+vlt.value] / 100; hooks.pick = (s, last) => { d.sel = s; const y = { detail: 1.05, paint: 0.75, film: 0.5, tint: 1.75, wrap: 0.95 }[last]; if (y) d.look(y); }; hooks.pick(picked);

  // ------------------------------------------------ hands on the car
  let prev = null, lamp = [0.5, 1.5, 2.8], lampTo = null, wiped = false, t0 = 0; const ui = (t) => t instanceof Element && t.closest("a,button,input,label,select,.sheet,.solid,footer");
  const say = () => { if (!wiped) { wiped = true; $("#hint").classList.add("gone"); } };
  const spray = (p, n, k = 1) => { for (let i = 0; i < 2 * k; i++) scene.emit(p, [n[0] * 0.5 + (Math.random() - 0.5) * 0.9, n[1] * 0.4 + Math.random() * 0.5, n[2] * 0.5 + (Math.random() - 0.5) * 0.9], 0); for (let i = 0; i < 5 * k; i++) scene.emit(p, [n[0] * 1.1 + (Math.random() - 0.5) * 2.4, n[1] * 0.8 + Math.random() * 1.9, n[2] * 1.1 + (Math.random() - 0.5) * 2.4], 1); };
  const job = () => (d.mode !== "film" ? null : d.g < 1.9 ? "wash" : d.g > 1.95 && d.g < 2.98 ? "polish" : d.g > 5.02 && d.g < 6 ? "scratch" : null);
  function rub(hit, what, now, hand) {
    const a = prev && now - prev.t < 160 && Math.hypot(...hit.p.map((v, i) => v - prev.p[i])) < 0.7 ? prev.p : hit.p, len = Math.hypot(...hit.p.map((v, i) => v - a[i])), step = 0.055, n = Math.max(1, Math.ceil(len / step));
    if (what === "scratch") { if (a === hit.p) scene.cuts.push({ p: hit.p, t: scene.time, brk: true }); if (len > 0.03 || a === hit.p) { scene.cuts.push({ p: hit.p.map((v, i) => v + hit.n[i] * 0.001), t: scene.time }); if (scene.cuts.length > 60) scene.cuts.splice(0, 30); } else return; }
    else for (let i = 1; i <= n; i++) { const p = a.map((v, k) => v + ((hit.p[k] - v) * i) / n); scene.stamp(p, hit.n, what === "wash" ? 0.19 : 0.17, what === "wash" ? 0 : 1, what === "wash" ? 0.55 : 0.4); }
    if (what === "wash" && hand) spray([hit.p[0], hit.p[1], hit.p[2] + st.carZ], hit.n, 1);
    prev = { p: hit.p, t: now }; busy = now + (what === "scratch" ? 2800 : 1800);
  }
  let turn = null;
  addEventListener("pointermove", (e) => {
    d.tx = (e.clientX / innerWidth) * 2 - 1; d.ty = (e.clientY / innerHeight) * 2 - 1; if (!d.visible) return;
    if (turn) { d.look(Math.min(2.75, Math.max(0.12, turn.y + (turn.x - e.clientX) * 0.0062))); return; }
    if (ui(e.target)) return; const what = job(); if (!what) return; const hit = scene.pick((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2); if (!hit) { prev = null; return; }
    if (what === "polish") lampTo = hit; if (what === "wash") say(); rub(hit, what, performance.now(), true);
  }, { passive: true });
  addEventListener("pointerdown", (e) => { prev = null; if (d.mode === "price" && d.visible && !ui(e.target) && !e.target.closest(".desk")) turn = { x: e.clientX, y: d.yawTo }; });
  for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, () => { turn = null; prev = null; });

  // if nobody touches it, show them: one swipe over the front fender
  function demo(now) {
    if (wiped || d.g > 0.35 || reduced) return; const k = (now - t0 - 3000) / 1300; if (k < 0 || k > 1) return; const e = k * k * (3 - 2 * k), hit = scene.castFrom([0.45 + 0.50 * e, 2.4, 2.05 - 0.95 * e], [0, -1, 0]); if (hit) rub(hit, "wash", now, true);
  }
  let lastFront = 4, lastStone = 0;
  function weather(now, dt) {
    if (d.mode === "film" && d.g > 1.05 && d.g < 1.85) { const z = st.washZ, v = Math.abs(z - lastFront); if (z < 2.45 && z > -1.95 && v > 0.001) { const n = Math.min(mobile ? 8 : 18, 4 + v * 260); for (let i = 0; i < n; i++) { const top = Math.random() < 0.45, x = top ? (Math.random() - 0.5) * 1.7 : 1.1, y = top ? 0.78 + 0.32 * Math.max(0, 1 - Math.abs(z) / 1.6) : 0.2 + Math.random() * 0.6; scene.emit([x, y, z + Math.random() * 0.3], [top ? (Math.random() - 0.5) * 1.4 : 0.5 + Math.random() * 1.4, 0.3 + Math.random() * 1.5, 0.4 + Math.random() * 1.2], Math.random() < 0.28 ? 0 : 1); } busy = now + 1500; } }
    lastFront = st.washZ;
    if (d.mode === "film" && d.g > 5.5 && d.g < 5.98 && now - lastStone > 130 && !reduced) { lastStone = now; const x = (Math.random() - 0.5) * 1.9, y = 0.34 + Math.random() * 0.36, tz = 2.42 - x * x * 0.30 - (y - 0.3) * 0.5, v = [(Math.random() - 0.5) * 1.4, -0.4 + Math.random(), -8 - Math.random() * 3]; scene.emit([x - v[0] * 0.34, y - v[1] * 0.34, tz - v[2] * 0.34], v, 2); busy = now + 1300; }
  }

  // ------------------------------------------------ frame
  const perf = { n: 0, sum: 0, step: 0, before: 0, lock: false };
  function tune(ms) { if (perf.lock || ms > 120) return; perf.sum += ms; if (++perf.n < 45) return; const avg = perf.sum / perf.n; perf.n = perf.sum = 0; if (perf.before) { if (avg > perf.before * 0.9) { dpr /= 0.78; scene.resize(W, H, dpr); perf.lock = true; return; } perf.before = 0; } if (avg > 23 && perf.step < 3) { perf.step++; perf.before = avg; dpr *= 0.78; scene.resize(W, H, dpr); } }
  let last = performance.now(), ran = false; t0 = last;
  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; if (document.hidden || !d.scroll()) { ran = false; if (!d.visible) cells(ALL); return; }
    d.vltNow = d.vltNow === undefined ? d.vlt : d.vltNow + (d.vlt - d.vltNow) * (1 - Math.exp(-dt * 7)); const moved = d.update(dt); demo(now); weather(now, dt);
    if (st.lampOn > 0) { const s = now / 1000, auto = [0.55 + 0.42 * Math.sin(s * 0.55), 1.42, 2.35 + 0.35 * Math.cos(s * 0.41)]; const e = scene.eye, to = lampTo ? lampTo.p.map((v, i) => v + lampTo.n[i] * 0.55 + ((e[i] - v) / 3) * 0.28) : auto; const k = reduced ? 1 : 1 - Math.exp(-dt * 6); lamp = lamp.map((v, i) => v + (to[i] - v) * k); st.lamp = lamp; } else lampTo = null;
    if (!wiped && d.mode === "film" && d.g > 0.45) say();
    const shade = d.mode === "film" ? (d.g < 0.82 ? "hero" : d.g > 2.90 && d.g < 4.0 ? "" : "copy") : d.mode === "out" ? "copy" : ""; if (stage.dataset.s !== shade) stage.dataset.s = shade;
    cells(d.mode === "price" ? d.sel.hex : d.mode === "film" && d.g > 0.9 ? only([0, 0, 1, 1, 1, 2, 3, 4, 4][Math.min(8, Math.floor(d.g + 0.08))]) : ALL);
    if (moved || now < busy || d.power < 3) { scene.render(dt); if (ran) tune(raw); ran = true; } else ran = false;
  }
  d.scroll(); d.g = d.G; d.update(0); scene.render(0); requestAnimationFrame(frame); root.classList.add("lit"); cells(ALL);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); flat(); });
}
