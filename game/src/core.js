'use strict';
// ---------- utils ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
let RS = (Date.now() ^ 0x9e3779b9) >>> 0;
function rnd() {
  RS = (RS + 0x6d2b79f5) >>> 0;
  let t = RS;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
  rf = (a, b) => a + rnd() * (b - a),
  pick = a => a[Math.floor(rnd() * a.length)],
  chance = p => rnd() < p;
function gauss() {
  return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
}
function poisson(l) {
  let L = Math.exp(-l),
    k = 0,
    p = 1;
  do {
    k++;
    p *= rnd();
  } while (p > L);
  return k - 1;
}
function wpick(arr, w) {
  let s = 0;
  const ws = arr.map(x => {
    const v = Math.max(0, w(x));
    s += v;
    return v;
  });
  if (s <= 0) return arr[0];
  let r = rnd() * s;
  for (let i = 0; i < arr.length; i++) {
    r -= ws[i];
    if (r <= 0) return arr[i];
  }
  return arr[arr.length - 1];
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0),
  avg = (a, f) => (a.length ? sum(a, f) / a.length : 0);
// ---------- dates (day number, UTC) ----------
const DAY = 864e5,
  D = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
const dt = n => new Date(n * DAY);
const MON = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const MONS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONN = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const fd = n => {
  const x = dt(n);
  return x.getUTCDate() + ' ' + MON[x.getUTCMonth()];
};
const fds = n => {
  const x = dt(n);
  return x.getUTCDate() + ' ' + MONS[x.getUTCMonth()];
};
const fdy = n => fd(n) + ' ' + dt(n).getUTCFullYear();
const wd = n => WD[dt(n).getUTCDay()],
  yr = n => dt(n).getUTCFullYear(),
  mo = n => dt(n).getUTCMonth() + 1,
  dm = n => dt(n).getUTCDate();
const plural = (n, a, b, c) => {
  n = Math.abs(n) % 100;
  const k = n % 10;
  return n > 10 && n < 20 ? c : k == 1 ? a : k > 1 && k < 5 ? b : c;
};
function money(v) {
  const s = v < 0 ? '−' : '';
  v = Math.abs(v);
  if (v >= 1e9) return s + '€' + (v / 1e9).toFixed(2).replace('.', ',') + '\u00A0млрд';
  if (v >= 1e6)
    return (
      s +
      '€' +
      (v / 1e6)
        .toFixed(v >= 1e8 ? 0 : 1)
        .replace('.', ',')
        .replace(',0', '') +
      '\u00A0млн'
    );
  if (v >= 1e3) return s + '€' + Math.round(v / 1e3) + '\u00A0тыс.';
  return s + '€' + Math.round(v);
}
const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// ---------- positions ----------
const POS = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];
const PN = {
  GK: 'ВРТ',
  RB: 'ПЗ',
  CB: 'ЦЗ',
  LB: 'ЛЗ',
  DM: 'ЦОП',
  CM: 'ЦП',
  AM: 'ЦАП',
  RW: 'ПВ',
  LW: 'ЛВ',
  ST: 'НАП',
};
const PF = {
  GK: 'Вратарь',
  RB: 'Правый защитник',
  CB: 'Центральный защитник',
  LB: 'Левый защитник',
  DM: 'Опорный полузащитник',
  CM: 'Центральный полузащитник',
  AM: 'Атакующий полузащитник',
  RW: 'Правый вингер',
  LW: 'Левый вингер',
  ST: 'Нападающий',
};
const PG = { GK: 0, RB: 1, CB: 1, LB: 1, DM: 2, CM: 2, AM: 2, RW: 3, LW: 3, ST: 3 };
const GN = ['Вратари', 'Защитники', 'Полузащитники', 'Нападающие'];
// familiarity penalty when playing position b while natural is a
const SIM = {
  RB: { LB: 5, CB: 7, DM: 8, RW: 7, CM: 11 },
  LB: { RB: 5, CB: 7, DM: 8, LW: 7, CM: 11 },
  CB: { DM: 6, RB: 7, LB: 7, CM: 12 },
  DM: { CM: 3, CB: 6, AM: 8, RB: 9, LB: 9 },
  CM: { DM: 3, AM: 3, RW: 8, LW: 8, RB: 11, LB: 11 },
  AM: { CM: 3, RW: 4, LW: 4, ST: 5, DM: 9 },
  RW: { LW: 2, AM: 4, ST: 5, RB: 10, CM: 9 },
  LW: { RW: 2, AM: 4, ST: 5, LB: 10, CM: 9 },
  ST: { RW: 5, LW: 5, AM: 5, CM: 14 },
};
function posPen(p, pos) {
  if (p.pos[0] === pos) return 0;
  if (p.pos.includes(pos)) return 1;
  if (pos === 'GK' || p.pos[0] === 'GK') return 45;
  let m = 22;
  for (const q of p.pos) {
    const s = SIM[q] && SIM[q][pos];
    if (s != null && s < m) m = s;
  }
  return m;
}
// ---------- attributes ----------
const ATN = ['Скорость', 'Удар', 'Пас', 'Техника', 'Оборона', 'Сила'],
  ATS = ['СКР', 'УДР', 'ПАС', 'ТЕХ', 'ОБР', 'СИЛ'];
