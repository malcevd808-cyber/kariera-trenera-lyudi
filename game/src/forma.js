'use strict';
// ---------- форма клубов: состав комплекта, рисунки, краска для всех мест игры ----------
// Комплект k: c основной цвет, d второй (для старого кода), p буква старого рисунка, z рисунок, b и e его цвета,
// sl рукава, cu манжеты, co воротник, cc его цвет, sd бока, sh шорты, so гетры, st полоска гетр, n номер, fx фактура ткани.
// sg: подпись комплекта, по ней хранятся готовые картинки.
// Запись в таблице formatab.js: "основной рисунок:цвет,цвет S:рукава C:манжеты O:воротник.цвет F:бока H:шорты G:гетры N:номер X:фактура"
const FMC = {
    w: '#F5F6F7', k: '#15171B', r: '#D3141E', b: '#1C49B0', n: '#152145', s: '#7DBBE8', y: '#FFDD1A', g: '#0B8A3E',
    o: '#F4711F', p: '#5A2A86', m: '#6E1530', i: '#F4A3BE', a: '#9AA1A8', e: '#EFE6D0', d: '#C9A24B', t: '#17918C',
    G: '#0C4A2C', A: '#3A3E44', L: '#C9B3E4', S: '#C7E3F5', M: '#9FE0C4', V: '#D7F21C', R: '#8E1320', B: '#0E2F7E',
    T: '#CBB28B', C: '#FF6F61', Q: '#0F5C63',
  },
  FMN = { v: 'v', vn: 'v', vw: 'v', vx: 'v', vj: 'v', vg: 'v', h: 'h', hn: 'h', b: 'b', q: 'q', d: 'd', c: 'c', c3: 'c' };
const fmRng = s => {
  let a = hash(s) || 1;
  return () => ((a = Math.imul(a ^ (a >>> 15), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)), (a >>> 0) / 4294967296);
};
// ---------- рисунки ----------
// Одна система для всех мест: u от -100 до 100 поперёк груди, v от 0 (плечи) до 240 (низ), рукава дальше 100
const fmB = (x, u, v, w, h) => x.fillRect(u, v, w, h),
  fmP = (x, L, o) => {
    x.beginPath();
    for (let i = 0; i < L.length; i += 2) x[i ? 'lineTo' : 'moveTo'](L[i], L[i + 1]);
    if (!o) x.closePath();
  },
  fmV = (x, w, g, f) => {
    // полосы через равный шаг, посередине груди основной цвет
    for (let i = -8; i < 8; i++) f((i + 0.5) * (w + g) - w / 2 + 0, w, i);
  },
  fmL = (x, L, w) => {
    fmP(x, L, 1);
    x.lineWidth = w;
    x.stroke();
  };
