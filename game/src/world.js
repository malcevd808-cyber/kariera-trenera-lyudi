'use strict';
let G = null,
  FXD = null,
  NP = null;
const C = i => G.clubs[i],
  P = i => G.pl[i],
  squad = i => G.clubs[i].sq.map(P);
const uc = () => G.clubs[G.u.club];
const cn = i => {
    const c = typeof i === 'object' ? i : C(i);
    return SET.cyr && c.ru ? c.ru : c.n;
  },
  pn = p => (SET.cyr && p.ru ? p.ru : p.n);
const sn = p => {
  const n = pn(p),
    a = n.split(' ');
  if (a.length < 2) return n;
  const last = a.slice(1).join(' ');
  return last.length > 14 ? a[a.length - 1] : last;
};
let SET = {
  cyr: 0,
  cam: 'tv',
  snd: 1,
  spd: 1,
  len: 1,
  rad: 1,
  nm: 1,
  me: 1,
  mus: 1,
  muv: 55,
  mur: 1,
  intro: 1,
  fan: 1,
  ev: 1,
  p3: 1,
  sg: 1,
  dc: 1,
  tn: 1,
  kb: 1,
  nv: 1,
};
// ---------- economy ----------
const interp = (xs, ys, v) => {
  if (v <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++)
    if (v <= xs[i]) return lerp(ys[i - 1], ys[i], (v - xs[i - 1]) / (xs[i] - xs[i - 1]));
  return ys[ys.length - 1];
};
function valueOf(p, day) {
  const a = (day - p.b) / 365.25 - (p.pos[0] === 'GK' ? 2.5 : 0);
  let v = Math.pow(
    10,
    interp(
      [45, 55, 60, 65, 70, 75, 80, 85, 90, 96],
      [4.3, 5.1, 5.6, 6.08, 6.52, 7, 7.48, 7.9, 8.2, 8.42],
      p.o
    )
  );
  v *= interp(
    [17, 21, 25, 28, 29, 30, 31, 32, 33, 34, 36, 39],
    [1.1, 1.2, 1.15, 1, 0.86, 0.72, 0.55, 0.42, 0.31, 0.2, 0.1, 0.04],
    a
  );
  if (a < 27) v *= 1 + clamp(p.pt - p.o, 0, 22) * interp([16, 20, 24, 27], [0.13, 0.1, 0.06, 0.02], a);
  const left = p.ctr ? p.ctr - day : 0;
  if (!p.loan) v *= left < 200 ? 0.5 : left < 400 ? 0.75 : left < 760 ? 0.94 : 1;
  return Math.max(
    2e4,
    Math.round(v / (v > 1e7 ? 5e5 : v > 1e6 ? 1e5 : 1e4)) * (v > 1e7 ? 5e5 : v > 1e6 ? 1e5 : 1e4)
  );
}
const WLG = {
  ENG1: 1.25,
  ENG2: 0.8,
  ESP1: 0.95,
  ESP2: 0.45,
  ITA1: 0.9,
  ITA2: 0.4,
  GER1: 0.95,
  GER2: 0.5,
  NED1: 0.5,
  NED2: 0.22,
  KSA1: 1.5,
  KSA2: 0.4,
  EUR: 0.6,
  ASI: 0.5,
  FRA1: 0.85,
  FRA2: 0.32,
  POR1: 0.42,
  TUR1: 0.62,
  BEL1: 0.38,
  BRA1: 0.42,
  ARG1: 0.22,
  USA1: 0.55,
  MEX1: 0.5,
  POR2: 0.2,
  TUR2: 0.25,
  BEL2: 0.2,
  BRA2: 0.25,
  ARG2: 0.15,
};
function wageOf(o, lg, age) {
  let w =
    Math.pow(
      10,
      interp(
        [45, 55, 60, 65, 70, 75, 80, 85, 90, 96],
        [2.75, 3.15, 3.5, 3.9, 4.28, 4.62, 4.97, 5.3, 5.6, 5.8],
        o
      )
    ) * (WLG[lg] || 0.7);
  if (age < 20) w *= 0.55;
  else if (age < 22) w *= 0.8;
  return Math.max(400, Math.round(w / 100) * 100);
}
function budgetOf(c) {
  const b = Math.pow(10, interp([60, 65, 70, 75, 80, 84, 88], [5.5, 6, 6.65, 7.2, 7.68, 8, 8.24], c.r));
  return (
    Math.round(
      (b *
        ({
          KSA1: 1.7,
          NED1: 0.6,
          NED2: 0.4,
          ENG1: 1.25,
          ENG2: 1.3,
          POR1: 0.65,
          TUR1: 0.75,
          BEL1: 0.6,
          BRA1: 0.6,
          ARG1: 0.35,
          USA1: 0.6,
          MEX1: 0.6,
          POR2: 0.35,
          TUR2: 0.4,
          BEL2: 0.35,
          BRA2: 0.4,
          ARG2: 0.25,
        }[c.lg] || 0.85)) /
        1e5
    ) * 1e5
  );
}
// ---------- calendar ----------
const winOpen = d => {
  const m = mo(d),
    x = dm(d);
  return !(G && G.wc === d) && (m === 7 || m === 8 || (m === 9 && x <= 1) || m === 1 || (m === 2 && x <= 2));
};
function winName(d) {
  const m = mo(d);
  return m >= 7 && m <= 9 ? 'летнее' : 'зимнее';
}
function W0(y) {
  let d = D(y, 8, 14);
  while (dt(d).getUTCDay() !== 6) d++;
  return d;
}
const MW = (y, k) => W0(y) + k * 7 + 4;
const SKIP = [20, 19, 40, 18, 21, 0, 30, 12, 39, 25, 8, 4, 34, 15];
function lgSlots(R, k) {
  const w = W0(G.y),
    off = LG[k].dow;
  if (G.brk) {
    // the Saturdays of the pauses are free, a long league plays in the middle of some weeks
    const S = [...Array(41).keys()].filter(i => !NTBR.includes(i)),
      no = new Set(SKIP.filter(i => !NTBR.includes(i)).slice(0, Math.max(0, S.length - R)));
    return [
      ...S.filter(i => !no.has(i)).map(i => w + i * 7 + off),
      ...[2, 13, 18, 20, 7, 15, 0, 38, 39].slice(0, Math.max(0, R - S.length)).map(m => MW(G.y, m)),
    ].sort((a, b) => a - b);
  }
  if (R >= 41) {
    const o = [];
    for (let i = 0; i < 41; i++) o.push(w + i * 7 + off);
    [8, 2, 13, 18, 25].slice(0, R - 41).forEach(m => o.push(MW(G.y, m)));
    return o.sort((a, b) => a - b);
  }
  const sk = new Set(SKIP.slice(0, 41 - R)),
    o = [];
  for (let i = 0; i < 41; i++) if (!sk.has(i)) o.push(w + i * 7 + off);
  return o;
}
function addFx(k, r, d, h, a, x) {
  const f = { id: G.fx.length, k, r, d, h, a, s: null, ...x };
  G.fx.push(f);
  if (FXD) {
    (FXD[d] = FXD[d] || []).push(f);
  }
  return f;
}
function idx() {
  FXD = {};
  for (const f of G.fx) (FXD[f.d] = FXD[f.d] || []).push(f);
}
const fxOn = d => FXD[d] || [];
const cFx = c => G.fx.filter(f => f.h === c || f.a === c).sort((a, b) => a.d - b.d || a.id - b.id);
const nextFx = (c, d) => {
  let b = null;
  for (const f of G.fx) if (!f.s && f.d >= d && (f.h === c || f.a === c) && (!b || f.d < b.d)) b = f;
  return b;
};
// friendly matches: single ones (FR) and the summer tournament (PST_0, PST_1…, see season.js)
const isPst = k => typeof k === 'string' && k.startsWith('PST_'),
  isFr = k => k === 'FR' || isPst(k);
