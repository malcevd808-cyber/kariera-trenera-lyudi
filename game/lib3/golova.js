// Новая голова: общая сетка из MakeHuman (CC0), 28 лиц, черты владельца, мимика, кожа и глаза одним проходом.
// Данные готовит art/lyudi (sobrat.py, pech.py). Место точек: сантиметры стоящего человека, начало H.org.
// c: угол вокруг головы θ (0 нос, π затылок) и высота φ на среднем лице. По ним проходят линии волос, бороды и бровей,
// поэтому они садятся на любое лицо одинаково, и рисунок на коже совпадает с прядями.
import * as T from 'three';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  lerp = (a, b, t) => a + (b - a) * t,
  hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const GREY = 0.62,
  LN = 64,
  RAD = 8.6;
// оттенки кожи 1–10. Светлые темнее образцов на странице «Внешность»: на ярком свету стадиона кожа выгорает
export const SKIN = [
  0,
  '#E3AF92',
  '#DCA484',
  '#D29876',
  '#C58A67',
  '#B87F5C',
  '#A06A49',
  '#87563A',
  '#6C4430',
  '#553626',
  '#40281D',
];
// чёрный, тёмный, каштановый, русый, светлый, рыжий, седой, обесцвеченный, тёмно-русый, пепельный
export const HAIR = [
  '#1C1714',
  '#281D17',
  '#3C291D',
  '#523B26',
  '#8C6E4B',
  '#6A351B',
  '#8E8A85',
  '#D9C08C',
  '#4A3626',
  '#786650',
];
export const TIP = [
  '#30271F',
  '#3F2E24',
  '#5E432D',
  '#8C6B42',
  '#BFA078',
  '#97552C',
  '#B4B0AB',
  '#EFDDB2',
  '#6E5338',
  '#9C8A70',
];
export const EYE = ['#3A2212', '#5C3D20', '#4A442C', '#3F4D58', '#4D5856', '#27170D'];
// ломаная по точкам [θ, φ] на LN равных шагов
const line = P => {
  const o = new Float32Array(LN);
  for (let i = 0, k = 0; i < LN; i++) {
    const t = (i / (LN - 1)) * Math.PI;
    while (k < P.length - 2 && t > P[k + 1][0]) k++;
    const [a, y] = P[k],
      [b, z] = P[k + 1],
      u = clamp((t - a) / (b - a), 0, 1);
    o[i] = lerp(y, z, u * u * (3 - 2 * u) * 0.5 + u * 0.5);
  }
  return o;
};
export const at = (L, th) => {
  const x = clamp((th / Math.PI) * (LN - 1), 0, LN - 1.001),
    i = x | 0;
  return lerp(L[i], L[i + 1], x - i);
};
// линия роста. hl ниже или выше (см), rc залысины (см), wp мысок, sb бакенбарды
export function hairline(hl = 0, rc = 0, wp = 0, sb = 0, fem = 0, sq = 0) {
  const h = -(hl + fem * 0.7) / RAD,
    r = (rc - fem * 0.5) / RAD;
  return line([
    [0, 0.375 + h - wp * 0.05],
    [0.14, 0.385 + h + wp * 0.015],
    [0.3, 0.385 + h + r * 0.4],
    // угол на виске скруглён: с прямым углом лоб выглядел коробкой
    [0.5, 0.315 + sq * 0.045 + h + r * 1.1],
    [0.65, 0.2 + sq * 0.07 + h * 0.8 + r * 1.4],
    [0.76, 0.085 + sq * 0.07 + h * 0.5 + r * 0.95],
    [0.85, -0.02 + sq * 0.03 + h * 0.2 + r * 0.45],
    [0.93, -0.13 + r * 0.12],
    [1.0, -0.24],
    [1.07, -0.36 - sb * 0.12],
    [1.14, -0.44 - sb * 0.22],
    [1.23, -0.44 - sb * 0.2],
    [1.32, -0.4],
    [1.5, -0.36],
    [1.72, -0.44],
    [1.9, -0.62],
    [2.1, -0.76],
    [2.35, -0.84],
    [2.75, -0.885],
    [Math.PI, -0.9],
  ]);
}
// остальные бороды: верхняя и нижняя линии, сила усов, усы тоньше (mt), стык усов с бородкой
const NO = [
    [0, -1.6],
    [3.2, -1.6],
  ],
  BD = {
    // тонкие усы
    8: { top: NO, low: NO, mu: 0.8, mt: 0.026, jn: 0.03 },
    // тонкие усы и бородка
    9: {
      top: [
        [0, -0.85],
        [0.05, -0.855],
        [0.1, -0.87],
        [0.18, -0.895],
        [0.26, -0.945],
        [0.34, -1.1],
        [0.4, -1.6],
        [3.2, -1.6],
      ],
      low: [
        [0, -1.18],
        [0.22, -1.15],
        [0.32, -1.04],
        [3.2, -0.9],
      ],
      mu: 0.9,
      mt: 0.026,
      jn: 0.05,
    },
    // тонкая по контуру челюсти
    10: {
      top: [
        [0, -0.8],
        [0.05, -0.82],
        [0.11, -0.93],
        [0.24, -0.93],
        [0.38, -0.88],
        [0.55, -0.8],
        [0.72, -0.68],
        [0.88, -0.53],
        [1.0, -0.38],
        [1.1, -0.28],
        [1.24, -0.26],
        [1.34, -0.6],
        [1.46, -1.6],
        [3.2, -1.6],
      ],
      low: [
        [0, -1.24],
        [0.3, -1.22],
        [0.7, -1.17],
        [0.95, -1.12],
        [1.15, -1.02],
        [1.3, -0.9],
        [3.2, -0.9],
      ],
      mu: 0.9,
      mt: 0.018,
      jn: 0.05,
    },
    // только подбородок
    12: {
      top: [
        [0, -0.88],
        [0.12, -0.9],
        [0.24, -0.95],
        [0.32, -1.06],
        [0.38, -1.6],
        [3.2, -1.6],
      ],
      low: [
        [0, -1.26],
        [0.3, -1.22],
        [0.4, -1.1],
        [3.2, -0.9],
      ],
      mu: 0.22,
      mt: 0.03,
      jn: 0.03,
    },
  };