// [название, на рукавах: 1 да, 0 нет, функция(x, B, E, сид)]
const FMP = {
  s: ['Однотонная', 1, () => {}],
  v: ['Полосы', 1, x => fmV(x, 29, 29, (u, w) => fmB(x, u, -40, w, 330))],
  vn: ['Узкие полосы', 1, x => fmV(x, 14, 14, (u, w) => fmB(x, u, -40, w, 330))],
  vw: ['Широкие полосы', 1, x => fmV(x, 48, 48, (u, w) => fmB(x, u, -40, w, 330))],
  vt: ['Тонкие линии', 1, x => fmV(x, 2.6, 17, (u, w) => fmB(x, u, -40, w, 330))],
  vd: ['Двойные линии', 1, x => fmV(x, 10, 22, (u, w) => (fmB(x, u, -40, 3, 330), fmB(x, u + w - 3, -40, 3, 330)))],
  vx: [
    'Полосы разной ширины', 1,
    x => {
      for (let i = 0, u = 9; u < 230; i++) {
        const w = [30, 7, 20, 12, 26][i % 5];
        fmB(x, u, -40, w, 330);
        fmB(x, -u - w, -40, w, 330);
        u += w + [12, 9, 22, 8, 16][i % 5];
      }
    },
  ],
  vj: [
    'Полосы с рваным краем', 1,
    x =>
      fmV(x, 30, 28, (u, w) => {
        const L = [];
        for (let v = -40; v <= 290; v += 11) L.push(u + ((v / 11) & 1 ? 4 : -1), v);
        for (let v = 290; v >= -40; v -= 11) L.push(u + w + ((v / 11) & 1 ? 4 : -1), v);
        fmP(x, L);
        x.fill();
      }),
  ],
  vg: [
    'Полосы с переходом', 1,
    (x, B, E) =>
      fmV(x, 34, 24, (u, w) => {
        const g = x.createLinearGradient(u, 0, u + w, 0);
        g.addColorStop(0, B);
        g.addColorStop(1, E);
        x.fillStyle = g;
        fmB(x, u, -40, w, 330);
      }),
  ],
  c: ['Центральная полоса', 0, x => fmB(x, -33, -40, 66, 330)],
  c3: [
    'Полоса с каймой', 0,
    (x, B, E) => {
      x.fillStyle = E;
      fmB(x, -38, -40, 76, 330);
      x.fillStyle = B;
      fmB(x, -26, -40, 52, 330);
    },
  ],
  l: ['Полоса сбоку', 0, (x, B, E) => { fmB(x, 34, -40, 30, 330); x.fillStyle = E; fmB(x, 64, -40, 9, 330); }],
  h: ['Поперечные полосы', 1, x => { for (let v = -14; v < 280; v += 52) fmB(x, -260, v, 520, 26); }],
  hn: ['Узкие поперечные', 1, x => { for (let v = -12; v < 280; v += 26) fmB(x, -260, v, 520, 12); }],
  ht: ['Поперечные линии', 1, (x, B, E) => { for (let v = 4, i = 0; v < 280; v += 17, i++) { x.fillStyle = i & 1 ? E : B; fmB(x, -260, v, 520, 3); } }],
  hb: ['Полоса на груди', 0, (x, B, E) => { x.fillStyle = E; fmB(x, -260, 72, 520, 54); x.fillStyle = B; fmB(x, -260, 77, 520, 44); }],
  hd: ['Две полосы на груди', 0, (x, B, E) => { fmB(x, -260, 72, 520, 24); x.fillStyle = E; fmB(x, -260, 100, 520, 24); }],
  b: ['Половины', 0, x => fmB(x, 0, -40, 260, 330)],
  q: ['Четверти', 0, x => { fmB(x, 0, -40, 260, 150); fmB(x, -260, 110, 260, 180); }],
  d: ['Лента через плечо', 0, (x, B, E) => { x.fillStyle = E; fmP(x, [-112, -20, -54, -20, 112, 206, 112, 270, 100, 270]); x.fill(); x.fillStyle = B; fmP(x, [-104, -20, -62, -20, 112, 218, 112, 262]); x.fill(); }],
  dw: ['Широкая диагональ', 0, x => { fmP(x, [130, -60, 130, 290, -200, 290]); x.fill(); }],
  dt: ['Косые линии', 1, x => { x.strokeStyle = x.fillStyle; for (let i = -320; i < 320; i += 19) fmL(x, [i, -40, i + 190, 290], 2.6); }],
  y: ['Шеврон', 0, (x, B, E) => { x.fillStyle = E; fmP(x, [-112, 30, 0, 112, 112, 30, 112, 76, 0, 158, -112, 76]); x.fill(); x.fillStyle = B; fmP(x, [-112, 37, 0, 119, 112, 37, 112, 69, 0, 151, -112, 69]); x.fill(); }],
  yy: ['Шевроны', 1, x => { x.strokeStyle = x.fillStyle; for (let v = -110; v < 300; v += 26) fmL(x, [-240, v, -120, v + 60, 0, v, 120, v + 60, 240, v], 9); }],
  k: ['Клетка', 1, x => { for (let i = -7; i < 7; i++) for (let j = -2; j < 8; j++) if ((i + j) & 1) fmB(x, i * 36, j * 36, 36, 36); }],
  ks: ['Мелкая клетка', 1, x => { for (let i = -13; i < 13; i++) for (let j = -2; j < 16; j++) if ((i + j) & 1) fmB(x, i * 18, j * 18, 18, 18); }],
  a: ['Ромбы', 1, x => { for (let i = -5; i < 6; i++) for (let j = -1; j < 5; j++) { const u = i * 46 + (j & 1 ? 23 : 0), v = j * 60 + 20; fmP(x, [u, v - 27, u + 18, v, u, v + 27, u - 18, v]); x.fill(); } }],
  z: ['Зигзаг', 1, x => { x.strokeStyle = x.fillStyle; x.lineJoin = 'miter'; for (let v = -10; v < 280; v += 30) { const L = []; for (let u = -260, i = 0; u <= 260; u += 15, i++) L.push(u, v + (i & 1 ? 13 : 0)); fmL(x, L, 7); } }],
  zb: ['Рваная полоса', 0, (x, B, E) => { x.lineJoin = 'miter'; [E, B, E].forEach((c, k) => { x.strokeStyle = c; const L = []; for (let u = -120, i = 0; u <= 120; u += 20, i++) L.push(u, 84 + k * 20 + (i & 1 ? 20 : -4)); fmL(x, L, 13); }); }],
  w: ['Волны', 1, x => { x.strokeStyle = x.fillStyle; for (let v = -10; v < 290; v += 22) { x.beginPath(); for (let u = -260; u <= 260; u += 8) x[u > -260 ? 'lineTo' : 'moveTo'](u, v + Math.sin(u / 19 + v * 0.03) * 7); x.lineWidth = 6; x.stroke(); } }],
  br: [
    'Мазки', 0,
    (x, B, E, R) => {
      x.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        const u = -130 + R() * 230, v = R() * 260 - 20, l = 40 + R() * 90;
        x.strokeStyle = i % 3 ? B : E;
        x.globalAlpha *= 1;
        for (let j = 0; j < 4; j++) fmL(x, [u + j * 3, v + j * 5 + R() * 3, u + l + j * 4 - R() * 16, v - l * 0.42 + j * 5], 1 + R() * 4);
      }
    },
  ],
  m: [
    'Разводы', 1,
    (x, B, E, R) => {
      for (let i = 0; i < 17; i++) {
        x.strokeStyle = i % 3 ? B : E;
        const u = -230 + i * 28, a = R() * 9;
        x.beginPath();
        for (let v = -40; v <= 290; v += 10) x[v > -40 ? 'lineTo' : 'moveTo'](u + Math.sin(v / 31 + a) * 17 + Math.sin(v / 13 + a * 3) * 5, v);
        x.lineWidth = 3 + R() * 9;
        x.stroke();
      }
    },
  ],
  cm: [
    'Пятна', 1,
    (x, B, E, R) => {
      for (let i = 0; i < 74; i++) {
        const u = R() * 460 - 230, v = R() * 310 - 30, r = 10 + R() * 17;
        x.fillStyle = i & 1 ? B : E;
        x.beginPath();
        for (let a = 0; a <= 9; a++) {
          const t = (a / 9) * 6.283, q = r * (0.65 + 0.5 * Math.abs(Math.sin(a * 2.1 + i)));
          x[a ? 'lineTo' : 'moveTo'](u + Math.cos(t) * q * 1.4, v + Math.sin(t) * q);
        }
        x.fill();
      }
    },
  ],
  o: ['Точки', 1, x => { for (let j = -1; j < 14; j++) for (let i = -12; i < 13; i++) { x.beginPath(); x.arc(i * 20 + (j & 1 ? 10 : 0), j * 20, 4.4, 0, 7); x.fill(); } }],
  og: ['Россыпь точек', 0, x => { for (let j = 0; j < 17; j++) for (let i = -9; i < 10; i++) { const r = 6.4 * clamp((j - 3) / 13, 0, 1); if (r < 0.7) continue; x.beginPath(); x.arc(i * 13 + (j & 1 ? 6.5 : 0), j * 15, r, 0, 7); x.fill(); } }],
  hx: ['Соты', 1, x => { x.strokeStyle = x.fillStyle; for (let j = -1; j < 10; j++) for (let i = -7; i < 8; i++) { const u = i * 34 + (j & 1 ? 17 : 0), v = j * 29, L = []; for (let a = 0; a < 7; a++) L.push(u + Math.sin(a * 1.0472) * 19, v + Math.cos(a * 1.0472) * 19); fmL(x, L, 4); } }],
  tr: ['Треугольники', 1, (x, B, E, R) => { for (let j = -1; j < 9; j++) for (let i = -8; i < 9; i++) { const u = i * 30 + (j & 1 ? 15 : 0), v = j * 28; if (R() < 0.3) continue; x.fillStyle = R() < 0.5 ? B : E; fmP(x, R() < 0.5 ? [u, v, u + 30, v, u + 15, v + 28] : [u, v + 28, u + 30, v + 28, u + 15, v]); x.fill(); } }],
  gl: ['Осколки', 1, (x, B, E, R) => { for (let i = 0; i < 40; i++) { const u = R() * 440 - 220, v = R() * 300 - 30; x.fillStyle = i & 1 ? B : E; fmP(x, [u, v, u + 20 + R() * 46, v - 14 + R() * 30, u - 10 + R() * 26, v + 24 + R() * 40]); x.fill(); } }],
  gv: ['Переход книзу', 0, (x, B) => { const g = x.createLinearGradient(0, 40, 0, 225); g.addColorStop(0, rgba(B, 0)); g.addColorStop(1, B); x.fillStyle = g; fmB(x, -260, 40, 520, 260); }],
  gt: ['Переход кверху', 1, (x, B) => { const g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, B); g.addColorStop(1, rgba(B, 0)); x.fillStyle = g; fmB(x, -260, -40, 520, 190); }],
  yk: ['Кокетка', 0, x => { fmP(x, [-260, -40, 260, -40, 260, 60, 112, 60, 30, 46, -30, 46, -112, 60, -260, 60]); x.fill(); }],
  cr: ['Крест', 0, (x, B, E) => { x.fillStyle = E; fmB(x, -26, -40, 52, 330); fmB(x, -260, 72, 520, 52); x.fillStyle = B; fmB(x, -20, -40, 40, 330); fmB(x, -260, 78, 520, 40); }],
  xx: ['Косой крест', 0, x => { x.strokeStyle = x.fillStyle; fmL(x, [-120, -10, 120, 250], 32); fmL(x, [120, -10, -120, 250], 32); }],
  sp: ['Брызги', 0, (x, B, E, R) => { for (let i = 0; i < 210; i++) { x.fillStyle = i % 4 ? B : E; x.beginPath(); const t = R(); x.arc((R() - 0.5) * 230, 250 - t * t * 260, 1 + R() * R() * 9, 0, 7); x.fill(); } }],
  ry: ['Лучи', 0, x => { for (let i = 0; i < 22; i += 2) { const a = (i / 22) * 6.283, b = ((i + 1) / 22) * 6.283; fmP(x, [0, 100, Math.cos(a) * 420, 100 + Math.sin(a) * 420, Math.cos(b) * 420, 100 + Math.sin(b) * 420]); x.fill(); } }],
  // цветы: пять лепестков и листья, рисунок свой
  rz: ['Цветы', 1, (x, B, E, R) => { for (let v = -30, r = 0; v < 300; v += 46, r++) for (let u = -250 + (r % 2) * 27; u < 270; u += 54) { x.save(); x.translate(u + R() * 8, v + R() * 8); x.rotate(R() * 6); for (let i = 0; i < 5; i++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, -10, 7, 9, 0, 0, 7); x.fill(); x.fillRect(-1, -25, 2, 8); } x.restore(); } }],
  fl: ['Язычки', 0, (x, B, E, R) => { x.fillStyle = B; const L = [-260, 290]; for (let u = -120, i = 0; u <= 120; u += 13, i++) L.push(u, i & 1 ? 70 + R() * 60 : 165 + R() * 40); L.push(260, 290); fmP(x, L); x.fill(); }],
};
// ткань: тот же рисунок, но чуть темнее или светлее основы
const FMX = { 0: 'Гладкая', vn: 'В рубчик', dt: 'Косая нить', yy: 'Ёлочка', a: 'Ромбики', o: 'Точка', w: 'Волна', hx: 'Соты', tr: 'Грани', m: 'Мрамор', z: 'Зигзаг', ks: 'Клеточка', rz: 'Цветы' };
const FMO = { r: 'Круглый', v: 'Мысок', p: 'Поло', m: 'Стойка' };
const fmIn = c => (lum(c) > 0.36 ? '#12161C' : '#FFFFFF');
const fmTn = (c, t = 0.13) => (lum(c) > 0.35 ? mixc(c, '#000000', t * 0.7) : mixc(c, '#FFFFFF', t));
function fmCol(s, c) {
  if (!s) return null;
  if (s[0] === '#') return s;
  if (s.length === 6 && /^[0-9A-F]{6}$/.test(s)) return '#' + s;
  const m = s[s.length - 1],
    q = m === '+' || m === '-' ? s.slice(0, -1) : s,
    h = q === '1' ? c.c1 : q === '2' ? c.c2 : FMC[q] || '#888888';
  return q === s ? h.toUpperCase() : mixc(h, m === '+' ? '#FFFFFF' : '#000000', m === '+' ? 0.28 : 0.3);
}
// собирает комплект из строки таблицы
function fmKit(s, c) {
  const k = { z: 's', co: 'r', fx: 0 },
    L = s.split(' ');
  k.c = fmCol(L[0], c);
  for (const t of L.slice(1)) {
    const [a, v = ''] = t.split(':'),
      C = v.split(',').map(q => fmCol(q, c));
    if (a === 'S') k.sl = C[0];
    else if (a === 'C') k.cu = C[0];
    else if (a === 'O') [k.co, k.cc] = [v[0], fmCol(v.slice(2), c)];
    else if (a === 'F') k.sd = C[0];
    else if (a === 'H') k.sh = C[0];
    else if (a === 'G') [k.so, k.st] = C;
    else if (a === 'N') k.n = C[0];
    else if (a === 'X') k.fx = v;
    else if (FMP[a]) [k.z, k.b, k.e] = [a, C[0], C[1]];
  }
  return fmFill(k);
}
// чего не указано, берётся по смыслу
function fmFill(k) {
  k.b = k.b || fmTn(k.c, 0.2);
  k.e = k.e || k.b;
  k.sl = k.sl || k.c;
  k.cc = k.cc || (cdist(k.c, k.b) > 45 ? k.b : fmIn(k.c));
  k.cu = k.cu || k.cc;
  k.sh = k.sh || k.c;
  k.so = k.so || k.c;
  k.st = k.st || (cdist(k.so, k.cc) > 45 ? k.cc : fmIn(k.so));
  const big = ['v', 'vw', 'vx', 'vj', 'vg', 'h', 'hn', 'b', 'q', 'k'].includes(k.z);
  k.n = k.n || (big && cdist(k.c, k.b) > 45 ? (lum(k.c) + lum(k.b) > 0.8 && lum(k.c) > 0.3 && lum(k.b) > 0.3 ? '#12161C' : '#FFFFFF') : fmIn(k.c));
  k.p = cdist(k.c, k.b) > 45 ? FMN[k.z] || 's' : 's';
  k.d = cdist(k.c, k.b) > 45 && k.z !== 's' ? k.b : cdist(k.c, k.cc) > 45 ? k.cc : cdist(k.c, k.sl) > 45 ? k.sl : k.st;
  k.sg = [k.z, k.b, k.e, k.sl, k.cu, k.co, k.cc, k.sd, k.sh, k.so, k.st, k.n, k.fx, k.sp || '', k.sv || '', k.im || ''].join('/');
  return k;
}
// рисунок в своей системе координат. sl: это рукав
function fmDraw(x, k, sl) {
  const f = FMP[k.z] || FMP.s,
    A = sl ? k.sl : k.c,
    R = () => fmRng(k.z + k.c);
  x.fillStyle = A;
  x.fillRect(-300, -60, 600, 360);
  if (k.fx && FMP[k.fx]) {
    x.save();
    x.globalAlpha = 0.5;
    const t = fmTn(A);
    x.fillStyle = x.strokeStyle = t;
    x.scale(0.55, 0.55);
    for (const q of [0, 300]) {
      x.save();
      x.translate(0, q);
      FMP[k.fx][2](x, t, t, R());
      x.restore();
    }
    x.restore();
  }
  if (k.z !== 's' && (!sl || (f[1] && cdist(k.sl, k.c) < 20))) {
    x.save();
    x.fillStyle = x.strokeStyle = k.b;
    f[2](x, k.b, k.e, R());
    x.restore();
  }
}
const fmSlv = (k, L) => (k.z === 'b' && k.sl === k.c && L ? { ...k, sl: k.b } : k);
// пёстрая форма: надписям нужна обводка
const fmBusy = k => cdist(k.c, k.b) > 45 && !['s', 'gv', 'gt', 'yk', 'l'].includes(k.z);
const fmFont = z => `800 ${z}px "Sofia Sans Extra Condensed",sans-serif`;
// номер и фамилия: x уже стоит посередине спины, низ внизу. q: пикселей в единице
function fmNum(x, k, no, nm, q) {
  const busy = fmBusy(k),
    ed = fmIn(k.n);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  const T = (t, z, y, w) => {
    x.font = fmFont(z);
    if (busy) {
      x.lineWidth = w;
      x.strokeStyle = ed;
      x.strokeText(t, 0, y);
    }
    x.fillStyle = k.n;
    x.fillText(t, 0, y);
  };
  if (no) T(String(no), 132 * q, 122 * q, 9 * q);
  if (nm) {
    let z = 34 * q;
    const t = nm.toUpperCase();
    x.font = fmFont(z);
    const w = x.measureText(t).width;
    if (w > 134 * q) z = Math.max(16 * q, (z * 134 * q) / w);
    T(t, z, 45 * q, 5 * q);
  }
}
// воротник на груди: мысок, поло. x в единицах рисунка, горловина в точке 0,0 полуширина w
function fmNeck(x, k, w, h) {
  const t = 11;
  x.fillStyle = k.cc;
  if (k.co === 'v') {
    fmP(x, [-w - t, 0, -w, 0, 0, h + 13, w, 0, w + t, 0, 0, h + 13 + t * 1.7]);
    x.fill();
  } else if (k.co === 'p') {
    x.fillStyle = mixc(k.cc, '#000000', 0.18);
    fmB(x, -6, h - 4, 12, 40);
    x.fillStyle = k.cc;
    // отложные уголки: узкие, с тенью по краю, иначе издали похоже на шарф
    for (const m of [1, -1]) {
      const L = [m * (w + 5), -5, m * 3, h + 1, m * 11, h + 18, m * (w + 9), h - 9];
      x.save();
      x.shadowColor = 'rgba(0,0,0,.55)';
      x.shadowBlur = 5;
      x.shadowOffsetY = 2;
      fmP(x, L);
      x.fill();
      x.restore();
      x.strokeStyle = lum(k.cc) > 0.3 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.22)';
      x.lineWidth = 1.3;
      fmP(x, L);
      x.stroke();
    }
    x.fillStyle = fmIn(k.cc);
    x.globalAlpha = 0.5;
    for (const v of [h + 12, h + 26]) {
      x.beginPath();
      x.arc(0, v, 1.8, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
  }
}
// ---------- лист для 3D-тела и портретов (вместо kitSheet из cer.js) ----------
const fmOk = k => (k.sg ? k : k.z ? fmFill({ ...k }) : fmOld(k));
// комплект из старых трёх полей: цвета тренера без клуба, силуэты
function fmOld(k) {
  const z = { v: 'v', h: 'h', b: 'b', q: 'q', d: 'd', c: 'c' }[k.p] || 's',
    r = fmFill({ c: k.c, z, b: z === 's' ? undefined : k.d, cc: k.d, co: 'r', fx: 0, sh: k.sh || shortsOf(k), so: z === 's' ? k.c : shortsOf(k) });
  r.d = k.d;
  return r;
}
kitSheet = function (skin, k0, o) {
  let k = fmOk(k0);
  const c = document.createElement('canvas'),
    z2 = o.z || 1,
    // маленький портрет списка: видно только плечи и грудь, остальное не рисуется
    sm = o.rd && z2 < 1;
  if (sm && k.fx) k = { ...k, fx: 0 };
  c.width = c.height = 1024 * z2;
  const x = c.getContext('2d', o.rd ? { willReadFrequently: true } : undefined);
  x.scale(z2, z2);
  x.drawImage(KBASE, 0, 0, 1024, 1024);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = `rgb(${skin.map(v => Math.round(Math.min(1, v) * 255))})`;
  x.fillRect(0, 205, 292, 112);
  x.fillRect(732, 205, 292, 112);
  x.fillRect(0, 590, 312, 434);
  x.fillRect(716, 590, 308, 434);
  // светлая кожа светлее старого листа: недостающее добавляется
  if (Math.max(...skin) > 1.01) {
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = `rgb(${skin.map((v, i) => Math.round(Math.max(0, v - 1) * [180, 130, 105][i]))})`;
    for (const [X, Y, W, H] of [[0, 211, 290, 105], [734, 211, 290, 105], [0, 590, 246, 434], [778, 590, 246, 434]]) x.fillRect(X, Y, W, H);
  }
  x.globalCompositeOperation = 'source-over';
  // бутсы остаются как были
  if (!sm) {
    x.save();
    x.beginPath();
    for (const m of [v => v, v => 1024 - v]) {
      [250, 740, 250, 874, 240, 874, 240, 904, 262, 904, 214, 988, 214, 1024, 400, 1024, 400, 740].forEach((v, i, L) => {
        if (i % 2) x[i > 1 ? 'lineTo' : 'moveTo'](m(L[i - 1]), v);
      });
      x.closePath();
    }
    x.clip();
    x.drawImage(KBASE, 0, 0, 1024, 1024);
    x.restore();
  }
  const box = (X, Y, W, H, f) => {
    x.fillStyle = f;
    x.fillRect(X, Y, W, H);
  };
  const part = (X, Y, W, H, f) => {
    x.save();
    x.beginPath();
    x.rect(X, Y, W, H);
    x.clip();
    f();
    x.restore();
  };
  // грудь, спина вверх ногами
  part(330, 489, 364, 371, () => {
    x.translate(512, 490);
    x.scale(1.44, 1.36);
    fmDraw(x, k);
    if (k.sd) for (const m of [-1, 1]) fmB(x, m < 0 ? -200 : 84, 66, 116, 220, (x.fillStyle = k.sd));
  });
  if (!sm)
    part(330, 78, 364, 411, () => {
    x.translate(512, 488);
    x.rotate(Math.PI);
    x.scale(1.44, 1.56);
    fmDraw(x, k);
    if (k.sd) for (const m of [-1, 1]) fmB(x, m < 0 ? -200 : 84, 66, 116, 220, (x.fillStyle = k.sd));
  });
  box(290, 8, 72, 304, k.sd || k.c);
  box(664, 8, 72, 304, k.sd || k.c);
  // рукава: вдоль руки сверху вниз
  for (const m of [0, 1])
    part(m ? 612 : 256, 292, m ? 164 : 156, 352, () => {
      // угол листа выше манжеты занят коленом
      x.beginPath();
      x.rect(m ? 612 : 290, 292, 122, 352);
      x.rect(m ? 734 : 256, 317, m ? 42 : 34, 327);
      x.clip();
      x.translate(m ? 612 : 412, 468);
      x.transform(0, m ? -1.9 : 1.9, m ? 1.4 : -1.4, 0, 0, 0);
      fmDraw(x, fmSlv(k, m), 1);
      if (!sm && k.sv && typeof spSleeve === 'function') spSleeve(x, k, m);
    });
  // манжеты
  // выше 316 уже кожа колена
  box(256, 317, 26, 327, k.cu);
  box(748, 317, 28, 327, k.cu);
  // воротник
  x.save();
  x.translate(512, 489);
  x.scale(1.36, 1.36);
  fmNeck(x, k, 31, 21);
  x.restore();
  x.strokeStyle = k.cc;
  x.lineWidth = k.co === 'm' ? 27 : k.co === 'p' ? 15 : 17;
  x.beginPath();
  x.ellipse(512, 489, 42, 29, 0, 0, 7);
  x.stroke();
  // изнанка ворота вокруг шеи
  x.fillStyle = mixc(k.cc, '#000000', 0.35);
  x.beginPath();
  x.ellipse(512, 489, 36, 22, 0, 0, 7);
  x.fill();
  if (k.co === 'm') {
    x.strokeStyle = fmTn(k.cc, 0.3);
    x.lineWidth = 2;
    x.beginPath();
    x.ellipse(512, 489, 49, 36, 0, 0, 7);
    x.stroke();
  }
  // шорты и гетры
  if (!sm) {
    const sh = cdist(k.sh, k.st) > 45 ? k.st : fmIn(k.sh);
    for (const X of [0, 734]) {
      box(X, 0, 290, 211, k.sh);
      box(X, 197, 290, 10, sh);
      box(X ? 734 : 279, 0, 11, 200, sh);
    }
    for (const X of [0, 758]) {
      box(X, 316, 266, 250, k.so);
      box(X, 338, 266, 15, k.st);
      box(X, 361, 266, 7, k.st);
    }
  }
  // мягкие тени по бокам
  x.save();
  x.beginPath();
  for (const m of [v => v, v => 1024 - v]) {
    x.moveTo(512, 78);
    for (const [X, Y] of [[368, 78], [368, 312], [395, 345], [409, 400], [409, 540], [395, 585], [368, 612], [368, 858], [512, 858]]) x.lineTo(m(X), Y);
    x.closePath();
  }
  x.clip();
  const q = x.createLinearGradient(368, 0, 656, 0);
  q.addColorStop(0, 'rgba(0,0,0,.2)');
  q.addColorStop(0.5, 'rgba(0,0,0,0)');
  q.addColorStop(1, 'rgba(0,0,0,.2)');
  x.fillStyle = q;
  x.fillRect(368, 78, 288, 780);
  x.restore();
  // надписи на спине и на шортах
  if (o.no || o.nm) {
    x.save();
    x.translate(512, 458);
    x.rotate(Math.PI);
    fmNum(x, k, o.no, o.nm, 1.44);
    x.restore();
  }
  if (o.no) {
    x.save();
    x.fillStyle = fmIn(k.sh);
    x.font = fmFont(44);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(o.no, 168, 160);
    x.restore();
  }
  if (o.ge && !sm) fmGear(x, k, o.ge, skin);
  if (typeof fmAds === 'function') fmAds(x, k, 512, 490, 1.44, 1.36, sm);
  if (o.cr) x.drawImage(o.cr, 545, 592, 46, 46);
  // складки
  if (KSH) {
    x.globalCompositeOperation = 'multiply';
    for (const [a, b, w, h] of sm ? [[250, 290, 526, 570]] : [[250, 0, 526, 860], [0, 0, 290, 211], [734, 0, 290, 211], [0, 316, 250, 250], [776, 316, 248, 250]])
      x.drawImage(KSH, a, b, w, h, a, b, w, h);
    x.globalCompositeOperation = 'source-over';
  }
  if (o.md) {
    x.strokeStyle = o.md;
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(480, 512);
    x.lineTo(512, 652);
    x.lineTo(544, 512);
    x.stroke();
    const g = x.createRadialGradient(506, 664, 2, 512, 670, 22);
    g.addColorStop(0, '#FFF3C4');
    g.addColorStop(0.5, '#E8B63E');
    g.addColorStop(1, '#8A5E12');
    x.fillStyle = g;
    x.beginPath();
    x.arc(512, 670, 21, 0, 7);
    x.fill();
  }
  return c;
};
// рисунок на руке: листья, дуги и точки, каждый раз по номеру игрока
function fmInk(x, X, s) {
  const r = seeded(s);
  x.save();
  x.beginPath();
  x.rect(X, 560, 308, 296);
  x.clip();
  x.globalCompositeOperation = 'multiply';
  x.strokeStyle = x.fillStyle = 'rgba(38,48,62,.72)';
  x.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = X + r() * 308,
      b = 566 + r() * 280,
      w = 26 + r() * 40,
      t = r() * 6.3,
      k = i % 4;
    x.save();
    x.translate(a, b);
    x.rotate(t);
    x.lineWidth = 4 + r() * 4;
    x.beginPath();
    if (k === 0) {
      // лист
      x.moveTo(-w, 0);
      x.quadraticCurveTo(0, -w * 0.6, w, 0);
      x.quadraticCurveTo(0, w * 0.6, -w, 0);
      x.globalAlpha = 0.6;
      x.fill();
    } else if (k === 1) {
      for (let j = 0; j < 3; j++) x.arc(0, 0, w * (0.4 + j * 0.28), 0, 2.4), x.moveTo(w * (0.68 + j * 0.28), 0);
      x.stroke();
    } else if (k === 2) {
      x.moveTo(-w, 0);
      x.bezierCurveTo(-w * 0.3, -w, w * 0.3, w, w, 0);
      x.stroke();
    } else for (let j = 0; j < 4; j++) x.beginPath(), x.arc(j * 11 - 16, 0, 3.4, 0, 7), x.fill();
    x.restore();
  }
  // тень между рисунками, чтобы рука читалась издали
  x.globalAlpha = 0.24;
  x.fillRect(X, 560, 308, 296);
  x.restore();
}
// рукава до запястья, перчатки, тейп, повязка капитана, гетры и бутсы. g из obGear
function fmGear(x, k, g, skin) {
  const M = [v => v, v => 1024 - v],
    // кусок старого листа как светотень поверх краски
    shade = (X, Y, W, H, a) => {
      x.save();
      x.beginPath();
      x.rect(X, Y, W, H);
      x.clip();
      x.globalCompositeOperation = 'multiply';
      x.globalAlpha = a;
      x.filter = 'grayscale(1) brightness(1.75) contrast(1.25)';
      x.drawImage(KBASE, 0, 0, 1024, 1024);
      x.restore();
    };
  for (const m of [0, 1]) {
    const X = m ? 716 : 0,
      s = m ? -1 : 1,
      ex = m ? 1024 : 0;
    if (g.sl) {
      const c = fmSlv(k, m).sl;
      x.save();
      x.beginPath();
      [0, 590, 308, 590, 300, 650, 285, 735, 250, 800, 246, 870, 0, 870].forEach((v, i, L) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](M[m](L[i - 1]), v));
      x.clip();
      x.fillStyle = c;
      x.fillRect(X, 590, 308, 280);
      // складки у локтя и запястья
      x.lineWidth = 9;
      for (let i = 0; i < 9; i++) {
        const y = 628 + i * 26 + (i % 2) * 7;
        x.strokeStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        x.beginPath();
        x.moveTo(ex + s * 10, y);
        x.quadraticCurveTo(ex + s * (90 + (i * 37) % 90), y + 16 - (i % 3) * 14, ex + s * 300, y + (i % 4) * 5 - 6);
        x.stroke();
      }
      x.fillStyle = k.cu;
      x.fillRect(X, 852, 308, 18);
      x.restore();
    }
    if (g.tt & (m ? 1 : 2) && !g.sl) fmInk(x, X, g.ts + m * 7);
    if (g.wr && m) {
      x.fillStyle = '#ECEAE4';
      x.fillRect(X, 842, 308, 26);
      x.fillStyle = 'rgba(0,0,0,.10)';
      for (const y of [849, 858]) x.fillRect(X, y, 308, 1.5);
    }
    if (g.gv) {
      // у вратаря светлые с цветными пальцами, у полевых тонкие тёмные
      x.save();
      x.beginPath();
      const L = [0, 868, 246, 868, 214, 1024, 0, 1024];
      L.forEach((v, i) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](M[m](L[i - 1]), v));
      x.clip();
      x.fillStyle = g.gv === 2 ? '#F1F3F0' : '#1C1E23';
      x.fillRect(X, 868, 308, 156);
      if (g.gv === 2) {
        x.fillStyle = cdist(k.c, '#F1F3F0') > 60 ? k.c : '#2A2D33';
        x.fillRect(X, 926, 308, 12);
        x.fillStyle = '#22252B';
        x.fillRect(X, 868, 308, 20);
      }
      x.restore();
      x.save();
      x.beginPath();
      L.forEach((v, i) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](M[m](L[i - 1]), v));
      x.clip();
      shade(X, 868, 308, 156, 0.6);
      x.restore();
    }
    // гетры: низкие открывают икру, высокие закрывают колено
    const Y = m ? 758 : 0;
    if (g.sx === 2) {
      x.drawImage(KBASE, Y, 214, 266, 96, Y, 312, 266, 118);
      x.save();
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = `rgb(${skin.map(v => Math.round(Math.min(1, v) * 255))})`;
      x.fillRect(Y, 312, 266, 118);
      x.restore();
      x.fillStyle = k.so;
      x.fillRect(Y, 430, 266, 34);
      x.fillStyle = k.st;
      x.fillRect(Y, 446, 266, 9);
    } else if (g.sx === 3) {
      x.fillStyle = k.so;
      x.fillRect(m ? 734 : 0, 262, 290, 78);
      x.fillStyle = k.st;
      x.fillRect(m ? 734 : 0, 274, 290, 12);
    }
    // бутсы: верх красится по светотени, нос и пятка второй краской, подошва своя
    if (g.bt) {
      const B = [250, 740, 250, 874, 240, 874, 240, 904, 262, 904, 214, 988, 214, 1024, 400, 1024, 400, 740];
      x.save();
      x.beginPath();
      B.forEach((v, i) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](M[m](B[i - 1]), v));
      x.clip();
      x.globalCompositeOperation = 'multiply';
      const c = x.createLinearGradient(0, 886, 0, 1024);
      c.addColorStop(0, g.bt[1]);
      c.addColorStop(0.24, g.bt[1]);
      c.addColorStop(0.3, g.bt[0]);
      c.addColorStop(1, g.bt[0]);
      x.fillStyle = c;
      x.fillRect(m ? 624 : 214, 880, 186, 144);
      x.fillStyle = g.bt[2];
      x.fillRect(m ? 700 : 240, 740, 84, 134);
      x.globalCompositeOperation = 'source-over';
      x.strokeStyle = g.bt[1];
      x.lineWidth = 7;
      for (const d of [0, 16]) {
        x.beginPath();
        x.moveTo(M[m](236 + d), 1004);
        x.lineTo(M[m](262 + d), 946);
        x.moveTo(M[m](388 - d), 1004);
        x.lineTo(M[m](360 - d), 946);
        x.stroke();
      }
      x.restore();
    }
  }
  // повязка капитана на левом рукаве
  if (g.cap) {
    const c = lum(k.sl) > 0.5 ? '#17191D' : '#F2F3F0';
    x.fillStyle = c;
    x.fillRect(694, 318, 30, 316);
    x.fillStyle = lum(k.sl) > 0.5 ? '#F2C230' : '#D9202E';
    x.fillRect(694, 318, 5, 316);
    x.fillRect(719, 318, 5, 316);
  }
}
// ---------- лист для силуэтов и плоского матча (вместо kitAtlas из gfx.js) ----------
kitAtlas = function (k0, c, no, nm) {
  const k = fmOk(k0),
    cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = k.c;
  x.fillRect(0, 0, 1024, 1024);
  for (const ox of [0, 512]) {
    const T = f => {
      x.save();
      x.beginPath();
      f && f();
      x.translate(ox + 256, 64);
      x.scale(1.28, 1.6);
    };
    x.save();
    x.beginPath();
    x.rect(ox, 0, 512, 512);
    x.clip();
    T();
    fmDraw(x, k);
    if (k.sd) for (const m of [-1, 1]) fmB(x, m < 0 ? -104 : 80, 84, 24, 200, (x.fillStyle = k.sd));
    x.restore();
    // рукава лежат по бокам от груди
    for (const m of [-1, 1]) {
      const X = ox + 256;
      T(() => {
        [96, 40, 122, 140, 132, 270, 260, 270, 260, 40].forEach((v, i, L) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](X + m * L[i - 1], v));
        x.clip();
      });
      fmDraw(x, fmSlv(k, (ox ? -m : m) > 0), 1);
      x.fillStyle = k.cu;
      fmP(x, [m * 92, 107, m * 200, 88, m * 200, 170, m * 92, 170]);
      x.fill();
      x.restore();
    }
    if (!ox) {
      x.save();
      x.translate(256, 74);
      x.scale(1.28, 1.5);
      fmNeck(x, k, 27, 16);
      x.restore();
    }
    x.restore();
  }
  if (typeof fmAds === 'function') fmAds(x, k, 256, 64, 1.28, 1.6);
  x.fillStyle = k.sh;
  x.fillRect(0, 512, 540, 320);
  x.fillStyle = cdist(k.sh, k.st) > 45 ? k.st : fmIn(k.sh);
  x.fillRect(0, 532, 18, 300);
  x.fillRect(494, 532, 40, 300);
  x.fillStyle = k.so;
  x.fillRect(560, 540, 380, 484);
  x.fillStyle = k.st;
  x.fillRect(560, 566, 380, 30);
  x.fillRect(560, 610, 380, 12);
  x.fillStyle = k.cc;
  x.fillRect(940, 960, 84, 64);
  x.fillStyle = '#15181c';
  x.fillRect(540, 960, 30, 64);
  if (c) drawBadge(x, c, 256 + 48, 178, 50);
  if (no) {
    x.save();
    x.translate(768, 78);
    fmNum(x, k, no, nm, 1.5);
    x.restore();
    x.fillStyle = fmIn(k.sh);
    x.font = fmFont(62);
    x.textAlign = 'center';
    x.fillText(no, 180, 620);
  }
  return x.getImageData(0, 0, 1024, 1024).data;
};
// ---------- маленькая футболка ----------
const FMS = 'M13 2 L4 6 L1 16 L8 18 L9 14 V36 H31 V14 L32 18 L39 16 L36 6 L27 2 C25 6 15 6 13 2Z',
  FMSC = new Map();
