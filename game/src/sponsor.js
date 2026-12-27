'use strict';
// Спонсоры: 30 вымышленных компаний, договоры, предложения, переговоры, деньги.
// Данные карьеры лежат в G.sp: { cl клуб, c договоры, o предложения, no кто ушёл с переговоров, kt форма на матч }
// ---------- характеры ----------
// v сумма, pt терпение, st сколько нарушений терпит, t что пишется
const SPK = {
  gen: { n: 'Щедрая', v: 1.07, pt: 3, st: 2, t: 'Платит много, но ждёт результата' },
  cau: { n: 'Осторожная', v: 0.93, pt: 4, st: 2, t: 'Сумма скромнее, премии выше' },
  sta: { n: 'Любит звёзд', v: 1.05, pt: 2, st: 1, t: 'Хочет видеть в команде звезду' },
  you: { n: 'Любит молодёжь', v: 0.97, pt: 4, st: 2, t: 'Смотрит на вашу академию' },
  loc: { n: 'Местная', v: 0.86, pt: 5, st: 3, t: 'Даёт меньше, зато её любят трибуны' },
};
// [название, отрасль, фон, цвет знака, характер, сила клуба от, до, сумма, трибуны, подпись на щите, знак 100 × 100]
const SPL = [
  ['VELOXA', 'электромобили', '#04141C', '#25D6EA', 'gen', 74, 99, 1.03, 0, 'FUTURE IN MOTION', 'M2 66C24 66 28 22 60 22c18 0 28 10 30 22-8-10-26-10-28 6-2 14 14 20 34 14-26 18-52 6-50-16C34 52 24 66 2 66zM8 80h84v7H8z'],
  ['NORDKRAFT', 'чистая энергия', '#0B1530', '#F2A32B', 'cau', 66, 99, 1, 0.3, 'CLEAN ENERGY SYSTEMS', 'M2 86 34 40 44 54 62 18 98 86H70L62 58 52 86z'],
  ['MONETRA', 'онлайн-банк', '#0C4A2C', '#FFFFFF', 'cau', 70, 99, 1.03, 0, 'DIGITAL BANKING', 'M38 10a28 28 0 1 0 .1 0zm0 9a19 19 0 1 1-.1 0zM62 34a28 28 0 1 0 .1 0zm0 9a19 19 0 1 1-.1 0z'],
  ['AEROZUR', 'авиакомпания', '#1B3FA8', '#FFFFFF', 'sta', 78, 99, 1.05, 0.2, 'FLY BEYOND', 'M4 14C34 22 66 34 94 40L74 88C60 88 48 82 42 72l16 2C40 68 26 58 22 48l20 6C24 44 8 32 4 14z'],
  ['VOLTARA', 'спортивные напитки', '#1D2022', '#CBF22B', 'you', 60, 99, 1, 0.2, 'HYDRATE & PERFORM', 'M62 2 16 58h26L30 98 84 38H54z'],
  ['VELMORO', 'автомобили', '#5E0D17', '#E9EDF0', 'sta', 76, 99, 1.05, 0, 'AUTOMOTIVE', 'M12 14 50 4l38 10v36c0 24-18 38-38 46C30 88 12 74 12 50zm10 10v24c0 14 8 24 22 32V44zm56 0L56 44v36c14-8 22-18 22-32zM50 38l20-20-20-5-20 5z'],
  ['ZENTRA', 'мобильная связь', '#2A0F4E', '#FF7FB6', 'gen', 72, 99, 1, 0, 'NEXT-GEN NETWORK', 'M20 38a12 12 0 1 0 .1 0zM36 20c22 14 22 46 0 60l-6-8c16-10 16-34 0-44zM54 6c32 22 32 66 0 88l-6-8c26-18 26-54 0-72z'],
  ['ALTAVIA', 'спортивное снаряжение', '#F4F4F2', '#E8410E', 'you', 56, 99, 0.98, 0.3, 'SPORTS EQUIPMENT', 'M2 84 48 10 72 50 62 66 48 42 22 84zM40 84 66 42 98 84H78L66 68 56 84z'],
  ['FINOVA', 'платежи', '#1B2738', '#FF7A1F', 'cau', 64, 99, 0.98, 0, 'GLOBAL PAYMENTS', 'M34 20a30 30 0 1 0 .1 0zm0 11a19 19 0 1 1-.1 0zM66 20a30 30 0 1 0 .1 0zm0 11a19 19 0 1 1-.1 0z'],
  ['TERRANO', 'стройка и перевозки', '#FFB400', '#14171B', 'loc', 50, 84, 1.04, 0.5, 'LOGISTICS & BUILD', 'M50 2 92 26v14L50 16 8 40V26zM50 26 80 43v32L50 92 20 75V43zM8 54l8 5v20l20 12v9L8 82zM92 54l-8 5v20L64 91v9l28-18z'],
  ['BRUMAVEL', 'кофейни', '#3B2417', '#F0C48A', 'loc', 50, 82, 1, 0.9, 'COFFEE & FRIENDS', 'M10 34h64v8h8a16 16 0 0 1 0 32H70C66 86 58 92 42 92S12 82 10 66zM74 52v12h8a6 6 0 0 0 0-12zM28 6c10 8-6 12 4 22h-8c-8-10 6-14-4-22zM52 6c10 8-6 12 4 22h-8c-8-10 6-14-4-22z'],
  ['OSTRELLO', 'пекарни', '#F6E7C8', '#A5471B', 'loc', 50, 80, 0.97, 1, 'BAKED EVERY MORNING', 'M50 6c30 0 44 16 44 32 0 8-4 14-10 16v36H16V54C10 52 6 46 6 38 6 22 20 6 50 6zM34 30l-8 26h9l8-26zm20 0-8 26h9l8-26zm20 0-8 26h9l8-26z'],
  ['LUMIVANTA', 'свет для дома', '#101B2B', '#FFE27A', 'cau', 58, 90, 0.98, 0.1, 'LIGHT YOUR DAY', 'M50 4a34 34 0 0 1 20 61v9H30v-9A34 34 0 0 1 50 4zM32 80h36v7H32zM38 91h24v7H38z'],
  ['KORVENTIS', 'страхование', '#0E3B52', '#8FE3D0', 'cau', 66, 99, 1.02, 0, 'ALWAYS COVERED', 'M50 6c28 0 46 20 46 44-8-8-18-8-23 0-5-8-13-8-18-3v35c0 18-26 18-26 0h9c0 7 8 7 8 0V47c-5-5-13-5-18 3-5-8-15-8-24 0C4 26 22 6 50 6z'],
  ['TALVERRA', 'путешествия', '#0F7C8A', '#FFFFFF', 'gen', 70, 99, 1.01, 0.1, 'GO FURTHER', 'M50 4a46 46 0 1 0 .1 0zm0 10a36 36 0 1 1-.1 0zM72 28 58 58 28 72 42 42zM50 45a5 5 0 1 0 .1 0z'],
  ['PIXAVARO', 'видеоигры', '#1A1140', '#5CF2C2', 'you', 62, 99, 1.03, 0.2, 'PRESS START', 'M10 30h20V20h40v10h20v40H70v10H54V68h-8v12H30V70H10zM26 42v6h-6v8h6v6h8v-6h6v-8h-6v-6zM62 44h10v10H62zM76 54h10v10H76z'],
  ['GREMMOLD', 'инструменты', '#C8341B', '#FFFFFF', 'cau', 50, 84, 0.99, 0.2, 'BUILT TO LAST', 'M50 2l9 14 16-4 2 17 16 5-8 16 8 16-16 5-2 17-16-4-9 14-9-14-16 4-2-17-16-5 8-16-8-16 16-5 2-17 16 4zM50 32a18 18 0 1 0 .1 0z'],
  ['SOLVANTRA', 'солнечные станции', '#F5F7FA', '#F08A00', 'you', 58, 94, 0.98, 0.4, 'POWERED BY THE SUN', 'M50 28a22 22 0 1 0 .1 0zM45 2h10v18H45zM45 80h10v18H45zM2 45h18v10H2zM80 45h18v10H80zM13 20l7-7 13 13-7 7zM67 74l7-7 13 13-7 7zM80 13l7 7-13 13-7-7zM26 67l7 7-13 13-7-7z'],
  ['MERIDONA', 'часы', '#14181D', '#D9B65C', 'sta', 80, 99, 1.08, 0, 'TIME IS YOURS', 'M36 2h28l4 16H32zM36 98h28l4-16H32zM50 14a36 36 0 1 0 .1 0zm0 9a27 27 0 1 1-.1 0zM46 30h8v18l12 9-5 7-15-11z'],
  ['AURELVIO', 'модный дом', '#EDE6DC', '#1C1B1A', 'sta', 78, 99, 1.05, 0, 'MAISON DE STYLE', 'M50 4 92 94H78L64 62H36L22 94H8zM50 30 40 53h20zM44 70h12v24H44z'],
  ['QUENDORA', 'облачные сервисы', '#0A3FD6', '#FFFFFF', 'gen', 74, 99, 1.03, 0, 'YOUR DATA, ANYWHERE', 'M28 80C-2 80-2 42 24 42 26 14 70 10 76 38c28 2 28 42 0 42zM50 38 32 58h11v14h14V58h11z'],
  ['FRESKAVIA', 'соки', '#2E9E3F', '#FFF27A', 'you', 50, 88, 0.97, 0.5, 'PURE FRUIT', 'M50 22C20 10 4 40 14 66s28 34 36 28c8 6 26-2 36-28S80 10 50 22zM50 18C48 6 58 0 70 2 70 12 62 18 50 18z'],
  ['HARVOLD', 'фермерские продукты', '#EFF3E2', '#3C6B24', 'loc', 50, 80, 0.98, 1, 'FROM OUR FIELDS', 'M46 98V30h8v68zM50 2c10 8 10 20 0 28-10-8-10-20 0-28zM58 50c0-14 10-22 26-20 0 14-10 22-26 20zM42 50c0-14-10-22-26-20 0 14 10 22 26 20zM58 76c0-14 10-22 26-20 0 14-10 22-26 20zM42 76c0-14-10-22-26-20 0 14 10 22 26 20z'],
  ['DELMARVO', 'морские грузы', '#0A2A4A', '#6FC6FF', 'cau', 62, 96, 1, 0, 'ACROSS EVERY OCEAN', 'M44 4h12v14h16v12H56v8h30v10L78 74c-10 0-14 6-28 6s-18-6-28-6L14 48V38h30v-8H28V18h16zM4 84c14 0 14 8 23 8s14-8 23-8 14 8 23 8 14-8 23-8v8c-9 0-14 8-23 8s-14-8-23-8-14 8-23 8S14 92 4 92z'],
  ['CREDIVOR', 'быстрые займы', '#F2E400', '#1A1A1A', 'gen', 60, 99, 1.17, -1.2, 'MONEY IN MINUTES', 'M50 4a46 46 0 1 0 .1 0zM54 20v8c12 1 18 8 18 16H60c0-10-20-9-20 0 0 12 34 4 34 24 0 9-8 15-20 16v8h-8v-8c-13-1-20-8-20-17h12c0 11 24 10 24 1 0-12-34-4-34-24 0-8 6-15 18-16v-8z'],
  ['PETRAVON', 'нефть и газ', '#0E0F11', '#FF5A2A', 'gen', 76, 99, 1.18, -1, 'ENERGY WITHOUT LIMITS', 'M54 2c4 22 30 32 30 60 0 20-14 36-34 36S16 84 16 64c0-14 8-22 16-32 2 8 4 12 10 14C40 28 44 12 54 2zM52 54c-4 10-14 14-14 26 0 8 6 12 12 12s14-4 14-14c0-8-8-14-12-24z'],
  ['CRYPTELLO', 'криптобиржа', '#1B0B3B', '#F7C948', 'gen', 66, 99, 1.15, -0.9, 'TRADE THE FUTURE', 'M50 2 92 26v48L50 98 8 74V26zM50 15 20 32v36l30 17 30-17V32zM50 28l19 11v22L50 72 31 61V39z'],
  ['VIDALVERA', 'клиники', '#E8F5F4', '#0E8C8C', 'loc', 50, 84, 0.99, 0.8, 'HEALTH NEXT DOOR', 'M50 92C10 62 2 44 6 28 12 8 38 6 50 24 62 6 88 8 94 28c4 16-4 34-44 64zM44 32v12H32v12h12v12h12V56h12V44H56V32z'],
  ['SKYLORN', 'доставка дронами', '#EAF1FF', '#2B4BFF', 'sta', 72, 99, 1.03, 0.1, 'DELIVERED FROM ABOVE', 'M20 8a16 16 0 1 0 .1 0zm0 8a8 8 0 1 1-.1 0zM80 8a16 16 0 1 0 .1 0zm0 8a8 8 0 1 1-.1 0zM30 34l6-5 12 9h4l12-9 6 5-10 12v16H40V46zM36 68h28v26H36z'],
  ['MOTAVELO', 'велосипеды и самокаты', '#FF4F64', '#FFFFFF', 'loc', 50, 86, 1, 0.7, 'RIDE THE CITY', 'M22 48a22 22 0 1 0 .1 0zm0 8a14 14 0 1 1-.1 0zM78 48a22 22 0 1 0 .1 0zm0 8a14 14 0 1 1-.1 0zM30 26h16v7h-5l3 9h24l-4-14h-8v-7h14l14 48-7 2-6-20-20 22h-9L39 48 26 72l-6-4 15-26-3-9h-2z'],
];
// места: доля в доходе клуба от рекламы
const SPP = {
  ch: { n: 'Грудь', w: 0.5, f: 1 },
  st: { n: 'Стадион', w: 0.22, f: 0.6 },
  sl: { n: 'Рукав', w: 0.14, f: 0.4 },
  tr: { n: 'Тренировочная форма', w: 0.14, f: 0.4 },
};
// письмо: «тыс.» в конце предложения не даёт двух точек подряд
const spMsg = (f, t, x) => msg(f, t, x.replace(/\.\./g, '.'), { t: 'spon' }),
  spName = i => SPL[i][0],
  spRound = v => {
    const q = v > 2e7 ? 1e5 : v > 2e6 ? 5e4 : 5e3;
    return Math.round(v / q) * q;
  };
