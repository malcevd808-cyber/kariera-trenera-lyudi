'use strict';
// ---------- national teams: players of the club leave for them, the coach does not lead them ----------
// G.sb (may be missing in an old career): { v, n matches played by every team since the start (slot), R { code: rating }, c { NL, Q } the
//   groups, w the window that is near or goes on, f results, T tournaments of the summer, L places of the last tournaments }
// G.sb.w: { i, a first day, b last day, sq { code: [23 ids] }, me [ids of our players], ask { id: 1 }, kp [ids that stay], st { id: [matches, goals, injured] }, on }
// match: [day, home, away, competition, round, goals, goals, scorers [[id, minute, side]], penalties]. p.nc = [matches, goals] for the team.
const NTC = {
  UEFA: 'ESP FRA ENG GER ITA NED POR BEL CRO SUI DEN AUT TUR NOR SWE POL SRB UKR SCO CZE GRE HUN WAL IRL ROU SVK SVN BIH ALB GEO FIN ISL KOS MNE MKD ISR NIR LUX CYP ARM AZE BUL KAZ LTU LVA EST FRO BLR',
  CSA: 'ARG BRA URU COL ECU PAR CHI PER VEN BOL',
  CNA: 'MEX USA CAN CRC PAN HON JAM HAI CUW SUR TRI GUA',
  CAF: 'MAR SEN EGY NGA CIV ALG TUN CMR GHA MLI COD RSA BFA CPV GUI GAB ANG ZAM BEN UGA GNB GAM EQG TOG',
  AFC: 'JPN KOR IRN AUS KSA QAT UZB IRQ JOR UAE OMA CHN BHR IDN THA NZL',
};
for (const k in NTC) NTC[k] = NTC[k].split(' ').filter(c => NAT[c]);
const NTF = {},
  // the level of those who are not in the base of players
  NTB = {
    EGY: 73,
    IRN: 73,
    TUN: 71,
    RSA: 69,
    PER: 69,
    CRC: 68,
    PAN: 70,
    IRQ: 67,
    JOR: 68,
    AUS: 71,
    QAT: 67,
    UZB: 69,
    NZL: 65,
    UKR: 72,
    HON: 64,
    BLR: 63,
  };
for (const k in NTC) NTC[k].forEach(c => (NTF[c] = k));
const NTN = {
  NL: 'Лига наций',
  Q: 'Отбор',
  F: 'Товарищеский матч',
  EURO: 'Чемпионат Европы',
  WC: 'Чемпионат мира',
  COPA: 'Кубок Америки',
  CAN: 'Кубок Африки',
  NLF: 'Финал четырёх Лиги наций',
};
const NTRN = { R32: '1/16 финала', R16: '1/8 финала', QF: 'Четвертьфинал', SF: 'Полуфинал', F: 'Финал' };

// ----- squads
let NTP = null; // players of every country, the best first; lives for one day
function ntPool() {
  if (NTP && NTP.d === G.d) return NTP.m;
  const m = {};
  for (const p of G.pl) {
    if (!p || !NTF[p.nat] || p.o < 50) continue;
    (m[p.nat] = m[p.nat] || []).push(p);
  }
  for (const c in m) m[c].sort((a, b) => ntSc(b) - ntSc(a));
  NTP = { d: G.d, m };
  return m;
}
const ntSc = p => p.o + clamp(p.fm || 0, -2, 2) * 0.6 + (p.c == null ? -2 : 0);
const NTQ = [3, 8, 7, 5],
  NTX = [1, 4, 3, 3];
function ntSquad(c, no) {
  const o = [];
  NTQ.forEach((n, g) => {
    let k = 0;
    for (const p of ntPool()[c] || []) {
      if (k === n) break;
      if (PG[p.pos[0]] !== g || (no && no.includes(p.id)) || (p.inj && p.inj.u > G.d + 7)) continue;
      o.push(p.id);
      k++;
    }
  });
  return o;
}
// the level of a team by its eleven best
function ntLv(c, sq) {
  const b = NTB[c] || 62,
    L = (sq || ntSquad(c)).map(P).filter(Boolean);
  let s = 0;
  NTX.forEach((n, g) => {
    const x = L.filter(p => PG[p.pos[0]] === g).slice(0, n);
    for (let i = 0; i < n; i++) s += x[i] ? x[i].o : b;
  });
  return s / 11;
}

// ----- tables
const ntRR = t => {
  // everyone with everyone twice: [[[h, a]...]...]
  const L = t.slice();
  if (L.length % 2) L.push(null);
  const n = L.length,
    o = [];
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) {
      const a = i ? L[((r + i - 1) % (n - 1)) + 1] : L[0],
        b = L[((r + n - 2 - i) % (n - 1)) + 1];
      if (a && b) m.push(r % 2 ? [b, a] : [a, b]);
    }
    o.push(m);
  }
  return o.concat(o.map(m => m.map(([a, b]) => [b, a])));
};
const ntGrp = (n, t, q) => ({ n, t, q, tb: Object.fromEntries(t.map(c => [c, [0, 0, 0, 0, 0, 0, 0]])) });
const ntSort = g =>
  Object.keys(g.tb).sort(
    (a, b) =>
      g.tb[b][6] - g.tb[a][6] ||
      g.tb[b][4] - g.tb[b][5] - (g.tb[a][4] - g.tb[a][5]) ||
      g.tb[b][4] - g.tb[a][4] ||
      (G.sb.R[b] || 0) - (G.sb.R[a] || 0)
  );