// борода 1 щетина, 2 усы, 3 эспаньолка, 4 короткая, 5 густая, 6 редкая щетина, 7 длинная: верх, низ, усы
export function beardline(bd, k = 0) {
  const c = k * 0.03,
    full = bd === 1 || bd > 3,
    Z = BD[bd];
  if (!bd) return null;
  if (Z) return { top: line(Z.top), low: line(Z.low), mu: Z.mu, mt: Z.mt, jn: Z.jn };
  const top = full
      ? [
          [0, -0.75],
          [0.05, -0.757],
          [0.12, -0.77],
          [0.19, -0.785],
          [0.255, -0.75],
          [0.31, -0.72 + c],
          [0.38, -0.7 + c],
          [0.52, -0.68 + c],
          [0.7, -0.6 + c],
          [0.88, -0.47 + c],
          [1.0, -0.3],
          [1.1, -0.2],
          [1.24, -0.24],
          [1.32, -0.5],
          [1.44, -1.1],
          [1.6, -1.6],
          [3.2, -1.6],
        ]
      : [
          [0, -0.775],
          [0.05, -0.785],
          [0.12, -0.8],
          [0.2, -0.81],
          [0.26, -0.76],
          [0.31, -0.75],
          [0.35, -0.9],
          [0.4, -1.6],
          [3.2, -1.6],
        ],
    low = full
      ? [
          [0, -1.24],
          [0.3, -1.22],
          [0.7, -1.17],
          [0.95, -1.12],
          [1.15, -1.02],
          [1.3, -0.9],
          [1.5, -0.9],
          [3.2, -0.9],
        ]
      : [
          [0, -1.17],
          [0.2, -1.12],
          [0.3, -1.02],
          [0.36, -0.9],
          [3.2, -0.9],
        ];
  return {
    top:
      bd === 2
        ? line([
            [0, -1.6],
            [3.2, -1.6],
          ])
        : line(top),
    low: line(low),
    mu: 1,
    jn: bd === 2 ? 0.05 : 0.13,
  };
}
// усы: от носа к углам рта, у бороды сходятся с ней
const must = (th, ph, jn, mt = 0) => {
  const q = (mt ? 0.2 : 0.36) * Math.pow(th, 1.15) + mt,
    e = ss(0.21, 0.3, th);
  return (
    ss(0.37, 0.31, th) *
    (mt ? ss(-0.592 - q, -0.616 - q, ph) : ss(-0.584 - q * 0.75, -0.604 - q * 0.75, ph)) *
    ss(-0.715 + mt * 0.4 - e * jn, -0.695 + mt * 0.4 - e * jn, ph) *
    (0.6 + 0.4 * ss(0, 0.025, th))
  );
};
// верхний край губ по маске z.webp: здесь кончаются усы
const LIP = line([
  [0, -0.648],
  [0.07, -0.65],
  [0.1, -0.654],
  [0.14, -0.664],
  [0.16, -0.676],
  [0.18, -0.697],
  [0.2, -0.75],
  [0.215, -0.8],
  [3.2, -0.8],
]);
export const lipTop = th => at(LIP, th);
// сколько бороды в точке: 0–1
// sf: на сколько сантиметров борода сходит на нет к щеке. Без этого издалека видна прямая тёмная граница, как скула
export function beardAt(B, th, ph, w = 1, sf = 0) {
  if (!B) return 0;
  const a = ss(-0.12, 0.42 + sf * ss(0.3, 0.6, th), (at(B.top, th) - ph) * RAD) * ss(-0.2, 1.1, (ph - at(B.low, th)) * RAD),
    m = B.mu * must(th, ph, B.jn, B.mt);
  // к выбритому виску борода сходит на нет вместе с волосами
  const f = B.f
    ? lerp(1, lerp(B.f[0], 1, ss(B.f[1], B.f[2], ph)), ss(-0.62, -0.34, ph) * ss(0.72, 0.9, th))
    : 1;
  return Math.max(a, m) * w * f;
}
// средние черты: глаза крупнее, нос уже, уши прижаты
const EVEN = { es: 0.45, nw: -0.3, er: -0.65 };
const e_ = (ob, k) => (ob.e ? ob.e[k] : 0);
export class Golovy {
  constructor(base) {
    this.b = base;
    this.tx = new Map();
  }
  async init() {
    const b = await fetch(this.b + 'golovy.bin').then(r => {
        if (!r.ok) throw new Error('golovy.bin');
        return r.arrayBuffer();
      }),
      n = new DataView(b).getUint32(0, true),
      H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))),
      A = (this.A = {}),
      K = { '<u2': Uint16Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };
    for (const k in H)
      if (Array.isArray(H[k]) && typeof H[k][2] === 'string' && K[H[k][2]])
        A[k] = new K[H[k][2]](b, 4 + n + H[k][0], H[k][1]);
    this.H = H;
    this.n = H.n;
    const m = H.n,
      c = (this.c = new Float32Array(m * 3)),
      uv = (this.uv = new Float32Array(m * 2)),
      si = (this.si = new Uint8Array(m * 4)),
      sw = (this.sw = new Float32Array(m * 4));
    for (let i = 0; i < m; i++) {
      c[i * 3] = A.c[i * 2] / 8000;
      c[i * 3 + 1] = A.c[i * 2 + 1] / 8000;
      c[i * 3 + 2] = A.k[i] || (A.e[i] / 255) * 0.45; // часть лица, у кожи дробь: близость уха
      uv[i * 2] = A.uv[i * 2] / 65535;
      uv[i * 2 + 1] = A.uv[i * 2 + 1] / 65535;
      const t = A.w[i * 3] + A.w[i * 3 + 1] + A.w[i * 3 + 2];
      for (let k = 0; k < 3; k++) {
        si[i * 4 + k] = k;
        sw[i * 4 + k] = A.w[i * 3 + k] / t;
      }
    }
    // зубы: верхний и нижний ряд это две отдельные части сетки. Высота у них перекрывается, поэтому ряд помечен сразу
    {
      const p = new Map(),
        f = i => {
          while (p.get(i) !== i) i = p.get(i);
          return i;
        },
        ix = A.ix,
        hi = new Map();
      for (let i = 0; i < m; i++) if (A.k[i] === 3) p.set(i, i);
      for (let t = 0; t < ix.length; t += 3)
        if (p.has(ix[t]) && p.has(ix[t + 1]) && p.has(ix[t + 2])) {
          p.set(f(ix[t]), f(ix[t + 1]));
          p.set(f(ix[t + 1]), f(ix[t + 2]));
        }
      for (const i of p.keys()) hi.set(f(i), Math.max(hi.get(f(i)) ?? -9, c[i * 3 + 1]));
      const top = Math.max(...hi.values());
      for (const i of p.keys()) c[i * 3 + 1] = hi.get(f(i)) === top ? -0.7 : -1;
    }
    return this;
  }
  // нижний край шеи: сзади по бокам он поднимался выше ворота, и на бегу между шеей и воротом сквозил фон
  neck() {
    if (this.nb) return this.nb;
    const { A, H, n, sw } = this,
      y = i => A.p[i * 3 + 1] / H.fs + H.org[1],
      W = new Int32Array(n).fill(-1),
      K = new Map(),
      E = new Map();
    // точки шва картинки лежат в одном месте: считаем их одной
    for (let i = 0; i < n; i++) {
      if (A.k[i] || y(i) > 157) continue;
      const k = A.p[i * 3] + '_' + A.p[i * 3 + 1] + '_' + A.p[i * 3 + 2];
      if (!K.has(k)) K.set(k, i);
      W[i] = K.get(k);
    }
    const L = A.ix;
    for (let t = 0; t < L.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = W[L[t + e]],
          b = W[L[t + ((e + 1) % 3)]];
        if (a < 0 || b < 0) continue;
        const k = Math.min(a, b) * n + Math.max(a, b);
        E.set(k, (E.get(k) || 0) + 1);
      }
    const B = new Set();
    for (const [k, v] of E)
      if (v === 1) {
        B.add(k % n);
        B.add(Math.floor(k / n));
      }
    this.nb = [];
    for (let i = 0; i < n; i++)
      if (W[i] >= 0 && B.has(W[i])) {
        this.nb.push(i);
        // край держится за спину, как и ворот
        sw.set([0, 0.1, 0.9, 0], i * 4);
      }
    return this.nb;
  }
  // картинка одна на все сцены: видеокарта у каждой сцены своя, а разбирать webp второй раз не нужно
  img(n) {
    let p = this.tx.get(n);
    if (!p) {
      p = fetch(this.b + n + '.webp')
        .then(r => (r.ok ? r.blob() : Promise.reject(new Error(n))))
        .then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
      p.catch(() => this.tx.delete(n));
      this.tx.set(n, p);
    }
    return p;
  }
  // рисунки кожи для одной сцены (S.kz): живут, пока жива сцена
  async tex(S, n, rep) {
    const M = (S.kz = S.kz || {});
    if (!M[n])
      M[n] = this.img(n).then(b => {
        const t = new T.Texture(b);
        t.flipY = false;
        t.anisotropy = rep ? 2 : 4;
        if (rep || n === 'vs') t.wrapS = t.wrapT = T.RepeatWrapping;
        t.needsUpdate = true;
        return t;
      });
    return M[n];
  }
  spread(o, k, w) {
    const i = this.A[k + '.i'],
      d = this.A[k + '.d'],
      q = w / 8000;
    for (let j = 0, m = i.length; j < m; j++) {
      const a = i[j] * 3,
        b = j * 3;
      o[a] += d[b] * q;
      o[a + 1] += d[b + 1] * q;
      o[a + 2] += d[b + 2] * q;
    }
  }
  // профиль как у живых людей: кончик носа выступает над основанием на 1,5–2 см, губы не выдвинуты мордочкой.
  // у части основ нос был плоским, а челюсть с губами вынесена вперёд
  profil(o, nt = 1.45) {
    const { A, c, n } = this,
      Y = i => o[i * 3 + 1],
      Z = i => o[i * 3 + 2],
      sn = 373,
      ys = Y(sn),
      ym = Y(701),
      yc = Y(1171);
    let ye = 0,
      q = 0,
      tip = -1;
    for (let i = 0; i < n; i++)
      if (A.k[i] === 1) {
        ye += Y(i);
        q++;
      }
    ye /= q;
    for (let i = 0; i < n; i++) if (!A.k[i] && Math.abs(o[i * 3]) < 0.3 && Y(i) < ye && Y(i) > ys - 0.1 && Z(i) > 4 && (tip < 0 || Z(i) > Z(tip))) tip = i;
    let up = -9,
      lo = -9;
    for (let i = 0; i < n; i++)
      if (!A.k[i] && Math.abs(o[i * 3]) < 0.3 && Z(i) > 4) {
        if (Y(i) < ys - 0.5 && Y(i) > ym) up = Math.max(up, Z(i) - Z(sn));
        if (Y(i) <= ym && Y(i) > ym - 1.5) lo = Math.max(lo, Z(i) - Z(sn));
      }
    const nose = Z(tip) - Z(sn),
      // чего не хватает носу и сколько лишнего у губ
      // слишком длинный нос, наоборот, короче
      dn = clamp(nt - nose, 0, 1) * 0.85 - Math.max(0, nose - nt) * 0.85,
      du = Math.max(0, up - 0.24) * 0.9,
      dl = Math.max(0, lo + 0.12) * 0.9,
      back = Math.max(0, dn) * 0.35,
      yt = Y(tip);
    if (Math.abs(dn) < 0.02 && du < 0.02 && dl < 0.02) return;
    const g = (v, m, w) => Math.exp(-(((v - m) / w) ** 2));
    for (let i = 0; i < n; i++) {
      if (A.k[i] === 1 || c[i * 3] > 1.5) continue;
      const x = Math.abs(o[i * 3]),
        y = Y(i),
        sk = A.k[i] ? 0 : 1;
      // вся середина под носом назад, спинка и кончик вперёд
      const low = ss(yt + 0.9, ys - 0.2, y) * ss(yc - 0.6, ym - 1.2, y) * ss(5.6, 1.2, x);
      let z = -back * low;
      z -= (y > ym ? du : dl) * g(y, ym, y > ym ? 1.15 : 1.25) * ss(3.6, 0.9, x) * (sk ? 1 : 0.9);
      if (sk) z += dn * 0.65 * ss(2, 0.45, x) * (y > yt ? ss(ye + 0.9, yt, y) : ss(ys - 0.25, yt, y)) + back * ss(ys - 0.3, yt, y) * ss(yt + 1.4, yt, y) * ss(1.6, 0.4, x);
      o[i * 3 + 2] += z;
    }
  }
  // лицо по облику: основа (или смесь двух), черты владельца, мелкие отличия от номера игрока. md: выражение
  shape(ob, md) {
    const { H, A, n } = this,
      F = H.faces,
      o = new Float32Array(n * 3),
      put = (k, w) => {
        let j = F.indexOf(k);
        if (j < 0) j = F.length - 1;
        j *= n * 3;
        for (let i = 0; i < n * 3; i++) o[i] += (A.p[j + i] / H.fs) * w;
      };
    const mix = ob.tx && ob.tx !== ob.g && F.includes(ob.tx) ? 0.5 : 0;
    put(ob.g, 1 - mix);
    if (mix) put(ob.tx, mix);
    // широкий нос ниже и круглее, узкий длиннее
    if (!ob.fem) this.profil(o, ob.pp ? lerp(1.52, 1.12, ss(27, 42, ob.pp[6] * 1.12)) + (ob.nl || 0) * 0.05 : ob.sk > 6 ? 1.25 : ob.sk > 4 ? 1.38 : 1.46);
    const f = ob.f || {},
      add = (k, v) => Math.abs(v) > 0.02 && this.spread(o, k + (v > 0 ? 'p' : 'm'), Math.abs(v));
    let s = (ob.seed || 7) >>> 0;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    // у кого черты заданы, случайные отличия почти гаснут
    const e = ob.e || 0,
      q = e ? 0.25 : 1;
    for (const k of H.sl)
      add(
        k,
        k[0] === 'x'
          ? rnd() * (e ? 0.05 : 0.6) * (k === 'x7' ? 0.45 : 0.8)
          : clamp((f[k] || 0) + (EVEN[k] || 0), -1, 1) * (k === 'jw' ? 0.55 : k === 'ch' ? 0.7 : 0.9)
      );
    for (const k of H.as) add(k, rnd() * q * (k === 'a1' ? 0.3 : 0.55));
    for (const k in e)
      if (H.fe && H.fe.includes(k) && A[`e.${k}${e[k] > 0 ? 'p' : 'm'}.i`]) add('e.' + k, e[k] / 10);
    // ширина лица ниже глаз, только у тех, кому её задали
    if (ob.e && ob.e.fw)
      for (let i = 0; i < n; i++) {
        const ph = this.c[i * 3 + 1],
          w = ss(0.28, -0.3, ph) * ss(-1.75, -1.25, ph) * ss(2, 1.4, this.c[i * 3]);
        o[i * 3] *= 1 + ob.e.fw * 0.008 * w;
      }
    // крупные глаза: яблоко растёт вместе с разрезом, передний край остаётся на месте
    if (e.es > 0) {
      const g = 1 + 0.022 * e.es,
        S = { '-1': [0, 0, -1e9, 0], 1: [0, 0, -1e9, 0] };
      for (let i = 0; i < n; i++)
        if (A.k[i] === 1) {
          const q = S[o[i * 3] < 0 ? -1 : 1];
          q[0] += o[i * 3];
          q[1] += o[i * 3 + 1];
          q[2] = Math.max(q[2], o[i * 3 + 2]);
          q[3]++;
        }
      for (let i = 0; i < n; i++)
        if (A.k[i] === 1) {
          const q = S[o[i * 3] < 0 ? -1 : 1],
            x = q[0] / q[3],
            y = q[1] / q[3];
          o[i * 3] = x + (o[i * 3] - x) * g;
          o[i * 3 + 1] = y + (o[i * 3 + 1] - y) * g;
          o[i * 3 + 2] = q[2] + (o[i * 3 + 2] - q[2]) * g;
        }
    }
    this.prop(o, ob);
    // у основы веки прикрыты сильнее, чем у бодрого человека
    this.spread(o, 'u.wide', (ob.fem ? 0.45 : 0.75) + (e.lid || 0) * 0.07 + rnd() * 0.16 * q);
    // спокойный рот: уголки не опущены
    if (!ob.fem) this.spread(o, 'u.pull', 0.05 + rnd() * 0.05);
    if (md) for (const k in md) if (k !== 'zub') this.spread(o, 'u.' + k, md[k]);
    // в улыбке виден верхний ряд зубов, он прикрывает нижний
    const zv = [1e9, -1e9];
    if (md && md.zub)
      for (let i = 0; i < n; i++)
        if (A.k[i] === 3 && this.c[i * 3 + 1] > -0.875) {
          zv[0] = Math.min(zv[0], o[i * 3 + 1]);
          zv[1] = Math.max(zv[1], o[i * 3 + 1]);
        }
    if (md && md.zub)
      for (let i = 0; i < n; i++)
        if (A.k[i] === 3 && this.c[i * 3 + 1] > -0.875) {
          // десна остаётся под губой, края зубов идут дугой по нижней губе
          const t = clamp((zv[1] - o[i * 3 + 1]) / (zv[1] - zv[0]), 0, 1),
            x = o[i * 3] / 2.4;
          o[i * 3 + 1] += 0.1 - t * (0.56 - 0.4 * x * x);
          o[i * 3 + 2] += 0.06;
        } else if (A.k[i] === 3) {
          o[i * 3 + 1] -= 0.75;
          o[i * 3 + 2] -= 0.9;
        }
    if (!(md && (md.zub || md.open > 0.2 || md.part > 0.4)))
      for (let i = 0; i < n; i++) if (A.k[i] === 3) o[i * 3 + 2] -= 2.6;
    // привычная улыбка. С зубами её просит портрет: md.zub
    if (ob.sm && !(md && md.open > 0.1 && !md.zub)) {
      const g = ob.sm / 10;
      this.spread(o, 'u.pull', 0.62 * g);
      this.spread(o, 'u.slit', 0.3 * g);
      this.spread(o, 'u.nel', 0.12 * g);
    }
    // улыбка с зубами: нижняя губа опускается, уголки не задираются, иначе рот серпом
    if (md && md.zub && ob.sm) {
      const g = clamp(ob.sm / 10, 0, 1),
        c = this.c,
        p0 = c[701 * 3 + 1],
        y0 = o[701 * 3 + 1],
        mw = Math.abs(o[2583 * 3]) || 2.5;
      for (let i = 0; i < n; i++) {
        if (A.k[i] || c[i * 3] > 0.75) continue;
        const u = Math.abs(o[i * 3]) / mw,
          dn = c[i * 3 + 1] < p0,
          v = Math.exp(-(((o[i * 3 + 1] - y0) / (dn ? 1.7 : 1.3)) ** 2)),
          k = ss(1.25, 0.2, u);
        o[i * 3 + 1] += v * g * ((dn ? -0.13 : 0.08) * k - 0.34 * ss(0.4, 1, u) * ss(1.9, 1.1, u));
      }
    }
    this.eyes(o);
    // свод черепа шире и ниже: у основы он сужается кверху
    const Y = H.org[1];
    for (let i = 0; i < o.length; i += 3) {
      const t = (o[i + 1] + Y - 169) / 11;
      if (t <= 0) continue;
      const a = ss(0, 0.45, t),
        b = ss(0.45, 1, t);
      o[i] *= 1 + 0.03 * a - 0.005 * b;
      o[i + 2] *= 1 + 0.02 * b;
      if (t > 0.45 && ob.hs) o[i + 1] -= (t - 0.45) * 11 * 0.1;
    }
    return o;
  }
  // зрачок в середине разреза глаза. У основы оба зрачка стояли ближе к носу и выше середины:
  // оба глаза косили, а снизу белела полоса. Яблоко поворачивается на своём месте
  eyes(o) {
    const { A, H, n } = this;
    for (const s of ['l', 'r']) {
      const [u, l] = H['lid' + s],
        sg = Math.sign(o[u[2] * 3]),
        I = [];
      let x = 0,
        y = 0,
        z = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (let i = 0; i < n; i++)
        if (A.k[i] === 1 && Math.sign(o[i * 3]) === sg) {
          I.push(i);
          x += o[i * 3];
          y += o[i * 3 + 1];
          y0 = Math.min(y0, o[i * 3 + 1]);
          y1 = Math.max(y1, o[i * 3 + 1]);
          z = Math.max(z, o[i * 3 + 2]);
        }
      if (!I.length) continue;
      x /= I.length;
      y /= I.length;
      const R = (y1 - y0) / 2,
        zc = z - R,
        X = [...u, ...l].map(i => o[i * 3]),
        cx = (Math.min(...X) + Math.max(...X)) / 2,
        // высота края века над зрачком
        ed = L => {
          const M = L.slice().sort((a, b) => Math.abs(o[a * 3] - cx) - Math.abs(o[b * 3] - cx));
          return (o[M[0] * 3 + 1] + o[M[1] * 3 + 1]) / 2;
        },
        dx = clamp(((cx - x) * 0.85) / R, -0.3, 0.3),
        dy = clamp(((ed(u) + ed(l)) / 2 + 0.03 - y) / R, -0.3, 0.3),
        dz = Math.sqrt(1 - dx * dx - dy * dy),
        // поворот, который ставит ось (0,0,1) в (dx, dy, dz)
        k = 1 / (1 + dz);
      for (const i of I) {
        const a = o[i * 3] - x,
          b = o[i * 3 + 1] - y,
          c = o[i * 3 + 2] - zc,
          d = (a * dx + b * dy) * k;
        o[i * 3] = x + a + dx * c - dx * d;
        o[i * 3 + 1] = y + b + dy * c - dy * d;
        o[i * 3 + 2] = zc + dz * c - a * dx - b * dy;
      }
    }
  }
  // общие пропорции лица. У основы MakeHuman нос на сантиметр длиннее, чем у людей, и глаза стоят близко.
  // ob.pp: [низ носа, рот, брови, между зрачками, ширина у глаз, ширина у рта, нос, рот] в сотых от «зрачки – подбородок»
  prop(o, ob) {
    const { A, c, n } = this,
      Y = i => o[i * 3 + 1],
      // меры сняты со снимков, где подбородок приподнят: нос и рот там выше, чем на ровно стоящей голове,
      // а ширина взята без волос на висках. Здесь поправка к настоящим размерам
      T0 = ob.pp ? [ob.pp[0] + 3, ob.pp[1] + 2.4, ob.pp[2], ob.pp[3], ob.pp[4] * 1.075, ob.pp[5] * 1.01, ob.pp[6] * 1.12, ob.pp[7]] : ob.fem ? [40, 58.5] : [41, 57],
      // доля общих пропорций: 0 черты основы, 1 всё по ob.pp
      pk = ob.pk ?? 0.85,
      // рельеф: надбровье и скулы едва заметны, иначе лицо тяжёлое
      rk = 0.32,
      E = [
        [0, 0, 0],
        [0, 0, 0],
      ];
    for (let i = 0; i < n; i++)
      if (A.k[i] === 1) {
        const q = E[o[i * 3] < 0 ? 0 : 1];
        q[0] += o[i * 3];
        q[1] += Y(i);
        q[2]++;
      }
    const ye = (E[0][1] + E[1][1]) / (E[0][2] + E[1][2]),
      xe = (E[1][0] / E[1][2] - E[0][0] / E[0][2]) / 2,
      // глаза ровно: на одной высоте и на равном расстоянии от переносицы
      sh = [0, 1].map(s => [(s ? xe : -xe) - E[s][0] / E[s][2], ye - E[s][1] / E[s][2], E[s][0] / E[s][2], E[s][1] / E[s][2]]);
    if (Math.max(...sh.map(q => Math.hypot(q[0], q[1]))) > 0.004)
      for (let i = 0; i < n; i++) {
        const x = o[i * 3],
          y = Y(i);
        if (A.k[i] > 1 || (!A.k[i] && c[i * 3] > 1.3)) continue;
        for (const s of A.k[i] ? [x < 0 ? 0 : 1] : [0, 1]) {
          const q = sh[s],
            k = A.k[i] ? 1 : ss(3.6, 1.5, Math.hypot(x - q[2], y - q[3]));
          o[i * 3] += q[0] * k;
          o[i * 3 + 1] += q[1] * k;
        }
      }
    for (const s of [0, 1]) {
      E[s][0] = (s ? xe : -xe) * E[s][2];
      E[s][1] = ye * E[s][2];
    }
    const
      yn = Y(373),
      ym = Y(701),
      yc = Y(1171),
      D = ye - yc,
      dn = (ye - (T0[0] / 100) * D - yn) * pk,
      dm = (ye - (T0[1] / 100) * D - ym) * pk,
      // сдвиг по высоте: от нижнего века к носу, рту и подбородку
      K = [
        [ye - 1.35, 0],
        // кончик с крыльями носа и рот двигаются целиком: растягиваются только переносица, губной желобок и подбородок
        [yn + 1.7, dn],
        [yn - 0.15, dn],
        [ym + 0.75, dm],
        [ym - 1.1, dm],
        [yc - 0.2, 0],
      ],
      dy = y => {
        if (y >= K[0][0] || y <= K[5][0]) return 0;
        let j = 0;
        while (y < K[j + 1][0]) j++;
        const [a, u] = K[j],
          [b, v] = K[j + 1],
          t = (a - y) / (a - b);
        return u + (v - u) * t * t * (3 - 2 * t);
      };
    for (let i = 0; i < n; i++) {
      if (A.k[i] === 1) continue;
      const y = Y(i),
        d = dy(y);
      if (d) o[i * 3 + 1] = y + d * (A.k[i] ? 1 : ss(1.75, 1.0, c[i * 3]) * (1 - ss(0.1, 0.4, c[i * 3 + 2])));
    }
    // глаза у основы на четверть крупнее настоящих, темя выше
    const ek = lerp(1, ob.fem ? 0.95 : 0.93 + (e_(ob, 'es') || 0) * 0.012, pk),
      top0 = ye + 0.5 * D,
      top1 = Math.max(...[...Array(n).keys()].filter(i => !A.k[i]).map(Y)),
      kt = Math.min(1, ((ob.fem ? 0.98 : 0.96) * D - 0.5 * D) / (top1 - top0));
    for (let i = 0; i < n; i++) {
      const s = o[i * 3] < 0 ? 0 : 1,
        cx = E[s][0] / E[s][2],
        dx = o[i * 3] - cx,
        dY = Y(i) - ye;
      if (A.k[i] === 1 || (c[i * 3] < 1.1 && !(A.k[i] > 1))) {
        const w = A.k[i] === 1 ? 1 : ss(2.9, 1.5, Math.hypot(dx, dY * 1.25));
        if (w) {
          o[i * 3] = cx + dx * (1 + (ek - 1) * w);
          o[i * 3 + 1] = ye + dY * (1 + (ek - 1) * w);
          if (A.k[i] === 1) o[i * 3 + 2] += (1 - ek) * 0.95;
        }
      }
      if (Y(i) > top0 && A.k[i] !== 1) o[i * 3] *= 1 - 0.045 * ((Y(i) - top0) / (top1 - top0)) ** 2;
      if (Y(i) > top0 && A.k[i] !== 1) o[i * 3 + 1] = top0 + (Y(i) - top0) * lerp(1, kt, (0.4 + 0.6 * pk) * Math.min(1, (Y(i) - top0) / (top1 - top0)) ** 0.5);
    }
    if (!ob.pp) return;
    const [, , , p, wE, wM, wn, wm] = T0,
      y2 = Y(373),
      y3 = Y(701),
      wid = (y0, h) => {
        let m = 0;
        for (let i = 0; i < n; i++)
          if (!A.k[i] && c[i * 3 + 2] < 0.05 && Math.abs(Y(i) - y0) < h && c[i * 3] < 1.7) m = Math.max(m, Math.abs(o[i * 3]));
        return m * 2;
      },
      sE = lerp(1, clamp(((wE / 100) * D) / wid(ye, 0.5), 0.85, 1.18), pk),
      sM = lerp(1, clamp(((wM / 100) * D) / wid(y3, 0.5), 0.8, 1.25), pk);
    for (let i = 0; i < n; i++) {
      if (A.k[i] === 1) continue;
      const y = Y(i),
        k =
          y > ye
            ? lerp(sE, 1 + (sE - 1) * 0.55, ss(ye, ye + 9, y))
            : y > y3
              ? lerp(sM, sE, ss(y3, ye, y))
              : lerp(1, sM, ss(yc - 2.6, yc + 1.2, y));
      o[i * 3] *= 1 + (k - 1) * (1 - 0.6 * ss(1.9, 2.4, c[i * 3]));
      // к подбородку лицо сужается: у основы челюсть внизу квадратная
      if (y < y3 && !ob.fem) o[i * 3] *= 1 - ((ob.bd === 5 || ob.bd === 7 || ob.bd === 11 ? 0.04 : 0.13 * (ob.tj ?? 0.7)) * pk + (ob.ck || 0) * 0.015) * ss(y3, yc + 1.8, y) * (1 - 0.55 * ss(yc + 1.7, yc + 0.2, y)) * ss(-1.75, -1.2, c[i * 3 + 1]) * ss(1.7, 1.1, c[i * 3]);
    }
    // глаза, нос, рот: местные сдвиги с мягким краем
    const xe2 = xe * (1 + (sE - 1)),
      de = ((p / 200) * D - xe2) * pk,
      near = (y, y0, a, b) => ss(a, a * 0.35, y0 - y) * ss(b, b * 0.35, y - y0),
      // крыло носа и угол рта: постоянные точки сетки
      nw = Math.abs(o[2462 * 3]),
      kn = lerp(1, clamp(((wn / 200) * D) / nw, 0.75, 1.4), pk),
      mw = Math.abs(o[2583 * 3]),
      km = lerp(1, clamp(((wm / 200) * D) / mw, 0.8, 1.35), pk);
    this.dbg = { D, xe, sE, sM, de, nw, kn, mw, km, dn, dm };
    for (let i = 0; i < n; i++) {
      const x = o[i * 3],
        y = Y(i),
        s = x < 0 ? -1 : 1,
        a = Math.abs(x);
      if (A.k[i] === 1) {
        o[i * 3] = x + s * (xe2 - xe + de);
        o[i * 3 + 2] -= (ob.fem ? 0.13 : 0.3) * pk;
        continue;
      }
      if (c[i * 3] > 1.6) continue;
      let d = de * near(y, ye, 3.4, 3.2) * ss(0.4, 1.9, a) * ss(xe2 + 3.6, xe2 + 1.4, a);
      if (!A.k[i] || A.k[i] > 1) {
        d += a * (kn - 1) * near(y, y2 + 0.5, 1.6, 3) * ss(3.4, 1.7, a) * (A.k[i] ? 0 : 1);
        d += a * (km - 1) * near(y, y3, 2.2, 1.9) * ss(5.2, 2.6, a);
      }
      o[i * 3] = x + s * d;
      // рельеф: спинка носа ребром, глазница глубже, надбровье и скула вперёд, щека под скулой уже
      if (!A.k[i]) {
        const g = (v, m, w) => Math.exp(-(((v - m) / w) ** 2)),
          ar = Math.abs(o[i * 3]),
          br = ss(y2 + 0.9, y2 + 2.2, y) * ss(ye + 1.6, ye + 0.3, y),
          ex = Math.abs(xe2 + de);
        let z = 0;
        z += 0.6 * g(ar, 0, 0.55) * br - 0.26 * g(ar, 1.25, 0.6) * br;
        z -= 0.3 * g(ar, ex, 1.7) * g(y, ye, 1.25) + 0.16 * g(ar, 1.4, 0.8) * g(y, ye + 0.6, 1.1);
        z += 0.2 * g(ar, 2.0, 2.2) * g(y, ye + 1.9, 0.75);
        o[i * 3 + 2] += z * (ob.fem ? 0.45 : 1) * rk;
        const h = 0.22 * g(ar, 4.8, 1.5) * g(y, y3 + 0.4, 1.4) * (ob.fem ? 1 : 0.9) * rk;
        o[i * 3] -= s * h;
        o[i * 3 + 2] -= h * 0.5;
      }
      // губы у основы толще, чем у людей
      if (!A.k[i]) {
        const v = ss(1.7, 0.9, Math.abs(y - y3)) * ss(3.4, 2.2, a);
        if (v) o[i * 3 + 1] = y - (y - y3) * (y < y3 && ob.sm > 3 ? 0.36 : 0.22) * v * pk;
      }
    }
  }
  normals(p) {
    const { A } = this,
      g = A.g,
      ix = A.ix,
      N = new Float32Array(this.H.nw * 3),
      o = new Float32Array(p.length);
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3,
        b = ix[t + 1] * 3,
        c = ix[t + 2] * 3,
        x1 = p[b] - p[a],
        y1 = p[b + 1] - p[a + 1],
        z1 = p[b + 2] - p[a + 2],
        x2 = p[c] - p[a],
        y2 = p[c + 1] - p[a + 1],
        z2 = p[c + 2] - p[a + 2],
        x = y1 * z2 - z1 * y2,
        y = z1 * x2 - x1 * z2,
        z = x1 * y2 - y1 * x2;
      for (const v of [ix[t], ix[t + 1], ix[t + 2]]) {
        const q = g[v] * 3;
        N[q] += x;
        N[q + 1] += y;
        N[q + 2] += z;
      }
    }
    for (let i = 0; i < g.length; i++) {
      const q = g[i] * 3,
        l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1;
      o[i * 3] = N[q] / l;
      o[i * 3 + 1] = N[q + 1] / l;
      o[i * 3 + 2] = N[q + 2] / l;
    }
    return o;
  }
  // из стоящего человека в кость головы
  bone(p, dir, org) {
    const m = this.H.hb,
      [X, Y, Z] = dir ? [0, 0, 0] : org || this.H.org,
      k = dir ? 0 : 1,
      o = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] + X,
        y = p[i + 1] + Y,
        z = p[i + 2] + Z;
      o[i] = m[0] * x + m[1] * y + m[2] * z + m[3] * k;
      o[i + 1] = m[4] * x + m[5] * y + m[6] * z + m[7] * k;
      o[i + 2] = m[8] * x + m[9] * y + m[10] * z + m[11] * k;
    }
    return o;
  }
}
// ---------- выражения: из них складываются портреты, сцены и радость после гола ----------
export const MOOD = {
  calm: { bdown: 0.05 },
  half: { pull: 0.22, slit: 0.1, comp: 0.05 },
  joy: { pull: 0.95, elev: 0.9, open: 0.24, parl: 0.45, slit: 0.5, bout: 0.25, nel: 0.4 },
  rage: {
    bdown: 1,
    slit: 0.35,
    ncomp: 0.8,
    elev: 0.5,
    open: 0.26,
    parl: 0.7,
    depr: 0.35,
    ndil: 0.8,
    plat: 0.4,
  },
  tired: { close: 0.34, bin: 0.35, part: 0.35, dep: 0.2 },
  sad: { bin: 0.85, dep: 0.65, comp: 0.25, close: 0.14, elev: 0.2 },
};
// чувства в матче на крупном плане: крик, радость, досада, злость, боль, усилие
export const FEEL = {
  roar: { open: 0.66, parl: 0.45, elev: 0.6, bdown: 0.8, slit: 0.5, ncomp: 0.2, nel: 0.1, plat: 0.5, ndil: 0.5, bout: 0.1 },
  joy: { pull: 0.9, elev: 1, open: 0.36, parl: 0.42, slit: 0.6, bout: 0.15, bin: 0.5, bup: 0.3, nel: 0.6 },
  sad: { bin: 1.35, bup: 0.15, dep: 0.42, comp: 0.35, close: 0.3, elev: 0.15 },
  mad: { bdown: 1.5, slit: 0.4, ncomp: 0.9, open: 0.3, parl: 0.7, depr: 0.45, ndil: 0.9, elev: 0.5, nel: 0.4 },
  grim: { bdown: 0.9, bin: 0.6, comp: 1, dep: 0.8, slit: 0.4, retr: 0.4, elev: 0.3, ndil: 0.3 },
  pain: { close: 0.92, wide: -0.9, bdown: 0.9, bin: 0.8, ncomp: 0.9, elev: 1, parl: 0.7, open: 0.2, retr: 0.5, nel: 0.7 },
  push: { bdown: 0.9, slit: 0.6, comp: 0.5, retr: 0.4, ncomp: 0.4, elev: 0.3 },
};
// движения губ и век для сцен: имена прежние
export const MORPH = {
  aa: { open: 0.55 },
  E: { parl: 0.6, open: 0.14, retr: 0.3 },
  O: { open: 0.36, purs: 0.55 },
  U: { purs: 0.75, prot: 0.35 },
  P: { comp: 0.75 },
  F: { elev: 0.35, part: 0.2 },
  S: { parl: 0.55, retr: 0.2 },
  blink: { close: 1.08, wide: -0.95 },
  smile: { pull: 0.85, slit: 0.3, parl: 0.12, nel: 0.15 },
  sad: { dep: 0.6, bin: 0.5 },
  brow: { bdown: 0.9 },
  up: { bup: 0.7 },
  // сильные чувства: сцена задаёт mood, глаза и рот доделывает gaze в oblik.entry.js
  joy: { elev: 0.75, open: 0.24, parl: 0.35, slit: 0.25, bout: 0.2, nel: 0.25 },
  rage: { ncomp: 0.7, slit: 0.25, elev: 0.3, parl: 0.45, comp: 0.2, ndil: 0.7 },
  tired: { close: 0.34, bin: 0.3, part: 0.3 },
};