// сколько реклама стоит клубу за сезон: та же мера, что и раньше
const spBase = c =>
  Math.pow(10, interp([58, 65, 70, 75, 80, 85, 90], [5.9, 6.4, 6.85, 7.35, 7.8, 8.18, 8.4], c.r)) *
  (LG[c.lg] && LG[c.lg].c === 'KSA' ? 2.2 : 1);
const spR = k => fmRng('sp' + G.u.club + '|' + G.y + '|' + k),
  spDl = () => D(G.y, 8, 31);
// ---------- состояние ----------
// у старой карьеры и у нового клуба сразу есть действующие договоры на прежнюю сумму
function spS() {
  const s = (G.sp = G.sp || {});
  if (s.cl === G.u.club && s.c) return s;
  const c = uc(),
    r = spR('old'),
    nw = G.d >= D(G.y, 7, 1) && G.d <= D(G.y, 8, 10),
    used = new Set();
  Object.assign(s, { cl: G.u.club, c: [], o: [], no: {}, id: s.id || 0 });
  for (const [p, n] of [['ch', 2], ['st', 3], ['sl', 1], ['tr', 1]]) {
    // в начале сезона одно место свободно: с него тренер начинает
    if (p === 'tr' && nw) continue;
    const i = spFind(c, r, used);
    used.add(i);
    s.c.push({ id: ++s.id, p, s: i, v: spRound(spBase(c) * SPP[p].w), y0: G.y, y1: G.y + n - 1, b: [], c: null, br: 0 });
  }
  if (nw) spNew(['tr'], r);
  fmFlush();
  return s;
}
const spCan = (c, i) => c.r >= SPL[i][5] && c.r <= SPL[i][6];
function spFind(c, r, used, f) {
  const L = SPL.map((x, i) => i).filter(i => spCan(c, i) && !used.has(i) && (!f || f(i)));
  return L[Math.floor(r() * L.length)] ?? 9;
}
// ---------- факты сезона ----------
const spStars = c => c.sq.map(P).filter(Boolean).reduce((a, p) => Math.max(a, p.o), 0),
  spYou = c => c.sq.map(P).filter(p => p && p.ac && p.s[0] > 0).length,
  spFans = c => {
    const L = G.fx.filter(f => f.h === c.i && f.s && !f.n && f.att);
    return L.length ? Math.round((sum(L, f => f.att) / L.length / c.cap) * 100) : Math.round(clamp(0.72 + (G.u.fans - 50) * 0.004, 0.35, 1) * 100);
  },
  spPos = c => (G.tb[c.lg] && G.tb[c.lg][c.i] && G.tb[c.lg][c.i][0] ? posIn(c.lg, c.i) : 0),
  spEur = c => Object.keys(G.cp).find(k => EUR[k] && (G.cp[k].teams || []).includes(c.i));
