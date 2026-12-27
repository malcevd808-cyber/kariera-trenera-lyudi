// Тело футболиста: сетка гуще там, где видны углы, плечи и икры спортсмена, рукав и шорты свободнее.
// Все тела P_*.glb одной сетки, поэтому готовые тела общие: по одному на сложение и густоту.
import * as T from 'three';
const ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  gs = (x, m, s) => Math.exp(-(((x - m) / s) ** 2)),
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// место на развёртке тела: 1 футболка, 2 рукав, 3 шорты, 4 бедро, 5 гетра, 6 рука, 7 бутса, 0 изнанка края
const part = (u, v) => {
  u = Math.min(u, 1 - u);
  if (u > 0.355 && v > 0.18) return 1;
  if (u > 0.262 && v > 0.39 && v < 0.698) return 2;
  if (u > 0.285 && v >= 0.698) return 0;
  if (v > 0.793) return 3;
  if (v > 0.694) return 4;
  if (v > 0.46 && u < 0.262) return 5;
  return u > 0.21 && v < 0.29 ? 7 : 6;
};
// сантиметры позы привязки: x вбок, y вверх, z вперёд
export function canon(me, H) {
  const j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'),
    m = H.hb;
  return new T.Matrix4()
    .set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1)
    .invert()
    .multiply(me.skeleton.boneInverses[j])
    .multiply(me.bindMatrix);
}
const PARTS = [/^[LR]_(Upper|Fore)/, /^[LR]_(Hand|Finger)/, /^[LR]_(Thigh|Calf)/, /^[LR]_(Foot|Toe)/],
  joint = (me, C, n) => {
    const j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_' + n),
      M = new T.Matrix4().multiplyMatrices(me.skeleton.boneInverses[j], me.bindMatrix).invert();
    return new T.Vector3().setFromMatrixPosition(M.premultiply(C));
  };