function ntTab(g, h, a, x, y) {
  for (const [c, u, v] of [
    [h, x, y],
    [a, y, x],
  ]) {
    const t = g.tb[c];
    if (!t) continue;
    t[0]++;
    t[u > v ? 1 : u === v ? 2 : 3]++;
    t[4] += u;
    t[5] += v;
    t[6] += u > v ? 3 : u === v ? 1 : 0;
  }
}
const ntTop = (k, n) =>
  NTC[k]
    .slice()
    .sort((a, b) => G.sb.R[b] - G.sb.R[a])
    .slice(0, n);
// the draw by pots: teams in the order of the rating, n groups
function ntDraw(L, n, nm, q) {
  const o = Array.from({ length: n }, () => []);
  for (let i = 0; i < L.length; i += n)
    shuffle(L.slice(i, i + n)).forEach((c, j) => o[i / n ? ((i / n) % 2 ? n - 1 - j : j) : j].push(c));
  return o.filter(t => t.length > 1).map((t, i) => ntGrp(nm(i), t, q));
}
const ntAB = i => String.fromCharCode(65 + i);
function ntNL() {
  const L = ntTop('UEFA', 48),
    o = [];
  ['A', 'B', 'C'].forEach((d, i) =>
    o.push(...ntDraw(L.slice(i * 16, i * 16 + 16), 4, j => d + (j + 1), i ? 1 : 1))
  );
  return { s: G.sb.n, g: o };
}
function ntQual() {
  const o = {};
  for (const k in NTC) {
    const L = ntTop(k, 99),
      n = { UEFA: 8, CSA: 2, CNA: 2, CAF: 4, AFC: 4 }[k];
    o[k] = ntDraw(L, n, ntAB, { UEFA: 3, CSA: 3, CNA: 3, CAF: 4, AFC: 2 }[k]);
  }
  return { s: G.sb.n, g: o };
}

// ----- the calendar. y: the year in which the season begins
// what the season is: 2026 the League of nations and the start of the qualification, 2027 its end and the Euro, 2028 as 2026, 2029 the World Cup
const ntEv = y => y % 2 === 0,
  ntFin = y => (y % 4 === 3 ? 'EURO' : y % 4 === 1 ? 'WC' : 'NLF');
function ntWins(y) {
  const w = W0(y),
    o = [];
  if (G.brk || y > G.y) {
    o.push({ a: w + 37, b: w + 52, m: [w + 40, w + 43, w + 47, w + 50] });
    o.push({ a: w + 86, b: w + 94, m: [w + 89, w + 92] });
    o.push({ a: w + 219, b: w + 227, m: [w + 222, w + 225] });
  } else
    // the season began before the pauses came to the game: short calls between two weekends
    for (const k of [7, 8, 13, 32])
      o.push({ a: w + k * 7 + 2, b: w + k * 7 + 5, m: [w + k * 7 + 3, w + k * 7 + 5], s: 1 });
  if (ntEv(y)) o.push({ a: w + 296, b: w + 304, m: [w + 299, w + 302] });
  return o.map((x, i) => ({ ...x, i: y + '.' + i }));
}
// what is played in a slot (a slot is one match of every team since the start of the season)
function ntSlot(y, s) {
  if (ntEv(y)) return s < 6 ? ['NL', s] : ['Q', s - 6];
  return s < 6 ? ['Q', s + 4] : ['F', 0];
}
function ntFix(y, s) {
  const [k, r] = ntSlot(y, s),
    o = [],
    busy = new Set(),
    put = (g, K) => {
      const R = ntRR(g.t)[r];
      if (R)
        R.forEach(([h, a]) => {
          o.push([h, a, K, r, g.n]);
          busy.add(h);
          busy.add(a);
        });
    };
  if (k === 'NL') G.sb.c.NL && G.sb.c.NL.g.forEach(g => put(g, 'NL'));
  if (k === 'Q') for (const c in G.sb.c.Q ? G.sb.c.Q.g : {}) G.sb.c.Q.g[c].forEach(g => put(g, 'Q'));
  // the others play friendly matches with someone of the same level
  const L = Object.keys(NTF)
    .filter(c => !busy.has(c))
    .sort((a, b) => G.sb.R[b] + ri(-90, 90) - (G.sb.R[a] + ri(-90, 90)));
  for (let i = 0; i + 1 < L.length; i += 2)
    o.push(chance(0.5) ? [L[i], L[i + 1], 'F', 0, ''] : [L[i + 1], L[i], 'F', 0, '']);
  return o;
}