// условия: [что пишется, как идут дела, выполнено ли]
const SPC = {
  plc: { t: n => `Место в лиге не ниже ${n}‑го`, now: c => (spPos(c) ? spPos(c) + '‑е место' : 'сезон не начался'), ok: (c, n) => !spPos(c) || spPos(c) <= n },
  sta: { t: n => `Игрок с рейтингом ${n} или выше`, now: c => 'лучший ' + spStars(c), ok: (c, n) => spStars(c) >= n },
  you: { t: n => `${n} ${plural(n, 'воспитанник', 'воспитанника', 'воспитанников')} академии сыграли за сезон`, now: (c, n) => `${spYou(c)} из ${n}`, ok: (c, n) => spYou(c) >= n },
  att: { t: n => `Стадион заполнен хотя бы на ${n} %`, now: c => spFans(c) + ' %', ok: (c, n) => spFans(c) >= n },
};
const SPB = {
  plc: { t: n => (n === 1 ? 'Чемпионство' : `Место в лиге не ниже ${n}‑го`), ok: (c, n) => spPos(c) && spPos(c) <= n },
  tro: { t: () => 'Любой трофей', ok: c => G.u.troph.some(t => t.y === G.y && t.c === c.i) },
  grp: {
    t: () => 'Выход в плей-офф еврокубка',
    ok: c => {
      const k = spEur(c);
      return !!k && KOI[reached(k, c.i)] >= 1;
    },
  },
  eur: { t: () => 'Путёвка в еврокубок', ok: c => !!spEur(c), next: 1 },
};
// какое место обычно по силам этому составу
function spRank(c) {
  return G.clubs.filter(x => x.lg === c.lg && x.r > c.r).length + 1;
}
// ---------- предложения ----------
function spOffer(p, i, r, o = {}) {
  const c = uc(),
    [, , , , k, , , f] = SPL[i],
    K = SPK[k],
    n = o.n || 1 + Math.floor(Math.pow(r(), 1.3) * (k === 'cau' ? 3 : 4)),
    N = G.clubs.filter(x => x.lg === c.lg).length || 18,
    rk = spRank(c);
  let v = spBase(c) * SPP[p].w * K.v * f * (0.93 + r() * 0.14) * (o.m || 1) * [1.02, 1, 0.99, 0.97][n - 1];
  // условие по характеру
  const place = Math.min(N - 3, rk + (k === 'gen' ? 2 : 4) + (r() < 0.4 ? 1 : 0)),
    q = r();
  let cd = null;
  if (k === 'sta') cd = ['sta', Math.max(60, spStars(c) - (r() < 0.5 ? 1 : 2))];
  else if (k === 'you') cd = ['you', 3];
  else if (k === 'loc') cd = q < 0.45 ? ['att', Math.max(40, Math.min(85, spFans(c) - 12))] : null;
  else if (k === 'cau') cd = q < 0.5 ? ['plc', place] : q < 0.75 ? ['att', Math.max(40, Math.min(88, spFans(c) - 10))] : null;
  else if (q < 0.8) cd = ['plc', place];
  if (!cd) v *= 0.96;
  // премии
  const eu = !!spEur(c),
    T = [['plc', Math.max(1, rk - (r() < 0.5 ? 1 : 0))], ['tro'], eu && ['grp'], LG[c.lg] && rk <= 9 && ['eur']].filter(Boolean),
    b = [],
    cnt = 1 + (r() < 0.6 ? 1 : 0);
  for (let j = 0; j < cnt && T.length; j++) {
    const [z, m] = T.splice(Math.floor(r() * T.length), 1)[0];
    b.push([z, m || 0, spRound(v * (0.05 + r() * 0.06) * (k === 'cau' ? 1.7 : 1) * (z === 'tro' ? 1.4 : 1))]);
  }
  const pt = K.pt + (r() < 0.3 ? 1 : 0);
  return { id: ++G.sp.id, p, s: i, v: spRound(v), v0: spRound(v), n, b, c: cd, pt, pm: pt, x: o.x || 0 };
}
// 2–4 предложения на каждое свободное место
function spNew(L, r = spR('new')) {
  const s = G.sp,
    c = uc();
  for (const p of L) {
    const used = new Set([...s.c.map(x => x.s), ...s.o.map(x => x.s), ...Object.keys(s.no).filter(i => s.no[i] >= G.y).map(Number)]),
      n = 2 + Math.floor(r() * 3) - (s.o.some(o => o.p === p) ? 1 : 0),
      seen = new Set();
    for (let j = 0; j < n; j++) {
      // разные характеры, чтобы было из чего выбирать; деньги, которых не любят трибуны, не каждый раз
      const i = spFind(c, r, used, i => !seen.has(SPL[i][4]) && (SPL[i][8] >= 0 || r() < 0.4));
      if (used.has(i)) continue;
      used.add(i);
      seen.add(SPL[i][4]);
      s.o.push(spOffer(p, i, r));
    }
  }
}
// ---------- подпись ----------
const spWk = () => Math.max(0, Math.min(52, Math.floor((G.d - D(G.y, 7, 1)) / 7)));
function spSign(id, by) {
  const s = spS(),
    o = s.o.find(x => x.id === id);
  if (!o) return;
  s.o = s.o.filter(x => x.p !== o.p);
  s.c = s.c.filter(x => x.p !== o.p);
  s.c.push({ id: o.id, p: o.p, s: o.s, v: o.v, y0: G.y, y1: G.y + o.n - 1, b: o.b, c: o.c, br: 0 });
  // договор действует с 1 июля: прошедшие недели приходят сразу
  const w = spWk();
  if (w) fin('spon', (o.v * w) / 52);
  const z = SPL[o.s];
  msg(
    z[0],
    by ? 'Договор подписал совет директоров' : 'Договор подписан',
    `${by ? 'Срок выбора прошёл, и совет директоров выбрал спонсора сам. ' : ''}«${z[0]}» (${z[1]}): ${SPP[o.p].n.toLowerCase()}, ${money(o.v)} за сезон до 30 июня ${G.y + o.n} года.`,
    { t: 'spon' }
  );
  if (z[8] <= -0.8) msg('Болельщики', 'Нам не нравится новый спонсор', `«${z[0]}» хорошо платит, но на трибунах этой компании не рады. Пока действует договор, поддержка будет понемногу падать.`);
  else if (z[8] >= 0.7) msg('Болельщики', 'Спасибо за местную компанию', `«${z[0]}» знают все в городе. Пока действует договор, поддержка будет понемногу расти.`);
  fmFlush();
}
// ---------- переговоры ----------
// what: v больше денег, n короче срок, c снять условие. Ответ: 1 согласны, 0 нет, -1 ушли
function spAsk(id, what) {
  const s = spS(),
    o = s.o.find(x => x.id === id);
  if (!o || (what === 'n' && o.n < 2) || (what === 'c' && !o.c)) return null;
  const k = SPL[o.s][4],
    up = o.v / o.v0 - 1,
    ch = what === 'v' ? { gen: 0.7, cau: 0.45, sta: 0.55, you: 0.5, loc: 0.4 }[k] - up * 5 : what === 'n' ? 0.75 : { gen: 0.5, cau: 0.35, sta: 0.3, you: 0.35, loc: 0.7 }[k],
    ok = rnd() < ch;
  o.pt -= ok ? 1 : 1.5;
  if (o.pt <= 0 && !ok) {
    s.o = s.o.filter(x => x !== o);
    s.no[o.s] = G.y;
    msg(SPL[o.s][0], 'Мы прекращаем переговоры', 'Условия менялись слишком много раз. Мы найдём другой клуб.', { t: 'spon' });
    return -1;
  }
  if (!ok) return 0;
  if (what === 'v') {
    o.v = spRound(o.v * 1.04);
  } else if (what === 'n') {
    o.n--;
    o.v = spRound(o.v * 0.98);
  } else {
    o.c = null;
    o.v = spRound(o.v * 0.95);
  }
  return 1;
}
// ---------- деньги и настроение трибун раз в неделю ----------
function spPay() {
  const s = spS();
  let v = 0,
    f = 0;
  for (const k of s.c) {
    v += k.v / 52;
    f += SPL[k.s][8] * SPP[k.p].f;
  }
  if (f) G.u.fans = clamp(G.u.fans + f * 0.07, 0, 100);
  return v;
}
// ---------- итоги сезона ----------
function spEnd() {
  const s = spS(),
    c = uc();
  s.wait = [];
  const keep = [];
  for (const k of s.c) {
    const z = SPL[k.s],
      L = [];
    let out = 0;
    for (const [t, n, v] of k.b) {
      if (SPB[t].next) s.wait.push([k.s, t, n, v]);
      else if (SPB[t].ok(c, n)) {
        fin('spon', v);
        L.push(`Премия «${SPB[t].t(n).toLowerCase()}»: ${money(v)}.`);
      }
    }
    let good = 1;
    if (k.c) {
      const [t, n] = k.c;
      if (SPC[t].ok(c, n)) {
        const v = spRound(k.v * 0.03);
        fin('spon', v);
        L.push(`Условие выполнено, награда ${money(v)}.`);
      } else {
        good = 0;
        k.br++;
        if (k.br >= SPK[z[4]].st) {
          out = 1;
          L.push(`Условие «${SPC[t].t(n).toLowerCase()}» нарушено. Мы расторгаем договор.`);
        } else {
          const v = spRound(k.v * 0.12);
          fin('spon', -v);
          L.push(`Условие «${SPC[t].t(n).toLowerCase()}» нарушено. Штраф ${money(v)}. Если это повторится, мы можем уйти.`);
        }
      }
    }
    const last = k.y1 <= G.y;
    if (!out && last) {
      L.push(good ? 'Договор закончился. Мы довольны и предлагаем продлить его.' : 'Договор закончился.');
      if (good && k.b.length + (k.c ? 1 : 0)) s.ext = (s.ext || []).concat([[k.p, k.s]]);
    }
    if (L.length) spMsg(z[0], out ? 'Договор расторгнут' : last ? 'Договор закончился' : 'Итоги сезона', L.join(' '));
    if (!out && !last) keep.push(k);
  }
  s.c = keep;
}
function spStart() {
  const s = G.sp,
    c = uc();
  for (const [i, t, n, v] of s.wait || [])
    if (SPB[t].ok(c, n)) {
      fin('spon', v);
      msg(SPL[i][0], 'Премия за еврокубок', `Поздравляем с путёвкой в еврокубок. Премия ${money(v)} уже на счету.`, { t: 'spon' });
    }
  s.wait = null;
  s.o = [];
  const r = spR('new');
  for (const [p, i] of s.ext || []) if (spCan(c, i)) s.o.push(spOffer(p, i, r, { m: 1.02, x: 1 }));
  s.ext = null;
  const L = Object.keys(SPP).filter(p => !s.c.some(k => k.p === p));
  spNew(L, r);
  if (L.length)
    msg(
      'Коммерческий директор',
      'Предложения спонсоров',
      `Свободно: ${L.map(p => SPP[p].n.toLowerCase()).join(', ')}. Предложений: ${s.o.length}. Выбрать нужно до 31 августа, иначе решит совет директоров.`,
      { t: 'spon' }
    );
  fmFlush();
}
{
  const f = newSeason;
  newSeason = () => {
    spEnd();
    f();
    if (G.sp.cl === G.u.club) spStart();
  };
  const g = endDay;
  endDay = () => {
    g();
    if (!G || G.u.sacked) return;
    const s = spS();
    // срок выбора прошёл: совет берёт предложение с самой спокойной репутацией
    if (s.o.length && G.d > spDl())
      for (const p of new Set(s.o.map(o => o.p))) {
        const L = s.o.filter(o => o.p === p).sort((a, b) => a.v - b.v);
        spSign(L[(L.length - 1) >> 1].id, 1);
      }
    // весной напоминание о том, что под угрозой
    if (mo(G.d) === 3 && dm(G.d) === 1)
      for (const k of s.c)
        if (k.c && !SPC[k.c[0]].ok(uc(), k.c[1]))
          msg(SPL[k.s][0], 'Условие договора под угрозой', `Мы договаривались: ${SPC[k.c[0]].t(k.c[1]).toLowerCase()}. Сейчас: ${SPC[k.c[0]].now(uc(), k.c[1])}. Времени осталось до конца сезона.`, { t: 'spon' });
  };
  const h = takeJob;
  takeJob = i => {
    h(i);
    spS();
  };
}
// ---------- кто на форме ----------
// у своего клуба по договорам, у остальных постоянный спонсор только на вид
function spOf(c) {
  if (G && G.u && c.i === G.u.club && G.clubs[c.i] === c) {
    const o = {};
    for (const k of spS().c) o[k.p] = k.s;
    return o;
  }
  const r = fmRng('spv' + fmId(c) + Math.floor((fmY() + (hash(fmId(c)) % 3)) / 3)),
    u = new Set(),
    o = {},
    q = { r: c.r || 70 };
  for (const p of ['ch', 'sl', 'st', 'tr']) u.add((o[p] = spFind(q, r, u)));
  return o;
}
function spKit(c) {
  const o = spOf(c);
  return { sp: o.ch != null ? o.ch + 1 : 0, sv: o.sl != null ? o.sl + 1 : 0 };
}
// ---------- рисунок знака и названия ----------
const SPQ = {},
  spPath = i => (SPQ[i] = SPQ[i] || new Path2D(SPL[i][10]));