// bl сложение -2…3, q густота: -1 как была, 0 матч, 1 сцены, 2 портрет, top: только выше пояса
// lo: низкие гетры, резинки под коленом нет. ft: форма на размер больше, 0…2
export function telo(me, H, bl, q, top, lo, ft = 0) {
  const g = me.geometry,
    C = canon(me, H),
    n0 = g.attributes.position.count,
    A = g.attributes,
    B = me.skeleton.bones,
    v = new T.Vector3(),
    P = [],
    U = [],
    S = [], // четыре кости и четыре веса
    N0 = [];
  const R = new T.Matrix3().getNormalMatrix(C);
  for (let i = 0; i < n0; i++) {
    v.fromBufferAttribute(A.position, i).applyMatrix4(C);
    P.push(v.x, v.y, v.z);
    v.fromBufferAttribute(A.normal, i).applyMatrix3(R).normalize();
    N0.push(v.x, v.y, v.z);
    U.push(A.uv.getX(i), A.uv.getY(i));
    for (let z = 0; z < 4; z++) S.push(A.skinIndex.getComponent(i, z), A.skinWeight.getComponent(i, z));
  }
  // w: точки одного места, o: точки одного места и одной гладкой поверхности
  const w = [],
    o = [];
  {
    const a = new Map();
    for (let i = 0; i < n0; i++) {
      const k = `${Math.round(P[i * 3] * 40)}|${Math.round(P[i * 3 + 1] * 40)}|${Math.round(P[i * 3 + 2] * 40)}`,
        L = a.get(k);
      if (!L) {
        a.set(k, [i]);
        w.push(i);
        o.push(i);
        continue;
      }
      w.push(L[0]);
      const s = L.find(
        j =>
          o[j] === j &&
          N0[i * 3] * N0[j * 3] + N0[i * 3 + 1] * N0[j * 3 + 1] + N0[i * 3 + 2] * N0[j * 3 + 2] > 0.35
      );
      o.push(s === undefined ? i : s);
      L.push(i);
    }
  }
  // нормаль гладкой поверхности: средняя, чтобы середина ребра легла на дугу
  const N = N0.slice().fill(0);
  for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) N[o[i] * 3 + k] += N0[i * 3 + k];
  for (let i = 0; i < n0; i++) {
    if (o[i] !== i) continue;
    const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
    for (let k = 0; k < 3; k++) N[i * 3 + k] /= l;
  }
  let I = Array.from(g.index.array);
  const add = (a, b, p, no, wi, oi) => {
    const i = P.length / 3;
    P.push(...p);
    N.push(...no);
    U.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2);
    // веса: четыре самых сильных из двух концов
    const m = new Map();
    for (const e of [a, b])
      for (let z = 0; z < 4; z++)
        m.set(S[e * 8 + z * 2], (m.get(S[e * 8 + z * 2]) || 0) + S[e * 8 + z * 2 + 1] / 2);
    const L = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4),
      s = L.reduce((x, y) => x + y[1], 0) || 1;
    for (let z = 0; z < 4; z++) S.push(L[z] ? L[z][0] : 0, L[z] ? L[z][1] / s : 0);
    w.push(wi < 0 ? i : wi);
    o.push(oi < 0 ? i : oi);
    return i;
  };
  const split = len => {
    const E = new Map(), // ребро по местам: резать ли
      M = new Map(), // середина по точкам
      MW = new Map(),
      MO = new Map(),
      cut = (a, b) => {
        const x = w[a],
          y = w[b],
          k = x < y ? x * 1e6 + y : y * 1e6 + x;
        let r = E.get(k);
        if (r === undefined) {
          const u = (U[a * 2] + U[b * 2]) / 2,
            t = (U[a * 2 + 1] + U[b * 2 + 1]) / 2,
            z = part(u, t);
          r =
            Math.hypot(P[x * 3] - P[y * 3], P[x * 3 + 1] - P[y * 3 + 1], P[x * 3 + 2] - P[y * 3 + 2]) >
            (z === 7 ? 9 : len);
          E.set(k, r);
        }
        return r;
      },
      mid = (a, b) => {
        const k = a < b ? a * 1e6 + b : b * 1e6 + a;
        let r = M.get(k);
        if (r !== undefined) return r;
        const x = w[a],
          y = w[b],
          kw = x < y ? x * 1e6 + y : y * 1e6 + x,
          oa = o[a],
          ob = o[b],
          ko = oa < ob ? oa * 1e6 + ob : ob * 1e6 + oa,
          W = MW.get(kw),
          O = MO.get(ko),
          no = [0, 1, 2].map(i => N[oa * 3 + i] + N[ob * 3 + i]),
          l = Math.hypot(...no) || 1;
        let p;
        if (W !== undefined) p = [P[W * 3], P[W * 3 + 1], P[W * 3 + 2]];
        else {
          // середина приподнята к касательным плоскостям концов: угловатый круг становится круглым
          const c = [0, 1, 2].map(i => (P[a * 3 + i] + P[b * 3 + i]) / 2),
            d = [0, 1, 2].map(i => P[b * 3 + i] - P[a * 3 + i]),
            e = Math.hypot(...d),
            q0 = d[0] * N[oa * 3] + d[1] * N[oa * 3 + 1] + d[2] * N[oa * 3 + 2],
            q1 = -(d[0] * N[ob * 3] + d[1] * N[ob * 3 + 1] + d[2] * N[ob * 3 + 2]),
            f = 0.5 * 0.62;
          p = c.map((z, i) => z - f * 0.5 * (q0 * N[oa * 3 + i] + q1 * N[ob * 3 + i]));
          const h = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
          if (h > e * 0.16) p = c.map((z, i) => z + ((p[i] - z) * e * 0.16) / h);
        }
        r = add(
          a,
          b,
          p,
          no.map(z => z / l),
          W === undefined ? -1 : W,
          O === undefined ? -1 : O
        );
        M.set(k, r);
        if (W === undefined) MW.set(kw, r);
        if (O === undefined) MO.set(ko, r);
        return r;
      },
      J = [];
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i],
        b = I[i + 1],
        c = I[i + 2],
        x = cut(a, b),
        y = cut(b, c),
        z = cut(c, a),
        k = x + y + z;
      if (!k) J.push(a, b, c);
      else if (k === 3) {
        const p = mid(a, b),
          q = mid(b, c),
          r = mid(c, a);
        J.push(a, p, r, p, b, q, r, q, c, p, q, r);
      } else {
        // поворачиваем треугольник, чтобы случай был один
        const r = k === 1 ? (x ? 0 : y ? 1 : 2) : !z ? 0 : !x ? 1 : 2,
          [A, D, F] = [
            [a, b, c],
            [b, c, a],
            [c, a, b],
          ][r],
          p = mid(A, D);
        if (k === 1) J.push(A, p, F, p, D, F);
        else {
          const s = mid(D, F);
          J.push(p, D, s, A, p, s, A, s, F);
        }
      }
    }
    I = J;
  };
  if (top) {
    const J = [];
    for (let i = 0; i < I.length; i += 3)
      if (Math.max(P[I[i] * 3 + 1], P[I[i + 1] * 3 + 1], P[I[i + 2] * 3 + 1]) > 118)
        J.push(I[i], I[i + 1], I[i + 2]);
    I = J;
  }
  if (q > 1) {
    split(3.4);
    split(2.2);
    split(1.7);
  } else if (q > 0) {
    split(4);
    split(3);
  } else if (q === 0) split(7.5);
  const n = P.length / 3,
    W = i => w[i];
  // ткань и гетры: точка помнит, на какой детали лежит
  const cl = new Uint8Array(n),
    sk = new Uint8Array(n);
  for (let i = 0; i < I.length; i += 3) {
    const z = part(
      (U[I[i] * 2] + U[I[i + 1] * 2] + U[I[i + 2] * 2]) / 3,
      (U[I[i] * 2 + 1] + U[I[i + 1] * 2 + 1] + U[I[i + 2] * 2 + 1]) / 3
    );
    for (let k = 0; k < 3; k++) {
      if (z >= 1 && z <= 3) cl[W(I[i + k])] = z;
      if (z === 5) sk[W(I[i + k])] |= 1;
      if (z === 4) sk[W(I[i + k])] |= 2;
    }
  }
  const J3 = {};
  for (const a of ['L', 'R'])
    for (const b of ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot'])
      J3[a + b] = joint(me, C, a + '_' + b);
  const kind = B.map(b => {
    const z = b.name.replace(/^Bip01_/, '');
    // 1 рука, 2 кисть, 3 нога, 4 стопа, 0 корпус
    return 1 + PARTS.findIndex(r => r.test(z));
  });
  const D = new Float32Array(n * 3),
    seg = (a, b, x, y, z) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        dz = b.z - a.z,
        l2 = dx * dx + dy * dy + dz * dz,
        t = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / l2;
      return [t, x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t];
    };
  for (let i = 0; i < n; i++) {
    if (w[i] !== i) continue;
    const x = P[i * 3],
      y = P[i * 3 + 1],
      z = P[i * 3 + 2],
      X = Math.abs(x),
      sd = x < 0 ? 'R' : 'L',
      kx = J3.LThigh.x > 0 === x > 0 ? 'L' : 'R',
      c = cl[i],
      W4 = [0, 0, 0, 0, 0];
    for (let k = 0; k < 4; k++) W4[kind[S[i * 8 + k * 2]]] += S[i * 8 + k * 2 + 1];
    let dx = 0,
      dy = 0,
      dz = 0;
    const wa = W4[1],
      wl = W4[3],
      wt = W4[0];
    if (wa > 0.01) {
      // рука
      const a = seg(J3[kx + 'UpperArm'], J3[kx + 'Forearm'], x, y, z),
        b = seg(J3[kx + 'Forearm'], J3[kx + 'Hand'], x, y, z),
        up = b[0] < 0.02 && a[0] < 1.02,
        s = up ? a : b,
        r = Math.hypot(s[1], s[2], s[3]) || 1,
        out = (s[1] * Math.sign(x) * 0.62 + s[2] * 0.78) / r;
      let k;
      if (up) {
        k = 0.085 * bl * ss(-0.15, 0.25, a[0]);
        k += 0.1 * gs(a[0], 0.16, 0.2) * ss(-0.35, 0.8, out); // дельта
        k += c ? 0 : 0.07 * gs(a[0], 0.62, 0.22);
        if (c) k += ((0.2 + 0.09 * ft) * ss(0.3, 0.72, a[0]) + 0.05) * (r < 8 ? 1 : 8 / r); // рукав свободный
      } else {
        k = 0.055 * bl * (1 - 0.5 * ss(0.5, 1, b[0]));
        k += 0.15 * gs(b[0], 0.2, 0.17) - 0.03 * ss(0.75, 1, b[0]);
      }
      dx += s[1] * k * wa;
      dy += s[2] * k * wa;
      dz += s[3] * k * wa;
    }
    if (wl > 0.01) {
      const a = seg(J3[kx + 'Thigh'], J3[kx + 'Calf'], x, y, z),
        b = seg(J3[kx + 'Calf'], J3[kx + 'Foot'], x, y, z),
        up = y > J3[kx + 'Calf'].y,
        s = up ? a : b,
        r = Math.hypot(s[1], s[3]) || 1,
        bk = -s[3] / r;
      let k;
      if (up) {
        k = 0.055 * bl * ss(0, 0.2, a[0]);
        if (c) k += (0.13 + 0.09 * ft) * ss(0.25, 0.72, a[0]) + 0.02;
        else k += 0.08 * gs(a[0], 0.6, 0.2) - 0.02 * gs(a[0], 0.95, 0.08);
      } else {
        k = 0.05 * bl * (1 - ss(0.6, 0.95, b[0]));
        k += (0.1 + 0.13 * ss(-0.2, 0.9, bk)) * gs(b[0], 0.27, 0.17) - 0.05 * gs(b[0], 0.78, 0.14);
      }
      if (lo && !up && b[0] > 0.08 && b[0] < 0.42) {
        // низкие гетры: отворот под коленом сходит в ровную икру
        const t = 5.5 + ss(0.06, 0.38, b[0]) * (2.7 * Math.max(0, bk) + Math.abs(s[1]) / r);
        k += (t / r - 1) * ss(0.08, 0.14, b[0]) * (1 - ss(0.3, 0.42, b[0]));
      }
      // резинка гетры
      if (sk[i] === 3 && !lo) k += 0.045;
      // у среднего шва половины шорт не расходятся
      dx += s[1] * k * wl * (up ? ss(0, 4, X) : 1);
      dz += s[3] * k * wl;
      if (!c || a[0] > 0.3) dy += s[2] * k * wl;
    }
    if (wt > 0.01) {
      const zz = z + 0.8,
        r = Math.hypot(x, zz) || 1,
        neck = 1 - ss(5.5, 10, X);
      let kx2 = 0.05 * bl * ss(150, 140, y) * (1 - 0.35 * ss(118, 135, y)),
        kz = kx2 * 1.1;
      kx2 += 0.05 * gs(y, 137, 9) - 0.045 * gs(y, 112, 8);
      kz += 0.045 * gs(y, 133, 8) - 0.035 * gs(y, 111, 8);
      if (c === 1) {
        // футболка навыпуск: край ниже пояса и поверх шорт
        const h = ss(109, 95.5, y);
        kx2 += 0.1 * h + 0.03 * gs(y, 112, 8);
        kz += 0.15 * h + 0.03 * gs(y, 111, 8);
        const w = ft * ss(141, 113, y);
        kx2 += 0.055 * w;
        kz += 0.075 * w;
        dy -= (6.5 + 1.6 * ft) * h * wt;
      }
      if (c === 3) kz += 0.03;
      dx += x * kx2 * wt;
      dz += zz * kz * wt * (1 - neck * ss(143, 150, y));
      // трапеция и ворот выше: шея сидит в плечах, а не торчит
      dy += 2.3 * gs(X, 8.5, 5.2) * ss(139, 146.5, y) * Math.min(1, wt + 0.3);
      dy += 1.2 * neck * ss(146, 150, y) * Math.min(1, wt + 0.3);
    }
    D[i * 3] = dx;
    D[i * 3 + 1] = dy;
    D[i * 3 + 2] = dz;
  }
  const O = new Float32Array(n * 3),
    Q = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) O[i * 3 + k] = P[i * 3 + k] + D[w[i] * 3 + k];
  // нормали заново: по гладким поверхностям
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3,
      b = I[i + 1] * 3,
      c = I[i + 2] * 3,
      ux = O[b] - O[a],
      uy = O[b + 1] - O[a + 1],
      uz = O[b + 2] - O[a + 2],
      vx = O[c] - O[a],
      vy = O[c + 1] - O[a + 1],
      vz = O[c + 2] - O[a + 2],
      nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    for (let k = 0; k < 3; k++) {
      const j = o[I[i + k]] * 3;
      Q[j] += nx;
      Q[j + 1] += ny;
      Q[j + 2] += nz;
    }
  }
  const CI = C.clone().invert(),
    RI = new T.Matrix3().getNormalMatrix(CI),
    NN = new Float32Array(n * 3),
    G = new T.BufferGeometry(),
    si = new Uint8Array(n * 4),
    sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    v.fromArray(O, i * 3)
      .applyMatrix4(CI)
      .toArray(O, i * 3);
    v.fromArray(Q, o[i] * 3);
    if (!v.lengthSq()) v.set(0, 1, 0);
    v.applyMatrix3(RI)
      .normalize()
      .toArray(NN, i * 3);
    for (let z = 0; z < 4; z++) {
      si[i * 4 + z] = S[i * 8 + z * 2];
      sw[i * 4 + z] = S[i * 8 + z * 2 + 1];
    }
  }
  G.setAttribute('position', new T.BufferAttribute(O, 3));
  G.setAttribute('normal', new T.BufferAttribute(NN, 3));
  G.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2));
  G.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  G.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  // прежние точки идут первыми: упрощённые сетки дальнего плана берут их по старым номерам
  G.userData.n0 = n0;
  G.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
  return G;
}

