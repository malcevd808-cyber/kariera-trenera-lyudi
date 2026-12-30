'use strict';
// ---------- облик игрока: кожа, причёска, цвет волос, борода, рост, сложение ----------
// Порядок: выбор владельца, фото, таблица известных игроков, нейтральный облик по ключу.
// obOf(p) отдаёт { sk 1–10, hs и bd номера из OBN, hc 0–9, ht см, bl -2…2, x мелочи }
// Строка облика: [кожа, причёска, цвет, борода, сложение, набор лиц, { мелочи }]. Мелочи, всё по желанию:
//   f  [челюсть, подбородок, скулы, длина носа, ширина носа, губы, размер глаз, посадка глаз, брови, лоб, уши, шея], каждое −10…10
//   g, tx  голова и кожа с другой головы; ec глаза 0–5; fk веснушки 0–10; bs румянец 0–10; gy седина 0–10
//   hl линия волос ниже или выше, см; rc залысины, см; ln длина волос, 1 обычная; wc цвет бровей; bc цвет бороды; bo ободок
//   sl рукава 1 короткие 2 длинные; sx гетры 1 обычные 2 низкие 3 высокие; bt бутсы 1–12; gv перчатки 1 нет 2 да; wr тейп 1 нет 2 да
//   fd выбритый висок поверх любой причёски: 1 низко 2 средне 3 высоко
//   e  тонкие черты по одной, −10…10 и чуть дальше: fw ширина лица, lid веки, остальные имена в art/lyudi/lica.py (словарь C)
//   sq ровный край волос 0–10; tc цвет концов; ri серьги 1 гвоздики 2 кольца 3 одно; sm улыбка 0–10; ac красные пятнышки 0–10; nt 1 цветок на шее
//   ft форма по размеру 0, свободная 1, мешковатая 2; os осанка: голова выше 1, ниже -1, 0 обычная
const OBN = {
  sk: ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  hs: [
    'Лысый',
    'Под машинку',
    'Короткая',
    'Выбритые виски',
    'Чёлка вперёд',
    'На пробор',
    'Зачёс назад',
    'Ёжик',
    'Кудри сверху',
    'Длинные кудри',
    'Афро',
    'Дреды',
    'Косички',
    'До плеч',
    'Пучок',
    'Залысины',
    'Кудри и бритые виски',
    'Волна назад',
    'Рваная чёлка',
    'Короткий ирокез',
    'Тонкие косички назад',
    'Длинные под ободок',
    'Короткие твисты',
    'Твисты на лоб',
    'Длинные косы',
    'Косы назад',
    'Шторки',
    'Длинная чёлка набок',
    'Афро с выбритым виском',
    'Пышные кудри',
    'Короткие волны',
    'Назад, средняя длина',
    'Короткая набок',
    'Круглое афро',
    'Короткие косички назад',
  ],
  hc: [
    'Чёрный',
    'Тёмный',
    'Каштановый',
    'Русый',
    'Светлый',
    'Рыжий',
    'Седой',
    'Обесцвеченный',
    'Тёмно-русый',
    'Пепельный',
  ],
  bd: [
    'Нет',
    'Щетина',
    'Усы',
    'Эспаньолка',
    'Короткая',
    'Густая',
    'Редкая щетина',
    'Длинная',
    'Тонкие усы',
    'Тонкие усы и бородка',
    'По контуру',
    'Окладистая',
    'На подбородке',
  ],
  f: [
    'Челюсть',
    'Подбородок',
    'Скулы',
    'Длина носа',
    'Ширина носа',
    'Губы',
    'Глаза',
    'Посадка глаз',
    'Брови',
    'Лоб',
    'Уши',
    'Шея',
  ],
  sl: ['По погоде', 'Короткие', 'Длинные'],
  sx: ['Как у всех', 'Обычные', 'Низкие', 'Высокие'],
  gv: ['В холод', 'Нет', 'Да'],
  wr: ['Как обычно', 'Нет', 'Есть'],
  fd: ['Как у причёски', 'Низкий', 'Средний', 'Высокий'],
  ri: ['Нет', 'Гвоздики', 'Кольца', 'Одно кольцо'],
  bl: ['Худой', 'Лёгкий', 'Обычный', 'Крепкий', 'Мощный'],
};
const OBSK = [
    '',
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
  ],
  OBHC = [
    '#1B1615',
    '#30231B',
    '#4F3626',
    '#755A3C',
    '#B08F5F',
    '#83431F',
    '#9A9691',
    '#DCC9A0',
    '#5F4932',
    '#87775F',
  ],
  OBEY = ['#4A2C19', '#6F4A26', '#7C7442', '#7590A2', '#8798A0', '#2F1D12'],
  // бутсы: верх, вторая краска, подошва. Все рисунки свои, без знаков
  OBBT = [
    ['#F4F5F2', '#C9CDD0', '#D8DADC'],
    ['#17181B', '#3A3D43', '#E8E8E6'],
    ['#E8432E', '#FFB22E', '#F4F1EA'],
    ['#2C6BE0', '#7FD6F5', '#F2F4F6'],
    ['#D9F02B', '#18191B', '#202124'],
    ['#F25A9B', '#FFD0E0', '#F6F4F2'],
    ['#19B7A6', '#0E2F3A', '#F1F2EE'],
    ['#F07A1E', '#1A1B1E', '#F4F2EE'],
    ['#5B35C9', '#F05AA8', '#EDEBF2'],
    ['#C9A24A', '#F7F2E2', '#F4F1EA'],
    ['#B7141F', '#F6F4F1', '#1B1B1D'],
    ['#7FD9F2', '#F3F7F8', '#2355B8'],
  ],
  OBFK = ['jw', 'ch', 'ck', 'nl', 'nw', 'lp', 'es', 'ed', 'br', 'fh', 'er', 'nk'];
// лица: голова или голова/кожа с другой головы. Светлые, средние, тёмные, постарше
const OBF = {
  l: 'Sports_Male_02,Sports_Male_04,Business_Male_03,Business_Male_06,Male_Adult_01,Male_Adult_02,Male_Adult_06,Male_Adult_08,Male_Adult_11,Male_Adult_20,Police_Male_06,Sports_Male_01,Police_Male_07,Male_Adult_16/Sports_Male_02,Business_Male_01/Male_Adult_20'.split(
    ','
  ),
  m: 'Male_Adult_07,Business_Male_05,Male_Adult_08,Business_Male_06,Male_Adult_07/Sports_Male_03,Male_Adult_04,Male_Adult_20,Male_Adult_06/Male_Adult_07,Sports_Male_01,Male_Adult_01/Male_Adult_07,Male_Adult_02/Business_Male_05,Male_Adult_12/Male_Adult_07'.split(
    ','
  ),
  d: 'Male_Adult_12,Male_Adult_04,Business_Male_05,Male_Adult_12/Male_Adult_04,Male_Adult_04/Sports_Male_03,Business_Male_05/Male_Adult_12,Male_Adult_07/Sports_Male_03,Male_Adult_07/Male_Adult_12,Business_Male_05/Male_Adult_04,Male_Adult_20/Male_Adult_12,Male_Adult_12/Business_Male_05,Male_Adult_04/Male_Adult_12,Business_Male_05/Sports_Male_03,Male_Adult_07/Male_Adult_04'.split(
    ','
  ),
  o: 'Business_Male_04,Male_Adult_13,Police_Male_07,Male_Adult_20,Sports_Male_04'.split(','),
  e: 'Business_Male_02,Male_Adult_09,Male_Adult_10'.split(','),
};
// кому к началу карьеры за 34: лицо постарше. С годами лицо не меняется
const OBOLD = D(1992, 7, 1);
// лица юниоров академии: у них готовые портреты y01…y30, облик в 3D подобран по этим картинкам
const OBYU = {
  y01: [2, 2, 2, 0],
  y02: [9, 1, 0, 0],
  y03: [3, 5, 0, 0, null, 'e'],
  y04: [5, 8, 1, 0],
  y05: [2, 6, 3, 0],
  y06: [4, 2, 0, 0],
  y07: [1, 2, 5, 0],
  y08: [3, 2, 1, 0],
  y09: [6, 6, 0, 0],
  y10: [8, 11, 0, 0],
  y11: [2, 5, 2, 0],
  y12: [3, 4, 0, 0, null, 'e'],
  y13: [4, 1, 0, 0],
  y14: [8, 8, 0, 0],
  y15: [2, 13, 3, 0],
  y16: [5, 2, 0, 0],
  y17: [3, 8, 1, 0],
  y18: [3, 2, 0, 0, null, 'e'],
  y19: [9, 1, 0, 0],
  y20: [2, 2, 2, 0],
  y21: [4, 9, 0, 0],
  y22: [6, 8, 0, 0],
  y23: [1, 4, 2, 0],
  y24: [9, 12, 0, 0],
  y25: [3, 2, 1, 0],
  y26: [3, 5, 0, 0, null, 'e'],
  y27: [1, 8, 3, 0],
  y28: [5, 8, 0, 0],
  y29: [2, 1, 2, 0],
  y30: [8, 11, 0, 0],
};
const obBoy = p => (p && p.fc && OBYU[p.fc] && yuIs(p.fc) ? OBYU[p.fc] : null),
  // портрет юниора остаётся прежним, пока владелец не поменял ему облик
  obPic = p => !!obBoy(p) && !obMine()[pkey(p)];
let OBP = {}; // разобранные фото: ключ → [sk, hs, hc, bd]
const obMine = () => (CDB.ob = CDB.ob || {}),
  obLim = a => ({
    sk: clamp(a[0] | 0, 1, 10),
    hs: clamp(a[1] | 0, 0, OBN.hs.length - 1),
    hc: clamp(a[2] | 0, 0, 9),
    bd: clamp(a[3] | 0, 0, OBN.bd.length - 1),
  });