// ----- one match
function ntPlay(d, h, a, k, r, o = {}) {
  const Z = G.sb,
    sq = c => (o.sq && o.sq[c]) || ntSquad(c),
    S = [sq(h), sq(a)],
    D_ = ntLv(h, S[0]) - ntLv(a, S[1]) + (o.n ? 0 : 1.8),
    s = [poisson(1.32 * Math.exp(D_ * 0.075)), poisson(1.32 * Math.exp(-D_ * 0.075))],
    g = [],
    XI = S.map(l => {
      const L = l.map(P).filter(Boolean),
        o_ = [];
      NTX.forEach((n, z) =>
        o_.push(
          ...L.filter(p => PG[p.pos[0]] === z && !(p.inj && p.inj.u > d))
            .map(p => [p, p.o + (z ? ri(-3, 3) : 0) + (fitOf(p) - 80) * 0.06])
            .sort((x, y) => y[1] - x[1])
            .slice(0, n)
            .map(x => x[0])
        )
      );
      return o_;
    });
  let pn_ = null;
  if (o.ko && s[0] === s[1]) {
    if (chance(0.45)) s[chance(0.5 + D_ * 0.02) ? 0 : 1]++;
    else {
      pn_ = [ri(3, 5), ri(3, 5)];
      if (pn_[0] === pn_[1]) pn_[chance(0.5) ? 0 : 1]--;
    }
  }
  const subs = S.map((l, i) =>
    shuffle(l.map(P).filter(p => p && !XI[i].includes(p) && PG[p.pos[0]] && !(p.inj && p.inj.u > d))).slice(
      0,
      4
    )
  );
  for (const i of [0, 1])
    for (let n = 0; n < s[i]; n++) {
      const p = wpick(
        [...XI[i], ...subs[i]],
        x => [0, 0.6, 2, 5][PG[x.pos[0]]] * Math.exp((x.o - 75) * 0.05) + 0.001
      );
      if (p) g.push([p.id, ri(2, 90), i]);
    }
  g.sort((x, y) => x[1] - y[1]);
  const w = Z.w,
    me = p => p.c === G.u.club && !p.loan;
  [XI, subs].forEach((Q, sb) =>
    Q.flat().forEach(p => {
      const n = g.filter(x => x[0] === p.id).length;
      p.nc = p.nc || [0, 0];
      p.nc[0]++;
      p.nc[1] += n;
      if (!me(p)) return;
      const st = (o.st || (w && w.st) || {})[p.id];
      if (st) {
        st[0]++;
        st[1] += n;
      }
      setFit(p, fitNow(p) - (sb ? 7 : ri(15, 22)));
      p.mor = clamp((p.mor ?? 65) + (sb ? 0.5 : 1.5) + n * 2, 5, 99);
      if (!sb && !p.inj && chance(0.022)) {
        const j = rollInj();
        p.inj = { n: j.n, u: G.d + j.d };
        if (st) st[2] = 1;
        msg(
          'Врач команды',
          `Травма в сборной: ${sn(p)}`,
          `${pn(p)} получил повреждение в матче ${ntV(h, a)}. Диагноз: ${j.n}. Вернётся примерно ${fd(p.inj.u)}.`
        );
      }
    })
  );
  // the rating as in the world ranking: more for a tournament, less for a friendly match
  const e = 1 / (1 + Math.pow(10, -((Z.R[h] || 1000) - (Z.R[a] || 1000) + (o.n ? 0 : 60)) / 600)),
    v = (s[0] > s[1] ? 1 : s[0] < s[1] ? 0 : 0.5) - e,
    K = k === 'F' ? 10 : o.ko || NTRN[r] ? 45 : 25;
  Z.R[h] = Math.round((Z.R[h] || 1000) + K * v);
  Z.R[a] = Math.round((Z.R[a] || 1000) - K * v);
  return [d, h, a, k, r, s[0], s[1], g, pn_];
}
const fitOf = p => (p.c === G.u.club ? fitNow(p) : 90);
const ntV = (h, a) => `${natN(h)} – ${natN(a)}`;
const ntWin = m => ((m[5] !== m[6] ? m[5] > m[6] : m[8] && m[8][0] > m[8][1]) ? m[1] : m[2]);

// ----- the state
function ntOn() {
  if (!G.sb) {
    G.sb = { v: 1, y: 0, n: 0, R: {}, c: {}, w: null, f: [], T: [], L: {} };
    for (const c in NTF) G.sb.R[c] = Math.round(1000 + (ntLv(c) - 62) * 40);
  }
  const Z = G.sb;
  if (Z.y !== G.y) {
    // a new season: new groups of the League of nations or the end of the qualification
    Z.y = G.y;
    Z.n = 0;
    Z.r0 = { ...Z.R };
    if (ntEv(G.y)) {
      Z.c = { NL: ntNL(), Q: null };
    } else if (!Z.c.Q) {
      // the game began here: the first four rounds are played without us
      Z.c.Q = ntQual();
      for (let r = 0; r < 4; r++)
        for (const c in Z.c.Q.g)
          Z.c.Q.g[c].forEach(g =>
            (ntRR(g.t)[r] || []).forEach(([h, a]) => {
              const d = ntLv(h) - ntLv(a) + 1.8;
              ntTab(g, h, a, poisson(1.3 * Math.exp(d * 0.07)), poisson(1.3 * Math.exp(-d * 0.07)));
            })
          );
    }
    // windows of this season that are already over
    for (const w of ntWins(G.y))
      if (w.a <= G.d) {
        w.m.forEach(() => ntRound(Z.n++, null));
        Z.p = w.i;
      }
  }
  if (Z.c.NL && !Z.c.Q && Z.n >= 6 && ntEv(G.y)) Z.c.Q = ntQual();
  return Z;
}
// one slot: every team plays. w: the window, null when nobody looks
function ntRound(s, w, d) {
  const Z = G.sb;
  if (ntSlot(G.y, s)[0] === 'Q' && !Z.c.Q) Z.c.Q = ntQual();
  const F = (w && w.fx && w.fx[s]) || ntFix(G.y, s);
  for (const [h, a, k, r, gn] of F) {
    const m = ntPlay(d || G.d, h, a, k, r, w ? { sq: w.sq, st: w.st } : {}),
      cf = NTF[h],
      g = k === 'NL' ? Z.c.NL.g.find(x => x.n === gn) : k === 'Q' ? Z.c.Q.g[cf].find(x => x.n === gn) : null;
    if (g) ntTab(g, h, a, m[5], m[6]);
    if (!w) continue;
    // scorers stay only where the coach may look
    if (!w.sq[h].concat(w.sq[a]).some(i => w.me.includes(i)) && Z.R[h] + Z.R[a] < 3400) m[7] = [];
    m[9] = gn;
    Z.f.push(m);
  }
}

