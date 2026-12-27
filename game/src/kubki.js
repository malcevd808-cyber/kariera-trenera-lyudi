'use strict';
// ---------- owner's trophies: all of them from one file, a place for the Golden Ball, heavy models made lighter ----------
// The game has a prize of its own; the owner puts his model over it (key GOLD).
TRM.GOLD = { n: 5, f: 20, c: 12, w: 286, h: 560, W: 286, H: 560, my: 1 };
{
  const f = kName;
  kName = k => (k === 'GOLD' ? 'Золотой мяч' : f(k));
}
const KBI = 'kubki.json';
// a file made on the computer: a list and ready pictures of every trophy
async function kbOpen(f) {
  const L = await unzip(f, n => n === KBI || /^[A-Z0-9_]+\.webp$/i.test(n)),
    i = L.find(z => z.name === KBI);
  if (!i) return null;
  return { L, m: JSON.parse(await (await i.blob()).text()) };
}
async function kbPut(q) {
  const ok = [];
  for (const [k, x] of Object.entries(q.m)) {
    const b = [];
    for (const z of ['', '_m', '_s']) {
      const e = q.L.find(a => a.name === k + z + '.webp');
      b.push(e ? new Blob([await e.blob()], { type: 'image/webp' }) : null);
    }
    if (!b[0] || !TRM[trKey(k)]) continue;
    const y = { k, m: { n: x.n, full: 1, f: x.f, c: x.c, w: x.w, h: x.h, W: x.w, H: x.h }, b };
    await DBX.set('tr:' + k, y);
    trLoad(y);
    ok.push(k);
  }
  return ok;
}
async function kbLoad(fs) {
  modal('<h2>Мои кубки</h2><p>Читаю файл…</p>');
  await new Promise(r => setTimeout(r, 60));
  let ok = null;
  try {
    const q = await kbOpen(fs[0]);
    ok = q && (await kbPut(q));
  } catch (e) {
    console.warn(e);
  }
  if (cur().s === 'trph') render(1);
  if (!ok || !ok.length)
    return trSay(
      'Файл не подошёл',
      'Нужен файл moi-kubki.zip из «Загрузок». Одну модель загружайте через её турнир.'
    );
  modal(
    `<h2>Кубки на месте</h2><div class="kbl">${ok.map(k => `<div><span>${tro(k, '', 'data-flat="1" data-still="1"')}</span><b class="b6">${esc(trName(k))}</b></div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="b p pri" data-a="closeM">Готово</button></div>`
  );
  mountTro();
}
ACT.kbPick = () => pickF(0, kbLoad, '.zip,application/zip,application/octet-stream');
// for the screen «Кубки»: the place of the Golden Ball and the button that loads everything at once
const kbRow = () =>
  `<div class="kbr"><button class="kbg ${MTR.GOLD ? 'on' : ''}" data-a="trOne:GOLD"><span>${tro('GOLD', '', 'data-flat="1" data-still="1"')}</span><b>Золотой мяч</b><i>${MTR.GOLD ? 'Свой' : 'Кубок игры'}</i></button><div class="col"><p class="sm">Все свои кубки можно загрузить одним файлом.</p><button class="b p" data-a="kbPick">Загрузить файл с кубками</button></div></div>`;
{
  const f = SCR.trph,
    at = '<div class="sc" data-k="trph">';
  SCR.trph = a => {
    const h = f(a);
    return h.includes('kbPick') ? h : h.replace(at, at + kbRow());
  };
}
// the same file chosen for a single trophy is understood too
{
  const f = trImport;
  trImport = async (k, fs) => {
    if (fs.length === 1 && /zip/i.test(extOf(fs[0].name) + fs[0].type)) {
      let q = null;
      try {
        q = await kbOpen(fs[0]);
      } catch (e) {}
      if (q) return kbLoad(fs);
    }
    return f(k, fs);
  };
}
// ---------- a heavy model is simplified before three.js sees it, otherwise the tablet runs out of memory ----------
const KB_T = 350e3, // triangles
  KB_N = 330, // cells along the largest side
  KB_P = 2048; // side of a texture
const imgW = b =>
  new Promise(r => {
    const i = new Image(),
      u = URL.createObjectURL(b),
      e = v => {
        URL.revokeObjectURL(u);
        r(v);
      };
    i.onload = () => e(Math.max(i.naturalWidth, i.naturalHeight));
    i.onerror = () => e(0);
    i.src = u;
  });
// joins the vertices of one cell; different pieces of the texture stay apart
function kbMesh(P, N, U, I) {
  const n = P.length / 3,
    up = new Int32Array(n),
    root = i => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let i = 0; i < n; i++) up[i] = i;
  for (let i = 0; i < I.length; i += 3) {
    const a = root(I[i]),
      b = root(I[i + 1]);
    if (a !== b) up[b] = a;
    const c = root(I[i + 2]),
      d = root(a);
    if (c !== d) up[c] = d;
  }
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) {
    const j = i % 3;
    if (P[i] < lo[j]) lo[j] = P[i];
    if (P[i] > hi[j]) hi[j] = P[i];
  }
  const s = KB_N / Math.max(1e-9, hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),
    R = KB_N + 1,
    cell = new Map(),
    cl = new Map(),
    of = new Int32Array(n),
    cp = [],
    cc = [],
    vc = [],
    vs = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3],
      y = P[i * 3 + 1],
      z = P[i * 3 + 2],
      k = (((x - lo[0]) * s) | 0) + R * ((((y - lo[1]) * s) | 0) + R * (((z - lo[2]) * s) | 0));
    let c = cell.get(k);
    if (c === undefined) {
      cell.set(k, (c = cc.length));
      cc.push(0);
      cp.push(0, 0, 0);
    }
    cc[c]++;
    cp[c * 3] += x;
    cp[c * 3 + 1] += y;
    cp[c * 3 + 2] += z;
    const q = c * n + root(i);
    let v = cl.get(q);
    if (v === undefined) {
      cl.set(q, (v = vc.length));
      vc.push(c);
      vs.push(0, 0, 0, 0, 0, 0);
    }
    of[i] = v;
    const o = v * 6;
    if (N) {
      vs[o] += N[i * 3];
      vs[o + 1] += N[i * 3 + 1];
      vs[o + 2] += N[i * 3 + 2];
    }
    if (U) {
      vs[o + 3] += U[i * 2];
      vs[o + 4] += U[i * 2 + 1];
    }
    vs[o + 5]++;
  }
  const m = vc.length,
    p = new Float32Array(m * 3),
    nn = N && new Float32Array(m * 3),
    uu = U && new Float32Array(m * 2),
    ix = [];
  for (let v = 0; v < m; v++) {
    const c = vc[v],
      o = v * 6;
    for (let j = 0; j < 3; j++) p[v * 3 + j] = cp[c * 3 + j] / cc[c];
    if (N) {
      const l = Math.hypot(vs[o], vs[o + 1], vs[o + 2]) || 1;
      for (let j = 0; j < 3; j++) nn[v * 3 + j] = vs[o + j] / l;
    }
    if (U) {
      uu[v * 2] = vs[o + 3] / vs[o + 5];
      uu[v * 2 + 1] = vs[o + 4] / vs[o + 5];
    }
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = of[I[i]],
      b = of[I[i + 1]],
      c = of[I[i + 2]];
    if (vc[a] !== vc[b] && vc[b] !== vc[c] && vc[a] !== vc[c]) ix.push(a, b, c);
  }
  return { p, n: nn, u: uu, i: new Uint32Array(ix) };
}
// takes a GLB, returns a lighter one; a file of an unusual kind comes back as it was
async function kbSlim(b) {
  const h = new DataView(await b.slice(0, 20).arrayBuffer());
  if (h.byteLength < 20 || h.getUint32(0, true) !== 0x46546c67) return b;
  const jl = h.getUint32(12, true),
    J = JSON.parse(await b.slice(20, 20 + jl).text()),
    o = 28 + jl,
    V = J.bufferViews || [],
    A = J.accessors || [],
    M = (J.meshes || []).flatMap(m => m.primitives);
  if (!M.length || (J.buffers || []).length !== 1 || J.buffers[0].uri || (J.skins || []).length) return b;
  const cut = v => b.slice(o + (v.byteOffset || 0), o + (v.byteOffset || 0) + v.byteLength),
    cnt = p => A[p.indices ?? p.attributes.POSITION].count / 3,
    W = [];
  for (const i of J.images || []) W.push(i.bufferView == null ? 0 : await imgW(cut(V[i.bufferView])));
  const hv = M.reduce((s, p) => s + cnt(p), 0) > KB_T,
    fine = (a, t, c) => {
      const v = a && V[a.bufferView];
      return a && v && !a.sparse && t.includes(a.componentType) && a.type === c;
    },
    ok = M.every(
      p =>
        (p.mode ?? 4) === 4 &&
        !p.targets &&
        !p.extensions &&
        fine(A[p.indices], [5123, 5125], 'SCALAR') &&
        fine(A[p.attributes.POSITION], [5126], 'VEC3') &&
        (p.attributes.NORMAL == null || fine(A[p.attributes.NORMAL], [5126], 'VEC3')) &&
        (p.attributes.TEXCOORD_0 == null || fine(A[p.attributes.TEXCOORD_0], [5126], 'VEC2'))
    );
  if (!ok || (!hv && !W.some(w => w > KB_P))) return b;
  const num = async (i, n) => {
      if (i == null) return null;
      const a = A[i],
        v = V[a.bufferView],
        T = a.componentType === 5126 ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array,
        e = T.BYTES_PER_ELEMENT,
        st = v.byteStride || e * n,
        s = o + (v.byteOffset || 0) + (a.byteOffset || 0),
        B = await b.slice(s, s + st * (a.count - 1) + e * n).arrayBuffer();
      if (st === e * n) return new T(B);
      const D = new DataView(B),
        r = new T(a.count * n);
      for (let j = 0; j < r.length; j++) {
        const q = ((j / n) | 0) * st + (j % n) * e;
        r[j] =
          e === 2 ? D.getUint16(q, true) : T === Float32Array ? D.getFloat32(q, true) : D.getUint32(q, true);
      }
      return r;
    },
    bin = [],
    nV = [],
    nA = [];
  let pos = 0;
  const put = (d, x = {}) => {
      const l = d.size ?? d.byteLength,
        pad = (4 - (l % 4)) % 4;
      bin.push(d);
      if (pad) bin.push(new Uint8Array(pad));
      nV.push({ buffer: 0, byteOffset: pos, byteLength: l, ...x });
      pos += l + pad;
      return nV.length - 1;
    },
    acc = (d, t, type, x) => {
      nA.push({
        bufferView: put(d),
        componentType: t,
        count: d.length / { SCALAR: 1, VEC2: 2, VEC3: 3 }[type],
        type,
        ...x,
      });
      return nA.length - 1;
    };
  for (const p of M) {
    let m = {
      p: await num(p.attributes.POSITION, 3),
      n: await num(p.attributes.NORMAL, 3),
      u: await num(p.attributes.TEXCOORD_0, 2),
      i: await num(p.indices, 1),
    };
    if (hv) m = kbMesh(m.p, m.n, m.u, m.i);
    const mn = [1e9, 1e9, 1e9],
      mx = [-1e9, -1e9, -1e9];
    m.p.forEach((v, i) => {
      mn[i % 3] = Math.min(mn[i % 3], v);
      mx[i % 3] = Math.max(mx[i % 3], v);
    });
    p.attributes = { POSITION: acc(m.p, 5126, 'VEC3', { min: mn, max: mx }) };
    if (m.n) p.attributes.NORMAL = acc(m.n, 5126, 'VEC3');
    if (m.u) p.attributes.TEXCOORD_0 = acc(m.u, 5126, 'VEC2');
    p.indices = acc(m.i, m.i instanceof Uint16Array ? 5123 : 5125, 'SCALAR');
    await new Promise(r => setTimeout(r));
  }
  for (let i = 0; i < W.length; i++) {
    const im = J.images[i];
    if (im.bufferView == null) continue;
    let d = cut(V[im.bufferView]);
    if (W[i] > KB_P) {
      // the browser unpacks one picture at a time and gives the memory back at once
      const a = await createImageBitmap(new Blob([d], { type: im.mimeType })),
        k = KB_P / W[i],
        c = document.createElement('canvas');
      c.width = Math.round(a.width * k);
      c.height = Math.round(a.height * k);
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(a, 0, 0, c.width, c.height);
      a.close();
      d = await new Promise(r => c.toBlob(r, im.mimeType, 0.93));
      c.width = c.height = 1;
    }
    im.bufferView = put(d);
  }
  J.bufferViews = nV;
  J.accessors = nA;
  J.buffers = [{ byteLength: pos }];
  delete J.animations;
  let t = new TextEncoder().encode(JSON.stringify(J));
  if (t.length % 4) {
    const q = new Uint8Array(t.length + 4 - (t.length % 4)).fill(32);
    q.set(t);
    t = q;
  }
  const H = new Uint32Array([0x46546c67, 2, 28 + t.length + pos, t.length, 0x4e4f534a]);
  return new Blob([H, t, new Uint32Array([pos, 0x004e4942]), ...bin], { type: 'model/gltf-binary' });
}
{
  const f = trStage;
  trStage = async (k, L) => {
    for (const x of L)
      if (extOf(x.name) === 'glb' && x.blob && x.blob.size > 6e6) {
        modal(`<h2>${esc(trName(k))}</h2><p>Модель большая, облегчаю её для планшета…</p>`);
        await new Promise(r => setTimeout(r, 60));
        try {
          x.blob = await kbSlim(x.blob);
        } catch (e) {
          console.warn(e);
        }
      }
    return f(k, L);
  };
}