const obTab = p => (typeof OBT === 'undefined' || p.gen ? null : OBT[pkey(p)] || null);
// постоянное число от ключа. Страна, имя и фамилия на облик не влияют
function obNeutral(k, old) {
  const h = i => hash('ob' + i + '|' + k);
  const sk = [2, 3, 3, 4, 4, 5, 5, 6][h(1) % 8],
    // во второй двадцатке вместо редких причёсок ходовые
    hs = [1, 2, 2, 3, 3, 4, 5, 6, 7, 8, 14, 15, 16, 16, 17, 17, 18, 18, 13, 19, 1, 2, 30, 32, 3, 4, 27, 31, 7, 8, 30, 1, 16, 28, 17, 32, 7, 5, 26, 1][h(2) % 40];
  return [
    sk,
    // залысины только у тех, кому за тридцать
    hs === 15 && !old ? 2 : hs,
    (sk < 4 ? [1, 1, 2, 2, 8, 8, 3, 9, 5, 4] : [0, 0, 1, 1, 1, 2, 2, 8, 0, 1])[h(3) % 10],
    [0, 0, 0, 1, 1, 6, 6, 4, 4, 3, 5, 2, 0, 0, 0, 1, 1, 6, 6, 4, 4, 4, 5, 1][h(4) % 24],
  ];
}
function obFrom(p) {
  const k = pkey(p),
    m = obMine()[k];
  if (m) return ['m', m];
  if (OBP[k] && PH[k]) return ['f', OBP[k]];
  if (obBoy(p)) return ['y', obBoy(p)];
  const t = obTab(p);
  if (t) return ['t', t];
  return ['n', obNeutral(k, p.b && p.b < OBOLD)];
}
function obOf(p) {
  const [w, a] = obFrom(p),
    o = obLim(a),
    ht = p.ht || 181,
    st = p.at ? p.at[5] : 65;
  o.ht = ht;
  // крепость: навык силы против роста
  o.bl =
    a[4] != null && (w === 'm' || w === 't')
      ? clamp(a[4], -2, 2)
      : clamp(Math.round((st - 66) / 13 - (ht - 182) / 16), -2, 2);
  o.fr = w;
  const t = w === 'm' ? obTab(p) || obBoy(p) || [] : [];
  o.fa = a[5] || t[5] || '';
  // мелочи: своё поверх таблицы
  o.x = t[6] || a[6] ? { ...t[6], ...a[6] } : {};
  return o;
}
// черты, которых нет в таблице, постоянны у каждого игрока и берутся из его ключа
function obFace(k, x) {
  const F = {};
  OBFK.forEach((n, i) => {
    const r = (hash('fc' + i + '|' + k) % 2001) / 1000 - 1;
    F[n] =
      x.f && x.f[i] != null
        ? clamp(x.f[i], -10, 10) / 10
        : +(Math.sign(r) * Math.pow(Math.abs(r), 1.25) * 0.9).toFixed(2);
  });
  return F;
}
// пропорции лица: разброс снят с настоящих снимков (глаза, нос, рот, скулы), у каждого своё место внутри него
function obPp(k, sk) {
  // сумма трёх случайных чисел: крайности редки
  const r = i => ((hash('pa' + i + '|' + k) % 1000) + (hash('pb' + i + '|' + k) % 1000) + (hash('pc' + i + '|' + k) % 1000)) / 1500 - 1,
    d = sk > 6 ? 1 : sk > 4 ? 0.5 : 0,
    wE = 109 + r(4) * 12;
  return [38.2 + r(0) * 2.6, 54.4 + r(1) * 4.4, 14.8 + d * 1.4 + r(2) * 4.6, 50.6 + r(3) * 5.6, wE, wE * 0.915 + r(5) * 5, 25.8 + d * 4.6 + r(6) * 3.6, 45 + d * 2 + r(7) * 6].map(
    v => Math.round(v * 10) / 10
  );
}
// что нужно модели: облик и лицо. Лицо у игрока всегда одно
function obModel(p, o) {
  const x = o.x || {},
    key = pkey(p),
    h = (n, m) => hash(n + '|' + key) % m,
    L = OBF[o.fa] || (o.sk > 6 ? OBF.d : o.sk > 4 ? OBF.m : p.b && p.b < OBOLD ? OBF.l.concat(OBF.o) : OBF.l),
    [g, tx] = (x.g || L[hash('fa' + key) % L.length]).split('/'),
    old = p.b && p.b < OBOLD ? 1 : 0,
    fair = o.sk < 4,
    // борода и брови у светлых и обесцвеченных темнее волос
    dk = o.hc === 7 ? (o.sk > 4 ? 0 : 3) : o.hc === 4 ? 3 : o.hc === 9 ? 3 : o.hc;
  const b = {
    sk: o.sk,
    hs: o.hs,
    hc: o.hc,
    bd: o.bd,
    ht: o.ht,
    bl: o.bl,
    fr: o.fr,
    fa: o.fa,
    g,
    tx: x.tx || tx || g,
    bc: x.bc ?? dk,
    wc: x.wc ?? (o.hc === 6 ? 8 : dk),
    seed: 1 + (hash('sd' + key) % 99991),
    f: obFace(key, x),
    ec:
      x.ec ??
      (fair ? [0, 1, 1, 2, 3, 3, 4, 0] : o.sk < 6 ? [0, 1, 0, 5, 2, 0, 1, 5] : [5, 5, 0, 5, 0, 5, 5, 0])[
        h('ec', 8)
      ],
    fk: (x.fk ?? (fair && (o.hc === 5 || h('fk', 9) === 0) ? 4 + h('fq', 5) : 0)) / 10,
    bs: (x.bs ?? 2 + h('bs', 6)) / 10,
    gy: (x.gy ?? (old && h('gy', 3) === 0 ? 2 : 0)) / 10,
    hl: x.hl ?? (h('hl', 9) - 4) / 8,
    rc: x.rc ?? (old ? h('rc', 5) * 0.35 : h('rc', 6) === 0 ? 0.6 : 0),
    ln: x.ln ?? 0.88 + h('ln', 9) * 0.03,
    // одежда: рукава, гетры, бутсы, перчатки, тейп. 0 решает погода или случай
    sl: x.sl || 0,
    sx: x.sx || [1, 1, 1, 1, 1, 2, 3, 3][h('sx', 8)],
    bt: x.bt || 1 + h('bt', 12),
    gv: x.gv || 0,
    wr: x.wr || (h('wr', 7) === 0 ? 2 : 1),
    // форма по размеру или свободнее: 0, 1, 2
    ft: x.ft ?? [0, 0, 0, 0, 1, 1][h('ft', 6)],
    os: x.os || 0,
    hot: h('sl', 10),
    gk: p.pos && p.pos[0] === 'GK' ? 1 : 0,
    pid: p.id,
  };
  if (x.bo) b.bandc = x.bo;
  // рисунок на руках: 1 левая, 2 правая, 3 обе. Узор свой, без настоящих татуировок
  if (x.tt) b.tt = x.tt;
  if (x.e) b.e = x.e;
  // выбритый висок, ровный край волос, цвет концов, серьги, улыбка, красные пятнышки, рисунок на шее
  for (const n of ['fd', 'sq', 'ri', 'sm', 'nt']) if (x[n]) b[n] = x[n];
  if (x.tc != null) b.tc = x.tc;
  // брови и насколько волосы темнее образца
  if (x.bw) b.bw = x.bw;
  if (x.dk) b.dk = x.dk;
  // общие пропорции лица: у кого нет своих, те берутся из ключа
  if (x.pp) b.pp = x.pp;
  else {
    b.pp = obPp(key, o.sk);
    const q = (n, lo, hi) => lo + (hash('pe' + n + '|' + key) % (hi - lo + 1));
    b.e = { es: q(1, -2, 3), mw: q(6, -2, 2), nt: q(11, -2, 2), lid: q(10, -2, 2), ...b.e };
    if (!b.bw) b.bw = [q(12, 0, 4), q(13, -2, 2), q(14, 0, 6), q(15, -2, 3), q(16, -3, 2), q(17, -1, 3)];
    if (b.dk == null && o.hc !== 6) b.dk = q(18, 0, 3);
    if (!b.bn) b.bn = q(19, -2, 3);
    if (o.fr === 'n') {
      // полуулыбка, переход на висках, ровный край волос: у кого как. Рот в покое закрыт, зубы видны только в радости
      b.sm = b.sm || [0, 0, 0, 0, 0, 1, 1, 2, 2, 3][q(20, 0, 9)];
      if (!b.fd && [1, 2, 4, 5, 7, 17, 30, 31, 32].includes(o.hs)) b.fd = [0, 0, 0, 1, 1, 2, 2, 3][q(21, 0, 7)];
      b.sq = b.sq || q(22, 0, 9);
    }
  }
  if (x.pk != null) b.pk = x.pk;
  if (x.pr) b.pr = x.pr;
  // насколько борода реже обычной
  if (x.bn) b.bn = x.bn;
  // причёска ниже и плотнее; подбородок уже
  if (x.lw) b.lw = x.lw;
  if (x.ck) b.ck = x.ck;
  if (x.ac) b.ac = x.ac / 10;
  return b;
}
// что надето сверх формы. cold: на улице меньше шести градусов
function obGear(b, o = {}) {
  const cold = o.cold ? 1 : 0;
  return {
    sl: b.gk || (b.sl ? b.sl === 2 : cold ? b.hot < 7 : b.hot < 2) ? 1 : 0,
    gv: b.gk ? 2 : b.gv ? (b.gv === 2 ? 1 : 0) : cold && b.hot < 5 ? 1 : 0,
    wr: b.wr === 2 && !b.gk ? 1 : 0,
    sx: b.sx,
    bt: OBBT[(b.bt - 1) % 12],
    cap: o.cap ? 1 : 0,
    tt: b.tt || 0,
    ts: b.seed,
  };
}
// лист формы для новых людей. Низкие гетры: открытая нога одного тона с коленом
function obSheet(sk, k, o) {
  const c = kitSheet(obArm(sk), k, o);
  if (!o.ge || o.ge.sx !== 2) return c;
  const x = c.getContext('2d'),
    q = document.createElement('canvas'),
    z = c.width / 1024;
  q.width = 266 * z;
  q.height = 96 * z;
  const y = q.getContext('2d');
  for (const X of [0, 758]) {
    y.drawImage(c, X * z, 214 * z, q.width, q.height, 0, 0, q.width, q.height);
    // кусок ноги перевёрнут, чтобы край совпал с кожей под коленом
    x.save();
    x.setTransform(1, 0, 0, -1, X * z, 430 * z);
    x.drawImage(q, 0, 0, q.width, q.height, 0, 0, q.width, 122 * z);
    x.restore();
  }
  c.lo = 1;
  return c;
}
// капитан: у своей команды выбор владельца, у чужих самый сильный
function obCap(p) {
  if (!p || p.c == null || !G) return 0;
  const c = C(p.c);
  if (!c || !c.sq) return 0;
  if (G.u && c === uc() && G.u.tac && c.sq.includes(G.u.tac.cap)) return G.u.tac.cap === p.id ? 1 : 0;
  let q = null;
  for (const i of c.sq) {
    const z = P(i);
    if (z && (!q || z.o > q.o)) q = z;
  }
  return q === p ? 1 : 0;
}
// цвет рук на листе формы против её собственной кожи
const OBARM = ['', '#E3AF92', '#DCA484', '#D29876', '#C58A67'],
  obArm = sk =>
    [1, 3, 5].map((i, j) => parseInt((OBARM[sk] || OBSK[sk]).slice(i, i + 2), 16) / [203, 146, 118][j]);

