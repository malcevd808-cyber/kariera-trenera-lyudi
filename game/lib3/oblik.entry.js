// Облик игрока: новая голова (golova.js) и волосы лентами (pryadi.js) на теле в форме.
// Kit собирает человека для любой сцены, Studio рисует портреты и модель на странице «Внешность».
import * as T from 'three';
import { Press } from './press.entry.js';
import {
  Golovy,
  FEEL,
  MOOD,
  MORPH,
  skinMat,
  skinSet,
  SKIN,
  HAIR,
  TIP,
  EYE,
  GREY,
  RAD,
  LN,
  at,
  beardAt,
} from './golova.js';
import { C0, hair, HS, flex, starts, strandGeo, strandMat, strandSet, rings, ringMat, skinStyle } from './pryadi.js';
import { telo, canon, tkan, tkU, bend, bones } from './telo.js';
export { SKIN, HAIR };
const V3 = T.Vector3,
  ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h || w;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  return [c, x];
};
// какой рисунок кожи: своя для лица, у тёмных тонов отдельная
const skinOf = (K, ob) => {
  const k = K.H.skins[ob.g] || 'y',
    old = /^(o|am)$/.test(k);
  if (k[0] === 'f') return ob.sk > 6 ? 'fa' : k === 'fa' ? 'fy' : k;
  if (ob.sk > 6) return old ? 'am' : 'a';
  return { y: 'y', y2: 'y2', m: 'm', o: 'o', s: 's', sm: 's', a: 'y2', a2: 'y2', am: 'o' }[k];
};
const NM = { y: 'y', y2: 'y', m: 'y', s: 'y', o: 'o', am: 'o', a: 'a', fy: 'y', fm: 'y', fs: 'y', fa: 'a' };
// выражение портрета: у каждого своё и всегда одно
export const moodOf = ob => {
  const k = (ob.seed || 0) % 10,
    m = k < 4 ? 'calm' : k < 8 ? 'half' : k < 9 ? 'calm' : 'half',
    o = { ...MOOD[m] };
  if (k === 3) o.bdown = 0.35;
  if (k === 6) o.bup = 0.25;
  return o;
};
// глаза живут сами: идут к цели раньше головы, а без цели переводятся мелкими скачками
const E1 = new V3(),
  E2 = new V3(),
  E3 = new V3(),
  EQ = new T.Quaternion();
// куда смотрит лицо в осях кости головы: сама кость наклонена на девять градусов
const FW = [0.151, 0.989, 0];
function gaze(m, U) {
  const f = m.mimic.bind(m);
  let x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    t = 0,
    J = 0,
    R = 0;
  const ph = Math.random() * 6;
  m.mimic = dt => {
    f(dt);
    if ((t -= dt) < 0) {
      t = 0.5 + Math.random() * 2.2;
      const k = m.lk ? 0.05 : 0.13;
      sx = (Math.random() - 0.5) * 2 * k;
      sy = (Math.random() - 0.5) * k;
    }
    let a = sx,
      b = sy;
    const h = m.bone.Bip01_Head;
    if (m.lk && h) {
      h.getWorldPosition(E1);
      h.getWorldQuaternion(EQ);
      E2.copy(m.lk).sub(E1);
      E3.fromArray(FW).applyQuaternion(EQ);
      const d = Math.atan2(E2.x, E2.z) - Math.atan2(E3.x, E3.z);
      a += clamp(Math.atan2(Math.sin(d), Math.cos(d)), -0.42, 0.42);
      b += clamp(
        Math.atan2(E2.y, Math.hypot(E2.x, E2.z)) - Math.asin(clamp(E3.y / E3.length(), -1, 1)),
        -0.22,
        0.2
      );
    }
    // радость с открытым ртом и злость на пределе, усталость после тяжёлого матча
    const g = m.mood || 0,
      z = Math.min(1, dt * 3.5);
    J += ((m.say ? 0 : ss(0.72, 1, g)) - J) * z;
    R += (ss(-0.75, -1, g) - R) * z;
    if (J > 0.004 || R > 0.004 || m.tir) {
      m.set('joy', J * (0.75 + 0.25 * Math.sin(m.t * 1.7 + ph)));
      m.set('rage', R);
      m.set('tired', m.tir || 0);
    }
    const k = Math.min(1, dt * 22);
    x += (a - x) * k;
    y += (b - y) * k;
    U.x = -Math.sin(x) * 0.5;
    U.y = Math.sin(y) * 0.5;
  };
}
// поворот кости в осях сцены
const turn = (b, ax, a) => {
  b.parent.getWorldQuaternion(EQ);
  E1.copy(ax).applyQuaternion(EQ.invert());
  b.quaternion.premultiply(EQ.setFromAxisAngle(E1.normalize(), a));
  b.updateMatrixWorld(true);
};
// поза портрета: корпус вполоборота, лицо к камере, лёгкий наклон головы. У каждого своя и всегда одна
function stance(m, ob, U, back) {
  const r = n => (((Math.imul((ob.seed || 7) + n * 7919, 2654435761) >>> 9) % 1000) / 1000) * 2 - 1,
    sd = r(1) < 0 ? -1 : 1,
    h = m.bone.Bip01_Head,
    n = m.bone.Bip01_Neck,
    a0 = back ? Math.PI + sd * 0.16 : sd * (0.36 + 0.12 * r(2)),
    a1 = back ? Math.PI + sd * 0.5 : sd * (0.07 + 0.04 * r(3)),
    face = () => {
      h.getWorldQuaternion(EQ);
      return E3.fromArray(FW).applyQuaternion(EQ);
    },
    Y = new V3(0, 1, 0);
  m.g.position.set(0, m.fy || 0, 0);
  m.g.rotation.set(0, a0, r(4) * 0.018);
  m.g.updateMatrixWorld(true);
  let d = a1 - Math.atan2(face().x, E3.z);
  d = Math.atan2(Math.sin(d), Math.cos(d));
  turn(n, Y, d * 0.4);
  turn(h, Y, d * 0.6);
  // лицо прямо к камере, голова чуть набок
  const p = Math.asin(clamp(face().y, -1, 1)),
    X = new V3(E3.z, 0, -E3.x);
  turn(h, X, p - (0.03 + 0.02 * r(5) + 0.035 * (ob.os || 0)));
  turn(h, face().clone(), r(6) * 0.045);
  h.getWorldPosition(E1);
  m.g.position.x = -E1.x + sd * 0.012;
  m.g.updateMatrixWorld(true);
  // глаза смотрят в камеру, а не вслед за носом
  if (!back) {
    face();
    U.x = -Math.sin(clamp(-Math.atan2(E3.x, E3.z), -0.3, 0.3)) * 0.5;
    U.y = Math.sin(clamp(-Math.asin(clamp(E3.y, -1, 1)), -0.2, 0.2)) * 0.5;
  }
}
// на поле свет холоднее, чем в студии: лица чуть теплее
const WM = [1.07, 1.01, 0.95],
  // лёгкая голова того же тона, что подробная: смена на крупном плане не бросается в глаза
  WL = [1.12, 1.01, 0.91];
