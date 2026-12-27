'use strict';
// ---------- images ----------
const IMGS = {},
  OWN = {};
function loadImg(s) {
  return (
    IMGS[s] ||
    (IMGS[s] = new Promise(r => {
      const i = new Image();
      i.onload = () => r(i);
      i.onerror = () => {
        delete IMGS[s];
        r(null);
      };
      i.src = OWN[s] || 'img/' + s;
    }))
  );
}
const SQ2 = new Float32Array(256),
  GAM = new Float32Array(256),
  TONE = new Uint8ClampedArray(4096);
for (let i = 0; i < 256; i++) {
  SQ2[i] = (i / 255) * (i / 255);
  GAM[i] = Math.pow(i / 255, 2.2);
}
for (let i = 0; i < 4096; i++) {
  const x = (i / 4095) * 2 * 1.15,
    v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  TONE[i] = Math.pow(clamp(v, 0, 1), 1 / 2.2) * 255 + 0.5;
}
function px(img, w, h, sm) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = sm !== false;
  if (sm !== false) x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}
// ---------- crest on canvas ----------
function drawBadge(x, c, cx, cy, s) {
  const I = CRI[crKey(c)];
  if (I && I.complete && I.width) {
    const q = Math.min((s * 1.15) / I.width, (s * 1.15) / I.height);
    x.drawImage(I, cx - (I.width * q) / 2, cy - (I.height * q) / 2, I.width * q, I.height * q);
    return;
  }
  const k = s / 40,
    p = new Path2D(SHP[hash(c.k0 || c.n) % 5]);
  x.save();
  x.translate(cx - s / 2, cy - s / 2);
  x.scale(k, k);
  x.save();
  x.clip(p);
  x.fillStyle = c.c1;
  x.fillRect(0, 0, 40, 40);
  if (c.pat === 'v') {
    x.fillStyle = c.c2;
    for (let i = 4; i < 40; i += 8) x.fillRect(i, 0, 4, 40);
  } else if (c.pat === 'h') {
    x.fillStyle = c.c2;
    for (let i = 5; i < 40; i += 10) x.fillRect(0, i, 40, 5);
  } else if (c.pat === 'b') {
    x.fillStyle = c.c2;
    x.fillRect(20, 0, 20, 40);
  }
  x.fillStyle = c.c2;
  x.fillRect(0, 14, 40, 12.5);
  x.fillStyle = ink(c.c2);
  x.font = '800 12px "Sofia Sans Extra Condensed",sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.fillText((c.ab || '').slice(0, 3), 20, 24.3);
  x.restore();
  x.strokeStyle = mixc(lum(c.c1) > 0.42 ? c.c1 : c.c1, '#000000', 0.4);
  x.lineWidth = 1.8;
  x.stroke(p);
  x.restore();
}
// ---------- kit texture atlas (1024) ----------
let shortsOf = k => {
  const a = k.c,
    b = k.d;
  if (k.sh) return k.sh;
  if (k.p === 's') return cdist(a, b) > 90 && (lum(b) > 0.62 || lum(b) < 0.12) ? b : a;
  return lum(b) < lum(a) ? b : a;
};
function kitAtlas(k, c, no, nm) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const x = cv.getContext('2d', { willReadFrequently: true }),
    A = k.c,
    B = k.d;
  x.fillStyle = A;
  x.fillRect(0, 0, 1024, 1024);
  for (const ox of [0, 512]) {
    x.save();
    x.beginPath();
    x.rect(ox, 0, 512, 512);
    x.clip();
    x.fillStyle = B;
    if (k.p === 'v') {
      const w = 50;
      for (let i = -6; i < 7; i++) if (i & 1) x.fillRect(ox + 256 - w / 2 + i * w, 0, w, 512);
    } else if (k.p === 'h') {
      for (let y = 34; y < 512; y += 140) x.fillRect(ox, y, 512, 70);
    } else if (k.p === 'b') x.fillRect(ox ? ox : 256, 0, 256, 512);
    else if (k.p === 'c') x.fillRect(ox + 206, 0, 100, 512);
    else if (k.p === 'q') {
      x.fillRect(ox, 0, 256, 250);
      x.fillRect(ox + 256, 250, 256, 262);
    } else if (k.p === 'd') {
      x.save();
      x.translate(ox + 256, 250);
      x.rotate(ox ? -0.72 : 0.72);
      x.fillRect(-420, -34, 840, 68);
      x.restore();
    } else {
      x.globalAlpha = 0.1;
      x.fillStyle = lum(A) > 0.4 ? '#000' : '#fff';
      for (let i = 0; i < 9; i++) x.fillRect(ox + 20 + i * 56, 0, 18, 512);
      x.globalAlpha = 1;
    }
    x.restore();
  }
  const S = shortsOf(k);
  x.fillStyle = S;
  x.fillRect(0, 512, 540, 320);
  x.fillStyle = cdist(S, A) > 60 ? A : B;
  x.fillRect(0, 532, 18, 300);
  x.fillRect(494, 532, 40, 300);
  x.fillStyle = A;
  x.fillRect(560, 540, 380, 484);
  x.fillStyle = B;
  x.fillRect(560, 566, 380, 34);
  x.fillRect(560, 614, 380, 12);
  x.fillStyle = B;
  x.fillRect(940, 960, 84, 64);
  x.fillStyle = '#15181c';
  x.fillRect(540, 960, 30, 64);
  if (c) drawBadge(x, c, 256 + 48, 178, 50);
  x.textAlign = 'center';
  if (no) {
    const busy = k.p !== 's',
      ic = ink(A);
    x.fillStyle = ic;
    x.strokeStyle = ic === '#FFFFFF' ? '#10151b' : '#FFFFFF';
    x.lineJoin = 'round';
    x.lineWidth = busy ? 16 : 0;
    x.font = '800 210px "Sofia Sans Extra Condensed",sans-serif';
    x.textBaseline = 'alphabetic';
    if (busy) x.strokeText(no, 768, 342);
    x.fillText(no, 768, 342);
    if (nm) {
      let f = 56;
      x.font = `800 ${f}px "Sofia Sans Extra Condensed",sans-serif`;
      const w = x.measureText(nm).width;
      if (w > 230) x.font = `800 ${(f * 230) / w}px "Sofia Sans Extra Condensed",sans-serif`;
      x.lineWidth = busy ? 8 : 0;
      if (busy) x.strokeText(nm.toUpperCase(), 768, 146);
      x.fillText(nm.toUpperCase(), 768, 146);
    }
    x.fillStyle = ink(S);
    x.lineWidth = 0;
    x.font = '800 62px "Sofia Sans Extra Condensed",sans-serif';
    x.fillText(no, 180, 640);
  }
  return x.getImageData(0, 0, 1024, 1024).data;
}
// ---------- kit renders ----------
const KV = {};
async function kitView(v) {
  const [b, d, u] = await Promise.all(['b', 'd', 'u'].map(k => loadImg(`kit/${v}_${k}.webp`)));
  if (!b || !d || !u) return;
  KV[v] = { b, d, u, w: b.width, h: b.height, s: {} };
}
function kvData(v, w) {
  const V = KV[v];
  if (!V) return null;
  const h = Math.round((w * V.h) / V.w);
  return V.s[w] || (V.s[w] = { w, h, b: px(V.b, w, h), d: px(V.d, w, h), u: px(V.u, w, h, false) });
}
function composeKit(v, T, w) {
  const D = kvData(v, w);
  if (!D) return null;
  const { b, d, u, h } = D,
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
    const U = ((u[i] << 4) | (u[i + 1] >> 4)) * 0.25 - 0.5,
      V = (4095 - (((u[i + 1] & 15) << 8) | u[i + 2])) * 0.25 - 0.5,
      x0 = U < 0 ? 0 : U > 1022 ? 1022 : U | 0,
      y0 = V < 0 ? 0 : V > 1022 ? 1022 : V | 0,
      fx = clamp(U - x0, 0, 1),
      fy = clamp(V - y0, 0, 1),
      q = (y0 * 1024 + x0) * 4,
      w0 = (1 - fx) * (1 - fy),
      w1 = fx * (1 - fy),
      w2 = (1 - fx) * fy,
      w3 = fx * fy;
    for (let c = 0; c < 3; c++) {
      const lb = SQ2[b[i + c]],
        ld = SQ2[d[i + c]];
      let f = ld;
      if (lb > ld)
        f +=
          (GAM[T[q + c]] * w0 +
            GAM[T[q + 4 + c]] * w1 +
            GAM[T[q + 4096 + c]] * w2 +
            GAM[T[q + 4100 + c]] * w3) *
          (lb - ld) *
          1.25;
      O[i + c] = TONE[f * M > 4095 ? 4095 : (f * M) | 0];
    }
    O[i + 3] = a;
  }
  x.putImageData(o, 0, 0);
  return cv;
}
const KC = new Map();
const KS = () => (TBL() && (window.devicePixelRatio || 1) > 1.3 ? 1.5 : 1),
  kw = (v, w) => Math.min(KV[v] ? KV[v].w : 9999, Math.round(w * KS()));