// ---------- кожа ----------
const HEAD_FS = `
uniform sampler2D tM,tZ,tP,tB,tG,tV;uniform vec3 uTone,uHair,uBrow,uIris,uRed,uLip;uniform vec4 uL[${LN}];uniform vec4 uBr,uFade,uEy;uniform float uHa,uBa,uMu,uFk,uBs,uSeed,uSw,uBt,uJn,uMt,uAc,uTa,uBf;
varying vec3 vC;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec4 ln(float th){float x=clamp(th/3.14159265*${LN - 1}.,0.,${LN - 1}.);int i=int(min(x,${LN - 2}.));return mix(uL[i],uL[i+1],x-float(i));}
vec3 toL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
float gAO=1.,gTh=.12,gR=.6,gEye=0.,gHair=0.,gLid=1.;vec2 gE=vec2(0.);vec3 gNc;float gCat=0.,gZ=0.;float gCav=0.;
`;
// цвет в точке. Та же формула в JS: Paint.low
const COLOR = `
vec3 zz=texture2D(tZ,vMapUv).rgb,mm=texture2D(tM,vMapUv).rgb;gTh=mm.r;gR=mm.g;gAO=mm.b;
float th=vC.x,ph=vC.y;vec3 base=texture2D(map,vMapUv).rgb/${GREY};vec3 col;
if(vC.z<.5){
 vec4 L=ln(th);float nz=vn(vec2(th*sign(vMapUv.x-.5)*9.+uSeed,ph*9.)),nf=vn(vMapUv*vec2(420.,420.));
 // ямка под подбородком не чёрная: туда попадает отражённый свет
 gAO=mix(gAO,max(gAO,.86),smoothstep(.75,.35,th)*smoothstep(-.86,-.96,ph)*smoothstep(-1.5,-1.3,ph));
 base=mix(pow(base,vec3(.9)),mix(base,vec3(dot(base,vec3(.3333))),.88),zz.r);gTh*=1.-.65*zz.r;gR=mix(gR,max(gR,.52),zz.r);
 // живая кожа пятнистая: крупные, средние и мелкие пятна, красное и жёлтое порознь
 vec2 sp=vMapUv+uSeed*.017;float s1=vn(sp*34.)-.5,s2=vn(sp*88.+7.)-.5,s3=vn(sp*230.+3.)-.5;
 base*=1.+(s1*.025+s2*.03+s3*.07*clamp(1.6-fwidth(vMapUv.y)*230.,0.,1.))*vec3(.55,1.,1.25)+(vn(sp*47.+19.)-.5)*vec3(.02,-.01,-.02);
 col=uTone*base;
 float red=zz.g*(.08+.42*uBs)+(vn(vMapUv*22.+uSeed)-.5)*.06;col*=mix(vec3(1.),uRed,clamp(red,0.,1.));
 col*=mix(vec3(1.),uLip,zz.r);
 if(uFk>.01){float m=smoothstep(.95,.35,th)*smoothstep(-.8,-.45,ph)*smoothstep(.3,-.12,ph);for(int j=0;j<2;j++){vec2 q=vMapUv*(j==0?vec2(250.,200.):vec2(390.,330.))+uSeed+float(j)*7.3,c=floor(q);float r=h1(c),c2=vn(q*.13);float d=length((fract(q)-.5-(vec2(fract(r*7.),fract(r*13.))-.5)*.85)*vec2(1.,.8+.5*fract(r*3.)));col*=1.-smoothstep(.34,.04,d)*step(1.-uFk*(.25+.6*c2),fract(r*29.))*m*(.08+.14*fract(r*41.))*vec3(.62,1.,1.25);}}
 {vec2 q=vMapUv*vec2(26.,24.)+uSeed*3.1,c=floor(q);float r=h1(c);float d=length(fract(q)-.5-(vec2(fract(r*7.),fract(r*13.))-.5)*.7);col*=1.-smoothstep(.075,.04,d*(1.+fract(r*31.)))*step(.98,fract(r*19.))*.24*step(ph,L.x-.05);}
 // красные пятнышки
 if(uAc>.01){vec2 q=vMapUv*vec2(64.,56.)+uSeed*1.7,c=floor(q);float r=h1(c+3.);float d=length(fract(q)-.5-(vec2(fract(r*7.),fract(r*13.))-.5)*.6);col*=mix(vec3(1.),vec3(1.0,.66,.62),smoothstep(.2,.05,d*(1.+fract(r*31.)*.8))*step(1.-uAc*.45,fract(r*19.))*smoothstep(.9,.5,th)*step(-1.1,ph));}
 // цветок на шее тонкой линией, свой рисунок
 if(uTa>.5&&ph<-1.2&&vMapUv.y>.79){vec2 q=vec2((vMapUv.x-.246)/.0058+.15,(vMapUv.y-.80)/.0185);vec2 f=q-vec2(0.,2.3);float a=atan(f.y,f.x),l=length(f*vec2(1.,.86)),D=9.;
  D=min(D,abs(l-.60-.05*cos(a*5.)));D=min(D,abs(l-.36-.05*sin(a*3.+1.)));D=min(D,abs(l-.10-.028*(a+3.14))+step(3.,a)*.0);
  D=min(D,abs(f.x-.10*sin(f.y*1.7))+step(f.y,.62)*9.+step(3.4,f.y)*9.);vec2 g=f-vec2(.34,1.65);g=vec2(g.x*.8-g.y*.6,g.x*.6+g.y*.8);D=min(D,abs(length(g*vec2(1.,2.1))-.36)*.7);
  col=mix(col,vec3(.17,.17,.20),smoothstep(.085,.03,D)*.72);}
 // глазница: тень над веком и у переносицы, тонкая линия ресниц держит глаз собранным издалека
 {vec2 es=vec2((th-.30)/.21,(ph+.22)/.105);float ed=length(es*vec2(1.,es.y>0.?.8:1.15)),so=smoothstep(1.9,.75,ed)*(es.y>0.?.34:.24)+smoothstep(.95,.62,length(es*vec2(.92,1.45)))*.34;
 col*=mix(vec3(1.),vec3(.70,.60,.56),clamp(so*mix(.35,.65,smoothstep(.2,.55,uTone.g)),0.,.8)*(1.-.35*zz.r));}
 // брови
 vec2 b=vec2((th-uBr.x)/uBr.y,.5-(ph-uBr.z-(th-.36)*uEy.w)/uBr.w);
 // у мужчин бровь почти прямая: дугу листа распрямляем
 b.y-=uEy.z*(1.-1.6*(b.x-.56)*(b.x-.56)/.31);
 if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){float a=smoothstep(.06,.60,texture2D(tB,vec2(b.x,(uBt+clamp(b.y,.02,.98))/6.)).r);a*=mix(.25,1.,smoothstep(.0,.26,b.x+(vn(vec2(b.y*13.,uSeed))-.5)*.2))*smoothstep(0.,.05,b.x);col=mix(col,uBrow*(.8+.5*nf),clamp(a*uFade.w,0.,.94)*(1.-.95*uBf));}
 // тень корней волос и щетина
 float sv=texture2D(tV,vMapUv).r,ea=smoothstep(.35,.27,vC.z);
 float dh=(ph-L.x)*${RAD.toFixed(1)}+(nz-.5)*.45+(sv-.5)*mix(.8,.2,uBf),ha=smoothstep(-.12,mix(.85,mix(1.1,2.1,smoothstep(.5,.85,th)),uBf),dh)*uHa*ea*mix(1.,mix(uFade.x,1.,smoothstep(uFade.y,uFade.z,ph)),smoothstep(.55,.85,th));
 float dt=(L.y-ph)*${RAD.toFixed(1)}+(nz-.5)*.3+(sv-.5)*.35,dl=(ph-L.z)*${RAD.toFixed(1)}+(nz-.5)*.5,ba=smoothstep(mix(-.35,-.12,smoothstep(.55,.75,uBa)),mix(1.5,.42,smoothstep(.55,.75,uBa)),dt)*smoothstep(-.2,1.1,dl);
 float mq=(uMt>0.?.2:.36)*pow(th,1.15)+uMt,me=smoothstep(.21,.30,th)*uJn;
 ba=max(ba,uMu*mix(.6,1.,smoothstep(.3,.6,uBa))*smoothstep(.37,.31,th)*smoothstep(-.592-mq,-.616-mq,ph)*smoothstep(-.715+uMt*.4-me,-.695+uMt*.4-me,ph)*(.6+.4*smoothstep(0.,.025,th)))*(1.-smoothstep(.1,.6,zz.r))*uBa*ea*mix(1.,mix(uFade.x,1.,smoothstep(uFade.y,uFade.z,ph)),smoothstep(-.62,-.34,ph)*smoothstep(.72,.9,th));
 gHair=max(ha,ba);
 // волоски: рисунок роста режется порогом, при редких волосах остаётся ровная тень
 float ch=ha*mix(1.,.62+.38*smoothstep(.96-ha*1.15,1.2-ha*1.15,sv),smoothstep(.55,.85,ha)),sb=mix(mix(.5,vn(vMapUv*vec2(980.,900.)),clamp(1.5-fwidth(vMapUv.y)*900.,0.,1.)),sv,smoothstep(.6,.75,uBa)),cb=ba*mix(1.,.55+.55*smoothstep(1.-ba*1.05,1.35-ba*1.05,sb),smoothstep(.0,.25,ba)*mix(.62,1.,smoothstep(.62,.8,uBa)));
 col=mix(col,uHair*(.76+.4*sv),clamp(mix(ch,ha*(.86+.22*sv),uBf)*1.04,0.,.97));col=mix(col,mix(mix(uBrow,col*vec3(.60,.61,.64),.62),uBrow,smoothstep(.56,.62,uBa))*(.78+.36*sv),clamp(cb,0.,.95));
 // лоб, нос и подбородок жирнее щёк
 gR=mix(gR,.78,gHair*.8)*(1.-.16*zz.b*(1.-gHair))*mix(mix(.92,1.,smoothstep(.2,.5,uTone.g)),1.,gHair);
}else if(vC.z<1.5){
 // глаз: белок, радужка, зрачок, тень века
 gEye=1.;gE=(vMapUv-vec2(.64,.86))/.28+uEy.xy;vec2 e=gE;float d=length(e),a=atan(e.y,e.x);
 col=mix(vec3(.67,.63,.60)*mix(.8,1.,smoothstep(.12,.5,uTone.g)),vec3(.60,.50,.46),smoothstep(.20,.46,length(e*vec2(1.,1.15))));
 float v=vn(vec2(a*7.,d*9.+uSeed));col=mix(col,vec3(.74,.36,.32),smoothstep(.62,.9,v)*smoothstep(.24,.44,d)*.45);
 vec3 g=texture2D(tG,e/.41+.5).rgb;float i=smoothstep(.206,.190,d);
 vec3 ir=uIris*(.36+1.25*g.r);ir=mix(ir,uIris*vec3(1.25,1.02,.72),smoothstep(.115,.075,d)*.3);col=mix(col,ir,i);col=mix(col,vec3(.012,.01,.01),smoothstep(.078,.068,d));
 col=mix(col,uIris*.12,smoothstep(.030,.0,abs(d-.196))*.75);
 gLid=gAO;gAO=smoothstep(.0,.62,gAO);col*=mix(.30,1.,gAO)*mix(.55,1.,smoothstep(-.34,-.12,(vMapUv.y-.86)/.28));
}else{col=base*${GREY};if(vC.z>2.5){col=mix(col,vec3(.62,.585,.54),.55);gAO=min(1.,gAO+.5);gZ=smoothstep(-.89,-.86,vC.y);col*=vec3(1.24,1.20,1.13)*mix(vec3(.4,.25,.21),vec3(1.05),gZ);}}
col=toL(clamp(col,0.,1.));diffuseColor.rgb=col;`;
export function skinMat(o) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.62 });
  m.name = 'head';
  const U = (m.userData.U = {
    tM: { value: null },
    tZ: { value: null },
    tP: { value: null },
    tB: { value: null },
    tG: { value: null },
    tV: { value: null },
    uTone: { value: new T.Vector3() },
    uHair: { value: new T.Vector3() },
    uBrow: { value: new T.Vector3() },
    uIris: { value: new T.Vector3() },
    uRed: { value: new T.Vector3() },
    uLip: { value: new T.Vector3() },
    uL: { value: Array.from({ length: LN }, () => new T.Vector4()) },
    uBr: { value: new T.Vector4() },
    uFade: { value: new T.Vector4() },
    uEy: { value: new T.Vector4() },
    uHa: { value: 0 },
    uBa: { value: 0 },
    uMu: { value: 0 },
    uJn: { value: 0.13 },
    uFk: { value: 0 },
    uBs: { value: 0 },
    uSeed: { value: 0 },
    uSw: { value: 0 },
    uBt: { value: 0 },
    uMt: { value: 0 },
    uAc: { value: 0 },
    uTa: { value: 0 },
    uBf: { value: 0 },
    uMo: { value: 0 },
  });
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aC;varying vec3 vC;' + (o && o.live ? 'attribute vec3 aM,aL;uniform float uMo;' : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + (o && o.live ? '\nobjectNormal=normalize(mix(objectNormal,aL,uMo));' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;' + (o && o.live ? 'transformed+=aM*uMo;' : ''));
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\n' + HEAD_FS)
      .replace('#include <map_fragment>', COLOR)
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=gR;
if(uSw>0.&&gEye<.5){vec2 gq=vMapUv*260.,gi=floor(gq);float hh=h1(gi);float dr=smoothstep(.36,.1,length(fract(gq)-.5-(vec2(fract(hh*7.),fract(hh*13.))-.5)*.5))*step(.72,hh);roughnessFactor=mix(roughnessFactor,mix(.34,.12,dr),uSw*(.35+.5*texture2D(tZ,vMapUv).b+.3));}`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 gN=normal;
#ifdef USE_NORMALMAP_TANGENTSPACE
if(gEye<.5){vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.xy*=normalScale;
#ifdef PORES
if(vC.z<.5){vec2 pn=texture2D(tP,vMapUv*vec2(13.,11.)).xy*2.-1.,p2=texture2D(tP,vMapUv*vec2(31.,27.)+.37).xy*2.-1.;float zn=.7+.6*texture2D(tZ,vMapUv).b;
 mapN.xy+=(pn*PORES+p2*PORES*.45)*zn*(1.-gHair*.6);gCav=clamp(length(pn)*.9+length(p2)*.35,0.,1.);}
#endif
normal=normalize(tbn*mapN);}
#endif`
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
vec3 gNs;
void RE_Direct_Skin(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial M,inout ReflectedLight R){
 float nl=dot(N,L.direction),ng=dot(gNs,L.direction);
 vec3 LC=mix(L.color,vec3(dot(L.color,vec3(.3333))),.45);
 if(gEye>.5){float k=saturate(nl*.8+.2);R.directDiffuse+=k*L.color*BRDF_Lambert(M.diffuseContribution);
  R.directSpecular+=saturate(nl)*L.color*min(BRDF_GGX(L.direction,V,N,M),vec3(9.))*.4;
  gCat+=smoothstep(.9925,.9975,dot(gNc,normalize(L.direction+V)))*dot(L.color,vec3(.30));return;}
 vec3 n3=vec3(mix(nl,ng,.72),mix(nl,ng,.38),mix(nl,ng,.22));
 vec3 w=(vec3(.16,.065,.035)+gTh*vec3(.20,.05,.03))*mix(.45,1.,smoothstep(.18,.6,uTone.g));vec3 k=saturate((n3+w)/(1.+w));k*=k*.35+.65;
 float bk=saturate(-ng*.7+.25)*gTh*gTh;k+=vec3(.34,.07,.035)*bk*mix(.4,1.,smoothstep(.18,.6,uTone.g));
 R.directDiffuse+=k*LC*BRDF_Lambert(M.diffuseContribution);
 PhysicalMaterial B=M;B.roughness=min(1.,M.roughness*1.55);
 float rim=mix(1.,.16,smoothstep(.35,-.35,dot(V,L.direction)));
 R.directSpecular+=saturate(nl)*mix(L.color,vec3(dot(L.color,vec3(.3333))),.4)*(min(BRDF_GGX(L.direction,V,N,M),vec3(.62))*.5+min(BRDF_GGX(L.direction,V,N,B),vec3(.5))*.5)*rim*(1.-.62*gCav)*mix(1.,.45,gHair);}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
