// The second concept: six things that happen to every car here, each with its before and after. Most parts are shared with the first one.
import { createCompare } from "../src/compare.js"; import { createWater } from "../src/water.js"; import { createQuote } from "../src/quote.js"; import { WRAPS } from "../src/config.js"; import { rowsHTML } from "../src/prices.js"; import { icon, LETTERS } from "../src/icons.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const near = (el, fn, margin = "500px") => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin }).observe(el);

// ---- the opener. The letters are cut out of the page with the shop behind them; the lights come on inside; scrolling dives through the W into the room.
{ const stage = $(".stage"), win = $(".win"), zoom = $(".zoom"), on = $(".on img"), pts = LETTERS.match(/[ML]\s*[-\d.]+\s+[-\d.]+|Z/g).map((t) => (t === "Z" ? "Z" : [t[0], ...t.slice(1).trim().split(/\s+/).map(Number)]));
  const F = [42.9, 25.9], R = 8.17; let geo = null;                                 // the widest point inside the W, in logo units
  const path = (k) => pts.map((t) => (t === "Z" ? "Z" : `${t[0]}${(geo.fx + (geo.tx + t[1] * geo.s - geo.fx) * k).toFixed(1)} ${(geo.fy + (geo.ty + t[2] * geo.s - geo.fy) * k).toFixed(1)}`)).join("");
  const fit = () => {
    const vw = stage.clientWidth, vh = stage.clientHeight, lw = Math.min(vw * 0.86, 680), s = lw / 200, tx = (vw - lw) / 2, ty = Math.max(24, vh * 0.42 - 83.8 * s / 2);
    const fx = tx + F[0] * s, fy = ty + F[1] * s, far = Math.hypot(Math.max(fx, vw - fx), Math.max(fy, vh - fy)), K = (far / (R * s)) * 1.04; geo = { s, tx, ty, fx, fy, K };
    [0, 0.25, 0.5, 0.75, 1].forEach((t, i) => win.style.setProperty(`--d${i}`, `"${path(K ** t)}"`)); win.classList.add("ready");
  };
  fit(); let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(fit, 120); });
  const go = () => $(".shop").classList.add("lit"); Promise.race([on.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4500))]).then(() => setTimeout(go, reduced ? 0 : 320));
  if (!reduced && !CSS.supports("animation-timeline: view()")) {                     // no scroll-driven animations: scrub by hand while the opener is on screen
    const h1 = $("h1", stage); let on_ = false; const tick = () => { if (!on_) return; const run = zoom.offsetHeight - stage.offsetHeight, p = Math.min(1, Math.max(0, (scrollY - zoom.offsetTop) / run)); win.style.clipPath = `path(evenodd, "${path(geo.K ** Math.min(1, p / 0.82))}")`; h1.style.opacity = Math.max(0, 1 - p / 0.22); requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { const was = on_; on_ = e.isIntersecting; if (on_ && !was) tick(); }).observe(zoom);
  }
}

// ---- where you are, in the strip, and the contents behind it
const read = $(".read"), out = $("#now"), index = $("#contents"); {
  const marks = $$("[data-word] > header h2, [data-word] > .head h2, [data-word] > .text h2, .out .sign h2, .who .text h2"), passed = new Map(marks.map((h) => [h, false])); let now = "";
  const show = (sec) => {
    const v = sec ? sec.dataset.word : "Contents"; if (v === now) return; const down = !!now; now = v; out.textContent = v; read.setAttribute("aria-label", sec ? `${v}, contents` : "Contents");
    if (!reduced && down) out.animate([{ transform: "translateY(45%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    $$("a", index).forEach((a) => a.toggleAttribute("aria-current", !!sec && a.getAttribute("href") === "#" + sec.id));
  };
  // the root is everything below a line 28% down the screen, extended far past the bottom; a heading whose top is above the line has been passed
  const io = new IntersectionObserver((es) => { for (const e of es) passed.set(e.target, e.boundingClientRect.top < (e.rootBounds?.top ?? innerHeight * 0.28)); show(marks.filter((h) => passed.get(h)).pop()?.closest("[data-word]") || null); }, { rootMargin: "-28% 0px 100000px 0px", threshold: [0, 1] });
  marks.forEach((h) => io.observe(h));
  const set = (o) => { index.hidden = !o; read.setAttribute("aria-expanded", o); };
  read.onclick = () => set(index.hidden); index.onclick = (e) => e.target.closest("a") && set(false);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !index.hidden) { set(false); read.focus(); } });
  addEventListener("pointerdown", (e) => { if (!index.hidden && !e.target.closest(".gauge")) set(false); });
}

// ---- before and after
createCompare($("#ram"), { start: 88, rest: 42, reduced }); createCompare($("#swirl"), { start: 100, rest: 14, follow: true, reduced });
createCompare($("#glass"), { start: 92, rest: 44, reduced }); createCompare($("#car"), { start: 92, rest: 46, reduced });

// ---- water on the hood: the beads only live on the after side of the line
{ const hood = $("#hood"), img = $("img", hood); createCompare(hood, { start: 96, rest: 48, tap: false, reduced });
  near(hood, async () => { img.loading = "eager"; try { await img.decode(); createWater(hood, { reduced }); const cv = $("canvas", hood); if (cv) $(".b", hood).before(cv); } catch (e) { console.warn("water off:", e); } }, "700px");
  if (!document.createElement("canvas").getContext("webgl2")) $("#water .ends .live").hidden = true; }