function spSign_(x, i, cx, cy, z, col) {
  x.save();
  x.translate(cx - z / 2, cy - z / 2);
  x.scale(z / 100, z / 100);
  x.fillStyle = col;
  x.fill(spPath(i), 'evenodd');
  x.restore();
}
const spWd = {},
  spWid = (x, i) => {
    if (spWd[i]) return spWd[i];
    x.font = spFont(40);
    const w = x.measureText(spName(i)).width / 40;
    // пока шрифт не загружен, ширина чужая: не запоминается
    if (document.fonts.check('900 40px "Flex Wide"')) spWd[i] = w;
    return w;
  };
const spFont = z => `900 ${z}px "Flex Wide","Roboto Flex",sans-serif`;
// n: номер компании + 1, a: во сколько раз место шире, чем выше
function spLogo(x, n, cx, cy, w, h, col, a = 1, ed) {
  const i = n - 1,
    t = spName(i);
  x.save();
  x.translate(cx, cy);
  x.scale(1, a);
  h /= a;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  const tw = spWid(x, i),
    row = t.length < 8,
    z = row ? Math.min(h * 0.5, (w * 0.78) / tw) : Math.min(h * 0.42, w / tw),
    g = row ? z * 1.25 : Math.min(h * 0.52, z * 2),
    X = row ? (g + z * 0.25) / 2 : 0,
    Y = row ? 0 : g / 2;
  x.font = spFont(z);
  if (ed) {
    x.strokeStyle = ed;
    x.lineWidth = z * 0.22;
    x.strokeText(t, X, Y + z * 0.04);
    x.save();
    const q = row ? [-(tw * z + z * 0.25) / 2, 0] : [0, -z * 0.55];
    x.translate(q[0] - g / 2, q[1] - g / 2);
    x.scale(g / 100, g / 100);
    x.lineWidth = 12;
    x.stroke(spPath(i));
    x.restore();
  }
  x.fillStyle = col;
  x.fillText(t, X, Y + z * 0.04);
  if (row) spSign_(x, i, -(tw * z + z * 0.25) / 2, 0, g, col);
  else spSign_(x, i, 0, -z * 0.55, g, col);
  x.restore();
}
// знак на рукаве листа: система координат рукава, u поперёк руки, v вниз
function spSleeve(x, k, m) {
  const c = fmSlv(k, m).sl;
  x.save();
  x.translate(0, 52);
  x.scale(1, 1.4 / 1.9 + 0.2);
  spSign_(x, k.sv - 1, 0, 0, 44, fmIn(c));
  x.restore();
}
// ---------- щиты и стенка ----------
const spImg = i => `img/spons/b${String(i + 1).padStart(2, '0')}.webp`;
// кто на щитах домашнего стадиона: свои спонсоры чаще, остальные постоянные для этого клуба
function spBoards(c) {
  const o = spOf(c),
    L = [o.st, o.ch, o.sl, o.st, o.tr, o.ch, o.st].filter(i => i != null),
    r = fmRng('spb' + fmId(c) + fmY()),
    u = new Set(L);
  while (L.length < 10) {
    const i = spFind(c, r, u);
    u.add(i);
    L.push(i);
  }
  return L;
}
// десять ячеек 1024 × 256 на полосе щитов 3D-матча
async function spAds(x, c) {
  const L = spBoards(c),
    I = await Promise.all(L.map(i => imgOf(spImg(i))));
  // одинаковые не рядом
  const at = [0, 3, 8, 5, 6, 1, 9, 2, 4, 7];
  I.forEach((im, j) => im && x.drawImage(im, (at[j] % 2) * 1024, (at[j] >> 1) * 256, 1024, 256));
}
// ---------- тренировочная форма ----------
function spTrain(c) {
  const o = spOf(c),
    d = lum(c.c1) > 0.5 ? mixc(c.c1, '#0E1218', 0.78) : mixc(c.c1, '#0E1218', 0.45),
    a = cdist(c.c1, d) > 90 ? c.c1 : c.c2;
  return fmFill({ c: d, z: 'yk', b: mixc(d, '#000000', 0.35), e: a, co: 'm', cc: a, cu: a, sh: '#15181C', so: '#15181C', st: a, n: fmIn(d), fx: 'dt', sp: o.tr != null ? o.tr + 1 : 0 });
}
// ---------- экран «Спонсоры» ----------
USS.spon = 'club';
const spBar = i => `<img class="sp-bn" alt="${spName(i)}" src="${spImg(i)}">`,
  spFanT = i => (SPL[i][8] <= -0.8 ? ['Трибуны против', 'dn'] : SPL[i][8] >= 0.4 ? ['Трибуны рады', 'up'] : null),
  spTerm = n => `${n} ${plural(n, 'сезон', 'сезона', 'сезонов')}`,
  spCap = s => s[0].toUpperCase() + s.slice(1);
