'use strict';
// ---------- player portraits: a head from the set (img/bu/list.js) on a body in the kit of the club ----------
// One camera for every picture, metres on the plane of the face. The body picture covers BUW, a head picture BUH
const BUW = { x: -0.51, t: 1.96, w: 1.02, h: 2 },
  BUH = { x: -0.23, t: 1.885, w: 0.46, h: 0.46 },
  // what each portrait shows: list, half length, full height, from behind, big head and shoulders
  BUV = {
    s: { v: 'calm', x: -0.265, t: 1.885, w: 0.53, h: 0.53 },
    m: { v: 'calm', x: -0.51, t: 2.03, w: 1.02, h: 1.02 },
    f: { v: 'calm', x: -0.38, t: 2.16, w: 0.76, h: 1.92 },
    b: { v: 'back', x: -0.4, t: 2.03, w: 0.8, h: 1.16 },
    h: { v: 'calm', x: -0.3, t: 1.9, w: 0.6, h: 0.6 },
  };
const BUB = {},
  BUI = {},
  BUK = new Map(),
  BUM = new Map();
let BUR = 0;
const buGet = id => BU.find(e => e.id === id);
// tint for the arms: cheeks and nose of the picture against the skin on the kit sheet
function buTone(i) {
  const d = px(i, 40, 40);
  let r = 0,
    g = 0,
    b = 0,
    n = 0;
  for (let y = 17; y < 23; y++)
    for (let x = 16; x < 24; x++) {
      const k = (y * 40 + x) * 4;
      if (d[k + 3] < 200) continue;
      r += d[k];
      g += d[k + 1];
      b += d[k + 2];
      n++;
    }
  return n ? [r / n / 203, g / n / 146, b / n / 118].map(v => clamp(v, 0.2, 1)) : [1, 1, 1];
}
async function buLoad() {
  const get = async e => {
    const [i, k] = await Promise.all([
      loadImg(`bu/${e.id}.webp`),
      e.back ? loadImg(`bu/${e.id}_b.webp`) : null,
    ]);
    if (i) BUI[e.id] = { i, k, sk: e.sk || buTone(i) };
  };
  const body = async v => {
    const L = await Promise.all(['b', 'd', 'u', 'f', 's'].map(k => loadImg(`bu/body/${v}_${k}.webp`)));
    if (L.every(Boolean)) BUB[v] = { b: L[0], d: L[1], u: L[2], f: L[3], s: L[4] };
  };
  await Promise.all([kitBase(), body('calm'), body('back'), ...BU.map(get)]);
  BUR = BUB.calm && BUB.back && KBASE && Object.keys(BUI).length ? 1 : 0;
}
// the face stays with the player: kept in the save, so new faces in the set do not change the old ones.
// While the set is not complete (BUFULL in list.js) nothing is written to the save
function faceOf(p) {
  if (p.fc && BUI[p.fc] && buGet(p.fc)) return p.fc;
  const k = '|' + pkey(p);
  let b = null,
    bv = -1;
  for (const e of BU) {
    if (e.off || !BUI[e.id]) continue;
    const v = hash(e.id + k);
    if (v > bv) {
      bv = v;
      b = e.id;
    }
  }
  if (!b) b = Object.keys(BUI)[0];
  if (BUFULL) p.fc = b;
  return b;
}
// back of the head: own or of the closest face that has one
function buBack(id) {
  const F = BUI[id];
  if (F.k) return F.k;
  let b = null,
    bv = 1e9;
  for (const e of BU) {
    const q = BUI[e.id];
    if (!q || !q.k) continue;
    const v = q.sk.reduce((s, x, i) => s + Math.abs(x - F.sk[i]), 0);
    if (v < bv) {
      bv = v;
      b = q.k;
    }
  }
  return b;
}
const cut = (i, R, w, h, sm) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }),
    k = w / R.w;
  x.imageSmoothingEnabled = sm !== false;
  if (sm !== false) x.imageSmoothingQuality = 'high';
  x.drawImage(i, (BUW.x - R.x) * k, (R.t - BUW.t) * k, BUW.w * k, BUW.h * k);
  return c;
};
// layers of the body. The cloth is counted finer than it is shown, so stripes and numbers have clean edges.
// The small size is used all the time and stays in memory
function buData(z, w, h) {
  const k = z + w;
  if (BUM.has(k)) return BUM.get(k);
  const R = BUV[z],
    B = BUB[R.v],
    W = z === 's' ? w * 2 : Math.round((R.w * B.b.width) / BUW.w),
    H = Math.round((W * R.h) / R.w),
    rd = (n, sm) => cut(B[n], R, W, H, sm).getContext('2d').getImageData(0, 0, W, H).data,
    o = { W, H, b: rd('b'), d: rd('d'), u: rd('u', false), f: cut(B.f, R, w, h), s: cut(B.s, R, w, h) };
  if (z !== 's') for (const q of BUM.keys()) if (q[0] !== 's' && q[0] !== 'h') BUM.delete(q);
  BUM.set(k, o);
  return o;
}
function buAtlas(k, c, sk, no, nm, z) {
  const key = [
    z,
    k.c,
    k.d,
    k.p + (k.sg || ''),
    k.sh || '',
    c.ab,
    c.k0 || c.n,
    sk ? sk.map(v => v.toFixed(2)) : '',
    no,
    nm,
  ].join('|');
  let r = BUK.get(key);
  if (r) return r;
  const cv = kitSheet(sk || [1, 1, 1], k, { no, nm, z, rd: 1 }),
    x = cv.getContext('2d', { willReadFrequently: true });
  if (c.ab) drawBadge(x, c, 568, 615, 44);
  r = x.getImageData(0, 0, cv.width, cv.height).data;
  if (BUK.size > (z < 1 ? 12 : 5)) BUK.delete(BUK.keys().next().value);
  BUK.set(key, r);
  return r;
}
function buBody(D, T, z) {
  const { b, d, u, W: w, H: h } = D,
    N = 1024 * z,
    L = N * 4,
    e = N / 4096,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d'),
    o = x.createImageData(w, h),
    O = o.data,
    M = 4095 / 2;
  for (let i = 0; i < b.length; i += 4) {
    const a = b[i + 3];
    if (!a) continue;
    const U = ((u[i] << 4) | (u[i + 1] >> 4)) * e - 0.5,
      V = (4095 - (((u[i + 1] & 15) << 8) | u[i + 2])) * e - 0.5,
      x0 = U < 0 ? 0 : U > N - 2 ? N - 2 : U | 0,
      y0 = V < 0 ? 0 : V > N - 2 ? N - 2 : V | 0,
      fx = clamp(U - x0, 0, 1),
      fy = clamp(V - y0, 0, 1),
      q = (y0 * N + x0) * 4,
      w0 = (1 - fx) * (1 - fy),
      w1 = fx * (1 - fy),
      w2 = (1 - fx) * fy,
      w3 = fx * fy;
    for (let c = 0; c < 3; c++) {
      const ld = SQ2[d[i + c]],
        lb = SQ2[b[i + c]],
        f =
          ld +
          (lb > ld
            ? (GAM[T[q + c]] * w0 +
                GAM[T[q + 4 + c]] * w1 +
                GAM[T[q + L + c]] * w2 +
                GAM[T[q + L + 4 + c]] * w3) *
              (lb - ld) *
              1.18
            : 0);
      O[i + c] = TONE[f * M > 4095 ? 4095 : (f * M) | 0];
    }
    O[i + 3] = a;
  }
  x.putImageData(o, 0, 0);
  return cv;
}
// z: which portrait (BUV), o: w width, gk, k colours, no number, nm name. Gives a picture address like kitImg
function buKey(p, c, z, o) {
  const k = o.k || (o.gk ? GKK(c) : kitOf(c)),
    w = Math.round((o.w || 200) * KS());
  return [
    'bu',
    z,
    faceOf(p),
    w,
    k.c,
    k.d,
    k.p + (k.sg || ''),
    c.ab,
    c.k0 || c.n,
    z === 'f' || z === 'b' ? o.no || '' : '',
    z === 'b' ? o.nm || '' : '',
  ].join('|');
}
function buDraw(p, c, z, o) {
  const R = BUV[z],
    id = faceOf(p),
    F = BUI[id],
    E = buGet(id) || {},
    k = o.k || (o.gk ? GKK(c) : kitOf(c)),
    big = z !== 's',
    w = Math.min(big ? 1300 : 400, Math.round((o.w || 200) * KS())),
    h = Math.round((w * R.h) / R.w),
    D = buData(z, w, h),
    n = z === 'f' || z === 'b' ? 2 : z === 's' ? 0.5 : 1,
    no = n > 1 ? o.no || '' : '',
    B = buBody(D, buAtlas(k, c, big && z !== 'h' ? F.sk : null, no, z === 'b' ? o.nm || '' : '', n), n),
    cv = document.createElement('canvas'),
    H = document.createElement('canvas'),
    m = w / R.w,
    s = E.s || 1,
    a = BUH.w * m * s;
  H.width = cv.width = w;
  H.height = cv.height = h;
  const x = H.getContext('2d'),
    y = cv.getContext('2d');
  y.imageSmoothingQuality = 'high';
  y.drawImage(B, 0, 0, w, h);
  x.imageSmoothingQuality = 'high';
  x.drawImage(
    z === 'b' ? buBack(id) : F.i,
    (BUH.x - R.x) * m - (a - BUH.w * m) / 2 + (z === 'b' ? 0 : E.x || 0) * a,
    (R.t - BUH.t) * m - (a - BUH.h * m) / 2 + (z === 'b' ? 0 : E.y || 0) * a,
    a,
    a
  );
  x.globalCompositeOperation = 'source-atop';
  x.drawImage(D.s, 0, 0);
  x.globalCompositeOperation = 'destination-out';
  x.drawImage(D.f, 0, 0);
  y.drawImage(H, 0, 0);
  return cv;
}
function buImg(p, c, z, o) {
  const key = buKey(p, c, z, o);
  let r = KC.get(key);
  if (r) return r;
  r = buDraw(p, c, z, o).toDataURL('image/webp', 0.92);
  if (KC.size > 260) KC.delete(KC.keys().next().value);
  KC.set(key, r);
  return r;
}
// small portraits of the lists are packed aside, so the list does not stumble
const buSmall = (p, c, o, key) => {
  const r = KC.get(key);
  if (r) return r;
  const cv = buDraw(p, c, 's', o);
  return new Promise(f =>
    cv.toBlob(
      b => {
        const u = b ? URL.createObjectURL(b) : cv.toDataURL('image/webp', 0.92);
        if (KC.size > 260) KC.delete(KC.keys().next().value);
        KC.set(key, u);
        f(u);
      },
      'image/webp',
      0.92
    )
  );
};
// the only way to get a portrait. A photo of the owner always wins, silhouettes stay as a spare
const NOC = { n: 'fa', ab: '', c1: '#59636F', c2: '#C9D2DC', pat: 's' },
  buOn = () => BUR && SET.sil !== 1;
const KVN = { s: 'bust', m: 'bust', f: 'hero', b: 'back' };
function bust(p, z, o = {}) {
  const ph = PH[pkey(p)],
    c = o.c || NOC;
  if (ph && z === 's') return ph;
  if (!buOn()) return kitImg(KVN[z], c, { ...o, w: o.kw || o.w, crop: z === 's' });
  return buImg(p, c, z, o);
}
// the same as an attribute of <img>: the screen opens at once, the picture is put in right after it
function bustLazy(p, z, o) {
  const c = o.c || NOC,
    ph = z === 's' && PH[pkey(p)];
  if (ph) return `src="${ph}"`;
  if (!buOn()) return kitLazy(KVN[z], c, { ...o, w: o.kw || o.w, crop: z === 's' });
  const k = buKey(p, c, z, o),
    r = KC.get(k);
  if (r) return `src="${r}"`;
  KLQ.set(k, () => (z === 's' ? buSmall(p, c, o, k) : buImg(p, c, z, o)));
  return `src="${KL0}" data-kl="${esc(k)}"`;
}