// ---- tint: any shade, front and back
const shade = { touched: false, at: 3 }, VLT = [100, 50, 35, 20, 5]; {
  const r = $("#vlt"), glass = $$(".glass"), says = $("#vlt-out"), stops = $$(".stops button"); let raf = 0;
  const SAY = ["<b>No tint.</b> Clear factory glass.", "<b>50%.</b> Light. Takes the glare off without going dark.", "<b>35%.</b> The middle. Private from outside, clear from the driver's seat.", "<b>20%.</b> Dark. What most people picture when they say tint.", "<b>5%.</b> As dark as it gets."];
  const B = [0, 0.6, 0.75, 0.88, 1], mix = (t) => { const i = Math.min(3, Math.floor(t)); return B[i] + (B[i + 1] - B[i]) * (t - i); }; let said = -1;
  const set = (t) => { r.value = t; glass.forEach((g) => (g.style.opacity = mix(t))); const i = Math.round(t); if (i !== said) { said = i; shade.at = i; says.innerHTML = SAY[i]; r.setAttribute("aria-valuetext", i ? `${VLT[i]}% light let through` : "No tint"); stops.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); } };
  const glide = (to, ms) => { cancelAnimationFrame(raf); if (reduced) return set(to); const a = +r.value, t0 = performance.now(), go = (n) => { const k = Math.min(1, (n - t0) / ms); set(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(go); else quote.refresh(); }; raf = requestAnimationFrame(go); }, take = () => { shade.touched = true; cancelAnimationFrame(raf); };
  r.addEventListener("input", () => { take(); set(+r.value); }); r.addEventListener("change", () => glide(Math.round(+r.value), 200));
  r.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); take(); glide(Math.min(4, Math.max(0, Math.round(+r.value) + d)), 250); } });
  stops.forEach((b) => (b.onclick = () => { take(); glide(+b.dataset.s, 450); }));
  set(3);
}

// ---- wrap colours on the after side of the real car
const wrap = { name: "" }; {
  const car = $("#car"), box = $("#swatches"), say = $("#colour"), src = ASSETS.wraps, FIRST = 3; let n = 0;
  box.innerHTML = WRAPS.map((w, i) => `<button type="button" style="--c:${w.css}" aria-label="${w.name}" aria-pressed="${i === FIRST}"></button>`).join(""); const all = $$("button", box);
  const show = async (i) => {
    const w = WRAPS[i], me = ++n; all.forEach((x, k) => x.setAttribute("aria-pressed", k === i)); say.textContent = w.name; wrap.name = w.id ? w.name : ""; quote.refresh(); const old = $$(".coat", car);
    if (!w.id) { old.forEach((o) => (o.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 300 }).finished || Promise.resolve()).then(() => o.remove())); return; }
    const im = new Image(); im.className = "coat"; im.alt = ""; im.src = src[w.id]; try { await im.decode(); } catch {} if (me !== n) return; $(".b", car).before(im); setTimeout(() => old.forEach((o) => o.remove()), reduced ? 0 : 760);
  };
  all.forEach((b, i) => (b.onclick = () => show(i)));
  near(car, () => { show(FIRST); WRAPS.forEach((w) => { if (w.id) new Image().src = src[w.id]; }); }, "400px");
}

// ---- the reel
if (!reduced) $$("video[data-src]").forEach((vid) => new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: 0.3 }).observe(vid));
{ const reel = $(".reel"), [prev, next] = $$(".arrows button"); let grab = null;
  const ends = () => { prev.disabled = reel.scrollLeft < 8; next.disabled = reel.scrollLeft > reel.scrollWidth - reel.clientWidth - 8; }, go = (d) => reel.scrollBy({ left: d * reel.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" }); prev.onclick = () => go(-1); next.onclick = () => go(1); reel.addEventListener("scroll", ends, { passive: true }); new ResizeObserver(ends).observe(reel); ends();
  reel.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) grab = { x: e.clientX, s: reel.scrollLeft }; }); addEventListener("pointermove", (e) => { if (grab) { const dx = e.clientX - grab.x; if (Math.abs(dx) > 4) reel.classList.add("drag"); reel.scrollLeft = grab.s - dx; } }, { passive: true }); addEventListener("pointerup", () => { grab = null; reel.classList.remove("drag"); }); }

// ---- the list. The rows under each thing are the same checkboxes, kept in step with it.
const form = $("#quote"), tally = $(".tally");
const quote = createQuote(form, tally, () => ({ shade: shade.touched && shade.at ? VLT[shade.at] : 0, colour: wrap.name }));
{
  const ticks = () => $$(".rows .item i").forEach((i) => (i.innerHTML = icon("check")));
  const mirror = () => { for (const l of $$(".rows .item")) { const src = $(`#list input[name="${l.dataset.id}"]`), i = $("input", l); if (!src) continue; i.checked = src.checked; i.disabled = src.disabled; l.classList.toggle("off", src.disabled); } };
  const redraw = () => { const v = form.vehicle.value; for (const ul of $$(".rows")) ul.outerHTML = rowsHTML(ul.dataset.opts.split(","), v); ticks(); mirror(); };
  document.addEventListener("change", (e) => { const t = e.target; if (!t.matches?.(".rows input")) return; const src = $(`#list input[name="${t.name}"]`); if (src) { src.checked = t.checked; src.dispatchEvent(new Event("change", { bubbles: true })); } });
  form.addEventListener("change", (e) => (e.target.name === "vehicle" ? redraw() : mirror()));
  ticks(); mirror();
  let sum = false; const sync = () => { const has = tally.classList.contains("has"); tally.hidden = !has; tally.classList.toggle("up", has && !sum); }; tally.addEventListener("sync", sync); new IntersectionObserver(([e]) => { sum = e.isIntersecting; sync(); }, { rootMargin: "0px 0px -90px" }).observe($("#sum"));
}
