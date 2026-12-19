import { createCompare } from "./compare.js"; import { createWater } from "./water.js"; import { createQuote } from "./quote.js"; import { WRAPS } from "./config.js"; import { icon } from "./icons.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, wide = matchMedia("(min-width: 900px)");
const near = (el, fn, margin = "500px") => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin }).observe(el);

// ---- the lights come on as soon as the lit photo is ready
{ const on = $(".on img"), go = () => $(".hero").classList.add("lit"); Promise.race([on.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4500))]).then(() => setTimeout(go, reduced ? 0 : 320)); }

// ---- menu
const burger = $(".burger"), menu = $("#menu"), setMenu = (o) => { menu.hidden = !o; burger.setAttribute("aria-expanded", o); burger.setAttribute("aria-label", o ? "Close menu" : "Menu"); root.style.overflow = o ? "hidden" : ""; };
burger.onclick = () => setMenu(menu.hidden); menu.onclick = (e) => e.target.closest("a") && setMenu(false); wide.addEventListener("change", () => setMenu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); } });
menu.addEventListener("focusout", (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget) && !e.relatedTarget.closest(".bar")) burger.focus(); });

// ---- before and after
createCompare($("#ram"), { start: 88, rest: 42, reduced }); createCompare($("#swirl"), { start: 100, rest: 14, follow: true, reduced });

// ---- water on the hood
{ const hood = $("#hood"), img = $("img", hood); near(hood, async () => { img.loading = "eager"; try { await img.decode(); createWater(hood, { reduced }); } catch (e) { console.warn("water off:", e); } }, "700px"); if (!document.createElement("canvas").getContext("webgl2")) $("#ceramic figcaption").hidden = true; }

// ---- tint: the real rule is built in, front doors never go past 50%
const shade = { touched: false, at: 3 }, VLT = [100, 50, 35, 20, 5]; {
  const r = $("#vlt"), [front, back] = $$(".glass"), out = $("#vlt-out"), stops = $$(".stops button"); let raf = 0;
  const SAY = ["<b>No tint.</b> Clear factory glass.", "<b>50%</b> is light, and the darkest the front doors can go in Manitoba.", "<b>35%</b> behind the driver. Front doors stay at 50%, Manitoba's limit.", "<b>20%</b> behind the driver. Front doors stay at 50%, Manitoba's limit.", "<b>5%</b> behind the driver, as dark as it gets. Front doors stay at 50%, Manitoba's limit."];
  const B = [0, 0.32, 0.53, 0.75, 1], F = [0, 0.32, 0.32, 0.32, 0.32], mix = (a, t) => { const i = Math.min(3, Math.floor(t)); return a[i] + (a[i + 1] - a[i]) * (t - i); }; let said = -1;
  const set = (t) => { r.value = t; front.style.opacity = mix(F, t); back.style.opacity = mix(B, t); const i = Math.round(t); if (i !== said) { said = i; shade.at = i; out.innerHTML = SAY[i]; r.setAttribute("aria-valuetext", i ? `${VLT[i]}% light let through` : "No tint"); stops.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); } };
  const glide = (to, ms) => { cancelAnimationFrame(raf); if (reduced) return set(to); const a = +r.value, t0 = performance.now(), go = (n) => { const k = Math.min(1, (n - t0) / ms); set(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(go); else quote.refresh(); }; raf = requestAnimationFrame(go); }, take = () => { shade.touched = true; cancelAnimationFrame(raf); };
  r.addEventListener("input", () => { take(); set(+r.value); }); r.addEventListener("change", () => glide(Math.round(+r.value), 200));
  r.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); take(); glide(Math.min(4, Math.max(0, Math.round(+r.value) + d)), 250); } });
  stops.forEach((b) => (b.onclick = () => { take(); glide(+b.dataset.s, 450); }));
  set(reduced ? 3 : 0); if (!reduced) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => shade.touched || glide(3, 1900), 350); } }, { threshold: 0.7 }).observe($(".suv"));
}

