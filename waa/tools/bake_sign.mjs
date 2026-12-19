// Solves the door reflection backwards. For an eye point and a rectangle on the door, find where each point of that
// rectangle looks to on the light plane. Lighting the plane with that warp makes the words read straight from that eye.
//   node bake_sign.mjs <car.bin> <out.json>
import { readFileSync, writeFileSync } from "node:fs"; import { gunzipSync } from "node:zlib";
import { MeshoptDecoder } from "../src/meshopt_decoder.mjs";
await MeshoptDecoder.ready;
const buf = gunzipSync(readFileSync(process.argv[2])), n = buf.readUInt32LE(0), m = JSON.parse(buf.subarray(4, 4 + n));
const vb = new Uint8Array(m.vcount * 12), ib = new Uint8Array(m.icount * 2);
MeshoptDecoder.decodeGltfBuffer(vb, m.vcount, 12, buf.subarray(4 + n, 4 + n + m.vbytes), "ATTRIBUTES"); MeshoptDecoder.decodeGltfBuffer(ib, m.icount, 2, buf.subarray(4 + n + m.vbytes, 4 + n + m.vbytes + m.ibytes), "TRIANGLES");
const s = new Int16Array(vb.buffer), I = new Uint16Array(ib.buffer), k = m.scale / 32767, r = m.ranges.paint, tri = [];
const P = (i) => [s[i * 6] * k, s[i * 6 + 1] * k, s[i * 6 + 2] * k], N = (i) => { let x = s[i * 6 + 4] / 32767, y = s[i * 6 + 5] / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
for (let i = r.istart; i < r.istart + r.icount; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], A = P(a), B = P(b), C = P(c); if (Math.max(A[0], B[0], C[0]) < 0.8) continue; tri.push([A, B, C, N(a), N(b), N(c)]); }
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
function hit(o, d) { let best = 1e9, out = null; for (const [A, B, C, na, nb, nc] of tri) { const e1 = sub(B, A), e2 = sub(C, A), p = cross(d, e2), det = dot(e1, p); if (Math.abs(det) < 1e-10) continue; const iv = 1 / det, t = sub(o, A), u = dot(t, p) * iv; if (u < 0 || u > 1) continue; const q = cross(t, e1), v = dot(d, q) * iv; if (v < 0 || u + v > 1) continue; const h = dot(e2, q) * iv; if (h > 0 && h < best) { best = h; out = norm([0, 1, 2].map((i) => na[i] * (1 - u - v) + nb[i] * u + nc[i] * v)); } } return out && { p: o.map((x, i) => x + d[i] * best), n: out }; }
// light plane: x = 6.1, u runs toward the tail (-z), v runs up
export function solve({ eye, rect: [z0, z1, y0, y1], nu, nv, plane: { x, cz, cy, hz, hy } }) {
  const g = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const z = z0 + ((z1 - z0) * i) / nu, y = y0 + ((y1 - y0) * j) / nv; const h = hit(eye, norm(sub([1.05, y, z], eye))); if (!h) { g.push(null); continue; } const d = norm(sub(h.p, eye)), R = sub(d, h.n.map((c) => 2 * dot(d, h.n) * c)), t = (x - h.p[0]) / R[0], q = h.p.map((c, a) => c + R[a] * t); g.push([(cz - q[2]) / hz, (q[1] - cy) / hy]); } return g; }
const out = {};
for (const [name, cfg] of Object.entries(JSON.parse(readFileSync(new URL("./sign.config.json", import.meta.url))))) {
  const g = solve(cfg); const us = g.filter(Boolean); console.log(name, "hits", us.length, "/", g.length, "u", Math.min(...us.map((a) => a[0])).toFixed(2), Math.max(...us.map((a) => a[0])).toFixed(2), "v", Math.min(...us.map((a) => a[1])).toFixed(2), Math.max(...us.map((a) => a[1])).toFixed(2));
  if (process.argv[4]) for (let j = cfg.nv; j >= 0; j--) console.log(Array.from({ length: cfg.nu + 1 }, (_, i) => i).filter((i) => i % 4 === 0).map((i) => { const c = g[j * (cfg.nu + 1) + i]; return c ? `${c[0].toFixed(2)},${c[1].toFixed(2)}` : "--"; }).join("  "));
  let bad = 0; for (let j = 0; j <= cfg.nv; j++) for (let i = 0; i < cfg.nu; i++) { const a = g[j * (cfg.nu + 1) + i], b = g[j * (cfg.nu + 1) + i + 1]; if (a && b && b[0] <= a[0]) bad++; } let badv = 0; for (let j = 0; j < cfg.nv; j++) for (let i = 0; i <= cfg.nu; i++) { const a = g[j * (cfg.nu + 1) + i], b = g[(j + 1) * (cfg.nu + 1) + i]; if (a && b && b[1] <= a[1]) badv++; } console.log("  folds: across", bad, "up", badv);
  out[name] = { ...cfg, g: g.flatMap((c) => (c ? c.map((v) => Math.round(v * 1000) / 1000) : [null, null])) };
}
writeFileSync(process.argv[3], JSON.stringify(out));
