'use strict';
// ---------- the Golden Ball: points of the season, nominees, winner, evening ----------
// G.gold = [{ y, d, o, w, top3, l30, gk, u21, mg }], newest first. Names and clubs are kept as text:
// players leave the game, the history stays. o: the evening is over and the name is known
const GAF = {
    ENG1: 1,
    ESP1: 0.98,
    ITA1: 0.95,
    GER1: 0.94,
    FRA1: 0.8,
    POR1: 0.74,
    NED1: 0.72,
    BRA1: 0.7,
    TUR1: 0.64,
    BEL1: 0.62,
    ARG1: 0.62,
    KSA1: 0.58,
    MEX1: 0.54,
    USA1: 0.52,
    UCL: 1.35,
    UEL: 0.95,
    UECL: 0.75,
    ACL: 0.55,
  },
  // how strong the opponents of a tournament are
  gaF = k => GAF[k] || (LG[k] ? 0.4 : k.includes('_') ? (GAF[k.split('_')[1] + '1'] || 0.5) * 0.8 : 0.5),
  // weight of a trophy
  gaT = k =>
    ({ UCL: 11, UEL: 4, UECL: 2, ACL: 2 })[k] ||
    (LG[k]
      ? 7 * Math.pow(gaF(k), 1.4)
      : k.startsWith('CUP_')
        ? 2.6 * gaF(k)
        : k.startsWith('LC_')
          ? 1.1
          : 0.5 * gaF(k)),
  // a goal and a pass, usual mark, value of matches without conceding: keeper, defence, middle, attack
  GAP = [
    [5, 2.6, 6.78, 14],
    [1.9, 1.2, 6.86, 6.5],
    [1.25, 0.95, 6.86, 0],
    [1, 0.7, 6.98, 0],
  ];
// who took what this season: the champions and the winners of the cups
function gaWon() {
  const W = {};
  for (const k in LG) {
    const t = table(k);
    if (t.length && t[0].p > 9) W[k] = t[0].c;
  }
  for (const k in G.cp) if (G.cp[k].w != null) W[k] = G.cp[k].w;
  return W;
}
// goals and passes in decisive matches of European cups and in finals
function gaBig() {
  const B = {};
  for (const f of G.fx) {
    if (!f.s || !f.det || !f.ko || isFr(f.k)) continue;
    const e = EUR[f.k],
      w = e
        ? ({ R16: 0.35, QF: 0.8, SF: 1.3, F: 2.4 }[f.r] || 0) * (gaF(f.k) / 1.35)
        : f.r === 'F'
          ? 0.9 * gaF(f.k)
          : 0;
    if (!w) continue;
    for (const v of f.det.ev)
      if (v.t === 'g' && !v.og) {
        B[v.p] = (B[v.p] || 0) + w;
        if (v.a != null) B[v.a] = (B[v.a] || 0) + w * 0.5;
      }
    // the back line of a team that let nothing in
    for (const [c, s] of [
      [f.h, f.s[1]],
      [f.a, f.s[0]],
    ])
      if (!s) (B.z = B.z || {})[c] = (B.z[c] || 0) + w;
  }
  return B;
}
function gaPoints(p, W, B, y) {
  const q = PG[p.pos[0]],
    [gw, aw, nm, cw] = GAP[q],
    c = p.c;
  let at = 0,
    rs = 0,
    rn = 0,
    fs = 0,
    n = 0;
  const tr = [];
  for (const k in G.sc) {
    const s = !isFr(k) && G.sc[k][p.id];
    if (!s || !s[2]) continue;
    const f = gaF(k);
    at += f * (s[0] * gw + s[1] * aw);
    rs += s[3];
    rn += s[2];
    fs += f * s[2];
    n += s[2];
    // a trophy counts for those who played for it
    if (W[k] === c && (s[2] >= 4 || !LG[k])) tr.push(k);
  }
  if (n < 20) return null;
  const f = fs / n,
    a = 38 * (1 - Math.exp(-at / 52)),
    r = clamp((rs / rn - nm) * 13, -4, 12) * f,
    // matches without a goal against: a usual share brings little, a rare one a lot
    cs = cw * f * f * clamp((p.s[3] / Math.max(n, 34) - 0.26) / 0.34, 0, 1.25),
    o = clamp((p.o - 84) * 1.3, -7, 10),
    // trophies help, but they do not beat fifty goals
    t = 12 * (1 - Math.exp(-sum(tr, gaT) / 14)),
    b = Math.min(5, (B[p.id] || 0) + (q < 2 && n > 34 && B.z ? (B.z[c] || 0) * (q ? 0.45 : 1) : 0)),
    // few minutes in the season spoil the impression
    m = clamp((p.s[8] || n * 80) / 2900, 0.55, 1),
    // the jury does not think in numbers only; the same people do not win for ever
    j = (hash(pkey(p) + '|' + y) % 1000) / 200 - 2.5,
    w = sum(G.gold || [], e =>
      e.o && e.w && e.w.k === pkey(p) ? (y - e.y === 1 ? 4 : y - e.y === 2 ? 2 : 0) : 0
    );
  return { p, tr, s: (a + r + cs) * m + o + t + b + j - w, z: [a, r, cs, o, t, b, j, -w] };
}
// votes for people of one club are split between them, so a strong team does not take the whole top
function gaVote(L) {
  L.sort((a, b) => b.s - a.s);
  const n = {},
    q = L.slice(0, 80),
    o = [];
  while (q.length) {
    let b = 0,
      bv = -99;
    for (let i = 0; i < q.length; i++) {
      const v = q[i].s - Math.min(12, (n[q[i].p.c] || 0) * 4);
      if (v > bv) {
        bv = v;
        b = i;
      }
    }
    const x = q.splice(b, 1)[0];
    n[x.p.c] = (n[x.p.c] || 0) + 1;
    x.s = bv;
    o.push(x);
  }
  return o;
}
function gaRec(x) {
  const p = x.p,
    s = p.s;
  return {
    i: p.id,
    k: pkey(p),
    n: p.n,
    ru: p.ru || '',
    ps: p.pos[0],
    nat: p.nat,
    ag: ageOf(p, G.d),
    ov: p.o,
    c: C(p.c).n,
    cr: C(p.c).ru || '',
    ci: p.c,
    m: s[0],
    g: s[1],
    a: s[2],
    cs: s[3],
    r: +(s[6] / s[0]).toFixed(2),
    t: x.tr.sort((a, b) => gaT(b) - gaT(a)),
    s: +x.s.toFixed(1),
  };
}
// the coach of the year: trophies and a place above the strength of the squad
function gaCoach(W) {
  let b = null,
    bv = -9;
  const T = {};
  for (const k in W) (T[W[k]] = T[W[k]] || []).push(k);
  for (const k in LG) {
    if (LG[k].t !== 1) continue;
    const t = table(k),
      st = t.map(x => x.c).sort((x, y) => C(y).r - C(x).r);
    t.forEach((x, i) => {
      const c = C(x.c),
        n = mgN(c);
      if (!n || !x.p) return;
      const up = st.indexOf(x.c) - i,
        v =
          sum(T[x.c] || [], gaT) +
          clamp(up, -4, 9) * 0.9 * gaF(k) +
          (x.pts / x.p) * 3 * gaF(k) +
          (hash(n + G.y) % 100) / 60;
      if (v > bv) {
        bv = v;
        b = {
          n,
          c: c.n,
          cr: c.ru || '',
          ci: c.i,
          me: c.i === G.u.club ? 1 : 0,
          pl: i + 1,
          lg: k,
          t: (T[x.c] || []).sort((x, y) => gaT(y) - gaT(x)),
        };
      }
    });
  }
  return b;
}
const gaNow = () => (G.gold || []).find(e => e.y === G.y);
// counted once a season, when the last final is over and the numbers of the season are still here
function gaCalc() {
  let e = gaNow();
  if (e) return e;
  const W = gaWon(),
    B = gaBig();
  let L = [];
  for (const p of G.pl) {
    if (!p || p.c == null || p.s[0] < 20 || !LG[C(p.c).lg]) continue;
    if (p.o < 66) continue;
    const x = gaPoints(p, W, B, G.y);
    if (x) L.push(x);
  }
  if (L.length < 30) return null;
  L = gaVote(L);
  const l30 = L.slice(0, 30).map(gaRec),
    gk = L.find(x => x.p.pos[0] === 'GK'),
    yg = L.find(x => (G.d - x.p.b) / 365.25 < 21);
  e = {
    y: G.y,
    d: G.d,
    o: 0,
    w: l30[0],
    top3: l30.slice(0, 3),
    l30,
    gk: gk ? gaRec(gk) : null,
    u21: yg ? gaRec(yg) : null,
    mg: gaCoach(W),
  };
  gaCalc.L = L;
  (G.gold = G.gold || []).unshift(e);
  if (G.gold.length > 40) G.gold.length = 40;
  return e;
}
// ---------- letters, consequences, the day of the evening ----------
const gaY = y => `${y}/${String((y + 1) % 100).padStart(2, '0')}`,
  gaN = r => (SET.cyr && r.ru ? r.ru : r.n),
  gaC = r => (SET.cyr && r.cr ? r.cr : r.c),
  gaOf = y => (G && (G.gold || []).find(e => e.y === y)) || null,
  // the player of a record while he is still in the game
  gaP = r => {
    const p = G && P(r.i);
    return p && pkey(p) === r.k
      ? p
      : { id: -1, n: r.n, ru: r.ru, k: r.k, pos: [r.ps], nat: r.nat, b: 0, c: null };
  },
  gaR = v => v.toFixed(2).replace('.', ','),
  gaMine = r => G && r.ci === G.u.club;