// ----- days
function ntDay() {
  if (!G || !G.u || G.u.sacked || G.ch) return;
  const Z = ntOn(),
    day = G.d - 1;
  ntTour(day);
  let w = Z.w;
  if (!w) {
    const x = ntWins(G.y).find(q => (Z.p || '') < q.i && G.d >= q.a - 6 && G.d < q.a);
    if (x) w = ntCall(x);
  }
  if (!w) return;
  if (!w.on && G.d >= w.a) {
    w.on = 1;
    ntMine().forEach(p => (p.mor = clamp((p.mor ?? 65) + 2, 5, 99)));
  }
  const i = w.m.indexOf(day);
  if (i >= 0) {
    ntRound(Z.n, w, day);
    delete w.fx[Z.n];
    Z.n++;
  }
  if (G.d > w.b) ntBack(w);
}
const ntMine = (w = G.sb && G.sb.w) => (w ? w.me.map(P).filter(p => p && p.c === G.u.club) : []);
// the lists of the teams are known a week before
function ntCall(x) {
  const Z = G.sb,
    w = (Z.w = { ...x, sq: {}, me: [], ask: {}, kp: [], st: {}, fx: {}, on: 0 });
  for (const c in NTF) w.sq[c] = ntSquad(c);
  Z.f = Z.f.filter(m => m[0] > G.d - 130);
  if (ntSlot(G.y, Z.n + w.m.length - 1)[0] === 'Q' && !Z.c.Q) Z.c.Q = ntQual();
  w.m.forEach((_, i) => (w.fx[Z.n + i] = ntFix(G.y, Z.n + i)));
  ntList(w);
  const L = w.me.map(P),
    nw = L.filter(p => ageOf(p, G.d) < 22 && !p.nc && !p.ncl);
  L.forEach(p => (p.ncl = 1));
  if (L.length)
    msg(
      'Спортивный директор',
      `Вызовы в сборные: ${L.length}`,
      `С ${fd(w.a)} по ${fd(w.b)} в сборных будут: ${L.map(p => `${sn(p)} (${natN(p.nat)})`).join(', ')}. ${w.m.length > 2 ? 'Матчей может быть четыре, вернутся уставшими.' : 'Каждый может сыграть два матча.'} До отъезда можно попросить оставить кого-то дома.`,
      { t: 'nt' }
    );
  nw.forEach(p => {
    p.mor = clamp((p.mor ?? 65) + 8, 5, 99);
    msg(
      'Спортивный директор',
      `Первый вызов: ${sn(p)}`,
      `${pn(p)} впервые приглашён в сборную. ${natN(p.nat)} ждёт его ${fd(w.a)}. Игра в нашей команде дала результат.`,
      { t: 'nt' }
    );
  });
  return w;
}
function ntList(w) {
  const s = new Set(uc().sq);
  w.me = Object.values(w.sq)
    .flat()
    .filter(i => s.has(i) && !P(i).loan)
    .sort((a, b) => P(b).o - P(a).o);
  for (const i of w.me) w.st[i] = w.st[i] || [0, 0, 0];
}
function ntBack(w) {
  const Z = G.sb,
    L = w.me.map(P).filter(p => p && p.c === G.u.club && w.st[p.id]),
    P_ = L.filter(p => w.st[p.id][0]),
    G_ = P_.filter(p => w.st[p.id][1]).sort((a, b) => w.st[b.id][1] - w.st[a.id][1]),
    T_ = L.filter(p => fitNow(p) < 82);
  Z.w = null;
  Z.p = w.i;
  Z.lw = { st: w.st, me: w.me, a: w.a, b: w.b };
  if (!L.length) return;
  const n = sum(P_, p => w.st[p.id][0]);
  msg(
    'Спортивный директор',
    'Игроки вернулись из сборных',
    `${P_.length ? `На поле выходили ${P_.length} из ${L.length}, вместе ${n} ${plural(n, 'матч', 'матча', 'матчей')}.` : 'На поле никто не вышел.'} ${G_.length ? `Забили: ${G_.map(p => `${sn(p)}${w.st[p.id][1] > 1 ? ' ' + w.st[p.id][1] : ''}`).join(', ')}.` : ''} ${T_.length ? `Устали и просят отдыха: ${T_.map(sn).join(', ')}.` : 'Все вернулись в хорошем состоянии.'}`.replace(
      / +/g,
      ' '
    ),
    { t: 'nt' }
  );
}

