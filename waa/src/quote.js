// Tick what you want, get a total, send the shop a ready-written message.
import { OPTIONS, OFFER, VEHICLES, book, PHONE, EMAIL } from "./config.js"; import { priceHTML, span, hrs, $$$ } from "./prices.js"; import { icon } from "./icons.js";
export function createQuote(form, mini, extras) {
  const list = form.querySelector("#list"), sum = form.querySelector("#sum"), pick = new Set(), open = new Set(["detailing"]); let v = "car", car = "", total = "";
  const byId = (id) => OPTIONS.find((o) => o.id === id), live = () => OPTIONS.filter((o) => pick.has(o.id) && o.price(v));

  function paint() {                                                              // rebuild the rows for this vehicle, then add the parts that need a browser
    list.innerHTML = priceHTML(v, null);
    for (const g of list.querySelectorAll(".group")) { const id = g.dataset.g, h = g.querySelector("h3"), b = document.createElement("button"); b.type = "button"; b.append(...h.childNodes); b.insertAdjacentHTML("beforeend", icon("down")); h.append(b); const ul = g.querySelector("ul"); ul.id = "g-" + id; b.setAttribute("aria-controls", ul.id); const show = () => { g.toggleAttribute("data-open", open.has(id)); b.setAttribute("aria-expanded", open.has(id)); }; b.onclick = () => { open.has(id) ? open.delete(id) : open.add(id); show(); }; show(); }
    for (const i of list.querySelectorAll(".item i")) i.innerHTML = icon("check"); marks(); total_();
  }
  const marks = () => { for (const l of list.querySelectorAll(".item")) { const o = byId(l.dataset.id), i = l.querySelector("input"), off = !!o.needs && !o.needs.some((n) => pick.has(n)); i.checked = pick.has(o.id); i.disabled = off; l.classList.toggle("off", off); } };
  const label = (o) => { const n = o.name[0].toLowerCase() + o.name.slice(1), x = extras(); return o.group.id === "film" ? `Film: ${n}` : o.group.id === "tint" ? `Tint: ${n}${o.id === "around" && x.shade ? ` at ${x.shade}%${x.shade < 50 ? " (front doors at 50%)" : ""}` : ""}` : o.group.id === "wrap" ? `Wrap: ${n}${o.id === "colour" && x.colour ? `, ${x.colour.toLowerCase()}` : ""}` : o.name; };
  const text = () => `Hi WAA, can I get a price on this?\n${car || VEHICLES[v]}\n${live().map((o) => "- " + label(o)).join("\n")}\nYour site says ${total} before tax.\nWhen could I bring it in?`;

  function total_() {
    const c = live(), now = Date.now() < OFFER.until, offer = now ? `<p class="offer">Until December 31, 15% comes back as a WAA gift card on eligible appointments.</p>` : ""; mini.classList.toggle("has", c.length > 0);
    if (!c.length) { sum.innerHTML = `<p class="none">Tick a service to see a total.</p>${offer}`; mini.dispatchEvent(new Event("sync")); return; }
    const p = c.map((o) => o.price(v)), lo = p.reduce((a, x) => a + x[0], 0), hi = p.reduce((a, x) => a + (x[1] ?? x[0]), 0), from = p.some((x) => x[1] === null), h = c.reduce((a, o) => a + o.h(v), 0), quoted = c.some((o) => !o.h(v) && o.id !== "wheels"), one = c.filter((o) => o.id !== "wheels"), sq = one.length === 1 ? one[0].sq(v) : null;
    total = from ? `from ${$$$(lo)}` : span([lo, hi]); const names = c.map((o) => o.name).join(", ");
    sum.innerHTML = `<div class="card"><p class="total">${total[0].toUpperCase() + total.slice(1)}</p><p class="what-for">${names}. ${h ? `About ${hrs(h).toLowerCase()} in the shop${quoted ? ", plus the quoted work" : ""}, b` : "B"}efore tax.</p><div class="form"><label for="ymm">Year, make and model</label><input id="ymm" type="text" maxlength="60" placeholder="2021 Civic Si" enterkeyhint="done"><a class="btn" data-sms>Text us this list</a><div class="ways"><a data-mail>Email it</a><button type="button" data-copy>Copy it</button><a href="${book(sq)}">Book on Square</a></div></div></div>${offer}`;
    mini.firstElementChild.textContent = total[0].toUpperCase() + total.slice(1); const f = sum.querySelector("#ymm"), links = () => { const m = encodeURIComponent(text()); sum.querySelector("[data-sms]").href = `sms:${PHONE}?&body=${m}`; sum.querySelector("[data-mail]").href = `mailto:${EMAIL}?subject=${encodeURIComponent("Quote request")}&body=${m}`; }; f.value = car; links(); f.oninput = () => { car = f.value.trim(); links(); };
    sum.querySelector("[data-copy]").onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text()); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy. Try email."; } setTimeout(() => (b.textContent = "Copy it"), 2000); };
    mini.dispatchEvent(new Event("sync"));
  }
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => {
    const t = e.target; if (t.name === "vehicle") { v = t.value; form.querySelectorAll(".drive label").forEach((l) => l.toggleAttribute("data-on", l.contains(t))); for (const id of [...pick]) if (!byId(id).price(v)) { pick.delete(id); if (id === "cnew") pick.add("cused"); } return paint(); }
    const o = byId(t.name); if (!o) return; if (t.checked) { pick.add(o.id); for (const n of o.not || []) pick.delete(n); } else pick.delete(o.id); for (const id of [...pick]) { const n = byId(id).needs; if (n && !n.some((x) => pick.has(x))) pick.delete(id); } marks(); total_();
  });
  form.querySelector(".drive label")?.toggleAttribute("data-on", true); paint();
  return { open: (id) => { open.add(id); paint(); }, refresh: total_ };
}
