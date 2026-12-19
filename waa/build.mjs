// Builds waa/ into public/WAA. Files get content hashes, the CSS and the price list are written into the page.
//   node waa/build.mjs
import { build } from "esbuild"; import { createHash } from "node:crypto"; import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, existsSync } from "node:fs"; import { join, dirname, relative, extname, basename } from "node:path"; import { fileURLToPath } from "node:url";
import { book, VEHICLES } from "./src/config.js"; import { priceHTML } from "./src/prices.js"; import { icon, LOGO } from "./src/icons.js";
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../public/WAA"), assets = join(here, "assets"), map = {}, used = new Set();
if (existsSync(out)) rmSync(out, { recursive: true }); mkdirSync(out, { recursive: true });
const hash = (b) => createHash("sha256").update(b).digest("hex").slice(0, 8), put = (name, buf) => { const e = extname(name), f = `${basename(name, e)}.${hash(buf)}${e}`; writeFileSync(join(out, f), buf); return f; };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return f.startsWith(".") ? [] : statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(assets)) { const k = relative(assets, f); map[k] = put(k, readFileSync(f)); }
const url = (k) => { if (!map[k]) throw new Error("missing asset " + k); used.add(k); return "/WAA/" + map[k]; };
const parts = { logo: () => LOGO, prices: () => priceHTML("car"), book: () => book(), vehicles: () => Object.entries(VEHICLES).map(([k, n], i) => `<label><input type="radio" name="vehicle" value="${k}"${i ? "" : " checked"}>${n}</label>`).join("") };
const fill = (s) => s.replace(/\{\{([^}]+)\}\}/g, (_, k) => (parts[k] ? parts[k]() : k.startsWith("icon:") ? icon(k.slice(5)) : k.startsWith("book:") ? book(k.slice(5)) : url(k)));
const wraps = Object.fromEntries(Object.keys(map).filter((k) => /^img\/wrap-(?!base)/.test(k)).map((k) => [basename(k, ".webp").slice(5), url(k)]));
const js = await build({ entryPoints: [join(here, "src/main.js")], bundle: true, minify: true, format: "esm", target: ["es2022", "safari15.4"], write: false, legalComments: "none", define: { ASSETS: JSON.stringify({ wraps }) } });
map["app.js"] = put("app.js", js.outputFiles[0].contents);
const css = await build({ stdin: { contents: fill(readFileSync(join(here, "src/styles.css"), "utf8")), loader: "css" }, minify: true, write: false, target: ["chrome105", "safari15.4", "firefox115"] });
writeFileSync(join(out, "index.html"), fill(readFileSync(join(here, "src/index.html"), "utf8")).replace("/*CSS*/", () => css.outputFiles[0].text.trim()));
const spare = Object.keys(map).filter((k) => k !== "app.js" && !used.has(k)); if (spare.length) console.log("not used by the page:", spare.join(", "));
const kb = (f) => (statSync(join(out, f)).size / 1024).toFixed(0) + " KB"; console.log("page", kb("index.html"), " script", kb(map["app.js"]), " files", readdirSync(out).length);