const GKN = ['Прыжок', 'Ловля', 'Ввод мяча', 'Реакция', 'Скорость', 'Позиция'],
  GKS = ['ПРЖ', 'ЛОВ', 'ВВД', 'РЕА', 'СКР', 'ПОЗ'];
const AW = {
  GK: [0.21, 0.2, 0.06, 0.26, 0.03, 0.24],
  RB: [0.2, 0.03, 0.17, 0.14, 0.34, 0.12],
  LB: [0.2, 0.03, 0.17, 0.14, 0.34, 0.12],
  CB: [0.09, 0.01, 0.08, 0.05, 0.52, 0.25],
  DM: [0.06, 0.06, 0.24, 0.14, 0.33, 0.17],
  CM: [0.08, 0.13, 0.32, 0.22, 0.14, 0.11],
  AM: [0.13, 0.21, 0.28, 0.3, 0.03, 0.05],
  RW: [0.24, 0.2, 0.17, 0.32, 0.02, 0.05],
  LW: [0.24, 0.2, 0.17, 0.32, 0.02, 0.05],
  ST: [0.18, 0.41, 0.09, 0.18, 0.01, 0.13],
};
const AB = {
  GK: [0, -1, -9, 2, -28, 0],
  RB: [7, -20, -2, -1, 1, -3],
  LB: [7, -20, -2, -1, 1, -3],
  CB: [-9, -36, -13, -15, 3, 3],
  DM: [-9, -13, 0, -3, 3, 1],
  CM: [-5, -7, 3, 1, -7, -4],
  AM: [0, -2, 2, 4, -30, -13],
  RW: [7, -4, -2, 3, -38, -13],
  LW: [7, -4, -2, 3, -38, -13],
  ST: [3, 3, -12, -1, -42, 0],
};
function mkAttrs(ovr, pos, seed, age) {
  const r = seeded(seed),
    b = AB[pos],
    w = AW[pos],
    o = [];
  const type = r() * 2 - 1;
  for (let i = 0; i < 6; i++) {
    let v = ovr + b[i] + (r() + r() - 1) * 9;
    if (pos !== 'GK') {
      if (i === 0) v += type * 7 - (age > 30 ? (age - 30) * 1.6 : 0);
      if (i === 5) v -= type * 6;
    }
    o.push(v);
  }
  const fix = () => {
    const c = sum(o.map((v, i) => v * w[i]));
    return ovr - c;
  };
  for (let k = 0; k < 4; k++) {
    const d = fix();
    for (let i = 0; i < 6; i++) o[i] = clamp(o[i] + d * (w[i] > 0.05 ? 1 : 0.4), 18, 97);
  }
  return o.map(Math.round);
}
const calcOvr = (at, pos) => Math.round(sum(at.map((v, i) => v * AW[pos][i])));
const ageOf = (p, day) => Math.floor((day - p.b) / 365.25);
function rcol(v) {
  return v >= 84 ? 'r5' : v >= 77 ? 'r4' : v >= 70 ? 'r3' : v >= 62 ? 'r2' : 'r1';
}
// ---------- formations: x 0..1 own goal->opp, y 0..1 left->right (attacking up) ----------
const FORM = {
  '4-3-3': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.13],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.24, 0.87],
    ['DM', 0.38, 0.5],
    ['CM', 0.5, 0.3],
    ['CM', 0.5, 0.7],
    ['LW', 0.74, 0.15],
    ['ST', 0.8, 0.5],
    ['RW', 0.74, 0.85],
  ],
  '4-2-3-1': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.13],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.24, 0.87],
    ['DM', 0.4, 0.35],
    ['DM', 0.4, 0.65],
    ['LW', 0.66, 0.15],
    ['AM', 0.62, 0.5],
    ['RW', 0.66, 0.85],
    ['ST', 0.82, 0.5],
  ],
  '4-4-2': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.13],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.24, 0.87],
    ['LW', 0.55, 0.12],
    ['CM', 0.44, 0.36],
    ['CM', 0.44, 0.64],
    ['RW', 0.55, 0.88],
    ['ST', 0.8, 0.37],
    ['ST', 0.8, 0.63],
  ],
  '4-1-4-1': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.13],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.24, 0.87],
    ['DM', 0.35, 0.5],
    ['LW', 0.62, 0.13],
    ['CM', 0.52, 0.36],
    ['CM', 0.52, 0.64],
    ['RW', 0.62, 0.87],
    ['ST', 0.82, 0.5],
  ],
  '4-3-1-2': [
    ['GK', 0.03, 0.5],
    ['LB', 0.26, 0.12],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.26, 0.88],
    ['DM', 0.37, 0.5],
    ['CM', 0.47, 0.25],
    ['CM', 0.47, 0.75],
    ['AM', 0.62, 0.5],
    ['ST', 0.8, 0.36],
    ['ST', 0.8, 0.64],
  ],
  '4-2-2-2': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.13],
    ['CB', 0.18, 0.36],
    ['CB', 0.18, 0.64],
    ['RB', 0.24, 0.87],
    ['DM', 0.38, 0.36],
    ['DM', 0.38, 0.64],
    ['AM', 0.6, 0.24],
    ['AM', 0.6, 0.76],
    ['ST', 0.8, 0.38],
    ['ST', 0.8, 0.62],
  ],
  '4-5-1': [
    ['GK', 0.03, 0.5],
    ['LB', 0.22, 0.13],
    ['CB', 0.17, 0.36],
    ['CB', 0.17, 0.64],
    ['RB', 0.22, 0.87],
    ['LW', 0.52, 0.11],
    ['CM', 0.43, 0.31],
    ['DM', 0.35, 0.5],
    ['CM', 0.43, 0.69],
    ['RW', 0.52, 0.89],
    ['ST', 0.78, 0.5],
  ],
  '3-5-2': [
    ['GK', 0.03, 0.5],
    ['CB', 0.18, 0.25],
    ['CB', 0.16, 0.5],
    ['CB', 0.18, 0.75],
    ['LB', 0.46, 0.08],
    ['CM', 0.45, 0.32],
    ['DM', 0.36, 0.5],
    ['CM', 0.45, 0.68],
    ['RB', 0.46, 0.92],
    ['ST', 0.8, 0.37],
    ['ST', 0.8, 0.63],
  ],
  '3-4-3': [
    ['GK', 0.03, 0.5],
    ['CB', 0.18, 0.25],
    ['CB', 0.16, 0.5],
    ['CB', 0.18, 0.75],
    ['LB', 0.45, 0.09],
    ['CM', 0.42, 0.38],
    ['CM', 0.42, 0.62],
    ['RB', 0.45, 0.91],
    ['LW', 0.74, 0.2],
    ['ST', 0.82, 0.5],
    ['RW', 0.74, 0.8],
  ],
  '3-4-2-1': [
    ['GK', 0.03, 0.5],
    ['CB', 0.18, 0.25],
    ['CB', 0.16, 0.5],
    ['CB', 0.18, 0.75],
    ['LB', 0.45, 0.09],
    ['CM', 0.41, 0.38],
    ['CM', 0.41, 0.62],
    ['RB', 0.45, 0.91],
    ['AM', 0.66, 0.32],
    ['AM', 0.66, 0.68],
    ['ST', 0.82, 0.5],
  ],
  '5-3-2': [
    ['GK', 0.03, 0.5],
    ['LB', 0.26, 0.09],
    ['CB', 0.17, 0.29],
    ['CB', 0.15, 0.5],
    ['CB', 0.17, 0.71],
    ['RB', 0.26, 0.91],
    ['CM', 0.44, 0.28],
    ['DM', 0.37, 0.5],
    ['CM', 0.44, 0.72],
    ['ST', 0.76, 0.37],
    ['ST', 0.76, 0.63],
  ],
  '5-4-1': [
    ['GK', 0.03, 0.5],
    ['LB', 0.24, 0.09],
    ['CB', 0.16, 0.29],
    ['CB', 0.14, 0.5],
    ['CB', 0.16, 0.71],
    ['RB', 0.24, 0.91],
    ['LW', 0.5, 0.14],
    ['CM', 0.4, 0.38],
    ['CM', 0.4, 0.62],
    ['RW', 0.5, 0.86],
    ['ST', 0.76, 0.5],
  ],
};
const FKEYS = Object.keys(FORM);
// ---------- competitions ----------
const LG = {
  ENG1: { n: 'Премьер-лига', c: 'ENG', t: 1, rel: 3, dow: 0, tv: 1 },
  ENG2: { n: 'Чемпионшип', c: 'ENG', t: 2, up: 3, dow: 0, tv: 0.12 },
  ESP1: { n: 'Ла Лига', c: 'ESP', t: 1, rel: 3, dow: 1, tv: 0.62 },
  ESP2: { n: 'Сегунда', c: 'ESP', t: 2, up: 3, dow: 1, tv: 0.06 },
  ITA1: { n: 'Серия A', c: 'ITA', t: 1, rel: 3, dow: 1, tv: 0.5 },
  ITA2: { n: 'Серия B', c: 'ITA', t: 2, up: 3, dow: 1, tv: 0.05 },
  GER1: { n: 'Бундеслига', c: 'GER', t: 1, rel: 3, dow: 0, tv: 0.52 },
  GER2: { n: 'Вторая Бундеслига', c: 'GER', t: 2, up: 3, dow: 0, tv: 0.09 },
  FRA1: { n: 'Лига 1', c: 'FRA', t: 1, rel: 3, dow: 1, tv: 0.3 },
  FRA2: { n: 'Лига 2', c: 'FRA', t: 2, up: 3, dow: 0, tv: 0.04 },
  NED1: { n: 'Эредивизи', c: 'NED', t: 1, rel: 3, dow: 0, tv: 0.13 },
  NED2: { n: 'Эрстедивизи', c: 'NED', t: 2, up: 3, dow: 0, tv: 0.02 },
  POR1: { n: 'Лига Португалии', c: 'POR', t: 1, rel: 2, dow: 0, tv: 0.12 },
  TUR1: { n: 'Суперлига Турции', c: 'TUR', t: 1, rel: 3, dow: 1, tv: 0.14 },
  BEL1: { n: 'Про-лига Бельгии', c: 'BEL', t: 1, rel: 2, dow: 1, tv: 0.09 },
  KSA1: { n: 'Про-лига Саудовской Аравии', c: 'KSA', t: 1, rel: 3, dow: -1, tv: 0.3 },
  KSA2: { n: 'Первый дивизион', c: 'KSA', t: 2, up: 3, dow: -1, tv: 0.03 },
  BRA1: { n: 'Серия A Бразилии', c: 'BRA', t: 1, rel: 4, dow: 1, tv: 0.2 },
  ARG1: { n: 'Чемпионат Аргентины', c: 'ARG', t: 1, rel: 2, dow: 0, tv: 0.06 },
  USA1: { n: 'МЛС', c: 'USA', t: 1, rel: 0, dow: 0, tv: 0.16 },
  MEX1: { n: 'Лига MX', c: 'MEX', t: 1, rel: 0, dow: 1, tv: 0.14 },
};
const CTRY = {
  ENG: 'Англия',
  ESP: 'Испания',
  ITA: 'Италия',
  GER: 'Германия',
  FRA: 'Франция',
  NED: 'Нидерланды',
  POR: 'Португалия',
  TUR: 'Турция',
  BEL: 'Бельгия',
  KSA: 'Саудовская Аравия',
  BRA: 'Бразилия',
  ARG: 'Аргентина',
  USA: 'США и Канада',
  MEX: 'Мексика',
};
const CUPN = {
  ENG: 'Кубок Англии',
  ESP: 'Кубок Испании',
  ITA: 'Кубок Италии',
  GER: 'Кубок Германии',
  FRA: 'Кубок Франции',
  NED: 'Кубок Нидерландов',
  POR: 'Кубок Португалии',
  TUR: 'Кубок Турции',
  BEL: 'Кубок Бельгии',
  KSA: 'Королевский кубок',
  BRA: 'Кубок Бразилии',
  ARG: 'Кубок Аргентины',
  USA: 'Открытый кубок США',
  MEX: 'Кубок Мексики',
};
const CUPR = { ENG: [19, 24, 28, 31, 35, 'F'], X: [3, 10, 15, 24, 31, 'F'], LC: [1, 5, 10, 17, 21, 32] };
const EUR = {
  UCL: { n: 'Лига чемпионов', s: 'ЛЧ', off: 0, size: 36 },
  UEL: { n: 'Лига Европы', s: 'ЛЕ', off: 1, size: 36 },
  UECL: { n: 'Лига конференций', s: 'ЛК', off: 1, size: 36, mid: [6, 9, 11, 12, 14, 16] },
  ACL: { n: 'Лига чемпионов АФК', s: 'ЛЧ АФК', off: -1, size: 24 },
};
// the weeks since the season with pauses for the national teams (G.brk): nothing is played in the weeks of the pauses
const CUPN2 = { ENG: [19, 24, 25, 32, 35, 'F'], X: [3, 10, 15, 24, 32, 'F'], LC: [1, 3, 10, 17, 21, 28] },
  EMD2 = { x: [4, 8, 9, 11, 14, 16, 22, 23], UECL: [4, 8, 9, 11, 14, 16] },
  NTBR = [6, 7, 13, 32];