function gaNoms() {
  const e = gaCalc();
  if (!e || e.o || e.nl) return;
  e.nl = 1;
  const my = e.l30.filter(gaMine),
    cl = new Set(e.l30.map(r => r.ci)).size;
  msg(
    'Золотой мяч',
    'Объявлены 30 номинантов',
    `Вечер «Золотого мяча» пройдёт 30 июня. В списке 30 игроков из ${cl} ${plural(cl, 'клуба', 'клубов', 'клубов')}. ${
      my.length
        ? `${my.length > 1 ? 'Ваши номинанты' : 'Ваш номинант'}: ${my.map(gaN).join(', ')}.`
        : 'Игроков вашего клуба в списке нет.'
    }`,
    { t: 'gala', y: e.y }
  );
}
function gaOpen(e) {
  if (!e || e.o) return;
  e.o = 1;
  e.d = G.d;
  const u = G.u,
    mine = gaMine(e.w),
    p = P(e.w.i),
    alive = p && pkey(p) === e.w.k;
  if (alive) {
    p.mor = clamp(p.mor + 15, 5, 99);
    p.gw = e.y;
  }
  for (const r of e.top3.slice(1))
    if (P(r.i) && pkey(P(r.i)) === r.k) P(r.i).mor = clamp(P(r.i).mor + 5, 5, 99);
  if (mine) {
    u.fans = clamp(u.fans + 8, 0, 100);
    u.rep = clamp(u.rep + 2, 30, 99);
    conf(4);
    if (alive) G.gi = { p: p.id, d: G.d + 4 };
  }
  if (e.mg && e.mg.me) {
    u.rep = clamp(u.rep + 3, 30, 99);
    u.fans = clamp(u.fans + 4, 0, 100);
    u.ty = (u.ty || 0) + 1;
    conf(6);
  }
  const L = [
    `Лучший игрок сезона ${gaY(e.y)}: ${gaN(e.w)} («${gaC(e.w)}»). ${gaFacts(e.w)}.`,
    `Второе место: ${gaN(e.top3[1])}, третье: ${gaN(e.top3[2])}.`,
  ];
  if (e.gk) L.push(`Лучший вратарь: ${gaN(e.gk)} («${gaC(e.gk)}»).`);
  if (e.u21) L.push(`Лучший игрок до 21 года: ${gaN(e.u21)} («${gaC(e.u21)}»).`);
  if (e.mg)
    L.push(e.mg.me ? 'Тренер года: вы! Репутация выросла.' : `Тренер года: ${e.mg.n} («${gaC(e.mg)}»).`);
  if (mine) L.push('Его цена и мораль выросли, болельщики в восторге, за ним следят большие клубы.');
  msg('Золотой мяч', `Победитель: ${gaN(e.w)}`, L.join(' '), { t: 'gala', y: e.y });
  if (!u.sacked && !G.ch) G.gal = e.y;
}
const gaFacts = r =>
  r.ps === 'GK'
    ? `Матчей: ${r.m}, без пропущенных голов: ${r.cs}, средняя оценка: ${gaR(r.r)}`
    : `Матчей: ${r.m}, голов: ${r.g}, передач: ${r.a}, средняя оценка: ${gaR(r.r)}`;
// big clubs write to the club of the winner when the window opens
function gaOffer() {
  const q = G.gi;
  if (!q || G.d < q.d) return;
  G.gi = null;
  const p = P(q.p);
  if (!p || p.c !== G.u.club || p.loan) return;
  const v = valueOf(p, G.d),
    big = G.clubs
      .filter(c => c.i !== p.c && LG[c.lg] && LG[c.lg].t === 1 && c.r >= 80 && c.sq.length < 34)
      .sort((a, b) => b.r - a.r)
      .slice(0, 12),
    can = big.filter(c => c.tb >= v * 0.8);
  if (!can.length || !winOpen(G.d) || G.offers.some(o => o.p === p.id)) {
    msg(
      'Новости трансферов',
      `За ${pn(p)} следят большие клубы`,
      `После «Золотого мяча» игроком интересуются ${big
        .slice(0, 3)
        .map(c => `«${cn(c)}»`)
        .join(', ')}. Предложений пока нет.`
    );
    return;
  }
  const c = pick(can.slice(0, 4)),
    mx = Math.min(c.tb * 1.05, v * rf(1.1, 1.5)),
    fee = Math.round((mx * rf(0.8, 0.95)) / 1e5) * 1e5,
    o = { id: ++G.mid, p: p.id, f: c.i, fee, mx, t: 'buy', d: G.d, x: G.d + 6, pt: 2 };
  G.offers.push(o);
  msg(
    'Предложение по игроку',
    `«${cn(c)}» хочет ${pn(p)}`,
    `Обладатель «Золотого мяча» нужен всем. Сумма предложения: ${dot(money(fee))} Наша оценка: ${dot(money(v))}`,
    { t: 'offer', id: o.id }
  );
}
{
  const f = endDay;
  endDay = () => {
    f();
    if (!G || G.u.sacked) return;
    const m = mo(G.d),
      x = dm(G.d);
    if (m === 6 && x === 16) gaNoms();
    if (m === 6 && x === 30) gaOpen(gaCalc());
    gaOffer();
  };
}
{
  const f = newSeason;
  newSeason = () => {
    const e = gaCalc();
    gaOpen(e);
    f();
    // one and the same winner everywhere: in the summary of the season and in its history too
    if (e && G.sum) {
      G.sum.poy = e.top3.map(r => ({ n: r.n, ru: r.ru, c: r.ci, g: r.g, a: r.a, r: r.r }));
      if (G.hist && G.hist[0] && G.hist[0].y === e.y) G.hist[0].poy = G.sum.poy[0];
    }
  };
}
{
  const f = valueOf;
  valueOf = (p, d) => {
    const v = f(p, d);
    return p.gw != null && G && G.y - p.gw < 2 ? Math.round((v * 1.25) / 1e5) * 1e5 : v;
  };
}
// the evening waits for the player: after the cups, before the summary of the season
const gaDue = () =>
  !!(G && G.gal != null && !G.ch && !G.u.sacked && !(G.cer && G.cer.length) && (gaOf(G.gal) || {}).o);
function gaGo() {
  ADV.on = false;
  NAV = [{ s: 'gala', a: {} }];
  render();
  saveGame();
  return true;
}
{
  const f = stopWhy;
  stopWhy = b => (gaDue() ? gaGo() : f(b));
}
for (const k of ['cerN', 'skEnd']) {
  const f = ACT[k];
  ACT[k] = (...a) => {
    f(...a);
    if (gaDue() && cur().s !== 'cer') gaGo();
  };
}
ACT.gaN = () => {
  const a = cur().a;
  GAL.close();
  if (a.pv) {
    NAV.pop();
    return render();
  }
  G.gal = null;
  if (G.sum) {
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'sum', a: {} },
    ];
    render();
  } else home();
  saveGame();
};
// ---------- for the other screens ----------
const gaMail = t =>
  `<button class="b p" data-a="go:gaw:${t.y}">${(gaOf(t.y) || {}).o ? 'Все награды вечера' : 'Список номинантов'}</button>`;
const gaYears = p => (G ? (G.gold || []).filter(e => e.o && e.w.k === pkey(p)).map(e => e.y) : []).reverse();
// a line for the profile of a player: nothing when he has never won
function gaBadge(p) {
  const L = gaYears(p),
    q = G ? (G.gold || []).filter(e => e.o && e.top3.some(r => r.k === pkey(p))).length - L.length : 0;
  if (!L.length && !q) return '';
  return `<button class="gab" data-a="go:gaw"><span class="gab-i">${tro('GOLD', '', 'data-flat="1" data-still="1"')}</span><span><b>Золотой мяч${L.length > 1 ? ` ×${L.length}` : ''}</b><i>${L.length ? L.map(gaY).join(', ') : `В тройке лучших: ${q}`}</i></span></button>`;
}
const gaBtn = () => '<button class="b" data-a="go:gaw">Золотой мяч</button>';
// ---------- screen «Золотой мяч» ----------
const gaPic = (r, z, w, cl) => {
    const p = gaP(r),
      c = C(r.ci);
    return `<img class="${cl}" alt="" ${bustLazy(p, z, { c, w, kw: w, gk: r.ps === 'GK' })}>`;
  },
  gaTr = L =>
    L && L.length
      ? `<span class="ga-tr">${L.slice(0, 4)
          .map(k => tro(k, '', 'data-flat="1" data-still="1"'))
          .join('')}</span>`
      : '';