// остальные люди: тренеры, журналисты, сотрудники, гости. Имена прежние, голова новая.
// кожа, причёска, цвет волос, борода, лицо (или смесь двух) и мелочи, как в obtab.js. Own_* остаются собой
const OBLU = {
  Business_Male_01: [3, 5, 2, 0, 'Business_Male_01', { ln: 0.9 }],
  Business_Male_02: [3, 2, 0, 0, 'Business_Male_02'],
  Business_Male_03: [3, 5, 0, 1, 'Business_Male_03'],
  Business_Male_04: [3, 0, 6, 1, 'Business_Male_04', { bc: 6, wc: 8 }],
  Business_Male_05: [5, 1, 1, 3, 'Business_Male_05'],
  Business_Male_06: [3, 6, 0, 0, 'Business_Male_06', { gy: 2 }],
  Business_Male_07: [3, 15, 6, 0, 'Business_Male_04/Police_Male_07', { rc: 2.6, wc: 6 }],
  Male_Adult_02: [3, 18, 1, 0, 'Male_Adult_02'],
  Male_Adult_03: [3, 6, 6, 0, 'Male_Adult_13/Business_Male_04', { wc: 6 }],
  Male_Adult_04: [5, 2, 0, 4, 'Male_Adult_04'],
  Male_Adult_05: [3, 6, 1, 5, 'Police_Male_07', { gy: 4, bc: 6 }],
  Male_Adult_06: [3, 8, 2, 0, 'Male_Adult_06'],
  Male_Adult_07: [4, 4, 0, 1, 'Male_Adult_07'],
  Male_Adult_08: [3, 2, 8, 0, 'Male_Adult_08'],
  Male_Adult_10: [4, 5, 0, 0, 'Male_Adult_10'],
  Male_Adult_12: [8, 1, 0, 0, 'Male_Adult_12'],
  Male_Adult_13: [3, 15, 2, 0, 'Male_Adult_13', { rc: 2 }],
  Male_Adult_14: [3, 15, 2, 1, 'Male_Adult_13/Business_Male_01', { rc: 2.8 }],
  Male_Adult_16: [2, 7, 4, 0, 'Male_Adult_16'],
  Male_Adult_20: [3, 2, 2, 1, 'Male_Adult_20'],
  Business_Female_01: [5, 13, 0, 0, 'Female_Adult_11'],
  Business_Female_02: [2, 13, 4, 0, 'Business_Female_02', { ln: 0.8 }],
  Business_Female_03: [3, 13, 0, 0, 'Business_Female_04', { ln: 0.6 }],
  Business_Female_04: [3, 14, 2, 0, 'Business_Female_01'],
  Female_Adult_02: [3, 14, 1, 0, 'Female_Adult_02'],
  Female_Adult_05: [4, 13, 0, 0, 'Female_Adult_05', { ln: 0.65 }],
  Female_Adult_07: [3, 21, 2, 0, 'Female_Adult_07'],
  Female_Adult_09: [3, 21, 8, 0, 'Female_Adult_05/Business_Female_01'],
  Female_Adult_11: [5, 9, 0, 0, 'Business_Female_03/Female_Adult_11'],
  Female_Adult_14: [3, 13, 8, 0, 'Female_Adult_07/Female_Adult_05', { ln: 0.85 }],
  Female_Adult_15: [3, 9, 5, 0, 'Business_Female_01/Female_Adult_02', { fk: 4 }],
};
function obLyud(id) {
  const [sk, hs, hc, bd, fa, x = {}] = OBLU[id],
    [g, tx] = fa.split('/'),
    h = (n, m) => hash(n + '|' + id) % m,
    dk = hc === 4 || hc === 9 ? 3 : hc;
  return {
    sk,
    hs,
    hc,
    bd,
    ht: 181,
    bl: 0,
    g,
    tx: tx || g,
    bc: x.bc ?? dk,
    wc: x.wc ?? dk,
    seed: 1 + h('sd', 99991),
    f: {},
    ec: (sk < 4 ? [0, 1, 1, 2, 3, 3, 4, 0] : [0, 1, 0, 5])[h('ec', sk < 4 ? 8 : 4)],
    fk: (x.fk || 0) / 10,
    bs: 0.35,
    gy: (x.gy || 0) / 10,
    hl: 0,
    rc: x.rc || 0,
    ln: x.ln || 1,
    old: 0,
    fem: /Female/.test(id) ? 1 : 0,
  };
}

// ---------- 3D ----------
const OBTK = S => TRX.Taktika && S instanceof TRX.Taktika;
const OB = {
  K: null,
  on: [],
  // открыта ли 3D-сцена
  busy() {
    this.on = this.on.filter(s => s.r && !s.r.getContext().isContextLost());
    return this.on.length > 0;
  },
  // подключается один раз вместе с библиотекой
  patch() {
    if (!window.TRX || TRX.obp || !TRX.ObKit) return;
    TRX.obp = 1;
    // на крупных планах матча подробные головы
    if (TRX.Pole3 && TRX.ObKit.match) TRX.ObKit.match(TRX.Pole3);
    // сцены на учёте: портреты рисуются, только пока ни одной нет, и уступают место сразу
    for (const k of ['Stage', 'Press', 'Pitch', 'Gala', 'Sign', 'Tunnel', 'Office', 'Taktika', 'Pole3'])
      if (TRX[k])
        TRX[k] = new Proxy(TRX[k], {
          construct(C_, a, N) {
            OBH.stop();
            const s = Reflect.construct(C_, a, N);
            // закрытые сцены из учёта убираем, иначе их память не отдаётся
            OB.busy();
            OB.on.push(s);
            return s;
          },
        });
    const add = TRX.Press.prototype.add;
    TRX.Press.prototype.add = async function (id, nm, sm, kit) {
      const o = id && id.ob;
      if (o)
        try {
          return await OB.put(this, o, {
            nm,
            sm,
            kit: kit && (await kit(String(id))),
            z: 1024,
            near: this instanceof TRX.Tunnel ? 900 : 0,
          });
        } catch (e) {
          console.warn('oblik', e.message);
        }
      const n = id && id.ob ? String(id) : id;
      if (!kit && OBLU[n])
        try {
          // тренер у доски стоит далеко, подробная причёска там не видна
          return await (await OB.kit()).lyud(this, n, obLyud(n), OBTK(this) ? 0 : nm, sm, add);
        } catch (e) {
          console.warn('oblik', e.message);
        }
      return add.call(this, n, nm, sm, kit);
    };
  },
  kit() {
    return (this.K =
      this.K ||
      trxLib()
        .then(() => new TRX.ObKit('img/lyudi/', 'img/press/m/').init())
        .catch(e => ((this.K = null), Promise.reject(e))));
  },
  // модель в сцену Press, Pitch или Pole3
  async put(S, o, q) {
    // в матче и в тоннеле людей много: волосы полосами, а не отдельными волосками
    if ((TRX.Pole3 && S instanceof TRX.Pole3) || (TRX.Tunnel && S instanceof TRX.Tunnel) || OBTK(S))
      q.low = 1;
    // над доской люди видны издалека
    if (OBTK(S)) q.hq = -2;
    const K = await this.kit(),
      m = await K.man(S, o, q),
      at = m.at,
      s = (o.ht || 181) / 181;
    // sc остаётся без роста: при ходьбе сцена передаёт его обратно, иначе рост умножался бы каждый кадр
    m.at = function (x, z, y, k = 1) {
      at.call(this, x, z, y, k);
      this.g.scale.multiplyScalar(s);
      return this;
    };
    // картинки голов нужны только при сборке
    clearTimeout(this.tm);
    this.tm = setTimeout(() => K.trim(), 6000);
    return m;
  },
};
// игрок в форме для любой сцены. o: { kit цвета, gk, sheet готовый лист формы, no, nm, cr, md, z }
async function obMan(S, p, o = {}) {
  await trxLib();
  OB.patch();
  await obReady([p]);
  const b = obModel(p, obOf(p));
  let sh = o.sheet;
  if (!sh || sh.obs !== b.sk) {
    await kitBase();
    sh = obSheet(b.sk, o.kit || kitOf(p.c != null ? C(p.c) : NOC), {
      no: o.no ?? p.no,
      nm: o.nm ?? sn(p),
      cr: o.cr,
      md: o.md,
      ge: obGear(b, { cold: o.cold, cap: o.cap ?? obCap(p) }),
    });
  }
  return OB.put(S, b, {
    nm: p,
    kit: sh,
    z: o.z || (TRX.Pole3 && S instanceof TRX.Pole3 ? 512 : 1024),
    sweat: o.sweat,
  });
}
window.obMan = obMan;
{
  // библиотека 3D грузится позже: подключаемся в тот момент, когда она появится
  let T = window.TRX;
  Object.defineProperty(window, 'TRX', { configurable: true, get: () => T, set: v => ((T = v), OB.patch()) });
  OB.patch();
  // сцены просят у headsFor имя головы. Имя остаётся прежним, облик едет вместе с ним
  const f = headsFor;
  headsFor = async function (L) {
    const r = await f(L);
    try {
      await obReady(L);
      // портреты с заставки успевают дорисоваться до того, как сцена займёт видеокарту
      await OBH.idle(1500);
      return r.map((h, i) => (L[i] ? Object.assign(new String(h), { ob: obModel(L[i], obOf(L[i])) }) : h));
    } catch (e) {
      return r;
    }
  };
  const k = kitSkin;
  kitSkin = async function (h, q, o) {
    if (!h || !h.ob) return k(h, q, o);
    await kitBase();
    const c = obSheet(h.ob.sk, q, {
      ge: obGear(h.ob, { cold: o.cold, cap: o.cap ?? obCap(P(h.ob.pid)) }),
      ...o,
    });
    c.obs = h.ob.sk;
    return c;
  };
}