function kName(k) {
  if (LG[k]) return LG[k].n;
  if (EUR[k]) return EUR[k].n;
  if (k === 'FR') return 'Товарищеский матч';
  if (k === 'LC_ENG') return 'Кубок лиги';
  const c = k.split('_')[1];
  if (isPst(k)) return PSL[c]?.n || 'Летний турнир';
  return k.startsWith('SC_') ? 'Суперкубок' : CUPN[c] || k;
}
function rName(f) {
  if (LG[f.k]) return f.r + 1 + ' тур';
  if (EUR[f.k] && typeof f.r === 'number') return f.r + 1 + ' тур';
  if (f.k === 'FR' || f.k.startsWith('SC_')) return '';
  return (RN[f.r] || '') + (f.leg ? ', матч ' + f.leg : '');
}
// ---------- season ----------
function rr(ids, R) {
  ids = shuffle(ids);
  const n = ids.length,
    o = [];
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) {
      let a = ids[i === 0 ? 0 : ((r + i - 1) % (n - 1)) + 1],
        b = ids[((r + n - 1 - i - 1 + (n - 1)) % (n - 1)) + 1];
      if (i === 0 ? r % 2 : i % 2) [a, b] = [b, a];
      m.push([a, b]);
    }
    o.push(m);
  }
  return o.concat(o.map(m => m.map(([a, b]) => [b, a])));
}
function makeLeague(k) {
  const ids = G.clubs.filter(c => c.lg === k).map(c => c.i);
  let rs = rr(ids);
  if (rs.length > 46) rs = rs.slice(0, 34);
  const sl = lgSlots(rs.length, k);
  G.tb[k] = {};
  ids.forEach(i => (G.tb[k][i] = [0, 0, 0, 0, 0, 0, 0, '']));
  rs.forEach((m, r) => m.forEach(([h, a]) => addFx(k, r, sl[r], h, a)));
  G.sc[k] = {};
}
function table(k) {
  const t = G.tb[k];
  if (!t) return [];
  return Object.keys(t)
    .map(i => ({
      c: +i,
      p: t[i][0],
      w: t[i][1],
      d: t[i][2],
      l: t[i][3],
      gf: t[i][4],
      ga: t[i][5],
      pts: t[i][6],
      fm: t[i][7],
    }))
    .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || C(b.c).r - C(a.c).r);
}
const LGS = () => Object.keys(LG).filter(k => !G || G.tb[k]),
  EUS = () => Object.keys(EUR).filter(k => G.cp[k]);
