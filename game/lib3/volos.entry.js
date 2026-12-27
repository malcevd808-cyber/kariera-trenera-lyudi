// Волосы, борода, брови и ресницы. Всё растёт из точек на поверхности самой головы: направляющие пряди идут по форме черепа,
// вокруг каждой растут волоски. Картинок и готовых моделей нет, причёска это несколько чисел и направление роста.
// Место в кости головы, сантиметры: x вверх, y вперёд, z вбок. На развёртке: a = |u - 0.5|, v сверху вниз.
import * as T from 'three';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  CX = 10.5,
  CY = -0.3;
export const rng = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// гладкий шум по месту: соседние волоски ведут себя похоже
const NZ = (() => {
  const r = rng(5),
    A = new Float32Array(4096).map(() => r() * 2 - 1),
    g = (i, j, k) => A[((i * 73 + j * 151 + k * 283) & 4095) ^ ((i * 7 + k * 31) & 4095)];
  return (x, y, z) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z),
      u = x - i,
      v = y - j,
      w = z - k,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      c = w * w * (3 - 2 * w);
    return lerp(
      lerp(lerp(g(i, j, k), g(i + 1, j, k), a), lerp(g(i, j + 1, k), g(i + 1, j + 1, k), a), b),
      lerp(lerp(g(i, j, k + 1), g(i + 1, j, k + 1), a), lerp(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), a), b),
      c
    );
  };
})();

// ---------- границы на развёртке ----------
// расстояние до края в сантиметрах, внутри больше нуля
const GA = 100,
  GV = 120,
  VM = 0.6;
function sdf(P) {
  const o = new Float32Array(GA * GV),
    n = P.length;
  for (let j = 0; j < GV; j++)
    for (let i = 0; i < GA; i++) {
      const x = (i / (GA - 1)) * 0.5,
        y = (j / (GV - 1)) * VM;
      let d = 9,
        s = -1;
      for (let k = 0, m = n - 1; k < n; m = k++) {
        const [ax, ay] = P[m],
          [bx, by] = P[k],
          ex = bx - ax,
          ey = by - ay,
          t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
        d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
        if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) s = -s;
      }
      o[j * GA + i] = d * s * 55;
    }
  return o;
}
const look = (F, a, v) => {
  const x = clamp(a * 2, 0, 1) * (GA - 1.001),
    y = clamp(v / VM, 0, 1) * (GV - 1.001),
    i = x | 0,
    j = y | 0,
    f = x - i,
    g = y - j,
    q = j * GA + i;
  return (F[q] * (1 - f) + F[q + 1] * f) * (1 - g) + (F[q + GA] * (1 - f) + F[q + GA + 1] * f) * g;
};
const EDGE = {};
// линия роста: hl выше или ниже (см), rc залысины (см), sq прямой угол у виска
function edge(hl = 0, rc = 0, sb = 0) {
  const k = [hl, rc, sb].map(x => x.toFixed(1)).join();
  if (EDGE[k]) return EDGE[k];
  const d = -hl / 55,
    r = -rc / 55;
  return (EDGE[k] = sdf([
    [-0.02, -0.05],
    [-0.02, 0.123 + d],
    [0.03, 0.124 + d],
    [0.065, 0.132 + d + r * 0.35],
    [0.1, 0.146 + d * 0.8 + r],
    [0.128, 0.166 + d * 0.5 + r * 0.8],
    [0.147, 0.2 + r * 0.25],
    [0.155, 0.235],
    [0.172, 0.268],
    [0.184, 0.3],
    [0.192, 0.34 + sb / 55],
    [0.214, 0.34 + sb / 55],
    [0.222, 0.3],
    [0.236, 0.266],
    [0.27, 0.262],
    [0.302, 0.285],
    [0.315, 0.33],
    [0.322, 0.395],
    [0.345, 0.435],
    [0.39, 0.462],
    [0.44, 0.47],
    [0.52, 0.462],
    [0.52, -0.05],
  ]));
}
const BRD = {
  full: sdf([
    [-0.01, 0.366],
    [0.012, 0.363],
    [0.045, 0.367],
    [0.062, 0.386],
    [0.082, 0.412],
    [0.12, 0.41],
    [0.158, 0.375],
    [0.176, 0.335],
    [0.18, 0.29],
    [0.21, 0.29],
    [0.213, 0.4],
    [0.2, 0.455],
    [0.15, 0.505],
    [0.08, 0.528],
    [-0.01, 0.532],
  ]),
  // усы и подбородок
  goat: sdf([
    [-0.01, 0.366],
    [0.012, 0.363],
    [0.045, 0.367],
    [0.06, 0.385],
    [0.07, 0.412],
    [0.072, 0.46],
    [0.06, 0.505],
    [-0.01, 0.515],
  ]),
  mus: sdf([
    [-0.01, 0.366],
    [0.012, 0.363],
    [0.044, 0.367],
    [0.06, 0.385],
    [0.066, 0.405],
    [0.058, 0.407],
    [0.045, 0.394],
    [0.02, 0.386],
    [-0.01, 0.388],
  ]),
};
const mouth = (a, v) => (Math.hypot(a / 0.052, (v - 0.4055) / 0.0185) - 1) * 0.0185 * 55;