// ----- tournaments of the summer
const NTT = {
  EURO: { n: 24, g: 6, c: 'NTC', d: 9 },
  WC: { n: 48, g: 12, d: 8 },
  COPA: { n: 16, g: 4, d: 12 },
  CAN: { n: 16, g: 4, d: 11 },
};
function ntQd(k) {
  const Z = G.sb,
    q = Z.c.Q ? Z.c.Q.g : ntQual().g,
    by = (c, n) => q[c].flatMap(g => ntSort(g).slice(0, n)),
    R = L => [...new Set(L)].sort((a, b) => Z.R[b] - Z.R[a]);
  if (k === 'EURO') return R(by('UEFA', 3)).slice(0, 24);
  if (k === 'COPA') return R([...NTC.CSA, ...by('CNA', 3)]).slice(0, 16);
  if (k === 'CAN') return R(by('CAF', 4)).slice(0, 16);
  const L = [...by('UEFA', 2), ...by('CSA', 3), ...by('CNA', 3), ...by('CAF', 2), ...by('AFC', 2)],
    more = R([...by('CAF', 3), ...by('UEFA', 3), ...by('AFC', 3)]).filter(c => !L.includes(c));
  return R([...L, ...more.slice(0, 48 - new Set(L).size)]).slice(0, 48);
}
function ntNew(k, y) {
  const Z = G.sb,
    d0 = D(y + 1, 6, k === 'NLF' ? 17 : NTT[k].d),
    t = { k, y, d0, g: [], ko: [], sq: {}, me: [], st: {}, w: null, on: 1 };
  let L;
  if (k === 'NLF') {
    L = Z.c.NL.g.filter(g => g.n[0] === 'A').map(g => ntSort(g)[0]);
    t.ko = [
      {
        r: 'SF',
        m: [
          [d0, L[0], L[3]],
          [d0 + 1, L[1], L[2]],
        ],
      },
    ];
  } else {
    L = ntQd(k);
    t.g = ntDraw(L, NTT[k].g, ntAB, 2);
    t.fx = [];
    t.g.forEach((g, i) =>
      ntRR(g.t)
        .slice(0, 3)
        .forEach((m, r) => m.forEach(([h, a]) => t.fx.push([d0 + r * 5 + (i % 4), h, a, i])))
    );
  }
  L.forEach(c => (t.sq[c] = ntSquad(c)));
  const s = new Set(uc().sq);
  t.me = L.flatMap(c => t.sq[c]).filter(i => s.has(i) && !P(i).loan);
  t.me.forEach(i => (t.st[i] = [0, 0, 0]));
  Z.T.push(t);
  if (Z.T.length > 5) Z.T.shift();
  if (t.me.length)
    msg(
      'Спортивный директор',
      `${NTN[k]}: наши игроки`,
      `Старт ${fd(d0)}. Поедут: ${t.me.map(i => `${sn(P(i))} (${natN(P(i).nat)})`).join(', ')}. Следите за сеткой в разделе «Сборные».`,
      { t: 'nt', g: 't' }
    );
  return t;
}
function ntTour(day) {
  const Z = G.sb,
    y = G.y,
    s0 = D(y + 1, 5, 30);
  if (G.d >= s0 && Z.ty !== y) {
    Z.ty = y;
    const k = ntFin(y);
    ntNew(k, y);
    if (k === 'EURO') {
      ntNew('COPA', y);
      ntNew('CAN', y);
    }
  }
  for (const t of Z.T) {
    if (!t.on) continue;
    const o = { n: 1, sq: t.sq, st: t.st };
    if (t.fx) {
      for (const f of t.fx.filter(x => x[0] === day)) {
        const m = ntPlay(day, f[1], f[2], t.k, 'G', o);
        ntTab(t.g[f[3]], f[1], f[2], m[5], m[6]);
        f.push(m[5], m[6], m[7]);
      }
      if (!t.ko.length && t.fx.every(f => f.length > 4)) ntKo(t, day);
    }
    const R = t.ko[t.ko.length - 1];
    if (!R) continue;
    for (const f of R.m)
      if (f[0] === day && f.length < 4) {
        const m = ntPlay(day, f[1], f[2], t.k, R.r, { ...o, ko: 1 });
        f.push(m[5], m[6], m[7], m[8], ntWin(m));
      }
    if (R.m.every(f => f.length > 4)) ntNext(t, R, day);
  }
}
// first round after the groups: the best against those who came the last
function ntKo(t, day) {
  const n = { 6: 16, 12: 32, 4: 8 }[t.g.length],
    row = i =>
      t.g
        .map(g => [ntSort(g)[i], g])
        .filter(x => x[0])
        .sort((a, b) => b[1].tb[b[0]][6] - a[1].tb[a[0]][6] || G.sb.R[b[0]] - G.sb.R[a[0]])
        .map(x => x[0]),
    L = [...row(0), ...row(1), ...row(2)].slice(0, n);
  // the order of the bracket: the two best may meet only in the final
  let o = [0];
  while (o.length < n) o = o.flatMap(i => [i, o.length * 2 - 1 - i]);
  const S = o.map(i => L[i]),
    m = [];
  for (let i = 0; i < n; i += 2) m.push([0, S[i], S[i + 1]]);
  ntPutKo(t, m, day + 3);
}
function ntPutKo(t, m, d) {
  const n = m.length,
    q = n > 8 ? 4 : n > 2 ? 2 : 1;
  m.forEach((x, i) => (x[0] = d + Math.floor(i / q)));
  t.ko.push({ r: { 16: 'R32', 8: 'R16', 4: 'QF', 2: 'SF', 1: 'F' }[n], m });
}
function ntNext(t, R, day) {
  const W = R.m.map(f => f[7]);
  if (R.r !== 'F') {
    const m = [];
    for (let i = 0; i < W.length; i += 2) m.push([0, W[i], W[i + 1]]);
    return ntPutKo(t, m, day + 3);
  }
  t.on = 0;
  t.w = W[0];
  const f = R.m[0],
    ru = f[1] === t.w ? f[2] : f[1],
    me = t.me.map(P).filter(p => p && p.c === G.u.club),
    ch = me.filter(p => t.sq[t.w].includes(p.id));
  G.sb.L[t.k] = { y: t.y, w: t.w, ru };
  delete t.fx;
  ch.forEach(p => {
    p.mor = 99;
    p.nh = (p.nh || []).concat([[t.k, t.y + 1]]);
  });
  if (ch.length) G.u.fans = clamp((G.u.fans ?? 50) + 3, 0, 100);
  msg(
    ch.length ? 'Спортивный директор' : 'Новости футбола',
    `${NTN[t.k]}: победила ${natN(t.w)}`,
    `В финале ${natN(t.w)} обыграла сборную «${natN(ru)}» со счётом ${f[1] === t.w ? `${f[3]}:${f[4]}` : `${f[4]}:${f[3]}`}${f[6] ? ' по пенальти' : ''}. ${ch.length ? `С золотом вернутся ${ch.map(sn).join(', ')}. Весь клуб гордится ими.` : me.length ? 'Наши игроки уже дома и отдыхают.' : ''}`.trim(),
    { t: 'nt', g: 't' }
  );
}