const posIn = (k, c) => table(k).findIndex(x => x.c === c) + 1;
const RESV = ['Real Sociedad B', 'Celta Fortuna'];
function cupDay(k, i) {
  const Q = G.brk ? CUPN2 : CUPR,
    s = k === 'LC_ENG' ? Q.LC : k === 'CUP_ENG' ? Q.ENG : Q.X,
    v = s[i];
  return v === 'F' ? W0(G.y) + 41 * 7 : MW(G.y, v);
}
function makeCup(k, cc) {
  const ids = G.clubs
    .filter(c => cc3(c.lg) === cc && !RESV.includes(c.n))
    .sort((a, b) => tierOf(a.lg) - tierOf(b.lg) || b.r - a.r)
    .map(c => c.i);
  const big = ids.length > 32,
    by = Math.max(0, (big ? 64 : 32) - ids.length),
    first = shuffle(ids.slice(by)),
    rn = ['R64', 'R32', 'R16', 'QF', 'SF', 'F'].slice(big ? 0 : 1),
    cup = { k, t: 'cup', alive: ids.slice(0, by), ri: 0, rn, w: null, ru: null };
  if (first.length % 2) cup.alive.push(first.pop());
  G.cp[k] = cup;
  G.sc[k] = {};
  for (let i = 0; i < first.length; i += 2)
    addTie(k, rn[0], cupDay(k, 6 - rn.length), first[i], first[i + 1]);
}
function addTie(k, r, d, a, b) {
  const ta = tierOf(C(a).lg),
    tb = tierOf(C(b).lg);
  if (tb > ta || (tb === ta && chance(0.5))) [a, b] = [b, a];
  addFx(k, r, d, a, b, { ko: 1, n: r === 'F' ? 1 : undefined });
}
function cupAdvance(cup) {
  const r = cup.rn[cup.ri],
    fs = G.fx.filter(f => f.k === cup.k && f.r === r);
  if (!fs.length || fs.some(f => !f.s)) return;
  const w = fs.map(winnerOf);
  if (r === 'F') {
    cup.w = w[0];
    cup.ru = fs[0].h === w[0] ? fs[0].a : fs[0].h;
    onTrophy(cup.k, cup.w);
    cup.ri++;
    return;
  }
  let al = shuffle(cup.alive.concat(w));
  cup.alive = [];
  cup.ri++;
  const nr = cup.rn[cup.ri];
  for (let i = 0; i < al.length; i += 2)
    addTie(cup.k, nr, cupDay(cup.k, cup.ri + 6 - cup.rn.length), al[i], al[i + 1]);
  if (al.includes(G.u.club)) {
    const f = G.fx.filter(f => f.k === cup.k && f.r === nr).find(f => f.h === G.u.club || f.a === G.u.club);
    msg(
      'Жеребьёвка',
      `${kName(cup.k)}: ${RN[nr]}`,
      `Соперник: ${cn(f.h === G.u.club ? f.a : f.h)}. Матч ${fd(f.d)}, ${f.n ? 'на нейтральном поле' : f.h === G.u.club ? 'дома' : 'в гостях'}.`
    );
  }
}
function winnerOf(f) {
  if (f.s[0] !== f.s[1]) return f.s[0] > f.s[1] ? f.h : f.a;
  return f.p[0] > f.p[1] ? f.h : f.a;
}
function makeEuro(k, ids) {
  const n = ids.length,
    ds = EUR[k].mid ? [1, 2, 3] : [1, 2, 3, 5],
    MD = G.brk ? EMD2[k] || EMD2.x : EUR[k].mid || EMID;
  let best = null,
    bs = 1e9;
  const srt = ids.slice().sort((a, b) => C(b).r - C(a).r);
  for (let t = 0; t < 60; t++) {
    const pots = [0, 1, 2, 3].map(p => shuffle(srt.slice((p * n) / 4, ((p + 1) * n) / 4))),
      o = [];
    for (let i = 0; i < n; i++) o.push(pots[i % 4][Math.floor(i / 4)]);
    let cf = 0;
    for (let i = 0; i < n; i++)
      for (const d of ds) {
        const x = C(o[i]),
          y = C(o[(i + d) % n]);
        if (cc3(x.lg) && cc3(x.lg) === cc3(y.lg)) cf++;
      }
    if (cf < bs) {
      bs = cf;
      best = o;
      if (!cf) break;
    }
  }
  const rs = [];
  for (const d of ds) {
    const A = [],
      B = [],
      seen = new Set();
    for (let s = 0; s < n; s++) {
      if (seen.has(s)) continue;
      let i = s,
        t = 0;
      do {
        seen.add(i);
        const j = (i + d) % n;
        (t % 2 ? B : A).push([best[i], best[j]]);
        i = j;
        t++;
      } while (i !== s);
    }
    rs.push(A, B);
  }
  const sh = shuffle(rs),
    off = EUR[k].off;
  G.cp[k] = { k, t: 'eur', teams: ids, ph: 'L', w: null, ru: null };
  G.tb[k] = {};
  ids.forEach(i => (G.tb[k][i] = [0, 0, 0, 0, 0, 0, 0, '']));
  G.sc[k] = {};
  sh.forEach((m, r) => m.forEach(([h, a]) => addFx(k, r, MW(G.y, MD[r]) + off, h, a)));
}
function euroAdvance(e) {
  const off = EUR[e.k].off,
    mk = (r, prs) => {
      prs.forEach(([a, b]) => {
        const f = addFx(e.k, r, MW(G.y, EKO[r][0]) + off, b, a, { leg: 1 });
        addFx(e.k, r, MW(G.y, EKO[r][1]) + off, a, b, { leg: 2, l1: f.id, ko: 1 });
      });
      e.ph = r;
      const p = prs.find(p => p.includes(G.u.club));
      if (p)
        msg(
          'Жеребьёвка',
          `${EUR[e.k].n}: ${RN[r]}`,
          `Соперник: ${cn(p[0] === G.u.club ? p[1] : p[0])}. Первый матч ${fd(MW(G.y, EKO[r][0]) + off)}.`
        );
    };
  if (e.ph === 'L') {
    if (G.fx.some(f => f.k === e.k && !f.s)) return;
    const t = table(e.k).map(x => x.c);
    if (e.k === 'ACL') {
      const p = [];
      for (let i = 0; i < 8; i++) p.push([t[i], t[15 - i]]);
      mk('R16', p);
    } else {
      e.top = t.slice(0, 8);
      const p = [];
      for (let i = 0; i < 8; i++) p.push([t[8 + i], t[23 - i]]);
      mk('PO', p);
    }
    return;
  }
  if (e.ph === 'F') {
    const f = G.fx.find(f => f.k === e.k && f.r === 'F');
    if (f && f.s) {
      e.w = winnerOf(f);
      e.ru = f.h === e.w ? f.a : f.h;
      e.ph = 'X';
      onTrophy(e.k, e.w);
    }
    return;
  }
  if (e.ph === 'X') return;
  const s = G.fx.filter(f => f.k === e.k && f.r === e.ph && f.leg === 2);
  if (!s.length || s.some(f => !f.s)) return;
  const w = s.map(tieWinner);
  if (e.ph === 'PO')
    mk(
      'R16',
      e.top.map((t, i) => [t, w[7 - i]])
    );
  else if (e.ph === 'R16' || e.ph === 'QF') {
    const n = e.ph === 'R16' ? 'QF' : 'SF',
      o = shuffle(w),
      p = [];
    for (let i = 0; i < o.length; i += 2) p.push([o[i], o[i + 1]]);
    mk(n, p);
  } else {
    const d =
      e.k === 'UCL'
        ? W0(G.y) + 42 * 7
        : e.k === 'UEL'
          ? MW(G.y, 40)
          : e.k === 'UECL'
            ? MW(G.y, 39)
            : MW(G.y, 38);
    addFx(e.k, 'F', d, w[0], w[1], { ko: 1, n: 1 });
    e.ph = 'F';
  }
}
function tieWinner(f) {
  const a = G.fx[f.l1],
    h = f.s[0] + a.s[1],
    w = f.s[1] + a.s[0];
  return h > w ? f.h : w > h ? f.a : f.p[0] > f.p[1] ? f.h : f.a;
}
function setupSeason(q) {
  G.brk = 1;
  G.fx = [];
  G.tb = {};
  G.cp = {};
  G.sc = {};
  FXD = {};
  for (const k in LG) makeLeague(k);
  for (const c in CTRY) makeCup('CUP_' + c, c);
  makeCup('LC_ENG', 'ENG');
  for (const k in EUR) makeEuro(k, q[k]);
  for (const c in CTRY) {
    if (!q.SC[c]) continue;
    const [a, b] = q.SC[c];
    G.sc['SC_' + c] = {};
    addFx('SC_' + c, 0, D(G.y, 8, 8), a, b, { ko: 1, n: 1 });
  }
  G.sc.FR = {};
  friendlies();
}
function friendlies() {
  const u = G.u.club;
  if (G.d > D(G.y, 7, 20)) return;
  const o = shuffle(G.clubs.filter(c => c.i !== u && Math.abs(c.r - uc().r) < 9)).slice(0, 3);
  [D(G.y, 7, 15), D(G.y, 7, 23), D(G.y, 7, 31)].forEach((d, i) =>
    addFx('FR', 0, d, i % 2 ? o[i].i : u, i % 2 ? u : o[i].i)
  );
}
function pool(lg, n, ex) {
  return G.clubs
    .filter(c => c.lg === lg && !ex.includes(c.i))
    .map(c => [c.i, c.r + gauss() * 2])
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(x => x[0]);
}
function qualify() {
  // from final tables
  const q = { UCL: [], UEL: [], UECL: [], ACL: [], SC: {} },
    T = {},
    has = c => q.UCL.includes(c) || q.UEL.includes(c) || q.UECL.includes(c);
  for (const k in LG) T[k] = table(k).map(x => x.c);
  const E = Object.keys(EPL).filter(k => T[k].length);
  for (const k of E) q.UCL.push(...T[k].slice(0, EPL[k][0]));
  const eu = c => c != null && !has(c) && EPL[cc3(C(c).lg) + '1'];
  if (eu(G.cp.UCL.w)) q.UCL.push(G.cp.UCL.w);
  if (eu(G.cp.UEL.w) && q.UCL.length < 36) q.UCL.push(G.cp.UEL.w);
  if (G.cp.UECL && eu(G.cp.UECL.w)) q.UEL.push(G.cp.UECL.w);
  for (const k of E) {
    const cw = G.cp['CUP_' + LG[k].c]?.w;
    let n = 0;
    if (cw != null && !has(cw)) {
      q.UEL.push(cw);
      n++;
    }
    for (const c of T[k])
      if (n < EPL[k][1] && !has(c)) {
        q.UEL.push(c);
        n++;
      }
  }
  for (const k of E) {
    let n = 0;
    for (const c of T[k])
      if (n < EPL[k][2] && !has(c)) {
        q.UECL.push(c);
        n++;
      }
  }
  for (const e of ['UCL', 'UEL', 'UECL']) {
    q[e].push(...pool('EUR', Math.max(0, 36 - q[e].length), q.UCL.concat(q.UEL, q.UECL)));
    for (let i = 0; q[e].length < 36 && i < 18; i++)
      for (const k of E) if (q[e].length < 36 && T[k][i] != null && !has(T[k][i])) q[e].push(T[k][i]);
    q[e].length = 36;
  }
  q.ACL = T.KSA1.slice(0, 5);
  q.ACL.push(...pool('ASI', 24 - q.ACL.length, []));
  for (const c in CTRY) {
    const t = T[c + '1'];
    if (!t.length) continue;
    const cw = G.cp['CUP_' + c]?.w;
    q.SC[c] = [t[0], cw !== t[0] && cw != null ? cw : t[1]];
  }
  return q;
}
// ---------- lineups ----------
function fitNow(p) {
  const d = G.d - (p.fd || 0);
  return Math.min(100, p.fit + (d > 0 ? d * (6.5 - (ageOf(p, G.d) > 31 ? 1.2 : 0)) : 0));
}
function setFit(p, v) {
  p.fit = clamp(Math.round(v), 20, 100);
  p.fd = G.d;
}
const avail = p => !(p.inj && p.inj.u > G.d) && !p.ban;
function eff(p, pos) {
  return (
    p.o -
    posPen(p, pos) +
    (p.fm || 0) * 0.7 +
    ((p.mor ?? 65) - 65) / 28 -
    Math.max(0, 92 - fitNow(p)) * 0.16 +
    ((p.shp ?? 70) - 70) / 35 +
    prMod(p)
  );
}
const effB = p =>
  p.o +
  (p.fm || 0) * 0.7 +
  ((p.mor ?? 65) - 65) / 28 -
  Math.max(0, 92 - fitNow(p)) * 0.16 +
  ((p.shp ?? 70) - 70) / 35;