// ---------- поверхность головы ----------
export class Surf {
  // P, N точки и нормали в кости головы, U развёртка (v вниз), ix треугольники
  constructor(P, N, U, ix) {
    Object.assign(this, { P, N, U, ix });
    const n = ix.length / 3,
      A = (this.A = new Float32Array(n + 1));
    for (let t = 0; t < n; t++) {
      const a = ix[t * 3] * 3,
        b = ix[t * 3 + 1] * 3,
        c = ix[t * 3 + 2] * 3,
        va = U[(a / 3) * 2 + 1],
        ua = U[(a / 3) * 2];
      let s = 0;
      // рот, зубы и глаза на листе внизу слева
      if (!(va > 0.555)) {
        const x1 = P[b] - P[a],
          y1 = P[b + 1] - P[a + 1],
          z1 = P[b + 2] - P[a + 2],
          x2 = P[c] - P[a],
          y2 = P[c + 1] - P[a + 1],
          z2 = P[c + 2] - P[a + 2];
        s = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / 2;
      }
      void ua;
      A[t + 1] = A[t] + s;
    }
    this.radial();
  }
  edge(E, a, v) {
    return look(E, a, v);
  }
  // n точек поровну по площади; f(root) решает, оставить ли точку
  scatter(n, R, f) {
    const { P, N, U, ix, A } = this,
      m = A.length - 1,
      T_ = A[m],
      h = {};
    for (let i = 0, t = 0; i < n; i++) {
      const w = ((i + R()) / n) * T_;
      while (t < m - 1 && A[t + 1] < w) t++;
      let q = Math.sqrt(R()),
        r = R();
      const a = 1 - q,
        b = q * (1 - r),
        c = q * r,
        i0 = ix[t * 3],
        i1 = ix[t * 3 + 1],
        i2 = ix[t * 3 + 2];
      h.x = P[i0 * 3] * a + P[i1 * 3] * b + P[i2 * 3] * c;
      h.y = P[i0 * 3 + 1] * a + P[i1 * 3 + 1] * b + P[i2 * 3 + 1] * c;
      h.z = P[i0 * 3 + 2] * a + P[i1 * 3 + 2] * b + P[i2 * 3 + 2] * c;
      h.nx = N[i0 * 3] * a + N[i1 * 3] * b + N[i2 * 3] * c;
      h.ny = N[i0 * 3 + 1] * a + N[i1 * 3 + 1] * b + N[i2 * 3 + 1] * c;
      h.nz = N[i0 * 3 + 2] * a + N[i1 * 3 + 2] * b + N[i2 * 3 + 2] * c;
      const u = U[i0 * 2] * a + U[i1 * 2] * b + U[i2 * 2] * c;
      h.a = Math.abs(u - 0.5);
      h.v = U[i0 * 2 + 1] * a + U[i1 * 2 + 1] * b + U[i2 * 2 + 1] * c;
      h.s = h.z < 0 ? -1 : 1;
      f(h);
    }
  }
  // точка на лице по развёртке
  at(u, v, o) {
    const { P, N, U, ix } = this;
    if (!this.cell) {
      // сетка 48 на 48 для быстрого поиска треугольника
      const C = (this.cell = Array.from({ length: 2304 }, () => []));
      for (let t = 0; t < ix.length; t += 3) {
        const X = [0, 1, 2].map(k => U[ix[t + k] * 2]),
          Y = [0, 1, 2].map(k => U[ix[t + k] * 2 + 1]);
        if (Math.min(...Y) > 0.6) continue;
        for (let j = Math.floor(Math.min(...Y) * 48); j <= Math.max(...Y) * 48; j++)
          for (let i = Math.floor(Math.min(...X) * 48); i <= Math.max(...X) * 48; i++) if (C[j * 48 + i]) C[j * 48 + i].push(t);
      }
    }
    let best = -1e9;
    for (const t of this.cell[(clamp(v, 0, 0.99) * 48 | 0) * 48 + (clamp(u, 0, 0.99) * 48 | 0)] || []) {
      const [i, j, k] = [ix[t], ix[t + 1], ix[t + 2]],
        x0 = U[i * 2],
        y0 = U[i * 2 + 1],
        x1 = U[j * 2] - x0,
        y1 = U[j * 2 + 1] - y0,
        x2 = U[k * 2] - x0,
        y2 = U[k * 2 + 1] - y0,
        d = x1 * y2 - y1 * x2;
      if (Math.abs(d) < 1e-10) continue;
      const b = ((u - x0) * y2 - (v - y0) * x2) / d,
        c = (x1 * (v - y0) - y1 * (u - x0)) / d,
        a = 1 - b - c,
        m = Math.min(a, b, c);
      if (m > best) {
        best = m;
        o.x = P[i * 3] * a + P[j * 3] * b + P[k * 3] * c;
        o.y = P[i * 3 + 1] * a + P[j * 3 + 1] * b + P[k * 3 + 1] * c;
        o.z = P[i * 3 + 2] * a + P[j * 3 + 2] * b + P[k * 3 + 2] * c;
        o.nx = N[i * 3] * a + N[j * 3] * b + N[k * 3] * c;
        o.ny = N[i * 3 + 1] * a + N[j * 3 + 1] * b + N[k * 3 + 1] * c;
        o.nz = N[i * 3 + 2] * a + N[j * 3 + 2] * b + N[k * 3 + 2] * c;
        if (m >= 0) break;
      }
    }
    return best > -0.5;
  }
  // расстояние от середины черепа до кожи по направлению
  radial() {
    const W = 40,
      H = 24,
      M = (this.M = new Float32Array(W * H));
    this.scatter(9000, rng(3), h => {
      if (h.v > 0.5) return;
      const x = h.x - CX,
        y = h.y - CY,
        r = Math.hypot(x, y, h.z),
        i = Math.round(((Math.atan2(h.z, y) / Math.PI + 1) / 2) * W) % W,
        j = clamp(Math.round((Math.asin(x / r) / Math.PI + 0.5) * (H - 1)), 0, H - 1);
      if (r > M[j * W + i]) M[j * W + i] = r;
    });
    for (let q = 0; q < 6; q++) {
      const B = M.slice();
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          if (B[j * W + i]) continue;
          let s = 0,
            c = 0;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const v = B[clamp(j + b, 0, H - 1) * W + ((i + a + W) % W)];
            if (v) {
              s += v;
              c++;
            }
          }
          if (c) M[j * W + i] = s / c;
        }
    }
  }
  R(x, y, z) {
    const W = 40,
      H = 24,
      r = Math.hypot(x, y, z) || 1,
      f = ((Math.atan2(z, y) / Math.PI + 1) / 2) * W,
      g = clamp((Math.asin(x / r) / Math.PI + 0.5) * (H - 1), 0, H - 1.001),
      i = Math.floor(f),
      j = g | 0,
      u = f - i,
      w = g - j,
      a = i % W,
      b = (i + 1) % W,
      M = this.M;
    return lerp(lerp(M[j * W + a], M[j * W + b], u), lerp(M[(j + 1) * W + a], M[(j + 1) * W + b], u), w);
  }
}

// ---------- причёски ----------
// top 1 на макушке, 0 на висках и затылке
const top = h => ss(14.6, 18.2, h.x + (h.y < -4 ? (h.y + 4) * 0.12 : 0)),
  // плавный переход от выбритого низа к верху: от x0 до x1 по высоте
  fade = (h, x0, x1) => ss(x0, x1, h.x + (h.y < -2 ? 0.6 : 0)),
  down = (h, k = 0.35) => [-1, -k, 0.12 * h.s],
  mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// L длина, см; F куда растёт; H насколько поднимается над кожей; D густота; P закраска кожи под волосами
// G сколько направляющих; K отрезков; curl [радиус, витков на см]; clump собранность; jit непослушность
const st = o => ({
  D: () => 1,
  P: () => 1,
  G: 420,
  K: 7,
  stick: 0.6,
  turn: 0.55,
  lift: 0.35,
  clump: 0.35,
  jit: 0.12,
  fz: 0.15,
  n: 1,
  hl: 0,
  rc: 0,
  sb: 0,
  w: 1,
  hull: 0.45,
  ...o,
});
const fwd = h => mix3(down(h, -0.1), [0.05, 1, 0.12 * h.s], top(h)),
  bck = h => mix3(down(h, 0.75), [0, -1, 0.05 * h.s], ss(12.5, 17, h.x));