SCR.gaw = a => {
  const L = (G.gold || []).filter(e => e.o || e.nl),
    e = L.find(x => x.y === +a.id) || L[0],
    back = `<button class="ga-bk" data-a="back" aria-label="Назад">${IC.bk}</button>`;
  if (!e)
    return `<div class="ga-pg">${back}<h1>Золотой мяч</h1><div class="ga-no"><div>${tro('GOLD', '', 'data-flat="1"')}</div><p>Первый вечер пройдёт 30 июня. За две недели до него придёт письмо со списком из 30 номинантов.</p><button class="ga-bt" data-a="gaTry">Посмотреть пробный вечер</button></div></div>`;
  const line = (r, i) =>
      `<button class="ga-rw ${gaMine(r) ? 'me' : ''}" ${P(r.i) && pkey(P(r.i)) === r.k ? `data-a="go:pl:${r.i}"` : ''}><i>${e.o ? i + 1 : ''}</i>${gaPic(r, 's', 76, 'ga-fc')}<span class="ga-nm"><b>${esc(gaN(r))}</b><em>${esc(gaC(r))}</em></span>${badge(C(r.ci), 's')}<span class="c">${r.ps === 'GK' ? 'сух. ' + r.cs : r.g + '+' + r.a}</span><span class="c">${gaR(r.r)}</span>${e.o ? `<b class="ga-p">${Math.round(r.s)}</b>` : ''}</button>`,
    l30 = e.o ? e.l30 : e.l30.slice().sort((x, y) => gaN(x).localeCompare(gaN(y))),
    sm = (t, r, me) =>
      r
        ? `<div class="ga-sm"><em>${t}</em><b>${esc(gaN(r))}${me ? ' (вы)' : ''}</b><span>${esc(gaC(r))}</span></div>`
        : '',
    ys = `<div class="ga-ys sc" data-k="gay">${L.map(x => `<button class="${x === e ? 'on' : ''}" data-a="gaY:${x.y}"><b>${gaY(x.y)}</b><span>${x.o ? esc(gaN(x.w)) : 'Номинанты'}</span></button>`).join('')}</div>`;
  return `<div class="ga-pg">${back}<h1>Золотой мяч <span>${gaY(e.y)}</span></h1>${e.o ? `<button class="ga-bt ga-pl" data-a="gaPlay:${e.y}">Смотреть вечер</button>` : ''}<div class="ga-bd">${ys}<div class="ga-mid">${
    e.o
      ? `<div class="ga-w"><div class="ga-wb">${gaPic(e.w, 'm', 420, '')}</div><div class="ga-wp">${tro('GOLD', '', 'data-flat="1"')}</div><div class="ga-wt"><em>Победитель</em><b class="${gaN(e.w).length > 17 ? 'lng' : ''}">${esc(gaN(e.w))}</b><span>${badge(C(e.w.ci), 's')}${esc(gaC(e.w))}</span></div></div><div class="ga-ot">${sm('Второе место', e.top3[1])}${sm('Третье место', e.top3[2])}${sm('Лучший вратарь', e.gk)}${sm('Лучший до 21 года', e.u21)}${sm('Тренер года', e.mg, e.mg && e.mg.me)}</div>`
      : `<div class="ga-no"><div>${tro('GOLD', '', 'data-flat="1"')}</div><p>Имя победителя назовут 30 июня.</p></div>`
  }</div><div class="ga-ls"><div class="ga-rw h"><i></i><span></span><span class="ga-nm">30 номинантов${e.o ? '' : ' по алфавиту'}</span><span></span><span class="c">Г+П</span><span class="c">Оценка</span>${e.o ? '<b class="ga-p">Баллы</b>' : ''}</div><div class="sc" data-k="gal${e.y}">${l30.map(line).join('')}</div></div></div></div>`;
};
STG.gaw = ['hall', 0.6];
STG.gala = ['hall', 0.7];
ACT.gaY = y => rep('gaw', { id: +y });
ACT.gaPlay = y => {
  NAV.push({ s: 'gala', a: { y: +y, pv: 1 } });
  render();
};
// a trial evening: real people of the save, no numbers are written to the career
function gaTrial() {
  const L = G.pl
      .filter(p => p && p.c != null && LG[C(p.c).lg])
      .sort((a, b) => b.o - a.o || a.id - b.id)
      .slice(0, 60),
    r = p => {
      const s = p.s[0] ? p.s : null,
        h = !s && p.h && p.h[0] && p.h[0].s;
      return gaRec({
        p: s
          ? p
          : { ...p, s: h ? [h[0], h[1], h[2], 0, 0, 0, h[3] * h[0], 0, 0] : [1, 0, 0, 0, 0, 0, 7, 0, 0] },
        tr: [],
        s: p.o,
      });
    },
    top = [];
  for (const p of L) if (top.length < 3 && !top.some(q => q.c === p.c)) top.push(p);
  const l30 = [...top, ...L.filter(p => !top.includes(p))].slice(0, 30).map(r),
    c = C(top[0].c);
  return {
    y: G.y,
    o: 1,
    tr: 1,
    w: l30[0],
    top3: l30.slice(0, 3),
    l30,
    gk: null,
    u21: null,
    mg: mgN(c)
      ? { n: mgN(c), c: c.n, cr: c.ru || '', ci: c.i, me: c.i === G.u.club ? 1 : 0, t: [], lg: c.lg, pl: 1 }
      : null,
  };
}
ACT.gaTry = () => {
  NAV.push({ s: 'gala', a: { pv: 1, tr: 1 } });
  render();
};
{
  const f = ACT.trShow;
  ACT.trShow = async k => {
    if (k !== 'GOLD') return f(k);
    if (!G) {
      const m = Object.values(METAS).sort((a, b) => b.at - a.at)[0];
      if (!m || !(await loadGame(m.slot))) return toast('Сначала начните карьеру.');
    }
    closeM();
    const e = (G.gold || []).find(x => x.o);
    e ? ACT.gaPlay(e.y) : ACT.gaTry();
  };
}
// ---------- pictures for the screen of the hall ----------
const GAW = () => (TBL() ? 2048 : 1344),
  gaFont = (z, w = 900) => `${w} ${z}px "Flex Wide","Golos Text",sans-serif`;