// off: players who had better sit out today, they start only when nobody can replace them
function autoXI(c, form, off) {
  const f = FORM[form],
    av = [];
  for (const id of c.sq) {
    const p = P(id);
    if (avail(p)) av.push(p);
  }
  const n = av.length,
    xi = Array(11).fill(null),
    used = new Set(),
    pi = Array(11).fill(-1),
    us = new Uint8Array(n);
  const cn0 = {};
  for (const p of av) for (const q of p.pos) cn0[q] = (cn0[q] || 0) + 1;
  const B = new Float64Array(n);
  for (let j = 0; j < n; j++) B[j] = effB(av[j]) - (off && off.has(av[j].id) ? 7 : 0);
  const T = {},
    V = f.map(s => {
      const q = s[0];
      if (T[q]) return T[q];
      const t = (T[q] = new Float64Array(n));
      for (let j = 0; j < n; j++) t[j] = B[j] - posPen(av[j], q);
      return t;
    });
  const ord = f.map((s, i) => i).sort((a, b) => (cn0[f[a][0]] || 0) - (cn0[f[b][0]] || 0));
  for (const i of ord) {
    const t = V[i];
    let b = -1,
      bv = -99;
    for (let j = 0; j < n; j++)
      if (!us[j] && t[j] > bv) {
        bv = t[j];
        b = j;
      }
    if (b >= 0) {
      pi[i] = b;
      us[b] = 1;
    }
  }
  // improvement swaps
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 11; i++)
      for (let j = i + 1; j < 11; j++) {
        const a = pi[i],
          b = pi[j];
        if (a < 0 || b < 0) continue;
        if (V[j][a] + V[i][b] > V[i][a] + V[j][b] + 0.01) {
          pi[i] = b;
          pi[j] = a;
        }
      }
  for (let i = 0; i < 11; i++)
    if (pi[i] >= 0) {
      xi[i] = av[pi[i]].id;
      used.add(xi[i]);
    }
  const rest = av.filter(p => !used.has(p.id)).sort((a, b) => b.o - a.o),
    sub = [];
  const gk = rest.find(p => p.pos[0] === 'GK');
  if (gk) sub.push(gk.id);
  for (const g of [1, 2, 3]) {
    let n = g === 1 ? 2 : g === 2 ? 3 : 2;
    for (const p of rest)
      if (n && PG[p.pos[0]] === g && !sub.includes(p.id)) {
        sub.push(p.id);
        n--;
      }
  }
  for (const p of rest) if (sub.length < 9 && !sub.includes(p.id) && p.pos[0] !== 'GK') sub.push(p.id);
  return { f: form, xi, sub: sub.slice(0, 9) };
}
function bestForm(c) {
  let b = '4-3-3',
    bv = -1;
  const cand = ['4-3-3', '4-2-3-1', '4-4-2', '3-4-2-1', '3-5-2', '4-1-4-1'];
  const jit = seeded(c.i * 77 + (G ? G.y : 0));
  for (const f of cand) {
    const l = autoXI(c, f),
      v = avg(l.xi.map((id, i) => (id == null ? 40 : eff(P(id), FORM[f][i][0])))) + jit() * 0.35;
    if (v > bv) {
      bv = v;
      b = f;
    }
  }
  return b;
}
const LWA = { GK: 0, CB: 0.08, RB: 0.28, LB: 0.28, DM: 0.3, CM: 0.6, AM: 0.95, RW: 1, LW: 1, ST: 1.15 },
  LWD = { GK: 1.7, CB: 1.15, RB: 0.8, LB: 0.8, DM: 0.85, CM: 0.5, AM: 0.18, RW: 0.2, LW: 0.2, ST: 0.08 },
  LWM = { GK: 0, CB: 0.3, RB: 0.4, LB: 0.4, DM: 1, CM: 1.1, AM: 0.8, RW: 0.45, LW: 0.45, ST: 0.25 };