export const STY = [
  null,
  // 1 под машинку
  st({ dir: 1, L: h => 0.42 + 0.12 * top(h), F: h => mix3(down(h), [-0.1, 1, 0.1 * h.s], top(h)), H: () => 0.2, n: 1.25, lift: 0.75, P: h => 0.9 * lerp(0.82, 1, top(h)), hull: 0.3, jit: 0.25 }),
  // 2 короткая
  st({ L: h => lerp(1.1, 2.5, top(h)) * lerp(0.7, 1, fade(h, 3, 12)), F: fwd, H: h => lerp(0.35, 1.05, top(h)), lift: 0.55, clump: 0.42 }),
  // 3 выбритые виски
  st({ L: h => lerp(0.12, 1, fade(h, 7, 14.5)) * lerp(0.7, 2.6, top(h)), F: h => mix3(down(h), [0.1, 1, 0.35], top(h)), H: h => lerp(0.15, 1.15, top(h)), lift: 0.6, P: h => lerp(0.34, 1, fade(h, 5, 14)), clump: 0.4 }),
  // 4 чёлка вперёд
  st({ L: h => lerp(2, 6, top(h)), F: h => mix3(down(h, -0.2), [-0.12, 1, 0.18 * h.s + 0.1], top(h)), H: h => lerp(0.6, 1.7, top(h)), G: 460, K: 9, stick: 0.5, clump: 0.6, jit: 0.2 }),
  // 5 на пробор
  st({
    L: h => lerp(2.4, 8, top(h)),
    F: h => mix3(down(h, 0.5), h.z > 2.7 ? [-0.55, -0.25, 1] : [0, 0.32 - ss(4, -4, h.y) * 0.9, -1], ss(13.5, 16.5, h.x)),
    H: h => lerp(0.55, h.z > 2.7 ? 0.7 : 1.7, top(h)),
    G: 520,
    K: 10,
    stick: 0.82,
    turn: 0.65,
    clump: 0.5,
    lift: 0.5,
  }),
  // 6 зачёс назад
  st({ L: h => lerp(2.6, 9, top(h)), F: bck, H: h => lerp(0.45, 1.25, top(h)), G: 520, K: 10, clump: 0.5, lift: 0.4, stick: 0.85, turn: 0.7, rc: 0.4 }),
  // 7 ёжик
  st({ L: h => lerp(0.3, 1, fade(h, 6, 14)) * lerp(0.9, 2.4, top(h)), F: h => mix3(down(h), [1, 0.45, 0.1 * h.s], top(h)), H: h => lerp(0.3, 2, top(h)), stick: 0.15, turn: 0.2, lift: 0.95, clump: 0.6, P: h => lerp(0.5, 1, fade(h, 5, 13)) }),
  // 8 кудри сверху
  st({ L: h => lerp(1.4, 6.5, top(h)), F: h => mix3(down(h), [0.15, 0.7, 0.35 * h.s], top(h)), H: h => lerp(0.5, 2.6, top(h)), curl: h => [0.62 * ss(2, 5, h.L), 0.36], G: 330, K: 14, clump: 0.62, jit: 0.3, stick: 0.55, fz: 0.4 }),
  // 9 длинные кудри
  st({ L: h => lerp(11, 15, top(h)), F: h => mix3([-1, -0.25, 0.25 * h.s], [0.1, -0.1, 1 * h.s], ss(15, 19, h.x)), H: h => lerp(1.6, 2.4, top(h)), curl: () => [0.75, 0.27], G: 330, K: 20, stick: 0.3, clump: 0.62, jit: 0.4, fz: 0.4, behind: 1 }),
  // 10 афро
  st({ dir: 0, L: h => lerp(2.5, 3.5, top(h)) * ss(-0.8, 3, h.e), F: h => [h.nx, h.ny, h.nz], H: h => 9, stick: 0, turn: 0.9, lift: 1, G: 600, K: 13, clump: 0.3, jit: 0.5, fz: 0.5, hull: 1.9, n: 1.7, coil: [0.34, 1.1] }),
  // 11 дреды
  st({ rope: 1, r: 0.42, L: h => lerp(11, 17, ss(8, 19, h.x)), F: h => mix3([-1, -0.2, 0.2 * h.s], [0, -0.25, 1 * h.s], ss(15.5, 20, h.x)), H: h => lerp(0.8, 2, top(h)), G: 112, K: 14, stick: 0.35, lift: 0.7, behind: 1, P: () => 0.93, n: 1.4 }),
  // 12 косички по голове
  st({ rows: 11, r: 0.62, tail: 3, P: () => 0.55, n: 1.3 }),
  // 13 до плеч
  st({ L: h => lerp(15, 23, ss(6, 19, h.x)), F: h => mix3([-1, -0.25, 0.1 * h.s], [0, -0.15, 1 * h.s], ss(16.5, 20, h.x)), H: h => lerp(0.8, 0.9, top(h)), G: 520, K: 18, stick: 0.62, turn: 0.72, clump: 0.55, lift: 0.3, behind: 1, wave: [0.35, 0.16] }),
  // 14 пучок
  st({ bun: 1, L: h => 16, F: h => [17.5 - h.x, -9.6 - h.y, -h.z], H: h => 0.55, G: 420, K: 14, stick: 0.9, turn: 0.9, lift: 0.1, clump: 0.35, jit: 0.06, hull: 0.3, P: () => 1 }),
  // 15 залысины
  st({ L: h => lerp(0.9, 1.6, top(h)), F: fwd, H: h => lerp(0.3, 0.6, top(h)), rc: 3.4, hl: 1.1, D: h => lerp(1, 0.42, top(h)), P: h => lerp(0.95, 0.42, top(h)), lift: 0.4, hull: 0.2 }),
  // 16 короткие кудри, выбритые виски
  st({ L: h => lerp(0.12, 1, fade(h, 8.5, 14.8)) * lerp(0.7, 4.6, top(h)), F: h => mix3(down(h), [0.5, 0.6, 0.3 * h.s], top(h)), H: h => lerp(0.15, 2.3, top(h)), curl: h => [0.42 * ss(1.4, 3.6, h.L), 0.62], G: 420, K: 15, clump: 0.66, jit: 0.35, stick: 0.5, fz: 0.5, P: h => lerp(0.22, 1, fade(h, 7, 14.4)) }),
  // 17 волна назад
  st({ L: h => lerp(1.6, 10, top(h)) * lerp(0.6, 1, fade(h, 5, 12)), F: h => mix3(down(h, 0.6), [h.y > 5 ? 0.7 : 0, -1, 0.3], ss(13.8, 17, h.x)), H: h => lerp(0.4, 1.7 + 1.3 * ss(3, 8.5, h.y), top(h)), G: 460, K: 12, stick: 0.5, lift: 0.95, turn: 0.42, clump: 0.6, wave: [0.32, 0.2] }),
  // 18 рваная чёлка
  st({ L: (h, r) => lerp(2.8, 7.4, top(h)) * (0.62 + 0.5 * r), F: h => mix3(down(h, -0.15), [-0.2, 1, 0.12 * h.s - 0.12], top(h)), H: h => lerp(0.8, 1.9, top(h)), G: 300, K: 10, stick: 0.42, clump: 0.8, jit: 0.3 }),
  // 19 короткий ирокез
  st({ L: h => lerp(0.35, 3.4, ss(3.9, 2.4, Math.abs(h.z)) * ss(13, 16.5, h.x)) * lerp(0.4, 1, fade(h, 7, 14)), F: h => [1, 0.35, -h.z * 0.14], H: h => lerp(0.2, 3.2, ss(3.9, 2.4, Math.abs(h.z))), stick: 0.1, turn: 0.25, lift: 0.95, clump: 0.62, P: h => lerp(lerp(0.3, 0.62, fade(h, 6, 13)), 1, ss(3.9, 2.8, Math.abs(h.z)) * ss(12, 15, h.x)) }),
  // 20 тонкие косички назад
  st({ rows: 17, r: 0.42, tail: 9, P: () => 0.5, n: 1.5 }),
  // 21 длинные под ободок
  st({ band: 1, L: h => lerp(12, 21, ss(6, 19, h.x)), F: h => mix3([-1, -0.55, 0.05 * h.s], [0, -1, 0.35 * h.s], ss(13, 17, h.x)), H: h => lerp(0.8, 1.15, top(h)), G: 520, K: 16, stick: 0.5, clump: 0.5, lift: 0.3, behind: 1, wave: [0.3, 0.17], rc: 0.3 }),
  // 22 короткие твисты
  st({ rope: 2, r: 0.34, L: h => lerp(0.4, 1, fade(h, 7, 13)) * lerp(1.6, 4.8, top(h)), F: h => mix3([-0.4, 0.1, 0.8 * h.s], [0.5, 0.35, 0.5 * h.s], top(h)), H: h => lerp(0.8, 3, top(h)), G: 150, K: 9, stick: 0.12, lift: 0.95, turn: 0.3, P: h => lerp(0.5, 0.85, fade(h, 6, 13)), n: 1.2 }),
];
const info = (S, h, E) => {
  h.e = look(E, h.a, h.v);
  return h;
};
export const edgeOf = (S, ob) => edge(S.hl + (ob.hl || 0), S.rc + (ob.rc || 0), S.sb);

// ---------- направляющая прядь ----------
const O = new Float32Array(3);
function walk(sf, h, S, L, q, K, R) {
  const P = new Float32Array(K * 3),
    seg = L / (K - 1),
    F0 = S.F(h),
    c = Math.hypot(...F0) || 1;
  let x = h.x,
    y = h.y,
    z = h.z,
    dx,
    dy,
    dz;
  const nd = F0[0] * h.nx + F0[1] * h.ny + F0[2] * h.nz,
    k = 1 - S.lift,
    H = S.H(h) * (0.35 + 0.65 * q),
    kk = {};
  dx = h.nx * S.lift + ((F0[0] - nd * h.nx) / c) * k;
  dy = h.ny * S.lift + ((F0[1] - nd * h.ny) / c) * k;
  dz = h.nz * S.lift + ((F0[2] - nd * h.nz) / c) * k;
  let l = Math.hypot(dx, dy, dz) || 1;
  dx /= l;
  dy /= l;
  dz /= l;
  const w1 = (R() - 0.5) * S.jit * 1.6,
    w2 = (R() - 0.5) * S.jit * 1.6;
  for (let i = 0; i < K; i++) {
    P[i * 3] = x;
    P[i * 3 + 1] = y;
    P[i * 3 + 2] = z;
    if (i === K - 1) break;
    x += dx * seg;
    y += dy * seg;
    z += dz * seg;
    const X = x - CX,
      Y = y - CY,
      r = Math.hypot(X, Y, z),
      rs = sf.R(X, Y, z),
      t = (i + 1) / (K - 1),
      hh = H * ss(0, 0.3, t) + 0.14;
    let r2 = r;
    // ниже ушей длинные волосы висят свободно
    const free = x < 6 ? ss(6, 2, x) : 0,
      sk = S.stick * (1 - free);
    if (r < rs + hh * 0.6 && !(free > 0.5 && y < 0)) r2 = rs + hh * 0.6;
    r2 = lerp(r2, Math.min(r2, rs + hh), sk);
    if (r2 !== r) {
      x = CX + (X * r2) / r;
      y = CY + (Y * r2) / r;
      z *= r2 / r;
    }
    // сзади ворот и шея: не проваливаться и не лезть на лицо
    if (S.behind && x < 13) {
      const lim = lerp(-1.5, 2.2, ss(4, 12, x));
      if (y > lim) y = lerp(y, lim, 0.5);
      if (Math.abs(z) < 7.2 && y > -4) z = lerp(z, 7.4 * h.s, 0.3);
      if (x < 0) {
        const m = Math.hypot(y + 1, z);
        if (m < 7.4) {
          y = -1 + ((y + 1) * 7.4) / m;
          z = (z * 7.4) / m;
        }
      }
    }
    kk.x = x;
    kk.y = y;
    kk.z = z;
    kk.s = h.s;
    kk.nx = X / r;
    kk.ny = Y / r;
    kk.nz = z / r;
    kk.L = L;
    const F = S.F(kk),
      m = Math.hypot(...F) || 1,
      a = S.turn;
    let fx = F[0] / m,
      fy = F[1] / m + w1,
      fz = F[2] / m + w2;
    const g = (fx * kk.nx + fy * kk.ny + fz * kk.nz) * sk;
    fx -= g * kk.nx;
    fy -= g * kk.ny;
    fz -= g * kk.nz;
    dx = dx * (1 - a) + fx * a;
    dy = dy * (1 - a) + fy * a;
    dz = dz * (1 - a) + fz * a;
    if (S.grav) dx -= S.grav * t;
    l = Math.hypot(dx, dy, dz) || 1;
    dx /= l;
    dy /= l;
    dz /= l;
  }
  return P;
}
// две оси поперёк пряди в каждой её точке
function frame(P, i, K, o) {
  const a = Math.max(0, i - 1) * 3,
    b = Math.min(K - 1, i + 1) * 3;
  let tx = P[b] - P[a],
    ty = P[b + 1] - P[a + 1],
    tz = P[b + 2] - P[a + 2],
    l = Math.hypot(tx, ty, tz) || 1;
  tx /= l;
  ty /= l;
  tz /= l;
  let ux = P[i * 3] - CX,
    uy = P[i * 3 + 1] - CY,
    uz = P[i * 3 + 2];
  const d = ux * tx + uy * ty + uz * tz;
  ux -= d * tx;
  uy -= d * ty;
  uz -= d * tz;
  l = Math.hypot(ux, uy, uz) || 1;
  o[0] = ux / l;
  o[1] = uy / l;
  o[2] = uz / l;
  o[3] = ty * o[2] - tz * o[1];
  o[4] = tz * o[0] - tx * o[2];
  o[5] = tx * o[1] - ty * o[0];
}