// ---------- складки ----------
// Высота складки считается в позе привязки, сила берётся из позы: рука поднята, корпус согнут, бедро впереди.
const TKV = `varying vec3 vB;uniform mat4 uB;`;
const TKF = `varying vec3 vB;uniform vec4 uP1,uP2;uniform vec3 uP3;uniform float uTw,uLs,uLo,uFo;
float rg(float a){a=.5+.5*sin(a);return a*a*(3.-2.*a);}
float ga(float x,float m,float s){x=(x-m)/s;return exp(-x*x);}
// место на развёртке: 1 футболка, 2 рукав, 3 шорты, 5 гетра, 6 рука
float pt(vec2 u){u.x=min(u.x,1.-u.x);if(u.x>.355)return u.y>.18?1.:0.;if(u.x>.262&&u.y>.39&&u.y<.698)return 2.;if(u.x>.262)return 0.;if(u.y>.793)return 3.;if(u.y>.694)return 4.;if(u.y>.46)return uLo>.5&&u.y>.582?7.:5.;return u.y<.29&&u.x>.21?7.:6.;}
float hF(vec3 p,float k){
 float s=p.x<0.?-1.:1.,X=abs(p.x),sd=uP3.z,fr=smoothstep(-5.,5.,p.z),
  n=sin(p.x*.27+1.4*sin(p.y*.19+sd)+sd*2.)+.7*sin(p.y*.33+p.z*.21+1.1*sin(p.x*.23+sd*1.7)),h=0.;
 float ra=s>0.?uP1.x:uP1.y,el=s>0.?uP1.z:uP1.w,hp=s>0.?uP2.x:uP2.y,kn=s>0.?uP2.z:uP2.w;
 if(k<2.5){
  // подмышка: лучи к груди и лопатке
  vec2 q=vec2(X-18.,p.y-130.);float r=length(q),e=exp(-r*r/170.)*smoothstep(.5,5.,r);
  h+=rg(atan(q.y,q.x)*7.+n*1.1+fr*2.3)*e*(.36+.8*clamp(abs(ra-.15),0.,1.3));
  // пояс: ткань собирается там, где корпус сжат
  float fb=uP3.x,c=max(0.,mix(-fb,fb,fr))*(1.-smoothstep(9.,17.,X)*.4)+max(0.,uP3.y*s)*X*.06;
  h+=rg(p.y*.95+n*1.5+X*.12)*ga(p.y,109.,11.)*(.27+1.3*c);
  // поворот корпуса: косые складки
  float tw=uTw;h+=rg((p.y*.72+sign(tw)*p.x*.5)*.85+n*.8)*ga(p.y,117.,15.)*min(1.,abs(tw)*2.)*.8;
  // край футболки висит свободно
  h+=rg(atan(p.x,p.z+1.)*6.+n*1.3)*smoothstep(116.,95.,p.y)*.42;
  h+=rg(p.x*.34*s+p.y*.3+n*1.2)*ga(p.y,126.,9.)*fr*.16;
  if(k>1.5||X>20.){vec3 a=vec3(21.*s,142.8,-2.5),d=vec3(20.6*s,-19.8,.6)/28.6;float t=dot(p-a,d),w=smoothstep(3.,9.,t);
   h+=rg(t*.72+n*1.4+p.z*.22)*w*(.22+.55*clamp(ra,0.,1.2))+rg(p.z*.62+n+t*.12)*w*.2;}
 }else if(k<3.5){
  vec2 q=vec2(X-4.5,p.y-84.);float r=length(q);
  h+=rg(atan(q.y,q.x)*6.+n*1.2)*exp(-r*r/230.)*smoothstep(2.5,9.,r)*(.15+1.25*clamp(hp,0.,1.2)*fr+.4*clamp(-hp,0.,1.)*(1.-fr));
  h+=rg(atan(p.x-8.8*s,p.z)*4.+n*1.1)*smoothstep(88.,60.,p.y)*.5;
  h+=rg(p.y*.7+n*1.6)*ga(p.y,78.,9.)*clamp(hp,0.,1.2)*.5*(1.-fr);
 }else if(k<5.5&&k>4.5){
  h+=rg(p.y*1.35+n*1.4+p.z*.3)*ga(p.y,14.,5.)*.32+rg(p.y*1.1+n+p.x*.2)*ga(p.y,44.,5.)*clamp(kn,0.,1.)*.3*(1.-fr);
  h+=sin(atan(p.x-11.*s,p.z)*70.)*.012*smoothstep(38.,42.,p.y);
 }else if(k>5.5&&uLs>.5){
  float u=X+(142.8-p.y);
  h+=rg(u*.5+n*1.2+p.z*.25)*ga(p.y,123.,9.)*(.22+.7*clamp(el,0.,1.3))+rg(p.y*.8+n)*.12;
 }
 return h;}`;
