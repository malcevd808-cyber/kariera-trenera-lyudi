// Облик игрока: одна из готовых голов без волос. Поверх неё форма лица, кожа, глаза, брови, борода и причёска.
// Волосы не картинка, а отдельные волоски, их растит volos.entry.js.
import * as T from 'three';
import { Press } from './press.entry.js';
import { Surf, STY, groom, beard, brows, browAt, hairMat, hairDepth, scalpPaint, hullAt, edgeOf, cards, rng } from './volos.entry.js';
const V3 = T.Vector3,
  ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// оттенки кожи 1–10, цвет щеки на обычном свету
export const SKIN = [
  0,
  '#EFC3A8',
  '#E5B294',
  '#DAA382',
  '#CB9270',
  '#B87F5B',
  '#A06B49',
  '#87573B',
  '#6F452F',
  '#5C3929',
  '#4A2F23',
];
// чёрный, тёмный, каштановый, русый, светлый, рыжий, седой, обесцвеченный, тёмно-русый, пепельный
export const HAIR = ['#120F0E', '#241A14', '#3E2A1D', '#5F4830', '#8C7049', '#63381F', '#8A8681', '#CDB88F', '#4D3B29', '#756752'];
// концы волос чуть светлее
const TIP = ['#1E1917', '#38291F', '#5C402B', '#86694A', '#B9996A', '#86522F', '#A8A49F', '#E6D8B6', '#6E5840', '#978872'],
  EYE = ['#3A2314', '#5B3B1D', '#6B6034', '#51626F', '#66716F', '#2A1A10'];
