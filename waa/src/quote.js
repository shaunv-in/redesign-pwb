// "Price it yourself": a plain form over the posted prices. It adds up, writes the text message, and tells the bay what to light.
import { GROUPS, VEHICLES, OFFER, WRAPS, book, PHONE, EMAIL } from "./config.js";
const $ = (n) => "$" + n.toLocaleString("en-CA"), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const WRAP_FULL = GROUPS.find((g) => g.id === "wrap").options.find((o) => o.id === "full");
const span = ([a, b]) => (b === null ? "from " + $(a) : a === b ? $(a) : `${$(a)} to ${$(b)}`), hrs = (h) => `${h} hour${h === 1 ? "" : "s"}`, SHADES = [50, 35, 20, 5];
export function createQuote(form, sum, fine, onChange) {
  const s = { v: "car", used: false, pick: {}, shade: 35, colour: WRAPS[0], car: "" };
  const pick = (type, name, val, label, right = "", small = "") => `<label class="pick" data-k="${name}:${val}"><input type="${type}" name="${name}" value="${val}"><i></i><span>${label}</span><em>${right}</em>${small ? `<small>${small}</small>` : ""}</label>`;
  form.append(el(`<fieldset><legend>Your car</legend><div>${Object.entries(VEHICLES).map(([k, n]) => pick("radio", "v", k, n)).join("")}</div><div class="row">${pick("radio", "age", "new", "New")}${pick("radio", "age", "used", "Used")}</div></fieldset>`));
  for (const g of GROUPS) { const f = el(`<fieldset data-g="${g.id}"><legend>${g.name}</legend><div>${g.options.map((o) => pick("checkbox", g.id, o.id, o.name, " ", o.note || "")).join("")}</div></fieldset>`);
    if (g.id === "tint") f.append(el(`<div class="row" id="shade" role="group" aria-label="Shade, percent of light let through" hidden>${SHADES.map((x) => pick("radio", "shade", x, x + "%")).join("")}<p class="small">Front doors stay at 50%. That's the Manitoba limit.</p></div>`));
    if (g.id === "wrap") f.append(el(`<div class="swatches" id="colour" role="group" aria-label="Wrap colour" hidden>${swatches(WRAPS.slice(0, -1))}</div>`)); form.append(f); }
  form.append(el(`<div class="field"><label for="car">Year, make and model</label><input id="car" name="car" type="text" maxlength="60" placeholder="2021 Civic Si"></div>`));
  form.elements.v.value = "car"; form.elements.age.value = "new"; form.elements.shade.value = "35";

  const chosen = () => GROUPS.flatMap((g) => g.options.filter((o) => s.pick[g.id]?.includes(o.id)).map((o) => ({ g, o })));
  function draw() {
    for (const g of GROUPS) for (const o of g.options) if (o.skip?.(s.pick)) s.pick[g.id] = (s.pick[g.id] || []).filter((x) => x !== o.id);
    for (const g of GROUPS) for (const o of g.options) { const L = form.querySelector(`[data-k="${g.id}:${o.id}"]`), I = L.firstElementChild, off = (o.needs && !s.pick[g.id]?.includes(o.needs)) || o.skip?.(s.pick); I.checked = !!s.pick[g.id]?.includes(o.id); I.disabled = !!off; L.classList.toggle("off", !!off); L.querySelector("em").textContent = span(o.price(s.v, s.used)); }
    form.querySelector("#shade").hidden = !s.pick.tint?.includes("around"); form.querySelector("#colour").hidden = !s.pick.wrap?.includes("full"); mark(form.querySelector("#colour"), s.colour);
    const c = chosen(), lo = c.reduce((a, { o }) => a + o.price(s.v, s.used)[0], 0), open = c.some(({ o }) => o.price(s.v, s.used)[1] === null), hi = c.reduce((a, { o }) => a + (o.price(s.v, s.used)[1] ?? o.price(s.v, s.used)[0]), 0), h = c.reduce((a, { o }) => a + o.h(s.v, s.used), 0), untimed = c.some(({ o }) => !o.h(s.v, s.used) && o.id !== "wheels");
    if (!c.length) { sum.innerHTML = `<p class="total">$0</p><p class="small live">Nothing picked yet, so the car stays dirty.</p>`; fine.innerHTML = ""; return tell(c); }
    const total = open ? "from " + $(lo) : span([lo, hi]), time = h ? `About ${hrs(h)} in the shop${untimed ? ", plus the quoted work" : ""}.` : "Shop time is quoted with the job.";
    const lines = c.map(({ g, o }) => `- ${["film", "tint", "wrap"].includes(g.id) ? g.name + ": " + o.name[0].toLowerCase() + o.name.slice(1) : o.name}${o.id === "around" ? ` at ${s.shade}%${s.shade < 50 ? " (front doors at 50%)" : ""}` : o === WRAP_FULL ? `, ${s.colour.name}` : ""}`), msg = `Hi WAA, can I get a price on this?\n${s.car ? s.car : VEHICLES[s.v]}, ${s.used ? "used" : "new"}\n${lines.join("\n")}\nYour site says ${total} before tax.\nWhen could I bring it in?`;
    const one = c.filter(({ o }) => o.id !== "wheels"), id = one.length === 1 ? one[0].o.sq(s.v, s.used) : null, back = Math.round((lo * OFFER.back) / 5) * 5, live = Date.now() < OFFER.until;
    sum.innerHTML = `<p class="total">${total[0].toUpperCase() + total.slice(1)}</p><a class="btn" href="sms:${PHONE}?&body=${encodeURIComponent(msg)}"><span>Text this to us</span></a>`;
    fine.innerHTML = `<p>Before tax. ${time}</p>${live ? `<p>Until December 31, 15% comes back as a WAA gift card on eligible appointments${back >= 20 ? `. On this, about ${$(back)}` : ""}.</p>` : ""}<p class="row"><a class="link" href="${book(id)}">${id ? "Book this on Square" : "Book on Square"}</a><a class="link" href="mailto:${EMAIL}?subject=${encodeURIComponent("Quote request")}&body=${encodeURIComponent(msg)}">Email it</a><button class="link" type="button" data-copy>Copy it</button></p>`;
    fine.querySelector("[data-copy]").onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(msg); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy, try Email"; } setTimeout(() => (b.textContent = "Copy it"), 1800); };
    tell(c);
  }
  const tell = (c, last) => onChange({ detail: s.pick.detail?.[0], correct: s.pick.paint?.includes("correct"), ceramic: s.pick.paint?.includes("ceramic"), film: s.pick.film?.[0], tint: s.pick.tint?.[0], wrap: s.pick.wrap?.[0], vlt: s.shade / 100, colour: s.colour, hex: GROUPS.filter((g) => g.hex !== undefined).map((g) => !!s.pick[g.id]?.length) }, s.last);
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", (e) => { const { name, value, checked } = e.target; s.last = null;
    if (name === "v") s.v = value; else if (name === "age") s.used = value === "used"; else if (name === "shade") { s.shade = +value; s.last = "tint"; } else if (name === "car") s.car = value.trim();
    else { const g = GROUPS.find((x) => x.id === name), cur = s.pick[name] || []; s.pick[name] = checked ? (g.multi ? [...cur, value] : [value]) : cur.filter((x) => x !== value); if (g.multi) s.pick[name] = s.pick[name].filter((x) => { const n = g.options.find((o) => o.id === x).needs; return !n || s.pick[name].includes(n); }); if (checked) s.last = name; }
    draw(); });
  form.addEventListener("click", (e) => { const b = e.target.closest(".swatch"); if (!b) return; s.colour = WRAPS[+b.dataset.w]; s.last = "wrap"; draw(); });
  draw(); return s;
}
const css = ([r, g, b]) => `rgb(${[r, g, b].map((c) => Math.round(255 * Math.min(1, (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 1.12))).join(" ")})`;
export const swatches = (list) => list.map((w) => `<button class="swatch" type="button" data-w="${WRAPS.indexOf(w)}" style="--c:${css(w.col)}" aria-label="${w.name}" title="${w.name}" aria-pressed="false"></button>`).join("");
export const mark = (box, w) => box.querySelectorAll(".swatch").forEach((b) => b.setAttribute("aria-pressed", WRAPS[+b.dataset.w] === w));
