// Builds waa/ into public/WAA. Assets get content hashes, CSS is inlined, the page is one request plus the bundle.
//   node waa/build.mjs
import { build } from "esbuild"; import { createHash } from "node:crypto"; import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, existsSync } from "node:fs"; import { join, dirname, relative, extname, basename } from "node:path"; import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../public/WAA"), assets = join(here, "assets"), map = {};
if (existsSync(out)) rmSync(out, { recursive: true }); mkdirSync(out, { recursive: true });
const hash = (b) => createHash("sha256").update(b).digest("hex").slice(0, 8), put = (name, buf) => { const e = extname(name), f = `${basename(name, e)}.${hash(buf)}${e}`; writeFileSync(join(out, f), buf); return f; };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return f.startsWith(".") ? [] : statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(assets)) { const k = relative(assets, f); map[k] = put(k, readFileSync(f)); }
const fill = (s) => s.replace(/\{\{([^}]+)\}\}/g, (_, k) => { if (!map[k]) throw new Error("missing asset " + k); return "/WAA/" + map[k]; });
const js = await build({ entryPoints: [join(here, "src/main.js")], bundle: true, minify: true, format: "esm", target: ["es2022", "safari16.4"], write: false, legalComments: "none", define: { ASSETS: JSON.stringify(Object.fromEntries(["car.bin", "shadow.webp"].map((k) => [k, "/WAA/" + map[k]]))) } });
map["app.js"] = put("app.js", js.outputFiles[0].contents);
const css = await build({ stdin: { contents: fill(readFileSync(join(here, "src/styles.css"), "utf8")), loader: "css" }, minify: true, write: false, target: ["chrome110", "safari16.4", "firefox115"] });
writeFileSync(join(out, "index.html"), fill(readFileSync(join(here, "src/index.html"), "utf8")).replace("/*CSS*/", () => css.outputFiles[0].text.trim()));
console.log(`WAA built: html ${(statSync(join(out, "index.html")).size / 1024).toFixed(0)} KB, js ${(js.outputFiles[0].contents.length / 1024).toFixed(0)} KB, ${Object.keys(map).length} assets`);