// ----- a player stays at home
function ntAsk(id) {
  const w = G.sb && G.sb.w,
    p = P(id);
  if (!w || w.on || !p || w.ask[id]) return null;
  w.ask[id] = 1;
  const tired = fitNow(p) < 72 || ageOf(p, G.d) >= 32,
    ok = tired || chance(0.5);
  p.mor = clamp((p.mor ?? 65) - (tired ? 1 : ok ? 8 : 4), 5, 99);
  if (ok) {
    w.kp.push(+id);
    w.sq[p.nat] = ntSquad(p.nat, w.kp);
    ntList(w);
  }
  return { ok, tired };
}

// ----- pages
USS.nt = 'comp';
const NTU = { t: 'me', g: 'NL', c: 'UEFA', k: null };
const ntFl = c => `<i class="nt-f">${flag(c)}</i>`,
  ntNm = c => `${ntFl(c)}<span class="ell">${natN(c)}</span>`;
function ntRank() {
  return Object.keys(G.sb.R).sort((a, b) => G.sb.R[b] - G.sb.R[a]);
}
function ntSt(p) {
  const Z = G.sb,
    w = Z.w,
    T = Z.T.find(t => t.on && t.me.includes(p.id));
  if (w && w.me.includes(p.id)) return w.on ? `в сборной до ${fds(w.b)}` : `уедет ${fds(w.a)}`;
  if (T && G.d >= T.d0 - 3 && ntIn(T, p.nat)) return NTN[T.k];
  return '';
}
// is a team still in the tournament
const ntIn = (t, c) => {
  if (!t.on) return false;
  const R = t.ko[t.ko.length - 1];
  return R
    ? R.m.some(f => (f[1] === c || f[2] === c) && (f.length < 5 || f[7] === c))
    : t.g.some(g => g.tb[c]);
};
function ntMe() {
  const Z = G.sb,
    w = Z.w,
    T = Z.T.filter(t => t.on && t.me.length),
    lw = Z.lw,
    L = w ? w.me : T.length ? [...new Set(T.flatMap(t => t.me))] : lw ? lw.me : [],
    st = w ? w.st : T.length ? Object.assign({}, ...T.map(t => t.st)) : lw ? lw.st : {},
    nx = ntWins(G.y).find(x => x.a > G.d),
    P0 = L.map(P).filter(p => p && p.c === G.u.club),
    may = w && !w.on;
  const hd = w
      ? [w.on ? 'Игроки в сборных' : 'Вызваны в сборные', `${fd(w.a)} – ${fd(w.b)}`]
      : T.length
        ? [NTN[T[0].k], `с ${fd(T[0].d0)}`]
        : lw
          ? ['Последняя пауза', `${fd(lw.a)} – ${fd(lw.b)}`]
          : ['Сборные', ''],
    fx = w
      ? w.m
          .flatMap((d, i) => (w.fx[Z.n - w.m.filter(x => x < G.d).length + i] || []).map(f => [d, ...f]))
          .filter(f => P0.some(p => p.nat === f[1] || p.nat === f[2]))
      : [];
  return `<div class="nt-a"><div class="nt-l"><div class="nt-h"><b class="wd">${hd[0]}</b><span class="m">${hd[1]}</span></div><div class="sc" data-k="ntm">${
    P0.length
      ? P0.map(
          p =>
            `<div class="nt-r"><button class="nt-p" data-a="go:pl:${p.id}">${face(p)}<span class="u-nm"><span class="ell">${esc(sn(p))}</span><small class="ell">${ntFl(p.nat)} ${natN(p.nat)}${p.nc ? `, всего ${p.nc[0]} ${plural(p.nc[0], 'матч', 'матча', 'матчей')}` : ''}</small></span></button>${may ? (w.ask[p.id] ? '<span class="m">Отказали</span>' : `<button class="u-bt" data-a="ntKp:${p.id}">Оставить дома</button>`) : `<span class="nt-s">${st[p.id] ? `<b>${st[p.id][0]}</b><small>${plural(st[p.id][0], 'матч', 'матча', 'матчей')}</small><b>${st[p.id][1]}</b><small>${plural(st[p.id][1], 'гол', 'гола', 'голов')}</small>` : ''}</span>`}</div>`
        ).join('') +
        (w
          ? w.kp
              .map(P)
              .filter(p => p && p.c === G.u.club)
              .map(
                p =>
                  `<div class="nt-r off"><span class="nt-p">${face(p)}<span class="u-nm"><span class="ell">${esc(sn(p))}</span><small>${natN(p.nat)}</small></span></span><span class="m">Остаётся с нами</span></div>`
              )
              .join('')
          : '')
      : '<p class="u-em">Сейчас в сборных никого из наших игроков нет.</p>'
  }</div></div><div class="nt-q"><h2>${fx.length ? 'Их матчи' : 'Ближайшая пауза'}</h2><div class="sc" data-k="ntq">${
    fx.length
      ? fx
          .map(
            f =>
              `<div class="nt-x"><small>${fds(f[0])}</small><span>${ntNm(f[1])}</span><b>–</b><span>${ntNm(f[2])}</span></div>`
          )
          .join('')
      : nx
        ? `<p class="u-lt">${fd(nx.a)} – ${fd(nx.b)}. Списки команд появятся за неделю до отъезда, и вам придёт письмо.</p><p class="m">Хорошая игра в клубе помогает попасть в список. Из сборной возвращаются уставшими, но довольными.</p>`
        : `<p class="u-lt">Следующий сбор летом.</p>`
  }</div></div></div>`;
}
const ntRes = m =>
  `<div class="nt-x"><small>${fds(m[0])}</small><span>${ntNm(m[1])}</span><b>${m[5]}:${m[6]}</b><span>${ntNm(m[2])}</span>${
    m[7].length
      ? `<em>${m[7]
          .map(
            g =>
              P(g[0]) && `<i class="${P(g[0]).c === G.u.club ? 'our' : ''}">${esc(sn(P(g[0])))} ${g[1]}'</i>`
          )
          .filter(Boolean)
          .join(' ')}</em>`
      : ''
  }</div>`;