// футболка картинкой: w ширина в точках, bk спина
function fmIcon(k0, w, no, bk, nm) {
  const k = fmOk(k0),
    key = [k.c, k.sg, w, no ?? '', bk || 0, nm || ''].join('|');
  let r = FMSC.get(key);
  if (r) return r;
  const c = document.createElement('canvas'),
    q = w / 40;
  c.width = w;
  c.height = Math.round(38 * q);
  const x = c.getContext('2d'),
    P = new Path2D(FMS);
  x.scale(q, q);
  x.save();
  x.clip(P);
  x.save();
  x.translate(20, 2);
  x.scale(0.112, 0.142);
  fmDraw(x, k);
  if (k.sd) for (const m of [-1, 1]) fmB(x, m < 0 ? -104 : 80, 84, 24, 200, (x.fillStyle = k.sd));
  if (!bk && typeof fmAds === 'function') fmAds(x, k, 0, 0, 1, 1);
  x.restore();
  for (const m of [-1, 1]) {
    x.save();
    x.beginPath();
    [7.5, -1, 11, 14, 11, 38, 24, 38, 24, -1].forEach((v, i, L) => i % 2 && x[i > 1 ? 'lineTo' : 'moveTo'](20 + m * L[i - 1], v));
    x.clip();
    x.translate(20 + m * 13, 3);
    x.rotate(-m * 0.28);
    x.scale(0.1, 0.13);
    fmDraw(x, fmSlv(k, m > 0), 1);
    x.fillStyle = k.cu;
    fmB(x, -120, 92, 240, 60);
    x.restore();
  }
  x.strokeStyle = k.cc;
  x.lineWidth = 2.3;
  x.beginPath();
  x.moveTo(13, 1.6);
  if (k.co === 'v' && !bk) x.lineTo(20, 9.5), x.lineTo(27, 1.6);
  else x.bezierCurveTo(15, 6.4, 25, 6.4, 27, 1.6);
  x.stroke();
  if (k.co === 'p' && !bk) {
    x.fillStyle = k.cc;
    for (const m of [-1, 1]) {
      fmP(x, [20 + m * 7, 1.5, 20, 5.6, 20 + m * 2.6, 9, 20 + m * 8, 4.6]);
      x.fill();
    }
  }
  if (no != null && no !== '') {
    x.save();
    x.translate(20, bk ? 3.5 : 6);
    x.scale(0.125, 0.125);
    fmNum(x, k, no, nm, 1);
    x.restore();
  }
  x.restore();
  x.strokeStyle = 'rgba(0,0,0,.38)';
  x.lineWidth = 0.9;
  x.lineJoin = 'round';
  x.stroke(P);
  r = c.toDataURL();
  if (FMSC.size > 160) FMSC.delete(FMSC.keys().next().value);
  FMSC.set(key, r);
  return r;
}
shirt = function (k, no, cl) {
  if (k.c1) k = kitOf(k);
  return `<img class="${cl || 'sh'}" alt="" src="${fmIcon(k, 120, no)}">`;
};
// ---------- комплекты клуба ----------
const FMK = new Map(),
  fmY = () => (G ? G.y : 2026);