// ---------- облик по фото ----------
// Всё считается на устройстве по уменьшенной картинке 128 на 128
const OBZ = 128;
function obLook(im) {
  const n = OBZ,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, n, n);
  const D = x.getImageData(0, 0, n, n).data,
    A = new Uint8Array(n * n);
  let op = 0;
  for (let i = 0; i < n * n; i++) {
    A[i] = D[i * 4 + 3] > 140 ? 1 : 0;
    op += A[i];
  }
  if (op > n * n * 0.97) obCut(D, A, n);
  return obRead(D, A, n);
}
// ровный фон убирается заливкой от краёв
function obCut(D, A, n) {
  const Q = [],
    at = (x, y) => (y * n + x) * 4,
    B = [];
  // цвет фона по строкам: края слева и справа
  for (let y = 0; y < n; y++) {
    const b = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < 4; x++) {
        b[k] += D[at(x, y) + k] / 4;
        b[k + 3] += D[at(n - 1 - x, y) + k] / 4;
      }
    }
    B.push(b);
  }
  // ниже плеч край занят одеждой: берём цвет сверху
  const m = (n * 0.35) | 0;
  for (let y = m; y < n; y++) B[y] = B[m];
  // соседние точки фона почти одинаковы, а у края фигуры цвет прыгает
  const go = (x, y, f) => {
    if (x < 0 || y < 0 || x >= n || y >= n || !A[y * n + x]) return;
    const u = x / (n - 1),
      i = at(x, y),
      b = B[y];
    let d = 0,
      s = 0;
    for (let k = 0; k < 3; k++) {
      d += Math.abs(D[i + k] - (b[k] * (1 - u) + b[k + 3] * u));
      if (f >= 0) s += Math.abs(D[i + k] - D[f + k]);
    }
    if (d > 62 || (d > 12 && s > 15)) return;
    A[y * n + x] = 0;
    Q.push(x, y);
  };
  for (let i = 0; i < n; i++) {
    go(i, 0, -1);
    if (i < n * 0.6) {
      go(0, i, -1);
      go(n - 1, i, -1);
    }
  }
  while (Q.length) {
    const y = Q.pop(),
      x = Q.pop(),
      f = at(x, y);
    go(x + 1, y, f);
    go(x - 1, y, f);
    go(x, y + 1, f);
    go(x, y - 1, f);
  }
  // мелкие островки фона
  for (let q = 0; q < 2; q++)
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const i = y * n + x;
        if (A[i] && A[i - 1] + A[i + 1] + A[i - n] + A[i + n] < 2) A[i] = 0;
      }
}
const SKQ = [60.4, -12.05, 12];
const obMed = a => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0);
function obRead(D, A, n) {
  const L = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) L[i] = D[i * 4] * 0.3 + D[i * 4 + 1] * 0.59 + D[i * 4 + 2] * 0.11;
  // макушка: первая строка, где силуэт шире нескольких точек; ось головы по верхней части
  const W = [];
  for (let y = 0; y < n; y++) {
    let a = n,
      b = -1,
      k = 0;
    for (let x = 0; x < n; x++)
      if (A[y * n + x]) {
        a = Math.min(a, x);
        b = x;
        k++;
      }
    W.push([a, b, k]);
  }
  let T = W.findIndex((w, y) => w[2] > n * 0.07 && W[Math.min(n - 1, y + 3)][2] > n * 0.1);
  if (T < 0) return null;
  // похоже на кожу: красного больше, чем синего, и цвет не серый
  const sk0 = i => {
    const r = D[i * 4],
      g = D[i * 4 + 1],
      b = D[i * 4 + 2];
    return A[i] && r > 38 && r > g * 1.04 && g > b * 0.93 && (r - b) / r > 0.13 && (r - b) / r < 0.72;
  };
  // лицо: самое широкое пятно кожи по столбцам под макушкой
  let sx = 0,
    sn_ = 0;
  for (let y = T + ((n * 0.1) | 0); y < Math.min(n, T + n * 0.42); y++)
    for (let x = 0; x < n; x++)
      if (sk0(y * n + x) && L[y * n + x] > 45) {
        sx += x;
        sn_++;
      }
  if (sn_ < 40) return null;
  const cx = Math.round(sx / sn_);
  // образец кожи: середина лица
  const pick = (x0, x1, y0, y1, f) => {
    const r = [];
    for (let y = Math.max(0, y0 | 0); y < Math.min(n, y1); y++)
      for (let x = Math.max(0, x0 | 0); x < Math.min(n, x1); x++)
        if (A[y * n + x] && (!f || f(y * n + x))) r.push(y * n + x);
    return r;
  };
  const med = (R, k) => obMed(R.map(i => (k < 0 ? L[i] : D[i * 4 + k])));
  let R = pick(cx - n * 0.1, cx + n * 0.1, T + n * 0.12, T + n * 0.34, sk0);
  if (R.length < 25) return null;
  const mid = med(R, -1);
  R = R.filter(i => L[i] > mid * 0.8);
  let S = [0, 1, 2].map(k => med(R, k));
  const close = (i, t = 1) => {
    // тот же цвет при другой яркости
    const r = D[i * 4],
      g = D[i * 4 + 1],
      b = D[i * 4 + 2],
      l = L[i] / (S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11);
    return (
      A[i] &&
      l > 0.58 &&
      l < 1.6 &&
      Math.abs(r / (r + g + b) - S[0] / (S[0] + S[1] + S[2])) < 0.055 * t &&
      Math.abs(b / (r + g + b) - S[2] / (S[0] + S[1] + S[2])) < 0.06 * t
    );
  };
  const sl0 = S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11,
    wideSk = i => sk0(i) && L[i] > sl0 * 0.42;
  // ширина лица на уровне щёк и линия волос
  const run = y => {
    let a = cx,
      b = cx,
      k = 0;
    for (let x = cx, m = 0; x > 0 && m < 3; x--) wideSk(y * n + x) ? ((a = x), (m = 0)) : m++;
    for (let x = cx, m = 0; x < n && m < 3; x++) wideSk(y * n + x) ? ((b = x), (m = 0)) : m++;
    k = b - a;
    return [a, b, k];
  };
  let fw = 0;
  const ws = [];
  for (let y = T + ((n * 0.13) | 0); y < Math.min(n, T + n * 0.32); y++) ws.push(run(y)[2]);
  ws.sort((a, b) => a - b);
  fw = clamp(ws[Math.floor(ws.length * 0.75)], n * 0.14, n * 0.5);
  let hl = -1;
  for (let y = T; y < Math.min(n, T + fw * 1.2); y++) {
    let k = 0,
      q = 0;
    for (let x = Math.round(cx - fw * 0.2); x <= cx + fw * 0.2; x++) {
      q++;
      k += close(y * n + x) ? 1 : 0;
    }
    if (k > q * 0.6) {
      hl = y;
      break;
    }
  }
  if (hl < 0) hl = T + Math.round(fw * 0.3);
  // подбородок и глаза по пропорциям лица
  const ch = Math.min(n - 1, Math.round(clamp(hl + fw * 1.06, T + fw * 1.22, T + fw * 1.52))),
    fh = ch - hl,
    eye = Math.round(ch - fw * 0.62);
  // щёки и лоб без теней
  R = pick(cx - fw * 0.36, cx + fw * 0.36, eye + fw * 0.1, eye + fw * 0.32, close).concat(
    pick(cx - fw * 0.22, cx + fw * 0.22, hl + fh * 0.06, eye - fw * 0.2, close)
  );
  if (R.length < 12) R = pick(cx - fw * 0.36, cx + fw * 0.36, hl, eye + fw * 0.36, close);
  if (!R.length) return null;
  R.sort((a, b) => L[a] - L[b]);
  R = R.slice(Math.floor(R.length * 0.25), Math.ceil(R.length * 0.8));
  S = [0, 1, 2].map(k => med(R, k));
  const sl = S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11;
  // светлота и теплота щеки против шкалы 1–10; у тёмной кожи на снимке больше бликов, шкала там растянута
  let sv = SKQ[0] + SKQ[1] * Math.log(sl) + (SKQ[2] * (S[0] - S[2])) / S[0];
  if (sv > 6.6) sv += (sv - 6.6) * 0.15;
  const sk = clamp(Math.round(sv), 1, 10);
  // волосы: над лбом и по бокам от лба
  const vol = (hl - T) / fw,
    H = pick(
      cx - fw * 0.34,
      cx + fw * 0.34,
      T + 1,
      Math.max(T + 3, hl - 1),
      i => !close(i, 0.8) || L[i] < sl * 0.62
    ),
    all = pick(cx - fw * 0.34, cx + fw * 0.34, T + 1, Math.max(T + 3, hl - 1));
  const hv = H.length / Math.max(1, all.length);
  let hs = 2,
    hc = 1;
  const C3 = H.length > 5 ? [0, 1, 2].map(k => med(H, k)) : S.map(v => v * 0.6),
    hL = C3[0] * 0.3 + C3[1] * 0.59 + C3[2] * 0.11,
    // светлая часть волос точнее говорит о цвете
    up =
      H.length > 5
        ? H.slice()
            .sort((a, b) => L[b] - L[a])
            .slice(Math.floor(H.length * 0.08), Math.ceil(H.length * 0.4))
        : [],
    U = up.length ? [0, 1, 2].map(k => med(up, k)) : C3,
    uL = U[0] * 0.3 + U[1] * 0.59 + U[2] * 0.11,
    sat = (U[0] - U[2]) / Math.max(20, U[0]),
    hue = (U[0] - U[1]) / Math.max(12, U[0] - U[2]); // 1 красный, 0 жёлтый
  if (vol < 0.05 || (hv < 0.22 && H.length < 20)) hs = 0;
  if (uL > 165 && sat < 0.42) hc = 7;
  else if (sat < 0.2 && uL > 78) hc = 6;
  else if (sat > 0.42 && hue > 0.56 && U[0] > 92) hc = 5;
  else if (uL > 118) hc = 4;
  else if (uL > 80) hc = 3;
  else if (uL > 57) hc = 2;
  else if (uL > 40) hc = 1;
  else hc = 0;
  // по бокам: сколько волос на уровне глаз и ниже ушей
  const hairy = i =>
      A[i] &&
      !close(i, 1.1) &&
      Math.abs(L[i] - hL) < 26 + hL * 0.3 &&
      Math.abs(D[i * 4] - D[i * 4 + 2] - (C3[0] - C3[2])) < 34,
    band = (y0, y1, a, b) => {
      const q = pick(cx - fw * b, cx - fw * a, y0, y1).concat(pick(cx + fw * a, cx + fw * b, y0, y1)),
        ar = 2 * (b - a) * fw * (y1 - y0);
      return q.filter(hairy).length / Math.max(1, ar);
    },
    side = band(eye - fw * 0.3, eye - fw * 0.05, 0.4, 0.66),
    low = band(eye + fw * 0.35, eye + fw * 0.7, 0.42, 0.8),
    wide = band(hl - fw * 0.05, eye - fw * 0.15, 0.6, 0.95),
    // рваный рисунок: кудри, дреды
    e = [];
  for (const i of H)
    if (i % n > 1 && i % n < n - 2 && i > n * 2)
      e.push(Math.abs(L[i] - (L[i - 2] + L[i + 2] + L[i - 2 * n] + L[i + 2 * n]) / 4));
  const rough = e.length ? e.reduce((a, b) => a + b, 0) / e.length / (hL + 14) : 0;
  // неровность контура макушки
  let jag = 0,
    jn = 0;
  for (let q = Math.round(cx - fw * 0.42); q <= cx + fw * 0.42; q++) {
    const top = z => {
      for (let y = 0; y < n; y++) if (A[y * n + z]) return y;
      return n;
    };
    if (q > 2 && q < n - 3) {
      jag += Math.abs(top(q) - (top(q - 2) + top(q + 2)) / 2);
      jn++;
    }
  }
  jag /= Math.max(1, jn);
  if (hs) {
    // слишком рваный край даёт не причёска, а неровно убранный фон
    const curl = rough > 0.225 && jag > 0.5 && jag < 0.95;
    // длинные волосы идут от висков без разрыва, а шарф и воротник начинаются ниже
    if (low > 0.085 && side > 0.3) hs = sk > 6 ? 11 : curl ? 9 : 13;
    else if (side > 0.7 && rough > 0.15 && sk < 7) hs = curl ? 9 : 5;
    else if (vol > 0.6 && curl) hs = 10;
    else if (vol < 0.24) hs = 1;
    else if (curl) hs = 8;
    else if (vol > 0.46) hs = 4;
    else if (side < 0.1) hs = 3;
    else if (vol > 0.38) hs = 5;
    else hs = 2;
  }
  // борода: подбородок, челюсть и место над губой против щёк
  const dk = (x0, x1, y0, y1) => {
      const q = pick(cx + fw * x0, cx + fw * x1, ch + fw * y0, ch + fw * y1);
      return q.length ? med(q, -1) / sl : 1;
    },
    chin = dk(-0.13, 0.13, -0.11, -0.02),
    jaw = (dk(-0.36, -0.22, -0.26, -0.1) + dk(0.22, 0.36, -0.26, -0.1)) / 2,
    lip = dk(-0.12, 0.12, -0.29, -0.23);
  let bd = 0;
  const k = sk > 6 ? 0.1 : 0;
  if (chin < 0.45 - k && jaw < 0.5 - k) bd = 5;
  else if (chin < 0.6 - k && jaw < 0.66 - k) bd = 4;
  else if (chin < 0.55 - k && jaw > 0.78 && lip < 0.7) bd = 3;
  else if (lip < 0.45 - k && chin > 0.8) bd = 2;
  else if (chin < 0.66 - k && lip < 0.66 - k) bd = 1;
  return Object.assign([sk, hs, hc, bd], {
    dbg: {
      A,
      T,
      hl,
      ch,
      cx,
      fw,
      S,
      U,
      vol,
      side,
      low,
      wide,
      rough,
      jag,
      chin,
      jaw,
      lip,
      sat,
      hue,
      uL,
      hv,
      sl,
    },
  });
}
const obLoad = u =>
  new Promise(r => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = u;
  });
