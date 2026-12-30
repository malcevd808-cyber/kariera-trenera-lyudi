'use strict';
// ---------- the club: stadium, training base, academy, staff and the president. Everything is kept in the save as G.kl ----------
// G.kl = { v, all: { club id: state } }. State of a club:
//   l0: level at the start (nothing changes in the game until the coach goes above or below it), cap0: seats at the start,
//   b: levels { tr, med, rec, ac }, sf: staff { post: { n name, l level, w pay a year, u contract, h hired by us, of: offer from another club } or null },
//   pr: price of a ticket -2…2, ab: season tickets -2…2, aby: year when their price was set, pj: works { k, to, s, u, cost, seats, shut },
//   cd: condition of the president { k, c, x, t, d }, no: { subject: day when he may be asked again }, mk: candidates { d, l: { post: […] } }, la: last home match
const KLN = {
  tr: ['Тренировочные поля', 'Игроки растут быстрее', 0.44],
  med: ['Медицинский центр', 'Травм становится меньше', 0.31],
  rec: ['Корпус восстановления', 'Силы возвращаются быстрее', 0.25],
  ac: ['Академия', 'Больше воспитанников, и они сильнее', 0.32],
};
const KSF = {
  as: ['Помощник', 'Быстрее растут полевые игроки', 'pomoshnik'],
  gk: ['Тренер вратарей', 'Быстрее растут вратари', ''],
  ph: ['Тренер по физподготовке', 'Силы возвращаются быстрее', ''],
  dr: ['Врач', 'Травмы проходят раньше', 'vrach'],
  sc: ['Главный скаут', 'Точнее отчёт о молодых', 'skaut'],
  an: ['Аналитик', 'Подсказывает слабое место соперника', 'press'],
};
const KFEM = ['Emma', 'Sofia', 'Laura', 'Elena', 'Marta', 'Nina', 'Clara', 'Julia', 'Anna', 'Sara'];
const KWG = [0, 0.6, 1, 1.5, 2.2, 3.2], // pay by level
  KDAY = [0, 0, 70, 90, 120, 150]; // days of work up to this level
FINN.kb = 'Стройка и база';
FINN.sf = 'Штаб';
// what the full development of the base and the staff brings a club of this strength in a season, euro. Measured on whole seasons, all prices come from it
const kVal = c =>
  Math.pow(10, interp([58, 64, 70, 74, 78, 82, 88], [4.9, 5.2, 5.6, 6.3, 6.78, 6.95, 7.15], c.r));
const kRnd = v => {
  const s = v > 2e7 ? 5e5 : v > 2e6 ? 1e5 : v > 2e5 ? 1e4 : 1e3;
  return Math.round(v / s) * s;
};
// the staff is invented: not a name of a real player, not a surname of a known one, no two alike
let KREAL = null;
const kSur = n => n.split(' ').slice(1).join(' ');
function kFio(k, nat, used = []) {
  if (!KREAL) {
    KREAL = new Set();
    for (const x of DB.players) {
      KREAL.add(x[1]);
      if (x[7] >= 74) KREAL.add(kSur(x[1]));
    }
  }
  let n = '';
  for (let i = 0; i < 60; i++) {
    n = rndName(nat);
    if (k === 'an') n = pick(KFEM) + ' ' + kSur(n);
    if (n.length < 21 && !KREAL.has(n) && !KREAL.has(kSur(n)) && !used.some(y => kSur(y) === kSur(n))) break;
  }
  return n;
}
const kUsed = s =>
  [...Object.values(s.sf).filter(Boolean), ...Object.values((s.mk && s.mk.l) || {}).flat()].map(x => x.n);
function kNew(c) {
  const l = c.r >= 83 ? 3 : c.r >= 74 ? 2 : 1,
    s = {
      l0: l,
      cap0: c.cap,
      b: { tr: l, med: l, rec: l, ac: l },
      sf: {},
      pr: 0,
      ab: 0,
      aby: 0,
      pj: [],
      cd: null,
      no: {},
      mk: null,
      la: null,
    };
  for (const k in KSF) s.sf[k] = { n: kFio(k, c.dn, kUsed(s)), l, w: kPay(c, l), u: D(G.y + 3, 6, 30) };
  return s;
}
const kPay = (c, l) => kRnd(kVal(c) * 0.02 * KWG[l]);
function kl() {
  if (!G.kl || !G.kl.v) G.kl = { v: 1, all: {} };
  const i = G.u.club;
  if (!G.kl.all[i]) {
    // names are taken aside so that the chance of the game stays the same
    const r = RS;
    RS = (r ^ hash('штаб' + i)) >>> 0;
    G.kl.all[i] = kNew(C(i));
    RS = r;
  }
  return G.kl.all[i];
}
// from 0 at the start to 1 at the fifth level, below zero when a post is empty
const kE = l => clamp((l - kl().l0) / (5 - kl().l0), -1, 1),
  kB = k => kE(kl().b[k]),
  kS = k => kE(kl().sf[k] ? kl().sf[k].l : 0);
// what the equipment bought with the help of the president adds (telefon.js), s.eq = { id: day }
const kEq = k =>
  typeof KEQ === 'undefined' || !kl().eq ? 0 : sum(Object.keys(kl().eq), i => (KEQ[i] && KEQ[i].e[k]) || 0);
const kGrow = gk => 0.1 * kB('tr') + 0.05 * kS(gk ? 'gk' : 'as') + kEq('gr'), // to the growth
  kInj = () => 0.15 * kB('med') + kEq('ij'), // fewer injuries
  kDays = () => 0.12 * kS('dr') + kEq('dy'), // shorter ones
  kFit = () => 0.8 * kB('rec') + 0.5 * kS('ph') + kEq('ft'); // freshness a day
const kPc = v =>
  (v > 0 ? '+' : v < 0 ? '−' : '') +
  Math.abs(v * 100)
    .toFixed(Math.abs(v * 100) % 1 > 0.05 ? 1 : 0)
    .replace('.', ',') +
  '%';
const kOn = k => kl().pj.find(x => x.k === k),
  kShut = () => sum(kl().pj, x => x.shut || 0);

// ---------- how it works in the game ----------
{
  const f = grow;
  grow = p => {
    if (p.c !== G.u.club) return f(p);
    const a = p.of,
      k = kGrow(p.pos[0] === 'GK');
    f(p);
    if (k && p.of > a) p.of = Math.max(a, p.of + (p.of - a) * k);
  };
}
// injuries in a match: some do not happen, the rest pass sooner
{
  const f = applyResult;
  applyResult = (x, r) => {
    const u = G.u.club;
    if ((x.h === u || x.a === u) && (kInj() || kDays())) {
      const i = x.h === u ? 0 : 1,
        live = r.log === null;
      r.ev = r.ev.filter(e => {
        if (e.t !== 'i' || e.i !== i) return true;
        if (kInj() > 0 && chance(kInj())) {
          // on the watched pitch he has already gone down, so it is only a knock
          if (!live) return false;
          e.inj = { n: 'ушиб', d: 2 };
        } else
          e.inj = {
            ...e.inj,
            d: Math.max(2, Math.round(e.inj.d * (1 - kDays()) * (1 - Math.min(0, kInj())))),
          };
        return true;
      });
    }
    return f(x, r);
  };
}
{
  // tickets: price, seats and works change what was counted by the game. With the usual price and seats the sum is the same
  let now = null;
  const f = afterUser;
  afterUser = (x, r) => {
    now = x.h === G.u.club && !x.n ? x : null;
    try {
      return f(x, r);
    } finally {
      now = null;
    }
  };
  const g = fin;
  fin = (k, v) => {
    if (k === 'tick' && now && now.att) v = kGate(now, v);
    g(k, v);
  };
}
// support: more people than usual give our players a little more at home, empty seats take it away. Closed seats alone do not make it louder
let KHB = 0;
function kSup(s, c) {
  if (!s.pr && !s.ab && c.cap === s.cap0 && !s.pj.some(x => x.shut)) return 0;
  const fill = clamp(0.72 + (G.u.fans - 50) * 0.004, 0.35, 1),
    [a] = kCrowd(s, c, fill);
  return clamp((a / (s.cap0 * fill) - 1) * 2.6, -0.6, 0.6);
}
function kTune() {
  const f = G && G.u && !G.u.sacked && userFx();
  KHB = f && f.h === G.u.club && !f.n ? kSup(kl(), uc()) : 0;
}
{
  const f = eff;
  eff = (p, pos) => (KHB && p.c === G.u.club ? f(p, pos) + KHB : f(p, pos));
  const l = loadGame;
  loadGame = async s => {
    const r = await l(s);
    if (r) kTune();
    return r;
  };
}
const KPM = [0.8, 0.9, 1, 1.12, 1.25],
  KPD = [0.07, 0.035, 0, -0.045, -0.1],
  KPF = [0.18, 0.09, 0, -0.14, -0.3],
  KPN = ['Очень дёшево', 'Дёшево', 'Обычная', 'Дорого', 'Очень дорого'];