let kitOf = c => ({ c: c.c1, d: c.c2, p: c.pat });
let GKK = c => {
  const g = ['#E9C21A', '#F07F2E', '#7E57D6', '#1FA98B'].sort(
    (p, q) => Math.min(cdist(q, c.c1), cdist(q, c.c2)) - Math.min(cdist(p, c.c1), cdist(p, c.c2))
  )[0];
  return { c: g, d: '#15181c', p: 's', sh: '#15181c' };
};
function kitImg(v, c, o = {}) {
  const k = o.k || (o.gk ? GKK(c) : kitOf(c)),
    w = kw(v, o.w || 320),
    key = [
      v,
      w,
      k.c,
      k.d,
      k.p + (k.sg || ''),
      c.ab,
      c.k0 || c.n,
      o.no || '',
      o.nm || '',
      o.crop ? 1 : 0,
    ].join('|');
  let r = KC.get(key);
  if (r) return r;
  let cv = composeKit(v, kitAtlas(k, c, o.no, o.nm), w);
  if (!cv) return '';
  if (o.crop) {
    const q = document.createElement('canvas'),
      z = w * 0.44;
    q.width = q.height = Math.round(z);
    q.getContext('2d').drawImage(cv, w * 0.5 - z / 2, cv.height * 0.205, z, z, 0, 0, z, z);
    cv = q;
  }
  r = cv.toDataURL('image/webp', 0.92);
  if (KC.size > 260) {
    const f = KC.keys().next().value;
    KC.delete(f);
  }
  KC.set(key, r);
  return r;
}
// small list portraits are filled in after the screen is shown, a few per frame
const kitKey = (v, c, o) => {
  const k = o.k || (o.gk ? GKK(c) : kitOf(c));
  return [
    v,
    kw(v, o.w || 320),
    k.c,
    k.d,
    k.p + (k.sg || ''),
    c.ab,
    c.k0 || c.n,
    o.no || '',
    o.nm || '',
    o.crop ? 1 : 0,
  ].join('|');
};
const KLQ = new Map();
// an empty dot while the picture is being drawn: without it the browser shows a frame
const KL0 = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
let klT = 0;
function kitLazy(v, c, o) {
  const k = kitKey(v, c, o),
    r = KC.get(k);
  if (r) return `src="${r}"`;
  KLQ.set(k, [v, c, o]);
  return `src="${KL0}" data-kl="${esc(k)}"`;
}
// pictures near the screen are drawn in short portions, the rest waits for the scroll
function mountKl() {
  clearTimeout(klT);
  const W = innerWidth,
    H = innerHeight,
    see = e => {
      const r = e.getBoundingClientRect();
      if (!r.width || r.bottom < -H * 0.4 || r.top > H * 1.4 || r.right < -W || r.left > W * 2) return 2;
      return r.bottom > 0 && r.top < H && r.right > 0 && r.left < W ? 0 : 1;
    },
    L = [...document.querySelectorAll('img[data-kl]')]
      .map(e => [see(e), e])
      .filter(x => x[0] < 2)
      .sort((a, b) => a[0] - b[0])
      .map(x => x[1]);
  let i = 0;
  const go = () => {
    const t = performance.now();
    while (i < L.length && performance.now() - t < 7) {
      const e = L[i++],
        k = e.dataset.kl,
        q = KLQ.get(k);
      if (!q || !e.isConnected) continue;
      const r = typeof q === 'function' ? q() : kitImg(...q);
      if (typeof r === 'string') e.src = r;
      else r.then(u => e.dataset.kl === undefined && (e.src = u));
      e.removeAttribute('data-kl');
    }
    if (i < L.length) klT = setTimeout(go, 6);
  };
  if (L.length) klT = setTimeout(go, 0);
}
document.addEventListener(
  'scroll',
  () => {
    if (!KLQ.size) return;
    clearTimeout(klT);
    klT = setTimeout(mountKl, 60);
  },
  { capture: true, passive: true }
);
// ---------- crests and tournament pictures loaded by the player ----------
let CR = {};
const CRI = {};
const crKey = c => 'c:' + (c.k0 || c.n);
function crLoad(k, d) {
  CR[k] = d;
  const i = new Image();
  i.onload = () => {
    KC.clear();
    BUK.clear();
  };
  i.src = d;
  CRI[k] = i;
}
const compPic = (k, cl) => (CR['l:' + k] ? `<img class="${cl || 'cpic'}" src="${CR['l:' + k]}" alt="">` : '');
// ---------- studio colours ----------
const COMPC = {
  UCL: '#1A1FB4',
  UEL: '#B4480F',
  ACL: '#0B6A8E',
  ENG: '#5B0E73',
  ESP: '#A8231E',
  ITA: '#0A5FA8',
  GER: '#8E1220',
  NED: '#123C8C',
  KSA: '#0B6B45',
  CUP: '#1E4E8C',
  LC: '#0F6E5A',
};
const compCol = k =>
  COMPC[k] ||
  COMPC[LG[k] ? LG[k].c : k === 'LC_ENG' ? 'LC' : k && k.includes('_') ? k.split('_')[1] : 'CUP'] ||
  COMPC.CUP;