let OBW = 0;
async function obPhoto(k) {
  const i = PH[k] && (await obLoad(PH[k]));
  if (!i) return null;
  let a = null;
  try {
    a = obLook(i);
  } catch (e) {}
  // фото, которое не разобралось, второй раз не считаем
  OBP[k] = a ? a.slice(0, 4) : null;
  clearTimeout(OBW);
  OBW = setTimeout(() => DBX.set('obph', OBP), 800);
  return OBP[k];
}
// перед сценой: у кого есть фото и нет разбора
async function obReady(L) {
  for (const p of L) {
    const k = p && pkey(p);
    if (k && PH[k] && OBP[k] === undefined && !obMine()[k]) await obPhoto(k);
  }
}
{
  const f = setPhoto;
  setPhoto = async function (k, d) {
    delete OBP[k];
    const r = await f(k, d);
    DBX.set('obph', OBP);
    return r;
  };
  const g = setPhotos;
  setPhotos = async function (L) {
    for (const [k] of L) delete OBP[k];
    const r = await g(L);
    DBX.set('obph', OBP);
    return r;
  };
  const o = DBX.open;
  DBX.open = async function () {
    const r = await o.apply(this, arguments);
    try {
      OBP = (await DBX.get('obph')) || {};
    } catch (e) {}
    return r;
  };
}

// ---------- портреты ----------
// Голова рисуется той же моделью без тела и ложится на картинку формы из bust.js. Ключ картинки: облик, а не игрок,
// поэтому одинаковые головы считаются один раз. Готовые лежат на устройстве под ключами obh:
const OBV = 12,
  OBR = { s: 256, m: 880 },
  // размер готового портрета по видам BUV: список, крупно, по пояс, в рост, со спины
  OBZ3 = { s: [256, 256], h: [960, 960], m: [900, 900], f: [560, 1415], b: [760, 1102] },
  OBCR = new WeakMap();
// герб мог загрузить владелец: в ключ идёт отпечаток картинки
const obCrest = c => {
  const i = CRI[crKey(c)];
  if (!i || !i.src) return c.k0 || c.n;
  if (!OBCR.has(i)) OBCR.set(i, hash(i.src));
  return OBCR.get(i);
};
const obKitOf = (c, o) => o.k || (o.gk ? GKK(c) : kitOf(c));
const obWait = ms => new Promise(r => setTimeout(r, ms));
const obSig = b =>
  [
    b.g,
    b.sk,
    b.hs,
    b.hc,
    b.bd,
    hash(
      [
        b.bw,
        b.bn,
        b.lw,
        b.ck,
        b.pp,
        b.pk,
        b.dk,
        b.pr,
        b.tx,
        b.bc,
        b.wc,
        b.seed,
        b.ec,
        b.fk,
        b.bs,
        b.gy,
        b.hl,
        b.rc,
        b.ln,
        b.bandc,
        ...OBFK.map(n => b.f[n]),
        ...[b.fd, b.sq, b.ri, b.sm, b.nt, b.tc, b.ac, b.e && JSON.stringify(b.e)].filter(v => v != null),
      ].join()
    ),
  ].join('_');