// part of the crowd with season tickets
const KLA = 0.4;
const kMix = (T, s) => (1 - KLA) * T[s.pr + 2] + KLA * T[s.ab + 2];
// fill: as the game has counted it. Returns [people, money of one ticket]
function kCrowd(s, c, fill) {
  const f = clamp(fill + (kMix(KPD, s) || 0), 0.2, 1),
    more = Math.max(0, c.cap - s.cap0),
    open = c.cap - sum(s.pj, x => x.shut || 0);
  return [
    Math.min(open, Math.round(s.cap0 * f + more * f * clamp(0.35 + G.u.fans / 110, 0.3, 1))),
    kMix(KPM, s),
  ];
}
function kGate(f, v) {
  const s = kl(),
    c = uc();
  if (!s.pr && !s.ab && c.cap === s.cap0 && !kShut()) {
    s.la = { a: f.att, d: G.d, v };
    return v;
  }
  // the game counts people from all seats, new ones as well
  const fill = f.att / c.cap,
    one = v / f.att,
    [a, m] = kCrowd(s, c, fill);
  f.att = a;
  // the price annoys or pleases, more people than usual lift the mood
  G.u.fans = clamp(G.u.fans + kMix(KPF, s) + clamp((a / (s.cap0 * fill) - 1) * 0.9, -0.15, 0.15), 0, 100);
  s.la = { a, d: G.d, v: a * one * m };
  return a * one * m;
}
{
  const f = endDay;
  endDay = () => {
    const c = G.u.club,
      had = new Set(uc().sq.filter(i => inj(P(i))));
    f();
    if (!G || !G.u || G.u.sacked || G.u.club !== c) return (KHB = 0);
    kDay(had);
    kTune();
  };
}
function kDay(had) {
  const s = kl(),
    c = uc(),
    ij = kInj(),
    dy = kDays(),
    ft = kFit();
  for (const i of c.sq) {
    const p = P(i);
    if (ft) p.fit = clamp(p.fit + ft, 20, 100);
    // injuries of the training day
    if ((ij || dy) && inj(p) && !had.has(i)) {
      const m = G.inbox.findIndex(
        x => x.f === 'Врач команды' && x.t === 'Травма на тренировке: ' + pn(p) && x.d >= G.d - 1
      );
      if (m < 0) continue;
      if (ij > 0 && chance(ij)) {
        p.inj = null;
        G.inbox.splice(m, 1);
      } else {
        p.inj.u = G.d + Math.max(2, Math.round((p.inj.u - G.d) * (1 - dy) * (1 - Math.min(0, ij))));
        G.inbox[m].x = `Диагноз: ${p.inj.n}. Вернётся примерно ${fd(p.inj.u)}.`;
      }
    }
  }
  if (dt(G.d).getUTCDay() === 1) {
    // the pay of the first staff is a part of the usual upkeep, only the difference counts
    const w = sum(Object.keys(KSF), k => (s.sf[k] ? s.sf[k].w : 0)),
      w0 = kPay0(s, c) * Object.keys(KSF).length;
    if (Object.values(s.sf).some(x => !x || x.h) && Math.abs(w - w0) > 1) fin('sf', -(w - w0) / 52);
  }
  for (const x of s.pj.filter(x => x.u <= G.d)) kDone(s, c, x);
  if (s.cd && s.cd.t === 'pos') {
    if (G.d >= s.cd.d) {
      const ok = G.tb[c.lg]?.[c.i]?.[0] && posIn(c.lg, c.i) <= s.cd.v,
        x = s.cd;
      s.cd = null;
      if (ok && c.bal >= x.cost) {
        kStart(x);
        msg(
          'Президент клуба',
          'Условие выполнено',
          `Команда на ${posIn(c.lg, c.i)}-м месте. Начинаем: ${x.n.toLowerCase()}.`
        );
      } else {
        s.no[x.k] = G.d + 60;
        msg(
          'Президент клуба',
          'Условие не выполнено',
          `Мы договаривались о месте не ниже ${x.v}-го. ${x.n} подождёт.`
        );
      }
    }
  }
  if (dm(G.d) === 1) kMonth(s, c);
}
const kPay0 = (s, c) => (s.w0 = s.w0 ?? kPay(c, s.l0));
function kMonth(s, c) {
  s.mk = null;
  for (const k in s.sf) {
    const x = s.sf[k];
    if (!x) continue;
    if (x.of) {
      if (x.of.d <= G.d) kLeave(s, k, 1);
      continue;
    }
    if (x.u <= G.d) {
      // those who were here before us stay on their terms, those we have hired leave
      if (!x.h) x.u = D(yr(G.d) + 2, 6, 30);
      else {
        msg(
          'Спортивный директор',
          `${x.n} уходит`,
          `Контракт закончился: ${KSF[k][0].toLowerCase()}. Место в штабе свободно.`
        );
        s.sf[k] = null;
      }
      continue;
    }
    if (x.h && x.u - G.d < 100 && !x.wn) {
      x.wn = 1;
      msg(
        'Спортивный директор',
        `${x.n}: контракт заканчивается`,
        `${KSF[k][0]}, контракт до ${fdy(x.u)}. Продлить можно в разделе «Клуб», «Штаб».`
      );
    }
    if (x.h && x.l >= 4 && G.d - x.h > 200 && chance(0.03)) {
      const L = G.clubs.filter(q => q.i !== c.i && LG[q.lg] && Math.abs(q.r - c.r) < 7);
      if (!L.length) continue;
      x.of = { c: pick(L).i, d: G.d + 30, w: kRnd(x.w * 1.3) };
      msg(
        'Спортивный директор',
        `«${cn(x.of.c)}» зовёт нашего сотрудника`,
        `${x.n}, ${KSF[k][0].toLowerCase()}. Ответьте до ${fd(x.of.d)} в разделе «Клуб», «Штаб», иначе он уйдёт.`
      );
    }
  }
}
function kLeave(s, k, comp) {
  const x = s.sf[k];
  if (comp) {
    fin('sf', x.w * 0.5);
    msg(
      'Спортивный директор',
      `${x.n} ушёл в «${cn(x.of.c)}»`,
      `Клуб получил ${money(x.w * 0.5)}. ${KSF[k][0]}: место свободно.`
    );
  }
  s.sf[k] = null;
}
function kDone(s, c, x) {
  s.pj = s.pj.filter(y => y !== x);
  if (x.k === 'st') {
    c.cap += x.seats;
    G.u.fans = clamp(G.u.fans + 4, 0, 100);
    msg(
      'Президент клуба',
      'Стройка закончена',
      `Стадион теперь вмещает ${c.cap.toLocaleString('ru')}. Закрытые места снова открыты.`
    );
  } else {
    s.b[x.k] = x.to;
    msg('Президент клуба', `${KLN[x.k][0]}: уровень ${x.to}`, `${KLN[x.k][1]}. ${kNote(x.k)}`);
  }
}
{
  // the academy: more boys and stronger ones above the first level, the scout sees better
  const f = acadTick;
  acadTick = () => {
    const u = G.u,
      had = new Set(u.prosp),
      e = kB('ac'),
      sc = kS('sc');
    f();
    if (e > 0) {
      for (const s of u.scouts.filter(s => s.r))
        if (chance(e * 0.6)) {
          const y = prospect(s.r, s.l);
          y.x = G.d + 45;
          u.prosp.push(y);
        }
      if (mo(G.d) === 2) {
        const n = Math.round(1 + e * 3),
          c = uc();
        for (let i = 0; i < n; i++) {
          const y = prospect(Object.keys(REGN).find(k => REGN[k].includes(c.dn)) || 'ENG', 3);
          y.nat = c.dn || y.nat;
          y.n = rndName(y.nat);
          y.x = G.d + 45;
          u.prosp.push(y);
        }
        msg(
          'Академия',
          'Зимний набор',
          `Наша школа показала ${n} ${plural(n, 'игрока', 'игроков', 'игроков')} из своего города. Они в разделе «На просмотре».`,
          { t: 'acad' }
        );
      }
      for (const y of u.acad) {
        y.of += (y.pt - y.of) * 0.012 * e;
        y.o = Math.round(y.of);
      }
    }
    for (const y of u.prosp)
      if (!had.has(y)) {
        if (e > 0) {
          y.pt = Math.min(95, y.pt + Math.round(e * 3));
          y.o = y.of = Math.min(y.pt, y.o + Math.round(e * 1.5));
        }
        if (sc) y.er = clamp(Math.round(y.er - sc * 2.5), 1, 8);
      }
  };
}