// нормали и направления волос одним байтом на число: память планшета не бесконечна
const slim = g => {
  for (const k of ['normal', 'aT']) {
    const a = g.attributes[k].array,
      m = a.length / 3,
      b = new Int8Array(m * 4);
    for (let i = 0; i < m; i++) for (let q = 0; q < 3; q++) b[i * 4 + q] = Math.round(clamp(a[i * 3 + q], -1, 1) * 127);
    g.setAttribute(k, new T.BufferAttribute(b, 4, true));
  }
  return g;
};
// волосы для матча ещё легче: место в пятисотых долях сантиметра, цвет и лист двумя байтами
const QS = 500;
const pack = g => {
  const A = g.attributes,
    n = A.position.count,
    P = new Int16Array(n * 4),
    C = new Int16Array(n * 4),
    U = new Uint16Array(n * 2),
    p = A.position.array,
    c = A.aS.array,
    u = A.uv.array;
  for (let i = 0; i < n; i++) {
    for (let q = 0; q < 3; q++) {
      P[i * 4 + q] = clamp(Math.round(p[i * 3 + q] * QS), -32767, 32767);
      C[i * 4 + q] = Math.round(c[i * 3 + q] * 1000);
    }
    U[i * 2] = clamp(u[i * 2], 0, 1) * 65535;
    U[i * 2 + 1] = clamp(u[i * 2 + 1], 0, 1) * 65535;
  }
  g.setAttribute('position', new T.BufferAttribute(P, 4));
  g.setAttribute('aS', new T.BufferAttribute(C, 4));
  g.setAttribute('uv', new T.BufferAttribute(U, 2, true));
  return g;
};
// числа уже на видеокарте: копия в памяти игры больше не нужна
const once = a => {
  if (a)
    a.onUploadCallback = function () {
      this.array = new this.array.constructor(0);
    };
  return a;
};
// свои числа этой головы: в первый раз новый буфер, потом тот же
const fill = (g, k, a, n, nm) => {
  const o = g.attributes[k];
  if (o) {
    o.array = a;
    o.needsUpdate = true;
  } else g.setAttribute(k, once(new T.BufferAttribute(a, n, nm)));
};
export class Kit {
  constructor(base, heads) {
    this.b = base;
    this.h = heads;
    this.im = new Map();
  }
  async init() {
    this.G = await new Golovy(this.b).init();
    return this;
  }
  trim() {
    for (const k of this.im.keys()) if (!k.startsWith('glb')) this.im.delete(k);
  }
  // bod: начало адреса моделей в костюме, у вечера и подписания тело другое
  buf(g, bod) {
    const k = 'glb' + (bod || '') + g;
    let p = this.im.get(k);
    if (!p) {
      p = fetch((bod || this.h + 'p/P_') + g + '.glb').then(r =>
        r.ok ? r.arrayBuffer() : Promise.reject(new Error(g))
      );
      p.catch(() => this.im.delete(k));
      this.im.set(k, p);
    }
    return p;
  }
  // тело спортсмена нужного сложения. q: 0 матч, 1 сцены, 2 портрет
  build(me, b, q = 1, top = 0, lo = 0, ft = 0) {
    if (!me) return;
    const k = [b, q, top, lo, ft].join('|'),
      B = (this.bod = this.bod || new Map());
    let g = B.get(k);
    if (!g) B.set(k, (g = telo(me, this.G.H, b, q, top, lo, ft)));
    this.cloth(me);
    me.userData.tk.uLo.value = lo;
    // у каждого человека своя обёртка: при уходе со сцены её освобождают, а данные остаются
    me.geometry = g.clone();
  }
  // складки на форме идут за позой
  cloth(me) {
    if (me.userData.tk) return;
    const U = (me.userData.tk = tkU(canon(me, this.G.H), Math.round(Math.random() * 96))),
      id = bones(n => me.skeleton.bones.findIndex(b => b.name === n)),
      m = me.material;
    // внутри ворота и рукава видна изнанка, а не фон
    m.side = T.DoubleSide;
    m.onBeforeCompile = q => tkan(q, U);
    m.customProgramCacheKey = () => 'tkan1';
    me.onBeforeRender = () => bend(U, me.skeleton.boneMatrices, id);
  }
  // шея садится в ворот этого тела: ниже 158 см радиус берётся с прежней головы, она сшита с одеждой
  collar(P, me) {
    const { G } = this,
      R = me.geometry.attributes.position,
      j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'),
      M = me.skeleton.boneInverses[j].clone().multiply(me.bindMatrix),
      m = G.H.hb,
      O = G.H.org,
      v = new V3(),
      L = [];
    for (let i = 0; i < R.count; i++) {
      v.fromBufferAttribute(R, i).applyMatrix4(M);
      const x = v.x - m[3],
        y = v.y - m[7],
        z = v.z - m[11],
        X = m[0] * x + m[4] * y + m[8] * z,
        Y = m[1] * x + m[5] * y + m[9] * z,
        Z = m[2] * x + m[6] * y + m[10] * z;
      if (Y < 159.5) L.push([Y, Math.atan2(X, Z + 0.4), Math.hypot(X, Z + 0.4)]);
    }
    if (L.length < 20) return;
    for (let i = 0; i < P.length; i += 3) {
      const y = P[i + 1] + O[1];
      if (y > 158.5) continue;
      const x = P[i] + O[0],
        z = P[i + 2] + O[2] + 0.4,
        a = Math.atan2(x, z),
        r = Math.hypot(x, z);
      if (z > 8.5 && y > 155) continue; // подбородок
      let s = 0,
        w = 0;
      for (const q of L) {
        let d = Math.abs(q[1] - a);
        if (d > Math.PI) d = 6.2832 - d;
        const e = 1 / (0.05 + (d * 6) ** 2 + ((q[0] - y) * 1.2) ** 2),
          f = e * e;
        s += q[2] * f;
        w += f;
      }
      const k = 1 + (((s / w) * 0.985) / r - 1) * ss(158.5, 153.5, y);
      P[i] = x * k - O[0];
      P[i + 2] = z * k - 0.4 - O[2];
    }
    for (const i of G.neck()) P[i * 3 + 1] = Math.min(P[i * 3 + 1], 144.5 - O[1]);
  }
  // у женщин вырез: грудь и ключицы были частью прежней головы. Оставляем низ ровным тоном кожи
  chest(me, ob) {
    const { G } = this,
      g = me.geometry,
      R = g.attributes.position,
      j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'),
      M = me.skeleton.boneInverses[j].clone().multiply(me.bindMatrix),
      m = G.H.hb,
      v = new V3(),
      Y = new Float32Array(R.count);
    for (let i = 0; i < R.count; i++) {
      v.fromBufferAttribute(R, i).applyMatrix4(M);
      Y[i] = m[1] * (v.x - m[3]) + m[5] * (v.y - m[7]) + m[9] * (v.z - m[11]);
    }
    const I = g.index.array,
      o = [];
    for (let i = 0; i < I.length; i += 3)
      if (Math.min(Y[I[i]], Y[I[i + 1]], Y[I[i + 2]]) < 150.5) o.push(I[i], I[i + 1], I[i + 2]);
    if (!o.length) return null;
    const h = g.clone();
    h.morphAttributes = {};
    h.setIndex(o);
    const x = new T.SkinnedMesh(
      h,
      new T.MeshStandardMaterial({ color: SKIN[ob.sk], roughness: 0.55, envMapIntensity: 0.8 })
    );
    x.material.name = x.name = 'chest';
    x.bindMode = me.bindMode;
    x.bind(me.skeleton, me.bindMatrix);
    x.frustumCulled = false;
    return x;
  }
  // рисунки кожи в материал. big: поры и морщины
  async wear(S, m, ob, st, big, gz) {
    const { G } = this,
      k = skinOf(G, ob),
      [a, n, M, Z, P, B, I, V] = await Promise.all([
        G.tex(S, 'k_' + k),
        big ? G.tex(S, 'r_' + NM[k]) : null,
        G.tex(S, 'm'),
        G.tex(S, 'z'),
        big ? G.tex(S, 'por', 1) : null,
        G.tex(S, 'br'),
        G.tex(S, 'glaz'),
        G.tex(S, 'vs'),
      ]),
      U = m.userData.U;
    m.map = a;
    if (big) {
      m.normalMap = n;
      m.normalScale.setScalar(ob.sk > 6 ? 0.36 : 0.62);
    }
    U.tM.value = M;
    U.tZ.value = Z;
    U.tP.value = P;
    U.tB.value = B;
    U.tG.value = I;
    U.tV.value = V;
    skinSet(m, ob, st, gz);
    return m;
  }
  attrs(g) {
    const { G } = this,
      A = (this.at = this.at || {
        aC: new T.BufferAttribute(G.c, 3),
        uv: new T.BufferAttribute(G.uv, 2),
        skinIndex: new T.BufferAttribute(G.si, 4),
        skinWeight: new T.BufferAttribute(G.sw, 4),
        ix: new T.BufferAttribute(G.A.ix, 1),
        near: new T.BufferAttribute(
          Uint16Array.from(G.A.l0, i => G.A.lv[i]),
          1
        ),
      });
    if (!A.zub) {
      // упрощённая голова с зубами: для маленького портрета с улыбкой
      const [a, n] = G.H.part.teeth,
        q = A.near.array,
        z = new Uint16Array(q.length + n);
      z.set(q);
      z.set(G.A.ix.subarray(a, a + n), q.length);
      A.zub = new T.BufferAttribute(z, 1);
    }
    for (const k of ['aC', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, A[k].clone());
    return A;
  }
  // мимика для сцен: сдвиги одни на всех
  morphs(g) {
    const { G } = this;
    if (!this.mo)
      this.mo = Object.keys(MORPH).map(k => {
        const o = new Float32Array(G.n * 3);
        for (const u in MORPH[k]) G.spread(o, 'u.' + u, MORPH[k][u]);
        const a = new T.BufferAttribute(G.bone(o, 1), 3);
        a.name = k;
        return a;
      });
    g.morphTargetsRelative = true;
    g.morphAttributes.position = this.mo;
  }
  // голова одним куском: { me сетка, P, N место и нормали }
  geo(ob, me, md) {
    const { G } = this,
      P = G.shape(ob, md);
    if (me) this.collar(P, me);
    const N = G.normals(P),
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(G.bone(P), 3));
    g.setAttribute('normal', new T.BufferAttribute(G.bone(N, 1), 3));
    return { g, P, N };
  }
  // крупный план в матче: вместо лёгкой головы показывается та же голова, что на портрете, со всеми волосами,
  // бровями и бородой. Издалека её нет, поэтому обычная игра не становится медленнее
  static match(C) {
    const pl = C.prototype.player;
    C.prototype.player = async function (k, o) {
      const f = await pl.call(this, k, o),
        h = o.man && o.man.hd;
      if (h) {
        h.K.near(this, f, h);
        // нападающих показывают крупно чаще всех: их головы собираются вместе с матчем, и первый гол не ждёт сборки
        // на слабом планшете загрузка и так долгая: там подробная голова соберётся, когда понадобится
        this.hd0 = this.hd0 || performance.now();
        if (f.team != null && !f.nosh && k < 22 && k % 11 > 6 && performance.now() - this.hd0 < 6000) {
          await h.K.big(this, f, h);
          if (!this.hd1) for (const x of h.x || []) this.r.compile(x, this.c, this.s);
          this.hd1 = 1;
        }
      }
      return f;
    };
  }
  near(S, f, h) {
    const pr = Object.getPrototypeOf(f),
      K = this,
      n0 = f.m.L[0];
    f.hd = h;
    f.lod = function (n) {
      const c = S.c,
        d = Math.hypot(c.position.x - f.x, c.position.y - 1, c.position.z - f.z),
        // высота игрока на экране, пикселей
        px = (1.8 / Math.tan((c.fov * Math.PI) / 360) / d / 2) * (S.hh || 700),
        on = n === 0 && px > (h.on ? 330 : 380) && f.me.visible && Kit.pick(S, f, px);
      if (on) K.want(S, f, h, px);
      const b = on && !!h.go;
      pr.lod.call(f, n);
      if (b !== h.on) {
        h.on = b;
        for (const x of h.x || []) x.visible = b;
      }
      // лёгкая голова и волосы стоят в конце списка: на крупном плане рисуется только тело
      if (n === 0) f.me.geometry.setDrawRange(n0[0], b ? n0[1] - h.n : n0[1]);
      if (b) {
        // на среднем плане хватает половины волосков
        const g = h.vo && h.vo.geometry;
        if (g && g.userData.half) {
          const s = px < (h.hf ? 760 : 700) ? 1 : 0;
          if (s !== h.hf) {
            h.hf = s;
            g.setDrawRange(0, s ? g.userData.half : g.index.count);
          }
        }
        K.live(S, f, h);
      }
    };
    f.show = function (v) {
      pr.show.call(f, v);
      if (!v && h.on) {
        h.on = false;
        for (const x of h.x) x.visible = false;
      }
    };
    h.drop = () => {
      for (const x of h.x || []) {
        x.removeFromParent();
        x.geometry.dispose();
        x.material.dispose();
      }
      h.x = h.job = h.mk = h.vo = h.rp = null;
      h.go = h.mw = 0;
    };
    f.free = function () {
      pr.free.call(f);
      h.drop();
      h.dead = 1;
    };
  }
  // подробных голов в кадре не больше шести (на слабом устройстве двух или ни одной), самые крупные: остальные стоят дальше, и разницы не видно
  static pick(S, f, px) {
    const m = S.hdN ?? 6;
    if (!m) return false;
    const Q = (S.hdQ = S.hdQ || { t: -1, a: [], b: [] });
    if (Q.t !== S.tick) {
      Q.t = S.tick;
      Q.b = Q.a.sort((a, b) => b[1] - a[1]).slice(0, m);
      Q.a = [];
    }
    Q.a.push([f, px]);
    return Q.b.length < m || Q.b.some(q => q[0] === f);
  }
  // кого показывают крупно, тот собирается первым: по одному, чтобы картинка не дёргалась
  want(S, f, h, px) {
    if (h.job || S.hdW) return;
    S.hdW = 1;
    setTimeout(() => {
      this.big(S, f, h).then(() => (S.hdW = 0));
    }, 0);
  }
  // подробная голова одного игрока
  async big(S, f, h) {
    if (h.job) return h.job;
    return (h.job = (async () => {
      const { G } = this,
        { ob, st, P, N, M, R } = h,
        id = h.bn.map(b => {
          while (b && S.K.bones.indexOf(b.name) < 0) b = b.parent;
          return b ? S.K.bones.indexOf(b.name) : 0;
        }),
        A = (S.hdA =
          S.hdA ||
          (() => {
            const a = { aC: new T.BufferAttribute(G.c, 3), uv: new T.BufferAttribute(G.uv, 2), skinWeight: new T.BufferAttribute(G.sw, 4), ix: new T.BufferAttribute(G.A.ix, 1) },
              si = new Uint16Array(G.n * 4);
            for (let i = 0; i < G.n; i++) for (let k = 0; k < 3; k++) si[i * 4 + k] = id[k];
            a.skinIndex = new T.BufferAttribute(si, 4);
            return a;
          })()),
        v = new V3(),
        p = G.bone(P),
        n = G.bone(N, 1);
      for (let i = 0; i < p.length; i += 3) {
        v.fromArray(p, i).applyMatrix4(M).toArray(p, i);
        v.fromArray(n, i).applyMatrix3(R).normalize().toArray(n, i);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', once(new T.BufferAttribute(p, 3)));
      g.setAttribute('normal', once(new T.BufferAttribute(n, 3)));
      for (const k of ['aC', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, A[k]);
      g.setIndex(A.ix);
      // моргание
      if (!S.hdB) {
        const o = new Float32Array(G.n * 3);
        for (const u in MORPH.blink) G.spread(o, 'u.' + u, MORPH.blink[u]);
        const q = G.bone(o, 1),
          m3 = new T.Matrix3().setFromMatrix4(M);
        for (let i = 0; i < q.length; i += 3) v.fromArray(q, i).applyMatrix3(m3).toArray(q, i);
        S.hdB = new T.BufferAttribute(q, 3);
      }
      g.morphTargetsRelative = true;
      g.morphAttributes.position = [S.hdB];
      const mt = await this.wear(S, skinMat({ pores: false, live: 1 }), ob, st, false),
        X = [new T.SkinnedMesh(g, mt)],
        // прожекторы светят сверху и холоднее, чем студия: без поправки лицо темнее портрета
        k = globalThis.HDK || lerp(1.1, 1.3, clamp((ob.sk - 4) / 4, 0, 1)),
        h2 = hair(G, ob, P, N, ...(globalThis.HDQ || [2, { dt: ob.hs === 28 || ob.hs === 33 ? 0.34 : 0.25 }])),
        R0 = starts(h2),
        F = flex(ob, h2, R0),
        rp = this.near3(h2.p, P, R0),
        sg = h2.i.length && pack(slim(strandGeo(G, h2, 1)));
      // брови и край волос рисуют сами волоски, вторая бровь на коже не нужна
      mt.userData.U.uBf.value = 1;
      mt.envMapIntensity = 0.62;
      const tn = mt.userData.U.uTone.value;
      tn.set(Math.min(1, tn.x * WM[0] * k), Math.min(1, tn.y * WM[1] * k), Math.min(1, tn.z * WM[2] * k));
      if (h.dead) return;
      X[0].bindMode = 'detached';
      X[0].bind(f.sk, new T.Matrix4());
      X[0].morphTargetInfluences = [0];
      // из шара нужна только середина: по ней видеокарта раскладывает порядок
      X[0].boundingSphere = { center: new V3(), radius: 1 };
      if (sg) {
        const s = new T.Mesh(sg, strandMat(await G.tex(S, 'pr'), await G.tex(S, 'vs'), 1));
        s.material.userData.fine = 1;
        if (F) s.geometry.setAttribute('aF', new T.BufferAttribute(F, 4, true));
        h.fx = !!F;
        // середина черепа: от неё волосы сдвигаются только наружу или вбок
        s.material.userData.U.uS0.value.fromArray(G.bone(new Float32Array(3), 0, C0)).multiplyScalar(QS);
        s.geometry.boundingSphere = { center: s.material.userData.U.uS0.value.clone(), radius: 20 * QS };
        for (const k in s.geometry.attributes) once(s.geometry.attributes[k]);
        h.rp = rp;
        strandSet(s.material, ob);
        s.material.userData.U.uWet.value = S.wet ? 0.8 : 0;
        X.push(s);
        h.vo = s;
      }
      if (ob.ri) X.push(new T.Mesh(rings(G, ob, P), ringMat(ob)));
      const H = id[0];
      h.H = H;
      h.m3 = new T.Matrix3().setFromMatrix4(M);
      for (const [i, x] of X.entries()) {
        x.frustumCulled = false;
        x.matrixAutoUpdate = x.matrixWorldAutoUpdate = false;
        x.renderOrder = i ? 5 : 4;
        x.visible = false;
        // волосы и серьги держатся за кость головы
        if (i)
          x.onBeforeRender = () => {
            const w = f.wp,
              q = f.wq;
            x.matrixWorld.compose(E1.set(w[H * 3], w[H * 3 + 1], w[H * 3 + 2]), EQ.set(q[H * 4], q[H * 4 + 1], q[H * 4 + 2], q[H * 4 + 3]), E2.setScalar((0.01 * f.sc) / (x === h.vo ? QS : 1)));
          };
        S.s.add(x);
      }
      h.tri = X.map(x => x.geometry.index.count / 3);
      h.x = X;
      h.go = 1;
      // помним не больше двенадцати подробных голов, самую давнюю убираем
      const Q = (S.hdL = S.hdL || []);
      Q.push(f);
      if (Q.length > 12) {
        const i = Q.findIndex(q => q !== f && !q.hd.on);
        if (i >= 0) Q.splice(i, 1)[0].hd.drop();
      }
    })().catch(e => {
      h.err = e;
    }));
  }
  // место каждого волоска бороды, усов и бровей на коже: ближайшая точка лица. Остальным лицо не нужно
  near3(p, P, R) {
    const { G } = this,
      O = G.H.org,
      L = this.fc || (this.fc = this.moving()),
      n = p.length / 3,
      o = new Uint16Array(n),
      C = new Map(),
      Z = 0.8,
      key = (x, y) => Math.floor(x / Z + 40) * 256 + Math.floor(y / Z + 100);
    let y0 = 1e9,
      y1 = -1e9,
      z0 = 1e9;
    for (const i of L) {
      const y = P[i * 3 + 1],
        k = key(P[i * 3], y);
      if (!C.has(k)) C.set(k, []);
      C.get(k).push(i);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      z0 = Math.min(z0, P[i * 3 + 2]);
    }
    for (let i = 0; i < n; i++) {
      const x = p[i * 3] - O[0] + C0[0],
        y = p[i * 3 + 1] - O[1] + C0[1],
        z = p[i * 3 + 2] - O[2] + C0[2];
      // волос целиком идёт за своим корнем и не тянется
      if (R[i] !== i) {
        o[i] = o[R[i]];
        continue;
      }
      if (y > y1 || y < y0 - 1.5 || z < z0) continue;
      let m = 2.6;
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const j of C.get(key(x + a * Z, y + b * Z)) || []) {
            const d = (P[j * 3] - x) ** 2 + (P[j * 3 + 1] - y) ** 2 + (P[j * 3 + 2] - z) ** 2;
            if (d < m) {
              m = d;
              o[i] = j;
            }
          }
    }
    return o;
  }
  // какие точки кожи двигает мимика
  moving() {
    const { G } = this,
      m = new Float32Array(G.n * 3),
      L = [];
    for (const k in FEEL) for (const u in FEEL[k]) G.spread(m, 'u.' + u, 0.3);
    for (let i = 1; i < G.n; i++) if (!G.A.k[i] && Math.hypot(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]) > 0.02) L.push(i);
    return L;
  }
  // чувство на этом лице: сдвиг каждой точки и новые нормали
  face(f, h, k) {
    const { G } = this,
      n = G.n,
      D = new Float32Array(n * 3),
      b = moodOf(h.ob),
      e = FEEL[k],
      sm = (h.ob.sm || 0) / 10,
      v = new V3();
    for (const u in e) G.spread(D, 'u.' + u, e[u]);
    // привычная улыбка уходит, если чувство не радостное
    if (k !== 'joy') {
      for (const u in b) if (!(u in e)) G.spread(D, 'u.' + u, -b[u]);
      if (sm) for (const [u, q] of [['pull', 0.62], ['slit', 0.3], ['nel', 0.12]]) G.spread(D, 'u.' + u, -q * sm);
    }
    // в покое зубы спрятаны глубже губ
    if (e.open || e.parl || e.part) for (let i = 0; i < n; i++) if (G.A.k[i] === 3) D[i * 3 + 2] += 2.6;
    const P = h.P.slice();
    for (let i = 0; i < P.length; i++) P[i] += D[i];
    const N = G.bone(G.normals(P), 1),
      q = G.bone(D, 1),
      L = new Int8Array(n * 4),
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      v.fromArray(q, i * 3).applyMatrix3(h.m3).toArray(a, i * 3);
      v.fromArray(N, i * 3).applyMatrix3(h.R).normalize();
      L[i * 4] = v.x * 127;
      L[i * 4 + 1] = v.y * 127;
      L[i * 4 + 2] = v.z * 127;
    }
    const g = h.x[0].geometry,
      s = h.vo && h.vo.geometry;
    fill(g, 'aM', a, 3);
    fill(g, 'aL', L, 4, true);
    if (s) {
      // сдвиг волоска в тысячных сантиметра: двух байтов хватает
      const m = h.rp.length,
        c = new Int16Array(m * 4);
      for (let i = 0; i < m; i++) {
        const j = h.rp[i] * 3;
        if (j) for (let y = 0; y < 3; y++) c[i * 4 + y] = q[j + y] * 1000;
      }
      fill(s, 'aM', c, 4);
    }
  }
  // что чувствует игрок сейчас: по ленте матча, на сам матч это не влияет. Ответ [чувство, сила]
  static feel(S, f) {
    const t = S.now,
      E = (S.tape && S.tape.E) || [],
      A = f.act,
      q = ((f.pid || f.k || 0) * 7 + f.k) % 5;
    let g = null,
      no = -1e9,
      shot = null,
      dead = null,
      card = null,
      hurt = null;
    for (const e of E) {
      if (e.te > t) continue;
      if (e.k === 'goal') g = e;
      else if (e.k === 'noup') no = e.te;
      else if (e.k === 'act' && e.id === f.k && /^(shot|head)/.test(e.c)) shot = e;
      else if (e.k === 'fly') dead = e;
      else if (e.k === 'card' && e.id === f.k) card = e;
      else if (e.k === 'med' && e.id === f.k) hurt = e;
      else if (e.k === 'act' && e.c === 'diveLo' && shot && e.te > shot.te) dead = e;
    }
    if (hurt && t - hurt.te < 7) return ['pain', 0.8];
    if (A) {
      if (/^fall/.test(A.c)) return ['pain', 0.95];
      if (/^(slide|poke|dive|leap|head|shot)/.test(A.c) && Math.abs(t - A.te) < 0.5) return ['push', 1];
    }
    if (card && t - card.te < 5) return card.red ? ['sad', 1] : [q < 3 ? 'mad' : 'sad', 0.8];
    // люди у бровки
    if (f.lp && !(f.team < 2)) return /^(joy|yes|clap)/.test(f.lp) ? ['joy', 0.85] : f.lp === 'angry' ? ['mad', 0.8] : null;
    if (g && no < g.te && t - g.te < 12) {
      const a = t - g.te,
        w = ss(0.15, 0.6, a) * (1 - 0.6 * ss(6, 11, a));
      if (f.team === (g.home ? 0 : 1)) {
        const me = f.k === g.id;
        // автор гола сначала кричит, потом радуется
        if (a < (me ? 3.4 : 1.6 + q * 0.4) && (me || q < 3)) return ['roar', w];
        return ['joy', w * (me ? 1 : 0.7 + q * 0.07)];
      }
      if (f.team < 2) return [f.gk && a < 3 ? 'mad' : q < 3 ? 'sad' : 'grim', w * (0.75 + q * 0.06)];
    }
    if (f.up === 'sad') return ['sad', 0.9];
    if (f.up === 'arms' || f.up === 'up') return [q < 2 ? 'roar' : 'joy', 0.9];
    // удар мимо или в руки вратарю
    if (shot && dead && dead.te >= shot.te && dead.te - shot.te < 2.2 && t - dead.te < 3.2 && !(g && g.te >= shot.te)) return [q < 2 ? 'mad' : 'grim', 0.85 * ss(3.2, 2.2, t - dead.te)];
    // в рывке лицо собрано
    if (Math.hypot(f.vx, f.vz) > 6) return ['push', 0.4];
    return null;
  }
  // волосы: свободные концы отстают от головы на бегу и догоняют её на остановке
  sway(S, f, h) {
    const H = h.H,
      w = f.wp,
      q = f.wq,
      t = S.now,
      s = (h.s = h.s || { t: -1, a: [new V3(), new V3()], v: [new V3(), new V3()], p: new V3() }),
      dt = t - s.t,
      U = h.vo.material.userData.U;
    EQ.set(q[H * 4], q[H * 4 + 1], q[H * 4 + 2], q[H * 4 + 3]);
    // точка у затылка: поворот головы тоже качает волосы
    E1.set(-9, -5, 0).multiplyScalar(0.01 * f.sc).applyQuaternion(EQ);
    E1.x += w[H * 3];
    E1.y += w[H * 3 + 1];
    E1.z += w[H * 3 + 2];
    s.t = t;
    if (!(dt > 0 && dt < 0.12) || E1.distanceTo(s.p) > 1.2) {
      s.p.copy(E1);
      if (dt)
        for (let i = 0; i < 2; i++) {
          s.a[i].set(0, 0, 0);
          s.v[i].set(0, 0, 0);
        }
    } else {
      E2.copy(E1).sub(s.p).divideScalar(dt);
      s.p.copy(E1);
      const n = Math.max(1, Math.ceil(dt / 0.012)),
        d = dt / n;
      for (let i = 0; i < 2; i++) {
        const k = i ? 260 : 460,
          c = i ? 13 : 18,
          a = s.a[i],
          v = s.v[i];
        // a: отставание конца пряди от головы в метрах, v его скорость
        v.sub(E3.copy(E2).sub(h.vl || E2));
        for (let j = 0; j < n; j++) {
          v.multiplyScalar(1 - c * d).addScaledVector(a, -k * d);
          a.addScaledVector(v, d);
        }
        const l = a.length();
        if (l > 0.03) a.multiplyScalar((0.03 + 0.025 * (1 - Math.exp((0.03 - l) / 0.025))) / l);
      }
      (h.vl = h.vl || new V3()).copy(E2);
    }
    EQ.invert();
    for (const [i, u] of [U.uS1, U.uS2].entries()) {
      E3.copy(s.a[i]).addScaledVector(h.vl || E3.set(0, 0, 0), i ? -0.0035 : -0.002);
      E3.y *= 0.6;
      u.value.copy(E3.applyQuaternion(EQ).multiplyScalar((100 / f.sc) * QS));
    }
  }
  // чувство на лице появляется и уходит плавно. Одно сменяет другое через спокойное лицо
  mood(S, f, h, dt) {
    const e = h.force ? [h.force, 1] : Kit.feel(S, f),
      k = e && e[1] > 0.05 ? e[0] : null,
      go = (a, b, v) => (a < b ? Math.min(b, a + v * dt) : Math.max(b, a - v * dt));
    h.mw = h.mw || 0;
    if (k && k !== h.mk) {
      h.mw = go(h.mw, 0, 9);
      if (h.mw < 0.02) {
        this.face(f, h, k);
        h.mk = k;
      }
    }
    if (k === h.mk || !k) h.mw = go(h.mw, k ? e[1] * (k === 'roar' || k === 'mad' ? 0.9 + 0.1 * Math.sin((S.time || 0) * 8 + f.k) : 1) : 0, k ? (k === 'push' ? 7 : 4.5) : 2.2);
    const w = h.mw * h.mw * (3 - 2 * h.mw);
    for (const x of h.x) if (x.material.userData.U && x.material.userData.U.uMo) x.material.userData.U.uMo.value = w;
  }
  // взгляд и моргание на крупном плане
  live(S, f, h) {
    const t = S.time || 0,
      e = (h.e = h.e || { b: t + Math.random() * 3, s: 0, x: 0, y: 0 });
    if (t > e.b + 0.17) e.b = t + 1.6 + Math.random() * 3.4;
    this.mood(S, f, h, clamp(t - (h.lt ?? t), 0, 0.1));
    if (h.fx) this.sway(S, f, h);
    h.lt = t;
    const u = (t - e.b) / 0.17;
    h.x[0].morphTargetInfluences[0] = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
    if (t > e.s) {
      e.s = t + 0.7 + Math.random() * 2;
      e.x = (Math.random() - 0.5) * 0.12;
      e.y = (Math.random() - 0.5) * 0.04;
    }
    const U = h.x[0].material.userData.U;
    U.uEy.value.x += (e.x - U.uEy.value.x) * 0.3;
    U.uEy.value.y += (e.y - U.uEy.value.y) * 0.3;
    U.uSw.value = S.swU ? S.swU.value : 0;
  }
  // матч: голова и волосы уменьшены и рисуются на общий лист фигуры
  low(m, me, ob, st, P, N) {
    const { G } = this,
      { A } = G,
      nm = n => me.skeleton.bones.findIndex(b => b.name === 'Bip01_' + n),
      jj = [nm('Head'), nm('Neck'), nm('Spine2')],
      M = me.skeleton.boneInverses[jj[0]].clone().multiply(me.bindMatrix).invert(),
      R = new T.Matrix3().getNormalMatrix(M),
      v = new V3(),
      put = (g, p, n) => {
        for (let i = 0; i < p.length; i += 3) {
          v.fromArray(p, i).applyMatrix4(M).toArray(p, i);
          v.fromArray(n, i).applyMatrix3(R).normalize().toArray(n, i);
        }
        g.setAttribute('position', new T.BufferAttribute(p, 3));
        g.setAttribute('normal', new T.BufferAttribute(n, 3));
      },
      skin = (g, map, w) => {
        g.setAttribute('skinIndex', new T.BufferAttribute(map, 4));
        g.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
      },
      add = (g, map, name) => {
        const x = new T.SkinnedMesh(
          g,
          new T.MeshStandardMaterial({
            map,
            roughness: 0.6,
            alphaTest: name === 'hair' ? 0.4 : 0,
            side: name === 'hair' ? T.DoubleSide : T.FrontSide,
          })
        );
        x.material.name = x.name = name;
        x.bindMode = me.bindMode;
        x.bind(me.skeleton, me.bindMatrix);
        x.frustumCulled = false;
        return x;
      };
    // голова
    const L = A.lv,
      n = L.length,
      p = new Float32Array(n * 3),
      q = new Float32Array(n * 3),
      u = new Float32Array(n * 2),
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4),
      bp = G.bone(P),
      N1 = N.slice();
    // под верхним светом стадиона низ надбровья темнел сплошной полосой: свет там ровнее
    for (let i = 0; i < N1.length; i += 3) {
      const k = ss(0.95, 0.6, G.c[i]) * ss(-0.34, -0.2, G.c[i + 1]) * ss(0.2, 0.05, G.c[i + 1]);
      if (k && G.c[i + 2] < 0.5 && N1[i + 1] < 0.12) N1[i + 1] += (0.12 - N1[i + 1]) * 0.85 * k;
      // щека под скулой смотрит вниз и уходила в тень с резким краем: скула казалась огромной
      const h = ss(-0.12, -0.3, G.c[i + 1]) * ss(-1.05, -0.85, G.c[i + 1]) * ss(0.22, 0.42, G.c[i]) * ss(1.5, 1.2, G.c[i]);
      if (h && G.c[i + 2] < 0.3 && N1[i + 1] < 0.1) N1[i + 1] += (0.1 - N1[i + 1]) * 0.8 * h;
    }
    const bn = G.bone(N1, 1);
    for (let i = 0; i < n; i++) {
      const j = L[i];
      for (let k = 0; k < 3; k++) {
        p[i * 3 + k] = bp[j * 3 + k];
        q[i * 3 + k] = bn[j * 3 + k];
        si[i * 4 + k] = jj[k];
        sw[i * 4 + k] = G.sw[j * 4 + k];
      }
      u[i * 2] = this.uvm()[j * 2];
      u[i * 2 + 1] = this.uvm()[j * 2 + 1];
    }
    const g = new T.BufferGeometry();
    put(g, p, q);
    skin(g, si, sw);
    g.setAttribute('uv', new T.BufferAttribute(u, 2));
    g.setIndex(new T.BufferAttribute(A.l0, 1));
    g.userData.I = [A.l0, A.l1, A.l2];
    // из чего собрать подробную голову для крупного плана
    m.hd = { ob, st, P, N, M, R, bn: jj.map(j => me.skeleton.bones[j]) };
    const out = [add(g, this.tex(this.paint(ob, st, 342, this.relief(P, N))), 'head')];
    // волосы: вблизи, вдали и для тени
    const a = hair(G, ob, P, N, -1),
      b = hair(G, ob, P, N, -2),
      c = a.p.length / 3,
      z = c + b.p.length / 3;
    if (z) {
      const h = new T.BufferGeometry(),
        U = new Float32Array(z * 2),
        S = new Uint16Array(z * 4),
        W = new Float32Array(z * 4),
        uu = a.u.concat(b.u),
        cc = a.c.concat(b.c);
      for (let i = 0; i < z; i++) {
        U[i * 2] = uu[i * 2];
        // лист волос: сверху пряди, под ними борода, вся нижняя половина под шапку волос
        const k = cc[i * 3 + 2];
        U[i * 2 + 1] = (uu[i * 2 + 1] % 1.0001) * (k < 0 ? 0.49 : k > 0.5 ? 0.15 : 0.32) + (k < 0 ? 0.505 : k > 0.5 ? 0.345 : 0.005);
        S[i * 4] = jj[0];
        W[i * 4] = 1;
      }
      const C0 = [0, 171, 1.2];
      put(h, G.bone(new Float32Array(a.p.concat(b.p)), 0, C0), G.bone(new Float32Array(a.n.concat(b.n)), 1));
      skin(h, S, W);
      h.setAttribute('uv', new T.BufferAttribute(U, 2));
      const I0 = Uint16Array.from(a.i),
        I1 = Uint16Array.from(b.i, i => i + c);
      h.setIndex(new T.BufferAttribute(I0, 1));
      h.userData.I = [I0, I1, a.cap ? I0.slice(a.cap[0], a.cap[0] + a.cap[1]) : I1.slice(0, 180)];
      out.push(add(h, this.tex(this.sheet(ob)), 'hair'));
    }
    m.hd.n = out.reduce((s, x) => s + x.geometry.userData.I[0].length, 0);
    return out;
  }
  // рисунок шапки волос для матча: x поперёк головы, y ото лба к затылку. Один раз за игру
  capPic(n) {
    const Q = (this.cp = this.cp || {});
    if (Q[n]) return Q[n];
    const [, x] = mk(512, 256);
    let s = 4711;
    const R = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296),
      ln = (c, w, ...p) => {
        x.strokeStyle = `rgba(${c},${c},${c},.6)`;
        x.lineWidth = w;
        x.beginPath();
        x.moveTo(p[0], p[1]);
        x.quadraticCurveTo(p[2], p[3], p[4], p[5]);
        x.stroke();
      };
    x.fillStyle = n === 'c' ? '#3a3a3a' : '#4a4a4a';
    x.fillRect(0, 0, 512, 256);
    x.lineCap = 'round';
    if (n === 'c')
      for (let i = 0; i < 2600; i++) {
        const a = R() * 512,
          b = R() * 256,
          r = 3 + R() * 4,
          t = R() * 6.3,
          l = 60 + R() * 170 * (0.4 + (0.6 * i) / 2600);
        for (const [c, d] of [
          [l * 0.35, 1.4],
          [l, 0],
        ]) {
          x.strokeStyle = `rgba(${c | 0},${c | 0},${c | 0},.75)`;
          x.lineWidth = 1.9;
          x.beginPath();
          x.arc(a, b + d, r, t, t + 3.9);
          x.stroke();
        }
      }
    else if (n === 'b' || n === 'd') {
      // косы: ряды звеньев, между рядами тёмный пробор
      const z = n === 'b';
      x.fillStyle = '#161616';
      x.fillRect(0, 0, 512, 256);
      const W = z ? 28 : 26;
      for (let i = 0; i < (z ? 19 : 10); i++)
        for (let j = 0; j < (z ? 26 : 52); j++)
          for (const e of [0, 1]) {
            const u = i * W + W / 2 + (e ? 4.5 : -4.5),
              v = j * 10 + (e ? 5 : 0),
              c = 95 + R() * 90;
            x.save();
            z ? x.translate(u, v) : x.translate(v, u);
            x.rotate((e ? 0.55 : -0.55) * (z ? 1 : -1));
            x.fillStyle = `rgb(${c | 0},${c | 0},${c | 0})`;
            x.beginPath();
            z ? x.ellipse(0, 0, 4.6, 7.6, 0, 0, 7) : x.ellipse(0, 0, 7.6, 4.6, 0, 0, 7);
            x.fill();
            x.restore();
          }
    } else
      for (let i = 0; i < 1500; i++) {
        // пучки: у корня темно, к концам светлее и сходятся
        const a = R() * 540 - 14,
          b = R() * 280 - 30,
          l = n === 's' ? 60 + R() * 60 : 24 + R() * 26,
          t = (R() - 0.5) * (n === 's' ? 0.25 : 1.1),
          ex = a + Math.sin(t) * l,
          ey = b + Math.cos(t) * l,
          c = 45 + R() * 175;
        for (let k = 0; k < 4; k++) {
          const o = (k - 1.5) * 2.6;
          ln((c * (0.72 + R() * 0.4)) | 0, 1.1 + R() * 0.8, a + o, b, a + o + (R() - 0.5) * 5, b + l * 0.55, ex + o * 0.25, ey);
        }
      }
    const d = x.getImageData(0, 0, 512, 256).data;
    return (Q[n] = Uint8Array.from({ length: 512 * 256 }, (_, i) => d[i * 4]));
  }
  // лист прядей в цвете: сверху волосы, ниже борода, вся нижняя половина под шапку волос
  sheet(ob) {
    // на общем листе фигуры волосам отведено 341 точку, крупнее рисовать незачем
    const z = 342,
      h = z / 2,
      h1 = Math.round(z * 0.34),
      [c, x] = mk(z),
      d = this.pr || (this.pr = this.px(this.G.prI, 512, 256)),
      I = x.createImageData(z, z),
      D = I.data,
      bc = ob.bc ?? ob.hc,
      dk = 1 - (ob.dk || 0) * 0.07,
      S = HS[ob.hs] || {},
      q0 = this.capPic(S.k === 'c' || S.k === 'a' || S.k === 't' ? 'c' : S.k === 'd' ? 'd' : S.k === 'b' ? 'b' : S.sm || S.up < 0.3 ? 's' : 'r'),
      gy = Math.max(ob.gy || 0, ob.hc === 6 ? 0.4 : 0),
      ux = this.ux || (this.ux = Uint16Array.from({ length: z }, (_, i) => ((i + 0.5) * 512) / z));
    for (let k = 0; k < 2; k++) {
      const A = rgb(HAIR[k ? bc : ob.hc]),
        B = rgb(TIP[k ? bc : (ob.tc ?? ob.hc)]),
        n = k ? h - h1 : h1,
        kk = k ? 1 : dk;
      for (let j = 0; j < n; j++) {
        const v = j / n,
          s0 = ((v * 256) | 0) * 512,
          kv = (0.55 + 0.45 * Math.min(1, v * 3)) * kk;
        let t = (j + k * h1) * z * 4;
        for (let i = 0; i < z; i++, t += 4) {
          const s = (s0 + ux[i]) * 4,
            r = d[s] / 255,
            m = clamp(r * 0.62 + v * 0.42 - 0.12, 0, 1),
            g = gy && (i * 7919) % 101 < gy * 80 ? 0.7 : 0,
            w = (0.62 + 0.75 * r) * kv * (1 - g),
            e = Math.max(0, r - 0.45) * 30 * v + 185 * g;
          D[t] = (A[0] + (B[0] - A[0]) * m) * w + e;
          D[t + 1] = (A[1] + (B[1] - A[1]) * m) * w + e;
          D[t + 2] = (A[2] + (B[2] - A[2]) * m) * w + e;
          D[t + 3] = d[s + 1];
        }
      }
    }
    const A = rgb(HAIR[ob.hc]),
      B = rgb(TIP[S.k === 'c' ? (ob.tc ?? ob.hc) : ob.hc]);
    // без седины цвет зависит только от яркости образца: таблица на 256 значений вместо счёта на каждую точку
    if (!gy) {
      const c4 = new Uint8ClampedArray(1024),
        U = new Uint32Array(c4.buffer),
        O = new Uint32Array(D.buffer);
      for (let v = 0; v < 256; v++) {
        const r = v / 255,
          w = (0.25 + 1.05 * r) * dk,
          m = r * 0.75,
          e = Math.max(0, r - 0.3) * (0.45 + 0.6 * r) * 78;
        for (let y = 0; y < 3; y++) c4[v * 4 + y] = (A[y] + (B[y] - A[y]) * m) * w + e;
        c4[v * 4 + 3] = 255;
      }
      for (let j = 0, q = h * z; j < h; j++) {
        const s0 = ((((j + 0.5) * 256) / h) | 0) * 512;
        for (let i = 0; i < z; i++) O[q++] = U[q0[s0 + ux[i]]];
      }
      x.putImageData(I, 0, 0);
      return c;
    }
    let t = h * z * 4;
    for (let j = 0; j < h; j++) {
      const s0 = (((j + 0.5) * 256) / h) | 0;
      for (let i = 0; i < z; i++, t += 4) {
        const r = q0[s0 * 512 + ux[i]] / 255,
          g = gy && ((i + j * 37) * 7919) % 101 < gy * 60 ? 0.6 : gy * 0.12,
          w = (0.25 + 1.05 * r) * dk * (1 - g),
          m = r * 0.75,
          // блеск пряди: без него чёрные волосы издалека одно пятно
          e = Math.max(0, r - 0.3) * (0.45 + 0.6 * r) * 78 + 185 * g;
        D[t] = (A[0] + (B[0] - A[0]) * m) * w + e;
        D[t + 1] = (A[1] + (B[1] - A[1]) * m) * w + e;
        D[t + 2] = (A[2] + (B[2] - A[2]) * m) * w + e;
        D[t + 3] = 255;
      }
    }
    x.putImageData(I, 0, 0);
    return c;
  }
  px(b, w, h) {
    const [, x] = mk(w, h);
    x.drawImage(b, 0, 0, w, h);
    return x.getImageData(0, 0, w, h).data;
  }
  // раскладка головы для матча: лицу на листе вчетверо больше места, чем в общей раскладке, затылку меньше
  uvm() {
    if (this.um) return this.um;
    const { uv, c, n } = this.G,
      o = (this.um = new Float32Array(n * 2)),
      // ломаная по точкам [откуда, куда]
      br = (P, x) => {
        let i = 0;
        while (i < P.length - 2 && x > P[i + 1][0]) i++;
        const [a, b] = P[i],
          [d, e] = P[i + 1];
        return b + ((x - a) / (d - a)) * (e - b);
      },
      U = [
        [0, 0],
        [0.24, 0.06],
        [0.345, 0.15],
        [0.655, 0.85],
        [0.76, 0.94],
        [1, 1],
      ],
      V = [
        [0, 0],
        [0.24, 0.075],
        [0.3, 0.14],
        [0.6, 0.72],
        [0.715, 0.815],
      ];
    for (let i = 0; i < n; i++) {
      const x = uv[i * 2],
        y = uv[i * 2 + 1],
        k = c[i * 3 + 2] | 0;
      let a = br(U, x),
        b = br(V, y);
      if (k === 1) {
        // глаз
        a = 0.42 + ((x - 0.5) / 0.28) * 0.175;
        b = 0.823 + ((y - 0.72) / 0.28) * 0.175;
      } else if (k > 1 || (y > 0.715 && x > 0.79)) {
        a = 0.605 + ((x - 0.79) / 0.21) * 0.39;
        b = 0.823 + ((y - 0.715) / 0.285) * 0.175;
      } else if (y > 0.715) {
        a = 0.005 + (x / 0.48) * 0.4;
        b = 0.823 + ((y - 0.715) / 0.285) * 0.175;
      }
      o[i * 2] = clamp(a, 0, 1);
      o[i * 2 + 1] = clamp(b, 0, 1);
    }
    return o;
  }
  // где на листе какая точка головы: углы и часть, один раз за игру
  chart(z) {
    if (this.ch && this.ch.z === z) return this.ch;
    const { G } = this,
      { A, c } = G,
      u0 = G.uv,
      uv = this.uvm(),
      o = {
        z,
        t: new Float32Array(z * z),
        p: new Float32Array(z * z),
        k: new Uint8Array(z * z).fill(9),
        e: new Float32Array(z * z),
        a: new Float32Array(z * z),
        f: new Float32Array(z * z),
        h: new Float32Array(z * z),
        o: new Float32Array(z * z),
        v: new Uint16Array(z * z * 3),
        w: new Float32Array(z * z * 2),
        // то же место на исходных картинках кожи
        s: new Uint32Array(z * z),
        x: new Float32Array(z * z),
        y: new Float32Array(z * z),
      },
      ix = A.ix;
    for (let e = 0; e < ix.length; e += 3) {
      const [a, b, d] = [ix[e], ix[e + 1], ix[e + 2]],
        ax = uv[a * 2] * z,
        ay = uv[a * 2 + 1] * z,
        bx = uv[b * 2] * z,
        by = uv[b * 2 + 1] * z,
        dx = uv[d * 2] * z,
        dy = uv[d * 2 + 1] * z,
        D = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(D) < 1e-9) continue;
      const y1 = Math.min(z - 1, Math.ceil(Math.max(ay, by, dy) + 0.6)),
        x1 = Math.min(z - 1, Math.ceil(Math.max(ax, bx, dx) + 0.6));
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, dy) - 0.6)); y <= y1; y++)
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx, dx) - 0.6)); x <= x1; x++) {
          const X = x + 0.5,
            Y = y + 0.5,
            u = ((dx - bx) * (Y - by) - (dy - by) * (X - bx)) / D,
            v = ((ax - dx) * (Y - dy) - (ay - dy) * (X - dx)) / D,
            w = 1 - u - v,
            m = Math.min(u, v, w),
            q = y * z + x;
          if (m < -0.35 || (m < 0 && o.k[q] < 9)) continue;
          o.t[q] = c[a * 3] * u + c[b * 3] * v + c[d * 3] * w;
          o.p[q] = c[a * 3 + 1] * u + c[b * 3 + 1] * v + c[d * 3 + 1] * w;
          o.k[q] = c[a * 3 + 2];
          o.v[q * 3] = a;
          o.v[q * 3 + 1] = b;
          o.v[q * 3 + 2] = d;
          o.w[q * 2] = u;
          o.w[q * 2 + 1] = v;
          const U = u0[a * 2] * u + u0[b * 2] * v + u0[d * 2] * w,
            W = u0[a * 2 + 1] * u + u0[b * 2 + 1] * v + u0[d * 2 + 1] * w;
          o.x[q] = U;
          o.y[q] = W;
          o.s[q] = (clamp((W * z) | 0, 0, z - 1) * z + clamp((U * z) | 0, 0, z - 1)) * 4;
          if (!o.k[q]) o.e[q] = c[a * 3 + 2] * u + c[b * 3 + 2] * v + c[d * 3 + 2] * w;
        }
    }
    for (let q = 0; q < z * z; q++) {
      if (o.k[q]) continue;
      const t = o.t[q],
        x = (t - 0.3) / 0.21,
        y = (o.p[q] + 0.22) / 0.105,
        e = Math.hypot(x, y * (y > 0 ? 0.8 : 1.15));
      o.a[q] = ss(0.35, 0.27, o.e[q]);
      o.f[q] = ss(0.55, 0.85, t);
      // место в таблице линии роста
      o.h[q] = clamp((t / Math.PI) * (LN - 1), 0, LN - 1.001);
      o.o[q] = ss(1.9, 0.75, e) * (y > 0 ? 0.34 : 0.24) + ss(0.95, 0.62, Math.hypot(x * 0.92, y * 1.45)) * 0.34;
    }
    return (this.ch = o);
  }
  // рельеф полной сетки: складки, глазницы, крылья носа и губы. В матче сетка грубая и лицо было гладким,
  // поэтому свет и тень мелкого рельефа ложатся сразу на картинку, на скорость это не влияет
  relief(P, N) {
    const ix = this.G.A.ix,
      n = P.length / 3,
      E = this.ed || (this.ed = (() => {
        const s = new Set();
        for (let i = 0; i < ix.length; i += 3)
          for (let k = 0; k < 3; k++) {
            const a = ix[i + k],
              b = ix[i + ((k + 1) % 3)];
            s.add(a < b ? a * 65536 + b : b * 65536 + a);
          }
        return Uint32Array.from(s);
      })()),
      cv = new Float32Array(n),
      li = new Float32Array(n),
      ct = new Uint8Array(n),
      soft = (q, k) => {
        for (; k--; ) {
          const t = new Float32Array(n);
          for (const e of E) {
            const a = e >>> 16,
              b = e & 65535;
            t[a] += q[b];
            t[b] += q[a];
          }
          for (let i = 0; i < n; i++) if (ct[i]) q[i] = q[i] * 0.4 + (t[i] / ct[i]) * 0.6;
        }
        return q;
      };
    for (const e of E) {
      const a = (e >>> 16) * 3,
        b = (e & 65535) * 3,
        x = P[b] - P[a],
        y = P[b + 1] - P[a + 1],
        z = P[b + 2] - P[a + 2],
        l = Math.hypot(x, y, z) || 1;
      cv[a / 3] += (x * N[a] + y * N[a + 1] + z * N[a + 2]) / l;
      cv[b / 3] -= (x * N[b] + y * N[b + 1] + z * N[b + 2]) / l;
      ct[a / 3]++;
      ct[b / 3]++;
    }
    for (let i = 0; i < n; i++) {
      if (ct[i]) cv[i] /= ct[i];
      li[i] = Math.max(0, N[i * 3 + 1] * 0.72 + N[i * 3 + 2] * 0.69);
    }
    soft(cv, 1);
    const far = soft(li.slice(), 9),
      o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = clamp(1 + (li[i] - far[i]) * 0.55 - Math.max(0, cv[i]) * 1.6 + Math.max(0, -cv[i]) * 0.25, 0.5, 1.22);
    return o;
  }
  // лист головы для матча. Та же формула, что COLOR в golova.js, со светом из углублений
  paint(ob, st, z, rl) {
    const { G } = this,
      C = this.chart(z),
      k = skinOf(G, ob),
      P = (this.pc = this.pc || {}),
      get = n => P[n + z] || (P[n + z] = this.px(G['i_' + n], z, z)),
      a = get('k_' + k),
      M = get('m'),
      Z = get('z'),
      V = get('vs'),
      B = P.br || (P.br = this.px(G.i_br, 512, 768)),
      [c, x] = mk(z),
      I = x.createImageData(z, z),
      D = I.data,
      sk = rgb(SKIN[ob.sk]),
      hc = rgb(HAIR[ob.hc]).map(v => v * 0.72 * (1 - (ob.dk || 0) * 0.05)),
      bc = rgb(HAIR[ob.bc ?? ob.hc]),
      wc = rgb(HAIR[ob.wc ?? ob.hc]),
      bw = wc.map((v, i) => (ob.bd ? (v + bc[i]) / 2 : v) * 0.85),
      // короткая борода светлее: сквозь неё видна кожа
      tb = rgb(TIP[ob.bc ?? ob.hc]),
      kb = ob.bd === 4 ? bw.map((v, i) => v * 0.68 + tb[i] * 0.32) : bw,
      ba0 = ob.bd === 4 ? 0.8 : 0.93,
      ir = rgb(EYE[ob.ec ?? 0]),
      dark = ob.sk > 6,
      red = dark ? [0.94, 0.75, 0.66] : ob.sk > 3 ? [1.0, 0.86, 0.72] : [1.02, 0.8, 0.75],
      br = ob.bw,
      lip = dark ? [0.86, 0.68, 0.68] : [0.9, 0.82, 0.82],
      stb = ob.bd === 1 || ob.bd === 6,
      SH = [0.5, 0.5, 0.54],
      bt = br ? br[0] : (ob.seed || 0) % 6,
      bh = (ob.fem ? 0.16 : 0.25) * (1 + (ob.f?.br || 0) * 0.16) * (br ? 1 + (br[1] || 0) * 0.06 : 1),
      by0 = (br ? (br[5] || 0) * 0.006 : 0) + (ob.pp ? lerp(0.02, (ob.pp[2] / 100 - 0.123) * 1.13, ob.pk ?? 0.3) - 0.02 : 0),
      ar = ob.fem ? 0 : 0.11 - (br ? (br[2] || 0) * 0.016 : 0),
      wa = 0.94 + (br ? Math.min(0, (br[4] || 0) * 0.07) : 0),
      tl = (br ? (br[3] || 0) * 0.015 : ((((ob.seed || 0) >> 3) % 9) - 4) * 0.012) - (ob.fem ? 0 : 0.07),
      bs = (ob.bs ?? 0.4) * (dark ? 0.5 : 1);
    const g0 = 1 / 255 / GREY,
      [s0, s1, s2] = sk.map(v => v * g0),
      [r0, r1, r2] = red.map(v => v - 1),
      [l0, l1, l2] = lip.map(v => v - 1),
      zk = 0.12 + 0.55 * bs,
      b6 = (ob.fem ? 0.07 : 0.066) - by0,
      ek = dark ? 0.5 : 0.85,
      bk = st.ba * (stb ? 0.6 : 1),
      sf = ob.bd === 11 || ob.bd === 7 ? 0.6 : ob.bd === 5 ? 1.1 : 2.1;
    let s = ob.seed || 1;
    for (let i = 0; i < z * z; i++) {
      const K = C.k[i],
        o = i * 4,
        g = C.s[i];
      D[o + 3] = 255;
      if (K === 9) {
        for (let q = 0; q < 3; q++) D[o + q] = sk[q];
        continue;
      }
      let ao = M[g + 2] / 255;
      if (K === 1) {
        const ex = (C.x[i] - 0.64) / 0.28,
          ey = (C.y[i] - 0.86) / 0.28,
          d = Math.hypot(ex, ey),
          f = 0.45 + 0.55 * ss(0, 0.6, ao);
        for (let q = 0; q < 3; q++)
          D[o + q] = (d < 0.074 ? 6 : d < 0.2 ? ir[q] * (d > 0.17 ? 0.5 : 1.05) : [158, 147, 139][q]) * f;
        continue;
      }
      let f = 0.5 + 0.5 * Math.min(1, ao * 1.15);
      if (rl && K < 1) {
        const u = C.w[i * 2],
          v = C.w[i * 2 + 1];
        f *= rl[C.v[i * 3]] * u + rl[C.v[i * 3 + 1]] * v + rl[C.v[i * 3 + 2]] * (1 - u - v);
      }
      if (K > 1) {
        for (let q = 0; q < 3; q++) D[o + q] = a[g + q] * f;
        continue;
      }
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const n = (s / 4294967296) * 0.35 + (V[g] / 255) * 0.65,
        t = C.t[i],
        p = C.p[i],
        zr = Z[g] / 255,
        zg = (Z[g + 1] / 255) * zk,
        ea = C.a[i],
        th = C.h[i],
        ti = th | 0;
      let v0 = s0 * a[g] * (1 + r0 * zg) * (1 + l0 * zr),
        v1 = s1 * a[g + 1] * (1 + r1 * zg) * (1 + l1 * zr),
        v2 = s2 * a[g + 2] * (1 + r2 * zg) * (1 + l2 * zr),
        ha = 0,
        ba = 0;
      // глазница: тень над веком и у переносицы, как на портрете
      if (C.o[i]) {
        const so = C.o[i] * ek * (1 - 0.35 * zr);
        v0 *= 1 - 0.3 * so;
        v1 *= 1 - 0.4 * so;
        v2 *= 1 - 0.44 * so;
      }
      if (t > 0.085 && t < 0.685 && p > -0.4 && p < 0.3) {
        const bx = (t - 0.085) / 0.6,
          by = 0.5 - (p + b6 - (t - 0.36) * tl) / bh - ar * (1 - 5.16 * (bx - 0.56) * (bx - 0.56));
        if (by > 0 && by < 1) {
          // у переносицы бровь редеет, иначе издалека две брови сливаются в одну
          const w = Math.min(wa, (B[((((bt + by) * 128) | 0) * 512 + ((bx * 512) | 0)) * 4] / 255) * 2.3 * ss(0.01, 0.26, bx));
          v0 += (bw[0] * 0.8 - v0) * w;
          v1 += (bw[1] * 0.8 - v1) * w;
          v2 += (bw[2] * 0.8 - v2) * w;
        }
      }
      if (ea) {
        const x0 = st.L ? st.L[ti] : 9,
          dh = (p - x0 - ((st.L ? st.L[ti + 1] : 9) - x0) * (th - ti)) * RAD + (n - 0.5) * 0.5,
          m = 0.8 + 0.4 * n;
        if (dh > -0.35) {
          const fd = C.f[i];
          ha = ss(-0.35, 0.75, dh) * ea * st.a * (1 - fd + fd * (st.fd + (1 - st.fd) * ss(st.f0, st.f1, p))) * (0.72 + 0.4 * n);
          const q = Math.min(0.96, ha);
          v0 += (hc[0] * m - v0) * q;
          v1 += (hc[1] * m - v1) * q;
          v2 += (hc[2] * m - v2) * q;
        }
        if (st.B && p < -0.15 && t < 1.62) {
          ba = beardAt(st.B, t, p, 1, sf) * ea * (1 - ss(0.1, 0.6, zr)) * bk * (0.45 + 0.85 * n);
          if (ba) {
            const q = Math.min(ba0, ba);
            // щетина затемняет кожу, а не закрашивает её
            v0 += ((stb ? v0 * SH[0] : kb[0] * m) - v0) * q;
            v1 += ((stb ? v1 * SH[1] : kb[1] * m) - v1) * q;
            v2 += ((stb ? v2 * SH[2] : kb[2] * m) - v2) * q;
          }
        }
      }
      D[o] = v0 * f * WL[0];
      D[o + 1] = v1 * f * WL[1];
      D[o + 2] = v2 * f * WL[2];
      // сколько здесь волос: по этому числу матч гасит блик
      D[o + 3] = 255 - 70 * Math.min(1, Math.max(ha, ba));
    }
    x.putImageData(I, 0, 0);
    return c;
  }
  tex(c, an = 4) {
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = an;
    return t;
  }
  // картинки, которые нужны и процессору
  async raw(ob) {
    const { G } = this;
    await Promise.all(
      ['k_' + skinOf(G, ob), 'm', 'z', 'br', 'vs']
        .map(async n => (G['i_' + n] = await G.img(n)))
        .concat(G.img('pr').then(b => (G.prI = b)))
    );
  }
  // новая голова на место прежней. o: low матч, mid тоннель и доска, big поры, md выражение
  async fit(S, m, ob, o = {}) {
    const K = this,
      { G } = K,
      me = m.ms.find(x => x.material.name === 'head'),
      st = skinStyle(ob),
      out = x => {
        const i = m.ms.indexOf(x);
        x.removeFromParent();
        x.geometry.dispose();
        x.material.dispose();
        m.morph.splice(i, 1);
        m.ms.splice(i, 1);
      };
    if (o.low) await K.raw(ob);
    const { g, P, N } = K.geo(ob, me, o.md || (o.mid || o.low ? moodOf(ob) : null)),
      par = me.parent;
    let L;
    if (o.low) {
      g.dispose();
      L = K.low(m, me, ob, st, P, N);
      m.hd.K = K;
    } else {
      const A = K.attrs(g),
        mt = await K.wear(S, skinMat({ pores: !o.mid }), ob, st, !o.mid),
        B = me.skeleton.bones,
        I = me.skeleton.boneInverses,
        j = n => B.findIndex(b => b.name === 'Bip01_' + n),
        h = I[j('Head')].clone().invert(),
        bn = ['Head', 'Neck', 'Spine2'].map(j),
        sk = new T.Skeleton(
          bn.map(i => B[i]),
          bn.map(i => I[i].clone().multiply(h))
        );
      g.setIndex(o.mid ? A.near : A.ix);
      if (!o.mid) K.morphs(g);
      const x = new T.SkinnedMesh(g, mt);
      x.name = 'head';
      x.bind(sk, new T.Matrix4());
      x.frustumCulled = false;
      mt.userData.U.uSw.value = o.sweat || 0;
      L = [x];
      if (!o.mid) {
        const D = {};
        Object.keys(MORPH).forEach((k, i) => (D[k] = i));
        x.morphTargetDictionary = D;
        x.morphTargetInfluences = Object.keys(D).map(() => 0);
      }
      const h2 = hair(G, ob, P, N, o.q ?? (o.mid ? -1 : 1));
      // шапка для дальнего плана нужна только матчу
      if (h2.cap) h2.i.splice(h2.cap[0], h2.cap[1]);
      if (h2.i.length) {
        const s = new T.Mesh(strandGeo(G, h2), strandMat(await G.tex(S, 'pr'), await G.tex(S, 'vs')));
        strandSet(s.material, ob);
        s.material.userData.U.uWet.value = o.wet || 0;
        s.name = 'strand';
        s.renderOrder = 1;
        s.frustumCulled = false;
        m.bone.Bip01_Head.add(s);
        (m.st = m.st || []).push(s);
      }
      if (ob.ri) {
        const s = new T.Mesh(rings(G, ob, P), ringMat(ob));
        s.frustumCulled = false;
        m.bone.Bip01_Head.add(s);
        (m.st = m.st || []).push(s);
      }
      const c = o.chest && K.chest(me, ob);
      if (c) L.push(c);
    }
    for (const x of m.ms.filter(x => /^(head|hair|glass)$/.test(x.material.name))) out(x);
    for (const x of L) {
      par.add(x);
      m.ms.push(x);
      m.morph.push(x.morphTargetDictionary || {});
    }
    if (!o.low) gaze(m, L[0].material.userData.U.uEy.value);
    return m;
  }
  // человек в своей одежде: тело прежнее, голова новая. nm: видно близко
  async lyud(S, id, ob, nm, sm, add) {
    const K = this,
      X = Object.create(S, {
        tex: { value: async (u, ...a) => (/_(h|o|nh)\.webp$/.test(u) ? null : S.tex(u, ...a)) },
      }),
      m = await add.call(X, id, nm, sm);
    m.P = S;
    m.ob = ob;
    const low = typeof S.merge === 'function';
    return K.fit(S, m, ob, { low, mid: !low && !nm, q: low || nm ? undefined : 0, chest: ob.fem });
  }
  // ставит в сцену S человека с обликом ob. o: { kit: лист формы, low, q }
  async man(S, ob, o = {}) {
    const K = this,
      kit = await o.kit,
      buf = await K.buf(ob.g, S.bod),
      // Man грузит себя сам, но картинки головы ему не нужны, а модель уже в памяти
      X = Object.create(S, {
        tex: { value: async () => null },
        kn: { value: S.kn || null },
        gl: { value: { loadAsync: () => (S.gl0 || S.gl).parseAsync(buf.slice(0), '') } },
      }),
      m = await Press.prototype.add.call(X, ob.g, o.nm ?? 1, o.sm ?? 0, () => kit);
    m.P = S;
    m.ob = ob;
    m.ld = ob.g; // упрощённое тело для дальнего плана и тени
    // матч сшивает человека в одну сетку, тоннель и доска показывают многих сразу
    const low = o.low && typeof S.merge === 'function';
    K.build(
      m.ms.find(x => x.material.name === 'body'),
      ob.bl || 0,
      // дальние люди тоннеля и доски тоже на простой сетке
      o.hq === -2 ? -1 : low || (o.low && o.sm) ? 0 : 1,
      0,
      kit && kit.lo ? 1 : 0,
      ob.ft
    );
    await K.fit(S, m, ob, { low, mid: o.low && !low, q: o.hq, sweat: o.sweat });
    if (!o.low) for (const x of m.ms) x.castShadow = x.receiveShadow = true;
    return m;
  }
}
// сцена без фона: портреты и большая модель в профиле
export class Studio extends Press {
  constructor(cv, mdir) {
    super(
      (cv.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      }),
      cv),
      ''
    );
    this.mdir = mdir;
    this.r.setClearColor(0, 0);
    this.U = {};
    this.o3 = new T.OrthographicCamera(-0.23, 0.23, 0.23, -0.23, 0.1, 20);
  }
  async init(env, clips) {
    const [e, kn, cb] = await Promise.all([
      this.tex(env, 0, { an: 1, mip: false }),
      this.tex(this.mdir + 'p/body_kn.webp', 0, { up: 1 }),
      fetch(clips).then(r => r.arrayBuffer()),
    ]);
    this.kn = kn;
    this.setClips(cb);
    this.light(e);
    this.sprites();
    this.r.toneMappingExposure = 1.02;
    const L = (l, c, i, x, y, z) => {
      l.color.set(c);
      l.intensity = i;
      l.position.set(x, y, z);
      l.target.position.set(0, 1.6, 0);
      return l;
    };
    // студийный свет: мягкий рисующий спереди сбоку и два ярких контровых по краям лица
    L(this.key, '#FFF9F3', 3.55, 3.1, 3.7, 3.5);
    L(this.kf, '#EAF1FF', 2.6, 4, 2, -2.2);
    const b = this.s.children.filter(x => x.isDirectionalLight && x !== this.key && x !== this.kf)[0];
    L(b, '#EAF1FF', 4.4, -4, 2, -1.9);
    this.s.environmentIntensity = 0.28;
    // тень от носа, бровей, волос и подбородка
    const k = this.key;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFShadowMap;
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, { left: -0.3, right: 0.3, top: 0.32, bottom: -0.3, near: 1, far: 9 });
    k.shadow.bias = -0.0003;
    k.shadow.normalBias = 0.0009;
    k.shadow.radius = 6;
    k.shadow.intensity = 0.72;
  }
  // кадр в метрах: левый край, верх, ширина, высота
  frame(m, R, w, h, yaw = 0, dt = 0, st) {
    // большой портрет рисуется с запасом размера и сжимается: тонкие волосы и края без лесенок
    const ss2 = this.fine ? Math.min(1.5, Math.max(1, 1080 / Math.max(w, h))) : 1,
      W = Math.round(w * ss2),
      H2 = Math.round(h * ss2);
    if (this.cv.width !== W || this.cv.height !== H2) this.size(W, H2);
    m.g.rotation.y = yaw;
    m.bl.visible = false;
    for (const q of this.men) q.g.visible = q === m;
    m.pose(dt);
    if (st) st();
    const c = this.o3;
    c.left = R.x;
    c.right = R.x + R.w;
    c.top = 0;
    c.bottom = -R.h;
    c.position.set(0, R.t, 8);
    c.rotation.set(0, 0, 0);
    c.updateProjectionMatrix();
    // съёмка с двух метров: без перспективы уши и темя выглядят больше, чем на снимке
    if (this.fine) {
      const z0 = 0.09,
        // камера на уровне глаз: снизу у любого лица тяжёлая челюсть, огромные скулы и видны ноздри
        ds = Math.max(1.7, R.w * 2.6, R.h * 1.9),
        hd = m.bone.Bip01_Head,
        y0 = Math.min(R.t, hd ? hd.getWorldPosition(E1).y + 0.075 : R.t - R.h * 0.4),
        nr = 0.3;
      c.position.set(0, y0, z0 + ds);
      c.projectionMatrix.makePerspective((R.x / ds) * nr, ((R.x + R.w) / ds) * nr, ((R.t - y0) / ds) * nr, ((R.t - R.h - y0) / ds) * nr, nr, 20, this.r.coordinateSystem || T.WebGLCoordinateSystem);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
    this.r.render(this.s, c);
    if (ss2 > 1) {
      const [d, x] = (this.dn = this.dn || mk(4));
      d.width = w;
      d.height = h;
      x.imageSmoothingQuality = 'high';
      x.drawImage(this.cv, 0, 0, w, h);
      return d;
    }
    return this.cv;
  }
  // голова без тела для портретов: одно тело на всех, меняются форма, кожа и волосы
  async head(K, ob, z, V, back) {
    const G = K.G,
      big = z > 512;
    this.fine = big;
    if (!this.rig)
      this.rig = (async () => {
        const X = Object.create(this, {
            tex: { value: async () => null },
            gl: {
              value: {
                loadAsync: async () => this.gl.parseAsync((await K.buf('Sports_Male_02')).slice(0), ''),
              },
            },
          }),
          m = await Press.prototype.add.call(X, 'Sports_Male_02', 0, 0, () => mk(4)[0]);
        m.P = this;
        m.at(0, 0, 0);
        m.play('m_idle_neutral_01', { fade: 0 });
        const me = m.ms.find(x => x.material.name === 'head'),
          B = me.skeleton.bones,
          I = me.skeleton.boneInverses,
          j = n => B.findIndex(b => b.name === 'Bip01_' + n),
          h = I[j('Head')].clone().invert(),
          bn = ['Head', 'Neck', 'Spine2'].map(j),
          sk = new T.Skeleton(
            bn.map(i => B[i]),
            bn.map(i => I[i].clone().multiply(h))
          );
        for (const x of m.ms) x.visible = false;
        const x = new T.SkinnedMesh(new T.BufferGeometry(), skinMat());
        x.bind(sk, new T.Matrix4());
        x.frustumCulled = false;
        x.castShadow = x.receiveShadow = true;
        me.parent.add(x);
        const s = new T.Mesh(
          new T.BufferGeometry(),
          strandMat(await G.tex(this, 'pr'), await G.tex(this, 'vs'))
        );
        s.name = 'strand';
        s.renderOrder = 1;
        s.frustumCulled = false;
        s.castShadow = s.receiveShadow = true;
        s.customDepthMaterial = new T.MeshDepthMaterial({
          depthPacking: T.RGBADepthPacking,
          map: s.material.map,
          alphaTest: 0.4,
          side: T.DoubleSide,
        });
        m.bone.Bip01_Head.add(s);
        // плотность в зелёном канале листа
        s.customDepthMaterial.onBeforeCompile = q => {
          q.vertexShader = q.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec3 aS;varying float vk;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvk=aS.z;');
          q.fragmentShader = q.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vk;')
            .replace('#include <map_fragment>', 'if(vk>2.5)discard;diffuseColor.a=texture2D(map,vMapUv).g;');
        };
        // тело общее: сложение меняет сетку, форма приходит готовым листом
        const b = m.ms.find(x => x.material.name === 'body');
        b.receiveShadow = true;
        const M = [x.material, skinMat({ pores: 1 })];
        return { m, me, x, s, b, bg: { 0: b.geometry }, kt: new Map(), M };
      })();
    const { m, me, x, s, M, b } = await this.rig;
    b.visible = false;
    const st = skinStyle(ob),
      // кто улыбается на снимках, улыбается и в карточке
      g0 = (ob.sm || 0) / 10,
      zu = Math.min(1.08, Math.max(0.6, g0 * 1.4)),
      // улыбка у каждого своя: шире или уже, рот открыт больше или меньше
      zs = ((ob.seed || 0) >>> 3) % 5,
      zp = [1, 0.82, 1.12, 0.92, 1.05][zs],
      zo = [1, 1.12, 0.86, 1.2, 0.92][zs],
      md = ob.md || MOOD[ob.em] || (g0 > 0.35 ? { ...moodOf(ob), zub: 1, pull: 0.28 * zu * zp, part: 0.42 * zu * zo, retr: 0.4 * zu * zp, elev: 0.15, slit: 0.2 * zu, bout: 0.1 } : moodOf(ob)),
      { g, P, N } = K.geo(ob, me, md);
    K.attrs(g);
    g.setIndex(big ? K.at.ix : md && md.zub ? K.at.zub : K.at.near);
    const mt = await K.wear(this, M[big ? 1 : 0], ob, st, big),
      h = hair(G, ob, P, N, big ? 2 : 0, { dt: !V || V.w < 0.75 ? 1 : V.w < 1.1 && V.h < 1.2 ? 0.6 : 0.4, bk: back || !V ? 1 : 0 });
    x.geometry.dispose();
    s.geometry.dispose();
    x.geometry = g;
    x.material = mt;
    s.visible = h.i.length > 0;
    // маленький портрет: без карты теней, затенение уже лежит в рисунке кожи
    this.key.castShadow = x.receiveShadow = s.receiveShadow = big;
    if (s.visible) s.geometry = strandGeo(G, h);
    s.material.userData.fine = big;
    strandSet(s.material, ob);
    mt.userData.U.uBf.value = big ? 1 : 0;
    const R = await this.rig;
    if (R.ri) {
      R.ri.removeFromParent();
      R.ri.geometry.dispose();
      R.ri.material.dispose();
      R.ri = null;
    }
    if (ob.ri && big) {
      R.ri = new T.Mesh(rings(G, ob, P), ringMat(ob));
      R.ri.frustumCulled = false;
      m.bone.Bip01_Head.add(R.ri);
    }
    return m;
  }
  // игрок в форме целиком: голова, шея и ткань в одном свете. kit { key, cv() } лист формы, V вид из bust.js
  async bust(K, ob, kit, V, w, h, back) {
    const m = await this.head(K, ob, V.z, V, back),
      R = await this.rig,
      { b, bg, kt } = R,
      bl = ob.bl || 0;
    let t = kt.get(kit.key);
    if (!t) {
      kt.set(kit.key, (t = this.cvt(kit.cv())));
      // листы больших портретов тяжёлые: в памяти только последние
      while (kt.size > 4) {
        const k = kt.keys().next().value;
        kt.get(k).dispose();
        kt.delete(k);
      }
    }
    // в маленьком портрете видны только плечи, сетка там реже
    const top = V.w > 0.7 ? 0 : 1,
      q = V.z > 512 ? 2 : 1,
      lo = !top && t.image.lo ? 1 : 0,
      gk = [bl, q, top, lo, ob.ft || 0].join('|');
    if (!bg[gk]) {
      b.geometry = bg[0];
      K.build(b, bl, q, top, lo, ob.ft);
      bg[gk] = b.geometry;
    }
    b.geometry = bg[gk];
    b.userData.tk.uLo.value = lo;
    b.userData.tk.uFo.value = q > 1 ? 1 : 0.7;
    b.material.map = t;
    b.visible = true;
    const k = this.key;
    k.castShadow = R.x.receiveShadow = R.s.receiveShadow = true;
    const f = V.w > 0.7 ? 1.1 : 0.42,
      c = k.shadow.camera;
    if (c.right !== f) {
      Object.assign(c, { left: -f, right: f, top: f, bottom: -f });
      c.updateProjectionMatrix();
    }
    return this.frame(m, V, w, h, 0, 0, () => stance(m, ob, R.x.material.userData.U.uEy.value, back));
  }
  drop(m) {
    m.g.removeFromParent();
    m.bl.removeFromParent();
    this.men = this.men.filter(x => x !== m);
    const own = Object.values(this.kz || {});
    Promise.all(own).then(L => {
      for (const x of m.ms.concat(m.st || [])) {
        x.geometry.dispose();
        for (const k of ['map', 'normalMap', 'roughnessMap'])
          if (x.material[k] && x.material[k] !== this.kn && !L.includes(x.material[k]))
            x.material[k].dispose();
        x.material.dispose();
        if (x.skeleton) x.skeleton.dispose();
      }
    });
  }
}
