// Local copy of the live setup: the real middleware in front of public/.   node waa/dev.mjs   ->  http://localhost:4175/WAA
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize, dirname } from "node:path"; import { fileURLToPath } from "node:url"; import middleware, { config } from "../middleware.js";
const root = join(dirname(fileURLToPath(import.meta.url)), "../public"), port = +(process.argv[2] || 4175), T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4", ".bin": "application/octet-stream", ".json": "application/json" };
const match = (p) => config.matcher.some((m) => (m.endsWith("/:path*") ? p.startsWith(m.slice(0, -6)) : p === m));
createServer(async (q, r) => {
  const url = new URL(q.url, `http://${q.headers.host}`); let body; if (q.method === "POST") { const c = []; for await (const x of q) c.push(x); body = Buffer.concat(c); }
  if (match(url.pathname)) { const res = await middleware(new Request(url, { method: q.method, headers: q.headers, body })); if (res) { r.writeHead(res.status, Object.fromEntries(res.headers)); return r.end(Buffer.from(await res.arrayBuffer())); } }
  let p = normalize(decodeURIComponent(url.pathname)); if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join(root, p)), h = { "content-type": T[extname(p)] || "application/octet-stream", "cache-control": "no-cache", "accept-ranges": "bytes" }, rg = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ""); if (rg) { const s = +rg[1], e = rg[2] ? +rg[2] : b.length - 1; r.writeHead(206, { ...h, "content-range": `bytes ${s}-${e}/${b.length}` }); return r.end(b.subarray(s, e + 1)); } r.writeHead(200, h); r.end(b); } catch { r.writeHead(404); r.end("Not found"); }
}).listen(port, () => console.log(`http://localhost:${port}/WAA`));