// ---------- prices and works ----------
const kPrice = c => interp([60, 70, 78, 85, 90], [9, 16, 30, 52, 65], c.r);
const KST = [
  ['Дополнительные ряды', 0.06, 120, 0.04],
  ['Новый ярус', 0.13, 230, 0.1],
  ['Большая перестройка', 0.26, 400, 0.18],
];
function kStand(i) {
  const s = kl(),
    c = uc(),
    [n, q, d, z] = KST[i],
    seats = Math.round((s.cap0 * q) / 50) * 50;
  return {
    k: 'st',
    n,
    seats,
    days: d,
    shut: Math.round((c.cap * z) / 50) * 50,
    cost: kRnd(seats * kPrice(c) * 95),
    full: c.cap + seats > Math.min(s.cap0 * 1.6, 1.1e5),
  };
}
// a big club builds dearer: the whole base costs it about the profit of one season
const kBig = c => interp([68, 77, 84], [1, 2.6, 3.7], c.r);
function kUp(k) {
  const s = kl(),
    c = uc(),
    to = s.b[k] + 1,
    W = [0, 0, 0.15, 0.2, 0.28, 0.37],
    all = sum(
      [2, 3, 4, 5].filter(i => i > s.l0),
      i => W[i]
    );
  return to > 5
    ? null
    : {
        k,
        n: KLN[k][0],
        to,
        days: KDAY[to],
        cost: kRnd(kVal(c) * 3.2 * kBig(c) * KLN[k][2] * (W[to] / all)),
      };
}
function kStart(x) {
  const s = kl();
  if (x.half) {
    uc().tb -= x.half;
    fin('kb', -(x.cost - x.half));
  } else fin('kb', -x.cost);
  s.pj.push({
    k: x.k,
    n: x.n,
    to: x.to,
    seats: x.seats,
    shut: x.shut,
    s: G.d,
    u: G.d + x.days,
    cost: x.cost,
  });
}
// what the level gives now, in words
function kNote(k, l) {
  const e = kE(l ?? kl().b[k]);
  if (e <= 0.001) return 'Как в начале вашей работы.';
  if (k === 'tr') return `Рост игроков ${kPc(0.1 * e)}.`;
  if (k === 'med') return `Травм меньше на ${Math.round(15 * e)}%.`;
  if (k === 'rec') return `Восстановление быстрее на ${Math.round(((0.8 * e) / 6.4) * 100)}%.`;
  return `Талант воспитанников +${Math.round(e * 3)}, находят их чаще.`;
}
function kSnote(k, l) {
  const e = kE(l),
    m = e < -0.001;
  if (Math.abs(e) <= 0.001 && k !== 'an') return 'Уровень привычный для клуба.';
  if (k === 'as' || k === 'gk')
    return `Рост ${k === 'gk' ? 'вратарей' : 'полевых игроков'} ${kPc(0.05 * e)}.`;
  if (k === 'ph')
    return `Восстановление ${m ? 'медленнее' : 'быстрее'} на ${Math.abs(Math.round(((0.5 * e) / 6.4) * 100))}%.`;
  if (k === 'dr') return `Травмы проходят ${m ? 'дольше' : 'быстрее'} на ${Math.abs(Math.round(12 * e))}%.`;
  if (k === 'sc')
    return m ? 'Потолок молодых виден хуже.' : `Потолок молодых виден точнее на ${Math.round(e * 2.5)}.`;
  return l ? `Подсказок перед матчем: ${kTips(l)}.` : 'Подсказок перед матчем нет.';
}
const kTips = l => [0, 1, 1, 2, 3, 4][l];