let FMDB = null;
// клуб из базы: владелец мог поменять имя и цвета
function fmBase(c) {
  if (!FMDB) {
    FMDB = {};
    DB.clubs.forEach(x => (FMDB[x[0]] = x));
  }
  return FMDB[c.k0] || (c.k0 ? null : FMDB[c.n]);
}
const fmId = c => c.k0 || c.n;
const FMLT = ['r', 'v', 'p', 'm', 'r', 'v'],
  FMFX = ['vn', 'dt', 'yy', 'a', 'o', 'w', 'hx', 'tr', 'm', 'z', 'ks', 0];
// клубы без строки в таблице: из своих цветов, всегда одинаково
function fmMake(c) {
  const h = hash('fm' + fmId(c)),
    A = c.c1,
    B = c.c2,
    wh = lum(A) > 0.75,
    pk = (L, s) => L[(h >>> s) % L.length],
    z = c.pat === 'v' ? pk(['v', 'v', 'vw', 'vn', 'v'], 3) : c.pat === 's' ? pk(['s', 's', 's', 'vt', 's', 'l', 'gv', 's'], 5) : c.pat,
    ton = cdist(A, B) < 60,
    H = `1 ${z}:${z === 'gv' ? '1-' : ton ? 'w' : '2'} O:${pk(FMLT, 7)}.${ton ? 'w' : '2'} H:${pk(['1', '2', c.pat === 'v' ? '2' : '1'], 9)} G:1 X:${pk(FMFX, 11)}`;
  // гостевая: светлая у тёмных, тёмная у светлых
  const aw = wh
    ? pk([`2 s O:r.1 X:${pk(FMFX, 13)}`, `k gt:2 O:v.2`, `2 yk:2- O:p.1`, `n hb:2 O:r.w`], 15)
    : pk([`w hb:1 O:r.1 H:w G:w`, `w vt:1 O:p.1 H:1 G:w`, `w s S:1 O:v.1 H:w G:w`, `e d:1 O:r.1 H:e G:e`, `w yk:1 O:v.2 H:w G:1`, `w br:1,2 O:r.1`, `w s O:p.1 H:1 G:1 X:${pk(FMFX, 13)}`], 15);
  const T = ['k', 'n', 'y', 'M', 'L', 's', 'o', 'Q', 'C', 'A', 'T', 'V', 'i', 'G'].filter(
      q => cdist(FMC[q], A) > 120 && cdist(FMC[q], fmCol(aw.split(' ')[0], c)) > 120
    ),
    t = pk(T.length ? T : ['k'], 19),
    th = `${t} ${pk(['s', 'gl', 'gv', 'vt', 'w', 'dt', 'z', 'cm', 'hx', 'tr'], 21)}:${t}- O:${pk(FMLT, 23)}.${cdist(FMC[t], A) > 120 ? '1' : 'w'}`;
  return [H, aw, th];
}
// новый сезон: цвета те же, ткань, воротник и ширина полос другие
function fmSeason(s, c, y, i) {
  if (y <= 2026) return s;
  const h = hash(fmId(c) + '|' + y + '|' + i),
    L = s.split(' ');
  const fam = [['v', 'vw', 'vx', 'vj'], ['vn', 'vd', 'vt'], ['h', 'hn'], ['d', 'dw'], ['c', 'c3'], ['s', 's', 's', 'gv', 'l', 'yk']];
  let fx = 0;
  const o = L.map((t, j) => {
    if (!j) return t;
    const [a, v] = t.split(':');
    if (a === 'X') return ((fx = 1), 'X:' + FMFX[h % 11]);
    if (a === 'O') return `O:${FMLT[(h >>> 5) % 6]}${(v || '').slice(1)}`;
    if (a.length < 3 && a === a.toLowerCase() && FMP[a]) {
      // дома рисунок остаётся в своей семье, в гостях и на третьей меняется свободнее
      const tonal = !v || /^\w[+-]$/.test(v),
        f = fam.find(q => q.includes(a)) || (tonal ? ['s', 'gl', 'w', 'tr', 'dt', 'z', 'hx', 'a'] : [a]);
      const n = i ? f[(h >>> 9) % f.length] : a === 's' ? 's' : (h >>> 9) % 3 ? a : f[(h >>> 11) % f.length];
      return n + (v ? ':' + v : n === 's' ? '' : ':' + L[0] + '-');
    }
    return t;
  });
  if (!fx) o.push('X:' + FMFX[h % 11]);
  return o.join(' ');
}
const fmCd = () => (typeof CDB !== 'undefined' && CDB && CDB.f) || {};
// строки трёх комплектов: таблица или свои цвета, поверх сезон
function fmRows(c) {
  const b = fmBase(c),
    own = !b || b[3] !== c.c1 || b[4] !== c.c2 || b[5] !== c.pat,
    t = !own && typeof FORMATAB !== 'undefined' && FORMATAB[fmId(c)];
  return (t || fmMake(c)).slice(0, 3).map((s, i) => fmSeason(s, c, fmY(), i));
}
// [домашняя, гостевая, третья]
function fmKits(c) {
  const id = fmId(c),
    y = fmY(),
    key = [id, c.c1, c.c2, c.pat, y].join('|');
  let r = FMK.get(key);
  if (r) return r;
  const my = fmCd()[id] || {};
  r = fmRows(c).map((s, i) => {
    const k = my[i] ? fmFill({ ...my[i] }) : fmKit(s, c);
    k.i = i;
    return k;
  });
  if (typeof fmDress === 'function') r = r.map(k => fmDress(k, c));
  FMK.set(key, r);
  return r;
}
const fmPl = c => !c.k0 && (!fmBase(c) || c.n === 'fa' || c.n === 'base' || c.n === 'st');
kitOf = c => (fmPl(c) ? { c: c.c1, d: c.c2, p: c.pat } : fmKits(c)[0]);
// ---------- вратарь ----------
const FMG = ['#E9C21A', '#F07F2E', '#7E57D6', '#1FA98B', '#E85D9A', '#23B5C7', '#8BD132', '#2E3238', '#C9CED4'];
// вратарские комплекты, которые известны: первый, не похожий на полевых, и надевается
const FMGT = {
  'Manchester United': ['1A1B1F tr:2F3238 O:r.k C:k H:k G:k,FFFFFF N:w', 'DDBFDD hx:D2AFD3 O:r.w C:w H:DDBFDD G:DDBFDD,0E8F86 N:w', 'F2D230 tr:E3C11E O:r.1E4FA8 C:1E4FA8 H:F2D230 G:F2D230,1E4FA8 N:1E4FA8'],
};
function fmGk(c, avoid, j) {
  const own = !j && !fmPl(c) && FMGT[c.n];
  if (own)
    for (const s of own) {
      const k = fmKit(s, c);
      if (Math.min(...avoid.map(a => cdist(k.c, a))) > 60) return typeof fmDress === 'function' ? fmDress(k, c) : k;
    }
  const h = hash('gk' + fmId(c) + fmY()),
    D = q => Math.min(...avoid.map(a => cdist(q, a))),
    L = FMG.map(q => [Math.min(D(q), 190) + ((hash(q + fmId(c) + fmY()) >>> 3) % 40), q]).sort((a, b) => b[0] - a[0]),
    q = L[j || 0][1],
    z = ['gl', 'gv', 'yk', 'zb', 'cm', 'dt', 'tr', 'fl', 'w', 'gt'][h % 10],
    t = lum(q) > 0.3 ? mixc(q, '#000000', 0.3) : mixc(q, '#FFFFFF', 0.24);
  const k = fmFill({ c: q, z, b: t, e: mixc(t, q, 0.5), co: ['r', 'v', 'm'][(h >>> 6) % 3], cc: '#15181C', sh: '#15181C', so: q, st: '#15181C', fx: 0 });
  k.d = '#15181C';
  k.p = 's';
  return typeof fmDress === 'function' ? fmDress(k, c) : k;
}
const FMGK = new Map();
GKK = c => {
  if (fmPl(c)) return { c: '#E9C21A', d: '#15181c', p: 's', sh: '#15181c' };
  const K = fmKits(c),
    key = fmId(c) + fmY() + K[0].c + K[0].sg;
  let r = FMGK.get(key);
  if (!r) FMGK.set(key, (r = fmGk(c, [K[0].c, K[0].b])));
  return r;
};
const fmFlush = () => {
  FMK.clear();
  FMGK.clear();
  FMSC.clear();
};
// ---------- выбор формы на матч ----------
// сколько второго цвета видно издалека
const FMQ = { s: 0, v: 0.5, vw: 0.5, vx: 0.5, vj: 0.5, h: 0.5, hn: 0.5, b: 0.5, q: 0.5, k: 0.4, c: 0.35, d: 0.22, dw: 0.35 },
  fmMix = k => (cdist(k.c, k.b) < 45 ? k.c : mixc(k.c, k.b, FMQ[k.z] ?? 0.12)),
  fmDs = (a, b) => cdist(fmMix(a), fmMix(b)) * 0.6 + cdist(a.c, b.c) * 0.4;