const EMID = [4, 6, 9, 11, 14, 16, 22, 23],
  EKO = { PO: [26, 27], R16: [29, 30], QF: [33, 34], SF: [36, 37] };
// euro places per league [UCL, UEL, UECL]
const EPL = {
  ENG1: [5, 2, 1],
  ESP1: [5, 2, 1],
  ITA1: [4, 2, 1],
  GER1: [4, 2, 1],
  FRA1: [3, 2, 1],
  NED1: [2, 2, 1],
  POR1: [2, 1, 2],
  TUR1: [2, 1, 1],
  BEL1: [1, 2, 2],
};
const S1UCL = [
  'Real Madrid',
  'Paris Saint-Germain',
  'Como',
  'Barcelona',
  'Liverpool',
  'Real Betis',
  'Arsenal',
  'Manchester City',
  'Sporting CP',
  'Borussia Dortmund',
  'Aston Villa',
  'Inter',
  'Club Brugge',
  'Galatasaray',
  'Bayern München',
  'Fenerbahçe',
  'Stuttgart',
  'Atlético Madrid',
  'Manchester United',
  'Bodø/Glimt',
  'LASK',
  'Porto',
  'RB Leipzig',
  'Villarreal',
  'Roma',
  'Shakhtar',
  'Viking',
  'Napoli',
  'Lille',
  'PSV',
  'AEK Athens',
  'Feyenoord',
  'Sabah',
  'Lens',
  'Slavia Praha',
  'Slovan Bratislava',
];
const S1UEL = [
  'Juventus',
  'Bayer Leverkusen',
  'Benfica',
  'Beşiktaş',
  'Bournemouth',
  'Omonia',
  'Ferencváros',
  'Lyon',
  'Sunderland',
  'Olympiacos',
  'Sparta Praha',
  'Union SG',
  'Rennes',
  'Dinamo Zagreb',
  'Crystal Palace',
  'Milan',
  'Jagiellonia',
  'OFI',
  'Torreense',
  'AZ',
  'Salzburg',
  'Lillestrøm',
  'Real Sociedad',
  "Hapoel Be'er Sheva",
  'Levski',
  'Sturm Graz',
  'N.E.C.',
  'Anderlecht',
  'Celta Vigo',
  'Hoffenheim',
  'Marseille',
  'Viktoria Plzeň',
  'Ararat-Armenia',
  'Celtic',
  'Celje',
  'Lech Poznań',
];
const S1UECL = [
  'Atalanta',
  'Braga',
  'Ajax',
  'Freiburg',
  'Monaco',
  'Copenhagen',
  'Midtjylland',
  'Red Star Belgrade',
  'Gent',
  'Panathinaikos',
  'Pafos',
  'Brighton',
  'Lugano',
  'Getafe',
  'KuPS',
  'Twente',
  'Lincoln Red Imps',
  'Borac Banja Luka',
  'Sint-Truiden',
  'Brann',
  'Hearts',
  'Kairat',
  'Trabzonspor',
  'Universitatea Craiova',
  'Riga',
  'Hajduk Split',
  'Jablonec',
  'Nordsjælland',
  'AGF',
  "Inter d'Escaldes",
  'Thun',
  'CSKA Sofia',
  'Kauno Žalgiris',
  'Mjällby',
  'Iberia 1999',
  'Egnatia',
];
const POOL = {
    EUR: 'Остальная Европа',
    ASI: 'Остальная Азия',
    POR2: 'Вторая лига Португалии',
    TUR2: 'Первая лига Турции',
    BEL2: 'Вторая лига Бельгии',
    BRA2: 'Серия B Бразилии',
    ARG2: 'Вторая лига Аргентины',
  },
  lgN = k => (LG[k] ? LG[k].n : POOL[k] || '');
