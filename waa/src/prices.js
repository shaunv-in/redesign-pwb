// The price list as HTML. The build runs it once for the static page, the browser runs it again when the vehicle changes.
import { GROUPS } from "./config.js";
export const $$$ = (n) => "$" + n.toLocaleString("en-CA");
export const span = ([a, b]) => (b === null ? `from ${$$$(a)}` : a === b ? $$$(a) : `${$$$(a)} to ${$$$(b)}`);
export const hrs = (h) => `${h === 0.5 ? "Half an hour" : h === 1 ? "1 hour" : `${h} hours`}`;
const lowest = (g, v) => Math.min(...g.options.filter((o) => !o.needs).map((o) => o.price(v)).filter(Boolean).map((p) => p[0]));
const row = (o, v) => {
  const p = o.price(v); if (!p) return "";
  const sub = [o.h(v) ? hrs(o.h(v)) : "", o.note || ""].filter(Boolean).join(". ");
  return `<li><label class="item" data-id="${o.id}"><input type="checkbox" name="${o.id}"><i aria-hidden="true"></i><span class="what">${(v === "show" && o.show) || o.name}${sub ? `<small>${sub}</small>` : ""}</span><span class="cost">${span(p)}</span></label></li>`;
};
export const priceHTML = (v, open = "detailing") => GROUPS.map((g) => `<section class="group" data-g="${g.id}"${g.id === open ? " data-open" : ""}><h3><span>${g.name}</span><em>from ${$$$(lowest(g, v))}</em></h3><ul>${g.options.map((o) => row(o, v)).join("")}</ul></section>`).join("");