// насколько команды различимы: футболка главная, шорты и гетры помогают
const fmFar = (a, b) => fmDs(a, b) * 0.72 + cdist(a.sh, b.sh) * 0.16 + cdist(a.so, b.so) * 0.12,
  fmSee = (a, b) => fmDs(a, b) >= 105 && fmFar(a, b) >= 100;
const FMPT = '#3E8E4A',
  fmZap = [
    ['#F4F6F1', '#20262E'],
    ['#20262E', '#F4F6F1'],
    ['#F2C230', '#20262E'],
  ];
// шорты и гетры гостей меняются, если совпали с хозяевами
function fmSwap(k, o) {
  const r = { ...k };
  for (const q of ['sh', 'so']) {
    if (cdist(r[q], o[q]) > 60) continue;
    const z = [k.c, k.sh, k.cc, k.b, k.st].find(v => cdist(v, o[q]) > 110 && cdist(v, FMPT) > 60);
    if (z) r[q] = z;
  }
  if (r.sh === k.sh && r.so === k.so) return k;
  if (r.so !== k.so) r.st = cdist(r.so, k.st) > 45 ? k.st : fmIn(r.so);
  return fmFill(r);
}
const fmFx = f => [G.y, f.d, f.h, f.a].join('.');
// матч тренера, если это он: { f, i } и выбранный номер комплекта
function fmMine(h, a) {
  if (!G || !G.u || h.i == null || (h.i !== G.u.club && a.i !== G.u.club)) return null;
  const f = userFx();
  if (!f || f.h !== h.i || f.a !== a.i) return null;
  const t = G.sp && G.sp.kt;
  return { f, own: h.i === G.u.club ? 0 : 1, k: t && t[0] === fmFx(f) ? t[1] : null };
}
function fmPick(H, a, y) {
  const L = fmKits(a),
    v = hash(fmId(a) + y) % 10,
    o = v < 6 ? [1, 2, 0] : v < 8 ? [0, 1, 2] : [2, 1, 0],
    ok = o.map(i => L[i]).filter(k => fmSee(H, k));
  const A = ok.find(k => cdist(fmMix(k), FMPT) > 60) || ok[0];
  if (A) return A;
  const [c, d] = fmZap.slice().sort((p, q) => cdist(q[0], fmMix(H)) + cdist(q[0], H.c) - cdist(p[0], fmMix(H)) - cdist(p[0], H.c))[0];
  const k = fmFill({ c, z: 's', co: 'r', cc: d, fx: 'vn', sh: c, so: c });
  k.i = 3;
  return typeof fmDress === 'function' ? fmDress(k, a) : k;
}
kits = function (h, a) {
  if (fmPl(h) || fmPl(a)) return [fmOk(kitOf(h)), fmOk(kitOf(a))];
  const m = fmMine(h, a),
    H = fmKits(h)[m && !m.own && m.k ? m.k : 0];
  let A = m && m.own && m.k != null ? fmKits(a)[m.k] : null;
  if (!A || !fmSee(H, A)) A = fmPick(H, a, fmId(h) + fmY());
  return [H, fmSwap(A, H)];
};
// форма двух вратарей: не похожа ни на команды, ни друг на друга
function fmGks(h, a, K) {
  const V = [K[0].c, K[1].c, fmMix(K[0]), fmMix(K[1])],
    A = fmGk(h, V);
  return [A, fmGk(a, V.concat(A.c))];
}
// ---------- какую форму надеть: выбор перед матчем ----------
const FMNM = ['Домашняя', 'Гостевая', 'Третья'];
function fmSel(f) {
  const h = C(f.h),
    a = C(f.a),
    K = kits(h, a),
    own = f.h === G.u.club ? 0 : 1,
    L = fmKits(own ? a : h);
  return `<div class="fm-sel">${L.map((k, i) => {
    const no = own && !fmSee(K[0], k);
    return `<button data-a="fmKt:${i}" class="${K[own].i === i ? 'on' : ''}" ${no ? 'disabled' : ''}><img alt="" src="${fmIcon(k, 120)}"><span>${no ? 'Похожа на соперника' : FMNM[i]}</span></button>`;
  }).join('')}</div>`;
}
// на телефоне места мало: одна кнопка внизу, каждое нажатие надевает следующую форму
function fmFoot(f) {
  const own = f.h === G.u.club ? 0 : 1,
    K = kits(C(f.h), C(f.a)),
    i = K[own].i ?? 0,
    n = [1, 2, 3].map(d => (i + d) % 3).find(j => !own || fmSee(K[0], fmKits(C(f.a))[j]));
  return ['', `Форма: ${(FMNM[i] || 'запасная').toLowerCase()}`, `fmKt:${n ?? i}`];
}
ACT.fmKt = i => {
  const f = userFx();
  if (!f) return;
  (G.sp = G.sp || {}).kt = [fmFx(f), +i];
  saveGame();
  render();
};
// ---------- своя картинка на грудь ----------
// лежит только на устройстве: в хранилище под ключами fmi:<клуб>|<номер формы>
const FMI = {},
  fmIk = (c, i) => fmId(c) + '|' + i;