const cc3 = lg => (/^[A-Z]{3}\d$/.test(lg) ? lg.slice(0, 3) : null),
  tierOf = lg => (LG[lg] ? LG[lg].t : lg && lg[3] === '2' ? 2 : 1);
const RN = {
  PO: 'Стыковые матчи',
  R64: 'Первый раунд',
  R32: '1/16 финала',
  R16: '1/8 финала',
  QF: '1/4 финала',
  SF: '1/2 финала',
  TP: 'Матч за 3-е место',
  F: 'Финал',
};
// ---------- nationalities ----------
const NAT = {
  ENG: ['Англия', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'],
  SCO: ['Шотландия', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'],
  WAL: ['Уэльс', '🏴󠁧󠁢󠁷󠁬󠁳󠁿'],
  NIR: ['Северная Ирландия', '🇬🇧'],
};
const fl2 = c => String.fromCodePoint(...[...c].map(x => 0x1f1e6 + x.charCodeAt(0) - 65));
'ESP Испания ES,ITA Италия IT,GER Германия DE,FRA Франция FR,NED Нидерланды NL,BEL Бельгия BE,POR Португалия PT,BRA Бразилия BR,ARG Аргентина AR,URU Уругвай UY,COL Колумбия CO,CHI Чили CL,PER Перу PE,ECU Эквадор EC,PAR Парагвай PY,VEN Венесуэла VE,BOL Боливия BO,MEX Мексика MX,USA США US,CAN Канада CA,CRC Коста-Рика CR,PAN Панама PA,HON Гондурас HN,JAM Ямайка JM,HAI Гаити HT,CUW Кюрасао CW,SUR Суринам SR,TRI Тринидад_и_Тобаго TT,DOM Доминикана DO,GUA Гватемала GT,SLV Сальвадор SV,CUB Куба CU,SEN Сенегал SN,CIV Кот-д’Ивуар CI,NGA Нигерия NG,GHA Гана GH,CMR Камерун CM,MLI Мали ML,ALG Алжир DZ,MAR Марокко MA,TUN Тунис TN,EGY Египет EG,COD ДР_Конго CD,CGO Конго CG,GUI Гвинея GN,GNB Гвинея-Бисау GW,GAB Габон GA,BFA Буркина-Фасо BF,CPV Кабо-Верде CV,GAM Гамбия GM,ANG Ангола AO,ZAM Замбия ZM,ZIM Зимбабве ZW,RSA ЮАР ZA,MOZ Мозамбик MZ,KEN Кения KE,UGA Уганда UG,TAN Танзания TZ,TOG Того TG,BEN Бенин BJ,SLE Сьерра-Леоне SL,LBR Либерия LR,MTN Мавритания MR,LBY Ливия LY,EQG Экваториальная_Гвинея GQ,CTA ЦАР CF,MAD Мадагаскар MG,COM Коморы KM,BDI Бурунди BI,RWA Руанда RW,NIG Нигер NE,CHA Чад TD,NAM Намибия NA,MWI Малави MW,ETH Эфиопия ET,SDN Судан SD,SUI Швейцария CH,AUT Австрия AT,DEN Дания DK,SWE Швеция SE,NOR Норвегия NO,FIN Финляндия FI,ISL Исландия IS,IRL Ирландия IE,POL Польша PL,CZE Чехия CZ,SVK Словакия SK,HUN Венгрия HU,ROU Румыния RO,BUL Болгария BG,SRB Сербия RS,CRO Хорватия HR,SVN Словения SI,BIH Босния_и_Герцеговина BA,MNE Черногория ME,MKD Северная_Македония MK,ALB Албания AL,KOS Косово XK,KVX Косово XK,GRE Греция GR,TUR Турция TR,CYP Кипр CY,ISR Израиль IL,UKR Украина UA,RUS Россия RU,BLR Беларусь BY,MDA Молдавия MD,GEO Грузия GE,ARM Армения AM,AZE Азербайджан AZ,KAZ Казахстан KZ,UZB Узбекистан UZ,TJK Таджикистан TJ,TKM Туркмения TM,KGZ Киргизия KG,EST Эстония EE,LVA Латвия LV,LTU Литва LT,LUX Люксембург LU,MLT Мальта MT,AND Андорра AD,FRO Фарерские_острова FO,GIB Гибралтар GI,LIE Лихтенштейн LI,KSA Саудовская_Аравия SA,QAT Катар QA,UAE ОАЭ AE,IRN Иран IR,IRQ Ирак IQ,JOR Иордания JO,SYR Сирия SY,LBN Ливан LB,PLE Палестина PS,OMA Оман OM,KUW Кувейт KW,BHR Бахрейн BH,YEM Йемен YE,JPN Япония JP,KOR Южная_Корея KR,PRK КНДР KP,CHN Китай CN,AUS Австралия AU,NZL Новая_Зеландия NZ,THA Таиланд TH,MAS Малайзия MY,IDN Индонезия ID,VIE Вьетнам VN,PHI Филиппины PH,SGP Сингапур SG,IND Индия IN,PAK Пакистан PK,HKG Гонконг HK,GUF Французская_Гвиана GF,GLP Гваделупа GP,MTQ Мартиника MQ,GYA Гайана GY,GRN Гренада GD,SKN Сент-Китс_и_Невис KN,ATG Антигуа_и_Барбуда AG,BRB Барбадос BB,BER Бермуды BM,MSR Монтсеррат MS,NCA Никарагуа NI,PUR Пуэрто-Рико PR,ERI Эритрея ER,SOM Сомали SO,STP Сан-Томе_и_Принсипи ST,ARU Аруба AW,TPE Тайвань TW,MYA Мьянма MM,CAM Камбоджа KH,LAO Лаос LA,LCA Сент-Люсия LC,VIN Сент-Винсент VC,BLZ Белиз BZ,FIJ Фиджи FJ,PNG Папуа—Новая_Гвинея PG,SMR Сан-Марино SM'
  .split(',')
  .forEach(s => {
    const [a, b, c] = s.split(' ');
    NAT[a] = [b.replace(/_/g, ' '), fl2(c)];
  });
const natN = c => (NAT[c] || [c])[0],
  flag = c => (NAT[c] || ['', '🏳️'])[1];
