// The price list as HTML. The build runs it once for the static page, the browser runs it again when the vehicle changes.
import { GROUPS, OPTIONS } from "./config.js";
export const $$$ = (n) => "$" + n.toLocaleString("en-CA");
export const span = ([a, b]) => (b === null ? `from ${$$$(a)}` : a === b ? $$$(a) : `${$$$(a)} to ${$$$(b)}`);
export const hrs = (h) => `${h === 0.5 ? "Half an hour" : h === 1 ? "1 hour" : `${h} hours`}`;
const lowest = (g, v) => Math.min(...g.options.filter((o) => !o.needs).map((o) => o.price(v)).filter(Boolean).map((p) => p[0]));
const row = (o, v, sub) => {
  const p = o.price(v); if (!p) return "";
  return `<li><label class="item" data-id="${o.id}"><input type="checkbox" name="${o.id}"><i aria-hidden="true"></i><span class="what">${(v === "show" && o.show) || o.name}${sub ? `<small>${sub}</small>` : ""}</span><span class="cost">${span(p)}</span></label></li>`;
};
const note = (o, v) => [o.h(v) ? hrs(o.h(v)) : "", o.note || ""].filter(Boolean).join(". ");
export const priceHTML = (v, open = "detailing") => GROUPS.map((g) => `<section class="group" data-g="${g.id}"${g.id === open ? " data-open" : ""}><h3><span>${g.name}</span><em>from ${$$$(lowest(g, v))}</em></h3><ul>${g.options.map((o) => row(o, v, note(o, v))).join("")}</ul></section>`).join("");

// The rows under each layer of the second concept: the same checkboxes, with what the other sizes pay noted.
const others = (o, v) => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), mine = o.price(v), S = o.price("suv"), L = o.price("large"), out = [];
  if (v === "car" && S && !same(S, mine) && !same(S, L)) out.push(`small SUVs ${span(S)}`);
  if (v !== "large" && L && !same(L, mine)) out.push(`trucks and large SUVs ${span(L)}`);
  return out.join(", ").replace(/^./, (c) => c.toUpperCase());
};
export const rowsHTML = (ids, v) => `<ul class="rows" data-opts="${ids.join(",")}">${ids.map((id) => { const o = OPTIONS.find((x) => x.id === id); return row(o, v, [note(o, v), others(o, v)].filter(Boolean).join(". ")); }).join("")}</ul>`;
