'use strict';
// ---------- a career started before version 3.0 gets the new leagues, clubs and players ----------
let MUTE = 0;
function leaguesToCareer() {
  if (!G || (G.dbv || 0) >= 3) return 0;
  const cd = customDB(),
    by = {};
  G.clubs.forEach(c => (by[c.k0] = c));
  const nw = new Set(),
    ix = [];
  DB.clubs.forEach((x, i) => {
    let c = by[x[0]];
    if (c) {
      const a = cc3(c.lg),
        b = cc3(x[7]);
      if (!a && b) c.lg = x[7];
      ix[i] = c.i;
      return;
    }
    const e = cd.c[x[0]] || {};
    c = {
      i: G.clubs.length,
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
    };
    G.clubs.push(c);
    ix[i] = c.i;
    nw.add(c.i);
  });
  // people who already play somewhere in this career stay where they are
  const have = new Set();
  for (const p of G.pl) if (p && p.k) have.add(p.k + '|' + p.b);
  const yrs = Math.max(0, G.y - 2026);
  for (const x of DB.players) {
    const ci = ix[x[0]];
    if (!nw.has(ci)) continue;
    const k = x[15] || x[1],
      e = cd.p[k] || {},
      b = e.b || D(x[4], 1, 1) + x[5];
    if (e.del || have.has(k + '|' + b)) continue;
    let o = e.o || x[7],
      pt = Math.max(o, e.pt || x[8]);
    for (let j = 0; j < yrs; j++) {
      const a = (D(2026 + j, 7, 1) - b) / 365.25;
      if (a < 27) o += (pt - o) * 0.28;
      else if (a > 31) o -= 1 + (a - 31) * 0.35;
    }
    o = Math.round(o);
    if (yrs && ((G.d - b) / 365.25 > 37 || o < 46)) continue;
    const p = mkPlayer({
      n: e.n || x[1],
      ru: e.n ? '' : x[2],
      nat: e.nat || x[3],
      b,
      pos: (e.pos || x[6]).split(','),
      o,
      pt: Math.max(o, pt),
      ht: x[9],
      no: x[10],
      c: ci,
      ctr: D(G.y + 1 + [0, 1, 1, 2, 2, 3, 3, 4][hash(k) % 8], 6, 30),
      ft: x[12] || undefined,
      at: (!yrs && (e.at || (x[14] ? x[14].slice() : 0))) || undefined,
    });
    p.k = k;
    p.e = (x[17] || 0) | (x[12] ? 0 : 16);
    if (x[11] >= 0 && ix[x[11]] !== ci) p.loan = { f: ix[x[11]], u: D(G.y + 1, 6, 30) };
  }
  for (const i of nw) fillClub(G.clubs[i]);
  // seasons of the new leagues are played up to today, so tables are complete at once
  const now = G.d,
    n0 = G.fx.length,
    new_ = [];
  MUTE = 1;
  try {
    for (const k in LG)
      if (!G.tb[k]) {
        makeLeague(k);
        new_.push(k);
      }
    for (const c in CTRY)
      if (!G.cp['CUP_' + c]) {
        makeCup('CUP_' + c, c);
        new_.push('CUP_' + c);
      }
    if (!G.cp.UECL) {
      const bz = new Set(G.cp.UCL.teams.concat(G.cp.UEL.teams)),
        l = G.clubs
          .filter(c => c.i !== G.u.club && !bz.has(c.i) && (c.lg === 'EUR' || EPL[c.lg]))
          .sort((a, b) => b.r - a.r),
        q = [];
      const cnt = {};
      for (const c of l) {
        const z = cc3(c.lg) || 'EUR';
        if ((cnt[z] || 0) < (z === 'EUR' ? 22 : 2) && q.length < 36) {
          cnt[z] = (cnt[z] || 0) + 1;
          q.push(c.i);
        }
      }
      for (const c of l) if (q.length < 36 && !q.includes(c.i)) q.push(c.i);
      if (q.length === 36) {
        makeEuro('UECL', q);
        new_.push('UECL');
      }
    }
    idx();
    const set = new Set(new_);
    for (let d = D(G.y, 7, 1); d < now; d++) {
      const f = fxOn(d).filter(f => f.id >= n0 && !f.s && set.has(f.k));
      if (!f.length) continue;
      G.d = d;
      for (const z of f) applyResult(z, quickSim(z));
      for (const k of new_) {
        const c = G.cp[k];
        if (c && f.some(z => z.k === k)) c.t === 'cup' ? cupAdvance(c) : euroAdvance(c);
      }
    }
  } finally {
    G.d = now;
    MUTE = 0;
  }
  G.dbv = 3;
  msg(
    'Новости',
    'В карьере появились новые лиги',
    `Добавлены ${nw.size} ${plural(nw.size, 'клуб', 'клуба', 'клубов')}: Франция, Португалия, Турция, Бельгия, Бразилия, Аргентина, США, Мексика. Стартовала и Лига конференций.`
  );
  return nw.size;
}
// photos stored under a plain name when a namesake has joined the base
async function movePhotos(L) {
  const mv = new Map(DB.od || []);
  if (!mv.size) return;
  const has = new Set(L.map(x => x.k));
  for (const x of L) {
    const n = mv.get(x.k);
    if (!n || has.has(n)) continue;
    const o = x.k;
    x.k = n;
    await DBX.set('ph:' + n, { k: n, d: x.d });
    await DBX.del('ph:' + o);
  }
}