async function gaArt(k, o = {}) {
  const W = GAW(),
    H = Math.round((W * 1178) / 2048),
    u = W / 2048,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    hot = k === 'win' || k === 'lift',
    g = x.createRadialGradient(W / 2, H * 0.45, 40 * u, W / 2, H * 0.5, W * 0.62);
  g.addColorStop(0, hot ? '#C98A1E' : k === 'wait' ? '#3A2407' : '#7A5212');
  g.addColorStop(0.45, hot ? '#6E4308' : k === 'wait' ? '#1B1004' : '#33220A');
  g.addColorStop(1, '#0B0704');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  if (k !== 'wait') {
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.translate(k === 'nom' ? W * 0.27 : W / 2, H * 0.46);
    for (let i = 0; i < 36; i++) {
      x.rotate((Math.PI * 2) / 36);
      const q = x.createLinearGradient(0, 0, 0, -W * 0.62),
        w = (26 + 18 * (i % 3)) * u;
      q.addColorStop(0, `rgba(255,205,110,${hot ? 0.17 : 0.1})`);
      q.addColorStop(1, 'rgba(255,190,80,0)');
      x.fillStyle = q;
      x.beginPath();
      x.moveTo(-6 * u, 0);
      x.lineTo(-w, -W * 0.62);
      x.lineTo(w, -W * 0.62);
      x.lineTo(6 * u, 0);
      x.fill();
    }
    x.restore();
  }
  let s = 7;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (k === 'nom' ? 120 : 260); i++) {
    x.fillStyle = `rgba(255,${(200 + R() * 50) | 0},${(120 + R() * 90) | 0},${(k === 'wait' ? 0.05 : 0.12) + R() * (k === 'wait' ? 0.2 : 0.5)})`;
    x.beginPath();
    x.arc(R() * W, R() * H, (1 + R() * R() * 7) * u, 0, 7);
    x.fill();
  }
  x.textBaseline = 'middle';
  // one line; gold letters, the size falls until the line fits; returns the width
  const f = (t, z, m, y, col, w = 900, X = W / 2, al = 'center') => {
    z *= u;
    x.textAlign = al;
    x.font = gaFont(z, w);
    const l = x.measureText(t).width;
    if (l > m) {
      z = (z * m) / l;
      x.font = gaFont(z, w);
    }
    if (col === 'au') {
      const q = x.createLinearGradient(0, y - z * 0.45, 0, y + z * 0.45);
      q.addColorStop(0, '#FFF4CF');
      q.addColorStop(0.5, '#F3BE4B');
      q.addColorStop(1, '#A96A10');
      col = q;
    }
    x.fillStyle = col;
    x.shadowColor = 'rgba(0,0,0,.55)';
    x.shadowBlur = 30 * u;
    x.fillText(t, X, y);
    x.shadowBlur = 0;
    return Math.min(l, m);
  };
  const r = o.r,
    [a, b] = r ? gaTwo(gaN(r)) : ['', ''];
  if (k === 'ttl') {
    f('ЗОЛОТОЙ МЯЧ', 300, W * 0.84, H * 0.46, 'au');
    f(o.tr ? 'ПРОБНЫЙ ВЕЧЕР' : `СЕЗОН ${gaY(o.y)}`, 84, W * 0.6, H * 0.67, '#FFF3D6', 300);
  } else if (k === 'mg') {
    f('ТРЕНЕР ГОДА', 76, W * 0.6, H * 0.24, '#FFF3D6', 300);
    f(o.mg.n.toUpperCase(), 250, W * 0.86, H * 0.5, 'au');
    f(gaC(o.mg).toUpperCase(), 84, W * 0.6, H * 0.73, '#FFFFFF');
  } else if (k === 'wait') {
    f('ПОБЕДИТЕЛЬ', 150, W * 0.7, H * 0.5, 'rgba(255,226,160,.5)', 300);
  } else if (k === 'win') {
    f('ЛУЧШИЙ ИГРОК СЕЗОНА', 70, W * 0.6, H * 0.2, '#FFF3D6', 300);
    if (a) {
      f(a.toUpperCase(), 150, W * 0.7, H * 0.39, '#FFFFFF', 300);
      f(b.toUpperCase(), 330, W * 0.88, H * 0.6, 'au');
    } else f(b.toUpperCase(), 340, W * 0.9, H * 0.5, 'au');
    f(gaC(r).toUpperCase(), 86, W * 0.6, H * 0.83, '#FFFFFF');
  } else if (k === 'lift') {
    // the winner stands in the middle, so the name goes to both sides
    if (a) {
      f(a.toUpperCase(), 170, W * 0.21, H * 0.66, 'au', 900, W / 2 - 165 * u, 'right');
      f(b.toUpperCase(), 170, W * 0.21, H * 0.66, 'au', 900, W / 2 + 165 * u, 'left');
    } else f(b.toUpperCase(), 170, W * 0.4, H * 0.22, 'au');
  } else if (k === 'nom') {
    const c = C(r.ci),
      p = gaP(r),
      [i, bd, ...tr] = await Promise.all([
        imgOf(bust(p, 'm', { c, w: Math.round(900 * u), kw: 900, gk: r.ps === 'GK' })),
        crImg(c),
        ...r.t.slice(0, 4).map(t => loadImg(`tr/${trKey(t)}_s.webp`)),
      ]);
    if (i) {
      // the portrait melts into the dark at the bottom
      const q = document.createElement('canvas'),
        z = q.getContext('2d');
      q.height = Math.round(H * 0.98);
      q.width = Math.round((q.height * i.width) / i.height);
      z.drawImage(i, 0, 0, q.width, q.height);
      const g = z.createLinearGradient(0, q.height * 0.68, 0, q.height);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      z.globalCompositeOperation = 'destination-out';
      z.fillStyle = g;
      z.fillRect(0, 0, q.width, q.height);
      x.drawImage(q, W * 0.27 - q.width / 2, H * 0.04);
    }
    const X = W * 0.5,
      M = W * 0.45;
    if (a) f(a.toUpperCase(), 92, M, H * 0.17, '#FFFFFF', 300, X, 'left');
    f(b.toUpperCase(), 190, M, H * 0.32, 'au', 900, X, 'left');
    if (bd) x.drawImage(bd, X, H * 0.435, 96 * u, 96 * u);
    f(gaC(r).toUpperCase(), 60, M - 120 * u, H * 0.477, '#FFFFFF', 900, X + 120 * u, 'left');
    if (r.m > 1) {
      const N =
        r.ps === 'GK'
          ? [
              [r.m, 'МАТЧИ'],
              [r.cs, 'БЕЗ ГОЛОВ'],
              [gaR(r.r), 'ОЦЕНКА'],
            ]
          : [
              [r.g, 'ГОЛЫ'],
              [r.a, 'ПЕРЕДАЧИ'],
              [gaR(r.r), 'ОЦЕНКА'],
            ];
      N.forEach(([v, t], i) => {
        const q = X + (i * M) / 3;
        f(String(v), 130, M * 0.28, H * 0.65, '#FFFFFF', 900, q, 'left');
        f(t, 40, M * 0.3, H * 0.745, 'rgba(255,243,214,.8)', 300, q, 'left');
      });
    }
    let q = X;
    for (const t of tr)
      if (t) {
        const h = 170 * u,
          w = (t.width * h) / t.height;
        x.drawImage(t, q, H * 0.81, w, h);
        q += w + 34 * u;
      }
  }
  return c;
}
// first name and the rest
function gaTwo(n) {
  const i = n.indexOf(' ');
  return i < 0 ? ['', n] : [n.slice(0, i), n.slice(i + 1)];
}
// a head for a person in a suit: skin of the hands follows the head
const GSB = {};
async function gaSuit(id, n) {
  const b = (GSB[n] = GSB[n] || (await imgOf(`img/gala/m/suit_${n}.webp`))),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    q = [0.96, 1, 0.97];
  c.width = c.height = 1024;
  if (b) x.drawImage(b, 0, 0, 1024, 1024);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = `rgb(${(id && id.ob ? obArm(id.ob.sk) : HEADS[id] ? HEADS[id][0] : q).map((v, i) => Math.round(Math.min(1, v / q[i]) * 255))})`;
  x.fillRect(0, 836, 252, 188);
  x.fillRect(772, 836, 252, 188);
  return c;
}
// ---------- sound: applause, drum roll, music of the evening; everything is made here, no files ----------
const GAS = {
  m: null,
  x: null,
  L: [],
  open(x, to) {
    this.x = x;
    this.m = x.createGain();
    this.m.connect(to || x.destination);
    this.cl = null;
    return this;
  },
  start() {
    if (!SET.snd) return;
    const x = FAN.ctx();
    if (x) this.open(x);
  },
  now() {
    return this.x ? this.x.currentTime + 0.03 : 0;
  },
  noise() {
    if (this.nb && this.nb.sampleRate === this.x.sampleRate) return this.nb;
    const r = this.x.sampleRate,
      b = (this.nb = this.x.createBuffer(1, r * 2, r)),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  },
  // three seconds of many hands
  hands() {
    if (this.hb && this.hb.sampleRate === this.x.sampleRate) return this.hb;
    const r = this.x.sampleRate,
      n = r * 3,
      b = (this.hb = this.x.createBuffer(2, n, r));
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < 900; i++) {
        const s = (Math.random() * n) | 0,
          v = 0.06 + Math.random() * Math.random() * 0.34,
          f = 900 + Math.random() * 1500,
          l = (r * (0.012 + Math.random() * 0.016)) | 0;
        let a = 0;
        for (let j = 0; j < l; j++) {
          a += (Math.random() * 2 - 1 - a) * 0.55;
          d[(s + j) % n] += a * v * Math.exp((-j / l) * 5) * (0.55 + 0.45 * Math.sin((j / r) * f * 6.283));
        }
      }
    }
    return b;
  },
  claps(v, tc = 0.35, t = this.now()) {
    if (!this.m) return;
    if (!this.cl) {
      const s = this.x.createBufferSource(),
        g = this.x.createGain();
      s.buffer = this.hands();
      s.loop = true;
      g.gain.value = 0;
      s.connect(g);
      g.connect(this.m);
      s.start(t);
      this.cl = g;
    }
    this.cl.gain.setTargetAtTime(v, t, tc);
  },
  hit(t, v, f0 = 120, d = 0.8) {
    const o = this.x.createOscillator(),
      g = this.x.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.36, t + d * 0.5);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(this.b || this.m);
    o.start(t);
    o.stop(t + d + 0.05);
  },
  puff(t, v, d, hp, bp) {
    const s = this.x.createBufferSource(),
      f = this.x.createBiquadFilter(),
      g = this.x.createGain();
    s.buffer = this.noise();
    f.type = bp ? 'bandpass' : 'highpass';
    f.frequency.value = hp;
    if (bp) f.Q.value = bp;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(this.b || this.m);
    s.start(t, Math.random());
    s.stop(t + d + 0.05);
  },
  // the drum: many light strokes that grow and stop at once
  roll(d, t = this.now()) {
    if (!this.m) return;
    const b = (this.rb = this.x.createGain());
    b.connect(this.m);
    this.b = b;
    const n = Math.round(d * 21);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        q = t + (i / 21) * (1 + 0) + Math.random() * 0.008,
        v = (0.05 + 0.2 * u * u) * (i % 2 ? 0.8 : 1);
      this.puff(q, v, 0.09, 1900, 0.7);
      this.hit(q, v * 0.55, 190, 0.1);
      if (i % 4 === 0) this.hit(q, 0.1 + 0.22 * u, 74, 0.3);
    }
    this.b = null;
  },
  cut() {
    for (const k of ['rb', 'pb'])
      if (this[k]) {
        this[k].gain.setTargetAtTime(0, this.now(), 0.02);
        this[k] = null;
      }
  },
  tone(n, t, d, v, ty, cut, at = 0.05) {
    const x = this.x,
      f = x.createBiquadFilter(),
      g = x.createGain(),
      hz = 440 * Math.pow(2, (n - 69) / 12);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut * 0.45, t);
    f.frequency.linearRampToValueAtTime(cut, t + Math.min(0.5, d * 0.5));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + at);
    g.gain.setValueAtTime(v, t + Math.max(at, d * 0.7));
    g.gain.linearRampToValueAtTime(0, t + d + 0.25);
    f.connect(g);
    g.connect(this.b || this.m);
    for (const q of ty === 'sine' ? [0] : [-7, 0, 8]) {
      const o = x.createOscillator();
      o.type = ty;
      o.frequency.value = hz;
      o.detune.value = q;
      o.connect(f);
      o.start(t);
      o.stop(t + d + 0.3);
    }
  },
  // quiet strings while the nominees are shown
  pad(d, t = this.now()) {
    if (!this.m || SET.fan === 0) return;
    this.pb = this.x.createGain();
    this.pb.gain.value = 0.5;
    this.pb.connect(this.m);
    this.b = this.pb;
    const C = [
      [38, 57, 62, 66],
      [35, 54, 62, 66],
      [43, 55, 59, 66],
      [45, 57, 61, 64],
    ];
    for (let i = 0; i * 3.4 < d; i++)
      C[i % 4].forEach((n, j) =>
        this.tone(n, t + i * 3.4, 3.3, j ? 0.02 : 0.05, j ? 'sawtooth' : 'triangle', 900, 1.1)
      );
    this.b = null;
  },
  // the name is known: a stroke, a run of bells and a solemn march of brass
  win(t = this.now()) {
    if (!this.m || SET.fan === 0) return;
    const b = (this.b = this.x.createGain());
    b.gain.value = 0.62;
    b.connect(this.m);
    this.wb = b;
    this.hit(t, 0.9, 130, 1.4);
    this.puff(t, 0.4, 2.2, 4200);
    [62, 66, 69, 74, 78, 81, 86, 90, 93, 98].forEach((n, i) =>
      this.tone(n, t + i * 0.055, 0.5, 0.05, 'sine', 9000, 0.005)
    );
    // D  A  Bm  G  |  D  G  A  D
    const C = [
        [38, 62, 66, 69],
        [45, 61, 64, 69],
        [35, 62, 66, 71],
        [43, 62, 67, 71],
        [38, 62, 66, 69],
        [43, 62, 67, 71],
        [45, 61, 64, 69],
        [38, 62, 66, 74],
      ],
      T = 1.18,
      M = [
        [74, 0, 1.5],
        [76, 1.5, 0.5],
        [73, 2, 1],
        [69, 3, 1],
        [74, 4, 1],
        [78, 5, 1],
        [79, 6, 1.5],
        [78, 7.5, 0.5],
        [81, 8, 1.5],
        [78, 9.5, 0.5],
        [79, 10, 1],
        [83, 11, 1],
        [81, 12, 1.2],
        [76, 13.2, 0.8],
        [86, 14, 3],
      ];
    C.forEach((c, i) => {
      const s = t + i * T,
        d = i === 7 ? 2.6 : T;
      c.forEach((n, j) => {
        if (j) {
          this.tone(n, s, d, 0.032, 'sawtooth', 2300);
          this.tone(n + 12, s, d, 0.012, 'triangle', 5000);
        } else {
          this.tone(n, s, d, 0.12, 'triangle', 600);
          this.tone(n + 12, s, d, 0.05, 'sawtooth', 700);
        }
      });
      this.hit(s, 0.5, 98, 0.9);
      if (i % 2) for (const q of [0.62, 0.74, 0.86]) this.hit(s + T * q, 0.22, 98, 0.35);
      if (i % 2 === 0) this.puff(s, 0.12, 1.3, 5200);
    });
    for (const [n, s, d] of M) this.tone(n, t + (s * T) / 2, (d * T) / 2, 0.05, 'sawtooth', 3600, 0.03);
    b.gain.setValueAtTime(0.62, t + 10);
    b.gain.linearRampToValueAtTime(0, t + 12.5);
    this.b = null;
  },
  end(tc = 0.25) {
    if (this.m) {
      const m = this.m,
        x = this.x;
      m.gain.setTargetAtTime(0, x.currentTime, tc);
      setTimeout(() => {
        try {
          m.disconnect();
        } catch (e) {}
      }, 2500);
    }
    this.m = this.cl = this.b = this.rb = this.pb = null;
  },
};
// ---------- the evening ----------
// guests by order of loading; the same head never sits next to itself
const GAG = {
  front: [
    'Male_Adult_08',
    'Business_Female_02',
    'Business_Male_03',
    'Sports_Male_02',
    'Business_Male_02',
    'Female_Adult_09',
    'Male_Adult_04',
    'Business_Female_01',
    'Male_Adult_06',
    'Business_Male_01',
    'Male_Adult_20',
    'Business_Male_06',
  ],
  hall: [
    'Business_Female_01',
    'Male_Adult_12',
    'Business_Male_01',
    'Male_Adult_10',
    'Business_Female_03',
    'Male_Adult_02',
    'Male_Adult_20',
    'Business_Male_06',
    'Sports_Male_03',
    'Male_Adult_06',
    'Business_Male_04',
    'Male_Adult_16',
  ],
  host: 'Business_Female_04',
};
const gaFem = id => id.includes('Female'),
  // not every movement has a female take
  gaClip = (m, n) => (m.fem && m.P.K.c['f_' + n] ? 'f_' : 'm_') + n;