// ---------- сборка лент ----------
class Out {
  constructor() {
    this.p = [];
    this.n = 0;
    this.m = 0;
  }
  // P точки, K сколько, w толщина см, r случайность 0..1, N(i) нормаль в O, ao0 темнота у корня
  add(P, K, w, r, nor, ao0, ao1) {
    this.p.push([P, K, w, r, nor, ao0, ao1]);
    this.n += K * 2;
    this.m += (K - 1) * 6;
  }
  geo() {
    const n = this.n,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      tan = new Float32Array(n * 3),
      s = new Float32Array(n * 4),
      ix = new Uint32Array(this.m);
    let v = 0,
      q = 0;
    for (const [P, K, w, r, N, a0, a1] of this.p) {
      for (let i = 0; i < K; i++) {
        const a = Math.max(0, i - 1) * 3,
          b = Math.min(K - 1, i + 1) * 3,
          t = i / (K - 1),
          k = i * 3;
        for (let e = -1; e < 2; e += 2) {
          pos[v * 3] = P[k];
          pos[v * 3 + 1] = P[k + 1];
          pos[v * 3 + 2] = P[k + 2];
          nor[v * 3] = N[k];
          nor[v * 3 + 1] = N[k + 1];
          nor[v * 3 + 2] = N[k + 2];
          tan[v * 3] = P[b] - P[a];
          tan[v * 3 + 1] = P[b + 1] - P[a + 1];
          tan[v * 3 + 2] = P[b + 2] - P[a + 2];
          s[v * 4] = e * w * (t < 0.55 ? 1 : 1 - 0.85 * ((t - 0.55) / 0.45));
          s[v * 4 + 1] = t;
          s[v * 4 + 2] = lerp(a0, a1, ss(0, 0.7, t));
          s[v * 4 + 3] = r;
          v++;
        }
        if (i < K - 1) {
          const z = v - 2;
          ix[q++] = z;
          ix[q++] = z + 1;
          ix[q++] = z + 2;
          ix[q++] = z + 2;
          ix[q++] = z + 1;
          ix[q++] = z + 3;
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('aT', new T.BufferAttribute(tan, 3));
    g.setAttribute('aS', new T.BufferAttribute(s, 4));
    g.setIndex(new T.BufferAttribute(ix, 1));
    return g;
  }
}
// нормаль пряди: наружу от головы плюс немного от середины локона, чтобы копна была объёмной
function normals(P, K, gx, gy, gz, k) {
  const N = new Float32Array(K * 3);
  for (let i = 0; i < K; i++) {
    const a = i * 3;
    let x = P[a] - CX,
      y = P[a + 1] - CY,
      z = P[a + 2],
      l = Math.hypot(x, y, z) || 1;
    x = x / l + gx * k;
    y = y / l + gy * k;
    z = z / l + gz * k;
    l = Math.hypot(x, y, z) || 1;
    N[a] = x / l;
    N[a + 1] = y / l;
    N[a + 2] = z / l;
  }
  return N;
}

// ---------- причёска целиком ----------
// o: { n волосков, w толщина см, seg множитель отрезков }
export function groom(sf, ob, o) {
  const S = STY[ob.hs];
  if (!S) return null;
  const R = rng(ob.seed || 7),
    E = edgeOf(S, ob),
    out = new Out(),
    LK = ob.ln || 1,
    W = o.w * S.w;
  if (S.rows) return rows(sf, S, ob, o, R, E, out);
  if (S.dir) {
    // короткие прямые волоски без направляющих
    sf.scatter(o.n * S.n * 1.9, R, h => {
      if (h.v > 0.5) return;
      info(S, h, E);
      const d = ss(-0.45, 0.9, h.e + NZ(h.x * 1.7, h.y * 1.7, h.z * 1.7) * 0.4) * S.D(h);
      if (R() > d) return;
      stub(out, h, S.F(h), S.L(h) * LK * lerp(0.4, 1, ss(-0.4, 1.4, h.e)) * (0.75 + 0.5 * R()), S.lift, S.jit, W, R, 0.55);
    });
    return out;
  }
  const GG = [],
    kids = [],
    all = [];
  let ng = Math.round(S.G * (o.g || 1));
  // корни
  sf.scatter(Math.round(o.n * S.n * 1.75), R, h => {
    if (h.v > 0.5) return;
    info(S, h, E);
    const d = ss(-0.35, 0.8, h.e + NZ(h.x * 1.6, h.y * 1.6, h.z * 1.6) * 0.45) * S.D(h);
    if (R() > d) return;
    all.push({ ...h, r: R() });
  });
  if (!all.length) return out;
  // равномерно: направляющие берём из клеток, чтобы не толпились
  if (S.rope) {
    const min = Math.sqrt(430 / ng) * 0.82,
      sh = all.slice().sort((a, b) => a.r - b.r);
    for (const h of sh) {
      if (h.e < 0.35) continue;
      if (GG.every(g => Math.hypot(g.h.x - h.x, g.h.y - h.y, g.h.z - h.z) > min)) GG.push({ h });
      if (GG.length >= ng * 1.15) break;
    }
  } else {
    const st_ = all.length / ng;
    for (let i = 0; i < ng; i++) {
      const h = all[Math.floor((i + R()) * st_)];
      if (h) GG.push({ h });
    }
  }
  const K = Math.max(3, Math.round(S.K * (o.seg || 1)));
  for (const g of GG) {
    const h = g.h,
      q = R();
    h.L = 9;
    let L = S.L(h, R()) * LK * (0.86 + 0.28 * R());
    h.L = L;
    g.L = L;
    g.q = q;
    g.c = R();
    g.f = R() * 6.283;
    const P = (g.P = walk(sf, h, S, L, q, K, R)),
      C = S.curl ? S.curl(h) : null;
    g.fr = new Float32Array(K * 6);
    for (let i = 0; i < K; i++) frame(P, i, K, g.fr.subarray(i * 6, i * 6 + 6));
    if (C && C[0] > 0.02) {
      const B = P.slice(),
        cr = C[0] * (0.75 + 0.5 * R()),
        cf = C[1] * 6.283 * (0.8 + 0.4 * R()) * (R() < 0.5 ? -1 : 1);
      for (let i = 0; i < K; i++) {
        const t = i / (K - 1),
          a = g.f + cf * t * L,
          r = cr * ss(0, 0.3, t),
          c = Math.cos(a) * r,
          s = Math.sin(a) * r,
          f = i * 6;
        for (let k = 0; k < 3; k++) P[i * 3 + k] = B[i * 3 + k] + g.fr[f + k] * (c + r * 0.6) + g.fr[f + 3 + k] * s;
      }
    }
    if (S.wave) {
      const [am, fr] = S.wave;
      for (let i = 1; i < K; i++) {
        const t = i / (K - 1),
          s = Math.sin(g.h.x * 0.5 + g.h.z * 0.3 + fr * 6.283 * t * L + g.c) * am * ss(0.1, 0.5, t),
          f = i * 6;
        for (let k = 0; k < 3; k++) P[i * 3 + k] += g.fr[f + 3 + k] * s;
      }
    }
  }
  if (S.rope) return ropes(sf, S, GG, all, K, o, R, out);
  // каждому корню ближайшая направляющая: ячейки 2 см
  const cell = new Map(),
    key = (x, y, z) => (Math.floor(x / 2) + 50) * 10000 + (Math.floor(y / 2) + 50) * 100 + Math.floor(z / 2) + 50;
  for (const g of GG) {
    const k = key(g.h.x, g.h.y, g.h.z);
    cell.has(k) ? cell.get(k).push(g) : cell.set(k, [g]);
  }
  for (const h of all) {
    let b = null,
      bd = 1e9;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (let k = -1; k < 2; k++)
          for (const g of cell.get(key(h.x + i * 2, h.y + j * 2, h.z + k * 2)) || []) {
            const d = (g.h.x - h.x) ** 2 + (g.h.y - h.y) ** 2 + (g.h.z - h.z) ** 2;
            if (d < bd) {
              bd = d;
              b = g;
            }
          }
    if (!b) continue;
    h.L = 9;
    const r = R(),
      Li = S.L(h, b.c) * LK,
      k = clamp((Li / b.L) * (0.72 + 0.36 * r) * lerp(0.3, 1, ss(-0.4, 1.1, h.e)), 0.02, 1.25);
    if (Li < 0.8) {
      stub(out, h, S.F(h), Math.max(0.1, Li * (0.75 + 0.5 * r)), S.lift, 0.25, W, R, 0.6);
      continue;
    }
    const P = new Float32Array(K * 3),
      G = b.P,
      f = R() * 6.283,
      jt = S.jit * (0.5 + R()) * 0.5,
      sp = Math.sqrt(R()) * 0.32 * (S.curl ? 0.8 : 1),
      cl = S.clump * (0.7 + 0.5 * R()),
      ca = Math.cos(f),
      sa = Math.sin(f),
      q2 = 1 + R() * 2;
    for (let i = 0; i < K; i++) {
      const t = i / (K - 1),
        // укороченный волосок идёт по той же направляющей, но кончается раньше
        gi = Math.min(K - 1.0001, t * k * (K - 1)),
        a = Math.floor(gi),
        u = gi - a,
        c = cl * ss(0, 0.6, t * Math.min(1, k)),
        A = a * 3,
        fr = a * 6;
      const fl = S.jit * S.fz * Math.sin(f + q2 * 5 * t) * t,
        q = sp * ss(0, 0.4, t) * (1 - 0.55 * t * cl);
      for (let e = 0; e < 3; e++) {
        const g = lerp(G[A + e], G[A + 3 + e], u),
          own = e === 0 ? h.x - b.h.x : e === 1 ? h.y - b.h.y : h.z - b.h.z;
        P[i * 3 + e] = g + own * (1 - c) + b.fr[fr + e] * (ca * q + jt * t + fl) + b.fr[fr + 3 + e] * (sa * q + fl);
      }
      if (S.coil) {
        const am = S.coil[0],
          w = S.coil[1] * 6.283 * t * Li * k;
        P[i * 3] += Math.sin(w + f) * am * t + NZ(h.x + t * 3, h.y, h.z) * t * 0.7;
        P[i * 3 + 1] += Math.cos(w + f) * am * t + NZ(h.x, h.y + t * 3, h.z + 9) * t * 0.7;
        P[i * 3 + 2] += Math.sin(w * 0.7 + f * 2) * am * t + NZ(h.x + 5, h.y, h.z + t * 3) * t * 0.7;
      }
    }
    const nk = S.curl ? 0.9 : 0.5,
      F = b.fr,
      m = Math.min(K - 1, 2) * 6,
      N = normals(P, K, F[m] * ca + F[m + 3] * sa, F[m + 1] * ca + F[m + 4] * sa, F[m + 2] * ca + F[m + 5] * sa, nk),
      dp = S.curl ? 0.62 + 0.38 * ss(-0.32, 0.25, ca * sp) : 0.8 + 0.2 * b.q;
    const ed = ss(0.1, 2, h.e);
    out.add(P, K, W * (0.7 + 0.6 * R()) * lerp(0.6, 1, ed), clamp(b.c * 0.55 + r * 0.45, 0, 1), N, lerp(0.95, 0.42, ed) * dp, dp);
  }
  if (S.bun) bun(sf, ob, o, R, out);
  if (S.band) out.band = band(sf);
  return out;
}
function stub(out, h, F, L, lift, jit, w, R, ao) {
  const l = Math.hypot(F[0], F[1], F[2]) || 1,
    d = (F[0] * h.nx + F[1] * h.ny + F[2] * h.nz) / l,
    K = 3,
    P = new Float32Array(K * 3),
    N = new Float32Array(K * 3),
    j = () => (R() - 0.5) * jit * 2,
    a = 1 - lift,
    x = h.nx * lift + (F[0] / l - d * h.nx) * a + j(),
    y = h.ny * lift + (F[1] / l - d * h.ny) * a + j(),
    z = h.nz * lift + (F[2] / l - d * h.nz) * a + j(),
    m = L / (Math.hypot(x, y, z) || 1);
  for (let i = 0; i < K; i++) {
    const t = i / (K - 1),
      b = t * t * 0.35 * a * L;
    P[i * 3] = h.x + x * m * t + (F[0] / l) * b;
    P[i * 3 + 1] = h.y + y * m * t + (F[1] / l) * b;
    P[i * 3 + 2] = h.z + z * m * t + (F[2] / l) * b;
    N[i * 3] = h.nx;
    N[i * 3 + 1] = h.ny;
    N[i * 3 + 2] = h.nz;
  }
  out.add(P, K, w * (0.7 + 0.6 * R()), R(), N, ao, 1);
}
// жгуты: дреды и твисты
function ropes(sf, S, GG, all, K0, o, R, out) {
  const n = Math.max(10, Math.round((o.n * S.n * 0.5) / GG.length)),
    K = K0;
  for (const g of GG) {
    const c = R(),
      rr = S.r * (0.8 + 0.45 * R());
    for (let j = 0; j < n; j++) {
      const P = new Float32Array(K * 3),
        N = new Float32Array(K * 3),
        ply = j % 2,
        f = R() * 6.283,
        rad = S.rope === 2 ? 0.55 : 1,
        r0 = rr * rad * (0.86 + 0.2 * R()),
        tw = 6.283 * (S.rope === 2 ? 0.75 : 0.16) * g.L,
        fz = R() < 0.12 ? 0.25 : 0.05,
        e1 = 0.9 + R() * 0.12;
      for (let i = 0; i < K; i++) {
        const t = (i / (K - 1)) * e1,
          gi = Math.min(K - 1.0001, t * (K - 1)),
          a = gi | 0,
          u = gi - a,
          F = a * 6,
          an = f + tw * t,
          q = r0 * (0.6 + 0.4 * ss(0, 0.12, t)) * (1 - 0.65 * ss(0.82, 1, t)) * (1 + 0.13 * Math.sin(t * g.L * 3.1 + c * 9)) + fz * Math.sin(f * 7 + t * 9) * t,
          pa = tw * t + ply * Math.PI,
          pr = S.rope === 2 ? rr * 0.5 : 0,
          ca = Math.cos(an) * q + Math.cos(pa) * pr,
          sa = Math.sin(an) * q + Math.sin(pa) * pr;
        for (let e = 0; e < 3; e++) {
          P[i * 3 + e] = lerp(g.P[a * 3 + e], g.P[a * 3 + 3 + e], u) + g.fr[F + e] * ca + g.fr[F + 3 + e] * sa;
          N[i * 3 + e] = g.fr[F + e] * Math.cos(an) + g.fr[F + 3 + e] * Math.sin(an);
        }
      }
      out.add(P, K, o.w * 1.7, clamp(c * 0.6 + R() * 0.4, 0, 1), N, 0.45, 0.72 + 0.28 * ss(-0.6, 0.6, Math.sin(f)));
    }
  }
  // корни вокруг жгутов
  for (let i = 0; i < all.length; i += 3) stub(out, all[i], S.F(all[i]), 0.35, 0.3, 0.3, o.w, R, 0.55);
  return out;
}
// косички вдоль головы: ряды от линии роста к шее, потом хвостики
function rows(sf, S, ob, o, R, E, out) {
  const M = S.rows,
    q = {},
    LN = [];
  for (let i = 0; i < M; i++) {
    const k = (i - (M - 1) / 2) / ((M - 1) / 2),
      // ряд это дуга: плоскость через ось от лба к шее, наклонённая вбок
      an = k * 1.5,
      pts = [];
    for (let j = 0; j < 60; j++) {
      const t = lerp(-0.25, Math.PI * 0.93, j / 59),
        // над головой: вперёд, вверх, назад
        fy = Math.cos(t),
        ux = Math.sin(t),
        zz = Math.sin(an) * (0.35 + 0.65 * ux) ,
        xx = ux * Math.cos(an) + (t > Math.PI / 2 ? -0.5 * (t - Math.PI / 2) * (1 - Math.abs(k) * 0.3) : 0) + 0.12,
        l = Math.hypot(xx, fy, zz),
        r = sf.R(xx / l, fy / l, zz / l) + S.r * 0.42;
      pts.push([CX + (xx / l) * r, CY + (fy / l) * r, (zz / l) * r]);
    }
    LN.push(pts);
  }
  // где на развёртке линия: ближайший корень говорит, внутри ли причёски
  const near = [];
  sf.scatter(3000, R, h => h.v < 0.5 && near.push([h.x, h.y, h.z, look(E, h.a, h.v)]));
  const inside = p => {
    let b = 1e9,
      e = -1;
    for (const n of near) {
      const d = (n[0] - p[0]) ** 2 + (n[1] - p[1]) ** 2 + (n[2] - p[2]) ** 2;
      if (d < b) {
        b = d;
        e = n[3];
      }
    }
    return e;
  };
  void q;
  const nn = Math.round((o.n * S.n * 0.62) / M);
  out.rows = [];
  LN.forEach((L, ri) => {
    const ins = L.map(inside),
      a = ins.findIndex(e => e > 0.1);
    if (a < 0) return;
    let b = a;
    while (b < L.length - 1 && ins[b + 1] > 0.05) b++;
    const P = L.slice(Math.max(0, a), b + 1),
      e = P[P.length - 1],
      n0 = P.length;
    out.rows.push(P.map(p => p.slice()));
    // хвост
    const tl = S.tail * (ob.ln || 1) * (0.85 + 0.3 * R());
    let d = [-1, -0.25, (R() - 0.5) * 0.3];
    for (let j = 1; j <= 8; j++) {
      const s = tl / 8;
      P.push([e[0] + d[0] * s * j, e[1] + d[1] * s * j - 0.5 * ss(0, 3, j), e[2] + d[2] * s * j]);
    }
    let len = 0;
    const cum = [0];
    for (let i = 1; i < P.length; i++) cum.push((len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])));
    const pitch = S.r * 4.4,
      K = Math.max(10, Math.round(len / (pitch / 5) / (o.w > 0.07 ? 1.8 : 1))),
      flat = new Float32Array(K * 3),
      fr = new Float32Array(K * 6);
    for (let i = 0; i < K; i++) {
      const s = (i / (K - 1)) * len;
      let j = 0;
      while (j < P.length - 2 && cum[j + 1] < s) j++;
      const u = clamp((s - cum[j]) / (cum[j + 1] - cum[j] || 1), 0, 1);
      for (let e = 0; e < 3; e++) flat[i * 3 + e] = lerp(P[j][e], P[j + 1][e], u);
    }
    for (let i = 0; i < K; i++) frame(flat, i, K, fr.subarray(i * 6, i * 6 + 6));
    const c = R();
    for (let j = 0; j < nn; j++) {
      const ply = j % 3,
        f = R() * 6.283,
        q = 0.52 * Math.sqrt(0.35 + 0.65 * R()),
        A = new Float32Array(K * 3),
        N = new Float32Array(K * 3);
      for (let i = 0; i < K; i++) {
        const s = (i / (K - 1)) * len,
          th = (s / pitch) * 6.283 + (ply * 6.283) / 3,
          tp = S.r * (0.55 + 0.45 * ss(0, 1.6, s)) * (1 - 0.5 * ss(len - 2.5, len, s)),
          sx = Math.sin(th) * 0.62 + Math.cos(f) * q,
          sy = Math.sin(2 * th) * 0.26 + Math.sin(f) * q * 0.8,
          F = i * 6;
        let nl = 0;
        for (let e = 0; e < 3; e++) {
          A[i * 3 + e] = flat[i * 3 + e] + (fr[F + 3 + e] * sx + fr[F + e] * sy) * tp;
          const v = fr[F + 3 + e] * (Math.sin(th) * 0.3 + Math.cos(f)) + fr[F + e] * (0.55 + Math.sin(f));
          N[i * 3 + e] = v;
          nl += v * v;
        }
        nl = Math.sqrt(nl) || 1;
        for (let e = 0; e < 3; e++) N[i * 3 + e] /= nl;
      }
      const lit = 0.42 + 0.58 * ss(-0.5, 0.6, Math.sin(f));
      out.add(A, K, o.w * 1.35, clamp(c * 0.4 + R() * 0.6, 0, 1), N, lit, lit);
    }
    void n0;
    void ri;
  });
  // пробивающиеся волоски между рядами
  sf.scatter(o.n * 0.5, R, h => {
    if (h.v > 0.5) return;
    info(S, h, E);
    if (R() > ss(-0.3, 0.7, h.e + NZ(h.x * 2, h.y * 2, h.z * 2) * 0.3) * 0.75) return;
    stub(out, h, [0.1, -1, 0], 0.28, 0.15, 0.3, o.w * 0.8, R, 0.6);
  });
  return out;
}
function bun(sf, ob, o, R, out) {
  const cx = 18.2,
    cy = -10.8,
    n = Math.round(o.n * 0.16),
    K = Math.max(6, Math.round(12 * (o.seg || 1)));
  for (let j = 0; j < n; j++) {
    const P = new Float32Array(K * 3),
      N = new Float32Array(K * 3),
      b = Math.acos(1 - 2 * R()),
      f = R() * 6.283,
      r = 2.5 * (0.9 + 0.16 * R()),
      l = 2 + R() * 2.4,
      til = (R() - 0.5) * 0.7;
    for (let i = 0; i < K; i++) {
      const t = i / (K - 1),
        a = f + l * t,
        q = b + til * Math.sin(t * 3) + 0.12 * Math.sin(a * 3),
        y = Math.cos(q),
        s = Math.sin(q),
        nx = Math.cos(a) * s * 0.9 + y * 0.42,
        nz = Math.sin(a) * s,
        ny = -y * 0.9 + Math.cos(a) * s * 0.42;
      N[i * 3] = nx;
      N[i * 3 + 1] = ny;
      N[i * 3 + 2] = nz;
      P[i * 3] = cx + nx * r;
      P[i * 3 + 1] = cy + ny * r * 0.85;
      P[i * 3 + 2] = nz * r;
    }
    const c = R();
    out.add(P, K, o.w, c, N, 0.5 + 0.5 * Math.abs(Math.sin(b * 5 + f)), 0.95);
  }
}
// ободок: узкая лента по голове за ушами
function band(sf) {
  const p = [],
    n = [],
    ix = [],
    M = 48;
  for (let i = 0; i <= M; i++) {
    const t = lerp(-0.12, Math.PI + 0.12, i / M),
      z = Math.cos(t),
      x = Math.sin(t),
      l = Math.hypot(x, 0.2 * x + 0.02, z),
      d = [x / l, (0.2 * x + 0.02) / l, z / l],
      r = sf.R(...d) + 1.0 * ss(-0.1, 0.5, x) + 0.55;
    for (const e of [-1, 1]) {
      p.push(CX + d[0] * r - e * 0.14, CY + d[1] * r + e * 0.6, d[2] * r);
      n.push(...d);
    }
    if (i < M) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
}

// ---------- борода ----------
// 0 нет, 1 щетина, 2 усы, 3 эспаньолка, 4 короткая, 5 густая, 6 неровная щетина, 7 длинная
const BD = [
  null,
  { L: 0.1, n: 2.4, p: 0.5, f: 'full', w: 0.5 },
  { L: 0.8, n: 0.3, p: 0.8, f: 'mus' },
  { L: 0.75, n: 0.45, p: 0.8, f: 'goat' },
  { L: 0.24, n: 2, p: 0.68, f: 'full', w: 0.62 },
  { L: 0.8, n: 1.5, p: 0.94, f: 'full', w: 0.85 },
  { L: 0.13, n: 2.2, p: 0.44, f: 'full', z: 1, w: 0.52 },
  { L: 3, n: 1.6, p: 1, f: 'full' },
];
export function beardAt(bd, a, v, h, seed = 0) {
  const B = BD[bd];
  if (!B) return 0;
  const sb = bd === 2 || bd === 3 ? 0.7 : 1.1;
  let e = look(BRD[B.f], a, v),
    d = ss(-0.35, a < 0.07 && v < 0.4 ? 0.28 : sb, e + NZ(h.x * 1.8 + seed, h.y * 1.8, h.z * 1.8) * 0.4);
  d *= ss(-0.05, 0.16, mouth(a, v));
  // под губой по бокам волос меньше, на бакенбардах реже
  if (a > 0.012 && a < 0.05) d *= 1 - 0.55 * ss(0.012, 0, Math.abs(v - 0.432));
  if (a > 0.17 && v < 0.36) d *= lerp(0.65, 1, ss(0.29, 0.36, v));
  if (B.z) d *= ss(-0.25, 0.4, NZ(h.x * 0.8 + seed, h.y * 0.8, h.z * 0.8 + 4) + (v > 0.43 && a < 0.07 ? 0.35 : 0) + (v < 0.4 && a < 0.06 ? 0.1 : 0));
  return d * B.p;
}
export function beard(sf, ob, o) {
  const B = BD[ob.bd];
  if (!B) return null;
  const R = rng((ob.seed || 7) + 31),
    out = new Out(),
    sd = (ob.seed || 0) % 50;
  sf.scatter(o.n * B.n * 2.1, R, h => {
    if (h.v < 0.28 || h.v > 0.55 || h.a > 0.23) return;
    const d = beardAt(ob.bd, h.a, h.v, h, sd);
    if (R() > d) return;
    const mu = h.v < 0.405 && h.a < 0.07 ? 1 : 0,
      F = mu ? [-1, 0.25, h.s * lerp(0.25, 1.5, ss(0, 0.04, h.a))] : [-1, 0.42 * ss(0.12, 0, h.a), 0.12 * h.s],
      len = B.L * (mu ? Math.min(1, 0.9 / B.L) : lerp(0.55, 1, ss(0.2, 0.05, h.a))) * lerp(0.4, 1, d) * (0.65 + 0.6 * R());
    stub(out, h, F, len, mu ? 0.22 : ob.bd > 3 ? 0.42 : 0.35, 0.3, o.w * 1.05 * (B.w || 1), R, 0.75);
  });
  return out;
}

// ---------- брови и ресницы ----------
// место на брови: t 0 у переносицы, 1 у виска; q поперёк -1..1
export function browAt(ob, t, q) {
  const f = ob.f || {},
    th = 0.0075 * (1 + 0.42 * (f.br || 0)) * (t < 0.12 ? 0.75 + 2 * t : 1) * (1 - 0.72 * ss(0.55, 1, t)),
    a = 0.026 + 0.08 * t,
    v = 0.2525 - (0.0098 + 0.004 * (f.ba || 0)) * Math.sin(Math.min(1, t / 0.62) * 1.5708) + (0.026 - 0.016 * (f.ba || 0)) * Math.max(0, t - 0.56);
  return [a, v + q * th];
}
export function brows(sf, ob, o) {
  const R = rng((ob.seed || 7) + 77),
    out = new Out(),
    h = {},
    g = {};
  for (const s of [-1, 1])
    for (let i = 0; i < o.b; i++) {
      const t = Math.pow(R(), 0.86),
        q = (R() + R()) - 1,
        [a, v] = browAt(ob, t, q);
      if (!sf.at(0.5 + s * a, v, h)) continue;
      const [a2, v2] = browAt(ob, Math.min(1.12, t + 0.12), q * 0.35 - lerp(1.7, 0.1, ss(0, 0.4, t)));
      if (!sf.at(0.5 + s * a2, v2, g)) continue;
      const F = [g.x - h.x, g.y - h.y, g.z - h.z];
      stub(out, h, F, lerp(0.62, 0.8, R()) * lerp(1, 0.7, t), 0.13, 0.14, o.w, R, 0.7);
    }
  // верхние ресницы
  for (const s of [-1, 1])
    for (let i = 0; i < o.l; i++) {
      const t = R() * 2 - 1,
        a = 0.0665 + 0.03 * t,
        v = 0.2835 - 0.0125 * Math.sqrt(Math.max(0, 1 - t * t * 0.92));
      if (!sf.at(0.5 + s * a, v, h)) continue;
      const P = new Float32Array(9),
        N = new Float32Array(9),
        L = 0.55 * (0.7 + 0.5 * R()) * (1 - 0.3 * t * t),
        sd = s * (t * 0.55 + 0.1) + (R() - 0.5) * 0.2;
      for (let k = 0; k < 3; k++) {
        const u = k / 2;
        P[k * 3] = h.x - 0.05 + L * (-0.35 * u + 0.75 * u * u);
        P[k * 3 + 1] = h.y + 0.03 + L * 0.95 * u;
        P[k * 3 + 2] = h.z + L * sd * u;
        N[k * 3 + 1] = 1;
      }
      out.add(P, 3, o.w * 0.8, 0.1, N, 0.5, 0.5);
    }
  return out;
}

// ---------- материал ----------
const HV = `attribute vec3 aT;attribute vec4 aS;uniform float uPx;varying vec4 vS;varying vec3 vT;`,
  HP = `vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
vec3 tv=(modelViewMatrix*vec4(aT,0.)).xyz;tv/=max(length(tv),1e-6);
vec3 vd=projectionMatrix[2][3]==0.?vec3(0.,0.,1.):normalize(-mvPosition.xyz);
vec3 sd=cross(tv,vd);sd/=max(length(sd),.05);
float sc=length(modelViewMatrix[0].xyz),wd=abs(aS.x)*sc;
// тоньше точки экрана лента рвётся, поэтому дальше она чуть шире
float mn=uPx*(projectionMatrix[2][3]==0.?1.:-mvPosition.z);
wd=max(wd,mn);mvPosition.xyz+=sd*sign(aS.x)*wd*.5;
vS=vec4(sign(aS.x),aS.yzw);vT=tv;gl_Position=projectionMatrix*mvPosition;`;
export function hairMat(col, o = {}) {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: T.DoubleSide, envMapIntensity: 0.55 }),
    U = (m.userData.U = {
      uC: { value: new T.Color(col[0]) },
      uTip: { value: new T.Color(col[1]) },
      uV: { value: o.v ?? 0.34 },
      uG: { value: o.g ?? 0 },
      uSp: { value: o.sp ?? 1 },
      uPx: { value: 0.0001 },
    });
  m.name = 'strand';
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + HV).replace('#include <project_vertex>', HP);
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vS;varying vec3 vT;uniform vec3 uC,uTip;uniform float uV,uG,uSp;')
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
float kk(vec3 t,vec3 h,float e){float d=dot(t,h);return pow(sqrt(max(0.,1.-d*d)),e)*smoothstep(-1.,0.,d);}
void RE_Direct_Hair(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial M,inout ReflectedLight R){
 float nl=dot(N,L.direction),tl=dot(vT,L.direction),k=mix(saturate((nl+.25)/1.25),saturate(nl+.35)*sqrt(max(0.,1.-tl*tl)),.45);
 R.directDiffuse+=L.color*k*BRDF_Lambert(M.diffuseColor);
 vec3 h=normalize(L.direction+V);float sh=saturate(nl*1.6+.25)*vS.z*vS.z;
 vec3 t1=normalize(vT+N*(.12+.1*(vS.w-.5))),t2=normalize(vT-N*(.1-.12*(vS.w-.5)));
 R.directSpecular+=L.color*uSp*sh*(.030*kk(t1,h,150.)*vec3(1.)+.34*M.diffuseColor*kk(t2,h,26.));}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair`
      )
      .replace(
        '#include <color_fragment>',
        `float gr=step(1.-uG,fract(vS.w*37.7+.13));
