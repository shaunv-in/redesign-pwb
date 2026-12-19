// Packs the Blender export for the web: cache-optimised order, meshopt codec, gzip.
//   node pack_car.mjs <dir with car.raw + car.json> <out dir>     (needs: npm i meshoptimizer)
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [src, out] = process.argv.slice(2);
const req = createRequire(process.cwd() + "/");
const { MeshoptEncoder } = await import(pathToFileURL(req.resolve("meshoptimizer")).href);
await MeshoptEncoder.ready;

const meta = JSON.parse(readFileSync(`${src}/car.json`, "utf8")), raw = readFileSync(`${src}/car.raw`);
const { stride, vcount, icount } = meta;
const V = new Uint8Array(raw.buffer, raw.byteOffset, vcount * stride), I = new Uint32Array(raw.buffer.slice(raw.byteOffset + vcount * stride, raw.byteOffset + vcount * stride + icount * 4));
const V2 = new Uint8Array(vcount * stride), I2 = new Uint16Array(icount);
for (const [name, r] of Object.entries(meta.ranges)) {
  const base = name === "proxy" || name === "wheel" ? 0 : r.vstart;      // these two are drawn (or read) from their own base, which keeps every index under 65536
  const idx = new Uint32Array(r.icount);
  for (let i = 0; i < r.icount; i++) idx[i] = I[r.istart + i] - r.vstart;
  const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true);
  if (unique !== r.vcount) throw new Error("unused vertices in range");
  for (let i = 0; i < r.vcount; i++) V2.set(V.subarray((r.vstart + i) * stride, (r.vstart + i + 1) * stride), (r.vstart + remap[i]) * stride);
  for (let i = 0; i < r.icount; i++) if ((I2[r.istart + i] = idx[i] + base) !== idx[i] + base) throw new Error(name + " index overflow");
}
const ev = MeshoptEncoder.encodeGltfBuffer(V2, vcount, stride, "ATTRIBUTES"), ei = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(I2.buffer), icount, 2, "TRIANGLES");
const head = Buffer.from(JSON.stringify({ ...meta, vbytes: ev.length, ibytes: ei.length })), len = Buffer.alloc(4);
len.writeUInt32LE(head.length);
const file = gzipSync(Buffer.concat([len, head, ev, ei]), { level: 9 });
writeFileSync(`${out}/car.bin`, file);
console.log(`raw ${(V2.length + I2.byteLength) / 1024 | 0} KB -> meshopt ${(ev.length + ei.length) / 1024 | 0} KB -> gzip ${file.length / 1024 | 0} KB`);