gNs=gN;gNc=normal;
{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ex=dFdx(gE),ey=dFdy(gE);float dd=ex.x*ey.y-ex.y*ey.x;
if(gEye>.5&&abs(dd)>1e-12){vec3 A=(px*ey.y-py*ex.y)/dd,B=(py*ex.x-px*ey.x)/dd;float q=smoothstep(.34,.16,length(gE))*1.7;gNc=normalize(normal+(normalize(A)*gE.x+normalize(B)*gE.y)*q);}}`
      )
      .replace(
        '#include <aomap_fragment>',
        `reflectedLight.indirectDiffuse*=mix(vec3(gAO),vec3(1.),vec3(.22,.08,.05));reflectedLight.indirectSpecular*=gAO*gAO*(gEye>.5?1.:mix(1.,.4,gHair));reflectedLight.directDiffuse*=mix(vec3(.46,.38,.35),vec3(1.),smoothstep(.05,.78,gAO));reflectedLight.directSpecular*=smoothstep(.22,.8,gAO)*(vC.z<.5?1.-.85*smoothstep(-.44,-.52,vC.y)*smoothstep(-.70,-.62,vC.y)*smoothstep(.62,.42,vC.x):1.);
// верхний ряд зубов не тонет в тени губы
if(vC.z>2.5){reflectedLight.directDiffuse*=.3;reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.03+.5*gZ);}
if(gEye>.5){reflectedLight.directSpecular+=vec3(min(gCat,1.1)*smoothstep(.10,.34,gLid)+.22*smoothstep(.10,.20,gLid)*smoothstep(.40,.24,gLid)*smoothstep(.05,.2,gE.y));}`
      );
  };
  if (o && o.pores) m.defines = { ...m.defines, PORES: '.55' };
  m.customProgramCacheKey = () => 'kozha' + (o && o.pores ? 1 : 0) + (o && o.live ? 'm' : '');
  return m;
}
// всё, что в материале зависит от человека. st: причёска для кожи { a, fd, f0, f1, L }
export function skinSet(m, ob, st, gz) {
  const U = m.userData.U,
    sk = ob.sk,
    dark = clamp((sk - 5) / 3, 0, 1),
    v = (u, a) => u.value.set(a[0], a[1], a[2]);
  // смуглая и тёмная кожа того же тона, что прежде: новый рисунок кожи светлее старого
  const tn = { 4: [0.96, 0.95, 0.93], 5: [0.9, 0.89, 0.84], 6: [0.9, 0.9, 0.86], 7: [0.81, 0.82, 0.77], 8: [0.86, 0.88, 0.82], 9: [0.93, 0.97, 0.91], 10: [0.93, 0.97, 0.91] }[sk] || [0.99, 0.972, 0.95];
  v(U.uTone, hx(SKIN[sk]).map((x, i) => x * tn[i]));
  const hc = hx(HAIR[ob.hc]),
    bc = hx(HAIR[ob.bc ?? ob.hc]),
    wc = hx(HAIR[ob.wc ?? ob.hc]);
  v(
    U.uHair,
    hc.map(x => x * (0.72 - 0.3 * dark) * (1 - (ob.dk || 0) * 0.05) * (ob.hs === 28 || ob.hs === 33 ? 0.6 : 1))
  );
  // борода и брови одного тона: борода чуть светлее у светлых
  v(
    U.uBrow,
    (ob.bd ? bc.map((x, i) => (x + wc[i]) / 2) : wc).map(x => x * 0.85)
  );
  v(U.uIris, hx(EYE[ob.ec ?? 0]));
  // смуглая кожа золотистая, а не красная
  v(U.uRed, dark > 0.5 ? [0.94, 0.75, 0.66] : sk > 3 ? [1.0, 0.86, 0.72] : [1.02, 0.8, 0.75]);
  v(U.uLip, dark > 0.5 ? [0.86, 0.68, 0.68] : [0.92, 0.74, 0.80]);
  const B = st.B,
    H = st.L;
  for (let i = 0; i < LN; i++) U.uL.value[i].set(H ? H[i] : 3, B ? B.top[i] : -3, B ? B.low[i] : 3, 0);
  U.uHa.value = H ? st.a : 0;
  U.uBa.value = B ? st.ba : 0;
  U.uMu.value = B ? B.mu : 0;
  U.uJn.value = B ? B.jn : 0.13;
  U.uMt.value = (B && B.mt) || 0;
  U.uAc.value = ob.ac || 0;
  U.uTa.value = ob.nt || 0;
  const br = ob.f?.br || 0;
  U.uBt.value = (ob.seed || 0) % 6;
  // место бровей: начало и длина по θ, высота и толщина по φ; w непрозрачность
  U.uBr.value.set(0.085, 0.545 + ((ob.e && ob.e.bl) || 0) * 0.012, ob.fem ? -0.07 : -0.086, (ob.fem ? 0.155 : 0.22) * (1 + br * 0.16));
  if (ob.pp) U.uBr.value.z += lerp(0.02, (ob.pp[2] / 100 - 0.123) * 1.13, ob.pk ?? 0.3);
  const bw = ob.bw;
  if (bw) {
    U.uBt.value = bw[0];
    U.uBr.value.w *= 1 + (bw[1] || 0) * 0.06;
    U.uBr.value.z += (bw[5] || 0) * 0.006;
  }
  U.uFade.value.set(st.fd ?? 1, st.f0 ?? 0, st.f1 ?? 0.1, (ob.fem ? 0.68 : 0.8) + br * 0.2);
  U.uFk.value = ob.fk || 0;
  U.uBs.value = (ob.bs ?? 0.4) * (1 - dark * 0.5);
  U.uSeed.value = ((ob.seed || 1) % 977) / 7;
  U.uEy.value.set(
    gz ? gz[0] : 0,
    gz ? gz[1] : 0,
    ob.fem ? 0 : 0.11 - (bw ? (bw[2] || 0) * 0.016 : 0),
    (bw ? (bw[3] || 0) * 0.015 : ((((ob.seed || 0) >> 3) % 9) - 4) * 0.012) - (ob.fem ? 0 : 0.07)
  );
  if (bw) U.uFade.value.w = clamp(U.uFade.value.w + (bw[4] || 0) * 0.05, 0.2, 1);
}