// ---------- the president decides ----------
let KQ = null; // the question: { x: work, st: ask / ok / no / if, say, c }
const kPos = () => {
  const c = uc(),
    g = G.u.goals.find(x => x.k === 'lg');
  return !G.tb[c.lg]?.[c.i]?.[0] || !g ? 0 : g.t - posIn(c.lg, c.i);
};
function kJudge(x) {
  const u = G.u,
    c = uc(),
    s = kl(),
    p = kPos();
  if (c.bal < x.cost * 0.6)
    return {
      st: 'no',
      say: 'Таких денег у клуба сейчас нет. Вернёмся к этому, когда на счету станет больше.',
      d: 45,
    };
  if (s.pj.length >= 3)
    return { st: 'no', say: 'Мы и так строим сразу в трёх местах. Давайте сначала закончим.', d: 30 };
  const v =
    u.conf +
    clamp(p, -6, 4) * 3 +
    (c.bal > x.cost * 3 ? 10 : c.bal > x.cost * 1.5 ? 4 : -8) -
    s.pj.length * 6 +
    (x.cost < kVal(c) * 0.35 * kBig(c) ? 8 : 0);
  if (v >= 60 && c.bal >= x.cost)
    return {
      st: 'ok',
      say: pick([
        'Вы меня убедили. Деньги будут на этой неделе.',
        'Хорошая мысль, клубу это нужно. Начинайте.',
        'Согласен. Держите меня в курсе.',
      ]),
    };
  if (v < 38)
    return {
      st: 'no',
      say: pick([
        'Сначала покажите результат, потом поговорим о стройке.',
        'Сейчас не время. Болельщики ждут побед, а не кранов.',
      ]),
      d: 45,
    };
  // a condition: a half of the money from transfers, or a place in the table
  const half = kRnd(x.cost / 2),
    n = Object.keys(G.tb[c.lg] || {}).length,
    late = G.d > D(G.y + 1, 4, 1) || G.d < D(G.y, 9, 1);
  if (c.tb >= half && (late || chance(0.5)))
    return {
      st: 'if',
      say: `Половину готов оплатить. Вторую, ${money(half)}, возьмём из вашего бюджета на трансферы.`,
      c: { t: 'half', half },
    };
  if (late || !n || c.bal < x.cost)
    return {
      st: 'no',
      say: 'Давайте вернёмся к этому, когда сезон покажет, на что способна команда.',
      d: 45,
    };
  const v2 = clamp((G.tb[c.lg][c.i][0] ? posIn(c.lg, c.i) : 8) - 1, 1, Math.max(1, u.goals[0].t)),
    d = G.d + 60;
  return {
    st: 'if',
    say: `Поднимите команду на ${v2}-е место к ${fd(d)}, и я подпишу бумаги.`,
    c: { t: 'pos', v: v2, d },
  };
}
ACT.kAsk = (k, i) => {
  const s = kl(),
    x = k === 'st' ? kStand(+i) : kUp(k);
  if (!x) return;
  if (kOn(k)) return toast('Работы уже идут.');
  if (x.full) return toast('Больше мест здесь построить нельзя.');
  if ((s.no[k] || 0) > G.d) return toast(`Президент просил вернуться к этому ${fd(s.no[k])}.`);
  if (s.cd) return toast('Сначала выполните условие президента или откажитесь от него.');
  KQ = { x, st: 'ask' };
  // the same president as in the other talks: the 3D office, the flat page only when the talks are off
  if (SET.kb === 0 || typeof KBT === 'undefined') return go('kpr');
  go('kab', { x: { k: 'stroy' } });
};
ACT.kQ = a => {
  const s = kl(),
    x = KQ && KQ.x;
  if (!x) return back();
  if (a === 'go') {
    Object.assign(KQ, kJudge(x));
    if (KQ.st === 'ok') kStart(x);
    if (KQ.st === 'no') s.no[x.k] = G.d + KQ.d;
    return render();
  }
  if (a === 'yes') {
    if (KQ.c.t === 'half') kStart({ ...x, half: KQ.c.half });
    else s.cd = { ...x, ...KQ.c };
    KQ.st = KQ.c.t === 'half' ? 'ok' : 'deal';
    KQ.say = KQ.c.t === 'half' ? 'Договорились. Рабочие начнут завтра.' : 'По рукам. Жду вас в этот день.';
    return render();
  }
  if (a === 'off') s.no[x.k] = G.d + 21;
  KQ = null;
  back();
};
ACT.kCdX = () =>
  ask(
    'Отказаться от условия?',
    'Президент запомнит это. Вернуться к вопросу можно будет через два месяца.',
    'Отказаться',
    () => {
      const s = kl();
      s.no[s.cd.k] = G.d + 60;
      s.cd = null;
      render();
    }
  );