function ntMt() {
  const my = new Set(uc().sq.map(i => P(i).nat)),
    L = G.sb.f
      .slice()
      .sort(
        (a, b) =>
          b[0] - a[0] ||
          (my.has(b[1]) || my.has(b[2])) - (my.has(a[1]) || my.has(a[2])) ||
          G.sb.R[b[1]] + G.sb.R[b[2]] - G.sb.R[a[1]] - G.sb.R[a[2]]
      );
  if (!L.length) return '<p class="u-em">Матчи появятся после первой паузы на сборные.</p>';
  const by = {};
  L.forEach(m => (by[m[0]] = by[m[0]] || []).push(m));
  return `<div class="sc" data-k="ntf"><div class="nt-g2">${Object.keys(by)
    .sort((a, b) => b - a)
    .map(d => `<section><h2>${fd(+d)}</h2>${by[d].slice(0, 14).map(ntRes).join('')}</section>`)
    .join('')}</div></div>`;
}
const ntTb = (g, q) =>
  `<section class="nt-t"><h2>${g.n.length > 1 ? 'Группа ' + g.n : 'Группа ' + g.n}</h2><div class="nt-w h"><i></i><span></span><i>И</i><i>М</i><b>О</b></div>${ntSort(
    g
  )
    .map(
      (c, i) =>
        `<button class="nt-w ${i < q ? 'up' : ''}" data-a="go:ntc:${c}"><i>${i + 1}</i><span>${ntNm(c)}</span><i>${g.tb[c][0]}</i><i>${g.tb[c][4]}:${g.tb[c][5]}</i><b>${g.tb[c][6]}</b></button>`
    )
    .join('')}</section>`;