async function fmLoad() {
  try {
    for (const o of (await DBX.all('fmi:')) || []) await fmIset(o);
  } catch (e) {
    console.warn('forma', e);
  }
}
const fmIset = o =>
  new Promise(r => {
    const im = new Image(),
      u = URL.createObjectURL(o.d);
    im.onload = () => {
      FMI[o.k] = { ...o, im };
      r(1);
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      r(0);
    };
    im.src = u;
  });
const fmIsig = o => (o ? [o.at, o.x, o.y, o.s].join() : '');
function fmIsave(o) {
  const { im, ...q } = o;
  return DBX.set('fmi:' + o.k, q).catch(() => toast('Картинка не сохранилась. Проверьте свободное место на устройстве.'));
}
// рисунки на груди: система координат та же, что у рисунков формы
function fmAds(x, k, cx, cy, sx, sy, sm) {
  const o = k.im && FMI[k.ik];
  x.save();
  x.translate(cx, cy);
  x.scale(sx, sy);
  if (o) {
    const w = o.s,
      h = ((o.s * o.im.height) / o.im.width) * (sx / sy);
    x.beginPath();
    x.rect(-100, 8, 200, 228);
    x.clip();
    x.imageSmoothingQuality = 'high';
    x.drawImage(o.im, o.x - w / 2, o.y - h / 2, w, h);
  } else if (k.sp && typeof spLogo === 'function') spLogo(x, k.sp, 0, 138, 122, 52, k.n, sx / sy, fmBusy(k) && !sm ? fmIn(k.n) : 0);
  x.restore();
}
// ---------- тело в форме: спереди и сзади ----------
const FMD = {};
function fmBody(k, c, bk, no, nm, z = 1) {
  if (!buOn()) {
    const i = new Image();
    i.src = fmIcon(k, 360, no, bk, nm);
    return i;
  }
  const q = bk ? 'fmb' : 'fmf';
  BUV[q] = { v: bk ? 'back' : 'calm', x: -0.36, t: 1.7, w: 0.72, h: 1.3 };
  const D = (FMD[q] = FMD[q] || buData(q, 400, 722));
  return buBody(D, buAtlas(k, c, [1, 1, 1], bk ? no : '', bk ? nm : '', z), z);
}
// лучший полевой игрок клуба даёт номер и фамилию для спины
function fmStar(c) {
  const p = (c.sq || []).map(P).filter(p => p && p.pos[0] !== 'GK').sort((a, b) => b.o - a.o)[0];
  return p ? [p.no || 10, sn(p)] : [10, ''];
}
const FE = { i: 0, id: null };
const fmFrom = a => C(a && a.id != null && a.id !== '' ? +a.id : G.u.club);
async function fmPut(c, L, z) {
  await kitBase();
  const [no, nm] = fmStar(c);
  for (const i of L)
    for (const bk of [0, 1]) {
      const e = $(`#fm${bk ? 'b' : 'f'}${i}`);
      if (!e) return;
      e.replaceChildren(fmBody(fmKits(c)[i], c, bk, no, nm, z));
      await new Promise(r => setTimeout(r));
    }
}
Object.assign(USS, { forma: 'club', formae: 'club' });
const fmPg = c => ({ lg: c, t: c.i === G.u.club ? 'Форма' : esc(cn(c)) });
uReg(
  'forma',
  a => {
    const c = fmFrom(a),
      my = fmCd()[fmId(c)] || {};
    return uPage({
      ...fmPg(c),
      k: 'forma',
      cls: 'fm-pg',
      r: `<span class="fm-gk"><img alt="" src="${fmIcon(GKK(c), 120)}"><span>Вратарь</span></span>`,
      b: `<div class="fm-tri">${FMNM.map(
        (n, i) =>
          `<button class="${i ? '' : 'pri'}" data-a="fmEd:${c.i}:${i}"><span class="fm-two"><i id="fmf${i}"></i><i id="fmb${i}"></i></span><b class="wd">${n}</b><small>${my[i] ? 'изменена вами' : FMP[fmKits(c)[i].z][0].toLowerCase()}</small></button>`
      ).join('')}</div>`,
      foot: [['B', 'Назад', 'back']],
    });
  },
  a => fmPut(fmFrom(a), [0, 1, 2], 1)
);
ACT.fmEd = (id, i) => {
  FE.i = +i;
  go('formae', { id: +id });
};
ACT.fmTb = i => {
  uDir(['0', '1', '2'], String(FE.i), i);
  FE.i = +i;
  render();
};
// ---------- редактор ----------
const FMCL = [
  ['c', 'Основной'],
  ['b', 'Рисунок'],
  ['e', 'Рисунок, второй'],
  ['sl', 'Рукава'],
  ['cu', 'Манжеты'],
  ['cc', 'Воротник'],
  ['sd', 'Бока'],
  ['sh', 'Шорты'],
  ['so', 'Гетры'],
  ['st', 'Полоска гетр'],
  ['n', 'Номер'],
];
// одна форма после правки: запоминается в правках владельца и сразу видна в игре
function fmSet(c, i, v) {
  const f = (CDB.f = CDB.f || {}),
    id = fmId(c),
    k = { ...fmKits(c)[i], ...v };
  for (const q of ['i', 'sg', 'p', 'd', 'sp', 'sv', 'im', 'ik']) delete k[q];
  (f[id] = f[id] || {})[i] = k;
  fmDone();
}
let fmT;
function fmDone() {
  fmFlush();
  clearTimeout(fmT);
  fmT = setTimeout(() => DBX.set('cdb', CDB), 400);
}
const fmSw = (k, z) => {
  const c = document.createElement('canvas');
  c.width = 72;
  c.height = 84;
  const x = c.getContext('2d');
  x.translate(36, 0);
  x.scale(0.36, 0.35);
  fmDraw(x, fmFill({ c: k.c, sl: k.c, z, b: cdist(k.b, k.c) > 20 ? k.b : fmTn(k.c, 0.3), e: cdist(k.e, k.c) > 20 ? k.e : fmTn(k.c, 0.5), co: 'r', fx: 0 }));
  return c.toDataURL();
};
uReg(
  'formae',
  a => {
    const c = fmFrom(a),
      i = FE.i,
      k = fmKits(c)[i],
      o = FMI[fmIk(c, i)],
      my = (fmCd()[fmId(c)] || {})[i],
      sg = (t, L, v, q) => `<h3>${t}</h3><div class="fm-chs">${L.map(([z, n]) => `<button class="${String(v) === z ? 'on' : ''}" data-a="fmV:${q}:${z}">${n}</button>`).join('')}</div>`;
    return uPage({
      ...fmPg(c),
      k: 'formae',
      cls: 'fm-ed',
      tabs: FMNM.map((n, j) => [n, 'fmTb:' + j, j === i]),
      b: `<div class="fm-big"><i id="fmf${i}" ${o ? 'class="mv"' : ''}></i><i id="fmb${i}"></i></div><div class="fm-set sc" data-k="fme${i}"><h3>Рисунок</h3><div class="fm-pts">${Object.keys(FMP)
        .map(z => `<button class="${k.z === z ? 'on pri' : ''}" data-a="fmV:z:${z}"><img alt="" src="${fmSw(k, z)}"><span>${FMP[z][0]}</span></button>`)
        .join('')}</div><h3>Цвета</h3><div class="fm-cls">${FMCL.filter(([q]) => k.z !== 's' || (q !== 'b' && q !== 'e'))
        .map(([q, n]) => `<button data-a="fmC:${q}"><i style="background:${k[q] || k.c}"></i><span>${n}</span></button>`)
        .join('')}</div>${sg('Воротник', Object.entries(FMO), k.co, 'co')}${sg('Ткань', Object.entries(FMX), k.fx || 0, 'fx')}<h3>Своя картинка на грудь</h3>${
        o
          ? `<p class="m">Картинку можно двигать пальцем прямо на футболке.</p>${uRng('fmS', 'Размер', o.s, 20, 190, 2, v => Math.round(v / 1.9) + ' %')}${uRng('fmY', 'Выше или ниже', o.y, 30, 220, 2, v => Math.round(((v - 30) / 190) * 100) + ' %')}${uRng('fmX', 'Левее или правее', o.x, -80, 80, 2, v => (v > 0 ? '+' : '') + v)}<div class="u-bs"><button class="u-bt" data-a="fmIn">Другая картинка</button><button class="u-bt" data-a="fmI3">На все три формы</button><button class="u-bt" data-a="fmIx">Убрать</button></div>`
          : `<p class="m">Картинка хранится только на этом устройстве и в игру не входит.</p><div class="u-bs"><button class="u-bt w" data-a="fmIn">Выбрать картинку</button></div>`
      }</div>`,
      foot: [['B', 'Назад', 'back'], my && ['', 'Вернуть клубную', 'fmBk']],
    });
  },
  a => {
    const c = fmFrom(a);
    fmPut(c, [FE.i], TN(1, 2));
    fmDrag(c);
  }
);
const fmCur = () => fmFrom(cur().a);
ACT.fmV = (q, v) => {
  fmSet(fmCur(), FE.i, { [q]: v === '0' ? 0 : v });
  render();
};
ACT.fmBk = () => {
  delete CDB.f[fmId(fmCur())][FE.i];
  fmDone();
  render();
};
ACT.fmC = q => {
  const k = fmKits(fmCur())[FE.i],
    c = fmCur(),
    L = [...new Set([c.c1, c.c2, ...Object.values(FMC)].map(v => v.toUpperCase()))],
    v = (k[q] || k.c).toUpperCase();
  modal(
    `<div class="u-st"><div><h2>${FMCL.find(x => x[0] === q)[1]}</h2></div></div><div class="fm-pal">${L.map(z => `<button class="${z === v ? 'on' : ''}" style="background:${z}" data-a="fmCs:${q}:${z}" aria-label="${z}"></button>`).join('')}</div><div class="u-bs"><label class="u-bt fm-own">Свой цвет<input type="color" value="${v}" data-c="fmCs:${q}"></label>${q === 'sd' && k.sd ? '<button class="u-bt" data-a="fmCs:sd:">Без вставок</button>' : ''}<button class="u-bt" data-a="closeM">Отмена</button></div>`
  );
  $('.modal').classList.add('u-md');
};
ACT.fmCs = (q, v) => {
  closeM();
  fmSet(fmCur(), FE.i, { [q]: v || undefined });
  render();
};
// картинка: выбор файла, размер и место
ACT.fmIn = () => {
  const f = document.createElement('input');
  f.type = 'file';
  f.accept = 'image/*';
  f.onchange = () => f.files[0] && fmTake(f.files[0]);
  f.click();
};
async function fmTake(file) {
  const c = fmCur(),
    i = FE.i,
    u = URL.createObjectURL(file),
    im = new Image();
  im.src = u;
  try {
    await im.decode();
    const q = Math.min(1, 640 / Math.max(im.width, im.height)),
      cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.width * q));
    cv.height = Math.max(1, Math.round(im.height * q));
    const x = cv.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, cv.width, cv.height);
    const d = await new Promise(r => cv.toBlob(r, 'image/webp', 0.92)),
      a = im.width / im.height,
      o = { k: fmIk(c, i), d, x: 0, y: 128, s: a > 1 ? 110 : Math.max(24, Math.round(110 * a)), at: Date.now() };
    await fmIset(o);
    await fmIsave(o);
    fmFlush();
    render();
  } catch (e) {
    toast('Не удалось прочитать изображение.');
  }
  URL.revokeObjectURL(u);
}
let fmR = 0;
function fmMove(v) {
  const c = fmCur(),
    o = FMI[fmIk(c, FE.i)];
  if (!o) return;
  Object.assign(o, v);
  clearTimeout(o.t);
  const z = o;
  clearTimeout(fmMove.t);
  fmMove.t = setTimeout(() => fmIsave(z), 400);
  if (fmR) return;
  fmR = requestAnimationFrame(() => {
    fmR = 0;
    fmFlush();
    const e = $('#fmf' + FE.i);
    if (e) e.replaceChildren(fmBody(fmKits(c)[FE.i], c, 0, '', '', 1));
  });
}
for (const [a, q] of [['fmS', 's'], ['fmX', 'x'], ['fmY', 'y']]) ACT[a] = v => fmMove({ [q]: +v });
ACT.fmIx = async () => {
  const k = fmIk(fmCur(), FE.i);
  delete FMI[k];
  fmFlush();
  render();
  await DBX.del('fmi:' + k);
};
ACT.fmI3 = async () => {
  const c = fmCur(),
    o = FMI[fmIk(c, FE.i)];
  for (const i of [0, 1, 2]) {
    if (i === FE.i) continue;
    const q = { ...o, k: fmIk(c, i) };
    FMI[q.k] = q;
    await fmIsave(q);
  }
  fmFlush();
  render();
  toast('Картинка теперь на всех трёх формах');
};
function fmDrag(c) {
  const e = $('#fmf' + FE.i);
  if (!e) return;
  let s = null;
  e.onpointerdown = q => {
    const o = FMI[fmIk(c, FE.i)];
    if (!o) return;
    s = [q.clientX, q.clientY, o.x, o.y];
    try {
      e.setPointerCapture(q.pointerId);
    } catch (z) {}
  };
  e.onpointermove = q => {
    if (!s) return;
    const w = e.firstChild ? e.firstChild.getBoundingClientRect().width : 200,
      z = 324 / w,
      v = { x: Math.round(clamp(s[2] + (q.clientX - s[0]) * z, -80, 80)), y: Math.round(clamp(s[3] + (q.clientY - s[1]) * z, 30, 220)) };
    fmMove(v);
    for (const [k, n] of [['fmX', v.x], ['fmY', v.y]]) {
      const r = $('#r-' + k);
      if (r) r.value = n;
      const b = $('#v-' + k);
      if (b) b.textContent = RF[k](n);
    }
  };
  e.onpointerup = e.onpointercancel = () => (s = null);
}
// комплект получает картинку владельца, а с шага 4 и спонсоров
function fmDress(k, c) {
  const o = k.i != null && FMI[fmIk(c, k.i)],
    r = { ...k };
  if (o) (r.im = fmIsig(o)), (r.ik = o.k);
  if (typeof spKit === 'function') Object.assign(r, spKit(c));
  if (!r.im && !r.sp && !r.sv) return k;
  return fmFill(r);
}
// плитка в разделе клуба
const fmTile = () =>
  uTc('go:forma', '', 'Форма', 'Три комплекта, рисунок, цвета и своя картинка', {
    i: `<i class="fm-tl">${fmKits(uc()).map(k => `<img alt="" src="${fmIcon(k, 120)}">`).join('')}</i>`,
  });
