// Облик игрока: новая голова (golova.js) и волосы лентами (pryadi.js) на теле в форме.
// Kit собирает человека для любой сцены, Studio рисует портреты и модель на странице «Внешность».
import * as T from 'three';
import { Press } from './press.entry.js';
import {
  Golovy,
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
  at,
  beardAt,
} from './golova.js';
import { hair, strandGeo, strandMat, strandSet, skinStyle } from './pryadi.js';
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
      E3.set(0, 1, 0).applyQuaternion(EQ);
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
    a1 = back ? Math.PI + sd * 0.5 : sd * (0.13 + 0.07 * r(3)),
    face = () => {
      h.getWorldQuaternion(EQ);
      return E3.set(0, 1, 0).applyQuaternion(EQ);
    },
    Y = new V3(0, 1, 0);
  m.g.position.set(0, m.fy || 0, 0);
  m.g.rotation.set(0, a0, r(4) * 0.018);
  m.g.updateMatrixWorld(true);
  let d = a1 - Math.atan2(face().x, E3.z);
  d = Math.atan2(Math.sin(d), Math.cos(d));
  turn(n, Y, d * 0.4);
  turn(h, Y, d * 0.6);
  // подбородок чуть приподнят, голова чуть набок
  const p = Math.asin(clamp(face().y, -1, 1)),
    X = new V3(E3.z, 0, -E3.x);
  turn(h, X, p - (0.035 + 0.035 * r(5)));
  turn(h, face().clone(), r(6) * 0.075);
  h.getWorldPosition(E1);
  m.g.position.x = -E1.x + sd * 0.012;
  m.g.updateMatrixWorld(true);
  // глаза смотрят в камеру, а не вслед за носом
  if (!back) {
    face();
    U.x = -Math.sin(clamp(-Math.atan2(E3.x, E3.z), -0.3, 0.3)) * 0.5;
    U.y = Math.sin(clamp(0.02 - Math.asin(clamp(E3.y, -1, 1)), -0.2, 0.2)) * 0.5;
  }
}
// на поле свет холоднее, чем в студии: лица чуть теплее
const WM = [1.07, 1.01, 0.95];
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
  // сложение: тело чуть толще или тоньше по нормали, стопы и кисти прежние
  build(me, b) {
    if (!me || !b) return;
    const G = me.geometry.clone(),
      P = G.attributes.position,
      N = G.attributes.normal,
      n = P.count,
      A = new Float32Array(n * 3),
      B = me.skeleton.bones,
      J = G.attributes.skinIndex,
      W = G.attributes.skinWeight,
      k = B.map(x =>
        /UpperArm|Clavicle/.test(x.name)
          ? 1.15
          : /Spine[12]?$|Spine1|Spine2/.test(x.name)
            ? 1.2
            : /Forearm|Thigh/.test(x.name)
              ? 0.7
              : /Calf|Pelvis|Spine/.test(x.name)
                ? 0.5
                : 0
      ),
      M = me.skeleton.boneInverses[B.findIndex(x => x.name === 'Bip01_Head')].clone().multiply(me.bindMatrix),
      I = M.clone().invert(),
      v = new V3(),
      q = new V3(),
      R = new T.Matrix3().getNormalMatrix(M),
      key = new Map(),
      sum = [];
    // на швах нормали складываются, иначе ткань разойдётся
    const id = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i);
      const s = `${Math.round(v.x * 5000)}|${Math.round(v.y * 5000)}|${Math.round(v.z * 5000)}`;
      let g = key.get(s);
      if (g === undefined) key.set(s, (g = sum.push(new V3()) - 1));
      id[i] = g;
      sum[g].add(q.fromBufferAttribute(N, i));
    }
    for (const s of sum) s.applyMatrix3(R).normalize();
    for (let i = 0; i < n; i++) {
      let w = 0;
      for (let z = 0; z < 4; z++) w += k[J.getComponent(i, z)] * W.getComponent(i, z);
      v.fromBufferAttribute(P, i)
        .applyMatrix4(M)
        .addScaledVector(sum[id[i]], w * b * 0.9)
        .applyMatrix4(I)
        .toArray(A, i * 3);
    }
    G.setAttribute('position', new T.BufferAttribute(A, 3));
    me.geometry = G;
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
      m.normalScale.set(0.62, 0.62);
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
      bn = G.bone(N, 1);
    for (let i = 0; i < n; i++) {
      const j = L[i];
      for (let k = 0; k < 3; k++) {
        p[i * 3 + k] = bp[j * 3 + k];
        q[i * 3 + k] = bn[j * 3 + k];
        si[i * 4 + k] = jj[k];
        sw[i * 4 + k] = G.sw[j * 4 + k];
      }
      u[i * 2] = G.uv[j * 2];
      u[i * 2 + 1] = G.uv[j * 2 + 1];
    }
    const g = new T.BufferGeometry();
    put(g, p, q);
    skin(g, si, sw);
    g.setAttribute('uv', new T.BufferAttribute(u, 2));
    g.setIndex(new T.BufferAttribute(A.l0, 1));
    g.userData.I = [A.l0, A.l1, A.l2];
    const out = [add(g, this.tex(this.paint(ob, st, 384)), 'head')];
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
        U[i * 2 + 1] = (uu[i * 2 + 1] % 1.0001) * 0.49 + (cc[i * 3 + 2] > 0.5 ? 0.505 : 0.005);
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
    return out;
  }
  // лист прядей в цвете: сверху волосы, снизу борода
  sheet(ob) {
    const [c, x] = mk(512),
      d = this.pr || (this.pr = this.px(this.G.prI, 512, 256)),
      I = x.createImageData(512, 512),
      bc = ob.bc ?? ob.hc,
      gy = Math.max(ob.gy || 0, ob.hc === 6 ? 0.4 : 0);
    for (let k = 0; k < 2; k++) {
      const A = rgb(HAIR[k ? bc : ob.hc]),
        B = rgb(TIP[k ? bc : ob.hc]);
      for (let j = 0; j < 256; j++)
        for (let i = 0; i < 512; i++) {
          const s = (j * 512 + i) * 4,
            t = ((j + k * 256) * 512 + i) * 4,
            r = d[s] / 255,
            v = j / 256,
            m = clamp(r * 0.62 + v * 0.42 - 0.12, 0, 1),
            w = (0.62 + 0.75 * r) * (0.55 + 0.45 * Math.min(1, v * 3)),
            g = i >= 384 && i < 448 ? gy * 0.36 : gy && (i * 7919) % 101 < gy * 80 ? 0.7 : 0;
          for (let q = 0; q < 3; q++) I.data[t + q] = (A[q] + (B[q] - A[q]) * m) * w * (1 - g) + 185 * g;
          // седьмая полоса без просветов: ею красится шапка волос для дальнего вида
          I.data[t + 3] = i >= 384 && i < 448 ? 255 : d[s + 1];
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
  // где на листе какая точка головы: углы и часть, один раз за игру
  chart(z) {
    if (this.ch && this.ch.z === z) return this.ch;
    const { G } = this,
      { A, uv, c } = G,
      o = {
        z,
        t: new Float32Array(z * z),
        p: new Float32Array(z * z),
        k: new Uint8Array(z * z).fill(9),
        e: new Float32Array(z * z),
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
          if (!o.k[q]) o.e[q] = c[a * 3 + 2] * u + c[b * 3 + 2] * v + c[d * 3 + 2] * w;
        }
    }
    return (this.ch = o);
  }
  // лист головы для матча. Та же формула, что COLOR в golova.js, со светом из углублений
  paint(ob, st, z) {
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
      hc = rgb(HAIR[ob.hc]).map(v => v * 0.72),
      bc = rgb(HAIR[ob.bc ?? ob.hc]),
      wc = rgb(HAIR[ob.wc ?? ob.hc]),
      bw = wc.map((v, i) => (ob.bd ? (v + bc[i]) / 2 : v) * 0.85),
      ir = rgb(EYE[ob.ec ?? 0]),
      dark = ob.sk > 6,
      red = dark ? [0.94, 0.72, 0.66] : [1.02, 0.8, 0.75],
      lip = dark ? [0.84, 0.7, 0.7] : [0.88, 0.9, 0.9],
      bt = (ob.seed || 0) % 6,
      bh = (ob.fem ? 0.16 : 0.225) * (1 + (ob.f?.br || 0) * 0.16),
      tl = ((((ob.seed || 0) >> 3) % 9) - 4) * 0.012,
      bs = (ob.bs ?? 0.4) * (dark ? 0.5 : 1);
    let s = ob.seed || 1;
    for (let i = 0; i < z * z; i++) {
      const K = C.k[i],
        o = i * 4;
      D[o + 3] = 255;
      if (K === 9) {
        for (let q = 0; q < 3; q++) D[o + q] = sk[q];
        continue;
      }
      let ao = M[o + 2] / 255;
      if (K === 1) {
        const ex = ((i % z) + 0.5) / z / 0.28 - 0.64 / 0.28,
          ey = (((i / z) | 0) + 0.5) / z / 0.28 - 0.86 / 0.28,
          d = Math.hypot(ex, ey),
          f = 0.45 + 0.55 * ss(0, 0.6, ao);
        for (let q = 0; q < 3; q++)
          D[o + q] = (d < 0.074 ? 6 : d < 0.2 ? ir[q] * (d > 0.17 ? 0.5 : 1.05) : [196, 184, 176][q]) * f;
        continue;
      }
      const f = 0.5 + 0.5 * Math.min(1, ao * 1.15);
      if (K > 1) {
        for (let q = 0; q < 3; q++) D[o + q] = a[o + q] * f;
        continue;
      }
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const n = (s / 4294967296) * 0.35 + (V[o] / 255) * 0.65,
        t = C.t[i],
        p = C.p[i],
        zr = Z[o] / 255,
        zg = (Z[o + 1] / 255) * (0.12 + 0.55 * bs),
        bx = (t - 0.085) / 0.6,
        by =
          0.5 -
          (p + (ob.fem ? 0.07 : 0.092) - (t - 0.36) * tl) / bh -
          (ob.fem ? 0 : 0.11) * (1 - 5.16 * (bx - 0.56) * (bx - 0.56)),
        dh = (p - at(st.L, t)) * RAD + (n - 0.5) * 0.5,
        fd = ss(0.55, 0.85, t);
      let w = 0;
      if (bx > 0 && bx < 1 && by > 0 && by < 1)
        w = B[((((bt + by) * 128) | 0) * 512 + ((bx * 512) | 0)) * 4] / 255;
      const ea = ss(0.35, 0.27, C.e[i]),
        ha =
          ss(-0.35, 0.75, dh) *
          ea *
          st.a *
          (1 - fd + fd * (st.fd + (1 - st.fd) * ss(st.f0, st.f1, p))) *
          (0.72 + 0.4 * n),
        ba = st.B
          ? beardAt(st.B, t, p) *
            ea *
            (1 - ss(0.1, 0.6, zr)) *
            st.ba *
            (ob.bd === 1 || ob.bd === 6 ? 0.62 : 1) *
            (0.72 + 0.4 * n)
          : 0;
      for (let q = 0; q < 3; q++) {
        let v = ((sk[q] * a[o + q]) / 255 / GREY) * (1 + (red[q] - 1) * zg) * (1 + (lip[q] - 1) * zr);
        v += (bw[q] - v) * Math.min(0.94, w);
        v += (hc[q] * (0.8 + 0.4 * n) - v) * Math.min(0.96, ha);
        v += (bw[q] * (0.8 + 0.4 * n) - v) * Math.min(0.93, ba);
        D[o + q] = v * f * WM[q];
      }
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
        s.renderOrder = -1;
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
      buf = await K.buf(ob.g, S.bod),
      // Man грузит себя сам, но картинки головы ему не нужны, а модель уже в памяти
      X = Object.create(S, {
        tex: { value: async () => null },
        kn: { value: S.kn || null },
        gl: { value: { loadAsync: () => (S.gl0 || S.gl).parseAsync(buf.slice(0), '') } },
      }),
      m = await Press.prototype.add.call(X, ob.g, o.nm ?? 1, o.sm ?? 0, () => o.kit);
    m.P = S;
    m.ob = ob;
    m.ld = ob.g; // упрощённое тело для дальнего плана и тени
    K.build(
      m.ms.find(x => x.material.name === 'body'),
      ob.bl || 0
    );
    // матч сшивает человека в одну сетку, тоннель и доска показывают многих сразу
    const low = o.low && typeof S.merge === 'function';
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
    L(this.key, '#FFF1E0', 2.55, 3.8, 3.5, 3.6);
    L(this.kf, '#DCE7FF', 0.5, -4, 2.2, 3.2);
    const b = this.s.children.filter(x => x.isDirectionalLight && x !== this.key && x !== this.kf)[0];
    L(b, '#DCE8FF', 2.2, -3.4, 3.2, -4.2);
    this.s.environmentIntensity = 0.52;
    // тень от носа, бровей, волос и подбородка
    const k = this.key;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFShadowMap;
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    Object.assign(k.shadow.camera, { left: -0.3, right: 0.3, top: 0.32, bottom: -0.3, near: 1, far: 9 });
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.002;
    k.shadow.radius = 5;
  }
  // кадр в метрах: левый край, верх, ширина, высота
  frame(m, R, w, h, yaw = 0, dt = 0, st) {
    if (this.cv.width !== w || this.cv.height !== h) this.size(w, h);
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
    this.r.render(this.s, c);
    return this.cv;
  }
  // голова без тела для портретов: одно тело на всех, меняются форма, кожа и волосы
  async head(K, ob, z) {
    const G = K.G,
      big = z > 512;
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
        s.renderOrder = -1;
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
        return { m, me, x, s, b, bg: [b.geometry], kt: new Map(), M: [x.material, skinMat({ pores: 1 })] };
      })();
    const { m, me, x, s, M, b } = await this.rig;
    b.visible = false;
    const st = skinStyle(ob),
      { g, P, N } = K.geo(ob, me, MOOD[ob.em] || moodOf(ob));
    K.attrs(g);
    g.setIndex(big ? K.at.ix : K.at.near);
    const mt = await K.wear(this, M[big ? 1 : 0], ob, st, big),
      h = hair(G, ob, P, N, big ? 2 : 0);
    x.geometry.dispose();
    s.geometry.dispose();
    x.geometry = g;
    x.material = mt;
    s.visible = h.i.length > 0;
    // маленький портрет: без карты теней, затенение уже лежит в рисунке кожи
    this.key.castShadow = x.receiveShadow = s.receiveShadow = big;
    if (s.visible) s.geometry = strandGeo(G, h);
    strandSet(s.material, ob);
    return m;
  }
  // игрок в форме целиком: голова, шея и ткань в одном свете. kit { key, cv() } лист формы, V вид из bust.js
  async bust(K, ob, kit, V, w, h, back) {
    const m = await this.head(K, ob, V.z),
      R = await this.rig,
      { b, bg, kt } = R,
      bl = ob.bl || 0;
    if (!bg[bl + 3]) {
      b.geometry = bg[0];
      if (bl) K.build(b, bl);
      bg[bl + 3] = b.geometry;
    }
    b.geometry = bg[bl + 3];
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