function ntTbs() {
  const c = G.sb.c,
    q = NTU.g === 'Q' || !c.NL,
    ch = [c.NL && ['ntG:NL', 'Лига наций', !q], c.Q && ['ntG:Q', 'Отбор', q]].filter(Boolean),
    CF = { UEFA: 'Европа', CSA: 'Южная Америка', CNA: 'Северная Америка', CAF: 'Африка', AFC: 'Азия' };
  if (!ch.length) return '<p class="u-em">Группы ещё не составлены.</p>';
  return `<div class="nt-c"><span class="u-sg">${ch.map(x => `<button class="${x[2] ? 'on' : ''}" data-a="${x[0]}">${x[1]}</button>`).join('')}</span>${
    q && c.Q
      ? `<span class="u-sg">${Object.keys(CF)
          .map(k => `<button class="${NTU.c === k ? 'on' : ''}" data-a="ntC:${k}">${CF[k]}</button>`)
          .join('')}</span>`
      : ''
  }</div><div class="sc nt-g3" data-k="ntt">${(q ? (c.Q ? c.Q.g[NTU.c] : []) : c.NL.g).map(g => ntTb(g, g.q)).join('')}</div>`;
}
function ntRk() {
  const L = ntRank(),
    r0 = G.sb.r0 || {},
    old = Object.keys(r0).sort((a, b) => r0[b] - r0[a]);
  return `<div class="sc" data-k="ntr"><div class="nt-g2"><section>${L.slice(0, 60)
    .map((c, i) => {
      const d = old.indexOf(c) - i;
      return `<button class="nt-w r" data-a="go:ntc:${c}"><i>${i + 1}</i><span>${ntNm(c)}</span>${uCh(old.length ? d : 0)}<b>${G.sb.R[c]}</b></button>`;
    })
    .join('')}</section></div></div>`;
}
const ntKoM = f => {
  const w = f[7],
    side = (c, g, p) =>
      `<span class="${w === c ? 'w' : ''}">${ntNm(c)}<b>${g ?? ''}${p != null ? `<sup>${p}</sup>` : ''}</b></span>`;
  return `<div class="nt-k"><small>${fds(f[0])}</small>${side(f[1], f[3], f[6] && f[6][0])}${side(f[2], f[4], f[6] && f[6][1])}</div>`;
};
function ntTn() {
  // the last summer first, in it the main tournament before the others
  const O = ['WC', 'EURO', 'NLF', 'COPA', 'CAN'],
    L = G.sb.T.slice().sort((a, b) => b.y - a.y || O.indexOf(a.k) - O.indexOf(b.k)),
    t = L.find(x => x.k + x.y === NTU.k) || L[0];
  // nothing has been played yet: what the coming summers bring
  if (!t)
    return `<div class="sc nt-pl" data-k="ntn">${[0, 1, 2, 3]
      .map(i => {
        const y = G.y + i,
          f = ntFin(y),
          L = [f, ...(f === 'EURO' ? ['COPA', 'CAN'] : [])];
        return `<section><h2>Лето ${y + 1}</h2>${L.map(k => `<p>${NTN[k]}</p>`).join('')}</section>`;
      })
      .join('')}</div>`;
  return `<div class="nt-c"><span class="u-sg">${L.map(x => `<button class="${x === t ? 'on' : ''}" data-a="ntK:${x.k + x.y}">${NTN[x.k]} ${x.y + 1}</button>`).join('')}</span>${t.w ? `<b class="nt-win">${ntFl(t.w)} ${natN(t.w)}</b>` : ''}</div><div class="sc" data-k="ntn">${t.ko.length ? `<div class="nt-b">${t.ko.map(r => `<section><h2>${NTRN[r.r]}</h2>${r.m.map(ntKoM).join('')}</section>`).join('')}</div>` : ''}${t.g.length ? `<div class="nt-g3">${t.g.map(g => ntTb(g, 2)).join('')}</div>` : ''}</div>`;
}
uReg('nt', a => {
  ntOn();
  const T = [
    ['me', 'Наши игроки', ntMe],
    ['mt', 'Матчи', ntMt],
    ['tb', 'Таблицы', ntTbs],
    ['tn', 'Турниры', ntTn],
    ['rk', 'Рейтинг', ntRk],
  ];
  if (a.id && !a.go) {
    a.go = 1;
    NTU.t = a.id;
  }
  const x = T.find(q => q[0] === NTU.t) || T[0];
  return uPage({
    t: 'Сборные',
    k: 'nt',
    cls: 'u-nt',
    tabs: T.map(q => [q[1], 'ntT:' + q[0], q === x]),
    b: x[2](),
    foot: [['B', 'Назад', 'back']],
  });
});
// one team: who is in the squad and how it plays
uReg('ntc', a => {
  const c = a.id,
    Z = ntOn(),
    sq = ((Z.w && Z.w.sq[c]) || ntSquad(c)).map(P).filter(Boolean),
    F = Z.f.filter(m => m[1] === c || m[2] === c).sort((x, y) => y[0] - x[0]);
  return uPage({
    t: `${natN(c)}`,
    cls: 'u-nt',
    r: `<span class="u-mn"><b>${ntRank().indexOf(c) + 1}-е место</b><small>мировой рейтинг</small></span>`,
    b: `<div class="nt-a"><div class="nt-l"><div class="sc" data-k="ntcs">${sq
      .map(
        p =>
          `<div class="nt-r"><button class="nt-p" data-a="go:pl:${p.id}">${face(p)}<span class="u-nm"><span class="ell">${esc(sn(p))}</span><small class="ell">${PN[p.pos[0]]}, ${p.c == null ? 'без клуба' : esc(cn(C(p.c)))}</small></span></button><span class="nt-s"><b>${p.o}</b></span></div>`
      )
      .join(
        ''
      )}</div></div><div class="nt-q"><h2>Последние матчи</h2><div class="sc" data-k="ntcf">${F.length ? F.slice(0, 12).map(ntRes).join('') : '<p class="u-em">Матчей ещё не было.</p>'}</div></div></div>`,
    foot: [['B', 'Назад', 'back']],
  });
});
Object.assign(ACT, {
  ntT(k) {
    uDir(['me', 'mt', 'tb', 'tn', 'rk'], NTU.t, k);
    NTU.t = k;
    render(1);
  },
  ntG(k) {
    NTU.g = k;
    render(1);
  },
  ntC(k) {
    NTU.c = k;
    render(1);
  },
  ntK(k) {
    NTU.k = k;
    render(1);
  },
  ntKp(id) {
    const p = P(+id),
      f = fitNow(p);
    uSheet(
      `${sn(p)}: оставить дома?`,
      [
        {
          n: 'Попросить сборную',
          s:
            f < 72 || ageOf(p, G.d) >= 32
              ? 'Ему нужен отдых, сборная поймёт'
              : 'Могут отказать, а игрок обидится',
          f: () => {
            const r = ntAsk(+id);
            saveGame();
            render(1);
            if (r)
              toast(
                r.ok
                  ? r.tired
                    ? `${sn(p)} остаётся и отдохнёт`
                    : `${sn(p)} остаётся, но расстроен`
                  : `Сборная отказала, ${sn(p)} уедет`
              );
          },
        },
        { n: 'Пусть едет', f: () => {} },
      ],
      `Свежесть ${Math.round(f)}. ${natN(p.nat)} играет ${G.sb.w.m.map(fds).join(' и ')}.`
    );
  },
});

// ----- links with the rest of the game
{
  const e = endDay;
  endDay = () => {
    e();
    ntDay();
  };
  const h = UHT.sea;
  // the calendar is always in the header, its place is for the national teams
  UHT.sea = () => {
    const Z = ntOn(),
      n = Z.w ? Z.w.me.length : 0,
      T = Z.T.find(t => t.on),
      nx = ntWins(G.y).find(x => x.a > G.d);
    return h().replace(
      /<button class="u-tc v" data-a="go:cal">.*?<\/button>/,
      `<button class="u-tc v" data-a="go:nt"><b class="wd u-tv" style="${uFit(n || 'СБОР', TN(8, 10), TN(1.35, 2))}">${n || uSv('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>', 1.4)}</b><span><b class="wd" style="${uFit('Сборные', TN(9.4, 10.4), TN(0.8, 0.98))}">Сборные</b><small>${n ? (Z.w.on ? `в отъезде до ${fds(Z.w.b)}` : `вызваны, уедут ${fds(Z.w.a)}`) : T ? NTN[T.k] : nx ? `Пауза с ${fds(nx.a)}` : 'Лига наций и отбор'}</small></span></button>`
    );
  };
  const m = uMlS;
  uMlS = i => {
    const s = G.inbox.find(x => x.id === i);
    return (
      m(i) +
      (s && s.a && s.a.t === 'nt'
        ? `<button class="u-bt w" data-a="go:nt${s.a.g ? ':tn' : ':me'}">Открыть сборные</button>`
        : '')
    );
  };
  const nt = uNoteL;
  uNoteL = p => {
    const x = G && G.sb && p.c === G.u.club ? ntSt(p) : '';
    return x ? [...nt(p), [x, 'сборная', 'warn']] : nt(p);
  };
}