const GAL = Object.assign(Object.create(PRS), {
  // ---------- screen ----------
  html(a) {
    return `<div class="scr ga" id="ga"><div class="ga-art" id="gaa"></div><div class="pr3" id="pr3"></div><div class="ga-v"></div><div class="ga-top"><b class="wd">Золотой мяч</b><span id="gat"></span><div class="sp"></div><button class="ga-bt" data-a="gaS" id="gas">Пропустить</button></div><div class="ga-lo" id="galo"></div><div class="ga-card" id="gac"></div><div class="ga-ld" id="gald"><div>${tro('GOLD', '', 'data-flat="1" data-still="1"')}</div><b class="wd">Гости занимают места</b><span class="br"><i id="prp" style="width:4%"></i></span></div></div>`;
  },
  on() {
    return cur().s === 'gala' && $('#ga');
  },
  low(a, b = '') {
    const e = $('#galo');
    if (!e) return;
    e.classList.toggle('on', !!a);
    if (a) e.innerHTML = `<b class="wd">${esc(a)}</b><span>${esc(b)}</span>`;
  },
  // ---------- time ----------
  // a touch ends the shot, the button goes to the card; all pauses of a finished shot pass at once
  w(ms) {
    return this.wait(this.fast ? 0 : ms);
  },
  async shot(f) {
    if (this.jump) return;
    this.fast = 0;
    this.sh++;
    await f.call(this);
  },
  at(ms, f) {
    const k = this.k,
      s = this.sh;
    setTimeout(() => {
      if (k === this.k && s === this.sh && this.S) f();
    }, ms);
  },
  tap() {
    if (this.done) return;
    this.fast = 1;
    if (this.wt) this.wt();
  },
  // ---------- people ----------
  async man(id, o = {}) {
    const S = this.S;
    if (!S) throw PRS;
    const k = this.k,
      own = gaFem(id) || o.own || !HEADS[id],
      cv = own ? null : await gaSuit(id, o.su ?? 0),
      m = await S.add(id, 1, o.sm ?? 512, cv ? () => cv : null);
    if (k !== this.k || S !== this.S) throw PRS;
    m.fem = gaFem(id);
    m.at0 = null;
    this.m.push(m);
    return m;
  },
  sit(m, i = 0) {
    m.stand = 0;
    m.play(gaClip(m, 'sit_chair_idle_' + ['neutral_01', 'neutral_02', 'relaxed_01', 'waiting_01'][i % 4]), {
      at: (i * 1.7) % 7,
      fade: 0,
    });
  },
  clap(m, on = 1) {
    m.upper(on ? gaClip(m, 'claphands_0' + (1 + (Math.abs(m.seed | 0) % 2))) : null, {
      at: (m.seed * 3) % 2,
    });
  },
  // from the chair to the feet: the pose flows from one clip into the other
  up(m, i = 0) {
    if (m.stand) return;
    m.stand = 1;
    m.upper(null);
    m.play(gaClip(m, i % 3 ? 'claphands_02' : 'cheer_0' + (1 + (i % 5))), {
      fade: 0.75,
      at: Math.random() * 1.2,
      sp: 0.95 + Math.random() * 0.15,
    });
    m.mood = 1;
  },
  async load() {
    const e = this.e,
      ok = k => {
        if (k !== this.k || !this.on()) throw PRS;
      },
      k = this.k,
      bar = v => {
        const q = $('#prp');
        if (q) q.style.width = v + '%';
      };
    await trxLib();
    ok(k);
    bar(16);
    const cv = document.createElement('canvas');
    $('#pr3').appendChild(cv);
    const S = (this.S = new TRX.Gala(cv, 'img/gala/', 'img/press/m/')),
      T_ = TBL(),
      [ttl] = await Promise.all([
        gaArt('ttl', e),
        document.fonts.load(gaFont(40), 'ЗОЛОТОЙ abc'),
        document.fonts.load(gaFont(40, 300), 'ЗОЛОТОЙ abc'),
      ]);
    ok(k);
    await S.init({ art: ttl, clips: 'img/press/clips.bin' });
    ok(k);
    bar(55);
    S.prize(0.5);
    // the model of the owner replaces the prize of the game
    const q = TRM[trKey('GOLD')];
    if (MTR.GOLD && q) {
      const i = await loadImg(`tr/${trKey('GOLD')}.webp`);
      ok(k);
      if (i) S.prizeImg(i, q);
    }
    S.gold(T_ ? 1000 : 520);
    const h = (this.host = await this.man(GAG.host, { own: 1, sm: 0 }));
    S.mirror(h, TRX.HALL.stage[2], 0.12);
    this.put(h, -1.15, -8.7);
    this.envelope(h);
    bar(90);
    this.q = Math.min(1.5, window.devicePixelRatio || 1);
    this.fit();
    S.view(0, 0.08, 60, 0);
    S.warm();
    bar(100);
    this.last = this.ft = this.fn = 0;
    this.T = 0;
    requestAnimationFrame(t => this.loop(t, S));
  },
  // stands on the stage
  put(m, x, z, y = TRX.HALL.stage[2], turn = 0) {
    m.path = null;
    m.walk = 0;
    m.ty = null;
    m.fy = y;
    m.at(x, z, turn);
    m.g.position.y = y;
    m.stage = 1;
  },
  // guests come while the camera flies; a person appears only when the camera looks past his chair
  async fill() {
    const S = this.S,
      k = this.k,
      e = this.e,
      H = TRX.HALL,
      T_ = TBL(),
      ps = e.top3.map(gaP),
      own = e.top3.findIndex(gaMine),
      coach = own >= 0 || (e.mg && e.mg.me),
      seat = [],
      heads = await this.heads(ps),
      plan = [];
    // chairs of the first row: the winner is second, the coach of the owner sits next to his player
    seat[0] = 1;
    seat[1] = own === 2 ? 0 : own === 1 ? 3 : 0;
    seat[2] = own === 2 ? 3 : own === 1 ? 0 : 3;
    const used = new Set([...heads, coach ? LOOK() : '']),
      free = L => L.filter(id => !used.has(id)),
      fr = free(GAG.front),
      hl = free(GAG.hall),
      nf = T_ ? H.front.length : 4;
    for (let i = 0; i < nf; i++)
      plan.push([
        fr[i % fr.length],
        { su: i % 4 },
        m => {
          S.ahead(m, H.front[i]);
          m.f = 1;
          this.F.push(m);
          this.sit(m, i);
          this.clap(m);
        },
      ]);
    e.top3.forEach((r, i) =>
      plan.push([
        heads[i],
        { su: [1, 3, 2][i], sm: i ? 512 : 0 },
        m => {
          this.N[i] = m;
          this.chair(m, H.row[seat[i]], i);
          if (!i) {
            S.mirror(m);
            m.mir = S.mir.filter(
              q => q.skeleton === m.ms[0].skeleton || m.ms.some(o => o.skeleton === q.skeleton)
            );
          }
        },
      ])
    );
    if (coach)
      plan.push([
        LOOK(),
        { own: 1, sm: 0 },
        m => {
          this.me = m;
          this.chair(m, H.row[2], 5);
        },
      ]);
    const rest = [...(coach ? [] : [H.row[2]]), ...H.row2, ...(T_ ? H.side : [])];
    rest.forEach((p, i) => plan.push([hl[i % hl.length], { su: (i + 1) % 4 }, m => this.chair(m, p, i + 6)]));
    for (const p of H.row.concat(H.side.slice(0, 4))) S.back(p[0], 0.52, p[1] + 0.3, 0.64, 1.1);
    let got;
    this.got = new Promise(r => (got = r));
    const need = nf + 3 + (coach ? 1 : 0);
    let n = 0;
    const one = async () => {
      while (plan.length && k === this.k && S === this.S) {
        const [id, o, put] = plan.shift();
        try {
          const m = await this.man(id, o);
          put(m);
          // hidden until the camera looks away
          m.g.visible = false;
          await S.ready(m);
          if (S !== this.S) return;
          m.wait = 1;
        } catch (e) {
          if (e === PRS) return;
          console.warn('gala', id, e.message);
        }
        if (++n >= need) got();
      }
    };
    await Promise.all([one(), one(), one()]);
    got();
  },
  chair(m, p, i) {
    this.S.seat(m, p);
    m.st = p;
    m.h = 1;
    m.ty = m.y0 = p[2];
    this.R.push(m);
    this.sit(m, i);
    this.clap(m);
    m.lk = this.look;
    m.mood = 0.5;
  },
  // the head of a portrait and the head in the hall are the same person when the set knows him
  async heads(ps) {
    const o = [],
      r = await headsFor(ps);
    for (let i = 0; i < 3; i++) {
      const b = buOn() && buGet(faceOf(ps[i])),
        h = b && b.h;
      if (r[i] && r[i].ob) {
        o[i] = r[i];
        continue;
      }
      o[i] = h && HEADS[h] && !o.includes(h) ? h : r[i];
      if (o.indexOf(o[i]) < i) o[i] = Object.keys(HEADS).find(x => !o.includes(x) && x !== LOOK());
    }
    return o;
  },
  // ---------- the envelope in the hands of the host ----------
  envelope(h) {
    const S = this.S,
      a = S.V(0, 0, 0),
      b = S.V(0, 0, 0);
    this.ev = S.envelope();
    this.eo = 0;
    this.ew = 0;
    h.reach = () => {
      const g = h.g.position,
        e = this.ev;
      e.visible = this.ew > 0.3 && h.g.visible;
      if (this.ew < 0.01) return;
      e.position.set(g.x + 0.02, g.y + 1.1, g.z + 0.31);
      e.rotation.x = -0.5;
      a.set(e.position.x + 0.1, e.position.y - 0.02, e.position.z - 0.02);
      b.set(e.position.x - 0.1, e.position.y - 0.02, e.position.z - 0.02);
      h.hands(a, b, this.ew);
    };
  },
  // ---------- the prize: hands of the owner hold it ----------
  hold(m) {
    if (this.hd && this.hd !== m) this.hd.reach = null;
    this.hd = m;
    if (!m) return this.S.noPrize();
    const a = this.S.V(0, 0, 0),
      b = this.S.V(0, 0, 0);
    m.reach = () => {
      const p = this.pz;
      a.set(p.x + 0.065, p.y + 0.085, p.z + 0.045);
      b.set(p.x - 0.065, p.y + 0.085, p.z + 0.045);
      m.hands(a, b, this.hw);
    };
  },
  go(to, d, e = 1) {
    return new Promise(r => {
      this.mv = { a: { ...this.pz, w: this.hw }, b: to, t: 0, d, e, r };
    });
  },
  // ---------- every frame ----------
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) return this.close();
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t),
      dt = clamp(raw / 1000, 0, 0.06);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 45) {
        const m = this.ft / 45;
        this.ft = this.fn = 0;
        if (m > 27 && this.q > 0.6) {
          this.q = Math.max(0.6, this.q * 0.84);
          this.fit();
        }
      }
    }
    this.T += dt;
    const c = S.cam,
      hall = Math.cos(c.y) < 0,
      low = c.p - (c.f * Math.PI) / 360;
    for (const m of this.m)
      if (m.wait && (m.f ? hall || low > -0.22 : !hall)) {
        m.wait = 0;
        m.g.visible = true;
      }
    for (const o of S.mir) o.visible = !hall && o.parent.visible !== false && !!this.onst;
    const v = this.mv;
    if (v) {
      v.t += dt;
      const u = Math.min(1, v.t / v.d),
        z = v.e === 2 ? 1 - Math.pow(1 - u, 3) : u * u * (3 - 2 * u);
      for (const n of ['x', 'y', 'z']) if (v.b[n] !== undefined) this.pz[n] = v.a[n] + (v.b[n] - v.a[n]) * z;
      if (v.b.w !== undefined) this.hw = v.a.w + (v.b.w - v.a.w) * z;
      if (u >= 1) {
        this.mv = null;
        v.r();
      }
    }
    if (this.hd) {
      const j = this.joy ? Math.abs(Math.sin(this.T * 3.6)) * 0.035 * this.joy : 0;
      S.setPrize(this.pz.x, this.pz.y + j, this.pz.z, this.T * 0.55);
    }
    // light changes softly, except for the great moment
    for (const n of ['uDim', 'uGold', 'uArt']) {
      const q = S.U[n],
        to = this.lt[n];
      q.value += (to - q.value) * Math.min(1, dt * (this.ls || 3));
    }
    this.eo += clamp((this.et || 0) - this.eo, -dt * 2, dt * 1.6);
    this.ew += clamp((this.ewt || 0) - this.ew, -dt * 2.5, dt * 2.5);
    if (this.ev) S.openEnvelope(this.eo);
    if (this.ck > 0 && Math.random() < dt * this.ck) {
      const s = Math.random() < 0.5 ? -1 : 1;
      if (hall) S.pop(s * rnd() * 3, 1.2 + rnd() * 1.6, 7.5, 0.7);
      else S.pop(s * (1.9 + rnd() * 2.6), 0.6 + rnd() * 2.4, -9.6, 0.65);
      S.flash = 0.45;
      if (SET.snd) SFX.shut(0.03 + Math.random() * 0.05);
    }
    const m = this.cm;
    if (m) {
      m.t += dt;
      const u = m.d ? Math.min(1, m.t / m.d) : 1,
        z = m.lin ? u : u * u * (3 - 2 * u),
        b = m.dyn ? m.dyn() : m.b;
      S.view(...[0, 1, 2, 3].map(i => m.a[i] + (b[i] - m.a[i]) * z));
      if (m.z) S.cam.f *= 1 - Math.min(0.12, m.t * m.z);
    }
    S.render(dt);
  },
  // where the face is now, also when nobody has looked at this person yet
  hp(m) {
    m.body.visible = true;
    m.pose(0);
    m.g.updateMatrixWorld(true);
    return m.head(this.S.V(0, 0, 0));
  },
  // camera on a face: f is the angle, dx and dy move the camera from the face
  eye(m, f, dx = 0, dy = 0, b = 0) {
    const [y, p] = this.S.aim(this.hp(m)),
      t = Math.tan((f * Math.PI) / 360);
    return [y + Math.atan(dx * t * this.S.c.aspect), p + Math.atan(dy * t), f, b];
  },
  light(d, g, a = 1, s = 3) {
    this.lt = { uDim: d, uGold: g, uArt: a };
    this.ls = s;
    if (s > 50) for (const n in this.lt) this.S.U[n].value = this.lt[n];
  },
  beams(k) {
    const S = this.S;
    S.noBeams();
    for (const s of [-1, 1])
      if (k === 'stage') {
        S.beam([s * 4.6, 5.4, -9], [s * 1.3, 0.2, -6.5], 1.7, '#FFC870', 0.3);
        S.beam([s * 2, 6, -9.2], [s * 3.4, 0.2, -6], 1.4, '#FFD9A0', 0.2);
      } else if (k === 'way') {
        S.beam([s * 4.6, 5.6, -9], [s * 0.4, 0.1, -5.6], 1.9, '#FFC25A', 0.36);
        S.beam([s * 2.2, 6.2, -9.4], [s * 0.2, 0.1, -5], 1.6, '#FFE0A0', 0.25);
      } else if (k === 'prize') {
        S.beam([s * 4, 5.8, -9.4], [s * 0.2, 0.2, -8.3], 1.5, '#FFD080', 0.3);
        S.beam([s * 5.6, 5.2, -9.2], [s * 1.6, 0.2, -7.2], 1.6, '#FFC870', 0.22);
      }
  },
  hall(on) {
    this.S.mood(on ? 'hall' : 'stage');
    for (const b of this.S.bm) b.visible = !on;
  },
  // ---------- scenario ----------
  async show() {
    const S = this.S,
      e = this.e,
      V = (x, y, z) => S.V(x, y, z),
      host = this.host,
      W = e.w,
      art = {};
    this.look = V(0, 1.9, -8.7);
    for (const r of e.top3) art[r.k] = gaArt('nom', { r });
    const wait_ = gaArt('wait'),
      win_ = gaArt('win', { r: W }),
      lift_ = gaArt('lift', { r: W });
    // 1. lamps, balconies, the camera comes down to the screen
    await this.shot(async () => {
      this.light(1, 0, 1, 99);
      this.beams('stage');
      host.play('m_idle_neutral_02', { fade: 0, at: 2 });
      host.lk = V(0, 1.2, 0);
      host.mood = 0.7;
      GAS.pad(60);
      GAS.claps(0.05, 0.8);
      this.cam([-0.75, 0.72, 64, 0], 0);
      this.cam([0, 0.085, 58, 0], 3.2);
      await this.w(3300);
    });
    // 2. the host
    await this.shot(async () => {
      this.ewt = 0;
      host.upper('f_gestic_talk_neutral_01', { at: 1 });
      host.speak('добрый вечер в этом зале лучшие игроки сезона один из них получит золотой мяч', 13);
      const cl = new Set(e.l30.map(r => r.ci)).size;
      this.low(
        '30 номинантов, один победитель',
        `В списке игроки из ${cl} ${plural(cl, 'клуба', 'клубов', 'клубов')}`
      );
      this.cam(this.eye(host, 17.5, 0.24, -0.42, 0.3), 0);
      this.cam(this.eye(host, 15, 0.22, -0.4, 0.3), 2.6);
      GAS.claps(0.11);
      await this.w(2350);
      this.low('');
      host.say = null;
      host.upper(null);
    });
    // the coach of the year
    if (e.mg && e.mg.me && !this.jump) await this.coach();
    // 3. three nominees on the screen
    const ord = e.top3.slice().sort((a, b) => hash(a.k + e.y) - hash(b.k + e.y));
    for (let i = 0; i < 3; i++)
      await this.shot(async () => {
        S.screen(await art[ord[i].k]);
        this.light(0.82, 0, 1.12, 8);
        this.ewt = 1;
        host.g.visible = false;
        S.flash = 0.6;
        GAS.claps(0.16, 0.12);
        const x = [-0.02, 0.02, 0][i];
        this.cam([x, 0.115, 33, 0], 0);
        this.cam([-x, 0.12, 30.5, 0], 2.1, { lin: 1 });
        await this.w(850);
        GAS.claps(0.07, 0.4);
        await this.w(1000);
      });
    // 4. the drum, the envelope, the faces
    await Promise.race([this.got, this.wait(9000)]);
    if (!this.N[0]) throw new Error('winner');
    const N = this.N,
      win = N[0];
    for (const m of this.m) if (m.lk === undefined || m.f) m.lk = V(0, 0.9, -9);
    await this.shot(async () => {
      host.g.visible = true;
      S.screen(await wait_);
      this.light(0.62, 0, 1, 6);
      this.beams('');
      GAS.cut();
      GAS.claps(0, 0.25);
      SFX.lvl(0);
      GAS.roll(3.7);
      for (const m of this.m) {
        this.clap(m, 0);
        m.mood = 0;
      }
      host.lk = V(-1.13, 1.1, -7.2);
      this.cam(this.eye(host, 19, 0, -0.42, 0.35), 0);
      this.cam(this.eye(host, 16.5, 0, -0.4, 0.35), 1.3);
      this.at(350, () => (this.et = 0.5));
      await this.w(1200);
      for (const m of ord.map(r => N[e.top3.indexOf(r)])) {
        if (!m) continue;
        this.hall(1);
        m.lk = V(0.2, 1.75, -4);
        m.ex = { brow: 0.35, up: 0.1 };
        const r = e.top3[N.indexOf(m)];
        this.low(gaN(r), gaC(r));
        S.render(0);
        this.cam(this.eye(m, 13.5, 0.12, -0.12, 0.8), 0, { z: 0.05 });
        await this.w(800);
      }
      this.low('');
    });
    // two seconds of silence
    await this.shot(async () => {
      GAS.cut();
      GAS.claps(0, 0.02);
      SFX.lvl(0);
      this.hall(0);
      this.light(0.34, 0, 0.75, 9);
      host.lk = V(-1.13, 1.0, -7.4);
      this.et = 1;
      this.cam([-0.07, 0.03, 40, 0], 0);
      this.cam([-0.1, 0.0, 27, 0.1], 2.2, { lin: 1 });
      await this.w(2000);
    });
    // 5. the name: music, light and paper in one moment
    await this.shot(async () => {
      S.screen(await win_);
      this.boomAt = this.T;
      GAS.win();
      GAS.claps(0.34, 0.05);
      SFX.lvl(0.22);
      this.light(1.12, 0.5, 1.15, 99);
      this.beams('way');
      S.boom();
      this.ck = 7;
      // the name must be read whole, so she steps aside
      this.put(host, -2.95, -8.7, undefined, 0.25);
      host.lk = V(0, 1.2, 2);
      host.mood = 1;
      this.ewt = this.ew = 0;
      host.play('m_claphands_02', { fade: 0.3 });
      this.low('');
      this.cam([0, 0.1, 47, 0], 0);
      this.cam([0, 0.125, 36, 0], 1.9);
      await this.w(1900);
    });
    // he does not believe it, then he does
    const near = this.R.filter(m => m !== win);
    await this.shot(async () => {
      this.hall(1);
      this.light(1.05, 0.25, 1, 99);
      this.ck = 3;
      win.ex = { up: 1, aa: 0.42, brow: 0.12 };
      win.exv = 14;
      win.mood = 0;
      win.lk = V(0.1, 2.3, -6);
      const h = this.hp(win);
      near.forEach((m, i) => {
        this.at(120 + i * 60, () => {
          m.lk = h;
          m.mood = 1;
          m.ex = { smile: 0.8 };
          // hands of the one right behind him would hang over his head: he claps when the winner is up
          if (m.st !== TRX.HALL.row2[1]) this.clap(m);
          // the body turns too, not only the head
          const a = Math.atan2(h.x - m.g.position.x, h.z - m.g.position.z),
            d = Math.atan2(Math.sin(a - m.y0), Math.cos(a - m.y0));
          m.ty = m.y0 + (m.st[1] < 4 ? clamp(d, -0.45, 0.45) : clamp(d, -0.18, 0.18));
        });
      });
      S.render(0);
      this.cam(this.eye(win, 14, 0, -0.1, 0.7), 0);
      this.cam(this.eye(win, 12.5, 0, -0.1, 0.7), 1.3);
      // "me?": a look at the neighbour and a shake of the head
      const nb = this.me || near.find(m => m.st === TRX.HALL.row[2]) || near[0];
      this.at(420, () => (win.lk = this.hp(nb)));
      this.at(1050, () => (win.lk = V(0.5, 1.6, -3)));
      await this.w(1350);
      win.exv = 5;
      win.mood = 1;
      win.ex = { smile: 1.4, aa: 0.24, up: 0.3 };
      win.lk = V(0.1, 1.72, -5);
      this.cam(this.eye(win, 14.5, 0, -0.1, 0.6), 0.9);
      await this.w(950);
      this.cam(this.eye(win, 25, 0, -0.28, 0.4), 1.1);
      await this.w(1050);
    });
    // he stands up
    await this.shot(async () => {
      win.ty = null;
      win.lk = V(0.1, 1.9, -6);
      win.play('m_sit_down_chair_01', { loop: false, at: 2.55, sp: -1.35, fade: 0.25 });
      this.at(1500, () => win.play('m_idle_neutral_01', { fade: 0.4 }));
      const z = TBL() ? 33 : 26;
      this.cam([Math.PI - 0.07, -0.12, z, 0.25], 0);
      this.cam([Math.PI - 0.07, TBL() ? -0.05 : -0.09, z + 3, 0.2], 1.4);
      const bk = near.find(m => m.st === TRX.HALL.row2[1]);
      if (bk) this.up(bk, 1);
      await this.w(1450);
    });
    // the runway
    await this.shot(async () => {
      this.toStage();
      this.light(1.1, 0.42, 1.1, 99);
      win.fy = 0;
      win.g.position.y = 0;
      win.go(
        [
          [0.9, -0.6],
          [0.35, -2.1],
          [0.06, -3.6],
          [0, -7.4],
        ],
        { v: 1.42, fade: 0 }
      );
      for (const m of this.F) {
        m.lk = win.g.position.clone().setY(1.6);
        m.fol = 1;
        this.clap(m);
      }
      GAS.claps(0.3);
      this.cam([0, 0.03, 60, 0], 0);
      this.cam([0, 0.02, 47, 0], 2.3);
      await this.w(2100);
    });
    // 6. the prize
    await this.shot(async () => {
      S.screen(await lift_);
      await this.prize();
    });
    await this.shot(async () => {
      // the whole hall is on its feet
      this.stand(0);
      this.hall(1);
      this.light(1.12, 0.3, 1, 99);
      // a phone has only the middle of the hall, so the camera stands closer
      const [a, z] = TBL() ? [0.16, 46] : [0.05, 27];
      this.cam([Math.PI - a, TBL() ? -0.07 : -0.13, z, 0], 0);
      this.cam([Math.PI + a * 0.6, TBL() ? -0.05 : -0.11, z - 3, 0], 2);
      this.ck = 9;
      await this.w(1700);
    });
    this.fin();
  },
  stand(d) {
    this.m.forEach((m, i) => {
      if ((!m.f && !m.h) || m.stage) return;
      setTimeout(() => this.S && this.up(m, i), d ? Math.random() * d : 0);
    });
  },
  toStage() {
    const w = this.N[0];
    this.hall(0);
    this.onst = 1;
    this.beams('way');
    w.reach = null;
    w.upper(null);
    w.path = null;
    w.walk = 0;
    w.ty = null;
    w.stage = 1;
    w.ex = { smile: 1.1, up: 0.15 };
    w.mood = 1;
    w.lk = null;
  },
  async prize() {
    const S = this.S,
      w = this.N[0],
      h = this.host,
      V = (x, y, z) => S.V(x, y, z);
    this.toStage();
    this.light(1.05, 0.32, 1.05, 99);
    this.beams('prize');
    this.ewt = 0;
    this.put(w, 0.12, -8.66);
    w.play('m_idle_neutral_01', { fade: 0, at: 1 });
    this.put(h, -0.62, -8.72, undefined, 0.5);
    h.play('m_idle_neutral_02', { fade: 0 });
    h.mood = 1;
    // from her hands into his
    this.pz = { x: -0.42, y: 1.14, z: -8.4 };
    this.hw = 1;
    this.hold(h);
    w.lk = V(-0.3, 1.35, -8.3);
    h.lk = V(0.1, 1.7, -8.5);
    this.cam([-0.035, -0.01, 15.5, 0.4], 0);
    this.cam([-0.02, -0.012, 14, 0.45], 1.6);
    await this.w(350);
    this.go({ x: 0.0, y: 1.18, z: -8.36 }, 0.7);
    await this.w(420);
    this.hw = 0;
    this.hold(w);
    this.go({ x: 0.1, y: 1.18, z: -8.36, w: 1 }, 0.5);
    this.at(200, () => {
      h.play('m_claphands_02', { fade: 0.4 });
      h.ty = 0.75;
    });
    await this.w(800);
    w.lk = V(0.1, 1.45, -8.2);
    w.ex = { smile: 1.4, aa: 0.15, up: 0.25 };
    await this.w(420);
    // up!
    const l = this.go({ x: 0.1, y: S.reachY(w) - 0.13, z: -8.62, w: 1 }, 0.42, 2);
    this.at(180, () => {
      w.lk = V(0, 2.2, 0);
      w.ex = { smile: 1.4, aa: 0.45, up: 0.4 };
      S.flash = 1.4;
      S.shake = 0.7;
      this.ck = 12;
      this.joy = 1;
      GAS.claps(0.42, 0.05);
      SFX.lvl(0.36);
      this.stand(650);
    });
    this.cam([-0.004, 0.014, 21, 0.25], 0.45);
    await l;
    this.cam([-0.004, 0.012, 17.5, 0.3], 1.5);
    await this.w(1450);
  },
  // the last picture: he is on the stage, the hall stands, the card comes in
  fin() {
    const S = this.S,
      w = this.N[0];
    this.sh++;
    this.fast = 0;
    this.done = 1;
    this.low('');
    if (w) {
      this.toStage();
      w.wait = 0;
      w.g.visible = true;
      this.put(w, 0.12, -8.66);
      if (w.n !== 'm_idle_neutral_01') w.play('m_idle_neutral_01', { fade: 0, at: 1 });
      this.mv = null;
      this.hw = 1;
      this.pz = { x: 0.1, y: S.reachY(w) - 0.13, z: -8.62 };
      this.hold(w);
      w.lk = S.V(0, 1.9, 0);
      w.ex = { smile: 1.4, aa: 0.24 };
      this.joy = 0.7;
    }
    if (this.host) {
      this.host.g.visible = true;
      this.put(this.host, -0.85, -8.8, undefined, 0.6);
      this.host.mood = 1;
      if (!/clap/.test(this.host.n || '')) this.host.play('m_claphands_02', { fade: 0 });
      this.ewt = this.ew = 0;
    }
    this.light(0.95, 0.32, 1, 99);
    this.beams('prize');
    this.stand(0);
    if (S.pp && !S.pp.visible) {
      S.pp.visible = true;
      S.pp.material.uniforms.uT.value = 2;
    }
    this.ck = 2.2;
    GAS.claps(0.2, 0.8);
    SFX.lvl(0.1);
    const side = TBL() ? 0.13 : 0.1;
    gaArt('lift', { r: this.e.w }).then(c => this.S === S && S.screen(c));
    this.cam([side + 0.03, 0.02, 33, 0], 0);
    this.cam([side, 0.03, 29, 0], 7);
    this.card();
  },
  // the coach of the year is the owner himself: he goes up to the stage
  async coach() {
    const S = this.S,
      e = this.e,
      V = (x, y, z) => S.V(x, y, z);
    await Promise.race([this.got, this.wait(8000)]);
    const m = this.me;
    if (!m) return;
    const c = await gaArt('mg', { mg: e.mg });
    await this.shot(async () => {
      S.screen(c);
      this.light(1.05, 0.3, 1.05, 99);
      m.wait = 0;
      m.reach = null;
      this.put(m, 0.15, -8.6);
      m.g.visible = true;
      m.mood = 1;
      m.lk = V(0, 1.7, 0);
      m.play(gaClip(m, 'idle_neutral_01'), { fade: 0 });
      this.host.play('m_claphands_02', { fade: 0 });
      this.host.g.rotation.y = 0.5;
      this.low(e.mg.n, `Тренер года, «${gaC(e.mg)}»`);
      GAS.claps(0.3, 0.1);
      this.ck = 5;
      S.flash = 1;
      this.cam([-0.02, 0.05, 40, 0], 0);
      this.cam([0.0, 0.03, 26, 0.15], 2.4);
      this.at(500, () => m.upper(gaClip(m, 'wave_01'), { at: 0.2, once: 1 }));
      await this.w(3100);
      this.low('');
    });
    this.ck = 0;
    m.upper(null);
    m.stage = 0;
    S.seat(m, m.st);
    m.bl.visible = false;
    this.sit(m, 5);
    this.clap(m);
    m.lk = this.look;
    m.ty = m.y0;
    this.host.play('m_idle_neutral_02', { fade: 0 });
    this.host.g.rotation.y = 0;
  },
  // ---------- the card ----------
  card() {
    const e = this.e,
      r = e.w,
      q = $('#gac'),
      s = $('#gas');
    this.done = 1;
    if (s) s.style.display = 'none';
    if (!q || q.firstChild) return;
    const N =
        r.m < 2
          ? []
          : r.ps === 'GK'
            ? [
                [r.m, plural(r.m, 'матч', 'матча', 'матчей')],
                [r.cs, 'без голов'],
                [gaR(r.r), 'оценка'],
              ]
            : [
                [r.m, plural(r.m, 'матч', 'матча', 'матчей')],
                [r.g, plural(r.g, 'гол', 'гола', 'голов')],
                [r.a, plural(r.a, 'передача', 'передачи', 'передач')],
                [gaR(r.r), 'оценка'],
              ],
      also = (t, x) => (x ? `<span><em>${t}</em>${esc(x === e.mg ? x.n : gaN(x))}</span>` : ''),
      [a, b] = gaTwo(gaN(r));
    q.innerHTML = `<div class="ga-cb">${gaPic(r, 'm', 620, '')}</div><div class="ga-cp">${tro('GOLD', '', 'data-flat="1"')}</div><div class="ga-ct"><em>${e.tr ? 'Пробный вечер' : `Золотой мяч ${gaY(e.y)}`}</em>${a ? `<i>${esc(a)}</i>` : ''}<b class="${b.length > 11 ? 'lng' : ''}">${esc(b)}</b><span class="ga-cc">${badge(C(r.ci), 's')}${esc(gaC(r))}${gaTr(r.t)}</span>${N.length ? `<div class="ga-cn">${N.map(([v, t]) => `<span><b>${v}</b>${t}</span>`).join('')}</div>` : ''}<div class="ga-ca">${also('2-е место', e.top3[1])}${also('3-е место', e.top3[2])}${also('Вратарь', e.gk)}${also('До 21 года', e.u21)}${also('Тренер', e.mg)}</div><div class="ga-cf"><button class="ga-bt w pri" data-a="gaN">Дальше</button></div></div>`;
    q.classList.add('on');
    mountTro();
    mountKl();
    if (NFO.on) NFO.set(q.querySelector('.pri'));
  },
  // ---------- the same steps without 3D ----------
  async flat() {
    const e = this.e,
      box = $('#gaa'),
      ld = $('#gald'),
      put = async (k, o, cl = '') => {
        const c = await gaArt(k, o);
        if (!this.on()) throw PRS;
        c.className = cl;
        const old = [...box.children];
        box.appendChild(c);
        requestAnimationFrame(() => c.classList.add('on'));
        setTimeout(() => old.forEach(x => x.remove()), 600);
      };
    $('#ga').classList.add('flat');
    await Promise.all([900, 300].map(w => document.fonts.load(gaFont(40, w), 'ЗОЛОТОЙ abc')));
    const st = (k, o, ms, f) =>
      this.shot(async () => {
        await put(k, o);
        if (ld) ld.remove();
        f && f();
        await this.w(ms);
      });
    await st('ttl', e, 2300, () => {
      GAS.pad(40);
      GAS.claps(0.1);
    });
    if (e.mg && e.mg.me) await st('mg', e, 2600, () => GAS.claps(0.3, 0.1));
    for (const r of e.top3.slice().sort((a, b) => hash(a.k + e.y) - hash(b.k + e.y)))
      await st('nom', { r }, 2400, () => GAS.claps(0.14));
    await st('wait', {}, 2600, () => {
      GAS.cut();
      GAS.claps(0, 0.2);
      GAS.roll(2.6);
    });
    await this.shot(async () => {
      GAS.cut();
      await this.w(2000);
    });
    await st('win', { r: e.w }, 3400, () => {
      GAS.win();
      GAS.claps(0.36, 0.05);
      const c = document.createElement('canvas');
      c.className = 'cf';
      box.after(c);
      confetti(c, ['#F6C453', '#FFE7A8', '#D9972B', '#FFD66E']);
    });
    if (ld) ld.remove();
    if (this.jump) await put('win', { r: e.w });
    this.card();
  },
  // ---------- start and end ----------
  async run(a) {
    const tk = ++this.k;
    this.e = a.tr ? gaTrial() : gaOf(a.y ?? G.gal);
    if (!this.e) return ACT.gaN();
    Object.assign(this, {
      S: null,
      m: [],
      F: [],
      R: [],
      N: [],
      me: null,
      host: null,
      hd: null,
      mv: null,
      cm: null,
      ev: null,
    });
    Object.assign(this, {
      sh: 0,
      fast: 0,
      jump: 0,
      done: 0,
      joy: 0,
      ck: 0,
      hw: 0,
      et: 0,
      eo: 0,
      ewt: 0,
      ew: 0,
      onst: 0,
      look: null,
    });
    this.lt = { uDim: 1, uGold: 0, uArt: 1 };
    this.pz = { x: 0, y: 0, z: 0 };
    GAS.start();
    SFX.on();
    SFX.lvl(0.03);
    const t = $('#gat');
    if (t) t.textContent = this.e.tr ? 'Пробный вечер' : `Сезон ${gaY(this.e.y)}`;
    try {
      if (SET.p3 === 0 || a.flat) return await this.flat();
      await this.load();
      const w = $('#gald');
      if (w) {
        w.classList.add('off');
        setTimeout(() => w.remove(), 700);
      }
      this.t0 = performance.now();
      this.fill().catch(x => x !== PRS && console.warn('gala', x));
      await this.show();
      if (this.jump && !this.done) this.fin();
    } catch (e) {
      if (e === PRS) return;
      console.warn('gala 3d', e);
      if (tk !== this.k || !this.on()) return;
      this.free();
      const h = $('#pr3');
      if (h) h.innerHTML = '';
      try {
        await this.flat();
      } catch (x) {
        if (x !== PRS) console.warn('gala flat', x);
      }
    }
  },
  free() {
    const s = this.S;
    this.S = null;
    if (s)
      try {
        s.free();
      } catch (e) {}
    this.m = [];
    this.F = [];
    this.R = [];
    this.N = [];
    this.me = this.host = this.hd = this.ev = null;
  },
  close() {
    this.k++;
    this.free();
    GAS.end();
    SFX.off();
    for (const n in GSB) delete GSB[n];
    if (this.wt) this.wt();
  },
});
SCR.gala = a => (G && (a.tr || gaOf(a.y ?? G.gal)) ? GAL.html(a) : SCR.hub({ t: 'main' }));
SCR.gala.after = a => {
  if ($('#ga')) GAL.run(a);
};
ACT.gaS = () => {
  GAL.jump = 1;
  GAL.tap();
};
document.addEventListener('pointerdown', e => {
  if (cur().s === 'gala' && !e.target.closest('button')) GAL.tap();
});
window.addEventListener('resize', () => {
  if (GAL.S) GAL.fit();
});
{
  const f = back;
  back = () => {
    if (cur().s !== 'gala' || $('.modal')) return f();
    GAL.done ? ACT.gaN() : ACT.gaS();
    return true;
  };
}
{
  // own songs of the player do not sound over the evening
  const f = MUS.on;
  MUS.on = function () {
    return cur().s !== 'gala' && f.call(this);
  };
}