const OBH = {
  ok: 1,
  S: null,
  q: [],
  n: 0,
  run: 0,
  has: new Map(),
  id: (p, z) => 'ob' + (z === 's' ? 's' : 'm') + ':' + obSig(obModel(p, obOf(p))),
  // портрет целиком: облик, форма, вид
  fid(p, c, z, o = {}) {
    const b = obModel(p, obOf(p)),
      k = obKitOf(c, o),
      n = z === 'f' || z === 'b';
    return (
      (z === 's' ? 'obs:' : 'obm:') +
      obSig(b) +
      '~' +
      z +
      hash(
        [
          k.c,
          k.d,
          k.p,
          k.sg || k.sh,
          c.ab,
          obCrest(c),
          n ? o.no || '' : '',
          z === 'b' ? o.nm || '' : '',
          ...(z === 's' ? [b.bl] : [b.bl, b.sl, b.sx, b.bt, b.wr, b.gv, b.tt, b.hot, b.ft]),
        ].join('|')
      )
    );
  },
  got: (p, c, z, o) => !!BUI[OBH.fid(p, c, z, o)],
  // портрет в памяти, с устройства или новый. 0: сейчас нельзя, видеокарта занята сценой
  async full(p, c, z, o = {}) {
    const id = this.fid(p, c, z, o);
    if (BUI[id] || (await this.disk(id))) return 1;
    if (OB.busy()) return 0;
    const r = (this.dr || Promise.resolve()).then(() => (BUI[id] ? 1 : this.make(id, p, c, z, o)));
    this.dr = r.catch(() => 0);
    return r;
  },
  async make(id, p, c, z, o) {
    const b = obModel(p, obOf(p)),
      K = await OB.kit(),
      S = await this.studio();
    if (!S) return 0;
    await kitBase();
    const k = obKitOf(c, o),
      n = z === 'f' || z === 'b' ? 2 : z === 's' ? 0.5 : 1,
      no = n > 1 ? o.no || '' : '',
      nm = z === 'b' ? o.nm || '' : '',
      ge = z === 's' ? null : obGear(b, { cap: 0 }),
      kit = {
        key: [n, k.c, k.d, k.p, k.sg || k.sh, c.ab, obCrest(c), b.sk, no, nm, ge && JSON.stringify(ge)].join(
          '|'
        ),
        cv: () => {
          const q = obSheet(b.sk, k, { no, nm, z: n, ge: ge || undefined });
          if (c.ab) drawBadge(q.getContext('2d'), c, 568, 615, 44);
          return q;
        },
      },
      [w, h] = OBZ3[z],
      q = z === 's' ? 1.25 : SET.sp && SET.sp.hq === 0 ? 1 : 1.3,
      f = await S.bust(
        K,
        b,
        kit,
        { ...BUV[z], z: z === 's' ? 512 : 1024 },
        Math.round(w * q),
        Math.round(h * q),
        z === 'b'
      );
    if (this.S !== S) return 0;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const x = cv.getContext('2d', { willReadFrequently: z === 's' });
    x.imageSmoothingQuality = 'high';
    x.drawImage(f, 0, 0, w, h);
    this.put(id, cv, null, obArm(b.sk));
    cv.toBlob(f => f && DBX.set('obh:' + OBV + id, { f }).catch(() => {}), 'image/webp', 0.92);
    return 1;
  },
  use: () => OBH.ok && typeof BU !== 'undefined' && buOn(),
  // задание на портрет; метка едет в конце адреса силуэта, по ней картинка потом меняется
  ask(p, c, z, o, key) {
    let j = this.q.find(x => x.key === key);
    if (!j) {
      j = { p, c, z, o, key, n: ++this.n };
      j.done = new Promise(r => (j.end = r));
      this.q.push(j);
      if (!this.run) this.pump();
    }
    // в списках силуэт общий: он готов сразу, сколько бы клубов ни было на экране
    return (
      (z === 's' ? kitImg('bust', NOC, { w: 220, crop: 1 }) : kitImg(KVN[z], c, { ...o, w: o.kw || o.w })) +
      '#ob' +
      j.n
    );
  },
  // портрет нужен раньше картинки на экране: ждём не дольше ms. c клуб, o как у bust()
  async need(p, z, ms, c = uKc(p), o = { gk: p.pos[0] === 'GK' }) {
    if (this.got(p, c, z, o)) return 1;
    const j = { p, c, z, o, head: 1, wait: 1, key: '', n: ++this.n };
    j.done = new Promise(r => (j.end = r));
    this.q.unshift(j);
    this.pump();
    return Promise.race([j.done, obWait(ms).then(() => 0)]);
  },
  imgs(j) {
    const t = '#ob' + j.n;
    return [...document.images].filter(e => (e.getAttribute('src') || '').endsWith(t));
  },
  put(id, i, k, sk) {
    this.has.set(id, 1);
    BUI[id] = { i, k, sk };
    // в памяти держим последние
    for (const t of ['obs', 'obm']) {
      const L = [...this.has.keys()].filter(x => x.startsWith(t));
      while (L.length > (t === 'obs' ? 140 : 8)) {
        const x = L.shift();
        this.has.delete(x);
        delete BUI[x];
      }
    }
  },
  async disk(id, sk) {
    const b = await DBX.get('obh:' + OBV + id).catch(() => null);
    if (!b || !b.f) return 0;
    const [i, k] = await Promise.all([createImageBitmap(b.f), b.k ? createImageBitmap(b.k) : null]);
    this.put(id, i, k, sk);
    return 1;
  },
  studio() {
    if (!this.sp)
      this.sp = (async () => {
        await trxLib();
        if (OB.busy()) return (this.sp = null);
        const S = (this.S = new TRX.ObStudio(document.createElement('canvas'), 'img/press/m/'));
        await S.init('img/press/env.webp', 'img/press/clips.bin');
        return this.S === S ? S : null;
      })().catch(e => {
        this.stop();
        throw e;
      });
    return this.sp;
  },
  stop() {
    clearTimeout(this.tm);
    const S = this.S;
    this.S = this.sp = null;
    if (OB.K) OB.K.then(K => K.trim()).catch(() => {});
    if (S) {
      try {
        S.free();
      } catch (e) {}
    }
  },
  // головы строго по одной: у них общая студия и общие материалы волос
  draw(id, b, z) {
    const r = (this.dr || Promise.resolve()).then(() => this.one(id, b, z));
    this.dr = r.catch(() => 0);
    return r;
  },
  async one(id, b, z) {
    const K = await OB.kit(),
      S = await this.studio();
    if (!S) return 0;
    const n = OBR[z === 's' ? 's' : 'm'],
      m = await S.head(K, b, z === 's' ? 512 : 1024);
    if (this.S !== S) return 0;
    const shot = (yaw, u = 1) => {
        const c = document.createElement('canvas');
        c.width = c.height = n;
        // вдвое мельче сетка кадра: волоски выходят тонкими и гладкими
        // маленький сразу уходит в упаковку, поэтому холст у него в обычной памяти
        const x = c.getContext('2d', { willReadFrequently: z === 's' }),
          q = z === 's' ? 1.25 : SET.sp && SET.sp.hq === 0 ? 1.15 : u ? 1.5 : 1;
        x.imageSmoothingQuality = 'high';
        x.drawImage(S.frame(m, BUH, Math.round(n * q), Math.round(n * q), yaw), 0, 0, n, n);
        return c;
      },
      // the head is turned a little, as on a team photo
      i = shot(0.14),
      k = z === 's' ? null : shot(Math.PI, 0);
    this.put(id, i, k, obArm(b.sk));
    const B = c => c && new Promise(r => c.toBlob(r, 'image/webp', 0.9));
    Promise.all([B(i), B(k)])
      .then(([f, k]) => f && DBX.set('obh:' + OBV + id, { f, k }))
      .catch(() => {});
    return 1;
  },
  async pump() {
    if (this.run) return;
    this.run = 1;
    let bad = 0;
    while (this.q.length) {
      await obWait(0);
      // сначала то, что видно на экране; ушедшее с экрана не рисуем
      const H = innerHeight;
      let j = null;
      for (const x of this.q.slice()) {
        const L = x.wait ? [] : this.imgs(x);
        if (!x.wait && !L.length && performance.now() - (x.t = x.t || performance.now()) > 1500) {
          this.q.splice(this.q.indexOf(x), 1);
          x.end('');
          continue;
        }
        const see = x.wait || L.some(e => ((e = e.getBoundingClientRect()), e.bottom > 0 && e.top < H));
        if (see) {
          j = x;
          break;
        }
        if (!j && L.length) j = x;
      }
      if (!j) {
        await obWait(60);
        continue;
      }
      try {
        await obReady([j.p]);
        if (!(await this.full(j.p, j.c, j.z, j.o))) {
          // идёт 3D-сцена: силуэт остаётся до её конца
          if (j.wait) {
            this.q.splice(this.q.indexOf(j), 1);
            j.end('');
          }
          await obWait(500);
          continue;
        }
        this.q.splice(this.q.indexOf(j), 1);
        const set = u => {
          for (const e of this.imgs(j)) e.src = u;
          j.end(u);
        };
        // упаковка маленьких картинок идёт сбоку, следующая голова её не ждёт
        if (j.head) j.end(1);
        else if (j.z === 's') buPack(j).then(set);
        else set(buDraw0(j));
        bad = 0;
      } catch (e) {
        console.warn('oblik', e.message);
        this.stop();
        if (++bad > 2) {
          // 3D недоступно: прежние портреты
          this.ok = 0;
          this.q.splice(0).forEach(x => {
            const u = x.head ? '' : bust(x.p, x.z, { ...x.o, c: x.c });
            for (const e of this.imgs(x)) e.src = u;
            x.end(u);
          });
        }
      }
    }
    this.run = 0;
    clearTimeout(this.tm);
    this.tm = setTimeout(() => this.stop(), 60000);
  },
  async idle(ms) {
    const t = performance.now();
    while (this.q.length && this.ok && performance.now() - t < ms) await obWait(40);
  },
};
const obKeep = (k, r) => {
  if (KC.size > 260) KC.delete(KC.keys().next().value);
  KC.set(k, r);
  return r;
};
const buDraw0 = j => {
  const k = buKey(j.p, j.c, j.z, j.o);
  return KC.get(k) || obKeep(k, buDraw(j.p, j.c, j.z, j.o).toDataURL('image/webp', 0.92));
};
const buPack = j => {
  const k = buKey(j.p, j.c, j.z, j.o),
    cv = buDraw(j.p, j.c, j.z, j.o);
  return (
    KC.get(k) ||
    new Promise(f =>
      cv.toBlob(
        b => f(obKeep(k, b ? URL.createObjectURL(b) : cv.toDataURL('image/webp', 0.92))),
        'image/webp',
        0.92
      )
    )
  );
};
{
  const face0 = faceOf,
    key0 = buKey,
    draw0 = buDraw,
    bust0 = bust,
    lazy0 = bustLazy;
  let Z = 's';
  // лицо портрета: облик игрока вместо одной из готовых картинок
  faceOf = p => (OBH.use() && !obPic(p) ? OBH.id(p, Z) : face0(p));
  buKey = (p, c, z, o) => ((Z = z), key0(p, c, z, o));
  buDraw = (p, c, z, o) => {
    Z = z;
    // портрет целиком из 3D; прежняя сборка из слоёв остаётся запасной
    const F = OBH.use() && !obPic(p) && BUI[OBH.fid(p, c, z, o)];
    if (F) {
      const q = document.createElement('canvas'),
        R = BUV[z];
      q.width = Math.min(z === 's' ? 400 : 1300, Math.round((o.w || 200) * KS()));
      q.height = Math.round((q.width * R.h) / R.w);
      const x = q.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(F.i, 0, 0, q.width, q.height);
      return q;
    }
    const cv = draw0(p, c, z, o);
    if (z !== 'b') {
      // между шеей и воротом виден не фон, а изнанка ворота
      const R = BUV[z],
        x = cv.getContext('2d'),
        k = cv.width / R.w,
        q = o.k || (o.gk ? GKK(c) : kitOf(c));
      x.globalCompositeOperation = 'destination-over';
      x.fillStyle = mixc(q.cc || q.c, '#000000', 0.45);
      x.beginPath();
      x.ellipse(-R.x * k, (R.t - 1.505) * k, 0.066 * k, 0.035 * k, 0, 0, 7);
      x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    return cv;
  };
  bust = function (p, z, o = {}) {
    if (!OBH.use() || obPic(p) || (z === 's' && PH[pkey(p)])) return bust0(p, z, o);
    const c = o.c || NOC,
      k = buKey(p, c, z, o),
      r = KC.get(k);
    return r || (OBH.got(p, c, z, o) ? bust0(p, z, o) : OBH.ask(p, c, z, o, k));
  };
  bustLazy = function (p, z, o) {
    if (!OBH.use() || obPic(p) || (z === 's' && PH[pkey(p)])) return lazy0(p, z, o);
    const c = o.c || NOC,
      k = buKey(p, c, z, o);
    if (KC.has(k) || OBH.got(p, c, z, o)) return lazy0(p, z, o);
    KLQ.set(k, () => OBH.ask(p, c, z, o, k));
    return `src="${KL0}" data-kl="${esc(k)}"`;
  };
}
{
  // большой портрет профиля и списков рисуется сразу на холст: голова готовится заранее
  const hero0 = uHero,
    el0 = uHeroEl,
    warm0 = uWarm;
  const args = (p, w, bk) => [p, uKc(p), bk ? 'b' : 'h', uHo(p, w, bk)],
    has = (p, bk) => OBH.got(...args(p, 0, bk)),
    want = (p, bk, ms) => {
      const [, c, z, o] = args(p, 0, bk);
      return OBH.need(p, z, ms, c, o);
    };
  uHero = async function (box, p, ...r) {
    const bk = r[1];
    if (box && p && OBH.use() && !obPic(p) && !has(p, bk)) {
      const n = (box.obn = (box.obn || 0) + 1);
      await obReady([p]);
      const ok = await want(p, bk, 3000);
      if (!box.isConnected || box.obn !== n) return;
      // портрет ещё рисуется: пока стоит дымка, готовое лицо встанет на её место само
      if (!ok && !has(p, bk))
        (async () => {
          for (let i = 0; i < 4 && !has(p, bk); i++) await want(p, bk, 15000);
          if (box.isConnected && box.obn === n && has(p, bk)) {
            delete box.dataset.p;
            uHero(box, p, ...r);
          }
        })();
    } else if (box) box.obn = (box.obn || 0) + 1;
    return hero0(box, p, ...r);
  };
  // головы так и нет: силуэт вместо ошибки
  uHeroEl = function (p, w, col, bk) {
    if (!OBH.use() || obPic(p) || has(p, bk)) return el0(p, w, col, bk);
    const i = new Image();
    i.src = kitImg(bk ? 'back' : 'bust', uKc(p), { ...uHo(p, w, bk), w: 620 });
    i.alt = '';
    i.classList.add('u-ks', 'ob-w');
    return i;
  };
  // головы прошлого вида с диска больше не нужны
  setTimeout(async () => {
    try {
      for (const k of await DBX.keys('obh:')) if (!k.startsWith('obh:' + OBV)) await DBX.del(k);
    } catch (e) {}
  }, 20000);
  // пока открыт главный экран, головы своей команды готовятся для списков
  let done = '';
  uWarm = async function () {
    await warm0();
    const k = G && G.slot + '|' + G.u.club;
    if (!G || done === k || !OBH.use()) return;
    done = k;
    for (const p of uc().sq.map(P)) {
      await obWait(120);
      if (!G || cur().s === 'match' || OB.busy()) return (done = '');
      if (!PH[pkey(p)] && !obPic(p)) await OBH.need(p, 's', 4000, uc());
    }
  };
}
// портрет, который нужен целиком: ждёт, пока он нарисуется
async function obBust(p, z, o = {}) {
  const u = bust(p, z, o),
    m = /#ob(\d+)$/.exec(u),
    j = m && OBH.q.find(x => x.n === +m[1]);
  if (!j) return u;
  j.wait = 1;
  return (await j.done) || u;
}
{
  // карточки номинантов рисует сама сцена вечера: портреты готовим до неё
  const g = typeof GAL === 'undefined' ? null : GAL,
    f = g && g.load;
  if (f)
    g.load = async function () {
      if (OBH.use())
        await Promise.all(this.e.top3.map(r => OBH.need(gaP(r), 'm', 9000, C(r.ci), { gk: r.ps === 'GK' })));
      return f.call(this);
    };
  // карточка покупки готовится, пока идёт сцена подписания: голову рисуем до сцены, потом видеокарта занята
  const s = typeof SGN === 'undefined' ? null : SGN,
    l = s && s.load;
  if (l)
    s.load = async function (d) {
      const p = P(d.p);
      if (p && OBH.use() && !obPic(p)) await OBH.need(p, 'h', 6000, uKc(p), uHo(p, 0));
      return l.call(this, d);
    };
}

// ---------- страница «Внешность» ----------
const OBE = { tab: 0, p: null, S: null, m: null, yaw: -0.35, far: 0, n: 0 };
const obeNow = p => {
    const o = obOf(p);
    return [o.sk, o.hs, o.hc, o.bd, o.bl];
  },
  // мелочи игрока: что владелец поменял сам
  obeX = p => (obMine()[pkey(p)] || [])[6] || {},
  OBGL = [...new Set(Object.values(OBF).flat())];
const obeStep = (i, t, v, nm) =>
  `<div class="ob-r"><span>${t}</span><div class="ob-s"><button data-a="obS:${i}:-1" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></svg></button><button class="ob-v" data-a="obL:${i}">${nm}</button><button data-a="obS:${i}:1" aria-label="Вперёд"><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div></div>`;
const obeDots = (i, t, L, v, d) =>
  `<div class="ob-r"><span>${t}</span><div class="ob-d" style="--n:${L.length}">${L.map((c, k) => `<button class="${k + d === v ? 'on' : ''}" data-a="obV:${i}:${k + d}" aria-label="${t} ${k + 1}"><i style="background:${c}"></i></button>`).join('')}</div></div>`;
const obeBar = (i, t, v, a, z) =>
  `<label class="ob-r"><span>${t}</span><input class="ob-q" type="range" min="${a}" max="${z}" step="1" value="${v}" data-i="${i}" aria-label="${t}"></label>`;
function obeRows(p) {
  const v = obeNow(p),
    b = obModel(p, obOf(p)),
    T = `<div class="ob-t">${['Облик', 'Лицо', 'Форма'].map((n, i) => `<button class="${i === OBE.tab ? 'on' : ''}" data-a="obT:${i}">${n}</button>`).join('')}</div>`,
    end = `<div class="ob-b"><button class="u-bt" data-a="obF" ${PH[pkey(p)] ? '' : 'disabled'}>Взять с фото</button><button class="u-bt" data-a="obX" ${obMine()[pkey(p)] ? '' : 'disabled'}>Сбросить</button></div><p class="m ob-n">${
      PH[pkey(p)]
        ? 'Фото остаётся в списках, а в матче и сценах игрок выглядит так, как здесь.'
        : 'Облик виден в матче, сценах и на портретах во всех карьерах.'
    }</p>`;
  if (OBE.tab === 1) {
    const g = OBGL.indexOf(obeG(b));
    return `${T}${obeStep(5, 'Основа', g, 'Лицо ' + (g + 1))}${obeDots('ec', 'Цвет глаз', OBEY, b.ec, 0)}${OBN.f
      .map((n, i) => obeBar(i, n, Math.round(b.f[OBFK[i]] * 10), -10, 10))
      .join(
        ''
      )}${obeBar('fk', 'Веснушки', Math.round(b.fk * 10), 0, 10)}${obeBar('bs', 'Румянец', Math.round(b.bs * 10), 0, 10)}${obeBar('sm', 'Улыбка', b.sm || 0, 0, 10)}${obeBar('gy', 'Седина', Math.round(b.gy * 10), 0, 10)}${end}`;
  }
  if (OBE.tab === 2)
    return `${T}${obeDots(
      'bt',
      'Бутсы',
      OBBT.map(c => `linear-gradient(120deg,${c[0]} 58%,${c[1]} 60%)`),
      b.bt,
      1
    )}${obeStep(6, 'Рукава', b.sl, OBN.sl[b.sl])}${obeStep(7, 'Гетры', b.sx, OBN.sx[b.sx])}${obeStep(8, 'Перчатки', b.gv, OBN.gv[b.gv])}${obeStep(9, 'Тейп на запястье', b.wr, OBN.wr[b.wr])}${end}`;
  return `${T}${obeDots(0, 'Кожа', OBSK.slice(1), v[0], 1)}${obeStep(1, 'Причёска', v[1], OBN.hs[v[1]])}${v[1] ? obeDots(2, 'Цвет', OBHC, v[2], 0) : obeDots(2, 'Цвет бороды', OBHC, v[2], 0)}${obeStep(3, 'Борода', v[3], OBN.bd[v[3]])}${v[1] ? obeStep(10, 'Висок', b.fd || 0, OBN.fd[b.fd || 0]) : ''}${obeStep(11, 'Серьги', b.ri || 0, OBN.ri[b.ri || 0])}${v[1] ? obeDots('tc', 'Концы волос', OBHC, b.tc ?? v[2], 0) : ''}${obeStep(4, 'Сложение', v[4], OBN.bl[v[4] + 2])}${end}`;
}
const obeG = b => (OBGL.includes(b.g + '/' + b.tx) ? b.g + '/' + b.tx : b.g);
const obeSave = async (p, v) => {
  const k = pkey(p);
  if (v) obMine()[k] = v;
  else delete obMine()[k];
  const e = $('.ob-c');
  if (e) {
    const y = e.scrollTop;
    e.innerHTML = obeRows(p);
    e.scrollTop = y;
  }
  obeMan();
  await DBX.set('cdb', CDB);
};
async function obeSet(i, x) {
  const p = OBE.p,
    v = obeNow(p),
    m = obMine()[pkey(p)],
    X = { ...obeX(p) };
  if (typeof i === 'number') v[i] = x;
  else Object.assign(X, x);
  if ((m && m[5]) || Object.keys(X).length) v[5] = (m && m[5]) || null;
  if (Object.keys(X).length) v[6] = X;
  return obeSave(p, v);
}
document.addEventListener('change', e => {
  const q = e.target;
  if (!q.classList || !q.classList.contains('ob-q') || !OBE.p) return;
  const i = q.dataset.i,
    v = +q.value;
  if (!/^\d+$/.test(i)) return obeSet('x', { [i]: v });
  const b = obModel(OBE.p, obOf(OBE.p)),
    f = OBFK.map(n => Math.round(b.f[n] * 10));
  f[+i] = v;
  obeSet('x', { f });
});
// новая модель встаёт на место прежней, когда уже собрана
async function obeMan() {
  const S = OBE.S,
    p = OBE.p,
    n = ++OBE.n;
  if (!S || !p) return;
  try {
    const m = await obMan(S, p, {
      gk: p.pos[0] === 'GK',
      kit: p.pos[0] === 'GK' && p.c != null ? GKK(C(p.c)) : null,
    });
    if (n !== OBE.n || S !== OBE.S) return S.drop(m);
    m.at(0, 0, 0);
    m.play('m_idle_neutral_01', { fade: 0, at: OBE.m ? OBE.m.t : 0 });
    if (OBE.m) S.drop(OBE.m);
    OBE.m = m;
    OBE.k = obOf(p).ht / 181;
    const w = $('.ob-w');
    if (w) w.remove();
  } catch (e) {
    if (n === OBE.n) obeFail(e);
  }
}
function obeFail(e) {
  console.warn('oblik', e && e.message);
  const w = $('.ob-w');
  if (w) w.textContent = '3D на этом устройстве не запустилось. Облик всё равно сохранится.';
}
function obeStop() {
  const S = OBE.S;
  OBE.S = OBE.m = null;
  OBE.n++;
  if (S)
    try {
      S.free();
    } catch (e) {}
}
async function obeOpen(p) {
  const bx = $('.ob-m');
  if (!bx) return;
  obeStop();
  OBE.p = p;
  try {
    await trxLib();
    await obReady([p]);
    if (!bx.isConnected) return;
    OBH.stop();
    const cv = document.createElement('canvas'),
      S = (OBE.S = new TRX.ObStudio(cv, 'img/press/m/'));
    OB.busy();
    OB.on.push(S);
    bx.prepend(cv);
    await S.init('img/press/env.webp', 'img/press/clips.bin');
    if (OBE.S !== S) return;
    await obeMan();
    let t0 = 0,
      f = OBE.far;
    const go = t => {
      if (OBE.S !== S) return;
      if (!cv.isConnected) return obeStop();
      const dt = Math.min(0.05, (t - t0) / 1000 || 0);
      if (OBE.m && (t - t0 > 30 || !t0)) {
        t0 = t;
        const q = Math.min(2, window.devicePixelRatio || 1),
          w = Math.max(2, (bx.clientWidth * q) | 0),
          h = Math.max(2, (bx.clientHeight * q) | 0);
        f += (OBE.far - f) * Math.min(1, dt * 9);
        const H = (0.74 + 1.36 * f) * OBE.k,
          W = (H * w) / h;
        S.frame(OBE.m, { x: -W / 2, t: (1.95 + 0.05 * f) * OBE.k, w: W, h: H }, w, h, OBE.yaw, dt);
      }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  } catch (e) {
    obeStop();
    if (bx.isConnected) obeFail(e);
  }
  let x = null;
  bx.onpointerdown = e => {
    if (e.target.closest('button')) return;
    x = e.clientX;
    if (bx.setPointerCapture) bx.setPointerCapture(e.pointerId);
  };
  bx.onpointermove = e => {
    if (x === null) return;
    OBE.yaw += (e.clientX - x) * 0.011;
    x = e.clientX;
  };
  bx.onpointerup = bx.onpointercancel = () => (x = null);
}
USS.obl = 'team';
uReg(
  'obl',
  a => {
    const p = P(a.id);
    if (!p) {
      NAV.pop();
      return SCR[cur().s](cur().a);
    }
    return uPage({
      t: 'Внешность',
      k: 'obl',
      cls: 'ob',
      lg: p.c != null ? C(p.c) : 0,
      r: `<b class="ob-h ell">${esc(pn(p))}</b>`,
      b: `<div class="ob-m"><p class="ob-w m">Готовлю модель</p><button class="u-bt ob-z" data-a="obZ">${OBE.far ? 'Ближе' : 'В полный рост'}</button></div><div class="sc ob-c" data-k="obl">${obeRows(p)}</div>`,
      foot: [['B', 'Назад', 'back']],
    });
  },
  a => obeOpen(P(a.id))
);
ACT.obT = i => {
  OBE.tab = +i;
  // бутсы и гетры видны только в полный рост
  if (OBE.far !== (OBE.tab === 2 ? 1 : 0)) ACT.obZ();
  const e = $('.ob-c');
  if (!e) return;
  e.innerHTML = obeRows(OBE.p);
  e.scrollTop = 0;
};
ACT.obV = (i, v) => obeSet(/\d/.test(i) ? +i : i, /\d/.test(i) ? +v : { [i]: +v });
// переключатели вкладок «Лицо» и «Форма»: имя мелочи и список
const OBST = { 6: ['sl', OBN.sl], 7: ['sx', OBN.sx], 8: ['gv', OBN.gv], 9: ['wr', OBN.wr], 10: ['fd', OBN.fd], 11: ['ri', OBN.ri] },
  obeCur = i => {
    const b = obModel(OBE.p, obOf(OBE.p));
    return i === 5 ? Math.max(0, OBGL.indexOf(obeG(b))) : b[OBST[i][0]] || 0;
  },
  obePut = (i, k) => obeSet('x', i === 5 ? { g: OBGL[k], tx: 0 } : { [OBST[i][0]]: k });
ACT.obS = (i, d) => {
  i = +i;
  if (i > 4) {
    const n = i === 5 ? OBGL.length : OBST[i][1].length;
    return obePut(i, (obeCur(i) + +d + n) % n);
  }
  const n = [0, OBN.hs.length, 0, OBN.bd.length, 5][i],
    b = i === 4 ? 2 : 0,
    v = obeNow(OBE.p)[i] + b;
  obeSet(i, ((v + +d + n) % n) - b);
};
ACT.obL = i => {
  i = +i;
  if (i > 4) {
    const v = obeCur(i);
    return uSheet(
      { 5: 'Основа лица', 6: 'Рукава', 7: 'Гетры', 8: 'Перчатки', 9: 'Тейп на запястье', 10: 'Висок', 11: 'Серьги' }[i],
      (i === 5 ? OBGL.map((x, k) => 'Лицо ' + (k + 1)) : OBST[i][1]).map((n, k) => ({
        n,
        on: k === v,
        f: () => obePut(i, k),
      }))
    );
  }
  const L = [0, OBN.hs, 0, OBN.bd, OBN.bl][i],
    b = i === 4 ? 2 : 0,
    v = obeNow(OBE.p)[i] + b;
  uSheet(
    ['', 'Причёска', '', 'Борода', 'Сложение'][i],
    L.map((n, k) => ({ n, on: k === v, f: () => obeSet(i, k - b) }))
  );
};
ACT.obZ = () => {
  OBE.far = OBE.far ? 0 : 1;
  $('.ob-z').textContent = OBE.far ? 'Ближе' : 'В полный рост';
};
ACT.obX = () => obeSave(OBE.p, null).then(() => toast('Облик сброшен'));
ACT.obF = async () => {
  const p = OBE.p,
    a = await obPhoto(pkey(p));
  if (!a) return toast('На фото не видно лица. Выберите облик вручную.');
  await obeSave(p, a.slice(0, 4));
  toast('Облик взят с фото');
};
{
  // кнопка в профиле, новом и прежнем
  const f = uPage;
  uPage = function (o) {
    if (o.k === 'pl' && o.foot) o.foot.splice(-1, 0, ['', 'Внешность', 'go:obl:' + cur().a.id]);
    return f(o);
  };
  const s = SCR.pl;
  if (s)
    SCR.pl = Object.assign(a => {
      const h = s(a);
      return h.includes('go:obl:')
        ? h
        : h.replace(
            '<button class="b n" data-a="editP:',
            `<button class="b n" data-a="go:obl:${a.id}">Внешность</button><button class="b n" data-a="editP:`
          );
    }, s);
}

// ---------- плоский матч ----------
// Фигуры там готовые картинки. Кожа и волосы красятся поверх: слои общие для всех игроков с таким же цветом
const OBL = { m: null, skin: {}, hair: {}, p: new WeakMap() };
// насколько пышны волосы: 0 лысый, 1 короткие
const OBVOL = [
  0, 1, 1.04, 1.04, 1.12, 1.14, 1.08, 1.06, 1.24, 1.32, 1.5, 1.24, 1.06, 1.26, 1.06, 0.9, 1.14, 1.12, 1.1,
  1.06, 1.08, 1.2, 1.16, 1.22, 1.2, 1.14, 1.16, 1.14, 1.3, 1.6, 1.16, 1.14, 1.06, 1.34, 1.04,
];
const obLow = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0, 0.3, 0, 0.34, 0, 0, 0, 0, 0, 0, 0.1, 0.34, 0, 0.2, 0.4, 0.3, 0.1, 0, 0, 0.3, 0, 0.1, 0, 0, 0];
function obFlat(p) {
  let r = OBL.p.get(p);
  if (!r) {
    const o = obOf(p);
    r = [OBSK[o.sk], o.hs ? OBHC[o.hc] : OBSK[o.sk], Math.max(1, OBVOL[o.hs]), o];
    OBL.p.set(p, r);
  }
  return r;
}
// разбор листа фигур, один раз за игру: где кожа, где волосы
function obSplit() {
  const D = kvData('spr', KV.spr.w);
  if (!D) return null;
  const { b, d, w, h } = D,
    cw = w / 10,
    ch = h / 6,
    mk = (a, c) => {
      const e = document.createElement('canvas');
      e.width = a;
      e.height = c;
      return [e, e.getContext('2d')];
    },
    [S, x] = mk(w, h),
    s = x.createImageData(w, h),
    [H, y] = mk(w, h),
    q = y.createImageData(w, h),
    B = [];
  for (let c = 0; c < 60; c++) {
    const X = Math.round((c % 10) * cw),
      Y = Math.round(((c / 10) | 0) * ch);
    // голова: самый большой сгусток тёмных точек не от формы вверху у оси фигуры
    let mx = 0,
      my = 0,
      n = 0;
    const T = [];
    for (let j = Y; j < Y + ch * 0.42; j++)
      for (let i = Math.round(X + cw * 0.28); i < X + cw * 0.72; i++) {
        const k = (j * w + i) * 4;
        if (
          b[k + 3] > 120 &&
          Math.abs(b[k] - d[k]) < 12 &&
          Math.abs(b[k + 2] - d[k + 2]) < 12 &&
          b[k] < 88 &&
          b[k] - b[k + 2] < 26
        ) {
          T.push(i, j);
          mx += i;
          my += j;
          n++;
        }
      }
    if (n) {
      mx /= n;
      my /= n;
    }
    // точки далеко от сгустка это складки и тени
    const R = ch * 0.085;
    let sx = 0,
      sy = 0,
      m = 0;
    for (let t = 0; t < T.length; t += 2)
      if (Math.hypot(T[t] - mx, T[t + 1] - my) < R * 1.6) {
        sx += T[t];
        sy += T[t + 1];
        m++;
      }
    if (m) {
      mx = sx / m;
      my = sy / m;
    }
    // руки вверх, лицом к нам: тёмных волос почти не видно, голова посередине
    if (c === 51 || c === 52) {
      mx = X + cw * (c === 51 ? 0.48 : 0.5);
      my = Y + ch * 0.22;
    }
    B.push([(mx - X) / cw, (my - Y) / ch, R / cw, R / ch]);
    for (let j = Y; j < Y + ch; j++)
      for (let i = X; i < X + cw; i++) {
        const k = (j * w + i) * 4;
        if (b[k + 3] < 20 || Math.abs(b[k] - d[k]) > 14 || Math.abs(b[k + 2] - d[k + 2]) > 14) continue;
        const l =
            TONE[
              Math.min(4095, ((SQ2[b[k]] * 0.3 + SQ2[b[k + 1]] * 0.59 + SQ2[b[k + 2]] * 0.11) * 2047) | 0)
            ],
          head = Math.hypot((i - mx) / 1.0, j - my) < R * 1.25;
        if (head && b[k] < 104 && b[k] - b[k + 2] < 30) {
          const g = clamp(110 + l * 0.8, 0, 255);
          q.data.set([g, g, g, b[k + 3]], k);
        } else if (b[k] > 70 && b[k] - b[k + 2] > 14) {
          const g = clamp(l * 1.02, 0, 255);
          s.data.set([g, g, g, b[k + 3]], k);
        }
      }
  }
  x.putImageData(s, 0, 0);
  y.putImageData(q, 0, 0);
  KV.spr.s = {};
  return { S, H, B, w, h, cw, ch };
}
function obDye(im, col, k) {
  const c = document.createElement('canvas');
  c.width = Math.round(im.width * k);
  c.height = Math.round(im.height * k);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = col;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'lighter';
  x.globalAlpha = 0.45;
  x.drawImage(c, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(im, 0, 0, c.width, c.height);
  // готовая картинка рисуется быстрее холста
  createImageBitmap(c).then(b => {
    for (const L of [OBL.skin, OBL.hair]) for (const k in L) if (L[k] === c) L[k] = b;
  });
  return c;
}
function obCell(x, p, i, w, h) {
  const M = OBL.m;
  if (!M || !p) return;
  const [, , , o] = obFlat(p),
    k = 0.75,
    cw = M.cw * k,
    ch = M.ch * k,
    sx = (i % 10) * cw,
    sy = ((i / 10) | 0) * ch,
    S = OBL.skin[o.sk] || (OBL.skin[o.sk] = obDye(M.S, OBSK[o.sk], k)),
    hk = o.hs ? OBHC[o.hc] : OBSK[o.sk],
    H = OBL.hair[hk] || (OBL.hair[hk] = obDye(M.H, hk, k)),
    b = M.B[i],
    v = OBVOL[o.hs] || 1,
    g = obLow[o.hs];
  x.drawImage(S, sx, sy, cw, ch, -w / 2, 0, w, h);
  // волосы отдельно: пышные крупнее, длинные ещё и опускаются
  const rx = b[2] * 1.5,
    ry = b[3] * 1.5,
    q = (vx, dy) =>
      x.drawImage(
        H,
        sx + (b[0] - rx) * cw,
        sy + (b[1] - ry) * ch,
        rx * 2 * cw,
        ry * 2 * ch,
        (b[0] - rx * vx - 0.5) * w,
        (b[1] - ry * vx + dy) * h,
        rx * 2 * vx * w,
        ry * 2 * vx * h
      );
  // спереди длинные волосы закрыты лицом
  if (g && i % 5 !== 2 && i % 5 !== 1) q(v, b[3] * g * 1.6);
  q(v, -b[3] * (v - 1) * 0.5);
}
{
  const f = View.prototype.kit3;
  View.prototype.kit3 = async function () {
    OBL.p = new WeakMap();
    if (this.m) await obReady(this.m.ag ? this.m.ag.map(a => a.p) : []);
    const r = await f.call(this);
    try {
      if (KV.spr && this.sp && !OBL.m) OBL.m = obSplit();
    } catch (e) {
      console.warn('oblik', e.message);
    }
    return r;
  };
}