function strength(f, xi) {
  let A = 0,
    a = 0,
    Dd = 0,
    d = 0,
    M = 0,
    m = 0;
  xi.forEach((id, i) => {
    const pos = FORM[f][i][0],
      v = id == null ? 35 : eff(P(id), pos);
    A += v * LWA[pos];
    a += LWA[pos];
    Dd += v * LWD[pos];
    d += LWD[pos];
    M += v * LWM[pos];
    m += LWM[pos];
  });
  return { a: A / a, d: Dd / d, m: M / m };
}
// who sits out today: a knock, rest before a big match, a cup match for the second line. The more matches
// a player has behind him, the more often he rests. The answer is the same all day long, so the screen
// before the match and the match itself show one line-up
const RSC = { R64: 0.42, R32: 0.36, R16: 0.26, QF: 0.12, SF: 0.03, F: 0 };
function restOf(c, q = 1) {
  const f = fxOn(G.d).find(x => x.h === c.i || x.a === c.i);
  if (!f) return null;
  let v = LG[f.k]
    ? 0.09
    : EUR[f.k]
      ? typeof f.r === 'number'
        ? 0.08
        : f.r === 'F' || f.r === 'SF'
          ? 0
          : 0.03
      : isFr(f.k)
        ? 0.3
        : (RSC[f.r] ?? 0.1) * (f.k.startsWith('LC_') ? 1.2 : 1);
  if (!v) return null;
  if (LG[f.k])
    for (const d of [-3, -2, 2, 3, 4])
      if (fxOn(G.d + d).some(x => x.h === c.i || x.a === c.i)) {
        v += 0.05;
        break;
      }
  const o = new Set();
  for (const id of c.sq) {
    const p = P(id),
      n = p.s[0],
      a = ageOf(p, G.d),
      w =
        (v +
          (n > 48 ? 0.24 : n > 40 ? 0.13 : n > 32 ? 0.05 : 0) +
          (a > 36 ? 0.38 : a > 33 ? 0.12 : a > 31 ? 0.06 : 0)) *
        (p.pos[0] === 'GK' ? 0.5 : 1) *
        q;
    if (hash('r' + id + '|' + G.d) % 1000 < w * 1000) o.add(id);
  }
  return o;
}
function tacOf(ci) {
  const c = C(ci);
  if (ci === G.u.club) {
    fixTac();
    return G.u.tac;
  }
  if (!c.fm) c.fm = mgForm(c);
  return { ...autoXI(c, c.fm, restOf(c)), mnt: c.mg ? c.mg.m : 3, prs: 2, lin: 2, tmp: 2, wid: 2, pas: 2 };
}
function newTac(c) {
  const f = bestForm(c);
  return {
    ...autoXI(c, f),
    mnt: 3,
    prs: 2,
    lin: 2,
    tmp: 2,
    wid: 2,
    pas: 2,
    cap: null,
    pen: null,
    fk: null,
    cor: null,
  };
}
function fixTac() {
  const t = G.u.tac,
    c = uc(),
    ok = id => id != null && c.sq.includes(id) && avail(P(id));
  const need = [];
  t.xi = t.xi.map((id, i) => {
    if (ok(id)) return id;
    need.push(i);
    return null;
  });
  t.sub = t.sub.filter(ok);
  for (const i of need) {
    const pos = FORM[t.f][i][0],
      o = c.sq
        .map(P)
        .filter(p => avail(p) && !t.xi.includes(p.id))
        .sort((a, b) => eff(b, pos) - eff(a, pos))[0];
    if (o) {
      t.xi[i] = o.id;
      t.sub = t.sub.filter(x => x !== o.id);
    }
  }
  const rest = c.sq
    .map(P)
    .filter(p => avail(p) && !t.xi.includes(p.id) && !t.sub.includes(p.id))
    .sort((a, b) => b.o - a.o);
  if (!t.sub.some(id => P(id).pos[0] === 'GK')) {
    const g = rest.find(p => p.pos[0] === 'GK');
    if (g) {
      if (t.sub.length >= 9) t.sub.pop();
      t.sub.push(g.id);
    }
  }
  for (const p of rest) if (t.sub.length < 9 && !t.sub.includes(p.id) && p.pos[0] !== 'GK') t.sub.push(p.id);
  const on = t.xi.filter(x => x != null).map(P);
  if (!on.length) return;
  const top = (k, fn) => {
    if (t[k] == null || !t.xi.includes(t[k])) return on.slice().sort((a, b) => fn(b) - fn(a))[0].id;
    return t[k];
  };
  t._cap = top('cap', p => p.o + ageOf(p, G.d) * 0.6);
  t._pen = top('pen', p => (p.pos[0] === 'GK' ? 0 : p.at[1]));
  t._fk = top('fk', p => (p.pos[0] === 'GK' ? 0 : p.at[1] + p.at[2]));
  t._cor = top('cor', p => (p.pos[0] === 'GK' ? 0 : p.at[2] + p.at[3]));
}
// ---------- quick simulation ----------
const INJ = [
  ['ушиб', 4, 9],
  ['растяжение мышц бедра', 12, 28],
  ['повреждение голеностопа', 14, 40],
  ['повреждение колена', 25, 70],
  ['травма паха', 14, 35],
  ['сотрясение', 7, 14],
  ['перелом стопы', 50, 95],
  ['разрыв связок колена', 160, 230],
];
function rollInj() {
  const t = wpick(INJ, x => (x[1] < 15 ? 5 : x[1] < 30 ? 3 : x[1] < 100 ? 0.7 : 0.28));
  return { n: t[0], d: ri(t[1], t[2]) };
}
function tacMod(t) {
  const m = t.mnt - 3;
  return {
    a: 1 + m * 0.085 + (t.tmp - 2) * 0.03 + (t.prs - 2) * 0.03 + (t.wid === 2 ? 0 : 0.01),
    d: 1 + m * 0.095 + (t.lin - 2) * 0.035 + (t.prs - 2) * 0.015 - (t.tmp - 2) * 0.01,
  };
}
function quickSim(f) {
  const T = [tacOf(f.h), tacOf(f.a)],
    S = T.map(t => strength(t.f, t.xi)),
    M = T.map(tacMod),
    hb = f.n ? 0 : 1;
  const k = 0.055,
    mid = (S[0].m - S[1].m) * 0.011,
    // the first points of the difference matter most: a giant does not beat an outsider by five every time
    sq = v => 0.8 * Math.tanh(v / 0.8);
  let l0 = 1.31 * Math.exp(sq(k * (S[0].a - S[1].d) + mid) + hb * 0.12) * M[0].a * M[1].d,
    l1 = 1.28 * Math.exp(sq(k * (S[1].a - S[0].d) - mid) - hb * 0.06) * M[1].a * M[0].d;
  l0 = clamp(l0, 0.15, 5.5);
  l1 = clamp(l1, 0.15, 5.5);
  const s = [poisson(l0), poisson(l1)];
  // with four goals in hand a team saves its strength
  while (Math.abs(s[0] - s[1]) > 3 && chance(0.4)) s[s[0] > s[1] ? 0 : 1]--;
  const res = {
    s,
    ev: [],
    xi: T.map(t => t.xi.slice()),
    f: T.map(t => t.f),
    sub: [[], []],
    rat: {},
    st: null,
  };
  finishQuick(f, res, T, [l0, l1]);
  if (f.ko) {
    const L = f.l1 != null ? G.fx[f.l1].s : null,
      ag = () => (L ? [s[0] + L[1], s[1] + L[0]] : s);
    if (ag()[0] === ag()[1]) {
      res.et = 1;
      const e = [poisson(l0 * 0.3), poisson(l1 * 0.3)];
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < e[i]; j++) {
          goalEv(res, T, i, ri(91, 120));
          s[i]++;
        }
      if (ag()[0] === ag()[1]) res.p = pens(S);
    }
  }
  return res;
}
function pens(S) {
  let a = 0,
    b = 0,
    n = 0;
  const p = S ? clamp(0.76 + (S[0].a - S[1].d) * 0.004, 0.6, 0.88) : 0.76,
    q = S ? clamp(0.76 + (S[1].a - S[0].d) * 0.004, 0.6, 0.88) : 0.76;
  for (let i = 0; i < 5; i++) {
    if (a > b + 5 - i || b > a + 5 - i) break;
    a += chance(p);
    if (a > b + 5 - i || b > a + 4 - i) break;
    b += chance(q);
  }
  while (a === b && n++ < 30) {
    a += chance(p);
    b += chance(q);
  }
  if (a === b) a++;
  return [a, b];
}
// shares of the positions in goals and passes. Substitutes score too: from the minute they are on the pitch
const GW = { GK: 0.001, CB: 0.75, RB: 0.5, LB: 0.5, DM: 0.6, CM: 1.05, AM: 1.75, RW: 1.7, LW: 1.7, ST: 3.2 },
  ASW = { GK: 0.05, CB: 0.35, RB: 1.15, LB: 1.15, DM: 0.8, CM: 1.5, AM: 2.2, RW: 2, LW: 2, ST: 1.2 };