// S: откуда брать место на листе, dbl: лист матча шире (тело в левых двух третях)
export function tkan(q, U, sheet) {
  Object.assign(q.uniforms, U);
  q.vertexShader = q.vertexShader
    .replace('#include <common>', '#include <common>\n' + TKV)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(uB*vec4(position,1.)).xyz;');
  const uv = sheet ? 'vec2(vMapUv.x*1.5,vMapUv.y)' : 'vMapUv',
    on = sheet ? 'if(vMapUv.x<.667)' : '';
  q.fragmentShader = q.fragmentShader
    .replace('#include <common>', '#include <common>\n' + TKF + '\nfloat tkA=1.;')
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
${on}{vec2 tu=${uv};float tk=pt(tu);
 vec3 bx=dFdx(vB),by=dFdy(vB);float fw=length(bx)+length(by),fa=uFo*(1.-smoothstep(.7,2.2,fw));
 if(tk>6.5&&uLo>.5&&tu.y>.5)normal=normalize(mix(nonPerturbedNormal,normal,.25));
 if(tk>.5&&tk<6.5&&tk!=4.&&fa>.01){
  float h0=hF(vB,tk),hx=hF(vB+bx,tk)-h0,hy=hF(vB+by,tk)-h0;
  float cl=.0055*fa*(tk>4.5?.7:1.);
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
  float de=dot(sx,r1);vec3 gd=sign(de)*(hx*cl*r1+hy*cl*r2);
  vec3 nn=abs(de)*normal-gd;if(dot(nn,nn)>1e-20)normal=normalize(nn);
  tkA=1.-.3*fa*(1.-smoothstep(0.,.55,h0));
 }}`
    )
    .replace('#include <opaque_fragment>', 'outgoingLight*=mix(1.,tkA,.6);\n#include <opaque_fragment>');
}
export const tkU = (C, seed) => ({
  uB: { value: C },
  uP1: { value: new T.Vector4() },
  uP2: { value: new T.Vector4() },
  uP3: { value: new T.Vector3(0, 0, (seed % 97) * 0.13) },
  uTw: { value: 0 },
  uLs: { value: 0 },
  uLo: { value: 0 },
  uFo: { value: 1 },
});
// поза в числа. M: матрицы костей подряд (сцена × привязка), id: номера костей в этом ряду
const X1 = new T.Matrix4(),
  X2 = new T.Matrix4(),
  X3 = new T.Matrix4(),
  R1 = new T.Quaternion(),
  R2 = new T.Quaternion(),
  EU = new T.Euler(),
  V1 = new T.Vector3(),
  BN = ['Pelvis', 'Spine2'].concat(
    ...['UpperArm', 'Forearm', 'Thigh', 'Calf'].map(n => ['L_' + n, 'R_' + n])
  );
export const bones = f => BN.map(n => f('Bip01_' + n));
export function bend(U, M, id) {
  if (id.some(x => x < 0)) return;
  const C = U.uB.value,
    // поворот кости a относительно b в осях тела
    rel = (a, b, o) => {
      X1.fromArray(M, id[a] * 16);
      X2.fromArray(M, id[b] * 16).invert();
      X3.copy(C).multiply(X2).multiply(X1).multiply(X2.copy(C).invert());
      X3.decompose(V1, o, V1.clone());
      return o;
    };
  EU.setFromQuaternion(rel(1, 0, R1), 'YXZ');
  U.uTw.value = EU.y;
  U.uP3.value.x = EU.x * 1.3;
  U.uP3.value.y = -EU.z * 1.3;
  const p = U.uP1.value,
    h = U.uP2.value,
    up = (a, s) => {
      V1.set(0.72 * s, -0.69, 0).applyQuaternion(rel(a, 1, R2));
      return (Math.asin(clamp(V1.y, -1, 1)) + Math.PI / 2) / (Math.PI / 2);
    },
    fw = a => {
      V1.set(0, -1, 0).applyQuaternion(rel(a, 0, R2));
      return Math.atan2(V1.z, -V1.y) / 1.3;
    },
    an = (a, b) => (2 * Math.acos(clamp(Math.abs(rel(a, b, R2).w), 0, 1))) / 1.6;
  p.set(up(2, 1), up(3, -1), an(4, 2), an(5, 3));
  h.set(fw(6), fw(7), an(8, 6), an(9, 7));
}
