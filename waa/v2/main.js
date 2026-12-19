// The second concept: the page is drawn to scale. Most of the parts are shared with the first one.
import { createCompare } from "../src/compare.js"; import { createWater } from "../src/water.js"; import { createQuote } from "../src/quote.js"; import { WRAPS } from "../src/config.js"; import { rowsHTML } from "../src/prices.js"; import { icon } from "../src/icons.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, wide = matchMedia("(min-width: 900px)");
const near = (el, fn, margin = "500px") => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin }).observe(el);

// ---- the lights come on as soon as the lit photo is ready
{ const on = $(".on img"), go = () => $(".shop").classList.add("lit"); Promise.race([on.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4500))]).then(() => setTimeout(go, reduced ? 0 : 320)); }

// ---- the reading in the strip: the thickness of whatever layer you're on, and the contents behind it
const read = $(".read"), out = $("#um"), index = $("#contents"); {
  const heads = $$(".layer .um"), passed = new Map(heads.map((h) => [h, false])); let now = "";
  const show = (sec) => {                                                         // sec: the last layer whose heading has gone past the line, or null for the hero
    const v = sec ? sec.dataset.um : "70"; if (v === now) return; const up = now && +v > +now; now = v;
    out.innerHTML = `${v}<small>µm</small>`; read.setAttribute("aria-label", `${v}µm, contents`);
    if (!reduced && document.hasFocus()) out.animate([{ transform: `translateY(${up ? -40 : 40}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" });
    $$("a", index).forEach((a) => a.toggleAttribute("aria-current", !!sec && a.getAttribute("href") === "#" + sec.id));
  };
  // the root is everything below a line 28% down the screen, extended far past the bottom. A number whose top is above that line has been passed. The long tail means a flick or an anchor jump can't cross the line without a callback.
  const io = new IntersectionObserver((es) => { for (const e of es) passed.set(e.target, e.boundingClientRect.top < (e.rootBounds?.top ?? innerHeight * 0.28)); show(heads.filter((h) => passed.get(h)).pop()?.closest(".layer") || null); }, { rootMargin: "-28% 0px 100000px 0px", threshold: [0, 1] });   // 1: fires the moment a number's top crosses the line, even when the rest of it is still below
  heads.forEach((h) => io.observe(h));
  const set = (o) => { index.hidden = !o; read.setAttribute("aria-expanded", o); };
  read.onclick = () => set(index.hidden); index.onclick = (e) => e.target.closest("a") && set(false);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !index.hidden) { set(false); read.focus(); } });
  addEventListener("pointerdown", (e) => { if (!index.hidden && !e.target.closest(".gauge")) set(false); });
}

// ---- the bands draw themselves in browsers without scroll-driven animations
if (!reduced && !CSS.supports("animation-timeline: view()")) { root.classList.add("noview"); const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); $$(".band").forEach((b) => io.observe(b)); }

// ---- before and after
createCompare($("#ram"), { start: 88, rest: 42, reduced }); createCompare($("#swirl"), { start: 100, rest: 14, follow: true, reduced });

// ---- water on the hood
{ const hood = $("#hood"), img = $("img", hood); near(hood, async () => { img.loading = "eager"; try { await img.decode(); createWater(hood, { reduced }); } catch (e) { console.warn("water off:", e); } }, "700px"); if (!document.createElement("canvas").getContext("webgl2")) $("#ceramic figcaption").hidden = true; }

// ---- tint: the band and the glass darken together. Front doors stop at 50%, the Manitoba limit.
const shade = { touched: false, at: 3 }, VLT = [100, 50, 35, 20, 5]; {
  const sec = $("#tint"), r = $("#vlt"), [front, back] = $$(".glass"), says = $("#vlt-out"), stops = $$(".stops button"); let raf = 0;
  const SAY = ["<b>No tint.</b> Clear factory glass.", "<b>50%</b> all round. Light, and the darkest the front doors can go in Manitoba.", "<b>35%</b> behind the driver. Front doors stay at 50%, Manitoba's limit.", "<b>20%</b> behind the driver. Front doors stay at 50%, Manitoba's limit.", "<b>5%</b> behind the driver, as dark as it gets. Front doors stay at 50%, Manitoba's limit."];
  const B = [0, 0.6, 0.75, 0.88, 1], F = [0, 0.6, 0.6, 0.6, 0.6], mix = (a, t) => { const i = Math.min(3, Math.floor(t)); return a[i] + (a[i + 1] - a[i]) * (t - i); }; let said = -1;
  const set = (t) => { r.value = t; front.style.opacity = mix(F, t); back.style.opacity = mix(B, t); sec.style.setProperty("--vlt", mix(B, t)); const i = Math.round(t); if (i !== said) { said = i; shade.at = i; says.innerHTML = SAY[i]; r.setAttribute("aria-valuetext", i ? `${VLT[i]}% light let through` : "No tint"); stops.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); } };
  const glide = (to, ms) => { cancelAnimationFrame(raf); if (reduced) return set(to); const a = +r.value, t0 = performance.now(), go = (n) => { const k = Math.min(1, (n - t0) / ms); set(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(go); else quote.refresh(); }; raf = requestAnimationFrame(go); }, take = () => { shade.touched = true; cancelAnimationFrame(raf); };
  r.addEventListener("input", () => { take(); set(+r.value); }); r.addEventListener("change", () => glide(Math.round(+r.value), 200));
  r.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); take(); glide(Math.min(4, Math.max(0, Math.round(+r.value) + d)), 250); } });
  stops.forEach((b) => (b.onclick = () => { take(); glide(+b.dataset.s, 450); }));
  set(reduced ? 3 : 0); if (!reduced) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => shade.touched || glide(3, 1900), 350); } }, { threshold: 0.6 }).observe($(".suv"));
}

// ---- wrap colours, on the band and on the real car
const wrap = { name: "" }; {
  const sec = $("#wrap"), car = $("#car"), box = $("#swatches"), say = $("#colour"), src = ASSETS.wraps; let n = 0;
  box.innerHTML = WRAPS.map((w, i) => `<button type="button" style="--c:${w.css}" aria-label="${w.name}" aria-pressed="${!i}"></button>`).join(""); const all = $$("button", box);
  near(car, () => WRAPS.forEach((w) => { if (w.id) new Image().src = src[w.id]; }), "0px");
  all.forEach((b, i) => (b.onclick = async () => {
    const w = WRAPS[i], me = ++n; all.forEach((x) => x.setAttribute("aria-pressed", x === b)); say.textContent = w.name; wrap.name = w.id ? w.name : ""; sec.style.setProperty("--wrap", w.css); quote.refresh(); const old = $$(".coat", car);
    if (!w.id) { old.forEach((o) => (o.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 300 }).finished || Promise.resolve()).then(() => o.remove())); return; }
    const im = new Image(); im.className = "coat"; im.alt = ""; im.src = src[w.id]; try { await im.decode(); } catch {} if (me !== n) return; car.append(im); setTimeout(() => old.forEach((o) => o.remove()), reduced ? 0 : 760);
  }));
}

// ---- the looping clip of the corrected hood, and the reel of recent cars
if (!reduced) $$("video[data-src]").forEach((vid) => new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: 0.3 }).observe(vid));
{ const reel = $(".reel"), [prev, next] = $$(".arrows button"); let grab = null;
  const ends = () => { prev.disabled = reel.scrollLeft < 8; next.disabled = reel.scrollLeft > reel.scrollWidth - reel.clientWidth - 8; }, go = (d) => reel.scrollBy({ left: d * reel.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" }); prev.onclick = () => go(-1); next.onclick = () => go(1); reel.addEventListener("scroll", ends, { passive: true }); new ResizeObserver(ends).observe(reel); ends();
  reel.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) grab = { x: e.clientX, s: reel.scrollLeft }; }); addEventListener("pointermove", (e) => { if (grab) { const dx = e.clientX - grab.x; if (Math.abs(dx) > 4) reel.classList.add("drag"); reel.scrollLeft = grab.s - dx; } }, { passive: true }); addEventListener("pointerup", () => { grab = null; reel.classList.remove("drag"); }); }

// ---- the list. The rows under each layer are the same checkboxes, kept in step with it.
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

// ---- and out into daylight. The still is always there underneath; the clip plays over it.
if (!reduced) { const box = $("#drive"), v = $("video", box); let ready = false;
  near(box, () => { const k = wide.matches ? "wide" : "tall"; v.poster = v.dataset[k + "Poster"]; v.src = v.dataset[k]; v.preload = "auto"; v.load(); ready = true; }, "900px");
  const again = document.createElement("button"); again.type = "button"; again.className = "again"; again.hidden = true; again.innerHTML = icon("again") + "Again"; box.append(again);
  const play = () => { again.hidden = true; box.classList.add("play"); v.currentTime = 0; v.play().catch(() => { box.classList.remove("play"); again.hidden = false; }); }; again.onclick = play; v.addEventListener("ended", () => (again.hidden = false)); v.addEventListener("error", () => box.classList.remove("play"));
  let played = false; new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.45 && !played && ready) { played = true; play(); } else if (!e.isIntersecting && v.ended) { played = false; } }, { threshold: [0, 0.45, 0.6] }).observe(box); }