function stCol(x) {
  if (typeof x === 'object') {
    const sc = h => {
      const [r, g, b] = hx(h),
        m = Math.max(r, g, b),
        n = Math.min(r, g, b);
      return m ? ((m - n) / m) * Math.min(1, m / 90) : 0;
    };
    const a = [x.c1, x.c2].sort((p, q) => sc(q) - sc(p) + (p === x.c1 ? -0.25 : 0.25));
    x = sc(a[0]) > 0.3 ? a[0] : '#22324A';
  }
  let n = 0;
  while (lum(x) > 0.15 && n++ < 14) x = mixc(x, '#000000', 0.1);
  return { c1: x, c2: mixc(x, '#FFFFFF', 0.42), pat: 's', n: 'st', ab: '' };
}
// ---------- club-tinted scenes ----------
const SC_ = {};
let scTok = 0;
async function sceneCanvas(n, c, W, ok) {
  const v = n === 'locker' && ['v', 'b', 'q', 'c'].includes(c.pat) ? 'lockerv' : n,
    key = n + c.c1 + c.c2 + c.pat + (W || '');
  if (SC_[key]) return SC_[key];
  const d = await loadImg(`sc/${n}_d.webp`),
    l = await loadImg(`sc/${v}_l.webp`);
  if (!d || (ok && !ok())) return null;
  if (SC_[key]) return SC_[key];
  delete IMGS[`sc/${n}_d.webp`];
  delete IMGS[`sc/${v}_l.webp`];
  const w = W || d.width,
    h = W ? Math.round((W * d.height) / d.width) : d.height,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(d, 0, 0, w, h);
  const o = x.getImageData(0, 0, w, h),
    O = o.data,
    L = l ? px(l, w, h) : null,
    A = hx(c.c1).map(v => GAM[v] * 1.25),
    B = hx(c.c2).map(v => GAM[v] * 1.25),
    M = 4095 / 2;
  for (let i = 0; i < O.length; i += 4) {
    const a = L ? SQ2[L[i]] : 0,
      b = L ? SQ2[L[i + 1]] : 0;
    for (let k = 0; k < 3; k++) {
      const f = (SQ2[O[i + k]] + a * A[k] + b * B[k]) * 1.0 * M;
      O[i + k] = TONE[f > 4095 ? 4095 : f | 0];
    }
    O[i + 3] = 255;
  }
  x.putImageData(o, 0, 0);
  const ks = Object.keys(SC_).filter(q => !(MV.v && MV.v.stc === SC_[q]));
  if (ks.length > 5) {
    SC_[ks[0]].width = 0;
    delete SC_[ks[0]];
  }
  SC_[key] = cv;
  return cv;
}
const BASEC = { c1: '#1D4E89', c2: '#E8EDF2', pat: 's', n: 'base', ab: 'КТ' };
async function stage(n, c, dim) {
  const t = ++scTok,
    s = $('#stage');
  c = c || BASEC;
  const key = n + c.c1 + c.c2 + c.pat;
  s.style.setProperty('--dim', dim ?? 0.42);
  if (s.dataset.k === key) return;
  await new Promise(r => setTimeout(r, s.dataset.k ? 30 : 0));
  if (t !== scTok) return;
  const cv = await sceneCanvas(n, c, n === 'studio' ? (TBL() ? 1920 : 1280) : 0, () => t === scTok);
  if (!cv || t !== scTok) return;
  stageCv(cv, key);
}
function stageCv(cv, key) {
  const s = $('#stage');
  s.dataset.k = key;
  const e = document.createElement('canvas');
  e.width = cv.width;
  e.height = cv.height;
  e.getContext('2d').drawImage(cv, 0, 0);
  e.className = 'bgc';
  s.insertBefore(e, s.lastElementChild);
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on')));
  const old = [...s.querySelectorAll('.bgc')].slice(0, -1);
  setTimeout(
    () =>
      old.forEach(o => {
        o.remove();
        o.width = 0;
      }),
    700
  );
}
// ---------- 3D trophies ----------
let TRM = {};
const trKey = k =>
  TRM['my:' + k]
    ? 'my:' + k
    : isPst(k)
      ? 'PST'
      : TRM[k]
        ? k
        : EUR[k]
          ? k
          : k === 'LC_ENG'
            ? 'LC'
            : k.startsWith('CUP_')
              ? 'CUP'
              : k.startsWith('SC_')
                ? 'SC'
                : LG[k]
                  ? LG[k].t === 2
                    ? 'L2'
                    : LG[k].c
                  : k === 'FR'
                    ? null
                    : 'CUP';
