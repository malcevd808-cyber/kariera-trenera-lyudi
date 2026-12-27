// Волосы новых людей: широкие ленты с нарисованными прядями (лист pr.webp), растут из точек кожи.
// Причёска: длина по местам головы, куда лежит, насколько приподнята, чем растёт. Место в сантиметрах стоящего человека
// от середины черепа: x вбок, y вверх, z вперёд. Линия роста та же, что на коже (hairline в golova.js).
import * as T from 'three';
import { HAIR, TIP, LN, RAD, at, hairline, beardline, beardAt } from './golova.js';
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
const C0 = [0, 171, 1.2],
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
  11: { k: 'd', tp: 14, sd: 11, bk: 13, a: 0.86, fl: 'm', up: 0.5, sp: 0.35, r: 0.36 },
  12: { k: 'b', tp: 8, sd: 9, bk: 9, a: 0.42, fl: 'b', n: 12, r: 0.5 },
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
    tp: 8,
    sd: 1.5,
    bk: 1.8,
    a: 0.92,
    fl: 'w',
    up: 0.95,
    sp: 0.14,
    fd: 0.86,
    f0: -0.45,
    f1: 0.1,
    wv: 0.5,
  },
  18: { k: 'r', tp: 6.6, sd: 2.2, bk: 2.6, a: 0.92, fl: 'f', up: 0.62, sp: 0.55, wv: 0.3 },
  19: {
    k: 'r',
    tp: 5.8,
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
  20: { k: 'b', tp: 4.5, sd: 5, bk: 5, a: 0.36, fl: 'b', n: 19, r: 0.31 },
  21: { k: 'r', tp: 22, sd: 19, bk: 20, a: 0.92, fl: 'k', up: 0.15, sp: 0.08, band: 1 },
  22: { k: 't', tp: 2.6, sd: 1.6, bk: 1.8, a: 0.8, fl: 'u', up: 1, sp: 0.6, r: 0.33 },
};
// что видно на коже: линия роста, тень корней, борода
export function skinStyle(ob) {
  const S = HS[ob.hs],
    B = beardline(ob.bd, (((ob.seed || 0) >> 5) % 5) - 2),
    st = { B, L: null, ba: [0, 0.54, 0.55, 0.62, 0.63, 0.9, 0.4, 0.92][ob.bd || 0] };
  const rc = Math.max(S && S.rc ? S.rc : 0, ob.rc || 0);
  st.L = hairline(
    ob.hl || 0,
    rc + (S || ob.hs === 0 ? 0 : 0),
    ((ob.seed || 0) >> 2) % 3 === 0 ? 0.8 : 0,
    ob.bd ? 0.4 : ob.fem ? -0.6 : 0,
    ob.fem || 0
  );
  if (S) Object.assign(st, { a: S.a, fd: S.fd ?? 1, f0: S.f0 ?? 0, f1: S.f1 ?? 0.1 });
  // бритая голова: лёгкая тень там, где росли бы волосы
  else Object.assign(st, { a: ob.old ? 0.16 : 0.3, fd: 0.45, f0: -0.45, f1: 0.1 });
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
class Out {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.t = [];
    this.c = [];
    this.i = [];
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
        this.c.push(sh, lerp(0.45, 1, Math.min(1, t * 3)), kk);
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
export function hair(K, ob, P, N, q = 1) {
  const S = HS[ob.hs],
    st = skinStyle(ob),
    o = new Out(),
    rs = rng((ob.seed || 7) * 13 + 5),
    side = (ob.seed || 0) % 2 ? 1 : -1,
    Q = [0.05, 0.2, 0.13, 1, 1.5][q + 2];
  const dens = Math.sqrt(1 / Q);
  if (S) {
    const R = rootsOf(K, 'sr', P, N, q < 0 ? 900 : q ? 0 : 1600),
      sk = new Skull(R),
      gl = (ob.ln || 1) * (0.94 + 0.12 * rs());
    // длина в точке
    const len = r => {
      const top = S.sm ? ss(-0.05, 0.62, r.ph) : ss(0.16, 0.52, r.ph + 0.08 * Math.cos(r.th * 2)),
        b = ss(1.65, 2.25, r.th),
        l = lerp(lerp(S.sd, S.bk, b), S.tp, top);
      return l * gl;
    };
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
        up = S.up || 0;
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
        if (x[1] < -9 && l > 7) {
          // шея и плечи
          const g = Math.hypot(x[0], x[2] + 2.4) || 1,
            z = 7.8 + Math.max(0, -14 - x[1]) * 0.75;
          if (g < z) {
            x[0] *= z / g;
            x[2] = (x[2] + 2.4) * (z / g) - 2.4;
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
        const tuft = NZ(r.x * 0.9 + side * 9, r.y * 0.9, r.z * 0.9);
        let l = len(r) * (0.86 + 0.2 * rs() + 0.22 * tuft);
        const f = lerp(S.fd ?? 1, 1, ss(S.f0 ?? 0, S.f1 ?? 0.1, r.ph)),
          sd = ss(0.55, 0.85, r.th);
        // короче сантиметра растёт ворс (nap), ленты там только мешают
        if (l < 1.05 || (sd > 0.5 && f < 0.7)) continue;
        if (S.thin && rs() > S.thin + (1 - S.thin) * ss(0.7, 0.2, r.ph)) continue;
        // у самого края волосы короче и реже: мягкая неровная линия
        const e = ss(0, 1.2, d);
        if (e < 0.5 && rs() > 0.45 + e) continue;
        l *= 0.5 + 0.5 * e;
        if (S.fl === 'c') l *= 0.12 + 0.88 * ss(3.5, 2, Math.abs(r.x)) * (0.75 + 0.35 * ss(0.4, 0.9, r.ph));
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
        const [L, M] = grow(r, l, m, h, S.tp > 12 ? 1.1 : 0.3, D);
        if (S.wv) for (let j = 1; j < L.length; j++) L[j][0] += Math.sin(j * 1.7 + r.z) * S.wv * 0.35;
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
    } else if (S.k === 'c') {
      // завитки: лента идёт спиралью вокруг своей пряди
      const cnt = Math.min(R.length, Math.round((S.tp > 9 ? 1300 : 2600) * Q * (near ? 1 : 0.6)));
      for (let i = 0; i < cnt; i++) {
        const r = R[i],
          d = inside(r, rs());
        if (d < 0) continue;
        let l = len(r) * (0.75 + 0.45 * rs());
        const f = lerp(S.fd ?? 1, 1, ss(S.f0 ?? 0, S.f1 ?? 0.1, r.ph));
        if (l < 0.8) {
          if (f < 0.5 || i % 2) continue;
        }
        l *= 0.55 + 0.45 * ss(0, 1.2, d);
        const lay = i / cnt,
          D = comb(S, r, side, rs),
          turns = clamp(l / (S.r * 4.6), 0.7, 4),
          m = near
            ? Math.max(5, Math.min(18, Math.round(turns * 5.5)))
            : Math.max(4, Math.round(turns * 2.5)),
          [L0, M0] = grow(r, l * 0.78, m, 0.25 + 0.5 * lay, S.tp > 9 ? 0.95 : 0.2, D),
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
            k = rr * Math.min(1, j * 0.5),
            x = Math.cos(g),
            y = Math.sin(g);
          L.push([
            p[0] + (s[0] * x + n[0] * (y + 0.6)) * k,
            p[1] + (s[1] * x + n[1] * (y + 0.6)) * k,
            p[2] + (s[2] * x + n[2] * (y + 0.6)) * k,
          ]);
          M.push(norm([s[0] * x + n[0] * (y + 1), s[1] * x + n[1] * (y + 1), s[2] * x + n[2] * (y + 1)]));
        }
        o.strip(
          L,
          M,
          t => (S.tp > 9 ? 0.95 : 0.5) * (1.1 - 0.5 * t) * Math.min(2, Math.max(1, dens)),
          rs() < 0.75 ? TL.d[(rs() * 3) | 0] : 3,
          0.72 + 0.5 * rs(),
          0,
          0,
          0.92,
          0.3 + 0.4 * lay
        );
      }
    } else if (S.k === 'a') {
      const cnt = Math.min(R.length, Math.round(1500 * Q));
      for (let i = 0; i < cnt; i++) {
        const r = R[i],
          d = inside(r, rs());
        if (d < 0) continue;
        const e = ss(0, 2.2, d),
          l = len(r) * (0.35 + 0.65 * e) * (0.9 + 0.14 * rs()),
          lay = i / cnt,
          n = norm([
            r.nx + r.x * 0.05 + (rs() - 0.5) * 0.3,
            r.ny + 0.12 + (rs() - 0.5) * 0.3,
            r.nz + r.z * 0.05 + (rs() - 0.5) * 0.3,
          ]),
          // лента лежит на шаре: видна её плоскость, а не ребро
          h = l * (0.3 + 0.7 * lay),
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
        for (let j = 0; j < 6; j++) o.c[o.c.length - 2 - j * 3] = 0.3 + 0.7 * lay;
      }
    } else if (S.k === 'd' || S.k === 't') {
      const cnt = Math.min(
        R.length,
        S.k === 'd'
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
                : 0
      );
      for (let i = 0; i < cnt; i++) {
        const r = R[i];
        if (inside(r, 0.5) < 0.25) continue;
        const l = len(r) * (0.8 + 0.35 * rs()),
          m = S.k === 'd' ? (near ? 11 : 6) : near ? 5 : 3,
          [L] = grow(r, l, m, S.r * 1.05 + (i / cnt) * 0.9, S.k === 'd' ? 0.9 : 0.05, comb(S, r, side, rs)),
          k = S.r * (S.k === 't' && !near ? 1.5 : 1) * (S.k === 'd' && !near ? 1.35 : 1),
          f = rs() * 6;
        for (let j = 1; j < L.length; j++) L[j][0] += Math.sin(f + j) * 0.12;
        o.tube(
          L,
          t => k * (1 + 0.16 * Math.sin(t * l * 5 + f)) * (t > 0.93 ? 0.45 : 1),
          0.8 + 0.35 * rs(),
          0,
          7,
          Math.max(1, l / 3),
          q > 0 ? 6 : near ? 4 : 3
        );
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
  if (!q && S && S.k !== 'b') cap(K, ob, S, st, P, N, o, 1, 0);
  if (q >= 0) nap(K, ob, S, st, P, N, o, q);
  else if (S && S.k !== 'b') {
    // вдали и для тени волосы: гладкая шапка той же формы и цвета
    cap(K, ob, S, st, P, N, o, 1);
    if (q === -1) {
      const n = o.i.length;
      cap(K, ob, S, st, P, N, o, 2);
      o.cap = [n, o.i.length - n];
    }
  }
  // ---------- борода ----------
  if (ob.bd && ob.bd !== 1 && ob.bd !== 6) {
    const B = st.B,
      R = rootsOf(K, 'br', P, N, q < 0 ? 500 : 0),
      l0 = [0, 0, 0.8, 0.9, 0.6, 1.5, 0, 5.6][ob.bd],
      cnt = Math.min(
        R.length,
        Math.round([0, 0, 900, 900, 0, 1700, 0, 2200][ob.bd] * Math.min(1, Q * 1.05))
      );
    for (let i = 0; i < cnt; i++) {
      const r = R[i],
        a = r.e > 0.3 ? 0 : beardAt(B, r.th, r.ph);
      if (a < 0.2 + 0.5 * rs()) continue;
      const mu = r.ph > -0.73 && r.th < 0.3,
        ch = ss(0.75, 0.1, r.th),
        n = [r.nx, r.ny, r.nz],
        l = mu ? Math.min(1.1, l0 * 1.05) : l0 * (0.6 + 0.55 * rs()) * (0.55 + 0.6 * ch) * (0.45 + 0.55 * a),
        s = Math.sign(r.x) || 1;
      // усы от середины в стороны, щёки вниз и вперёд, подбородок вниз
      let d = mu ? [s * 0.95, -0.55, 0.05] : [s * 0.06 - r.x * 0.03 * ch, -1, 0.28];
      d = norm([d[0] + (rs() - 0.5) * 0.5, d[1] + (rs() - 0.5) * 0.3, d[2] + (rs() - 0.5) * 0.4]);
      const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
      d = norm([d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k]);
      const m = l > 1.2 ? 4 : l > 0.8 ? 3 : 2,
        L = [],
        M = [];
      for (let j = 0; j < m; j++) {
        const t = j / (m - 1),
          u = mu
            ? 0.12 + 0.12 * t
            : (ob.bd === 7 ? 0.45 : 0.3) * Math.sin(Math.min(1, t * 1.4) * 1.57) * Math.min(1.4, l);
        L.push([
          r.x + d[0] * l * t + n[0] * u,
          r.y + d[1] * l * t + n[1] * u - (ob.bd === 7 ? t * t * 0.6 : 0),
          r.z + d[2] * l * t + n[2] * u,
        ]);
        M.push(n);
      }
      o.strip(
        L,
        M,
        clamp(l * 0.32, 0.22, 0.9) * Math.min(2, Math.max(1, dens)) * (0.75 + 0.5 * rs()),
        ob.bd === 4 || a < 0.75 || i > cnt * 0.45 ? 4 : 3,
        0.85 + 0.25 * rs(),
        1,
        0.2,
        1,
        0.55,
        rs() < 0.5
      );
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
  return o;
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
// шапка: упрощённая кожа головы, поднятая на толщину причёски
function cap(K, ob, S, st, P, N, o, lod, q = -1) {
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
          ? Math.min(3.6, S.tp * (S.rad ? 0.8 : 0.42))
          : S.k === 't'
            ? 1.3
            : Math.min(2, 0.3 + S.tp * 0.13 * (0.6 + up)),
      S.k === 's'
        ? 0.2
        : S.k === 'c' || S.k === 'a'
          ? Math.min(3.2, S.sd * (S.rad ? 0.75 : 0.45))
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
        a = ss(-0.1, 0.5, d) * ea * ss(0.35, 0.8, f);
      let r = -1;
      if (a > 0.05) {
        const cr = S.fl === 'c' ? 0.12 + 1.5 * ss(3.6, 1.2, Math.abs(P[v * 3])) : 1,
          t = lerp(tk[1], tk[0], ss(0.0, 0.6, ph)) * g * (0.25 + 0.75 * ss(0, 2.2, d)) * a * cr,
          n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]],
          x = P[v * 3] + O[0] - C0[0] + n[0] * t,
          y = P[v * 3 + 1] + O[1] - C0[1] + n[1] * t,
          z = P[v * 3 + 2] + O[2] - C0[2] + n[2] * t;
        r = o.p.length / 3;
        o.p.push(x, y, z);
        o.n.push(n[0], n[1], n[2]);
        o.t.push(0, 0, 1);
        o.u.push(
          (q < 0 ? 6 : 0) / 8 + (0.08 + 0.84 * clamp(Math.atan2(x, y + 4) / 3 + 0.5, 0, 1)) / 8,
          0.22 + 0.4 * clamp((9 - z) / 19, 0, 1)
        );
        o.c.push(1, 1, 0.2);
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
    lb = [0, 0, 0.5, 0.45, 0.14, 0.75, 0, 0.9][ob.bd || 0],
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
      a = ss(-0.1, 1.3, d) * ea * ss(0.42, 0.95, f);
      l = Math.min(lh, L * (S.k === 's' ? 1 : 0.6)) * (0.35 + 0.65 * ss(0, 1.6, d)) * (0.4 + 0.6 * f);
      if (S.thin) a *= lerp(1, S.thin, ss(0.2, 0.75, ph));
    }
    // 4: борода трёх дней, волоски короткие и сквозь них видна кожа
    const b = lb ? beardAt(st.B, th, ph) * ea * (ob.bd === 4 ? 0.64 : 1) : 0;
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
const VS_ = `attribute vec3 aT;attribute vec3 aS;varying vec3 vT,vS;`;
export function strandMat(tex, vs) {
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
    tV: { value: vs },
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
      .replace('#include <common>', '#include <common>\n' + VS_)
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvS=aS;vec3 oT=aT;\n#ifdef USE_SKINNING\noT=mat3(skinMatrix)*oT;\n#endif\nvT=normalMatrix*oT;'
      );
    q.fragmentShader = q.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vT,vS;uniform vec3 uC0,uC1,uB0,uB1;uniform float uG,uWet,uSp;uniform sampler2D tV;float gS=0.,gA=1.;'
      )
      .replace(
        '#include <map_fragment>',
        `vec4 tt=texture2D(map,vMapUv);float vv=fract(vMapUv.y*.999);gS=tt.b-.5;gA=vS.y;
vec3 hc=mix(vS.z>.5?uB0:uC0,vS.z>.5?uB1:uC1,clamp(tt.r*.62+vv*.42-.12,0.,1.))*vS.x*(.55+.75*tt.r);
if(vS.z>1.5)hc=uB0*.35;
else{float gg=vS.z>.1&&vS.z<.3?uG*.7:step(1.-uG,fract(sin(floor(vMapUv.x*260.)*12.9898)*43758.5));hc=mix(hc,vec3(.52,.51,.50),gg*.8);}
float al=smoothstep(.02,1.,tt.g);
if(vS.z>2.5){float s=texture2D(tV,vMapUv).r,k=saturate(vS.z-3.),t=1.-vS.x*mix(1.08,.26,vS.y);gS=(s-.5)*.8;gA=mix(.5,1.,vS.y);
 hc=mix(mix(uC0,uB0,k),mix(uC1,uB1,k),saturate(vS.y*.5+(s-.55)*.9))*(.72+.42*s);
 hc=mix(hc,vec3(.52,.51,.50),step(1.-uG,fract(sin(floor(s*61.)*12.9898)*43758.5))*.7);al=smoothstep(t-.07,t+.07,s);}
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
  m.customProgramCacheKey = () => 'pryad2';
  return m;
}
export function strandSet(m, ob) {
  const U = m.userData.U,
    v = (u, h, k = 1) => u.value.set(...hx(h).map(x => lin(x) * k)),
    bc = ob.bc ?? ob.hc;
  v(U.uC0, HAIR[ob.hc]);
  v(U.uC1, TIP[ob.hc]);
  v(U.uB0, HAIR[bc], 0.95);
  v(U.uB1, TIP[bc], 0.9);
  U.uSp.value = { 8: 0.45, 9: 0.6, 10: 0.3, 11: 0.4, 12: 0.5, 16: 0.45, 20: 0.5, 22: 0.4 }[ob.hs] ?? 1;
  U.uG.value = Math.max(ob.gy || 0, ob.hc === 6 ? 0.4 : 0) * 0.8;
}
// сетка прядей в кости головы
export function strandGeo(K, o) {
  const g = new T.BufferGeometry(),
    n = o.p.length / 3,
    N = new Float32Array(o.n);
  g.setAttribute('position', new T.BufferAttribute(K.bone(new Float32Array(o.p), 0, C0), 3));
  g.setAttribute('normal', new T.BufferAttribute(K.bone(N, 1), 3));
  g.setAttribute('aT', new T.BufferAttribute(K.bone(new Float32Array(o.t), 1), 3));
  g.setAttribute('aS', new T.BufferAttribute(new Float32Array(o.c), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(o.u), 2));
  // верхние пряди рисуются первыми: закрытое ими видеокарта пропускает
  for (let a = 0, b = o.i.length - 3; a < b; a += 3, b -= 3)
    for (let k = 0; k < 3; k++) [o.i[a + k], o.i[b + k]] = [o.i[b + k], o.i[a + k]];
  g.setIndex(
    n > 65535
      ? new T.BufferAttribute(new Uint32Array(o.i), 1)
      : new T.BufferAttribute(new Uint16Array(o.i), 1)
  );
  return g;
}
