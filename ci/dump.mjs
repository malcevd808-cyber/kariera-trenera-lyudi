// Раскладывает модели игры на простые массивы: имя.json (описание) и имя.bin (данные)
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
const O = path.join(process.argv[2], 'dump');
fs.mkdirSync(O, { recursive: true });
const C = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
  N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function one(f, name) {
  const b = fs.readFileSync(f),
    jl = b.readUInt32LE(12),
    j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')),
    bin = b.subarray(20 + jl + 8),
    V = j.bufferViews.map(v => {
      const e = v.extensions && v.extensions.EXT_meshopt_compression;
      if (!e) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const t = new Uint8Array(e.count * e.byteStride);
      MeshoptDecoder.decodeGltfBuffer(t, e.count, e.byteStride, new Uint8Array(bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength)), e.mode, e.filter);
      return Buffer.from(t.buffer);
    }),
    out = [];
  let off = 0;
  const A = j.accessors.map(a => {
    const T = C[a.componentType],
      n = N[a.type],
      z = T.BYTES_PER_ELEMENT * n,
      r = Buffer.alloc(a.count * z);
    if (a.bufferView !== undefined) {
      const v = V[a.bufferView],
        jv = j.bufferViews[a.bufferView],
        st = jv.byteStride || jv.extensions?.EXT_meshopt_compression?.byteStride || z;
      for (let i = 0; i < a.count; i++) v.copy(r, i * z, (a.byteOffset || 0) + i * st, (a.byteOffset || 0) + i * st + z);
    }
    const o = off;
    off += r.length;
    out.push(r);
    return { o, count: a.count, n, t: a.componentType, norm: !!a.normalized };
  });
  delete j.bufferViews;
  delete j.buffers;
  j.accessors = A;
  fs.writeFileSync(path.join(O, name + '.json'), JSON.stringify(j));
  fs.writeFileSync(path.join(O, name + '.bin'), Buffer.concat(out));
}
for (const d of ['game/img/press/m', 'game/img/press/m/p', 'game/img/gala/m'])
  for (const f of fs.readdirSync(d)) if (f.endsWith('.glb')) one(path.join(d, f), f.replace('.glb', ''));
console.log(fs.readdirSync(O).length);
