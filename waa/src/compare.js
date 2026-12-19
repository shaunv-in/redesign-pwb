// Before and after. Dragging sideways moves the line; moving up or down still scrolls the page.
import { icon } from "./icons.js";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);

export function createCompare(box, { start, rest, follow, reduced }) {
  const grip = document.createElement("div"); let p = reduced ? 50 : start, touched = false, raf = 0, down = null;
  grip.className = "grip"; grip.tabIndex = 0; grip.innerHTML = `<i>${icon("left")}${icon("right")}</i>`;
  for (const [k, v] of Object.entries({ role: "slider", "aria-label": box.dataset.label, "aria-valuemin": 0, "aria-valuemax": 100 })) grip.setAttribute(k, v); box.append(grip);
  const set = (v) => { p = clamp(v, 0, 100); box.style.setProperty("--p", p + "%"); grip.setAttribute("aria-valuenow", Math.round(p)); grip.setAttribute("aria-valuetext", `${Math.round(p)}% before, ${Math.round(100 - p)}% after`); };
  const glide = (to, ms) => { cancelAnimationFrame(raf); const a = p, t0 = performance.now(); if (reduced) return set(to); const go = (t) => { const k = clamp((t - t0) / ms, 0, 1); set(a + (to - a) * ease(k)); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
  const at = (e) => { const r = box.getBoundingClientRect(); return clamp(((e.clientX - r.left) / r.width) * 100, 2, 98); }, take = () => { touched = true; cancelAnimationFrame(raf); };
  set(p);

  box.addEventListener("pointerdown", (e) => { if (e.button) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: e.pointerType === "mouse" }; if (down.drag) { take(); box.setPointerCapture(e.pointerId); set(at(e)); } });
  box.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return; const dx = Math.abs(e.clientX - down.x), dy = Math.abs(e.clientY - down.y);
    if (!down.drag && dx > 5 && dx > dy) { down.drag = true; take(); try { box.setPointerCapture(e.pointerId); } catch {} }
    if (down.drag) set(at(e));
  });
  box.addEventListener("pointerup", (e) => { if (down && !down.drag) { take(); glide(at(e), 260); } down = null; });
  box.addEventListener("pointercancel", () => (down = null));
  grip.addEventListener("keydown", (e) => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key], to = d ? p + d : e.key === "Home" ? 0 : e.key === "End" ? 100 : null; if (to !== null) { e.preventDefault(); take(); set(to); } });
  if (reduced) return;

  // until somebody takes over: follow the scroll, or wipe across once when it comes into view
  if (follow) { let on = false; const tick = () => { if (!on || touched) return; const r = box.getBoundingClientRect(), k = clamp((innerHeight * 0.72 - r.top) / (innerHeight * 0.62), 0, 1); set(start + (rest - start) * ease(k)); requestAnimationFrame(tick); }; new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) tick(); }).observe(box); }
  else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!touched) setTimeout(() => touched || glide(rest, 1500), 250); } }, { threshold: 0.6 }).observe(box);
}