function goalEv(res, T, i, m) {
  const t = T[i],
    on = t.xi
      .map((id, j) => {
        const s = res.sub[i].find(x => x.out === id && x.m <= m);
        return { id: s ? s.in : id, pos: FORM[t.f][j][0] };
      })
      .filter(x => x.id != null && !res.off?.has(x.id));
  const sc = wpick(on, x => GW[x.pos] * Math.pow(P(x.id).at[1] / 65, 2.1) * (x.pos === 'GK' ? 0.01 : 1));
  let a = null;
  if (chance(0.74))
    a = wpick(
      on.filter(x => x.id !== sc.id),
      x => ASW[x.pos] * Math.pow(P(x.id).at[2] / 65, 1.5)
    ).id;
  const e = { m, t: 'g', i, p: sc.id, a };
  if (chance(0.09)) {
    e.pen = 1;
    e.a = null;
    if (t._pen != null && on.some(x => x.id === t._pen)) e.p = t._pen;
  }
  res.ev.push(e);
  return e;
}
function finishQuick(f, res, T, L) {
  res.off = new Set();
  for (let i = 0; i < 2; i++) {
    const t = T[i],
      n = ri(4, 5),
      outs = shuffle(t.xi.map((id, j) => [id, j]).filter(x => x[0] != null && x[1] > 0))
        // the tired ones first, forwards more often than the back line
        .map(([id, j]) => [id, j, fitNow(P(id)) + [0, 9, 0, -5][PG[FORM[t.f][j][0]]] + gauss() * 9])
        .sort((a, b) => a[2] - b[2])
        .slice(0, n);
    for (const [o, j] of outs) {
      const pos = FORM[t.f][j][0],
        cand = t.sub
          .filter(id => P(id).pos[0] !== 'GK' && !res.sub[i].some(s => s.in === id))
          .sort((a, b) => eff(P(b), pos) - eff(P(a), pos))[0];
      if (cand != null && posPen(P(cand), pos) < 12) res.sub[i].push({ in: cand, out: o, m: ri(56, 85) });
    }
  }
  for (let i = 0; i < 2; i++) for (let j = 0; j < res.s[i]; j++) goalEv(res, T, i, ri(2, 92));
  for (let i = 0; i < 2; i++) {
    const y = poisson(1.9);
    const on = T[i].xi.filter(x => x != null);
    for (let j = 0; j < y; j++) {
      const p = wpick(on, id =>
        P(id).pos[0] === 'GK' ? 0.2 : PG[P(id).pos[0]] === 1 ? 1.4 : PG[P(id).pos[0]] === 2 ? 1.3 : 0.7
      );
      if (!res.ev.some(e => e.p === p && (e.t === 'y' || e.t === 'r')))
        res.ev.push({ m: ri(10, 90), t: 'y', i, p });
    }
    if (chance(0.045)) res.ev.push({ m: ri(30, 90), t: 'r', i, p: pick(on) });
    if (chance(0.075)) {
      const p = pick(on);
      res.ev.push({ m: ri(5, 88), t: 'i', i, p, inj: rollInj() });
    }
  }
  res.ev.sort((a, b) => a.m - b.m);
  const sh = L.map(l => Math.round(5 + l * 4.6 + gauss() * 2)),
    pos = clamp(50 + (L[0] - L[1]) * 5 + gauss() * 4, 28, 72);
  res.st = {
    sh: sh.map((x, i) => Math.max(x, res.s[i] + 1)),
    so: sh.map((x, i) => Math.max(res.s[i], Math.round(x * rf(0.28, 0.42)))),
    pos: [Math.round(pos), 100 - Math.round(pos)],
    xg: L.map(l => +(l * rf(0.75, 1.25)).toFixed(2)),
    co: [ri(2, 9), ri(2, 9)],
    fo: [ri(7, 16), ri(7, 16)],
    pa: [Math.round(pos * 9.4), Math.round((100 - pos) * 9.4)],
  };
  rate(res);
}
function rate(res) {
  for (let i = 0; i < 2; i++) {
    const gd = res.s[i] - res.s[1 - i],
      ids = res.xi[i].concat(res.sub[i].map(s => s.in));
    res.xi[i].forEach((id, j) => {
      if (id == null) return;
      res.rat[id] =
        6.45 +
        clamp(gd, -3, 3) * 0.22 +
        gauss() * 0.42 +
        (P(id).o - C(P(id).c).r) * 0.02 +
        (res.s[1 - i] === 0 && PG[P(id).pos[0]] < 2 ? 0.45 : 0);
    });
    res.sub[i].forEach(s => (res.rat[s.in] = 6.3 + clamp(gd, -3, 3) * 0.12 + gauss() * 0.3));
  }
  for (const e of res.ev) {
    if (e.t === 'g') {
      if (res.rat[e.p] != null) res.rat[e.p] += 1.05;
      if (e.a != null && res.rat[e.a] != null) res.rat[e.a] += 0.65;
    }
    if (e.t === 'y' && res.rat[e.p]) res.rat[e.p] -= 0.2;
    if (e.t === 'r' && res.rat[e.p]) res.rat[e.p] -= 1.4;
  }
  for (const k in res.rat) res.rat[k] = Math.round(clamp(res.rat[k], 3.8, 10) * 10) / 10;
}
// ---------- applying results ----------
function applyResult(f, res) {
  f.s = [res.s[0], res.s[1]];
  if (res.p) f.p = res.p;
  if (res.et) f.et = 1;
  const fr = isFr(f.k),
    u = G.u.club;
  if (G.tb[f.k] && typeof f.r === 'number') {
    const t = G.tb[f.k];
    [
      [f.h, 0],
      [f.a, 1],
    ].forEach(([c, i]) => {
      const x = t[c],
        a = res.s[i],
        b = res.s[1 - i];
      x[0]++;
      x[4] += a;
      x[5] += b;
      if (a > b) {
        x[1]++;
        x[6] += 3;
      } else if (a === b) {
        x[2]++;
        x[6]++;
      } else x[3]++;
      x[7] = (x[7] + (a > b ? 'W' : a === b ? 'D' : 'L')).slice(-5);
    });
  }
  const sc = (G.sc[f.k] = G.sc[f.k] || {});
  if (!fr && !MUTE) towAdd(f, res);
  [f.h, f.a].forEach((ci, i) => {
    const c = C(ci);
    for (const id of c.sq) {
      const p = P(id);
      if (p.ban && !fr) p.ban--;
    }
    const mins = {};
    res.xi[i].forEach(id => {
      if (id != null) mins[id] = 90;
    });
    res.sub[i].forEach(s => {
      mins[s.out] = Math.min(mins[s.out] ?? 90, s.m);
      mins[s.in] = Math.max(5, 90 - s.m);
    });
    for (const id in mins) {
      const p = P(+id);
      if (!p) continue;
      const m = mins[id],
        r = res.rat[id] || 6.3,
        st = p.s;
      st[0]++;
      st[6] += r;
      st[8] += m;
      const q = (sc[id] = sc[id] || [0, 0, 0, 0]);
      q[2]++;
      q[3] += r;
      if (res.s[1 - i] === 0 && PG[p.pos[0]] < 2 && m >= 60 && !fr) st[3]++;
      setFit(
        p,
        fitNow(p) - (m / 90) * (28 - (p.pos[0] === 'GK' ? 18 : 0) - (p.at[5] - 60) * 0.12) - (res.et ? 5 : 0)
      );
      p.shp = clamp((p.shp ?? 70) + (m / 90) * 14, 0, 100);
      p.fm = clamp((p.fm || 0) * 0.6 + (r - 6.7) * 1.1, -3, 3);
    }
    if (ci !== u) {
      const d = res.s[i] - res.s[1 - i];
      for (const id in mins) {
        const p = P(+id);
        if (p)
          p.mor = clamp((p.mor ?? 65) + (d > 0 ? 2 : d < 0 ? -2 : 0) + (65 - (p.mor ?? 65)) * 0.05, 20, 95);
      }
    }
  });
  for (const e of res.ev) {
    const p = P(e.p);
    if (!p) continue;
    if (e.t === 'g' && !e.og) {
      p.s[1]++;
      (sc[e.p] = sc[e.p] || [0, 0, 0, 0])[0]++;
      if (e.a != null && P(e.a)) {
        P(e.a).s[2]++;
        (sc[e.a] = sc[e.a] || [0, 0, 0, 0])[1]++;
      }
    } else if (e.t === 'y' && !fr) {
      p.s[4]++;
      if (p.s[4] % 5 === 0) {
        p.ban = (p.ban || 0) + 1;
        if (p.c === u)
          msg('Дисквалификация', `${pn(p)} пропустит матч`, `Перебор жёлтых карточек: ${p.s[4]} за сезон.`);
      }
    } else if (e.t === 'r' && !fr) {
      p.s[5]++;
      const n = wpick([1, 2, 3], x => [6, 3, 1][x - 1]);
      p.ban = (p.ban || 0) + n;
      if (p.c === u)
        msg('Дисквалификация', `${pn(p)} удалён`, `Пропустит ${n} ${plural(n, 'матч', 'матча', 'матчей')}.`);
    } else if (e.t === 'i') {
      p.inj = { n: e.inj.n, u: G.d + e.inj.d };
      if (p.c === u)
        msg('Врач команды', `Травма: ${pn(p)}`, `Диагноз: ${e.inj.n}. Вернётся примерно ${fd(p.inj.u)}.`);
    }
  }
  if (f.h === u || f.a === u) {
    // three goals of our player: the news card remembers him
    const g3 = {};
    for (const e of res.ev)
      if (e.t === 'g' && !e.og && P(e.p) && P(e.p).c === u && (g3[e.p] = (g3[e.p] || 0) + 1) > 2) f.h3 = e.p;
    f.det = { ev: res.ev, st: res.st, rat: res.rat, xi: res.xi, sub: res.sub, f: res.f };
    if (!fr) afterUser(f, res);
  } else if ((EUR[f.k] || f.k.startsWith('SC_') || f.r === 'F') && f.s)
    f.det = { ev: res.ev.filter(e => e.t === 'g') };
}
// ---------- creation ----------
function buildNames() {
  NP = {};
  for (const p of DB.players) {
    const n = p[1],
      a = n.split(' ');
    if (a.length < 2) continue;
    const x = (NP[p[3]] = NP[p[3]] || { f: [], l: [] });
    x.f.push(a[0]);
    x.l.push(a.slice(1).join(' '));
  }
}
function rndName(nat) {
  let x = NP[nat];
  if (!x || x.f.length < 8) x = NP.ENG;
  return pick(x.f) + ' ' + pick(x.l);
}
function mkPlayer(o) {
  const p = {
    id: G.pl.length,
    n: o.n,
    ru: o.ru || '',
    nat: o.nat,
    b: o.b,
    pos: o.pos,
    o: o.o,
    of: o.o,
    pt: Math.max(o.o, o.pt),
    ht: o.ht || ri(172, 192),
    ft: o.ft || (o.pos[0][0] === 'L' ? 'L' : 'R'),
    no: o.no || 0,
    c: o.c,
    ctr: o.ctr,
    w: 0,
    at: o.at || mkAttrs(o.o, o.pos[0], hash(o.n) + (o.gen ? ri(0, 1e6) : 0), ageOf({ b: o.b }, G.d)),
    mor: ri(60, 75),
    fit: 100,
    fd: 0,
    shp: ri(50, 65),
    fm: 0,
    s: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    h: [],
  };
  if (o.gen) p.gen = 1;
  G.pl.push(p);
  if (o.c != null) {
    p.w = wageOf(p.o, C(o.c).lg, ageOf(p, G.d));
    C(o.c).sq.push(p.id);
  }
  return p;
}
function genYouth(ci, age, bonus) {
  const c = C(ci),
    cc = LG[c.lg] ? LG[c.lg].c : null,
    dbn = c.dn || cc || 'ENG',
    nat = chance(0.78)
      ? dbn
      : pick([
          'BRA',
          'ARG',
          'FRA',
          'ESP',
          'NGA',
          'SEN',
          'POR',
          'SRB',
          'CRO',
          'DEN',
          'SWE',
          'GHA',
          'MAR',
          'BEL',
          'JPN',
          'USA',
          'CIV',
          'COL',
        ]);
  const pos = wpick(
    POS,
    x => ({ GK: 1, CB: 2.2, RB: 1, LB: 1, DM: 1, CM: 1.8, AM: 1, RW: 1.1, LW: 1.1, ST: 1.7 })[x]
  );
  const o = Math.round(clamp(c.r - 23 + (age - 15) * 2.6 + gauss() * 3 + (bonus || 0), 44, 76)),
    pt = Math.round(clamp(c.r - 3 + gauss() * 6 + (bonus || 0) * 1.4, o + 3, 95));
  const ps = [pos];
  const alt = Object.entries(SIM[pos] || {})
    .filter(x => x[1] <= 5)
    .map(x => x[0]);
  if (alt.length && chance(0.5)) ps.push(pick(alt));
  return {
    n: rndName(nat),
    nat,
    b: G.d - Math.round((age + rnd()) * 365.25),
    pos: ps,
    o,
    pt,
    gen: 1,
    ctr: D(G.y + ri(2, 4), 6, 30),
  };
}
function fillClub(c) {
  while (c.sq.length < 23 || c.sq.filter(i => P(i).pos[0] === 'GK').length < 2) {
    const y = genYouth(c.i, ri(18, 27)),
      need = c.sq.filter(i => P(i).pos[0] === 'GK').length < 2;
    if (need) y.pos = ['GK'];
    else {
      const cnt = [0, 8, 8, 6].map((n, g) => n - c.sq.filter(i => PG[P(i).pos[0]] === g).length),
        g = [1, 2, 3].sort((a, b) => cnt[b] - cnt[a])[0];
      if (PG[y.pos[0]] !== g)
        y.pos = [
          pick(
            [['CB'], ['CB'], ['RB'], ['LB']]
              .concat([])
              .map(x => x[0])
              .filter(() => g === 1)
              .concat(g === 2 ? ['DM', 'CM', 'CM', 'AM'] : g === 3 ? ['RW', 'LW', 'ST', 'ST'] : [])
          ),
        ];
    }
    y.o = Math.round(clamp(c.r - 4 + gauss() * 3.2, 45, 80));
    y.pt = Math.max(y.o, Math.round(y.o + Math.max(0, 24 - ageOf({ b: y.b }, G.d)) * rf(0.4, 1.6)));
    y.c = c.i;
    mkPlayer(y);
  }
  c.tb = budgetOf(c);
  c.bal = c.tb * 1.6;
}
function newGame(opt) {
  RS = (Date.now() ^ hash(opt.name)) >>> 0;
  const cd = customDB();
  G = {
    v: 1,
    dbv: 3,
    y: 2026,
    d: D(2026, 7, 1),
    clubs: [],
    pl: [],
    fx: [],
    tb: {},
    cp: {},
    sc: {},
    inbox: [],
    tlog: [],
    offers: [],
    short: [],
    fa: [],
    hist: [],
    mid: 0,
    u: {
      nm: opt.name,
      nat: opt.nat,
      club: opt.club,
      rep: 0,
      conf: 60,
      fans: 60,
      goals: [],
      troph: [],
      hist: [],
      m: [0, 0, 0, 0, 0],
      train: 1,
      foc: {},
      acad: [],
      scouts: [],
      diff: opt.diff,
      led: [],
      tac: null,
      opts: opt,
    },
  };
  buildNames();
  DB.clubs.forEach((x, i) => {
    const e = cd.c[x[0]] || {};
    G.clubs.push({
      i,
      n: e.n || x[0],
      ru: e.ru ?? (e.n ? '' : x[1]),
      ab: e.ab || x[2],
      c1: e.c1 || x[3],
      c2: e.c2 || x[4],
      pat: e.pat || x[5],
      r: e.r || x[6],
      r0: e.r || x[6],
      lg: x[7],
      st: e.st || x[8],
      cap: e.cap || x[9],
      dn: x[10],
      sq: [],
      tb: 0,
      bal: 0,
      k0: x[0],
    });
  });
  for (const x of DB.players) {
    const e = cd.p[x[15] || x[1]] || {};
    if (e.del) continue;
    const ci = x[0],
      pr = hash(x[15] || x[1]);
    const p = mkPlayer({
      n: e.n || x[1],
      ru: e.n ? '' : x[2],
      nat: e.nat || x[3],
      b: e.b || D(x[4], 1, 1) + x[5],
      pos: (e.pos || x[6]).split(','),
      o: e.o || x[7],
      pt: e.pt || x[8],
      ht: x[9],
      no: x[10],
      c: ci,
      ctr: D(2027 + [0, 1, 1, 2, 2, 3, 3, 4][pr % 8], 6, 30),
      ft: x[12] || undefined,
      at: e.at || (x[14] ? x[14].slice() : undefined),
    });
    p.k = x[15] || x[1];
    p.e = (x[17] || 0) | (x[12] ? 0 : 16);
    if (e.b) p.e &= ~3;
    if (x[11] >= 0 && x[11] !== ci) p.loan = { f: x[11], u: D(2027, 6, 30) };
    if (x[13]) C(ci).cap0 = p.id;
  }
  for (const c of G.clubs) fillClub(c);
  const u = uc();
  if (opt.diff === 0) u.tb = Math.round(u.tb * 1.8);
  if (opt.boost) u.tb += opt.boost;
  G.u.rep = clamp(u.r - 6, 45, 82);
  G.u.tac = newTac(u);
  if (u.cap0 != null) G.u.tac.cap = u.cap0;
  const by = n => {
    const c = G.clubs.find(c => c.k0 === n);
    if (!c) throw Error('club ' + n);
    return c.i;
  };
  const q = {
    UCL: S1UCL.map(by),
    UEL: S1UEL.map(by),
    UECL: S1UECL.map(by),
    ACL: ['Al-Ahli', 'Al-Ittihad', 'Al-Nassr', 'Al-Hilal', 'Al-Qadsiah'].map(by),
    SC: {},
  };
  q.ACL.push(...pool('ASI', 19, []));
  for (const c in CTRY) {
    const l = G.clubs.filter(x => x.lg === c + '1').sort((a, b) => b.r - a.r);
    q.SC[c] = [l[0].i, l[1].i];
  }
  setupSeason(q);
  boardGoals();
  buildAcad();
  mgInit();
  awSnap();
  welcome();
  return G;
}