// ---- wrap colours, laid over the real car
const wrap = { name: "" }; {
  const car = $("#car"), box = $("#swatches"), say = $("#colour"), src = ASSETS.wraps; let n = 0;
  box.innerHTML = WRAPS.map((w, i) => `<button type="button" style="--c:${w.css}" aria-label="${w.name}" aria-pressed="${!i}"></button>`).join(""); const all = $$("button", box);
  near(car, () => WRAPS.forEach((w) => { if (w.id) new Image().src = src[w.id]; }), "0px");
  all.forEach((b, i) => (b.onclick = async () => {
    const w = WRAPS[i], me = ++n; all.forEach((x) => x.setAttribute("aria-pressed", x === b)); say.textContent = w.name; wrap.name = w.id ? w.name : ""; quote.refresh(); const old = $$(".coat", car);
    if (!w.id) { old.forEach((o) => (o.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 300 }).finished || Promise.resolve()).then(() => o.remove())); return; }
    const im = new Image(); im.className = "coat"; im.alt = ""; im.src = src[w.id]; try { await im.decode(); } catch {} if (me !== n) return; car.append(im); setTimeout(() => old.forEach((o) => o.remove()), reduced ? 0 : 760);
  }));
}

// ---- recent work
{ const reel = $(".reel"), [prev, next] = $$(".arrows button"); let grab = null;
  const ends = () => { prev.disabled = reel.scrollLeft < 8; next.disabled = reel.scrollLeft > reel.scrollWidth - reel.clientWidth - 8; }, go = (d) => reel.scrollBy({ left: d * reel.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" }); prev.onclick = () => go(-1); next.onclick = () => go(1); reel.addEventListener("scroll", ends, { passive: true }); new ResizeObserver(ends).observe(reel); ends();
  reel.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) grab = { x: e.clientX, s: reel.scrollLeft }; }); addEventListener("pointermove", (e) => { if (grab) { const dx = e.clientX - grab.x; if (Math.abs(dx) > 4) reel.classList.add("drag"); reel.scrollLeft = grab.s - dx; } }, { passive: true }); addEventListener("pointerup", () => { grab = null; reel.classList.remove("drag"); });
  const vid = $("video", reel); if (!reduced) new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: 0.3 }).observe(vid); }

// ---- prices
const mini = document.createElement("a"); mini.className = "mini"; mini.href = "#sum"; mini.innerHTML = "<b></b><span>Send the list</span>"; $("main").append(mini);
const quote = createQuote($("#quote"), mini, () => ({ shade: shade.touched && shade.at ? VLT[shade.at] : 0, colour: wrap.name }));
{ let list = false, sum = false; const sync = () => mini.classList.toggle("up", mini.classList.contains("has") && list && !sum); mini.addEventListener("sync", sync); new IntersectionObserver(([e]) => { list = e.isIntersecting; sync(); }, { rootMargin: "-120px 0px -80px" }).observe($("#quote")); new IntersectionObserver(([e]) => { sum = e.isIntersecting; sync(); }, { rootMargin: "0px 0px -90px" }).observe($("#sum")); $$("[data-open]", document).forEach((a) => a.tagName === "A" && a.addEventListener("click", () => quote.open(a.dataset.open))); }

// ---- and out into daylight. The still of the car outside is always there underneath; the clip only plays over it.
if (!reduced) { const box = $("#drive"), v = $("video", box); let ready = false;
  near(box, () => { const k = wide.matches ? "wide" : "tall"; v.poster = v.dataset[k + "Poster"]; v.src = v.dataset[k]; v.preload = "auto"; v.load(); ready = true; }, "900px");
  const again = document.createElement("button"); again.type = "button"; again.className = "again"; again.hidden = true; again.innerHTML = icon("again") + "Again"; box.append(again);
  const play = () => { again.hidden = true; box.classList.add("play"); v.currentTime = 0; v.play().catch(() => { box.classList.remove("play"); again.hidden = false; }); }; again.onclick = play; v.addEventListener("ended", () => (again.hidden = false)); v.addEventListener("error", () => box.classList.remove("play"));
  let played = false; new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.45 && !played && ready) { played = true; play(); } else if (!e.isIntersecting && v.ended) { played = false; } }, { threshold: [0, 0.45, 0.6] }).observe(box); }
