// Волосы новых людей: широкие ленты с нарисованными прядями (лист pr.webp), растут из точек кожи.
// Причёска: длина по местам головы, куда лежит, насколько приподнята, чем растёт. Место в сантиметрах стоящего человека
// от середины черепа: x вбок, y вверх, z вперёд. Линия роста та же, что на коже (hairline в golova.js).
import * as T from 'three';
import { HAIR, TIP, LN, RAD, at, hairline, beardline, beardAt, lipTop } from './golova.js';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255),
  lin = v => (v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
export const rng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const NZ = (() => {
  const r = rng(5),
    A = new Float32Array(4096).map(() => r() * 2 - 1),
    g = (i, j, k) => A[((i * 73 + j * 151 + k * 283) & 4095) ^ ((i * 7 + k * 31) & 4095)];
  return (x, y, z) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z),
      f = t => t * t * (3 - 2 * t),
      a = f(x - i),
      b = f(y - j),
      c = f(z - k),
      l = (q, w) => lerp(lerp(g(i, q, w), g(i + 1, q, w), a), lerp(g(i, q + 1, w), g(i + 1, q + 1, w), a), b);
    return lerp(l(j, k), l(j, k + 1), c);
  };
})();
export const C0 = [0, 171, 1.2];
const
  // полосы листа: густые, средняя, редкая, волоски, волна, завитки
  TL = { d: [0, 1, 2], m: [3], s: [4], f: [5], w: [6], c: [7] };
// ---------- причёски ----------
// tp, sd, bk длина сверху, по бокам, сзади (см); a тень корней на коже; fd плотность внизу висков, f0…f1 где она набирается (φ)
// fl направление: n от макушки, f вперёд, b назад, p на пробор, u торчком, c к середине; up подъём у корня, sp разброс
// k чем растёт: r ленты, c завитки, a афро, d дреды, b косички вдоль головы, t твисты, s короткий ворс
export const HS = {
  1: { k: 's', tp: 0.45, sd: 0.3, bk: 0.3, a: 0.86, fl: 'n', fd: 0.82, f0: -0.5, f1: 0.1 },
  2: { k: 'r', tp: 4.2, sd: 1.9, bk: 2.1, a: 0.92, fl: 'q', up: 0.5, sp: 0.3 },
  3: {
    k: 'r',
    tp: 5.2,
    sd: 1.0,
    bk: 1.1,
    a: 0.9,
    fl: 'q',
    up: 0.62,
    sp: 0.25,
    fd: 0.16,
    f0: -0.32,
    f1: 0.42,
  },
  4: { k: 'r', tp: 5.6, sd: 1.6, bk: 1.9, a: 0.92, fl: 'f', up: 0.42, sp: 0.22 },
  5: { k: 'r', tp: 6.4, sd: 2.6, bk: 2.8, a: 0.92, fl: 'p', up: 0.55, sp: 0.16, sm: 1 },
  6: { k: 'r', tp: 8.5, sd: 3.4, bk: 3.6, a: 0.92, fl: 'b', up: 0.4, sp: 0.12 },
  7: { k: 'r', tp: 2.3, sd: 0.7, bk: 0.8, a: 0.9, fl: 'u', up: 1, sp: 0.35, fd: 0.8, f0: -0.45, f1: 0.15 },
  8: { k: 'c', tp: 5.5, sd: 1.5, bk: 1.7, a: 0.92, fl: 'q', up: 0.95, sp: 0.6, r: 0.4 },
  9: { k: 'c', tp: 13, sd: 12, bk: 13, a: 0.92, fl: 'm', up: 0.75, sp: 0.5, r: 0.7 },
  10: { k: 'c', tp: 9, sd: 7.4, bk: 7.8, a: 0.95, fl: 'u', up: 1, rad: 1.5, sp: 0.5, r: 0.34 },
  11: { k: 'd', tp: 14, sd: 11, bk: 13, a: 0.86, fl: 'm', up: 0.3, sp: 0.3, r: 0.36, nar: 1, hug: 2.6 },
  12: { k: 'b', tp: 8, sd: 9, bk: 9, a: 0.74, fl: 'b', n: 13, r: 0.62 },
  13: { k: 'r', tp: 21, sd: 19, bk: 20, a: 0.92, fl: 'm', up: 0.34, sp: 0.12, sm: 1 },
  14: { k: 'r', tp: 11, sd: 9, bk: 8, a: 0.92, fl: 'k', up: 0.12, sp: 0.05, bun: 1 },
  15: { k: 'r', tp: 2.0, sd: 1.1, bk: 1.2, a: 0.72, fl: 'q', up: 0.45, sp: 0.35, thin: 0.55, rc: 2.3 },
  16: {
    k: 'c',
    tp: 5,
    sd: 0.3,
    bk: 0.4,
    a: 0.92,
    fl: 'q',
    up: 0.95,
    sp: 0.55,
    r: 0.36,
    fd: 0.06,
    f0: -0.25,
    f1: 0.34,
  },
  17: {
    k: 'r',
    tp: 6.8,
    sd: 0.9,
    bk: 1.3,
    a: 0.92,
    fl: 'w',
    up: 0.95,
    sp: 0.14,
    fd: 0.86,
    f0: -0.45,
    f1: 0.1,
    wv: 0.5,
    hug: 2.5,
  },
  18: { k: 'r', tp: 6.6, sd: 2.2, bk: 2.6, a: 0.92, fl: 'f', up: 0.62, sp: 0.55, wv: 0.3 },
  19: {
    k: 'r',
    tp: 4.2,
    sd: 0.35,
    bk: 1.6,
    a: 0.9,
    fl: 'c',
    up: 1,
    sp: 0.2,
    fd: 0.1,
    f0: -0.1,
    f1: 0.62,
  },
  20: { k: 'b', tp: 4.5, sd: 5, bk: 5, a: 0.72, fl: 'b', n: 19, r: 0.4 },
  21: { k: 'r', tp: 22, sd: 19, bk: 20, a: 0.92, fl: 'k', up: 0.15, sp: 0.08, band: 1 },
  // по приметам с фото
  23: { k: 'd', tp: 10, sd: 10, bk: 11, a: 0.9, fl: 'h', up: 0.5, sp: 0.28, r: 0.33, n: 1.15 },
  24: { k: 'd', tp: 31, sd: 30, bk: 30, a: 0.92, fl: 'l', up: 0.12, sp: 0.08, r: 0.33, n: 1.2, pl: 1, nar: 1 },
  25: { k: 'd', tp: 16, sd: 13, bk: 14, a: 0.9, fl: 'g', up: 0.05, sp: 0.1, r: 0.44, n: 0.68, pl: 1, nar: 1, hug: 2.4 },
  26: { k: 'r', tp: 10.5, sd: 4.2, bk: 9, a: 0.92, fl: 't', up: 0.62, sp: 0.07, sm: 1, tf: 0.4, hug: 2.3 },
  27: { k: 'r', tp: 10.5, sd: 4, bk: 4, a: 0.92, fl: 's', up: 0.42, sp: 0.06, sm: 1, tf: 0.4, hug: 2.0 },
  28: { k: 'c', af: 1, tp: 3.6, sd: 0.55, bk: 1.4, a: 0.95, fl: 'u', up: 1, rad: 1.2, sp: 0.6, r: 0.24, fd: 0.1, f0: -0.2, f1: 0.34, q0: 0.3, q1: 1.05 },
  33: { k: 'c', af: 1, tp: 3.5, sd: 1.7, bk: 2.6, a: 0.95, fl: 'u', up: 1, rad: 1.2, sp: 0.6, r: 0.26, fd: 0.4, f0: -0.4, f1: 0.05 },
  29: { k: 'c', tp: 14.5, sd: 14, bk: 14, a: 0.95, fl: 'u', up: 1, rad: 0.95, sp: 0.75, r: 0.6 },
  30: { k: 'r', tp: 6.4, sd: 3, bk: 3.2, a: 0.92, fl: 'v', up: 0.95, sp: 0.4, wv: 1.2, hug: 2.9 },
  31: { k: 'r', tp: 9, sd: 2.4, bk: 4, a: 0.92, fl: 'b', up: 0.42, sp: 0.1, sm: 1, wv: 0.45, tf: 0.5, hug: 3.3 },
  32: { k: 'r', tp: 6, sd: 1.2, bk: 1.5, a: 0.92, fl: 's', up: 0.5, sp: 0.08, tf: 0.45, fd: 0.76, f0: -0.45, f1: 0.1, hug: 1.7 },
  34: { k: 'b', kos: 1, tp: 0.1, sd: 0.6, bk: 0.6, a: 0.5, fl: 'b', n: 14, r: 0.4 },
  22: { k: 't', tp: 2.6, sd: 1.6, bk: 1.8, a: 0.8, fl: 'u', up: 1, sp: 0.6, r: 0.33 },
};
// переход к выбритому виску поверх любой причёски: 1 низкий, 2 средний, 3 высокий
const FADE = [
  0,
  { fd: 0.5, f0: -0.46, f1: 0.0 },
  { fd: 0.18, f0: -0.36, f1: 0.26 },
  { fd: 0.05, f0: -0.22, f1: 0.44 },
];
const styleOf = ob => {
  const S = HS[ob.hs],
    F = S && FADE[ob.fd || 0];
  // свободные волосы не торчат козырьком над ушами
  if (S && S.k === 'r' && !S.hug && S.fl !== 'c' && S.fl !== 'k') S.hug = S.tp > 12 ? 2.1 : 2.5;
  return F ? { ...S, ...F, sd: Math.min(S.sd, 1.4), bk: Math.min(S.bk, 1.6) } : S;
};
// что видно на коже: линия роста, тень корней, борода
export function skinStyle(ob) {
  const S = styleOf(ob),
    B = beardline(ob.bd, (((ob.seed || 0) >> 5) % 5) - 2),
    st = { B, L: null, ba: [0, 0.54, 0.55, 0.62, 0.63, 0.9, 0.4, 0.92, 0.72, 0.85, 0.7, 0.95, 0.8][ob.bd || 0] };
  const rc = Math.max(S && S.rc ? S.rc : 0, ob.rc || 0);
  st.L = hairline(
    ob.hl || 0,
    rc + (S || ob.hs === 0 ? 0 : 0),
    ((ob.seed || 0) >> 2) % 3 === 0 ? 0.8 : 0,
    ob.bd ? 0.4 : ob.fem ? -0.6 : 0,
    ob.fem || 0,
    (ob.sq || 0) / 10
  );
  if (S) Object.assign(st, { a: S.a, fd: S.fd ?? 1, f0: S.f0 ?? 0, f1: S.f1 ?? 0.1 });
  // бритая голова: лёгкая тень там, где росли бы волосы
  else Object.assign(st, { a: ob.old ? 0.14 : 0.1, fd: 0.45, f0: -0.45, f1: 0.1 });
  if (B) B.f = [st.fd, st.f0, st.f1];
  return st;
}
// радиус кожи по направлению от середины черепа: волосы не проваливаются в голову
class Skull {
  constructor(R) {
    const A = (this.A = 48),
      F = (this.F = 28),
      r = new Float32Array(A * F),
      w = new Float32Array(A * F);
    for (const p of R) {
      const d = Math.hypot(p.x, p.y, p.z),
        i = Math.floor(((Math.atan2(p.x, p.z) / 6.2832 + 1) % 1) * A) % A,
        j = clamp(Math.floor(((Math.asin(p.y / d) + 1.5708) / 3.1416) * F), 0, F - 1),
        q = j * A + i;
      r[q] = Math.max(r[q], d);
      w[q] = 1;
    }
    for (let n = 0; n < 40; n++) {
      let k = 0;
      const s = w.slice();
      for (let j = 0; j < F; j++)
        for (let i = 0; i < A; i++) {
          const q = j * A + i;
          if (s[q]) continue;
          let a = 0,
            b = 0;
          for (const [u, v] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const J = j + v;
            if (J < 0 || J >= F) continue;
            const z = J * A + ((i + u + A) % A);
            if (s[z]) {
              a += r[z];
              b++;
            }
          }
          if (b) {
            r[q] = a / b;
            w[q] = 1;
            k++;
          }
        }
      if (!k) break;
    }
    this.r = r;
  }
  at(x, y, z) {
    const { A, F, r } = this,
      d = Math.hypot(x, y, z) || 1,
      a = ((Math.atan2(x, z) / 6.2832 + 1) % 1) * A - 0.5,
      b = clamp(((Math.asin(y / d) + 1.5708) / 3.1416) * F - 0.5, 0, F - 1.001),
      i = Math.floor(a),
      j = Math.floor(b),
      f = a - i,
      g = b - j,
      I = (i + A) % A,
      K = (i + 1 + A) % A;
    return lerp(lerp(r[j * A + I], r[j * A + K], f), lerp(r[(j + 1) * A + I], r[(j + 1) * A + K], f), g);
  }
}
const FX = new Float64Array(96),
  FN = new Float64Array(96);