vec3 hc=mix(uC,uTip,smoothstep(.15,1.,vS.y)*.8);hc*=1.+uV*2.*(fract(vS.w*7.31)-.5)+uV*(vS.w-.5);hc=mix(hc,vec3(.42,.41,.4),gr);
hc*=.84+.16*(1.-vS.x*vS.x*.8);diffuseColor.rgb=hc*vS.z;`
      )
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_begin>', 'material.specularColor*=.25;material.specularF90*=.12;\n#include <lights_fragment_begin>');
  };
  m.customProgramCacheKey = () => 'strand1';
  return m;
}
// тень от прядей
export function hairDepth(U) {
  const d = new T.MeshDepthMaterial({ side: T.DoubleSide });
  d.onBeforeCompile = q => {
    q.uniforms.uPx = U.uPx;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n' + HV).replace('#include <project_vertex>', HP);
  };
  d.customProgramCacheKey = () => 'strandD';
  return d;
}

// ---------- закраска кожи под волосами ----------
const GR = 256;
let grain = null;
// зерно: волосяные точки, повторяется
function grains() {
  if (grain) return grain;
  const r = rng(11),
    G = (grain = new Float32Array(GR * GR).fill(1));
  for (let i = 0; i < 5200; i++) {
    const x = r() * GR,
      y = r() * GR,
      l = 1 + r() * 2.2,
      a = 1.2 + (r() - 0.5) * 1.2,
      k = r() * 0.6;
    for (let t = 0; t < l; t += 0.6) {
      const X = (x + Math.cos(a) * t) | 0,
        Y = (y + Math.sin(a) * t) | 0,
        q = (Y & (GR - 1)) * GR + (X & (GR - 1));
      G[q] = Math.min(G[q], k);
    }
  }
  return G;
}
// лист w x h, где h это верхние 0,6 развёртки. Возвращает холст с альфой: волосы и щетина цвета col
export function scalpPaint(sf, ob, w, colH, colB) {
  const S = STY[ob.hs],
    h = Math.round(w * VM),
    c = document.createElement('canvas'),
    // место считаем по редкой сетке
    n = 96,
    m = Math.round(n * VM),
    X = new Float32Array(n * m),
    Y = new Float32Array(n * m),
    Z = new Float32Array(n * m),
    q = {},
    E = S && edgeOf(S, ob);
  c.width = w;
  c.height = h;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      if (sf.at((i + 0.5) / n, (j + 0.5) / n, q)) {
        X[k] = q.x;
        Y[k] = q.y;
        Z[k] = q.z;
      } else if (i) {
        X[k] = X[k - 1];
        Y[k] = Y[k - 1];
        Z[k] = Z[k - 1];
      }
    }
  const x = c.getContext('2d'),
    im = x.createImageData(w, h),
    D = im.data,
    G = grains(),
    sd = (ob.seed || 0) % 50,
    t = {},
    // ряды косичек: между ними видна кожа
    sm = (A, i, j) => {
      const f = clamp(((i + 0.5) / w) * n - 0.5, 0, n - 1.001),
        g = clamp(((j + 0.5) / w) * n - 0.5, 0, m - 1.001),
        a = f | 0,
        b = g | 0,
        u = f - a,
        v = g - b,
        k = b * n + a;
      return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + n] * (1 - u) + A[k + n + 1] * u) * v;
    };
  for (let j = 0, o = 0; j < h; j++)
    for (let i = 0; i < w; i++, o += 4) {
      const u = (i + 0.5) / w,
        v = (j + 0.5) / w,
        a = Math.abs(u - 0.5),
        be = ob.bd && v > 0.28 && a < 0.235;
      let e = -9;
      if (S) e = look(E, a, v);
      if (e < -0.8 && !be) continue;
      t.x = sm(X, i, j);
      t.y = sm(Y, i, j);
      t.z = sm(Z, i, j);
      t.s = t.z < 0 ? -1 : 1;
      t.e = e;
      t.L = 9;
      const g = G[((j * 1024) / w & 255) * GR + ((i * 1024) / w & 255)];
      let A = 0,
        C = colH;
      if (e > -0.8) A = ss(-0.45, 1.1, e + NZ(t.x * 1.7, t.y * 1.7, t.z * 1.7) * 0.45) * S.P(t);
      if (be) {
        const B = beardAt(ob.bd, a, v, t, sd) * (ob.bd === 4 ? 0.72 : 0.9);
        if (B > A) {
          A = B;
          C = colB;
        }
      }
      if (A < 0.004) continue;
      // редкие места распадаются на точки, густые закрашены сплошь
      const l = clamp(A * 1.08 - g * (1 - A) * 0.95, 0, 1) * 0.55 + A * A * 0.45;
      D[o] = C[0];
      D[o + 1] = C[1];
      D[o + 2] = C[2];
      D[o + 3] = 255 * clamp(l, 0, 0.97);
    }
  x.putImageData(im, 0, 0);
  return c;
}
// насколько волосы приподнимают затылок: простая форма под прядями и для дальних планов
export function hullAt(S, ob, h) {
  if (!S || S.rows) return 0;
  const k = ss(0.1, 2.6, h.e);
  if (k <= 0) return 0;
  h.L = 9;
  return (S.coil ? S.hull : S.hull * Math.min(S.H(h), S.L(h, 0.5) * 0.7)) * k;
}
// ---------- волосы для матча ----------
// Полосы шириной в несколько волосков лежат на объёме hullAt. near сколько полос вблизи, far вдали.
// Возвращает точки в кости головы, развёртку на листе 8 столбцов и три набора треугольников
export function cards(sf, ob, near = 620, far = 110) {
  const S = STY[ob.hs],
    pos = [],
    nor = [],
    uv = [],
    I = [[], [], []],
    put = (L, w, sets, k0) => {
      for (const [P, K, , r, N] of L) {
        const c = Math.floor(r * 7.99),
          b = pos.length / 3;
        for (let i = 0; i < K; i++) {
          const a = Math.max(0, i - 1) * 3,
            e = Math.min(K - 1, i + 1) * 3,
            k = i * 3,
            t = i / (K - 1),
            tx = P[e] - P[a],
            ty = P[e + 1] - P[a + 1],
            tz = P[e + 2] - P[a + 2];
          let x = ty * N[k + 2] - tz * N[k + 1],
            y = tz * N[k] - tx * N[k + 2],
            z = tx * N[k + 1] - ty * N[k];
          const l = (w * (0.75 + 0.5 * r) * (1 - 0.3 * t * t)) / 2 / (Math.hypot(x, y, z) || 1);
          for (const s of [-1, 1]) {
            pos.push(P[k] + x * l * s + N[k] * 0.05, P[k + 1] + y * l * s + N[k + 1] * 0.05, P[k + 2] + z * l * s + N[k + 2] * 0.05);
            nor.push(N[k], N[k + 1], N[k + 2]);
            uv.push((c + (s > 0 ? 0.97 : 0.03)) / 8, k0 + t * 0.48);
          }
          if (i < K - 1) for (const q of sets) I[q].push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3);
        }
      }
    },
    pick = (L, n) => {
      const st_ = Math.max(1, L.length / n),
        o = [];
      for (let i = 0; i < L.length; i += st_) o.push(L[i | 0]);
      return o;
    };
  if (S && !S.dir) {
    const big = S.coil || S.curl || S.rope || S.behind,
      g = groom(sf, ob, { n: S.rope ? 900 : 1500, w: 0.1, seg: S.rope ? 0.6 : 0.45, g: S.rope || S.rows ? 1 : 0.5 }).p.filter(q => q[1] > 3 || S.rope || S.rows);
    if (g.length) {
      put(pick(g, near * (big ? 1.25 : 1)), S.rope ? 0.75 : S.rows ? 0.5 : S.coil ? 0.95 : S.curl ? 0.95 : S.behind ? 1.05 : 0.85, [0], 0);
      put(pick(g, far * (big ? 1.6 : 1)), S.rope ? 0.95 : S.coil ? 1.9 : S.behind ? 1.6 : 1.2, S.coil || S.behind ? [1, 2] : [1], 0);
    }
  }
  if (ob.bd > 3 && ob.bd !== 6) {
    const b = beard(sf, ob, { n: 700, w: 0.1 }).p;
    put(pick(b, ob.bd === 4 ? 170 : 260), 0.34, [0], 0.5);
    if (ob.bd > 4) put(pick(b, 60), 0.8, [1], 0.5);
  }
  return pos.length ? { pos, nor, uv, I } : null;
}