const spCnd = c => {
  if (!c) return '<div class="sp-cd"><span>Условий нет</span></div>';
  const [t, n] = c,
    q = SPC[t];
  return `<div class="sp-cd"><span>${q.t(n)}</span><b class="${q.ok(uc(), n) ? 'up' : 'dn'}">${q.now(uc(), n)}</b></div>`;
};
const spBon = b => b.map(([t, n, v]) => `<div class="sp-cd"><span>${SPB[t].t(n)}</span><b>+${money(v)}</b></div>`).join('');
const spHd = i => {
  const f = spFanT(i),
    k = SPK[SPL[i][4]];
  return `${spBar(i)}<p class="sp-in">${spCap(SPL[i][1])}. <b>${k.n}</b>: ${k.t[0].toLowerCase() + k.t.slice(1)}.${f ? ` <span class="${f[1]}">${f[0]}.</span>` : ''}</p>`;
};
function spCardC(k) {
  return `<div class="sp-one">${spHd(k.s)}${uF3([
    ['За сезон', money(k.v)],
    ['Действует', `до 30 июня ${k.y1 + 1}`],
    k.br && ['Нарушений', `${k.br} из ${SPK[SPL[k.s][4]].st}`, 'dn'],
  ])}<h3>Условие</h3>${spCnd(k.c)}${k.b.length ? `<h3>Премии</h3>${spBon(k.b)}` : ''}</div>`;
}
function spCardO(o) {
  return `<div class="sp-of">${spHd(o.s)}<div class="sp-sm"><b class="wd">${money(o.v)}</b><span>за сезон, договор на ${spTerm(o.n)}${o.x ? ', продление' : ''}</span></div>${spCnd(o.c)}${spBon(o.b)}<div class="sp-pt"><span>Терпение</span>${Array.from({ length: o.pm }, (_, j) => `<i class="${j < Math.ceil(o.pt) ? 'on' : ''}"></i>`).join('')}</div><div class="u-bs"><button class="u-bt w" data-a="spYes:${o.id}">Подписать</button><button class="u-bt" data-a="spTalk:${o.id}">Торговаться</button></div></div>`;
}
uReg('spon', () => {
  const s = spS(),
    P0 = Object.keys(SPP),
    fr = p => s.o.filter(o => o.p === p),
    C0 = p => s.c.find(k => k.p === p);
  if (!P0.includes(U.sp)) U.sp = P0.find(p => fr(p).length) || 'ch';
  const p = U.sp,
    k = C0(p),
    L = fr(p),
    c = uc(),
    kt = p === 'tr' ? spTrain(c) : p === 'st' ? null : fmKits(c)[0];
  return uPage({
    t: 'Спонсоры',
    cls: 'sp-pg',
    r: `<span class="u-n">Все договоры: ${money(sum(s.c, k => k.v))} за сезон</span>`,
    b: `<div class="sp-pl">${P0.map(q => {
      const z = C0(q),
        n = fr(q).length;
      return `<button class="${q === p ? 'on pri' : ''}" data-a="spP:${q}"><span><b>${q === 'tr' ? TN('Тренировка', SPP[q].n) : SPP[q].n}</b><small>${z ? `${money(z.v)}, до ${z.y1 + 1}` : n ? `${n} ${plural(n, 'предложение', 'предложения', 'предложений')}` : 'Место свободно'}</small></span>${z ? spBar(z.s) : `<em>${n || ''}</em>`}</button>`;
    }).join('')}</div><div class="sp-rt sc" data-k="sp${p}">${
      k
        ? `<div class="sp-tw">${spCardC(k)}${kt && TBL() ? `<div class="sp-sh" id="spSh"></div>` : ''}</div>`
        : L.length
          ? `<p class="m">Выбрать нужно до 31 августа, иначе решит совет директоров. Деньги идут с 1 июля.</p><div class="sp-gr">${L.map(spCardO).join('')}</div>`
          : '<p class="u-em">Сейчас предложений нет. Новые придут в начале июля.</p>'
    }</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Форма', 'go:forma'],
    ],
  });
}, async () => {
  const e = $('#spSh');
  if (!e) return;
  await kitBase();
  const c = uc();
  if (e.isConnected) e.replaceChildren(fmBody(U.sp === 'tr' ? spTrain(c) : fmKits(c)[0], c, 0, '', '', 1));
});
ACT.spP = p => {
  U.sp = p;
  render();
};
ACT.spYes = id => {
  const o = spS().o.find(x => x.id === +id);
  if (!o) return;
  ask(`${spName(o.s)}: ${SPP[o.p].n.toLowerCase()}`, `${money(o.v)} за сезон, договор на ${spTerm(o.n)}.${o.c ? ` Условие: ${SPC[o.c[0]].t(o.c[1]).toLowerCase()}.` : ''} Остальные предложения на это место пропадут.`, 'Подписать', () => {
    spSign(o.id);
    saveGame();
    render();
    toast(`Договор с «${spName(o.s)}» подписан`);
  });
};
ACT.spTalk = id => {
  const o = spS().o.find(x => x.id === +id);
  if (!o) return;
  const go_ = w => () => {
    const r = spAsk(o.id, w);
    saveGame();
    render();
    toast(r === 1 ? `«${spName(o.s)}» соглашается` : r === 0 ? `«${spName(o.s)}» отказывается` : `«${spName(o.s)}» уходит с переговоров`);
  };
  uSheet(
    spName(o.s),
    [
      { n: 'Больше денег', s: money(o.v), f: go_('v') },
      o.n > 1 && { n: 'Короче на сезон', s: 'сумма чуть меньше', f: go_('n') },
      o.c && { n: 'Снять условие', s: 'сумма меньше', f: go_('c') },
    ].filter(Boolean),
    'Каждая просьба тратит терпение. Если оно кончится, спонсор уйдёт.'
  );
};
// кнопка в финансах
const spBtn = () => {
  const n = spS().o.length;
  return ['Y', n ? `Спонсоры: ${n} ${plural(n, 'предложение', 'предложения', 'предложений')}` : 'Спонсоры', 'go:spon'];
};