// ---------- staff ----------
function kCand(k) {
  const s = kl(),
    c = uc();
  if (!s.mk) s.mk = { d: G.d, l: {} };
  if (!s.mk.l[k]) {
    const L = (s.mk.l[k] = []);
    for (const i of [0, 1, 2]) {
      const l = clamp(s.l0 + [0, 1, 1][i] + (chance(0.4) ? 1 : 0) + (i === 2 && G.u.rep > c.r ? 1 : 0), 1, 5);
      L.push({
        n: kFio(k, chance(0.6) ? c.dn : pick(['ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'ARG']), kUsed(s)),
        l,
        w: kRnd(kPay(c, l) * rf(0.95, 1.2)),
        y: ri(1, 4),
      });
    }
  }
  return s.mk.l[k].slice().sort((a, b) => b.l - a.l);
}
ACT.kHire = k =>
  uSheet(
    KSF[k][0],
    kCand(k).map(x => ({
      n: `${esc(x.n)}<small class="kb-lv">уровень ${x.l}, на ${x.y} ${plural(x.y, 'год', 'года', 'лет')}</small>`,
      s: money(x.w) + ' в год',
      f: () => kTake(k, x),
    })),
    'Новые люди в начале месяца'
  );
function kTake(k, x) {
  const s = kl(),
    o = s.sf[k],
    pay = kRnd(x.w * 0.25 + (o ? Math.max(0, ((o.u - G.d) / 365) * o.w * 0.3) : 0));
  ask(
    o ? 'Заменить сотрудника?' : 'Нанять?',
    `${esc(x.n)}, уровень ${x.l}. ${KSF[k][0]}. ${o ? `${esc(o.n)} уйдёт. ` : ''}Сразу заплатим ${money(pay)}: подъёмные${o ? ' и компенсация' : ''}.`,
    o ? 'Заменить' : 'Нанять',
    () => {
      if (uc().bal < pay) return toast('На счету клуба не хватает денег.');
      fin('sf', -pay);
      s.sf[k] = { n: x.n, l: x.l, w: x.w, u: D(yr(G.d) + x.y + (mo(G.d) > 6 ? 1 : 0), 6, 30), h: G.d };
      s.mk.l[k] = s.mk.l[k].filter(y => y !== x);
      toast(`${x.n} теперь в вашем штабе`);
      render();
    }
  );
}
ACT.kFire = k => {
  const s = kl(),
    x = s.sf[k],
    pay = kRnd(Math.max(0, ((x.u - G.d) / 365) * x.w * 0.3));
  ask(
    'Уволить сотрудника?',
    `${esc(x.n)}, ${KSF[k][0].toLowerCase()}. Компенсация ${money(pay)}. Пока место пустое, польза пропадёт: ${kSnote(k, 0).toLowerCase()}`,
    'Уволить',
    () => {
      fin('sf', -pay);
      s.sf[k] = null;
      render();
    },
    'd'
  );
};
ACT.kLong = k => {
  const x = kl().sf[k],
    w = kRnd(x.w * (x.of ? 1.3 : x.h ? 1.08 : 1));
  uSheet(
    x.of ? 'Удержать' : 'Продлить контракт',
    [1, 2, 3].map(y => ({
      n: `Ещё на ${y} ${plural(y, 'год', 'года', 'лет')}`,
      s: money(w) + ' в год',
      f: () => {
        x.u = D(Math.max(yr(x.u), yr(G.d)) + y, 6, 30);
        x.w = w;
        x.of = x.wn = 0;
        x.h = x.h || (w !== kPay0(kl(), uc()) ? G.d : 0);
        toast(`Контракт до ${yr(x.u)} года`);
        render();
      },
    })),
    esc(x.n)
  );
};
ACT.kGo = k => {
  kLeave(kl(), k, 1);
  render();
};

// ---------- screens ----------
// wraps a ready screen: g changes its html
const kScr = (s, g) => {
  const f = SCR[s],
    n = a => g(f(a), a);
  n.after = a => f.after && f.after(a);
  SCR[s] = n;
};
for (const s of ['kst', 'kba', 'ksf', 'kpr']) USS[s] = 'klu';
STG.kst = STG.kba = STG.ksf = STG.kpr = STG.fin;
const kLv = (l, m = 5) =>
  `<span class="kb-pip" role="img" aria-label="уровень ${l} из ${m}">${[...Array(m)].map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
const kDl = d => {
  const n = Math.max(1, d - G.d);
  return n > 60
    ? `${Math.round(n / 30.4)} ${plural(Math.round(n / 30.4), 'месяц', 'месяца', 'месяцев')}`
    : uDays(n);
};
const kProg = x => clamp(((G.d - x.s) / Math.max(1, x.u - x.s)) * 100, 0, 100);
const kNum = v => Math.round(v).toLocaleString('ru');
const KIC = {
  gk: '<path d="M7 12V6.200a1.300 1.300 0 0 1 2.600 0V11M9.600 11V4.800a1.300 1.300 0 0 1 2.600 0V11M12.200 11V5.600a1.300 1.300 0 0 1 2.600 0V12M14.800 12V8a1.300 1.300 0 0 1 2.600 0v6.500c0 3.500-2.200 6-5.400 6-2.600 0-4-1.300-5.200-3.600L4.600 13a1.300 1.300 0 0 1 2.300-1.200z"/>',
  ph: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.800M9.500 2.500h5M12 2.500V6"/>',
};
const kFace = (k, c = '') =>
  KSF[k][2]
    ? `<span class="kb-f ${c}"><img alt="" src="img/klub/${KSF[k][2]}.webp"></span>`
    : `<span class="kb-f ic ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${KIC[k]}</svg></span>`;

// ----- tab of the hub
UTABS.splice(UTABS.indexOf('off'), 0, 'klu');
{
  const f = uHubH;
  uHubH = t => {
    const o = f(t);
    o.tabs.splice(o.tabs.length - 1, 0, [
      'Клуб',
      'tab:klu',
      t === 'klu',
      Object.values(kl().sf).filter(x => x && x.of).length,
    ]);
    return o;
  };
}
UHT.klu = () => {
  const s = kl(),
    c = uc(),
    w = s.pj.slice().sort((a, b) => a.u - b.u)[0],
    sf = Object.keys(KSF).filter(k => s.sf[k]),
    of = sf.find(k => s.sf[k].of),
    la = s.la;
  return `<div class="u-big kb-bb"><button class="u-bh pri" data-a="go:kba"><b class="wd">База</b><span>Осмотреть и улучшить</span></button><div class="u-bf">${['tr', 'med', 'rec', 'ac'].map(k => `<button data-a="kPin:${k}"><b>${s.b[k]}</b><span class="ell">${KLN[k][0]}</span>${kLv(s.b[k])}</button>`).join('')}</div></div><div class="u-tcs">${[
    uTc(
      'go:kst',
      kNum(c.cap - kShut()),
      'Стадион',
      la
        ? `Последний матч: ${kNum(la.a)} зрителей, ${Math.round((la.a / (c.cap - kShut())) * 100)}% мест`
        : `${esc(c.st || 'Домашний стадион')}. Билеты: ${KPN[s.pr + 2].toLowerCase()}`
    ),
    uTc(
      'go:ksf',
      `${sf.length}/6`,
      'Штаб',
      of
        ? `<span class="warn">${esc(s.sf[of].n)}: зовёт «${esc(cn(s.sf[of].of.c))}»</span>`
        : sf.length < 6
          ? 'Есть свободные места'
          : `Самый сильный: ${esc(s.sf[sf.slice().sort((a, b) => s.sf[b].l - s.sf[a].l)[0]].n)}`
    ),
    !w && !s.cd
      ? ''
      : uTc(
          w && w.k !== 'st' ? 'kPin:' + w.k : 'go:kst',
          w ? `${Math.round(kProg(w))}%` : '0',
          'Стройка',
          w
            ? `${w.n}: ещё ${kDl(w.u)}`
            : s.cd
              ? `Условие президента: ${s.cd.v}-е место к ${fd(s.cd.d)}`
              : 'Сейчас ничего не строим'
        ),
    (typeof ltTile !== 'undefined' && ltTile()) || '',
    typeof fmTile !== 'undefined' ? fmTile() : '',
    uTc('go:muz', String((G.u.troph || []).length), 'Музей', 'Кубки на полках, легенды и рекорды'),
  ].join('')}</div>`;
};
ACT.kPin = k => {
  KPIN = k;
  if (cur().s === 'kba') {
    render();
  } else go('kba');
};

// ----- stadium
uReg('kst', () => {
  const s = kl(),
    c = uc(),
    w = kOn('st'),
    la = s.la,
    open = c.cap - kShut(),
    can = mo(G.d) === 7 || (mo(G.d) === 8 && dm(G.d) <= 14),
    fill = clamp(0.72 + (G.u.fans - 50) * 0.004, 0.35, 1),
    [a, m] = kCrowd(s, c, fill),
    inc = a * kPrice(c) * m,
    sup = kSup(s, c),
    was = kCrowd({ ...s, pr: 0, ab: 0 }, c, fill)[0] * kPrice(c),
    sg = (k, v, off) =>
      `<span class="u-sg kb-sg">${[-2, -1, 0, 1, 2].map(i => `<button class="${v === i ? 'on' : ''}" ${off ? 'disabled' : ''} data-a="${k}:${i}">${kSum(c, i)}</button>`).join('')}</span>`;
  return uPage({
    t: 'Стадион',
    cls: 'u-ofc kb-st',
    r: `<span class="u-n">${esc(c.st || 'Домашний стадион')}</span>`,
    b: `<div class="u-ol"><span class="m">Открыто мест</span><b class="wd u-hu" style="${uFit(kNum(open), TN(11, 17), TN(2.1, 3.4))}">${kNum(open)}</b>${kShut() ? `<p class="warn">Закрыто на время стройки: ${kNum(kShut())}</p>` : ''}<div class="u-b3">${uBar('Трибуны', G.u.fans)}${uBar('Обычно приходит', (a / open) * 100, `${kNum(a)}, ${Math.round((a / open) * 100)}%`)}</div>${
      TBL()
        ? uF3([
            ['За домашний матч', money(inc)],
            ['По обычной цене', money(was)],
            ['Поддержка дома', kSay(sup)],
          ])
        : `<p class="m">За матч ${money(inc)}, поддержка ${kSay(sup)}</p>`
    }</div><div class="u-or sc" data-k="kst"><h3>Билет на матч</h3>${sg('kPr', s.pr)}<h3>Абонемент на сезон, цена за матч</h3>${sg('kAb', s.ab, !can || s.aby === G.y)}<p class="m kb-hint">${s.aby === G.y ? 'Цена на этот сезон уже объявлена.' : can ? 'Продаём до 14 августа, цену можно назначить один раз.' : 'Продажи закрыты до июля.'} ${kMood(s)}</p><h3>Расширение</h3>${
      w
        ? `<div class="kb-pl">${uBar(`${w.n}, ${kNum(w.nw ? w.cap : w.seats)} мест`, kProg(w), `ещё ${kDl(w.u)}`)}</div><p class="m kb-hint">${w.nw ? `Откроем ${fdy(w.u)}. До этого играем на прежнем стадионе.` : `До ${fdy(w.u)} часть мест закрыта.`}</p>`
        : KST.map((_, i) => {
            const x = kStand(i);
            if (!x) return '';
            return `<button class="kl-w" data-a="kAsk:st:${i}" ${x.full ? 'disabled' : ''}><span><b>${x.n}</b><small>${x.full ? 'Больше мест построить нельзя' : x.nw ? `${kNum(x.cap)} мест, ${Math.round(x.days / 30.4)} мес., рядом со старым, 4 взноса` : `+${kNum(x.seats)} мест, ${Math.round(x.days / 30.4)} мес., закроем ${kNum(x.shut)}`}</small></span><b class="wd">${money(x.all || x.cost)}</b></button>`;
          }).join('')
    }${kCond()}</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Финансы', 'go:fin'],
      ['Y', 'База', 'go:kba'],
    ],
  });
});
const kSay = v =>
  v > 0.3
    ? 'намного сильнее'
    : v > 0.04
      ? 'сильнее'
      : v < -0.3
        ? 'намного слабее'
        : v < -0.04
          ? 'слабее'
          : 'обычная';
const kSum = (c, i) => '€' + Math.max(1, Math.round(kPrice(c) * KPM[i + 2]));
const kMood = s => {
  const v = kMix(KPF, s);
  return v < -0.12
    ? 'Цены злят болельщиков.'
    : v < -0.01
      ? 'Болельщики ворчат из-за цен.'
      : v > 0.03
        ? 'Болельщики довольны ценами.'
        : '';
};
const kCond = () => {
  const x = kl().cd;
  return x
    ? `<h3>Условие президента</h3><div class="kl-w off"><span><b>${x.n}</b><small>Место не ниже ${x.v}-го к ${fdy(x.d)}</small></span><button class="u-bt" data-a="kCdX">Отказаться</button></div>`
    : '';
};
ACT.kPr = i => {
  kl().pr = +i;
  kTune();
  render();
};
ACT.kAb = i =>
  ask(
    'Назначить цену абонементов?',
    `${KPN[+i + 2]}: ${kSum(uc(), +i)} за матч. Изменить её можно будет только следующим летом.`,
    'Назначить',
    () => {
      Object.assign(kl(), { ab: +i, aby: G.y });
      kTune();
      render();
    }
  );

// ----- base: a panorama that turns under the finger, with a point on every building. Without WebGL the picture slides flat
const KPT = {
  tr: [0.487, 0.476, 0.475],
  med: [0.632, 0.437, 0.655],
  ac: [0.748, 0.462, 0.755],
  rec: [0.036, 0.468, 0.05],
};
let KPIN = 'med';
const KPX = {}; // other panoramas: page -> [picture, points], see muzey.js
const KPA = {
  gl: null,
  yaw: 0,
  pit: -0.03,
  on: false,
  mount() {
    const box = $('#kbPan');
    if (!box) return;
    this.free();
    this.box = box;
    this.on = true;
    this.vx = 0;
    this.go = null;
    const cv = box.querySelector('canvas'),
      im = new Image();
    im.onload = () => {
      if (this.box !== box) return;
      if (!box.isConnected) return this.free();
      if (SET.p3 === 0 || !this.start(cv, im)) box.classList.add('flat');
      box.classList.add('ok');
      this.size();
    };
    // the museum shows its own picture with its own points
    const mz = KPX[cur().s];
    this.T = mz ? mz[1] : KPT;
    im.src = `img/klub/${mz ? mz[0] : 'baza'}.webp`;
    this.yaw = mz ? 0.15 : (KPT[KPIN][2] - 0.5) * 2 * Math.PI;
    const ux = box.parentNode;
    let x0 = null,
      y0 = 0,
      t0 = 0;
    ux.addEventListener('pointerdown', e => {
      if (e.target.closest('button,.kb-card,.u-hd,.u-ft')) return;
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = performance.now();
      this.vx = 0;
      this.go = null;
      ux.setPointerCapture?.(e.pointerId);
    });
    ux.addEventListener('pointermove', e => {
      if (x0 === null) return;
      const k = this.fov() / box.clientWidth,
        d = -(e.clientX - x0) * k,
        t = performance.now();
      this.yaw += d;
      this.pit = clamp(this.pit + (e.clientY - y0) * k * 0.6, -0.22, 0.2);
      this.vx = d / Math.max(8, t - t0);
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = t;
      this.dirty = true;
    });
    const up = () => {
      x0 = null;
      this.last = performance.now();
    };
    ux.addEventListener('pointerup', up);
    ux.addEventListener('pointercancel', up);
    this.last = performance.now();
    this.dirty = true;
    const loop = t => {
      // the page may have been drawn again: an old loop must not switch off the new picture
      if (this.box !== box) return;
      if (!box.isConnected) return this.free();
      requestAnimationFrame(loop);
      const dt = Math.min(50, t - this.last);
      this.last = t;
      if (this.go !== null) {
        const d = kTurn(this.go - this.yaw);
        this.yaw += d * Math.min(1, dt * 0.006);
        if (Math.abs(d) < 0.002) this.go = null;
        this.dirty = true;
      } else if (x0 === null && Math.abs(this.vx) > 0.00002) {
        this.yaw += this.vx * dt;
        this.vx *= Math.exp(-dt * 0.004);
        this.dirty = true;
      }
      if (this.dirty) this.draw();
    };
    requestAnimationFrame(loop);
  },
  fov: () => TN(1.86, 1.8),
  start(cv, im) {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        return o;
      },
      p = gl.createProgram();
    gl.attachShader(
      p,
      sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}')
    );
    gl.attachShader(
      p,
      sh(
        gl.FRAGMENT_SHADER,
        'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 c;void main(){vec3 d=normalize(vec3(v.x*c.z,v.y*c.w,1.));float s=sin(c.y),k=cos(c.y);d=vec3(d.x,d.y*k+d.z*s,d.z*k-d.y*s);float o=atan(d.x,d.z)+c.x;gl_FragColor=vec4(texture2D(t,vec2(fract(o/6.2831853+.5),.5-asin(clamp(d.y,-1.,1.))/3.14159265)).rgb,1.);}'
      )
    );
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.gl = gl;
    this.u = gl.getUniformLocation(p, 'c');
    this.cv = cv;
    return true;
  },
  size() {
    if (!this.box || !this.box.isConnected) return;
    this.top = 6.8 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (this.gl) {
      const k = Math.min(1.5, devicePixelRatio || 1);
      this.cv.width = Math.round(this.box.clientWidth * k);
      this.cv.height = Math.round(this.box.clientHeight * k);
      this.gl.viewport(0, 0, this.cv.width, this.cv.height);
    }
    this.dirty = true;
  },
  draw() {
    this.dirty = false;
    const W = this.box.clientWidth,
      H = this.box.clientHeight,
      tx = Math.tan(this.fov() / 2),
      ty = (tx * H) / W;
    if (this.gl) {
      this.gl.uniform4f(this.u, this.yaw, this.pit, tx, ty);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    } else {
      const w = H * TN(5.6, 3.4),
        u = kTurn(this.yaw) / (2 * Math.PI) + 0.5;
      this.box.style.backgroundSize = `${w.toFixed(0)}px auto`;
      this.box.style.backgroundPosition = `${(W / 2 - u * w).toFixed(1)}px 46%`;
    }
    for (const e of document.querySelectorAll('.kb-pin')) {
      const [u, v] = this.T[e.dataset.p],
        lon = kTurn((u - 0.5) * 2 * Math.PI - this.yaw),
        lat = (0.5 - v) * Math.PI;
      let x, y, z;
      if (this.gl) {
        const X = Math.cos(lat) * Math.sin(lon),
          Y = Math.sin(lat),
          Z = Math.cos(lat) * Math.cos(lon),
          s = Math.sin(this.pit),
          k = Math.cos(this.pit);
        z = Y * s + Z * k;
        y = (Y * k - Z * s) / z;
        x = X / z;
        x = ((x / tx + 1) / 2) * W;
        y = ((1 - y / ty) / 2) * H;
      } else {
        const w = H * TN(5.6, 3.4);
        z = 1;
        x = W / 2 + (lon / (2 * Math.PI)) * w;
        y = v * (w / 2) - (w / 2 - H) * 0.46;
      }
      const ok = z > 0.1 && x > -80 && x < W + 80;
      e.style.visibility = ok ? 'visible' : 'hidden';
      // never over the header of the page
      if (ok) e.style.transform = `translate(${x.toFixed(1)}px,${Math.max(y, this.top).toFixed(1)}px)`;
    }
  },
  free() {
    this.on = false;
    if (this.gl) {
      const x = this.gl.getExtension('WEBGL_lose_context');
      if (x) x.loseContext();
    }
    this.gl = this.box = this.cv = null;
  },
};
const kTurn = a => {
  a = (a + Math.PI) % (2 * Math.PI);
  return (a < 0 ? a + 2 * Math.PI : a) - Math.PI;
};
window.addEventListener('resize', () => KPA.on && KPA.size());
// the things that stand in a building
const KBE = { tr: ['gym', 'pole'], med: ['med'], rec: ['rec', 'eat'], ac: ['ac'] },
  kEqs = k => (typeof KEQ === 'undefined' ? [] : Object.keys(KEQ).filter(x => KBE[k].includes(KEQ[x].p)));
function kCard() {
  const s = kl(),
    k = KPIN,
    w = kOn(k),
    x = kUp(k),
    no = s.no[k] || 0,
    row = (n, t, e) => `<div class="kb-row"><span><b>${n}</b><small>${t}</small></span>${e}</div>`,
    up = w
      ? row(`Строим уровень ${w.to}`, `Ещё ${kDl(w.u)}`, `<em>${Math.round(kProg(w))}%</em>`)
      : !x
        ? row('Самый высокий уровень', 'Лучше уже не построить', '')
        : row(
            `Уровень ${x.to}`,
            `${kNote(k, x.to).replace(/\.$/, '')}. Стройка ${Math.round(x.days / 30.4)} мес.`,
            s.cd
              ? '<em>Сначала условие президента</em>'
              : no > G.d
                ? `<em>Можно с ${fds(no)}</em>`
                : `<button class="u-bt w" data-a="kBuy:up.${k}">Попросить, ${money(x.cost)}</button>`
          );
  return `<div class="kb-ct"><b class="wd">${KLN[k][0]}</b>${kLv(s.b[k])}</div><p>${KLN[k][1]}</p><h3>Здание</h3>${up}${kEqs(k).length ? '<h3>Оборудование</h3>' : ''}${kEqs(
    k
  )
    .map(i => {
      const q = KEQ[i],
        o = (s.eo || []).find(e => e.k === i),
        no = (tl().no || {})['eq.' + i] || 0;
      return row(
        q.n,
        q.s,
        (s.eq || {})[i]
          ? '<em class="ok">Работает</em>'
          : o
            ? `<em>Привезут ${fds(o.u)}</em>`
            : tl().q.some(e => e.q === 'eq.' + i)
              ? '<em>Президент думает</em>'
              : no > G.d
                ? `<em>Можно с ${fds(no)}</em>`
                : `<button class="u-bt w" data-a="kBuy:eq.${i}">Попросить, ${money(tlEqC(i))}</button>`
      );
    })
    .join(
      ''
    )}${k === 'med' && typeof mdCard === 'function' ? `<h3>Люди</h3>${row('Лазарет', 'Кто лечится и кто устал', '<button class="u-bt" data-a="go:mdp">Зайти</button>')}` : ''}`;
}
uReg('kba', () => {
  const s = kl();
  return uPage({
    t: 'База',
    cls: 'kb-one',
    r: `<span class="u-mn"><b>${money(uc().bal)}</b><small>на счету клуба</small></span>`,
    b: `<div class="kb-li">${Object.keys(KBE)
      .map(k => {
        const w = kOn(k),
          n = kEqs(k);
        return `<button class="${k === KPIN ? 'on' : ''}" data-a="kPin:${k}"><b>${KLN[k][0]}</b>${kLv(s.b[k])}<small>${
          w
            ? `Стройка, ещё ${kDl(w.u)}`
            : `Уровень ${s.b[k]} из 5${n.length ? `, оборудование ${n.filter(i => (s.eq || {})[i]).length} из ${n.length}` : ''}`
        }</small></button>`;
      })
      .join('')}</div><div class="kb-de sc" data-k="kb${KPIN}">${kCard()}</div>`,
  });
});
// everything for the base is asked in one way: the message to the president
ACT.kBuy = k => (ACT.tlPick ? ACT.tlPick(k) : ACT.kAsk(k.slice(3)));

// ----- staff
let KSEL = 'as';
uReg('ksf', () => {
  const s = kl(),
    x = s.sf[KSEL],
    pay = sum(Object.values(s.sf), y => (y ? y.w : 0));
  return uPage({
    t: 'Штаб',
    cls: 'u-ofc kb-sf',
    r: `<span class="u-n">Зарплаты ${money(pay)} в год</span>`,
    b: `<div class="kb-sl sc" data-k="ksf">${Object.keys(KSF)
      .map(k => {
        const y = s.sf[k];
        return `<button class="kb-sr ${k === KSEL ? 'on pri' : ''}" data-a="kSel:${k}">${kFace(k)}<span><b class="ell">${KSF[k][0]}</b><small class="ell ${!y ? 'bad' : y.of ? 'warn' : ''}">${!y ? 'место свободно' : y.of ? `${esc(y.n)}, зовут в «${esc(cn(y.of.c))}»` : esc(y.n)}</small></span>${kLv(y ? y.l : 0)}</button>`;
      })
      .join(
        ''
      )}</div><div class="kb-sd"><div class="kb-sh">${kFace(KSEL, 'big')}<div><span class="m">${KSF[KSEL][0]}</span><b class="wd" style="${uFit(x ? x.n : 'Свободно', TN(12.6, 12.8), TN(1.05, 1.4))}">${x ? esc(x.n) : 'Свободно'}</b>${kLv(x ? x.l : 0)}</div></div><p>${KSF[KSEL][1]}.</p><p class="${!x || kS(KSEL) < 0 ? 'bad' : kS(KSEL) > 0 ? 'up' : 'm'}">${kSnote(KSEL, x ? x.l : 0)}</p>${
      x
        ? `${
            x.of && !TBL()
              ? ''
              : uF3([
                  ['Зарплата в год', money(x.w)],
                  ['Контракт до', fdy(x.u)],
                ])
          }${x.of ? `<p class="warn kb-pl">«${esc(cn(x.of.c))}» предлагает ему ${money(x.of.w)} в год. Ответ до ${fd(x.of.d)}.</p>` : ''}<div class="kb-bs">${x.of ? `<button class="u-bt w" data-a="kLong:${KSEL}">Удержать</button><button class="u-bt" data-a="kGo:${KSEL}">Отпустить</button>` : `<button class="u-bt w" data-a="kHire:${KSEL}">${TN('Замена', 'Найти замену')}</button><button class="u-bt" data-a="kLong:${KSEL}">Продлить</button><button class="u-bt bad" data-a="kFire:${KSEL}">Уволить</button>`}</div>`
        : `<div class="kb-bs"><button class="u-bt w" data-a="kHire:${KSEL}">Выбрать сотрудника</button></div>`
    }</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'База', 'go:kba'],
      ['Y', 'Финансы', 'go:fin'],
    ],
  });
});
ACT.kSel = k => {
  KSEL = k;
  render();
};

// ----- talk with the president
uReg('kpr', () => {
  const q = KQ;
  if (!q) {
    NAV.pop();
    return SCR[cur().s](cur().a);
  }
  const x = q.x,
    c = uc(),
    p = kPos(),
    say =
      q.st === 'ask'
        ? `Слушаю вас. ${x.k === 'st' ? 'Хотите расширить стадион?' : 'Что нужно базе?'}`
        : q.say,
    line = (n, v, cl) => `<div><span>${n}</span><b class="${cl}">${v}</b></div>`,
    bt =
      {
        ask: '<button class="u-bt w pri" data-a="kQ:go">Попросить</button><button class="u-bt" data-a="kQ:end">Не сейчас</button>',
        if: '<button class="u-bt w pri" data-a="kQ:yes">Согласиться</button><button class="u-bt" data-a="kQ:off">Отказаться</button>',
      }[q.st] || '<button class="u-bt w pri" data-a="kQ:end">Готово</button>';
  return uPage({
    t: 'Кабинет президента',
    cls: 'kb-pr',
    back: '<div class="kb-cab"></div>',
    r: `<span class="u-mn"><b>${money(c.bal)}</b><small>на счету клуба</small></span>`,
    b: `<div class="kb-say"><span class="kb-f big"><img alt="" src="img/nw/l_prezident.webp"></span><div><small>Президент клуба</small><p>${say}</p></div></div><div class="kb-ask"><span class="m">Просьба</span><b class="wd" style="${uFit(x.k === 'st' ? x.n : `${x.n}, уровень ${x.to}`, TN(16.5, 19), TN(0.95, 1.2))}">${x.k === 'st' ? x.n : `${x.n}, уровень ${x.to}`}</b><p>${x.k === 'st' ? x.nw ? `${kNum(x.cap)} мест рядом со старым стадионом. Это первый взнос из четырёх.` : `Ещё ${kNum(x.seats)} мест, на время работ закроем ${kNum(x.shut)}.` : kNote(x.k, x.to)}</p><div class="kb-ln2">${line('Цена', money(x.cost), '')}${line('Срок', `${Math.round(x.days / 30.4)} мес.`, '')}${line('Доверие к вам', Math.round(G.u.conf) + '%', G.u.conf >= 60 ? 'up' : G.u.conf >= 40 ? 'warn' : 'bad')}${line('Место в лиге', p >= 0 ? 'по плану' : 'ниже цели', p >= 0 ? 'up' : 'bad')}</div><div class="kb-bs">${bt}</div></div>`,
    foot: [],
  });
});
{
  const f = back;
  back = () => {
    if (cur().s === 'kpr' && !$('.modal') && KQ && KQ.st === 'if') {
      // leaving without an answer is a refusal
      ACT.kQ('off');
      return true;
    }
    return f();
  };
}

// ----- the analyst before the match
function kHints(f) {
  const o = f.h === G.u.club ? f.a : f.h,
    t = tacOf(o),
    F = FORM[t.f],
    L = t.xi.map((id, i) => (id == null ? null : { p: P(id), s: F[i][0], i })).filter(Boolean),
    av = avg(L, x => x.p.o),
    g = q => L.filter(x => q.includes(x.s)),
    H = [],
    add = (v, a, b) => H.push([v, a, b]),
    gk = g(['GK'])[0],
    cb = g(['CB']);
  for (const [s, n] of [
    ['LB', 'левого защитника'],
    ['RB', 'правого защитника'],
  ]) {
    const x = g([s])[0];
    if (x)
      add(
        av - x.p.o + (uFitN(x.p) < 70 ? 3 : 0),
        `Слабое место: ${esc(sn(x.p))}, рейтинг ${x.p.o}`,
        `Играйте широко и нагружайте их ${n}.`
      );
  }
  if (gk) add(av - gk.p.o + 0.5, `Вратарь ${esc(sn(gk.p))} слабее команды`, 'Бейте чаще, даже издали.');
  if (cb.length) {
    const v = avg(cb, x => x.p.at[0]);
    add(
      (74 - v) * 0.35,
      `Медленный центр обороны, скорость ${Math.round(v)}`,
      'Ищите забегания и пас вразрез.'
    );
    add(
      av - avg(cb, x => x.p.o),
      `Центр обороны слабее команды, рейтинг ${Math.round(avg(cb, x => x.p.o))}`,
      'Больше навесов и игры в штрафной.'
    );
  }
  const md = g(['DM', 'CM', 'AM']);
  if (md.length)
    add(
      av - avg(md, x => x.p.o) + (md.length < 3 ? 1.5 : 0),
      md.length < 3 ? 'В центре поля их мало' : 'Их середина слабее остальных линий',
      'Короткий пас через центр даст вам мяч.'
    );
  const fr = avg(L, x => fitNow(x.p));
  add(
    (84 - fr) * 0.3,
    `Они устали, свежесть ${Math.round(fr)}`,
    'Высокий прессинг сломает их к концу матча.'
  );
  const st = L.filter(x => x.p.pos[0] !== 'GK').sort((a, b) => b.p.o - a.p.o)[0];
  // the strongest side of their best player is told in words
  const at = st && st.p.at,
    k = st && [0, 1, 2, 3, 5].sort((a, b) => at[b] - at[a])[0];
  return [
    H.sort((a, b) => b[0] - a[0]),
    st && [
      `Главная угроза: ${esc(sn(st.p))}, ${st.p.o}`,
      {
        0: 'Очень быстрый: не оставляйте ему места за спиной защиты.',
        1: 'Сильно бьёт: закрывайте подступы к штрафной.',
        2: 'Через него идут передачи: прессингуйте его первым.',
        3: 'Хорошо обыгрывает: встречайте его вдвоём.',
        5: 'Мощный: не давайте навешивать на него.',
      }[k],
    ],
  ];
}
const uFitN = p => fitNow(p);
ACT.kAn = () => {
  const f = userFx(),
    x = kl().sf.an;
  if (!f || !x) return toast('Аналитика в штабе нет.');
  const [H, st] = kHints(f),
    n = kTips(x.l),
    L = H.slice(0, Math.min(3, n));
  if (n > 3 && st) L.push([0, ...st]);
  modal(
    `<div class="u-st"><div><h2>Разбор соперника</h2><p>${esc(x.n)}, аналитик, уровень ${x.l}</p></div><button class="u-no" data-a="closeM" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="u-so">${L.map(([, a, b]) => `<div class="kb-tip"><b>${a}</b><small>${b}</small></div>`).join('')}</div>`
  );
  $('.modal').classList.add('u-md');
};
kScr('pre', h =>
  userFx() && kl().sf.an ? h.replace('</footer>', '<button data-a="kAn">Аналитик</button></footer>') : h
);

// ---------- the talk about a building in the office of the president ----------
KBT.stroy = () => {
  const x = KQ.x,
    n = x.k === 'st' ? x.n.toLowerCase() : `${x.n.toLowerCase()}, уровень ${x.to}`;
  return {
    m: 0,
    q: `Слушаю вас. ${x.k === 'st' ? 'Хотите расширить стадион?' : 'Что нужно базе?'}`,
    a: [
      {
        t: `Прошу ${money(x.cost)}${x.nw ? ', первый взнос из четырёх' : ''}: ${n}`,
        s: 'calm',
        f: () => {
          Object.assign(KQ, kJudge(x));
          if (KQ.st === 'if') return { n: 'stroy2' };
          if (KQ.st === 'ok') kStart(x);
          else kl().no[x.k] = G.d + KQ.d;
          return {
            r: KQ.say,
            m: KQ.st === 'ok' ? 0.5 : -0.3,
            e:
              KQ.st === 'ok'
                ? [
                    [`Стройка: ${Math.round(x.days / 30.4)} мес.`, 1],
                    [`Счёт клуба −${money(x.cost)}`, 0],
                  ]
                : [['Отказ', -1]],
          };
        },
      },
      {
        t: 'Не сейчас',
        s: 'calm',
        f: () => ({ r: 'Хорошо. Вернёмся к этому, когда будете готовы.', m: 0.1, e: [] }),
      },
    ],
  };
};
KBT.stroy2 = () => {
  const x = KQ.x,
    c = KQ.c;
  return {
    m: -0.1,
    q: KQ.say,
    a: [
      {
        t: 'Согласен',
        s: 'bold',
        f: () => {
          if (c.t === 'half') kStart({ ...x, half: c.half });
          else kl().cd = { ...x, ...c };
          KQ = null;
          return c.t === 'half'
            ? {
                r: 'Договорились. Рабочие начнут завтра.',
                m: 0.5,
                e: [
                  [`Бюджет −${money(c.half)}`, -1],
                  ['Стройка началась', 1],
                ],
              }
            : { r: 'По рукам. Жду вас в этот день.', m: 0.4, e: [[`Обещание: ${c.v}-е место`, 0]] };
        },
      },
      {
        t: 'Нет, это нам не подходит',
        s: 'calm',
        f: () => {
          kl().no[x.k] = G.d + 21;
          KQ = null;
          return { r: 'Тогда подождём. Вернёмся к этому позже.', m: -0.2, e: [] };
        },
      },
    ],
  };
};
{
  // from this talk the coach goes back to the base or to the stadium
  const q = KAB.quit;
  KAB.quit = function () {
    if (!this.x0 || this.x0.k !== 'stroy') return q.call(this);
    this.close();
    if (KQ && KQ.st === 'if') kl().no[KQ.x.k] = G.d + 21;
    KQ = null;
    if (cur().s === 'kab') NAV.pop();
    saveGame();
    render();
  };
}