const GREY = 0.62,
  // подложка под полупрозрачные края, иначе они светятся
  BASE = '#808080',
  rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h || w;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  return [c, x];
};
// серый рисунок со средним GREY красится в цвет: умножить и добрать яркость
function tint(x, w, h, col) {
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = col;
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'lighter';
  x.globalAlpha = 1 / GREY - 1;
  x.drawImage(x.canvas, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
}
// цвет, который даёт на экране col при среднем сером: умножение поверх GREY
export class Kit {
  constructor(base, heads) {
    this.b = base;
    this.h = heads;
    this.im = new Map();
    this.lay = new Map();
  }
  async init() {
    const b = await fetch(this.b + 'oblik.bin').then(r => {
        if (!r.ok) throw new Error('oblik.bin');
        return r.arrayBuffer();
      }),
      n = new DataView(b).getUint32(0, true),
      H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    this.H = H;
    this.A = {};
    for (const k in H.a) {
      const [o, l, t] = H.a[k];
      this.A[k] = new [Int16Array, Uint8Array, Uint16Array][t](b, 4 + n + o, l);
    }
    return this;
  }
  img(n) {
    let p = this.im.get(n);
    if (!p) {
      p = new Promise((ok, no) => {
        const i = new Image();
        i.onload = () =>
          i.decode
            ? i.decode().then(
                () => ok(i),
                () => ok(i)
              )
            : ok(i);
        i.onerror = () => no(new Error(n));
        i.src = (/\//.test(n) ? '' : this.b) + n;
      });
      p.catch(() => this.im.delete(n));
      this.im.set(n, p);
    }
    return p;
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
  // значение карты в точке развёртки
  at(M, n, u, v, c, o) {
    const x = clamp(u * n - 0.5, 0, n - 1.001),
      y = clamp(v * n - 0.5, 0, n - 1.001),
      i = x | 0,
      j = y | 0,
      f = x - i,
      g = y - j,
      q = (j * n + i) * c,
      a = (1 - f) * (1 - g),
      b = f * (1 - g),
      d = (1 - f) * g,
      e = f * g,
      w = n * c;
    for (let k = 0; k < c; k++)
      o[k] = M[q + k] * a + M[q + c + k] * b + M[q + w + k] * d + M[q + w + c + k] * e;
    return o;
  }
  // лист головы: кожа, глаза, брови, щетина и тень волос. Перевёрнут сразу, как листы в Press
  async face(ob, z, sf) {
    const f = await this.img(`f_${ob.tx || ob.g}.webp`),
      [c, x] = mk(z),
      k = z / 1024,
      R = rng((ob.seed || 7) + 5),
      sk = ob.sk,
      fair = clamp((6 - sk) / 5, 0, 1),
      up = () => x.setTransform(k, 0, 0, -k, 0, z),
      no = () => x.setTransform(1, 0, 0, 1, 0, 0);
    up();
    x.drawImage(f, 0, 0, 1024, 1024);
    no();
    tint(x, z, z, SKIN[sk]);
    up();
    // румянец, нос, уши, подбородок теплее; лоб чуть желтее; под глазами темнее
    const spot = (X, Y, rx, ry, col, a, m) => {
        x.save();
        x.globalCompositeOperation = m;
        x.translate(X, Y);
        x.scale(rx, ry);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${col},${a})`);
        g.addColorStop(0.5, `rgba(${col},${a * 0.55})`);
        g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g;
        x.fillRect(-1, -1, 2, 2);
        x.restore();
      },
      bl = (0.16 + 0.3 * (ob.bs ?? 0.4)) * (0.35 + 0.65 * fair),
      red = sk > 6 ? '120,40,24' : '205,72,52';
    for (const s of [-1, 1]) {
      spot(512 + s * 112, 362, 82, 66, red, bl, 'soft-light');
      spot(512 + s * 112, 362, 74, 58, red, bl * 0.3, 'source-over');
      spot(512 + s * 268, 350, 40, 80, red, bl * 0.5, 'source-over');
      spot(512 + s * 66, 306, 40, 15, sk > 6 ? '40,16,8' : '120,60,60', 0.2, 'multiply');
    }
    spot(512, 338, 34, 40, red, bl * 0.42, 'source-over');
    spot(512, 480, 60, 34, red, bl * 0.2, 'source-over');
    spot(512, 190, 170, 60, '225,180,110', 0.1, 'soft-light');
    // губы
    const lip = sk > 6 ? '96,38,34' : '178,70,66';
    spot(512, 411, 52, 17, lip, sk > 6 ? 0.34 : 0.36, 'source-over');
    // неровный тон: крупные мягкие пятна
    for (let i = 0; i < 84; i++) {
      const r = 14 + R() * 40;
      spot(330 + R() * 364, 130 + R() * 400, r, r, R() < 0.5 ? red : '235,200,150', 0.05 + 0.05 * R(), 'soft-light');
    }
    // веснушки и родинки
    const nf = Math.round((ob.fk || 0) * 420);
    for (let i = 0; i < nf; i++) {
      const s = R() < 0.5 ? -1 : 1,
        X = 512 + s * Math.abs((R() + R() - 0.75) * 150),
        Y = 330 + (R() + R() - 1) * 85;
      x.fillStyle = `rgba(${sk > 4 ? '80,42,24' : '160,92,52'},${0.16 + 0.32 * R()})`;
      x.beginPath();
      x.ellipse(X, Y, 0.8 + R() * 1.6, 0.8 + R() * 1.2, R() * 3, 0, 7);
      x.fill();
    }
    for (let i = 0, n = (R() * 4) | 0; i < n; i++) {
      x.fillStyle = `rgba(60,32,22,${0.4 + 0.3 * R()})`;
      x.beginPath();
      x.ellipse(360 + R() * 304, 170 + R() * 340, 1.2 + R() * 1.1, 1.2 + R(), 0, 0, 7);
      x.fill();
    }
    // рот, зубы и глаза красить не нужно
    for (const [X, Y, W, H] of [
      [0, 608, 118, 416],
      [0, 775, 345, 249],
    ])
      x.drawImage(f, X, Y, W, H, X, Y, W, H);
    this.eye(x, EYE[ob.ec ?? 0], R);
    const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
      dk = (h, q) => hx(h).map(v => v * q),
      bc = HAIR[ob.bc ?? ob.hc];
    // кожа головы и щетина под волосами
    if (ob.hs || ob.bd) {
      const p = scalpPaint(sf, ob, Math.min(1024, z), dk(HAIR[ob.hc], [9, 11, 13, 21].includes(ob.hs) ? 0.55 : 0.9), dk(bc, 1));
      x.imageSmoothingQuality = 'high';
      x.drawImage(p, 0, 0, 1024, 614.4);
    }
    // брови: мягкая подложка и волоски
    const sc = hx(SKIN[sk]),
      wc = hx(HAIR[ob.wc ?? ob.hc]).map((v, i) => Math.round(v * 0.82 + sc[i] * 0.16));
    x.lineCap = 'round';
    for (const s of [-1, 1]) {
      x.save();
      x.filter = `blur(${(3.4 * k).toFixed(1)}px)`;
      x.fillStyle = `rgba(${wc},${0.3 + 0.1 * (ob.f?.br || 0)})`;
      x.beginPath();
      for (let i = 0; i <= 24; i++) {
        const [a, v] = browAt(ob, i / 24, -0.85);
        x.lineTo((0.5 + s * a) * 1024, v * 1024);
      }
      for (let i = 24; i >= 0; i--) {
        const [a, v] = browAt(ob, i / 24, 0.85);
        x.lineTo((0.5 + s * a) * 1024, v * 1024);
      }
      x.fill();
      x.restore();
      for (let i = 0; i < 230; i++) {
        const t = Math.pow(R(), 0.85),
          q = R() + R() - 1,
          [a, v] = browAt(ob, t, q),
          an = t < 0.25 ? -1.15 + t * 3.4 : -0.3 + (t - 0.25) * 0.8,
          l = 6 + R() * 5;
        x.strokeStyle = `rgba(${wc},${0.25 + 0.4 * R()})`;
        x.lineWidth = 0.7 + R() * 0.6;
        x.beginPath();
        const X = (0.5 + s * a) * 1024,
          Y = v * 1024;
        x.moveTo(X, Y);
        x.lineTo(X + s * Math.cos(an) * l, Y + Math.sin(an) * l);
        x.stroke();
      }
    }
    no();
    return c;
  }
  // глаз: белок с тенью и сосудами к краям, радужка с ободком и волокнами
  eye(x, col, R) {
    const X = 269.5,
      Y = 953,
      g = x.createRadialGradient(X, Y, 14, X, Y, 60);
    g.addColorStop(0, '#B9B2AB');
    g.addColorStop(0.5, '#A99C93');
    g.addColorStop(0.8, '#8C6A60');
    g.addColorStop(1, '#6A4038');
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, 62, 0, 7);
    x.fill();
    for (let i = 0; i < 16; i++) {
      const a = R() * 6.28;
      x.strokeStyle = `rgba(170,60,50,${0.1 + 0.12 * R()})`;
      x.lineWidth = 0.6;
      x.beginPath();
      x.moveTo(X + Math.cos(a) * 52, Y + Math.sin(a) * 52);
      x.lineTo(X + Math.cos(a + 0.2) * (26 + R() * 10), Y + Math.sin(a + 0.2) * (26 + R() * 10));
      x.stroke();
    }
    const r = 18.2,
      q = x.createRadialGradient(X, Y, 5, X, Y, r),
      c = new T.Color(col),
      m = k => '#' + c.clone().multiplyScalar(k).getHexString();
    q.addColorStop(0, m(1.3));
    q.addColorStop(0.45, m(1.12));
    q.addColorStop(0.78, m(0.75));
    q.addColorStop(0.94, m(0.28));
    q.addColorStop(1, 'rgba(40,28,22,0)');
    x.fillStyle = q;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    for (let i = 0; i < 60; i++) {
      const a = R() * 6.28,
        l = 9 + R() * 6;
      x.strokeStyle = R() < 0.5 ? `rgba(255,235,200,${0.07 + 0.12 * R()})` : `rgba(0,0,0,${0.08 + 0.12 * R()})`;
      x.lineWidth = 0.5;
      x.beginPath();
      x.moveTo(X + Math.cos(a) * 6.5, Y + Math.sin(a) * 6.5);
      x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
      x.stroke();
    }
    x.fillStyle = '#070504';
    x.beginPath();
    x.arc(X, Y, 6.6, 0, 7);
    x.fill();
  }
  // рельеф кожи: на месте прежних нарисованных волос ровно
  async bump(ob) {
    const f = await this.img(this.h + ob.g + '_nh.webp'),
      z = 1024,
      [c, x] = mk(z),
      [d, y] = mk(z >> 2);
    x.setTransform(1, 0, 0, -1, 0, z);
    x.drawImage(f, 0, 0, z, z);
    y.filter = 'blur(4px)';
    y.fillStyle = '#8080FF';
    y.scale(0.25, 0.25);
    const L = [
      [0, -40],
      [0.02, 0.1],
      [0.1, 0.13],
      [0.14, 0.17],
      [0.15, 0.22],
      [0.17, 0.27],
      [0.19, 0.36],
      [0.215, 0.36],
      [0.225, 0.29],
      [0.27, 0.262],
      [0.31, 0.3],
      [0.32, 0.42],
      [0.36, 0.52],
      [0.55, 0.56],
      [0.55, -0.1],
    ];
    for (const s of [-1, 1]) {
      y.beginPath();
      for (const [a, v] of L) y.lineTo(512 + s * a * 1024, v * 1024);
      y.fill();
    }
    x.drawImage(d, 0, 0, z, z);
    return c;
  }
  // форма: лысая голова, лицо по настройкам, снизу под волосами чуть толще. Возвращает поверхность, на которой растут волосы
  shape(me, ob, fine, hk = 0.3) {
    const G = me.geometry,
      P = G.attributes.position,
      N = G.attributes.normal,
      U = G.attributes.uv,
      n = P.count,
      j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'),
      M = me.skeleton.boneInverses[j].clone().multiply(me.bindMatrix),
      I = M.clone().invert(),
      Mn = new T.Matrix3().getNormalMatrix(M),
      Rn = new T.Matrix3().getNormalMatrix(I),
      A = this.A,
      dl = A['d' + ob.g],
      ix = G.index.array,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      uv = new Float32Array(n * 2),
      w = new Float32Array(n),
      v = new V3(),
      f = new V3(),
      a = [0, 0, 0],
      b = [0, 0, 0],
      q = [0],
      key = new Map(),
      id = new Int32Array(n);
    let m = 0;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i);
      const kk = Math.round(v.x * 9000) + '|' + Math.round(v.y * 9000) + '|' + Math.round(v.z * 9000);
      let g = key.get(kk);
      if (g === undefined) key.set(kk, (g = m++));
      id[i] = g;
      const s = (uv[i * 2] = U.getX(i)),
        t = (uv[i * 2 + 1] = 1 - U.getY(i));
      w[i] = t < 0.56 ? this.at(A.w, 128, s, t, 1, q)[0] / 255 : 0;
      v.applyMatrix4(M);
      if (w[i] > 0) {
        this.at(A.p, 128, s, t, 3, a);
        this.at(dl, 32, s, t, 3, b);
        v.x += ((a[0] + b[0]) / 1000 - v.x) * w[i];
        v.y += ((a[1] + b[1]) / 1000 - v.y) * w[i];
        v.z += ((a[2] + b[2]) / 1000 - v.z) * w[i];
      }
      v.toArray(pos, i * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(Mn).normalize().toArray(nor, i * 3);
    }
    // шов развёртки: одинаковые точки снова вместе
    const weld = () => {
      const S = new Float32Array(m * 3),
        K = new Float32Array(m);
      for (let i = 0; i < n; i++) {
        K[id[i]]++;
        for (let k = 0; k < 3; k++) S[id[i] * 3 + k] += pos[i * 3 + k];
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = S[id[i] * 3 + k] / K[id[i]];
    };
    weld();
    const ch = new Float32Array(n);
    morph(pos, uv, ob.f || {}, ch);
    // нормали заново там, где форма изменилась
    const smooth = W => {
      const F = new Float32Array(m * 3),
        e = new V3();
      for (let i = 0; i < ix.length; i += 3) {
        const [p, r, s] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
        e.set(pos[r] - pos[p], pos[r + 1] - pos[p + 1], pos[r + 2] - pos[p + 2]);
        f.set(pos[s] - pos[p], pos[s + 1] - pos[p + 1], pos[s + 2] - pos[p + 2]);
        e.cross(f);
        for (const z of [p, r, s]) for (let k = 0; k < 3; k++) F[id[z / 3] * 3 + k] += e.getComponent(k);
      }
      const o = nor.slice();
      for (let i = 0; i < n; i++) {
        const k = clamp(W[i], 0, 1);
        if (k <= 0) continue;
        v.fromArray(F, id[i] * 3).normalize();
        f.fromArray(nor, i * 3).lerp(v, k).normalize().toArray(o, i * 3);
      }
      return o;
    };
    const W1 = w.map((x, i) => Math.max(x * 1.6, ch[i]));
    nor.set(smooth(W1));
    const sf = new Surf(pos.slice(), nor.slice(), uv, ix),
      S = STY[ob.hs];
    if (S) {
      // тёмный объём под прядями
      const E = edgeOf(S, ob),
        h = {},
        d = new Float32Array(m);
      for (let i = 0; i < n; i++) {
        if (uv[i * 2 + 1] > 0.5) continue;
        h.x = pos[i * 3];
        h.y = pos[i * 3 + 1];
        h.z = pos[i * 3 + 2];
        h.nx = nor[i * 3];
        h.ny = nor[i * 3 + 1];
        h.nz = nor[i * 3 + 2];
        h.s = h.z < 0 ? -1 : 1;
        h.a = Math.abs(uv[i * 2] - 0.5);
        h.v = uv[i * 2 + 1];
        h.e = sf.edge(E, h.a, h.v);
        d[id[i]] = Math.max(d[id[i]], hullAt(S, ob, h) * hk);
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[i * 3 + k] * d[id[i]];
      nor.set(smooth(W1));
    }
    let g = G.clone();
    const put = (p, r) => {
      const l = p.length;
      for (let i = 0; i < l; i += 3) {
        v.fromArray(p, i).applyMatrix4(I).toArray(p, i);
        v.fromArray(r, i).applyMatrix3(Rn).normalize().toArray(r, i);
      }
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      g.setAttribute('normal', new T.BufferAttribute(r, 3));
    };
    if (fine) {
      const t = tess(pos, nor, G, ix);
      g = t.g;
      put(t.p, t.n);
    } else put(pos, nor);
    me.geometry = g;
    G.dispose !== undefined && !fine && G.dispose();
    return sf;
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
  // пряди, борода, брови и ресницы одной-двумя сетками, их держит кость головы. q: 2 портрет, 1 сцена, 0 маленький портрет
  // pool: одни и те же материалы для всех портретов, иначе программа видеокарты собирается заново на каждую голову
  strands(sf, ob, q, pool) {
    const N = [1700, 5200, 15000, 9000][q],
      w = [0.2, 0.1, 0.05, 0.07][q],
      o = { n: N, w, seg: q === 2 ? 1 : q === 3 ? 0.9 : q ? 0.7 : 0.55, g: q ? 1 : 0.8 },
      L = [],
      add = (g, col, mo) => {
        const old = pool && pool[L.length],
          mt = old || hairMat(col, mo),
          m = new T.Mesh(g, mt),
          U = mt.userData.U,
          sz = new T.Vector2();
        if (old) {
          U.uC.value.set(col[0]);
          U.uTip.value.set(col[1]);
          U.uV.value = mo.v ?? 0.34;
          U.uG.value = mo.g ?? 0;
          U.uSp.value = mo.sp ?? 1;
        } else {
          mt.userData.dm = hairDepth(U);
          if (pool) pool[L.length] = mt;
        }
        m.customDepthMaterial = mt.userData.dm;
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        // тень рисуется раньше самих волос, поэтому толщина считается и перед ней
        const px = (r, c) => {
          r.getDrawingBufferSize(sz);
          U.uPx.value = c.isOrthographicCamera ? ((c.right - c.left) / sz.x) * 0.9 : (1.8 * Math.tan((c.fov * Math.PI) / 360)) / sz.y;
        };
        m.onBeforeShadow = (r, o, c) => px(r, c);
        m.onBeforeRender = (r, s, c) => px(r, c);
        m.name = 'strand';
        L.push(m);
      },
      col = i => [HAIR[i], TIP[i]],
      gy = i => (i === 6 ? 0.35 : ob.gy || 0),
      h = groom(sf, ob, o),
      bc = ob.bc ?? ob.hc;
    if (h && h.n) add(h.geo(), col(ob.hc), { g: gy(ob.hc), v: ob.hc === 0 ? 0.2 : 0.34 });
    if (h && h.band) {
      const m = new T.Mesh(h.band, new T.MeshStandardMaterial({ color: ob.bandc || '#121316', roughness: 0.8, side: T.DoubleSide }));
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      L.push(m);
    }
    const b = beard(sf, ob, { n: N * 0.95, w: w * 0.92 });
    // щетина просвечивает: цвет ближе к коже
    const st = ob.bd === 1 || ob.bd === 6 ? 0.34 : ob.bd === 4 ? 0.16 : 0;
    if (b && b.n) add(b.geo(), col(bc).map(c => blend(c, SKIN[ob.sk], st)), { g: gy(bc) * 1.2, sp: 0.3 });
    if (q) {
      const e = brows(sf, ob, { b: q === 2 ? 250 : 150, l: q === 2 ? 95 : 50, w: w * 0.8 });
      if (e.n) {
        const c = blend(HAIR[ob.wc ?? ob.hc], SKIN[ob.sk], 0.12);
        add(e.geo(), [c, c], { sp: 0.25 });
      }
    }
    return L;
  }
  // волосы для матча и выхода из тоннеля: полосы с нарисованными прядями, до 4000 треугольников вблизи и 400 вдали
  cards(me, sf, ob, near) {
    const D = cards(sf, ob, near);
    if (!D) return null;
    const j = me.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'),
      M = me.skeleton.boneInverses[j].clone().multiply(me.bindMatrix),
      I = M.clone().invert(),
      Rn = new T.Matrix3().getNormalMatrix(I),
      v = new V3(),
      n = D.pos.length / 3,
      g = new T.BufferGeometry(),
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      v.fromArray(D.pos, i * 3).applyMatrix4(I).toArray(D.pos, i * 3);
      v.fromArray(D.nor, i * 3).applyMatrix3(Rn).normalize().toArray(D.nor, i * 3);
      si[i * 4] = j;
      sw[i * 4] = 1;
    }
    g.setAttribute('position', new T.Float32BufferAttribute(D.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(D.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(D.uv, 2));
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    g.setIndex(D.I[0]);
    g.userData.I = D.I;
    const m = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ map: this.tex(this.sheet(ob)), alphaTest: 0.4, roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.4 }));
    // у полосы нет изнанки: свет считается по нормали головы, иначе против света волосы сверкают
    m.material.onBeforeCompile = q =>
      (q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'));
    m.material.customProgramCacheKey = () => 'hair2';
    m.material.name = m.name = 'hair';
    m.bindMode = me.bindMode;
    m.bind(me.skeleton, me.bindMatrix);
    m.frustumCulled = false;
    return m;
  }
  // лист прядей: сверху волосы, снизу борода, 8 разных полос
  sheet(ob) {
    const z = 256,
      [c, x] = mk(z),
      R = rng((ob.seed || 7) + 9),
      mix = (a, b, t) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t);
    [ob.hc, ob.bc ?? ob.hc].forEach((h, k) => {
      const A = HAIR[h],
        B = TIP[h],
        y0 = k * 128;
      // почти прозрачная подложка нужного цвета: край полосы не темнеет вдали
      x.fillStyle = `rgba(${mix(A, B, 0.3)},.1)`;
      x.fillRect(0, y0, z, 128);
      for (let n = 0; n < 8; n++) {
        const X = n * 32,
          sh = 0.82 + 0.36 * R();
        for (let i = 0; i < 46; i++) {
          const u = R(),
            q = R(),
            l = 128 * (0.7 + 0.3 * R()) * (1 - 0.3 * Math.abs(u - 0.5) * 2),
            col = mix(A, B, 0.15 + 0.7 * q).map(v => Math.min(255, v * sh * (0.8 + 0.4 * R()) * (R() < (ob.gy || 0) ? 2.2 : 1)));
          x.strokeStyle = `rgb(${col.map(Math.round)})`;
          x.lineWidth = 1.6 + R() * 2;
          x.beginPath();
          x.moveTo(X + 2 + u * 28, y0);
          x.quadraticCurveTo(X + 2 + u * 28 + (R() - 0.5) * 5, y0 + l * 0.6, X + 4 + u * 24, y0 + l);
          x.stroke();
        }
        // у корня темнее
        const g = x.createLinearGradient(0, y0, 0, y0 + 60);
        g.addColorStop(0, 'rgba(0,0,0,.42)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = g;
        x.fillRect(X, y0, 32, 60);
        x.globalCompositeOperation = 'source-over';
      }
    });
    return c;
  }
  // мягкая кожа: свет проходит в тень тёплым краем, пот даёт мелкий блеск
  skin(m, bump, sweat = 0) {
    m.roughness = 1;
    m.roughnessMap = this.rough();
    m.envMapIntensity = 0.8;
    m.normalMap = bump || null;
    if (bump) m.normalScale = new T.Vector2(0.75, 0.75);
    m.userData.sw = { value: sweat };
    m.onBeforeCompile = q => {
      q.uniforms.uSw = m.userData.sw;
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSw;')
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
if(uSw>0.){vec2 gq=vRoughnessMapUv*230.,gi=floor(gq);float hh=fract(sin(dot(gi,vec2(12.98,78.23)))*43758.5);float dr=smoothstep(.36,.1,length(fract(gq)-.5-(vec2(fract(hh*7.),fract(hh*13.))-.5)*.5))*step(.72,hh);roughnessFactor=mix(roughnessFactor,mix(.36,.14,dr),uSw*.85);}`
        )
        .replace(
          '#include <lights_physical_pars_fragment>',
          `#include <lights_physical_pars_fragment>
void RE_Direct_Skin(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial M,inout ReflectedLight R){
 float nl=dot(N,L.direction);vec3 w=vec3(.34,.13,.07),k=saturate((nl+w)/(1.+w));k*=k*.35+.65;
 R.directDiffuse+=k*L.color*BRDF_Lambert(M.diffuseContribution);
 R.directSpecular+=saturate(nl)*L.color*BRDF_GGX(L.direction,V,N,M)*.9;}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`
        );
    };
    m.customProgramCacheKey = () => 'skin1';
    m.needsUpdate = true;
  }
  // блеск: глаза влажные, губы, нос и лоб жирнее щёк, под волосами матово
  rough() {
    const n = 128,
      d = this.R || (this.R = new Uint8Array(n * n * 4));
    if (!this.R1) {
      this.R1 = 1;
      const g = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            t = 1 - (j + 0.5) / n,
            a = u - 0.5,
            w = this.A.w[(n - 1 - j) * n + i] / 255;
          let r = 0.6 - 0.12 * g(a, t - 0.335, 0.03, 0.05) - 0.08 * g(a, t - 0.19, 0.11, 0.05) - 0.17 * g(a, t - 0.411, 0.05, 0.013);
          r += w * 0.2;
          if (u < 0.345 && t > 0.757) r = u > 0.2 ? 0.1 : 0.4;
          else if (u < 0.118 && t > 0.594) r = 0.4;
          d[(j * n + i) * 4 + 1] = clamp(r, 0, 1) * 255;
        }
    }
    const t = new T.DataTexture(d, n, n);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  lin(c) {
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.anisotropy = 4;
    return t;
  }
  tex(c, an = 4) {
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = an;
    return t;
  }
  // ставит в сцену S человека с обликом ob. o: { kit: лист формы, z: размер листа головы }
  async man(S, ob, o = {}) {
    const z = o.z || 1024,
      K = this,
      buf = await this.buf(ob.g, S.bod),
      // Man грузит себя сам, но картинки головы ему не нужны, а модель уже в памяти
      X = Object.create(S, {
        tex: { value: async () => null },
        kn: { value: S.kn || null },
        gl: { value: { loadAsync: () => (S.gl0 || S.gl).parseAsync(buf.slice(0), '') } },
      }),
      m = await Press.prototype.add.call(X, ob.g, o.nm ?? 1, o.sm ?? 0, () => o.kit);
    m.P = S;
    m.ob = ob;
    const me = m.ms.find(x => x.material.name === 'head'),
      own = m.ms.filter(x => x.material.name === 'hair');
    for (const h of own) {
      h.removeFromParent();
      h.geometry.dispose();
      h.material.dispose();
      m.morph.splice(m.ms.indexOf(h), 1);
      m.ms.splice(m.ms.indexOf(h), 1);
    }
    const sf = K.shape(me, ob, 0, o.low ? 1 : 0.3),
      [fc, bp] = await Promise.all([K.face(ob, z, sf), z > 512 ? K.bump(ob).catch(() => null) : null]);
    K.build(
      m.ms.find(x => x.material.name === 'body'),
      ob.bl || 0
    );
    m.ld = ob.g;
    me.material.map = K.tex(fc);
    if (o.low) {
      const h = K.cards(me, sf, ob, o.near);
      if (h) {
        me.parent.add(h);
        m.ms.push(h);
        m.morph.push({});
      }
      return m;
    }
    K.skin(me.material, bp && K.lin(bp), o.sweat || 0);
    me.castShadow = me.receiveShadow = true;
    m.sf = sf;
    for (const h of K.strands(sf, ob, o.hq ?? (S instanceof Studio ? 3 : 1))) {
      // тень от каждого волоска нужна только портрету, в сценах она ложится на лоб пятнами
      if (!(S instanceof Studio)) h.castShadow = false;
      m.bone.Bip01_Head.add(h);
      (m.st = m.st || []).push(h);
    }
    return m;
  }
}
// ---------- форма лица ----------
// настройки -1…1: jw челюсть, ch подбородок, ck скулы, nl длина носа, nw ширина носа, lp губы, es размер глаз, ed посадка глаз,
// br брови (рисунок), fh лоб, er уши, nk шея. pos в кости головы, uv чтобы найти глаза; W где менять нормали
function morph(pos, uv, f, W) {
  const n = pos.length / 3,
    at = (u, v) => {
      let b = 0,
        d = 9;
      for (let i = 0; i < n; i++) {
        const q = (uv[i * 2] - u) ** 2 + (uv[i * 2 + 1] - v) ** 2;
        if (q < d) {
          d = q;
          b = i;
        }
      }
      return [pos[b * 3], pos[b * 3 + 1], Math.abs(pos[b * 3 + 2])];
    },
    eye = at(0.567, 0.284),
    nose = at(0.5, 0.338),
    wing = at(0.5, 0.358),
    mo = at(0.5, 0.407),
    chin = at(0.5, 0.485),
    jaw = at(0.685, 0.465),
    chk = at(0.635, 0.335),
    ear = at(0.76, 0.345),
    g = (x, y, z, c, r, k = 1) => Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + ((z - c[2]) * k) ** 2) / (r * r)),
    { jw = 0, ch = 0, ck = 0, nl = 0, nw = 0, lp = 0, es = 0, ed = 0, fh = 0, er = 0, nk = 0 } = f;
  eye[1] += 0.3;
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2];
    const s = z < 0 ? -1 : 1,
      x0 = x,
      y0 = y,
      z0 = z;
    z = Math.abs(z);
    const ball = uv[i * 2 + 1] > 0.757 && uv[i * 2] > 0.2 && uv[i * 2] < 0.35;
    if (!ball) {
      // челюсть: угол и край до подбородка
      const J = g(x, y, z, jaw, 4.2) + 0.55 * g(x, y, z, [chin[0], chin[1] - 1.5, 3], 3);
      z += jw * 0.95 * J * ss(0, 2.5, z);
      const C = g(x, y, z, chin, 3);
      x -= ch * 1.05 * C;
      y += ch * 0.75 * C;
      z += jw * 0.3 * C * ss(0, 1.5, z);
      const K = g(x, y, z, chk, 2.7);
      z += ck * 0.8 * K;
      y += ck * 0.5 * K;
      // под скулой впадина
      const K2 = g(x, y, z, [mo[0] + 1.2, chk[1] - 0.4, chk[2] - 0.2], 2.2);
      z -= ck * 0.5 * K2;
      const N = g(x, y, z, wing, 1.9);
      z *= 1 + 0.44 * nw * N;
      const N2 = g(x, y, z, nose, 1.75);
      x -= nl * 0.55 * N2;
      y += nl * 0.6 * N2;
      const dm = x - mo[0],
        L = Math.exp(-(dm * dm) / 1.1 - (z * z) / 5.5) * ss(mo[1] - 4, mo[1] - 1.5, y);
      y += lp * 0.36 * L;
      x += lp * 0.32 * L * clamp(dm * 1.6, -1, 1);
      // веки вокруг глаза
      const E = g(x, y, z, eye, 1.75);
      x = eye[0] + (x - eye[0]) * (1 + 0.26 * es * E);
      z = eye[2] + (z - eye[2]) * (1 + 0.12 * es * E);
      // глубокая посадка: бровь нависает, переносица выше
      const B = g(x, y, z, [eye[0] + 1.9, eye[1] + 1, eye[2]], 1.9);
      y += ed * 0.5 * B;
      x -= ed * 0.14 * B;
      const R = ss(12.8, 18, x) * ss(-7, 5, y);
      x += fh * 0.75 * R;
      y += fh * 0.28 * R;
      const er_ = g(x, y, z, ear, 3.6) * ss(6.2, 7.4, z);
      x = ear[0] + (x - ear[0]) * (1 + 0.18 * er * er_);
      z += er * 0.45 * er_;
      y = ear[1] + (y - ear[1]) * (1 + 0.14 * er * er_);
      const T_ = ss(0, -4.5, x) * (y < 7.5 ? 1 : 0.6);
      z *= 1 + 0.1 * nk * T_;
      y = (y + 0.5) * (1 + 0.06 * nk * T_) - 0.5;
    }
    // расстояние между глазами
    const D = ball ? 1 : ss(3.2, 1.2, Math.hypot(x - eye[0], y - eye[1], z - eye[2]));
    z += ed * -0.2 * D;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z * s;
    W[i] = ball ? 0 : Math.min(0.85, Math.hypot(x - x0, y - y0, z * s - z0) * 2.2);
  }
}
// вчетверо больше треугольников: новая точка ложится не на прямую, а на изгиб по нормалям соседей
function tess(P, N, G, ix) {
  const n = P.length / 3,
    E = new Map(),
    A = G.attributes,
    p = Array.from(P),
    r = Array.from(N),
    uv = [],
    si = [],
    sw = [],
    I = [];
  for (let i = 0; i < n; i++) uv.push(A.uv.getX(i), A.uv.getY(i));
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 4; k++) {
      si.push(A.skinIndex.getComponent(i, k));
      sw.push(A.skinWeight.getComponent(i, k));
    }
  let m = n;
  const mid = (a, b) => {
    const k = a < b ? a * 65536 + b : b * 65536 + a;
    let v = E.get(k);
    if (v !== undefined) return v;
    v = m++;
    E.set(k, v);
    const d = [0, 1, 2].map(e => p[b * 3 + e] - p[a * 3 + e]),
      na = d[0] * r[a * 3] + d[1] * r[a * 3 + 1] + d[2] * r[a * 3 + 2],
      nb = d[0] * r[b * 3] + d[1] * r[b * 3 + 1] + d[2] * r[b * 3 + 2];
    let l = 0;
    const q = [];
    for (let e = 0; e < 3; e++) {
      p.push((p[a * 3 + e] + p[b * 3 + e]) / 2 + ((nb * r[b * 3 + e] - na * r[a * 3 + e]) / 8) * 1);
      q.push(r[a * 3 + e] + r[b * 3 + e]);
      l += q[e] * q[e];
    }
    l = Math.sqrt(l) || 1;
    r.push(q[0] / l, q[1] / l, q[2] / l);
    uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2);
    const W = new Map();
    for (const c of [a, b]) for (let e = 0; e < 4; e++) if (sw[c * 4 + e]) W.set(si[c * 4 + e], (W.get(si[c * 4 + e]) || 0) + sw[c * 4 + e] / 2);
    const L = [...W].sort((x, y) => y[1] - x[1]).slice(0, 4),
      t = L.reduce((s, x) => s + x[1], 0) || 1;
    for (let e = 0; e < 4; e++) {
      si.push(L[e] ? L[e][0] : 0);
      sw.push(L[e] ? L[e][1] / t : 0);
    }
    return v;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t],
      b = ix[t + 1],
      c = ix[t + 2],
      x = mid(a, b),
      y = mid(b, c),
      z = mid(c, a);
    I.push(a, x, z, x, b, y, z, y, c, x, y, z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
  g.setIndex(I);
  return { g, p: new Float32Array(p), n: new Float32Array(r) };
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
  frame(m, R, w, h, yaw = 0, dt = 0) {
    if (this.cv.width !== w || this.cv.height !== h) this.size(w, h);
    m.g.rotation.y = yaw;
    m.bl.visible = false;
    for (const q of this.men) q.g.visible = q === m;
    m.pose(dt);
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
  // голова без тела для портретов. Модель каждой из голов грузится один раз, меняются форма, кожа и волосы
  async head(K, ob, z) {
    const B = (this.B = this.B || {});
    let b = B[ob.g];
    if (!b) {
      const X = Object.create(this, {
        tex: { value: async () => null },
        gl: { value: { loadAsync: async () => this.gl.parseAsync((await K.buf(ob.g)).slice(0), '') } },
      });
      B[ob.g] = b = Press.prototype.add
        .call(X, ob.g, 0, 0, () => mk(4)[0])
        .then(m => {
          m.P = this;
          m.at(0, 0, 0);
          m.play('m_idle_neutral_01', { fade: 0 });
          const me = m.ms.find(x => x.material.name === 'head');
          for (const x of m.ms) x.visible = x === me;
          me.material.map = null;
          me.material.roughness = 1;
          me.material.envMapIntensity = 0.85;
          me.geometry.morphAttributes = {};
          me.morphTargetInfluences = undefined;
          m.morph = m.ms.map(() => ({}));
          return { m, me, G: me.geometry };
        });
      b.catch(() => delete B[ob.g]);
    }
    const { m, me, G } = await b;
    this.un && this.un();
    me.geometry = G;
    const big = z > 512,
      sf = K.shape(me, ob, big),
      M = me.material,
      [fc, bp] = await Promise.all([K.face(ob, z, sf), big ? K.bump(ob).catch(() => null) : null]);
    M.map = K.tex(fc);
    K.skin(M, bp && K.lin(bp));
    me.castShadow = me.receiveShadow = true;
    const H = K.strands(sf, ob, big ? 2 : 0, (this.pool = this.pool || [])),
      bn = m.bone.Bip01_Head;
    for (const h of H) bn.add(h);
    this.un = () => {
      me.geometry.dispose();
      me.geometry = G;
      M.map.dispose();
      M.roughnessMap.dispose();
      if (M.normalMap) M.normalMap.dispose();
      M.normalMap = null;
      for (const h of H) {
        h.removeFromParent();
        h.geometry.dispose();
        if (!this.pool.includes(h.material)) h.material.dispose();
      }
      this.un = null;
    };
    return m;
  }
  drop(m) {
    m.g.removeFromParent();
    m.bl.removeFromParent();
    this.men = this.men.filter(x => x !== m);
    for (const x of m.ms.concat(m.st || [])) {
      x.geometry.dispose();
      for (const k of ['map', 'normalMap', 'roughnessMap'])
        if (x.material[k] && x.material[k] !== this.kn) x.material[k].dispose();
      x.material.dispose();
    }
    m.ms[0].skeleton.dispose();
  }
}