const TRO = {
  L: new Set(),
  raf: 0,
  t: 0,
  lru: [],
  load(T, z) {
    const mm = TRM[T.k];
    if (mm.my && (z === '_l' || (mm.f === 1 && z === '_m'))) z = '';
    T.z = z;
    const n = `tr/${T.k}${z}.webp`;
    loadImg(n).then(i => {
      if (T.z === z) T.img = i;
    });
    this.lru = this.lru.filter(x => x !== n);
    this.lru.push(n);
    const sm = /_[ms]\./,
      big = z === '' || z === '_l',
      lim = big ? (TBL() ? 4 : 2) : 9,
      same = this.lru.filter(x => sm.test(x) !== big);
    while (same.length > lim) {
      const o = same.shift();
      delete IMGS[o];
      this.lru = this.lru.filter(x => x !== o);
    }
  },
  add(cv, k, o = {}) {
    k = trKey(k);
    if (!k || !TRM[k]) return;
    const T = { cv, k, o, ph: Math.random() * 3, img: null, z: null },
      h = cv.clientHeight * Math.min(window.devicePixelRatio || 1, 2);
    this.load(T, o.still || h < 170 ? '_s' : h < 400 ? '_m' : h < 720 ? '' : '_l');
    this.L.add(T);
    if (!this.raf) this.raf = requestAnimationFrame(t => this.loop(t));
  },
  loop(t) {
    if (t - this.t < 13) {
      this.raf = requestAnimationFrame(t => this.loop(t));
      return;
    }
    const dt = Math.min(0.05, (t - this.t) / 1000 || 0);
    this.t = t;
    for (const T of this.L) if (!T.cv.isConnected) this.L.delete(T);
    if (!this.L.size) {
      this.raf = 0;
      return;
    }
    this.raf = requestAnimationFrame(t => this.loop(t));
    for (const T of this.L) {
      if (!T.img) continue;
      const m0 = TRM[T.k],
        sg = T.z === '_s',
        m = sg
          ? { n: 0, f: 1, c: 1, w: T.img.width, h: T.img.height }
          : T.z === '_m'
            ? { ...m0, w: m0.w / 2, h: m0.h / 2 }
            : T.z === '_l'
              ? { ...m0, w: m0.W, h: m0.H }
              : m0,
        sw = m.n === 1 && !m.full,
        per = sw ? 8 : 26 / (m.n || 1);
      T.ph += ((dt * m.f) / per) * (T.o.sp || 1);
      if ((T.o.still || m.f === 1) && T.dn) continue;
      const d = Math.min(window.devicePixelRatio || 1, 2),
        W = (T.cv.clientWidth * d) | 0,
        H = (T.cv.clientHeight * d) | 0;
      if (!W || !H) continue;
      T.dn = 1;
      if (T.cv.width !== W || T.cv.height !== H) {
        T.cv.width = W;
        T.cv.height = H;
      }
      const x = T.cv.getContext('2d');
      x.clearRect(0, 0, W, H);
      let p = T.ph;
      if (sw) {
        const q = p % (2 * m.f - 2);
        p = q < m.f - 1 ? q : 2 * m.f - 2 - q;
      }
      const i0 = Math.floor(p) % m.f,
        i1 = (i0 + 1) % m.f,
        f = p - Math.floor(p),
        rf = T.o.flat ? 0 : 0.16,
        hh = H * (1 - rf),
        s = Math.min(W / m.w, hh / m.h),
        w = m.w * s,
        h = m.h * s,
        ox = (W - w) / 2,
        oy = hh - h;
      const dr = (i, a) => {
        x.globalAlpha = a;
        x.drawImage(T.img, (i % m.c) * m.w, Math.floor(i / m.c) * m.h, m.w, m.h, ox, oy, w, h);
      };
      dr(i0, 1);
      if (m.f > 1 && (!sw || i1 > i0)) dr(i1, f);
      if (rf) {
        x.save();
        x.globalAlpha = 0.3;
        x.translate(0, 2 * (oy + h * 0.962));
        x.scale(1, -1);
        x.beginPath();
        x.rect(0, hh - H * rf * 1.25, W, H);
        x.clip();
        x.drawImage(T.img, (i0 % m.c) * m.w, Math.floor(i0 / m.c) * m.h, m.w, m.h, ox, oy, w, h);
        x.restore();
        x.globalCompositeOperation = 'destination-out';
        const g = x.createLinearGradient(0, oy + h * 0.965, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        x.fillStyle = g;
        x.fillRect(0, oy + h * 0.965, W, H);
        x.globalCompositeOperation = 'source-over';
      }
      x.globalAlpha = 1;
    }
  },
};
const tro = (k, cl = '', o = '') => {
  const q = trKey(k);
  return q && TRM[q] ? `<canvas class="tro ${cl}" data-tr="${k}" ${o}></canvas>` : '';
};
function mountTro() {
  document.querySelectorAll('canvas[data-tr]').forEach(c => {
    if (c._t) return;
    c._t = 1;
    TRO.add(c, c.dataset.tr, {
      still: c.dataset.still === '1',
      flat: c.dataset.flat === '1',
      sp: +c.dataset.sp || 1,
    });
  });
}
function mountSc() {
  document.querySelectorAll('canvas[data-sc]').forEach(async c => {
    if (c._t) return;
    c._t = 1;
    const [n, i] = c.dataset.sc.split(':'),
      s = await sceneCanvas(n, G && i !== '' ? C(+i) : BASEC, 640, () => c.isConnected);
    if (!s || !c.isConnected) return;
    c.width = s.width;
    c.height = s.height;
    c.getContext('2d').drawImage(s, 0, 0);
    c.style.opacity = 1;
  });
}
// ---------- confetti ----------
function confetti(cv, cols) {
  const d = Math.min(devicePixelRatio || 1, 2),
    W = (cv.width = cv.clientWidth * d),
    H = (cv.height = cv.clientHeight * d),
    x = cv.getContext('2d'),
    P = Array.from({ length: 170 }, () => ({
      x: Math.random() * W,
      y: -Math.random() * H * 1.2,
      s: (3 + Math.random() * 5) * d,
      v: (60 + Math.random() * 90) * d,
      a: Math.random() * 6,
      w: 2 + Math.random() * 4,
      c: cols[(Math.random() * cols.length) | 0],
      q: Math.random() * 30,
    }));
  let l = performance.now();
  const f = t => {
    if (!cv.isConnected) return;
    const dt = Math.min(0.05, (t - l) / 1000);
    l = t;
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.y += p.v * dt;
      p.a += p.w * dt;
      p.x += Math.sin(p.a + p.q) * 26 * d * dt;
      if (p.y > H + 20) {
        p.y = -20;
        p.x = Math.random() * W;
      }
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.a * 0.6);
      x.scale(1, Math.cos(p.a * 1.7));
      x.fillStyle = p.c;
      x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
      x.restore();
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
// ---------- gamepad and keyboard focus ----------
const NFO = {
  e: null,
  on: false,
  prev: {},
  items() {
    const r = $('.modal') || ($('#ov') && $('#ov').children.length ? $('#ov') : app());
    return [...r.querySelectorAll('[data-a],select,input')].filter(
      e => !e.disabled && e.offsetParent !== null && e.type !== 'color'
    );
  },
  set(e) {
    if (this.e) this.e.classList.remove('foc');
    this.e = e;
    if (e) {
      e.classList.add('foc');
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      uFoc(e);
    }
  },
  move(dx, dy) {
    this.show();
    const L = this.items();
    if (!this.e || !this.e.isConnected || !L.includes(this.e)) {
      return this.set(L.find(e => e.matches('.pri')) || L.find(e => e.classList.contains('tile')) || L[0]);
    }
    if (this.e.type === 'range' && dx) {
      dx > 0 ? this.e.stepUp() : this.e.stepDown();
      this.e.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const a = this.e.getBoundingClientRect(),
      ax = a.left + a.width / 2,
      ay = a.top + a.height / 2;
    let b = null,
      bs = 1e9;
    for (const e of L) {
      if (e === this.e) continue;
      const r = e.getBoundingClientRect(),
        ex = clamp(ax, r.left, r.right),
        ey = clamp(ay, r.top, r.bottom),
        cx = r.left + r.width / 2 - ax,
        cy = r.top + r.height / 2 - ay,
        m = dx ? cx * dx : cy * dy;
      if (m <= 4) continue;
      const gx = dx ? Math.max(0, dx > 0 ? r.left - a.right : a.left - r.right) : Math.abs(ex - ax),
        gy = dy ? Math.max(0, dy > 0 ? r.top - a.bottom : a.top - r.bottom) : Math.abs(ey - ay),
        s = dx ? gx + gy * 2.4 : gy + gx * 2.4;
      if (s < bs) {
        bs = s;
        b = e;
      }
    }
    if (b) this.set(b);
  },
  ok() {
    if (!this.e || !this.e.isConnected) return this.move(0, 0);
    if (this.e.tagName === 'SELECT') {
      this.e.selectedIndex = (this.e.selectedIndex + 1) % this.e.options.length;
      this.e.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (this.e.type === 'text' || this.e.type === 'search' || this.e.type === 'number') this.e.focus();
    else this.e.click();
  },
  show() {
    if (!this.on) {
      this.on = true;
      document.body.classList.add('pad');
    }
  },
  tab(d) {
    const T = [...document.querySelectorAll('.top .tabs button,.u-tb button')];
    const i = T.findIndex(e => e.classList.contains('on'));
    if (i >= 0) T[(i + d + T.length) % T.length].click();
  },
  poll() {
    const g = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean);
    if (g) {
      const P = i => g.buttons[i] && g.buttons[i].pressed,
        S = {
          u: P(12) || g.axes[1] < -0.6,
          d: P(13) || g.axes[1] > 0.6,
          l: P(14) || g.axes[0] < -0.6,
          r: P(15) || g.axes[0] > 0.6,
          a: P(0),
          b: P(1),
          L: P(4),
          R: P(5),
          x: P(2),
          y: P(3),
        },
        n = performance.now(),
        q = this.prev;
      for (const k in S) {
        if (S[k]) {
          if (!q[k] || (n > q[k] && 'udlr'.includes(k))) {
            q[k] = n + (q[k] ? 130 : 380);
            if (k === 'u') this.move(0, -1);
            if (k === 'd') this.move(0, 1);
            if (k === 'l') this.move(-1, 0);
            if (k === 'r') this.move(1, 0);
            if (k === 'a') this.ok();
            if (k === 'b') back();
            if (k === 'L') this.tab(-1);
            if (k === 'R') this.tab(1);
            if (k === 'x' || k === 'y') {
              const e = $(`[data-pb="${k.toUpperCase()}"]`);
              if (e) e.click();
            }
          }
        } else q[k] = 0;
      }
      requestAnimationFrame(() => this.poll());
    } else setTimeout(() => this.poll(), 900);
  },
};
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.tagName === 'INPUT' && ['text', 'search', 'number'].includes(t.type)) {
    if (e.key === 'Enter') t.blur();
    return;
  }
  const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (m) {
    e.preventDefault();
    NFO.move(...m);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    NFO.ok();
  } else if (e.key === 'Escape') back();
  else if (e.key === 'q' || e.key === 'й') NFO.tab(-1);
  else if (e.key === 'e' || e.key === 'у') NFO.tab(1);
});