// числа подробных волос копятся в одном месте, и им по очереди пользуются все головы: память не растёт и не мусорится.
// Готовые волосы надо забрать в сетку до того, как собирается следующая голова
const PL = {};
class Buf {
  constructor(k, C) {
    this.k = k;
    this.a = PL[k] || (PL[k] = new C(1 << 18));
    this.length = 0;
  }
  push() {
    const m = arguments.length,
      n = this.length;
    if (n + m > this.a.length) {
      const b = new this.a.constructor(Math.ceil((n + m) * 1.5));
      b.set(this.a);
      this.a = PL[this.k] = b;
    }
    const a = this.a;
    for (let i = 0; i < m; i++) a[n + i] = arguments[i];
    this.length = n + m;
  }
}
class Out {
  constructor(fine) {
    this.fine = fine;
    for (const k of 'pnutci') this[k] = fine ? new Buf(k, k === 'i' ? Uint32Array : k === 'c' ? Float64Array : Float32Array) : [];
  }
  // собрано: дальше это обычные числовые массивы
  done() {
    if (this.fine) for (const k of 'pnutci') this[k] = this[k].a.subarray(0, this[k].length);
    return this;
  }
  // лента по точкам: W ширина, tl полоса листа, sh яркость, a затенение, kk цвет 0 волосы 1 борода, v0…v1 кусок листа по длине
  strip(P, N, W, tl, sh, kk, v0 = 0, v1 = 1, ao0 = 0.35, flip = 0) {
    const m = P.length,
      b = this.p.length / 3,
      u0 = (tl + 0.03) / 8,
      u1 = (tl + 0.97) / 8;
    for (let i = 0; i < m; i++) {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(m - 1, i + 1)];
      let tx = c[0] - a[0],
        ty = c[1] - a[1],
        tz = c[2] - a[2],
        l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      const n = N[i];
      let sx = ty * n[2] - tz * n[1],
        sy = tz * n[0] - tx * n[2],
        sz = tx * n[1] - ty * n[0];
      l = Math.hypot(sx, sy, sz) || 1;
      const t = i / (m - 1),
        w = (typeof W === 'function' ? W(t) : W) / 2 / l;
      sx *= w;
      sy *= w;
      sz *= w;
      const v = lerp(v0, v1, t),
        ao = lerp(ao0, 1, Math.min(1, t * 2.2));
      for (const s of [-1, 1]) {
        this.p.push(P[i][0] + sx * s, P[i][1] + sy * s, P[i][2] + sz * s);
        // нормаль чуть расходится к краям: лента выглядит выпуклой прядью
        this.n.push(
          n[0] + (sx * s * 0.7) / (w * l || 1),
          n[1] + (sy * s * 0.7) / (w * l || 1),
          n[2] + (sz * s * 0.7) / (w * l || 1)
        );
        this.t.push(tx, ty, tz);
        this.u.push(s < 0 !== !!flip ? u0 : u1, v);
        this.c.push(sh, ao, kk);
      }
      if (i) {
        const q = b + i * 2;
        this.i.push(q - 2, q - 1, q, q - 1, q + 1, q);
      }
    }
  }
  // жгут: дреды, косички, твисты
  tube(P, R, sh, kk, tl, reps, K = 5) {
    const m = P.length,
      b = this.p.length / 3,
      u0 = (tl + 0.12) / 8,
      u1 = (tl + 0.88) / 8;
    let nx = 0.3,
      ny = 0.2,
      nz = 1;
    for (let i = 0; i < m; i++) {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(m - 1, i + 1)];
      let tx = c[0] - a[0],
        ty = c[1] - a[1],
        tz = c[2] - a[2],
        l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx;
      ny -= d * ty;
      nz -= d * tz;
      l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const bx = ty * nz - tz * ny,
        by = tz * nx - tx * nz,
        bz = tx * ny - ty * nx,
        t = i / (m - 1),
        r = R(t);
      for (let k = 0; k <= K; k++) {
        const g = (k / K) * 6.2832,
          x = Math.cos(g),
          y = Math.sin(g),
          ex = nx * x + bx * y,
          ey = ny * x + by * y,
          ez = nz * x + bz * y;
        this.p.push(P[i][0] + ex * r, P[i][1] + ey * r, P[i][2] + ez * r);
        this.n.push(ex, ey, ez);
        this.t.push(tx, ty, tz);
        this.u.push(lerp(u0, u1, k / K), 0.05 + 0.6 * ((t * reps) % 1.0001));
        this.c.push(sh, lerp(0.45, 1, Math.min(1, t * 3)), kk > 0.3 && kk < 0.4 ? kk + 0.17 * t : kk);
        if (i && k) {
          const q = b + i * (K + 1) + k,
            o = q - K - 1;
          this.i.push(o - 1, o, q - 1, o, q, q - 1);
        }
      }
    }
  }
}
const norm = v => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// точки роста на этом лице: место от середины черепа, нормаль, углы θ и φ среднего лица
export function rootsOf(K, k, P, N, max) {
  const { A, H, c } = K,
    ix = A.ix,
    t = A[k + '.t'],
    b = A[k + '.b'],
    n = Math.min(max || 1e9, t.length),
    O = H.org,
    r = new Array(n);
  for (let i = 0; i < n; i++) {
    const j = t[i] * 3,
      B = b[i * 2] / 255,
      C = b[i * 2 + 1] / 255,
      w = [1 - B - C, B, C],
      o = { x: O[0] - C0[0], y: O[1] - C0[1], z: O[2] - C0[2], nx: 0, ny: 0, nz: 0, th: 0, ph: 0, e: 0 };
    for (let q = 0; q < 3; q++) {
      const v = ix[j + q],
        a = w[q];
      o.x += P[v * 3] * a;
      o.y += P[v * 3 + 1] * a;
      o.z += P[v * 3 + 2] * a;
      o.nx += N[v * 3] * a;
      o.ny += N[v * 3 + 1] * a;
      o.nz += N[v * 3 + 2] * a;
      o.th += c[v * 3] * a;
      o.ph += c[v * 3 + 1] * a;
      o.e += c[v * 3 + 2] * a;
    }
    r[i] = o;
  }
  return r;
}
// куда лежит волос в точке: касательная по коже
function comb(S, o, side, R) {
  const n = [o.nx, o.ny, o.nz],
    x = o.x,
    y = o.y,
    z = o.z,
    top = ss(0.15, 0.75, o.ph),
    bk = ss(1.7, 2.3, o.th);
  let d;
  // естественный рост: от макушки во все стороны, спереди вперёд и вниз
  const nat = norm([x * 0.75, -0.55 - 0.5 * (1 - top), (z + 2.2) * 0.55 + 1.2 * top]);
  switch (S.fl) {
    case 'f':
      d = [x * 0.1, -0.35, 1.3 * (1 - bk) - 0.35 * bk];
      d = [lerp(nat[0], d[0], 0.75 * top), lerp(nat[1], d[1], 0.75 * top), lerp(nat[2], d[2], 0.75 * top)];
      break;
    case 'b':
      d = [x * 0.14, -0.25 - 0.55 * bk - 0.3 * (1 - top) * ss(1.2, 1.9, o.th), -1.25];
      break;
    case 'w':
      d =
        top > 0.3
          ? [x * 0.1 + side * 0.25, 0.1, -1.1 + 1.2 * ss(0.62, 0.42, o.ph) * ss(0.9, 0.3, o.th)]
          : [x * 0.05, -0.75, -0.75];
      break;
    case 'p': {
      const px = side * 3.2,
        w = clamp((x - px) * 0.9, -1.4, 1.4);
      d = top > 0.2 ? [w || 0.4, -0.25 - 0.1 * Math.abs(w), 0.28 - 0.7 * bk] : [x * 0.12, -1, -0.25];
      break;
    }
    case 'm': {
      const w = x + side * 0.5;
      d = [
        lerp(Math.sign(w || 1) * (0.55 + 0.5 * top), x * 0.05, bk),
        -0.9,
        0.12 * (1 - bk) - 0.3 - 0.5 * bk * top,
      ];
      break;
    }
    case 'k': // к узлу на затылке
      d = [-x * 0.9, 2.6 - y + 0.35 * Math.max(0, z + 4), -9.6 - z];
      break;
    case 'v': // волнами вверх и назад, чуть набок
      d = top > 0.2 ? [x * 0.12 + side * 0.55, 0.35, 0.15 - 0.9 * ss(0.3, 0.9, o.ph)] : [x * 0.08, -1, -0.5];
      break;
    case 'l': // от пробора в стороны и чуть вперёд: лицо в рамке
      {
        const fr = ss(0.95, 0.35, o.th) * top;
        d = [Math.sign(x || 1) * (0.5 + 0.5 * top + 0.9 * fr) * (1 - 0.8 * bk), -1 + 0.95 * fr, 0.3 * (1 - bk) * (1 - fr) - 0.5 * bk - 0.2 * fr];
      }
      break;
    case 'h': // от макушки во все стороны, спереди на лоб
      d = [x * 0.8 + side * 0.3, -0.5, (z + 1) * 0.5 + 0.9 * top];
      break;
    case 'g': // от пробора посередине назад и вниз, лицо открыто
      d = [Math.sign(x || 1) * (0.9 - 0.55 * bk), -0.75, -0.75 - 0.4 * bk];
      break;
    case 't': {
      // шторки: от пробора вверх и в стороны, концы у висков
      const w = clamp((x - side * 0.9) * 0.8, -1.3, 1.3);
      d = top > 0.12 ? [(w || 0.4) + Math.sign(w || 1) * 0.35, 0.1, -0.32 - 0.5 * bk] : [x * 0.06, -1, -0.45];
      break;
    }
    case 's': {
      // на бок: почти всё идёт в одну сторону от низкого пробора
      const w = clamp((x + side * 4.6) * 0.8 * side, -1, 1);
      d =
        top > 0.12
          ? [side * (w > 0 ? 1.15 : -0.8), -0.12, 0.5 * (1 - bk) - 0.6 * bk]
          : [x * 0.06, -1, -0.12 - 0.4 * bk];
      break;
    }
    case 'c':
      d = [-x * 0.35, 0.5, 0.25];
      break;
    case 'u':
      d = [x * 0.12, 0.3, 0.25 - 0.2 * bk];
      break;
    default: {
      // короткая: сверху вперёд и чуть вбок
      const q = [side * 0.55, -0.2, 0.95 - 1.5 * bk];
      d = [lerp(nat[0], q[0], 0.6 * top), lerp(nat[1], q[1], 0.6 * top), lerp(nat[2], q[2], 0.6 * top)];
    }
  }
  d = norm(d);
  // разброс: крупные пучки вместе, отдельные ленты совсем чуть-чуть
  const s = S.sp || 0,
    v = S.nz || 0;
  d[0] += NZ(x * 0.62 + v, y * 0.62, z * 0.62) * s * 1.5 + (R() - 0.5) * s * 0.6;
  d[1] += (R() - 0.5) * s * 0.5;
  d[2] += NZ(x * 0.62 + v + 40, y * 0.62, z * 0.62) * s * 1.5 + (R() - 0.5) * s * 0.6;
  const q = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  return norm([d[0] - n[0] * q, d[1] - n[1] * q, d[2] - n[2] * q]);
}
// q: 2 большой портрет, 1 сцена, 0 маленький портрет, −1 матч вблизи, −2 матч вдали
// dt: сколько волосков из полного числа (мелкой голове хватает меньше, зато они толще), bk: виден ли затылок
export function hair(K, ob, P, N, q = 1, { dt = 1, bk = 1 } = {}) {
  const S = styleOf(ob),
    st = skinStyle(ob),
    o = new Out(q > 0),
    rs = rng((ob.seed || 7) * 13 + 5),
    side = ob.pr || ((ob.seed || 0) % 2 ? 1 : -1),
    Q = [0.05, 0.2, 0.13, 1, 1.5][q + 2];
  const dens = Math.sqrt(1 / Q),
    fine = q > 1,
    // крупный план в матче: та же причёска, но втрое легче
    lt = fine && dt < 0.35;
  // большой портрет: каждый волос отдельной тонкой лентой. Прядь-образец L, M даёт n волос, к концу они сходятся
  let i0 = 0;
  const fib = (L, M, W, n, kk, sh, ao, o2 = {}) => {
    const m = L.length,
      S1 = L.map((p, i) => {
        const a = L[Math.max(0, i - 1)],
          b = L[Math.min(m - 1, i + 1)],
          t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
          k = M[i];
        return norm([t[1] * k[2] - t[2] * k[1], t[2] * k[0] - t[0] * k[2], t[0] * k[1] - t[1] * k[0]]);
      }),
      cl = o2.cl ?? 0.6,
      lf = o2.lf ?? 0.16,
      w0 = (o2.w ?? 0.05) * (dt < 1 ? 1 / Math.sqrt(dt) : 1);
    if (dt < 1) {
      const x = n * dt;
      n = lt && S && S.k === 'c' ? Math.max(1, Math.round(x)) : Math.floor(x) + (rs() < x % 1 ? 1 : 0);
    }
    // без временных массивов: волосков десятки тысяч, на них уходило больше половины времени портрета
    const q0 = norm([L[1][0] - L[0][0], L[1][1] - L[0][1], L[1][2] - L[0][2]]),
      M1 = Math.min(o2.m ?? 5, Math.max(m, 3)),
      { p: op, n: on, t: ot, u: ou, c: oc, i: oi } = o;
    for (let c = 0; c < n; c++) {
      const a = (rs() - 0.5) * W,
        b = (rs() - 0.15) * lf,
        ph = rs() * 6.28,
        wb = (o2.wb ?? 0.09) * (0.4 + rs()),
        e = 0.72 + 0.28 * rs(),
        // начало у каждого волоса своё, иначе видны ряды
        z0 = (rs() - 0.5) * (o2.st ?? 0.35),
        z1 = (rs() - 0.5) * (o2.ds ?? 0.12),
        tl = (rs() * 3) | 0,
        // осветлены концы не у всех волос
        kc = kk ? 0.55 : i0++ % 5 < 2 ? 0.05 : 0.08,
        sh1 = sh * (kk ? 0.78 + 0.44 * rs() : 0.68 + 0.85 * rs() ** 1.8),
        u0 = (tl + (rs() < 0.5 ? 0.97 : 0.03)) / 8,
        b0 = op.length / 3;
      for (let i = 0; i < M1; i++) {
        const t = i / (M1 - 1),
          x = t * e * (m - 1),
          j = Math.min(m - 2, Math.floor(x)),
          g = x - j,
          f = a * (1 - cl * t * t) + Math.sin(ph + t * 3.6) * wb * t + z1 * t,
          h = b * (0.35 + t) + Math.cos(ph * 1.7 + t * 3.1) * wb * 0.5 * t,
          s = S1[j],
          k = M[j],
          p = L[j],
          z = L[j + 1],
          i3 = i * 3;
        for (let y = 0; y < 3; y++) {
          FX[i3 + y] = p[y] + (z[y] - p[y]) * g + s[y] * f + k[y] * h + q0[y] * z0;
          FN[i3 + y] = k[y] + (s[y] * f) / (W + 0.2);
        }
      }
      for (let i = 0; i < M1; i++) {
        const A0 = Math.max(0, i - 1) * 3,
          A1 = Math.min(M1 - 1, i + 1) * 3,
          i3 = i * 3,
          t = i / (M1 - 1);
        let tx = FX[A1] - FX[A0],
          ty = FX[A1 + 1] - FX[A0 + 1],
          tz = FX[A1 + 2] - FX[A0 + 2],
          l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        tx /= l;
        ty /= l;
        tz /= l;
        const nx = FN[i3],
          ny = FN[i3 + 1],
          nz = FN[i3 + 2];
        let sx = ty * nz - tz * ny,
          sy = tz * nx - tx * nz,
          sz = tx * ny - ty * nx;
        l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        sx /= l;
        sy /= l;
        sz /= l;
        const w1 = (w0 * (1 - 0.65 * t * t)) / 2,
          a1 = ao + (1 - ao) * Math.min(1, t * 2.2),
          x = FX[i3],
          y = FX[i3 + 1],
          z = FX[i3 + 2];
        op.push(x - sx * w1, y - sy * w1, z - sz * w1, x + sx * w1, y + sy * w1, z + sz * w1);
        on.push(nx - sx * 0.7, ny - sy * 0.7, nz - sz * 0.7, nx + sx * 0.7, ny + sy * 0.7, nz + sz * 0.7);
        ot.push(tx, ty, tz, tx, ty, tz);
        ou.push(u0, t, u0, t);
        oc.push(sh1, a1, kc, sh1, a1, kc);
        if (i) {
          const q = b0 + i * 2;
          oi.push(q - 2, q - 1, q, q - 1, q + 1, q);
        }
      }
    }
  };
  if (S) {
    const R = rootsOf(K, 'sr', P, N, q < 0 ? 900 : q ? 0 : 1600),
      sk = new Skull(R),
      gl = (ob.ln || 1) * (0.94 + 0.12 * rs());
    // прядь не должна пересекать глаза и щёки
    let e0 = 0,
      e1_ = -1e9,
      en = 0;
    for (let i = 0; i < K.n; i++)
      if (K.A.k[i] === 1) {
        e0 += P[i * 3 + 1];
        e1_ = Math.max(e1_, P[i * 3 + 2]);
        en++;
      }
    const ey = e0 / en + K.H.org[1] - C0[1],
      ez = e1_ + K.H.org[2] - C0[2],
      // в матче локоны крупные: на щёку перед ухом они тоже не ложатся
      [lx, ly, lz] = S.k !== 'c' ? [4.4, 1, 3.4] : fine ? [5.6, 1, 3.4] : [8.6, -0.5, 8],
      onFace = L => S.k !== 'd' && S.k !== 't' && L.some(p => p[1] < ey + ly && p[1] > ey - 9 && p[2] > ez - lz && Math.abs(p[0]) < lx);
    // длина в точке
    const len = r => {
      const top = S.sm
          ? ss(-0.05, 0.62, r.ph)
          : ss(S.fd < 0.9 ? 0.24 : 0.16, S.fd < 0.9 ? 0.72 : 0.56, r.ph + 0.08 * Math.cos(r.th * 2)),
        b = ss(1.65, 2.25, r.th),
        l = lerp(lerp(S.sd, S.bk, b), S.tp, top);
      return l * gl;
    };
    const over = (r, d, L, k) => r.nz > 0.2 && Math.abs(r.x) < 4 && L.some(p => p[1] < r.y - Math.max(0, d) - k);
    const inside = (r, j) => {
      if (r.e > 0.3) return -1; // ухо и чуть вокруг
      const d = (r.ph - at(st.L, r.th)) * RAD;
      return d + (j - 0.5) * 0.7;
    };
    // шаг вдоль головы: точка держится не ниже h над кожей
    const grow = (r, l, m, h0, fall, dir) => {
      const L = [],
        M = [];
      let p = [r.x, r.y, r.z],
        d = dir.slice();
      const s = l / (m - 1),
        // над висками волосы лежат, а не торчат в стороны
        up = (S.up || 0) * (1 - (ob.lw || 0) * 0.08) * (S.k === 'r' && S.fl !== 'u' ? lerp(0.2, 1, ss(0.25, 0.8, r.ph)) : 1);
      for (let i = 0; i < m; i++) {
        const t = i / (m - 1),
          D = Math.hypot(p[0], p[1], p[2]) || 1,
          n = [p[0] / D, p[1] / D, p[2] / D];
        L.push(p.slice());
        M.push(i ? n : [(r.nx + n[0]) / 2, (r.ny + n[1]) / 2, (r.nz + n[2]) / 2]);
        if (i === m - 1) break;
        // подъём у корня, дальше волос ложится по голове
        const u =
          S.rad || (up * (1 - ss(0.05, 0.75, t)) * 1.05 + 0.05) * Math.min(1, 1.15 / s + (l < 7 ? 0.25 : 0));
        const v = [d[0] + n[0] * u, d[1] + n[1] * u - fall * t, d[2] + n[2] * u],
          w = norm(v);
        const x = [p[0] + w[0] * s, p[1] + w[1] * s, p[2] + w[2] * s];
        // не глубже кожи
        const E = Math.hypot(x[0], x[1], x[2]) || 1,
          rr = sk.at(x[0], x[1], x[2]) + h0 * Math.min(1, (i + 1) * 0.5);
        if (E < rr && x[1] > -13) {
          x[0] *= rr / E;
          x[1] *= rr / E;
          x[2] *= rr / E;
        }
        // причёска облегает голову: дальше hug см от кожи прядь не отходит
        if (S.hug && x[1] > -9) {
          const e1 = Math.hypot(x[0], x[1], x[2]) || 1,
            mx = sk.at(x[0], x[1], x[2]) + S.hug * (1 - (ob.lw || 0) * 0.08) * lerp(0.2, 1, ss(1, 8.5, x[1])) * (0.8 + 0.2 * h0);
          if (e1 > mx) {
            x[0] *= mx / e1;
            x[1] *= mx / e1;
            x[2] *= mx / e1;
          }
        }
        if (x[1] < -9 && l > 7) {
          // шея и плечи
          const g = Math.hypot(x[0], x[2] + 2.4) || 1,
            z = 7.8 + Math.max(0, -14 - x[1]) * 0.75;
          if (g < z) {
            x[0] *= z / g;
            x[2] = (x[2] + 2.4) * (z / g) - 2.4;
          }
        }
        // косы спускаются вдоль щёк и шеи, а не шаром
        if (S.nar && x[1] < 4) {
          const g = Math.hypot(x[0], x[2] + 1) || 1,
            z = 8.3 + (i % 3) * 0.12 + (h0 - 0.35) * 0.9;
          if (g > z) {
            const k = lerp(1, z / g, 0.22);
            x[0] *= k;
            x[2] = (x[2] + 1) * k - 1;
          }
        }
        // направление следующего шага идёт по поверхности
        const f = [x[0] - p[0], x[1] - p[1], x[2] - p[2]],
          e = Math.hypot(x[0], x[1], x[2]) || 1,
          k = (f[0] * x[0] + f[1] * x[1] + f[2] * x[2]) / e / e;
        d = norm([
          lerp(d[0], f[0] - x[0] * k, 0.5),
          lerp(d[1], f[1] - x[1] * k, 0.5),
          lerp(d[2], f[2] - x[2] * k, 0.5),
        ]);
        if (l > 7 && p[1] < 2 && S.fl !== 'k') d = norm([d[0], lerp(d[1], -1.2, 0.55), d[2]]);
        p = x;
      }
      return [L, M];
    };
    const near = q >= 0;
    if (S.k === 'r' || S.k === 's') {
      const LM = S.tp > 12 ? 9 : S.tp > 5 ? 6 : 5,
        cnt = Math.min(
          R.length,
          Math.round((S.tp > 9 ? 2300 : 5200) * Math.min(1, Q * (q > 1 ? 1 : 1.05)) * (S.thin ? 0.8 : 1))
        );
      for (let i = 0; i < cnt; i++) {
        const r = R[i],
          d = inside(r, rs());
        if (d < 0) continue;
        // спереди затылка не видно: там хватает редких прядей для тени
        if (fine && !bk && r.nz < -0.35 && S.tp < 11 && i % 4) continue;
        const tuft = NZ(r.x * 0.9 + side * 9, r.y * 0.9, r.z * 0.9) * (S.tf || 1);
        let l = len(r) * (0.86 + 0.2 * rs() + 0.22 * tuft);
        const f = lerp(S.fd ?? 1, 1, ss(S.f0 ?? 0, S.f1 ?? 0.1, r.ph)),
          sd = ss(0.55, 0.85, r.th);
        // короче сантиметра растёт ворс (nap), ленты там только мешают
        if (fine && (l < 1.05 || (sd > 0.5 && f < 0.7))) {
          // короткий волос на виске
          const k = clamp(l * (0.35 + 0.65 * f), 0.18, 0.9);
          if (f * ss(-0.2, 1.7, d) < 0.12 + 0.5 * rs()) continue;
          const [L, M] = grow(r, k, 3, 0.02, 0.5, comb({ ...S, sp: 0.35 }, r, side, rs));
          fib(L, M, 0.75, Math.round(7 * (0.35 + 0.65 * f)), 0, 0.95, 0.6, { lf: 0.05, w: 0.043, wb: 0.03, cl: 0, st: 0.4, ds: 0.15, m: 3 });
          continue;
        }
        if (l < 1.05 || (sd > 0.5 && f < 0.7)) continue;
        if (S.thin && rs() > S.thin + (1 - S.thin) * ss(0.7, 0.2, r.ph)) continue;
        // у самого края волосы короче и реже: мягкая неровная линия
        const e = ss(0, 1.2, d);
        if (e < 0.5 && rs() > 0.45 + e) continue;
        l *= 0.5 + 0.5 * e;
        if (S.fl === 'c') l *= 0.12 + 0.88 * ss(4.4, 2, Math.abs(r.x)) * (0.75 + 0.35 * ss(0.4, 0.9, r.ph));
        if (S.fl === 's' && r.x * side < -4.2) l *= 0.55;
        if (S.fl === 'w') l *= 0.7 + 0.45 * ss(0.95, 0.4, r.ph) * ss(1.2, 0.5, r.th);
        l = Math.max(0.35, l);
        if (S.fl === 'k') l = Math.min(l, Math.hypot(r.x, r.y - 2.6, r.z + 9.6) * 1.12 + 0.6);
        const lay = i / cnt,
          // нарисованные волоски не должны ни сплющиваться, ни растягиваться: лента вчетверо длиннее ширины
          w =
            clamp(l * 0.27, 0.3, 1.5) *
            (0.75 + 0.45 * rs()) *
            Math.min(2, Math.max(1, dens * 0.95)) *
            (e < 0.5 ? 0.7 : 1),
          m = near ? (l < 1.1 ? 2 : l < 2.2 ? 3 : l > 9 ? LM : Math.min(LM, 5)) : l < 2 ? 2 : l > 9 ? 5 : 3,
          z =
            e < 0.4
              ? 4
              : lay < 0.5
                ? S.wv && near && rs() < 0.4
                  ? 6
                  : TL.d[(rs() * 3) | 0]
                : rs() < 0.55
                  ? 3
                  : 4,
          h = 0.08 + clamp(l * 0.13, 0.05, 0.75) * lay,
          D = comb(S, r, side, rs);
        const fall = S.tp > 12 ? 1.1 : S.fl === 'u' ? 0.3 : lerp(1.5, 0.3, ss(0.3, 0.85, r.ph)),
          [L, M] = grow(r, l, m, h, fall, D);
        if (S.wv) for (let j = 1; j < L.length; j++) L[j][0] += Math.sin(j * 1.7 + r.z) * S.wv * 0.35;
        if (onFace(L)) continue;
        if (fine) {
          // у самого края волосы редкие и тонкие
          if (e < 0.5) {
            if ((S.fl === 'v' || S.fl === 'u') && over(r, d, L, 0.5)) continue;
            fib(L, M, 0.7, 2, 0, 1, 0.8, { lf: 0.03, w: 0.034, wb: 0.05, cl: 0 });
            continue;
          }
          {
            const lo = lay < 0.5;
            fib(L, M, w * 1.05, S.tp > 9 ? (lo ? 5 : 8) : lo ? 3 : 6, 0, (0.9 + 0.12 * rs()) * (1 + 0.2 * tuft), 0.35 + 0.4 * lay, { lf: 0.12 + 0.05 * l, w: lo ? 0.08 : 0.05, m: l < 2.5 ? 4 : l > 9 ? 7 : 5 });
          }
          continue;
        }
        o.strip(
          L,
          M,
          t => w * (1 - 0.3 * t * t),
          z,
          (0.86 + 0.18 * rs()) * (1 + 0.16 * tuft),
          0,
          l < 1.2 ? 0.25 : 0,
          1,
          0.35 + 0.4 * lay,
          rs() < 0.5
        );
      }
      // отдельные волоски поверх
      if (q > 0 && S.k === 'r')
        for (let i = 0; i < 260 * Q; i++) {
          const r = R[(rs() * R.length) | 0];
          if (inside(r, 0.5) < 0.4) continue;
          const l = len(r) * (0.9 + 0.5 * rs());
          if (l < 1.5) continue;
          const [L, M] = grow(
            r,
            l,
            5,
            0.9 + rs() * 0.5,
            0.35,
            comb({ ...S, sp: (S.sp || 0.2) + 0.35 }, r, side, rs)
          );
          if (fine && (onFace(L) || over(r, 0, L, 0.4))) continue;
          o.strip(L, M, clamp(l * 0.3, 0.5, 1.2), 5, 1.05, 0, 0, 1, 0.7);
        }
      if (S.band) {
        // хвост из узла: сначала назад, дальше вниз
        const tl = S.tp * gl * 0.85;
        for (let i = 0; i < 90 * Math.max(0.5, Q); i++) {
          const a = rs() * 6.28,
            k = Math.sqrt(rs()),
            L = [],
            M = [],
            m = near ? 8 : 4,
            l = tl * (0.7 + 0.35 * rs());
          for (let j = 0; j < m; j++) {
            const t = j / (m - 1),
              w = (0.8 + 1.5 * Math.sin(Math.min(1, t * 1.5) * 1.57)) * (1 - 0.4 * t * t) * k,
              b = 2.4 * Math.sin(Math.min(1, t * 2.4) * 1.57);
            L.push([
              Math.cos(a) * w,
              2.7 +
                0.9 * Math.sin(Math.min(1, t * 5) * 3.14) -
                t * t * l * 0.55 -
                t * l * 0.4 +
                Math.sin(a) * w * 0.5,
              -8.6 - b + Math.sin(a) * w,
            ]);
            M.push(norm([Math.cos(a) * 0.8, 0.25, Math.sin(a) - 0.35]));
          }
          o.strip(L, M, 1.3, TL.d[i % 3], 0.8 + 0.35 * rs(), 0, 0, 1, 0.4 + 0.6 * k, i % 2);
        }
      }
      if (S.band && q > -2) {
        // тонкий ободок от уха до уха поверх волос
        const L = [],
          m = near ? 22 : 12;
        for (let j = 0; j < m; j++) {
          const a = (j / (m - 1) - 0.5) * 3.7,
            v = norm([Math.sin(a), Math.cos(a) * 0.93, Math.cos(a) * 0.36 - 0.05 * a * a]),
            R1 = sk.at(v[0], v[1], v[2]) + 1.25 + 0.75 * Math.cos(a / 1.2);
          L.push([v[0] * R1, v[1] * R1, v[2] * R1]);
        }
        o.tube(L, () => 0.42, 0.16, 0, 7, 1, near ? 6 : 3);
      }
      if (S.bun) {
        for (let i = 0; i < 70 * Math.max(0.4, Q); i++) {
          const a = rs() * 6.28,
            t0 = rs() * 3.1,
            L = [],
            M = [];
          for (let j = 0; j < 6; j++) {
            const g = t0 + j * 0.5,
              n = norm([Math.cos(a) * Math.sin(g), Math.sin(a) * Math.sin(g) * 0.9, Math.cos(g)]),
              c = 2.5 + rs() * 0.15;
            L.push([n[0] * c, 3.4 + n[1] * c, -10.8 + n[2] * c * 0.85]);
            M.push(n);
          }
          o.strip(L, M, 1.5, TL.d[i % 3], 0.8 + 0.4 * rs(), 0, 0.1, 0.8, 0.85);
        }
      }
    } else if (S.k === 'c' && !S.af) {
      // завитки: лента идёт спиралью вокруг своей пряди
      const cnt = Math.min(R.length, Math.round((S.tp > 9 ? 1300 : 2600) * Q * (near || S.tp > 9 ? 1 : 0.6)));
      for (let i = 0; i < cnt; i++) {
        let r = R[i];
        const d = inside(r, rs());
        if (d < 0) continue;
        let l = len(r) * (0.75 + 0.45 * rs());
        if (S.af) {
          // завиток сидит на шаре и чуть торчит
          const b = ball(S, st, r.th, r.ph, gl);
          if (b < 0.5) continue;
          const h = b * (0.8 + 0.2 * rs()) - 0.25;
          r = { ...r, x: r.x + r.nx * h, y: r.y + r.ny * h, z: r.z + r.nz * h };
          l = 0.9 + 0.7 * rs();
        }
        const f = lerp(S.fd ?? 1, 1, ss(S.f0 ?? 0, S.f1 ?? 0.1, r.ph));
        if (l < 0.8) {
          if (f < 0.5 || i % 2) continue;
        }
        if (S.fd < 0.9 && !S.af && r.th > 0.6 && f < 0.5) continue;
        l *= S.rad && !S.af ? 0.4 + 0.6 * ss(0, 3.6, d) : 0.55 + 0.45 * ss(0, 1.2, d);
        const lay = i / cnt,
          D = comb(S, r, side, rs),
          turns = clamp(l / (S.r * 4.6), 0.7, S.r > 0.65 ? 2.6 : fine && S.tp > 9 ? 4.8 : 4),
          m = near
            ? Math.max(5, Math.min(fine && S.tp > 9 ? 26 : 18, Math.round(turns * 5.5)))
            : Math.max(4, Math.round(turns * 2.5)),
          [L0, M0] = grow(r, l * 0.78, m, 0.25 + 0.5 * lay, fine && S.tp > 13 ? 1.7 : S.tp > 9 ? 0.95 : 0.2, D),
          a0 = rs() * 6.28,
          rr = S.r * (0.65 + 0.7 * rs()),
          dr = rs() < 0.5 ? -1 : 1,
          L = [],
          M = [];
        for (let j = 0; j < m; j++) {
          const p = L0[j],
            a = L0[Math.max(0, j - 1)],
            b = L0[Math.min(m - 1, j + 1)],
            t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
            n = norm(M0[j]),
            s = norm([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]),
            g = a0 + dr * (j / (m - 1)) * turns * 6.28,
            k = rr * Math.min(1, j * 0.5) * (fine && S.tp > 9 ? 0.75 + 0.75 * (j / (m - 1)) : 1),
            x = Math.cos(g),
            y = Math.sin(g);
          L.push([
            p[0] + (s[0] * x + n[0] * (y + 0.6)) * k,
            p[1] + (s[1] * x + n[1] * (y + 0.6)) * k,
            p[2] + (s[2] * x + n[2] * (y + 0.6)) * k,
          ]);
          M.push(norm([s[0] * x + n[0] * (y + 1), s[1] * x + n[1] * (y + 1), s[2] * x + n[2] * (y + 1)]));
        }
        if (onFace(L)) continue;
        // в матче крупный локон у виска ложится чёрным пятном на щёку
        if (S.tp > 9 && L.some(p => (p[1] < ey + (near ? 2 : 0.5) && p[2] > ez - (near ? 8.5 : 9.5)) || (p[1] < ey + 4.6 && p[2] > ez - 6 && Math.abs(p[0]) < 6.5))) continue;
        // локон не свисает на лоб ниже линии роста
        if ((fine || (!near && S.tp > 9)) && over(r, d, L, S.fl === 'm' ? 2 : S.tp > 9 ? 0.3 : 0.7)) continue;
        if (fine) {
          fib(L, M, S.tp > 9 ? 0.26 : 0.3, S.tp > 9 ? (lt ? 5 : lay < 0.4 ? 3 : 4) : S.af ? 3 : 4, 0, 0.75 + 0.5 * rs(), 0.35 + 0.45 * lay, { lf: 0.1, w: S.tp > 9 ? (lay < 0.4 ? 0.085 : 0.06) * (lt ? 1.35 : 1) : 0.046, wb: 0.04, cl: 0.2, st: 0, ds: 0.05, m: 26 });
          continue;
        }
        o.strip(
          L,
          M,
          t => (S.tp > 9 ? 0.95 : 0.5) * (1.1 - 0.5 * t) * Math.min(2, Math.max(1, dens)),
          !near && rs() < 0.65 ? 7 : rs() < 0.75 ? TL.d[(rs() * 3) | 0] : 3,
          0.72 + 0.5 * rs(),
          0,
          0,
          0.92,
          0.3 + 0.4 * lay
        );
      }
    } else if (fine && S.af) {
      // афро: тысячи мелких пружинок по всей толщине шара
      for (const r of R) {
        const d = inside(r, rs());
        if (d < 0) continue;
        const b = ball(S, st, r.th, r.ph, gl);
        if (b < (lt ? 0.12 : 0.35) + 0.3 * rs()) continue;
        if (fine && !bk && r.nz < -0.35 && rs() < 0.75) continue;
        for (let q1 = 0; q1 < (lt ? 2 : rs() < dt ? 3 : 1); q1++) {
          // третья пружинка у самой кожи: у линии роста не видно голого ободка
          const h = q1 > 1 ? b * 0.5 * rs() : b * (lt ? 0.6 + 0.42 * Math.sqrt(rs()) : 0.55 + 0.5 * rs()) - 0.1,
            n = norm([r.nx + (rs() - 0.5) * 0.9, r.ny + (rs() - 0.5) * 0.9, r.nz + (rs() - 0.5) * 0.9]),
            u = norm([n[1] + 0.01, -n[0], 0.2]),
            v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
            jx = (rs() - 0.5) * 0.5,
            jy = (rs() - 0.5) * 0.5,
            x0 = [r.x + r.nx * h + u[0] * jx + v[0] * jy, r.y + r.ny * h + u[1] * jx + v[1] * jy, r.z + r.nz * h + u[2] * jx + v[2] * jy],
            l = (0.35 + 0.45 * rs()) * Math.min(1, 0.4 + b * 0.4),
            rr = (0.09 + 0.07 * rs()) * (lt ? 1.5 : 1),
            a0 = rs() * 6.28,
            L = [],
            M = [];
          for (let j = 0; j < (lt ? 6 : 11); j++) {
            const t = j / (lt ? 5 : 10),
              g = a0 + t * (lt ? 7 : 13),
              c = Math.cos(g) * rr,
              e = Math.sin(g) * rr;
            L.push([x0[0] + n[0] * l * t + u[0] * c + v[0] * e, x0[1] + n[1] * l * t + u[1] * c + v[1] * e, x0[2] + n[2] * l * t + u[2] * c + v[2] * e]);
            M.push(norm([r.nx + (u[0] * c + v[0] * e) * 5, r.ny + (u[1] * c + v[1] * e) * 5, r.nz + (u[2] * c + v[2] * e) * 5]));
          }
          o.strip(L, M, lt ? 0.12 : 0.05, (rs() * 3) | 0, (lt ? 0.8 : 0.7) + (lt ? 1.3 : 0.6) * rs(), 0.05, 0, 1, 0.35 + 0.65 * ss(0.5, 1, h / b), rs() < 0.5);
        }
      }
    } else if (S.k === 'a' || S.af) {
      const cnt = Math.min(R.length, Math.round(1500 * Q));
      for (let i = 0; i < cnt; i++) {
        const r = R[i],
          d = inside(r, rs());
        if (d < 0) continue;
        if (S.af && d < 0.45) continue;
        // выбритый висок
        if (S.fd < 0.9 && r.th > 0.6 && lerp(S.fd, 1, ss(S.f0, S.f1, r.ph)) < 0.55 + 0.25 * rs()) continue;
        const e = ss(0, 2.2, d),
          l = S.af ? ball(S, st, r.th, r.ph, gl) * 1.1 + 0.75 * ss(0.5, 2, d) : len(r) * (0.35 + 0.65 * e) * (0.9 + 0.14 * rs()),
          lay = i / cnt,
          n = norm([
            r.nx + r.x * 0.05 + (rs() - 0.5) * 0.3,
            r.ny + 0.12 + (rs() - 0.5) * 0.3,
            r.nz + r.z * 0.05 + (rs() - 0.5) * 0.3,
          ]),
          // лента лежит на шаре: видна её плоскость, а не ребро
          h = l * (S.af ? 0.86 + 0.16 * lay : 0.3 + 0.7 * lay),
          c = [r.x + n[0] * h, r.y + n[1] * h, r.z + n[2] * h],
          g = rs() * 6.28,
          t = norm([Math.cos(g) * n[1] - Math.sin(g) * n[2], -Math.cos(g) * n[0], Math.sin(g) * n[0] + 0.01]),
          w = 1.9 * Math.min(1.8, dens) * (0.55 + 0.45 * e),
          L = [],
          M = [];
        for (let j = 0; j < 3; j++) {
          const a = (j - 1) * w * 0.75;
          L.push([
            c[0] + t[0] * a - n[0] * a * a * 0.12,
            c[1] + t[1] * a - n[1] * a * a * 0.12,
            c[2] + t[2] * a - n[2] * a * a * 0.12,
          ]);
          M.push(n);
        }
        const v = rs() * 0.7;
        o.strip(L, M, w, 7, 0.75 + 0.5 * rs(), 0, v, v + 0.28, 0.35 + 0.65 * lay);
        // ao по глубине слоя, а не вдоль ленты
        for (let j = 0, C = o.c.a || o.c; j < 6; j++) C[o.c.length - 2 - j * 3] = 0.3 + 0.7 * lay;
      }
    } else if (S.k === 'd' || S.k === 't') {
      const cnt = Math.min(
        R.length,
        (S.n || 1) * (fine && S.pl ? 1.9 : fine ? 1.25 : 1) *
        (S.k === 'd'
          ? q > 0
            ? 150
            : near
              ? 90
              : q === -1
                ? 60
                : 30
          : q > 0
            ? 330
            : near
              ? 170
              : q === -1
                ? 90
                : 0)
      );
      for (let i = 0; i < cnt; i++) {
        const r = R[i];
        if (inside(r, 0.5) < 0.25) continue;
        if (S.fd < 0.9 && r.th > 0.7 && lerp(S.fd, 1, ss(S.f0, S.f1, r.ph)) < 0.7) continue;
        const l = len(r) * (0.8 + 0.35 * rs()),
          m = S.k === 'd' ? (near ? (S.tp > 20 ? 18 : 12) : S.tp > 20 ? 9 : 6) : near ? 5 : 3,
          [L] = grow(r, l, m, S.r * 1.05 + (i / cnt) * 0.9, S.k === 'd' ? 0.9 : 0.05, comb(S, r, side, rs)),
          k = S.r * (S.k === 't' && !near ? 1.5 : 1) * (S.k === 'd' && !near ? 1.35 : 1),
          f = rs() * 6;
        for (let j = 1; j < L.length; j++) L[j][0] += Math.sin(f + j) * 0.12;
        if (fine && !(lt && S.tp > 20)) {
          const n1 = Math.round(Math.max(lt ? 9 : 14, l * (lt ? 1.55 : 2.6))),
            r1 = k * 0.62,
            f1 = rs() * 6.28,
            sh = 0.8 + 0.35 * rs();
          for (const z of [0, Math.PI]) {
            const Q1 = [];
            for (let j = 0; j < n1; j++) {
              const t = (j / (n1 - 1)) * (L.length - 1),
                a = Math.min(L.length - 2, Math.floor(t)),
                g = t - a,
                A1 = L[Math.max(0, a - 1)],
                B1 = L[a],
                C1 = L[a + 1],
                D1 = L[Math.min(L.length - 1, a + 2)],
                h = i3 => 0.5 * (2 * B1[i3] + (C1[i3] - A1[i3]) * g + (2 * A1[i3] - 5 * B1[i3] + 4 * C1[i3] - D1[i3]) * g * g + (3 * B1[i3] - A1[i3] - 3 * C1[i3] + D1[i3]) * g * g * g),
                T1 = norm([C1[0] - B1[0], C1[1] - B1[1], C1[2] - B1[2]]),
                U1 = norm([T1[1] * 0.2 - T1[2], T1[2] * 0.3 - T1[0] * 0.2, T1[0] - T1[1] * 0.3]),
                V1 = [T1[1] * U1[2] - T1[2] * U1[1], T1[2] * U1[0] - T1[0] * U1[2], T1[0] * U1[1] - T1[1] * U1[0]],
                w1 = f1 + z + ((j / (n1 - 1)) * l) / (r1 * 3.4) * 3.14,
                c1 = Math.cos(w1) * r1 * 0.62,
                s1 = Math.sin(w1) * r1 * 0.62;
              Q1.push([h(0) + U1[0] * c1 + V1[0] * s1, h(1) + U1[1] * c1 + V1[1] * s1, h(2) + U1[2] * c1 + V1[2] * s1]);
            }
            o.tube(Q1, t => r1 * 0.66 * (t > 0.95 ? 0.5 : 1), sh, 0.31, 7, Math.max(1, l / 2), lt ? 3 : 5);
          }
          continue;
        }
        o.tube(
          L,
          S.pl
            ? t => k * (1 + 0.26 * Math.abs(Math.sin(t * l * 2.1 + f))) * (t > 0.96 ? 0.4 : 1)
            : t => k * (1 + 0.16 * Math.sin(t * l * 5 + f)) * (t > 0.93 ? 0.45 : 1),
          0.8 + 0.35 * rs(),
          0.31,
          7,
          Math.max(1, l / 3),
          lt ? 3 : q > 0 ? 6 : near ? 4 : 3
        );
      }
    } else if (S.kos) {
      // короткие косички назад: плотно к голове от лба до затылка, свободных концов нет
      const n = S.n,
        G1 = 1.36,
        at3 = (a, el, h) => {
          const wd = G1 * (1 - 0.34 * ss(1.7, 3.3, el)),
            cx = Math.cos(a * wd),
            v = [Math.sin(a * wd), Math.sin(el) * cx, Math.cos(el) * cx],
            R1 = sk.at(v[0], v[1], v[2]) + h;
          return [v[0] * R1, v[1] * R1, v[2] * R1];
        },
        ok = (a, el) => {
          const v = at3(a, el, 0),
            th = Math.atan2(Math.abs(v[0]), v[2]),
            ph = Math.atan2(v[1], Math.hypot(v[0], v[2])),
            f = lerp(1, lerp(st.fd, 1, ss(st.f0, st.f1, ph)), ss(0.55, 0.85, th));
          return (ph - at(st.L, th)) * RAD > 0.1 && f > 0.42;
        };
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * 2 - 1;
        // видимая часть ряда: от линии роста спереди до конца волос сзади
        let e0 = -1,
          e1 = -1;
        for (let el = 0.1; el < 3.9; el += 0.03)
          if (ok(a, el)) {
            if (e0 < 0) e0 = el;
            e1 = el;
          } else if (e0 >= 0) break;
        if (e1 - e0 < 0.35) continue;
        e1 -= 0.05 * rs();
        const m = near ? 40 : q === -1 ? 11 : 7,
          L = [];
        for (let j = 0; j < m; j++) L.push(at3(a, lerp(e0, e1, j / (m - 1)), S.r * (q > 0 ? 0.3 : 0.45)));
        const tp = t => (0.45 + 0.55 * ss(0, 0.13, t)) * (1 - 0.6 * ss(0.86, 1, t));
        if (!fine) {
          o.tube(L, t => S.r * 1.05 * tp(t) * (near ? 0.86 + 0.2 * Math.abs(Math.sin(t * 60)) : 1), 0.9 + 0.2 * rs(), 0.31, 7, 12, q > 0 ? 6 : near ? 4 : 3);
          continue;
        }
        let len0 = 0;
        for (let j = 1; j < m; j++) len0 += Math.hypot(L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1], L[j][2] - L[j - 1][2]);
        // три пряди заплетены по-настоящему: каждая ходит из стороны в сторону и ныряет под соседние
        const n1 = Math.round(len0 * (lt ? 4.6 : 8)),
          f1 = rs() * 6.28,
          sh = 0.85 + 0.3 * rs();
        for (let z = 0; z < 3; z++) {
          const Q1 = [];
          for (let j = 0; j < n1; j++) {
            const t = j / (n1 - 1),
              el = lerp(e0, e1, t),
              p = at3(a, el, 0),
              p1 = at3(a, el + 0.02, 0),
              N1 = norm(p),
              T1 = norm([p1[0] - p[0], p1[1] - p[1], p1[2] - p[2]]),
              B1 = [T1[1] * N1[2] - T1[2] * N1[1], T1[2] * N1[0] - T1[0] * N1[2], T1[0] * N1[1] - T1[1] * N1[0]],
              w1 = f1 + (t * len0 * 6.283) / 1.25 + z * 2.0944,
              k = tp(t),
              x = Math.sin(w1) * 0.27 * k,
              h = (0.2 + 0.13 * Math.sin(2 * w1)) * k;
            Q1.push([p[0] + B1[0] * x + N1[0] * h, p[1] + B1[1] * x + N1[1] * h, p[2] + B1[2] * x + N1[2] * h]);
          }
          o.tube(Q1, t => 0.185 * tp(t), sh, 0.31, 7, len0 / 2.2, lt ? 3 : 5);
        }
        // волосы от пробора стянуты к косичке, сам пробор остаётся светлой линией
        const m2 = Math.round(len0 / (lt ? 0.3 : 0.13));
        for (const s of [1, -1])
          for (let j = 0; j < m2; j++) {
            const el = lerp(e0, e1, (j + rs()) / m2),
              a1 = a + (s * (0.86 - 0.12 * rs())) / n,
              a2 = a + (s * 0.22) / n,
              Q2 = [],
              M2 = [];
            for (let u = 0; u < 4; u++) {
              const t = u / 3,
                p = at3(lerp(a1, a2, t), el + 0.1 * t * t, 0.03 + 0.12 * t);
              Q2.push(p);
              M2.push(norm(p));
            }
            o.strip(Q2, M2, lt ? 0.1 : 0.05, (rs() * 3) | 0, 0.75 + 0.5 * rs(), 0.05, 0, 1, 0.55, rs() < 0.5);
          }
      }
    } else if (S.k === 'b') {
      // косички вдоль головы: ряды спереди назад, дальше свободные концы
      const n = S.n;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * 2 - 1,
          L = [],
          far = near ? 26 : q === -1 ? 10 : 7;
        // ряд лежит в наклонной плоскости: у лба ряды сходятся ближе, на затылке ещё ближе
        for (let j = 0; j < far; j++) {
          const t = j / (far - 1),
            el = lerp(0.18, 2.75, t),
            wd = 1.52 * (1 - 0.3 * ss(0.5, 1, t)),
            y0 = Math.sin(el),
            z0 = Math.cos(el),
            sx = Math.sin(a * wd),
            cx = Math.cos(a * wd),
            v = [sx, y0 * cx, z0 * cx],
            R1 = sk.at(v[0], v[1], v[2]),
            th = Math.atan2(Math.abs(v[0]), v[2]),
            ph = Math.atan2(v[1], Math.hypot(v[0], v[2]));
          if ((ph - at(st.L, th)) * RAD < 0.25) continue;
          L.push([v[0] * (R1 + S.r * 0.45), v[1] * (R1 + S.r * 0.45), v[2] * (R1 + S.r * 0.45)]);
        }
        if (L.length < 4) continue;
        // хвост
        const e = L[L.length - 1],
          tl = S.tp * gl * (0.85 + 0.3 * rs()),
          k = near ? 7 : 3;
        for (let j = 1; j <= k; j++) {
          const y = e[1] - (tl * j) / k,
            g = Math.max(7.6, Math.hypot(e[0], e[2] + 2.4)) / (Math.hypot(e[0], e[2] + 2.4) || 1);
          L.push([
            e[0] * lerp(1, g, Math.min(1, j / 2)),
            y,
            (e[2] + 2.4) * lerp(1, g, Math.min(1, j / 2)) - 2.4,
          ]);
        }
        const len_ = L.length;
        o.tube(
          L,
          t =>
            S.r *
            (0.82 + 0.3 * Math.abs(Math.sin(t * len_ * (S.n > 10 ? 1.5 : 1.15)))) *
            (t < 0.04 ? 0.6 : t > 0.97 ? 0.4 : 1),
          0.85 + 0.25 * rs(),
          0,
          0,
          len_ * 0.3,
          q > 0 ? 6 : near ? 4 : 3
        );
      }
    }
  }
  if (q >= 0 && S && (S.af || (!q && S.k !== 'b'))) cap(K, ob, S, st, P, N, o, S.af && q ? 0 : 1, 0, lt ? 2 : fine);
  if (q >= 0 && !(fine && S && (S.k === 'r' || S.k === 's' || S.af))) nap(K, ob, S, st, P, N, o, q);
  else if (q < 0 && S && S.k !== 'b') {
    // вдали и для тени волосы: гладкая шапка той же формы и цвета
    // под машинку: цвет уже на коже, а грубая шапка дала бы рваный край
    // под машинку цвет уже на коже: грубая шапка дала бы рваный край
    if (q === -2 || S.k !== 's') cap(K, ob, S, st, P, N, o, 1);
    if (q === -1 && S.k !== 's') {
      const n = o.i.length;
      cap(K, ob, S, st, P, N, o, 2);
      o.cap = [n, o.i.length - n];
    }
  }
  // окладистая борода: кожа щёк и подбородка поднята на толщину бороды, на ней завитки
  const bush = (th, ph) => {
    const a = beardAt(st.B, th, ph),
      ch = ss(1.15, 0.1, th),
      lo = ss(-0.66, -1.05, ph);
    return a < 0.3 ? null : [ss(0.3, 0.75, a) * (0.1 + 1.6 * ch * lo) * (0.2 + 0.8 * ss(1.25, 0.7, th)), ss(0.4, 0.9, a) * lo * ch * ch * 1.35];
  };
  if (ob.bd === 11 && q > -2) {
    const { A, H, c } = K,
      O = H.org,
      ix = q > 0 ? A.ix : A.l0,
      lv = q > 0 ? null : A.lv,
      V = new Map(),
      put = i0 => {
        const i = lv ? lv[i0] : i0;
        if (V.has(i)) return V.get(i);
        const b = c[i * 3 + 2] > 0.3 ? null : bush(c[i * 3], c[i * 3 + 1]);
        let k = -1;
        if (b) {
          k = o.p.length / 3;
          o.p.push(
            P[i * 3] + O[0] - C0[0] + N[i * 3] * b[0],
            P[i * 3 + 1] + O[1] - C0[1] + N[i * 3 + 1] * b[0] - b[1],
            P[i * 3 + 2] + O[2] - C0[2] + N[i * 3 + 2] * b[0] + b[1] * 0.12
          );
          o.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
          o.t.push(0, -1, 0.2);
          o.u.push((0.1 + 0.8 * clamp(c[i * 3] / 2, 0, 1)) / 8, 0.3 + 0.3 * clamp(-c[i * 3 + 1] - 0.6, 0, 1));
          o.c.push(0.9, 0.5 + 0.5 * ss(0.3, 1.5, b[0] + b[1]), q > 0 ? 0.75 : 1);
        }
        V.set(i, k);
        return k;
      };
    for (let i = 0; i < ix.length; i += 3) {
      const a = put(ix[i]),
        b = put(ix[i + 1]),
        d = put(ix[i + 2]);
      if (a >= 0 && b >= 0 && d >= 0) o.i.push(a, b, d);
    }
  }
  // ---------- борода ----------
  if (ob.bd && (fine || (ob.bd !== 1 && ob.bd !== 6 && ob.bd !== 8 && ob.bd !== 10))) {
    const B = st.B,
      R = rootsOf(K, 'br', P, N, q < 0 ? 500 : 0),
      l0 = [0, 0.26, 0.8, 0.9, 0.6, 1.5, 0.2, 5.6, 0.3, 0.5, 0.45, 5.2, 0.9][ob.bd],
      dn = [0, 6, 7, 7, 9, 10, 4, 10, 6, 6, 6, 0, 7][ob.bd] * (1 - (ob.bn || 0) * 0.08),
      lg = ob.bd === 7 || ob.bd === 11,
      cnt = fine && ob.bd !== 11 ? R.length : Math.min(R.length, Math.round([0, 0, 900, 900, 0, 1700, 0, 2200, 0, 260, 300, 2600, 700][ob.bd] * Math.min(1, Q * 1.05)));
    for (let i = 0; i < cnt; i++) {
      const r = R[i],
        mu = r.ph > -0.73 && r.th < 0.3,
        // отдельные усы сходят на нет к углам рта
        a = Math.min(1, (r.e > 0.3 ? 0 : beardAt(B, r.th, r.ph)) * (fine && mu ? 2.6 : 1)) * (fine && mu && (ob.bd === 8 || ob.bd === 9 || ob.bd === 10) ? 1 - 0.75 * ss(0.17, 0.27, r.th) : 1);
      if (a < (fine ? 0.12 : 0.2) + 0.5 * rs()) continue;
      // длинная борода растёт с лица, а не с шеи: иначе снизу торчат лучи
      if (lg && r.ph < -1.13) continue;
      // в матче одиночные волоски щетины под подбородком рябят на светлом вороте: там хватает тона кожи
      if (lt && (ob.bd === 1 || ob.bd === 6) && r.ph < -0.88) continue;
      // усы не заходят на губу
      if (fine && r.th < 0.215 && r.ph > -0.79 && r.ph < lipTop(r.th) + 0.004) continue;
      if (!fine && ob.bd === 9 && r.th < 0.32 && r.ph > -0.78) continue;
      if (ob.bd === 11) {
        const b = bush(r.th, r.ph);
        if (!b || r.th > 1.12) continue;
        if (fine && r.th < 0.2 && r.ph > -0.7 && r.ph < lipTop(r.th) + 0.01) continue;
        const h = b[0] * (0.7 + 0.35 * rs()),
          x0 = [r.x + r.nx * h, r.y + r.ny * h - b[1] * (0.9 + 0.15 * rs()), r.z + r.nz * h + b[1] * 0.12],
          l = (0.8 + 0.8 * rs() + 0.5 * Math.min(1, b[1])) * (0.4 + 0.6 * ss(1.1, 0.55, r.th)) * (r.th < 0.36 && r.ph > -0.78 ? (fine ? 0.14 : 0.35) : 1),
          m = q >= 0 ? 7 : 4,
          a0 = rs() * 6.28,
          rr = 0.17 + 0.12 * rs(),
          D = norm([r.nx * 0.6 + (rs() - 0.5) * 0.7, -0.9 + r.ny * 0.3, r.nz * 0.5 + (rs() - 0.3) * 0.5]),
          L = [],
          M = [];
        for (let j = 0; j < m; j++) {
          const t = j / (m - 1),
            g = a0 + t * 7;
          L.push([
            x0[0] + D[0] * l * t + Math.cos(g) * rr,
            x0[1] + D[1] * l * t,
            x0[2] + D[2] * l * t + Math.sin(g) * rr,
          ]);
          M.push(norm([r.nx + Math.cos(g) * 0.5, r.ny, r.nz + Math.sin(g) * 0.5]));
        }
        if (fine) fib(L, M, 0.3, 6, 1, 0.8 + 0.4 * rs(), 0.45, { lf: 0.14, w: 0.036, wb: 0.12, cl: 0, st: 0.3, ds: 0.3, m: 4 });
        else o.strip(L, M, 0.34 * Math.min(1.8, Math.max(1, dens)), TL.d[(rs() * 3) | 0], 0.75 + 0.45 * rs(), 1, 0, 0.9, 0.45);
        continue;
      }
      const ch = ss(0.75, 0.1, r.th),
        n = [r.nx, r.ny, r.nz],
        l = mu ? (fine ? clamp((r.ph - Math.max(-0.72, lipTop(r.th))) * 9.5, 0.14, ob.sm > 4 ? 0.45 : 0.55) : Math.min(1.1, l0 * 1.05)) : l0 * (0.6 + 0.55 * rs()) * (0.55 + 0.6 * ch) * (0.45 + 0.55 * a),
        s = Math.sign(r.x) || 1;
      // усы от середины в стороны, щёки вниз и вперёд, подбородок вниз
      let d = mu ? (fine ? [s * 0.7, -0.85, 0.05] : [s * 0.95, -0.55, 0.05]) : lg ? [-r.x * 0.1, -1, 0.3 + 0.5 * ss(-0.95, -1.2, r.ph)] : [s * 0.06 - r.x * 0.03 * ch, -1, 0.28];
      const j0 = fine && mu ? 0.4 : 1;
      d = norm([d[0] + (rs() - 0.5) * 0.5 * j0, d[1] + (rs() - 0.5) * 0.3 * j0, d[2] + (rs() - 0.5) * 0.4 * j0]);
      const k0 = d[0] * n[0] + d[1] * n[1] + d[2] * n[2],
        // длинная борода под челюстью свисает, а не стелется по шее
        k = lg ? Math.min(0, k0) : k0;
      d = norm([d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k]);
      const m = fine ? 4 : l > 1.2 ? 4 : l > 0.8 ? 3 : 2,
        L = [],
        M = [];
      for (let j = 0; j < m; j++) {
        const t = j / (m - 1),
          u = mu
            ? 0.12 + 0.12 * t
            : (ob.bd === 11 ? 0.62 : lg ? 0.45 : 0.3) * Math.sin(Math.min(1, t * 1.4) * 1.57) * Math.min(1.4, l);
        L.push([
          r.x + d[0] * l * t + n[0] * u,
          r.y + d[1] * l * t + n[1] * u - (lg ? t * t * 0.6 : 0),
          r.z + d[2] * l * t + n[2] * u,
        ]);
        M.push(n);
      }
      if (fine) {
        fib(L, M, ob.bd === 1 || ob.bd === 6 ? 1.1 : 0.62, Math.round(dn * a * (mu && ob.bd !== 1 && ob.bd !== 6 ? (ob.bd === 4 ? 1.15 : 1.8) : 1) + rs() * 0.8), 1, 0.95, 0.6, { lf: 0.1, w: (mu ? 0.031 : 0.038) * (ob.bd === 1 || ob.bd === 6 ? 0.32 : 1), wb: mu ? 0.03 : 0.07, cl: 0, st: mu ? 0.2 : ob.bd === 1 || ob.bd === 6 ? 1.1 : 0.55, ds: mu ? 0.2 : 0.3, m: 3 });
        continue;
      }
      o.strip(
        L,
        M,
        clamp(l * (ob.bd === 11 ? 0.42 : 0.32), 0.22, ob.bd === 11 ? 1.7 : 0.9) * Math.min(2, Math.max(1, dens)) * (0.75 + 0.5 * rs()),
        ob.bd === 11 ? (rs() < 0.7 ? 7 : 6) : ob.bd === 4 || a < 0.75 || i > cnt * 0.45 ? 4 : 3,
        0.85 + 0.25 * rs(),
        1,
        0.2,
        1,
        0.55,
        rs() < 0.5
      );
    }
  }
  // ---------- брови: волоски по дуге ----------
  if (fine) {
    const { A, H, c } = K,
      O = H.org,
      [ix0, ixn] = H.part.skin,
      bw = ob.bw || [0, 0, 3, 0, 0, 0],
      x0 = 0.06,
      xl = 0.55 + ((ob.e && ob.e.bl) || 0) * 0.012,
      y0 = (ob.fem ? -0.058 : -0.126) + (ob.pp ? lerp(0.036, (ob.pp[2] / 100 - 0.123) * 1.13, ob.pk ?? 0.85) : 0.018) + bw[5] * 0.006,
      th0 = (ob.fem ? 0.026 : 0.048) * (1 + (ob.f?.br || 0) * 0.16) * (1 + bw[1] * 0.09),
      ar = 0.03 + bw[2] * 0.0032,
      tl = bw[3] * 0.014 - 0.13,
      T3 = [];
    for (let i = ix0; i < ix0 + ixn; i += 3) {
      const v = [A.ix[i], A.ix[i + 1], A.ix[i + 2]],
        t = (c[v[0] * 3] + c[v[1] * 3] + c[v[2] * 3]) / 3,
        f = (c[v[0] * 3 + 1] + c[v[1] * 3 + 1] + c[v[2] * 3 + 1]) / 3;
      if (t < 0.85 && Math.abs(f - y0) < 0.24) {
        const q = k => [P[v[k] * 3], P[v[k] * 3 + 1], P[v[k] * 3 + 2]],
          a = q(0),
          b = q(1),
          d = q(2),
          u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        T3.push([v, Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2]);
      }
    }
    for (const [v, ar2] of T3) {
      const nn = ar2 * 215;
      for (let j = 0; j < nn; j++) {
        if (j + 1 > nn && rs() > nn - j) break;
        let a = rs(),
          b = rs();
        if (a + b > 1) {
          a = 1 - a;
          b = 1 - b;
        }
        const W = [1 - a - b, a, b],
          g = (X, k, m = 3) => X[v[0] * m + k] * W[0] + X[v[1] * m + k] * W[1] + X[v[2] * m + k] * W[2],
          t = g(c, 0),
          f = g(c, 1),
          x = (t - x0) / xl;
        if (x < 0 || x > 1) continue;
        const mid = y0 + ar * (1 - ((x - 0.6) / 0.6) ** 2) - ar * 0.55 + (t - 0.36) * tl - (ob.fem ? 0 : 0.006) * ss(0.7, 1, x),
          wd = th0 * (0.56 + 0.44 * ss(0, 0.3, x)) * (1 - 0.5 * ss(0.5, 1.02, x)),
          y = (f - mid) / wd,
          dn = (1 - ss(0, 1.25, Math.abs(y))) * (0.12 + 0.88 * ss(0, 0.4, x)) * (1 - 0.55 * ss(0.72, 1.02, x)) * (0.82 + bw[4] * 0.05);
        if (rs() > dn) continue;
        const s = Math.sign(g(P, 0)) || 1,
          n = norm([g(N, 0), g(N, 1), g(N, 2)]),
          up = lerp(0.5, -0.1, ss(0, 0.3, x)) - y * 0.6 - 0.4 * ss(0.6, 1, x),
          d0 = [s * lerp(0.35, 1, ss(0, 0.3, x)), up + (rs() - 0.5) * 0.22, -0.35 * x],
          k = d0[0] * n[0] + d0[1] * n[1] + d0[2] * n[2],
          D = norm([d0[0] - n[0] * k, d0[1] - n[1] * k, d0[2] - n[2] * k]),
          l = (0.42 + 0.22 * rs()) * (0.75 + 0.25 * ss(0, 0.3, x)) * (1 - 0.35 * ss(0.8, 1, x)),
          p = [g(P, 0) + O[0] - C0[0], g(P, 1) + O[1] - C0[1], g(P, 2) + O[2] - C0[2]],
          L = [],
          M = [];
        for (let i = 0; i < 4; i++) {
          const q = i / 3,
            h = 0.02 + 0.09 * Math.sin(q * 2.2);
          L.push([p[0] + D[0] * l * q + n[0] * h, p[1] + D[1] * l * q + n[1] * h - 0.05 * q * q, p[2] + D[2] * l * q + n[2] * h]);
          M.push(n);
        }
        o.strip(L, M, t => 0.021 * (1 - 0.65 * t * t), (rs() * 3) | 0, 1.05 + 0.95 * rs(), 0.65, 0, 1, 0.6, rs() < 0.5);
      }
    }
  }
  // ---------- ресницы ----------
  if (q > -1) {
    const O = K.H.org;
    for (const s of ['l', 'r'])
      for (const [w, L0] of K.H['lid' + s].entries()) {
        const V = L0.map(i => [
            P[i * 3] + O[0] - C0[0],
            P[i * 3 + 1] + O[1] - C0[1],
            P[i * 3 + 2] + O[2] - C0[2],
          ]),
          m = V.length,
          b = o.p.length / 3,
          up = w ? -1 : 1;
        for (let i = 0; i < m; i++) {
          const t = i / (m - 1),
            v = V[i],
            sx = (s === 'l' ? 1 : -1) * (t - 0.4) * 0.35,
            l = (w ? 0.34 : 0.62) * (0.5 + 0.7 * ss(0, 0.6, t)) * ss(1.06, 0.9, t);
          lash(o, v[0], v[1] - 0.02 * up, v[2] + 0.05, i / 4);
          lash(o, v[0] + sx * l * 1.6, v[1] + up * l * (w ? 0.55 : 0.62), v[2] + l * 0.95, i / 4, 1);
          if (i) o.i.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2 - 1, b + i * 2 + 1, b + i * 2);
        }
      }
  }
  return o.done();
}
// куда растёт короткий волос: та же формула, что в art/lyudi/vors.py, поэтому нити рисунка идут вдоль ворса
function flow(x, y, z, th, ph) {
  const top = ss(0.15, 0.75, ph),
    s = Math.sign(x),
    a = norm([x * 0.12, -0.55 - 0.5 * (1 - top), (z + 2.2) * 0.088 + 1.2 * top]),
    b = norm([s * 0.1, -1, 0.3]),
    m = norm([s * 0.95, -0.6, 0]),
    wb = ss(-0.12, -0.4, ph) * ss(1.45, 1.2, th),
    wm = ss(0.36, 0.28, th) * ss(-0.76, -0.7, ph) * ss(-0.5, -0.56, ph) * ss(0, 0.03, th);
  return [0, 1, 2].map(i => lerp(lerp(a[i], b[i], wb), m[i], wm));
}
// толщина шара афро в точке, см
const ball = (S, st, th, ph, g) => {
  const d = (ph - at(st.L, th)) * RAD,
    f = lerp(1, lerp(st.fd, 1, ss(st.f0, st.f1, ph)), ss(0.55, 0.85, th));
  return lerp(lerp(S.sd, S.bk, ss(1.65, 2.25, th)), S.tp, ss(S.q0 ?? 0.05, S.q1 ?? 0.62, ph)) * g * (0.3 + 0.7 * ss(0, 1.7, d)) * ss(0.3, 0.85, f);
};
// шапка: упрощённая кожа головы, поднятая на толщину причёски
function cap(K, ob, S, st, P, N, o, lod, q = -1, fine_ = 0) {
  const { A, H, c } = K,
    O = H.org,
    L = A['l' + lod],
    M = new Map(),
    g = ob.ln || 1,
    up = S.up || 0.4,
    tk = [
      S.k === 's'
        ? 0.3
        : S.k === 'c' || S.k === 'a'
          ? Math.min(3.6, S.tp * (S.rad ? 0.8 : 0.2 + 0.2 * ss(0.6, 1, g)))
          : S.k === 't'
            ? 0.6 + 0.6 * ss(0.4, 1, g)
            : Math.min(2, 0.3 + S.tp * 0.13 * (0.6 + up)),
      S.k === 's'
        ? 0.2
        : S.k === 'c' || S.k === 'a'
          ? Math.min(3.2, S.sd * (S.rad ? 0.75 : 0.25 + 0.2 * ss(0.6, 1, g)))
          : S.k === 't'
            ? 0.9
            : Math.min(1.3, 0.12 + S.sd * 0.17),
    ],
    put = v => {
      if (M.has(v)) return M.get(v);
      const th = c[v * 3],
        ph = c[v * 3 + 1],
        ea = ss(0.35, 0.27, c[v * 3 + 2]),
        d = (ph - at(st.L, th)) * RAD,
        f = lerp(1, lerp(st.fd, 1, ss(st.f0, st.f1, ph)), ss(0.55, 0.85, th)),
        a = ss(...(fine_ && S.af ? (fine_ > 1 ? [0, 0.6] : [0.35, 1.1]) : [-0.1, 0.5]), d) * ea * ss(0.35, 0.8, f);
      let r = -1;
      if (a > 0.05) {
        const cr = S.fl === 'c' ? 0.12 + 1.5 * ss(3.6, 1.2, Math.abs(P[v * 3])) : 1,
          t = S.af
            ? (ball(S, st, th, ph, g) * (fine_ > 1 ? 0.62 : fine_ ? 0.72 : 1) + (q < 0 ? 0.7 * ss(0.5, 2, d) * ss(0.35, 0.8, f) : 0)) * ss(-0.1, 0.35, d) * ea
            : lerp(tk[1], tk[0], ss(0.0, 0.6, ph)) * g * (0.25 + 0.75 * ss(0, 2.2, d)) * a * cr,
          n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]],
          x = P[v * 3] + O[0] - C0[0] + n[0] * t,
          y = P[v * 3 + 1] + O[1] - C0[1] + n[1] * t,
          z = P[v * 3 + 2] + O[2] - C0[2] + n[2] * t;
        r = o.p.length / 3;
        o.p.push(x, y, z);
        o.n.push(n[0], n[1], n[2]);
        o.t.push(0, 0, 1);
        o.u.push(
          q < 0 ? 0.01 + 0.98 * clamp(Math.atan2(x, y + 4) / 3 + 0.5, 0, 1) : (0.08 + 0.84 * clamp(Math.atan2(x, y + 4) / 3 + 0.5, 0, 1)) / 8,
          q < 0 ? 0.98 * clamp((9 - z) / 19, 0, 1) : 0.22 + 0.4 * clamp((9 - z) / 19, 0, 1)
        );
        // -1: шапка для матча, у неё на листе своя картинка
        o.c.push(1, S.af && q >= 0 ? 0.35 + 0.65 * ss(0.2, 2.2, t) : 1, q < 0 ? -1 : S.k === 'c' ? 0.25 : 0.2);
      }
      M.set(v, r);
      return r;
    };
  for (let i = 0; i < L.length; i += 3) {
    const a = put(A.lv[L[i]]),
      b = put(A.lv[L[i + 1]]),
      d = put(A.lv[L[i + 2]]);
    if (a >= 0 && b >= 0 && d >= 0) o.i.push(a, b, d);
  }
}
// ворс: кожа под волосами повторяется слоями, в каждом следующем слое остаются только длинные волоски
function nap(K, ob, S, st, P, N, o, q) {
  const { A, H, c, uv, n } = K,
    O = H.org,
    lh = S ? { s: 0.5, r: 0.8, c: 0.55, a: 0.8 }[S.k] || 0 : 0,
    lb = [0, 0, 0.5, 0.45, 0.14, 0.75, 0, 0.9, 0, 0.16, 0.12, 1.0, 0.4][ob.bd || 0],
    LY = q > 1 ? 7 : q > 0 ? 5 : 2;
  if (!lh && !lb) return;
  const W = new Float32Array(n),
    F = new Float32Array(n),
    E = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = c[i * 3 + 2];
    if (k > 0.5) continue;
    const ea = ss(0.35, 0.27, k),
      th = c[i * 3],
      ph = c[i * 3 + 1];
    let a = 0,
      l = 0;
    if (lh && ea) {
      const d = (ph - at(st.L, th)) * RAD,
        sd = ss(0.55, 0.85, th),
        f = lerp(1, lerp(st.fd, 1, ss(st.f0, st.f1, ph)), sd),
        top = ss(0.16, 0.52, ph + 0.08 * Math.cos(th * 2)),
        L =
          lerp(lerp(S.sd, S.bk, ss(1.65, 2.25, th)), S.tp, top) *
          (ob.ln || 1) *
          (S.fl === 'c' ? 0.07 + 0.93 * ss(3.6, 2, Math.abs(P[i * 3])) : 1);
      a = ss(-0.1, ob.sq > 4 ? 0.3 : 1.3, d) * ea * ss(0.42, 0.95, f);
      l = Math.min(lh, L * (S.k === 's' ? 1 : 0.6)) * ((ob.sq ? 0.06 : 0.35) + (ob.sq ? 0.94 : 0.65) * ss(0, 1.8, d)) * (0.4 + 0.6 * f);
      if (S.thin) a *= lerp(1, S.thin, ss(0.2, 0.75, ph));
    }
    // 4: борода трёх дней, волоски короткие и сквозь них видна кожа
    const b = lb && !((ob.bd === 9 || ob.bd === 10) && th < 0.34 && ph > -0.78) ? beardAt(st.B, th, ph) * ea * (ob.bd === 4 ? 0.64 : ob.bd === 10 ? 0.5 : 1) : 0;
    W[i] = Math.max(a, b);
    if (W[i] < 0.02) continue;
    F[i] = b / (a + b);
    E[i] = lerp(l, lb * (0.4 + 0.6 * b), F[i]);
  }
  const ix = A.ix,
    M = new Int32Array(n).fill(-1),
    V = [],
    T3 = [];
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t],
      b = ix[t + 1],
      d = ix[t + 2];
    if (W[a] + W[b] + W[d] < 0.06 || c[a * 3 + 2] > 0.5 || c[b * 3 + 2] > 0.5 || c[d * 3 + 2] > 0.5) continue;
    for (const v of [a, b, d]) {
      if (M[v] < 0) M[v] = V.push(v) - 1;
      T3.push(M[v]);
    }
  }
  for (let y = 1; y <= LY; y++) {
    const h = y / LY,
      base = o.p.length / 3;
    for (const v of V) {
      const x = P[v * 3] + O[0] - C0[0],
        yy = P[v * 3 + 1] + O[1] - C0[1],
        z = P[v * 3 + 2] + O[2] - C0[2],
        nx = N[v * 3],
        ny = N[v * 3 + 1],
        nz = N[v * 3 + 2],
        f = flow(x, yy, z, c[v * 3], c[v * 3 + 1]),
        k = f[0] * nx + f[1] * ny + f[2] * nz,
        d = norm([f[0] - nx * k, f[1] - ny * k, f[2] - nz * k]),
        l = E[v],
        u = l * h * 0.5,
        g = l * h * h * 0.8;
      o.p.push(x + nx * u + d[0] * g, yy + ny * u + d[1] * g, z + nz * u + d[2] * g);
      o.n.push(nx, ny, nz);
      o.t.push(d[0] + nx * 0.35, d[1] + ny * 0.35, d[2] + nz * 0.35);
      o.u.push(uv[v * 2], uv[v * 2 + 1]);
      o.c.push(W[v], h, 3 + F[v]);
    }
    for (const i of T3) o.i.push(base + i);
  }
}
function lash(o, x, y, z, u, e = 0) {
  o.p.push(x, y, z);
  o.n.push(0, 0.2, 1);
  o.t.push(0, 0.5, 0.8);
  o.u.push((4.08 + 0.84 * (Math.abs((u % 2) - 1) * 0.98 + 0.01)) / 8, e ? 0.98 : 0.42);
  o.c.push(0.55, 1, 2);
}
// ---------- материал ----------
const VS_ = `attribute vec3 aT;attribute vec3 aS;varying vec3 vT,vS,vP3;`;
export function strandMat(tex, vs, live) {
  const m = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.55,
    metalness: 0,
    envMapIntensity: 0.35,
    side: T.DoubleSide,
    alphaTest: 0.38,
  });
  m.alphaToCoverage = true;
  m.name = 'hair';
  const U = (m.userData.U = {
    uC0: { value: new T.Vector3() },
    uC1: { value: new T.Vector3() },
    uB0: { value: new T.Vector3() },
    uB1: { value: new T.Vector3() },
    uG: { value: 0 },
    uWet: { value: 0 },
    uSp: { value: 1 },
    uTk: { value: 0 },
    uTC: { value: new T.Vector3() },
    uW: { value: new T.Vector3() },
    tV: { value: vs },
    uMo: { value: 0 },
    uS0: { value: new T.Vector3() },
    uS1: { value: new T.Vector3() },
    uS2: { value: new T.Vector3() },
  });
  // край волоска прозрачен, но сквозь бороду и причёску не должен просвечивать фон страницы: волосы ложатся после кожи
  m.blending = T.CustomBlending;
  m.blendSrc = T.SrcAlphaFactor;
  m.blendDst = T.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = T.OneFactor;
  m.blendDstAlpha = T.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = q.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n' + VS_ + (live ? 'attribute vec3 aM;attribute vec4 aF;uniform float uMo;uniform vec3 uS0,uS1,uS2;' : '')
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' +
          // борода идёт за челюстью, свободные концы волос отстают от головы и не заходят внутрь неё
          (live
            ? 'transformed+=aM*uMo*.5;if(aF.x>0.){vec3 sw=mix(uS1,uS2,aF.y)*aF.x*(.7+.6*aF.y);vec3 ho=normalize(position-uS0);sw-=ho*min(dot(sw,ho),0.);transformed+=sw;}\n'
            : '') +
          (live ? 'vS=aS*.001;vP3=position*.2;' : 'vS=aS;vP3=position*100.;') +
          'vec3 oT=aT;\n#ifdef USE_SKINNING\noT=mat3(skinMatrix)*oT;\n#endif\nvT=normalMatrix*oT;'
      );
    q.fragmentShader = q.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vT,vS,vP3;uniform vec3 uC0,uC1,uB0,uB1;uniform float uG,uWet,uSp,uTk;uniform vec3 uTC,uW;uniform sampler2D tV;float gS=0.,gA=1.;\nfloat h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}'
      )
      .replace(
        '#include <map_fragment>',
        `vec4 tt=texture2D(map,vMapUv);float vv=fract(vMapUv.y*.999);gS=tt.b-.5;gA=vS.y;
vec3 hc=mix(vS.z>.5?uB0:uC0,vS.z>.5?uB1:uC1,clamp(tt.r*.62+vv*.42-.12,0.,1.))*vS.x*(.55+.75*tt.r);
if(vS.z<.5&&(vS.z<.07||vS.z>.09)&&uTk>.01){float tp=vS.z>.3?smoothstep(.42,.475,vS.z):smoothstep(.5,1.,vv);hc=mix(hc,uTC*vS.x*(.5+.8*tt.r),tp*uTk);}
if((vS.z>.22&&vS.z<.28)||(vS.z>.7&&vS.z<.8)){vec3 q=vP3*3.1;float a=vn(q.xy*1.7+q.z)*.5+vn(q.yz*2.3+q.x*1.3)*.5,b=vn(q.xz*4.1+q.y*3.);hc=mix(uC0,uC1,.25)*(.25+.9*a*(.6+.6*b));hc=mix(hc,uTC*(.35+1.2*b),uTk*smoothstep(.42,.62,a));if(vS.z>.5)hc=mix(uB0,uB1,.2)*(.3+.6*a);gS=b-.5;gA*=.55+.6*a;}
if(vS.z>.6&&vS.z<.7)hc=uW*vS.x*(.7+.5*tt.r);
else if(vS.z>1.5)hc=uB0*.35;
else{float gg=vS.z>.1&&vS.z<.3?uG*.7:step(1.002-uG,fract(sin(floor(vMapUv.x*260.)*12.9898)*43758.5));hc=mix(hc,vec3(.52,.51,.50),gg*.8);}
float fn=step(.02,vS.z)*step(vS.z,.09)+step(.52,vS.z)*step(vS.z,.7);
float al=fn>.5||(vS.z>.22&&vS.z<.28)||(vS.z>.7&&vS.z<.8)?1.:smoothstep(.02,1.,tt.g);
// жгуты сплошные: просвет рисунка становится тёмной ложбинкой
if(vS.z>.3&&vS.z<.5){hc*=mix(.5,1.,smoothstep(.1,.8,tt.g))*(.5+.75*smoothstep(-.5,.8,sin(6.2832*(fract(vMapUv.x*8.)+vMapUv.y*5.8))));al=1.;}
if(vS.z>2.5){float k=saturate(vS.z-3.),s=texture2D(tV,vMapUv).r,sh=k*smoothstep(.8,.62,vS.x);s=mix(s,clamp(.5+(vn(vMapUv*vec2(620.,250.))-.5)*1.15+(vn(vMapUv*vec2(1300.,520.))-.5)*.5,0.,1.),sh*.8);float t=1.-vS.x*mix(1.08,.26,vS.y);gS=(s-.5)*.8;gA=mix(mix(.5,.8,k),1.,vS.y);
 hc=mix(mix(uC0,uB0,k),mix(uC1,uB1,k),saturate(vS.y*.5+(s-.55)*.9))*mix(.72+.42*s,.86+.2*s,k);
 hc=mix(hc,vec3(.30,.29,.28),step(1.002-uG,fract(sin(floor(s*61.)*12.9898)*43758.5))*.62);al=smoothstep(t-.07,t+.07,s);}
hc*=mix(1.,.5,uWet);diffuseColor=vec4(hc,al);`
      )
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
void RE_Direct_Hair(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial M,inout ReflectedLight R){
 vec3 t=normalize(vT);float nl=dot(N,L.direction),w=saturate((nl+.35)/1.35);
 R.directDiffuse+=w*w*L.color*BRDF_Lambert(M.diffuseContribution)*mix(.45,1.15,gA);
 vec3 h=normalize(L.direction+V);float vis=saturate(nl*1.6+.35)*gA;
 float a=dot(normalize(t+N*(.10+gS*.22)),h),b=dot(normalize(t-N*(.16-gS*.25)),h);
 float s1=pow(max(0.,1.-a*a),mix(55.,110.,uWet)),s2=pow(max(0.,1.-b*b),14.);
 float sp=vS.z>2.5?mix(uSp*.7,.22,saturate(vS.z-3.)):vS.z>.5?.3:uSp;R.directSpecular+=L.color*vis*(s1*mix(.035*sp,vS.z>2.5?.018:.055,uWet)+s2*M.diffuseContribution*.38*sp);}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair
// отражения комнаты на волосах не видны, а стоят дорого: остаётся рассеянный свет
#undef RE_IndirectSpecular`
      )
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=mix(.45,1.1,gA);reflectedLight.indirectSpecular*=gA*(vS.z>.5&&vS.z<2.9||vS.z>3.4?.15:.5);'
      );
  };
  m.customProgramCacheKey = () => (live ? 'pryad2m' : 'pryad2');
  return m;
}
export function strandSet(m, ob) {
  const U = m.userData.U,
    v = (u, h, k = 1) => u.value.set(...hx(h).map(x => lin(x) * k)),
    bc = ob.bc ?? ob.hc;
  const dk = 1 - (ob.dk || 0) * 0.07;
  v(U.uC0, HAIR[ob.hc], dk);
  v(U.uC1, TIP[ob.hc], dk * dk);
  // короткая борода: сквозь волоски видна кожа, поэтому они светлее и не рябят
  const sh = !m.userData.fine && (ob.bd === 4 || (ob.bd > 7 && ob.bd < 11)) ? 1 : 0;
  v(U.uB0, HAIR[bc], 0.95 + sh * 0.95);
  v(U.uB1, TIP[bc], 0.9 + sh * 0.2);
  // брови своего цвета, у седых темнее волос
  const wc = ob.wc ?? ob.hc;
  v(U.uW, wc === 6 ? '#6B6156' : HAIR[wc], ob.wc != null ? 1.3 : 1.2 * dk);
  // концы другого цвета
  U.uTk.value = ob.tc != null ? 0.85 : 0;
  if (ob.tc != null) v(U.uTC, TIP[ob.tc], 1.05);
  U.uSp.value = (1 - (ob.dk || 0) * 0.06) * ({ 8: 0.45, 9: 0.6, 10: 0.3, 11: 0.4, 12: 0.5, 16: 0.45, 20: 0.5, 34: 0.5, 22: 0.4, 23: 0.4, 24: 0.3, 25: 0.55, 28: 0.35, 29: 0.38, 30: 0.7, 33: 0.3, 17: 0.7, 26: 0.7, 27: 0.7, 32: 0.7, 31: 0.75, 3: 0.5, 4: 0.5, 5: 0.55, 18: 0.45, 13: 0.6, 21: 0.6, 14: 0.7 }[ob.hs] ?? 0.8);
  U.uG.value = Math.max(ob.gy || 0, ob.hc === 6 ? 0.4 : 0) * 0.8;
}
// сетка прядей в кости головы
// half: сначала каждый второй волос, потом остальные. Издалека рисуется только первая половина
export function strandGeo(K, o, half) {
  const g = new T.BufferGeometry(),
    n = o.p.length / 3,
    L = o.i;
  g.setAttribute('position', new T.BufferAttribute(K.bone(o.p, 0, C0), 3));
  g.setAttribute('normal', new T.BufferAttribute(K.bone(o.n, 1), 3));
  g.setAttribute('aT', new T.BufferAttribute(K.bone(o.t, 1), 3));
  g.setAttribute('aS', new T.BufferAttribute(new Float32Array(o.c), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(o.u), 2));
  // верхние пряди рисуются первыми: закрытое ими видеокарта пропускает
  const m = L.length,
    I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  if (half) {
    const R = starts(o),
      S = new Uint8Array(n);
    // чётность волоса по порядку: шапка и всё сплошное остаётся в первой половине
    for (let i = 0, q = 0; i < n; i++) {
      if (R[i] === i) q++;
      const k = o.c[i * 3 + 2];
      // у ворса через слой
      S[i] = k >= 3 ? 1 - (Math.round(o.c[i * 3 + 1] * 7) & 1) : R[i] === i ? (k > 0.3 && k < 0.5) || k < 0 || k >= 1.5 || (k > 0.19 && k < 0.29) || (k > 0.7 && k < 0.8) ? 0 : q & 1 : S[R[i]];
    }
    let a = 0;
    for (const e of [0, 1]) {
      for (let b = m - 3; b >= 0; b -= 3)
        if (S[L[b]] === e) {
          I[a++] = L[b];
          I[a++] = L[b + 1];
          I[a++] = L[b + 2];
        }
      if (!e && a < m) g.userData.half = a;
    }
  } else
    for (let a = 0, b = m - 3; b >= 0; a += 3, b -= 3) {
      I[a] = L[b];
      I[a + 1] = L[b + 1];
      I[a + 2] = L[b + 2];
    }
  g.setIndex(new T.BufferAttribute(I, 1));
  return g;
}
// начало каждого волоса: ленты и жгуты собраны подряд, у каждого куска своё. Шапка и ворс лежат на коже, там каждая точка сама себе начало
export function starts(o) {
  const n = o.p.length / 3,
    R = new Uint32Array(n),
    { i: I, c } = o;
  for (let i = 0; i < n; i++) R[i] = i;
  for (let t = 0; t < I.length; t += 3) {
    const k = c[I[t] * 3 + 2];
    if (k < 0 || k >= 3 || (k > 0.19 && k < 0.29) || (k > 0.7 && k < 0.8)) continue;
    R[I[t]] = R[I[t + 1]] = R[I[t + 2]] = Math.min(R[I[t]], R[I[t + 1]], R[I[t + 2]]);
  }
  return R;
}
// насколько свободен каждый волос: 0 у кожи, 1 у конца длинной пряди. Косички на голове и щетина стоят на месте
export function flex(ob, o, R) {
  const n = o.p.length / 3,
    F = new Uint8Array(n * 4),
    { p, c } = o;
  let any = 0;
  if (ob.hs === 34 || !ob.hs) return null;
  // тугие кудри и афро пружинят, а не развеваются
  const S = styleOf(ob),
    z = S && (S.k === 'c' || S.k === 'a') ? 0.45 : 1;
  for (let i = 0; i < n; i++) {
    const k = c[i * 3 + 2];
    // борода, брови, ресницы, шапка и ворс
    if (k < 0 || k >= 0.5 || (k > 0.19 && k < 0.29)) continue;
    const r = R[i] * 3,
      d = Math.hypot(p[i * 3] - p[r], p[i * 3 + 1] - p[r + 1], p[i * 3 + 2] - p[r + 2]),
      f = clamp((d - 1.2) / 15, 0, 1) ** 1.25 * z;
    if (f < 0.01) continue;
    F[i * 4] = Math.round(f * 255);
    F[i * 4 + 1] = (((R[i] * 2654435761) >>> 0) / 4294967296) * 255;
    any = Math.max(any, f);
  }
  return any > 0.04 ? F : null;
}
// серёжки: 1 гвоздики, 2 кольца, 3 одно кольцо. Сетка в кости головы
export function rings(K, ob, P) {
  const { A, H } = K,
    O = H.org,
    L = [];
  for (const s of [1, -1]) {
    if (ob.ri === 3 && s < 0) continue;
    let b = -1;
    for (let i = 0; i < K.n; i++)
      if (A.e[i] > 249 && P[i * 3] * s > 0 && (b < 0 || P[i * 3 + 1] < P[b * 3 + 1])) b = i;
    if (b < 0) continue;
    const g = ob.ri === 1 ? new T.SphereGeometry(0.26, 10, 8) : new T.TorusGeometry(0.42, 0.095, 7, 18);
    if (ob.ri !== 1) g.rotateY(Math.PI * 0.5 - s * 0.5);
    g.translate(
      P[b * 3] + O[0] - C0[0] + s * (ob.ri === 1 ? 0.12 : 0.02),
      P[b * 3 + 1] + O[1] - C0[1] + (ob.ri === 1 ? 0.42 : -0.12),
      P[b * 3 + 2] + O[2] - C0[2] + 0.12
    );
    L.push(g);
  }
  const n = L.reduce((a, g) => a + g.attributes.position.count, 0),
    p = new Float32Array(n * 3),
    m = new Float32Array(n * 3),
    I = [];
  let o = 0;
  for (const g of L) {
    p.set(g.attributes.position.array, o * 3);
    m.set(g.attributes.normal.array, o * 3);
    for (const i of g.index.array) I.push(i + o);
    o += g.attributes.position.count;
    g.dispose();
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(K.bone(p, 0, C0), 3));
  g.setAttribute('normal', new T.BufferAttribute(K.bone(m, 1), 3));
  g.setIndex(I);
  return g;
}
export const ringMat = ob =>
  new T.MeshStandardMaterial({
    color: ob.ri === 1 ? '#E8ECF2' : '#D8A545',
    roughness: 0.24,
    metalness: 0.75,
    emissive: ob.ri === 1 ? '#3A3E44' : '#4A3208',
  });
