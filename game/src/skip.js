'use strict';
// ---------- skipping many days: to a date, to the next match, to the end of the season ----------
let SK = null;
const SKD = { m: 1, l: 1, o: 1, i: 0, c: 1, r: 1 },
  sk = k => (SET.sk || {})[k] ?? SKD[k];
function skTargets() {
  const d = G.d,
    y = G.y,
    o = [],
    nf = userFx() || nextFx(G.u.club, d),
    A = (t, n) => {
      if (t > d && !o.some(x => x[0] === t)) o.push([t, n]);
    };
  if (nf && nf.d > d) A(nf.d, `До матча с «${cn(nf.h === G.u.club ? nf.a : nf.h)}»`);
  A(d + 7, 'На неделю');
  A(d + 30, 'На месяц');
  const w = [
    [D(y, 9, 1), 'До закрытия летнего окна'],
    [D(y + 1, 1, 1), 'До открытия зимнего окна'],
    [D(y + 1, 2, 2), 'До закрытия зимнего окна'],
  ].find(x => x[0] > d);
  if (w) A(...w);
  const eu = G.fx.find(f => !f.s && f.d > d + 3 && EUR[f.k] && (f.h === G.u.club || f.a === G.u.club));
  if (eu) A(eu.d, `До матча: ${kName(eu.k)}`);
  A(D(y + 1, 7, 1), 'До конца сезона');
  return o;
}
const skDays = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
SCR.skip = a => {
  if (a.st === 'run') return skRunH();
  if (a.st === 'sum') return skSumH();
  const L = skTargets();
  if (a.d && !L.some(x => x[0] === a.d) && a.d > G.d) L.unshift([a.d, 'До выбранного дня']);
  const sg = (k, n, x, o) =>
    `<div class="li" style="flex-wrap:wrap;gap:.35rem"><span class="g" style="min-width:9rem"><b class="b6">${n}</b><br><span class="sm mut">${x}</span></span><div class="chips">${o.map(([v, t]) => `<button class="ch ${sk(k) === v ? 'on' : ''}" data-a="skS:${k}:${v}">${t}</button>`).join('')}</div></div>`;
  return `<div class="scr">${top_('Перемотка', `<span class="sm mut">Сегодня ${fdy(G.d)}</span>`)}<div class="main"><div class="pan g"><div class="sc" data-k="skt">${L.map(([d, n], i) => `<button class="li ${i ? '' : 'pri'}" style="min-height:${TN(3, 3.7)}rem" data-a="skGo:${d}"><i class="mi" style="flex:none">${IC.skip}</i><span class="g" style="min-width:0"><b class="b6 el" style="display:block;font-size:1rem">${esc(n)}</b><span class="sm mut">${fdy(d)}</span></span><b class="sm">${skDays(d - G.d)}</b></button>`).join('')}</div></div>
 <div class="pan" style="width:${TN(20, 25)}rem;flex:none"><div class="ph"><h3>По дороге</h3></div><div class="sc" data-k="sks">${sg(
   'm',
   'Мои матчи',
   'Ассистент сыграет их по вашей схеме',
   [
     [1, 'Рассчитать'],
     [0, 'Остановиться'],
   ]
 )}${sg('r', 'Ротация', 'Уставших меняют свежие', [
   [1, 'Да'],
   [0, 'Нет'],
 ])}${sg('c', 'Контракты', 'Помощник продлит их ключевым игрокам', [
   [1, 'Да'],
   [0, 'Нет'],
 ])}${sg('l', 'Важные письма', 'Просьбы игроков, события, вакансии', [
   [1, 'Остановиться'],
   [0, 'Пропустить'],
 ])}${sg('o', 'Предложения по игрокам', 'От других клубов', [
   [1, 'Остановиться'],
   [0, 'Пропустить'],
 ])}${sg('i', 'Травма игрока основы', '', [
   [1, 'Остановиться'],
   [0, 'Пропустить'],
 ])}</div></div></div></div>`;
};
ACT.skS = (k, v) => {
  SET.sk = { ...SKD, ...(SET.sk || {}), [k]: +v };
  saveSet();
  render(1);
};
ACT.skGo = d => {
  d = +d;
  if (d <= G.d || ADV.on) return;
  SK = {
    on: 1,
    club: G.u.club,
    to: d,
    from: G.d,
    y: G.y,
    lg: uc().lg,
    log: [],
    ren: [],
    inj: [],
    news: [],
    mid: G.mid,
    tr: G.u.troph.length,
    why: '',
    tl: G.tlog[0],
  };
  SK.skM = sk('m');
  NAV = [
    { s: 'hub', a: { t: 'main' } },
    { s: 'skip', a: { st: 'run' } },
  ];
  render();
  setTimeout(skTick, 60);
};
ACT.skStop = () => {
  if (SK && SK.on) SK.stop = 'Вы остановили перемотку';
};
// the assistant plays the match: same scheme, tired players rest, your line-up is kept for later
function simAuto(f) {
  const t = G.u.tac;
  fixTac();
  if (!sk('r')) {
    const r = quickSim(f);
    applyResult(f, r);
    return r;
  }
  const k = [t.xi.slice(), t.sub.slice()],
    a = autoXI(uc(), t.f, restOf(uc(), 0.8));
  t.xi = a.xi;
  t.sub = a.sub;
  const r = quickSim(f);
  applyResult(f, r);
  t.xi = k[0];
  t.sub = k[1];
  return r;
}
function autoRenew() {
  const c = uc();
  for (const id of c.sq.slice()) {
    const p = P(id);
    if (p.loan || p.pre || p.ctr - G.d > 260 || rankIn(p) > 17 || ageOf(p, G.d) > 35 || p.mor < 28) continue;
    const w = wantOf(p, 1);
    if (wageBill(c) - p.w + w.w > wageCap() * 1.04 || w.b > c.tb) continue;
    p.w = w.w;
    p.ctr = D(yr(G.d) + w.y, 6, 30);
    p.mor = clamp(p.mor + 8, 5, 99);
    p.tkc = 0;
    c.tb -= w.b;
    fin('sign', -w.b);
    G.inbox.forEach(m => {
      if (m.a && m.a.t === 'renew' && m.a.p === id) m.a = null;
    });
    if (SK) SK.ren.push(id);
    fdCtr(p);
  }
}
function skStep() {
  const u = G.u;
  if (G.d >= SK.to) return (SK.end = 'Готово');
  const f = userFx();
  if (f) {
    if (!sk('m')) return (SK.end = 'Сегодня ваш матч');
    const r = simAuto(f),
      i = f.h === u.club ? 0 : 1;
    SK.log.push({
      k: f.k,
      r: rName(f),
      h: f.h,
      a: f.a,
      s: r.s.slice(),
      p: r.p,
      g: r.p && r.s[0] === r.s[1] ? 0 : r.s[i] - r.s[1 - i],
      d: G.d,
      ko: f.ko,
    });
  }
  const b = G.mid,
    y = G.y;
  if (sk('c') && dm(G.d) === 1 && mo(G.d) !== 7) autoRenew();
  endDay();
  if (G.ch && G.ch.sh) return (SK.end = G.ch.r > 0 ? 'Вызов пройден' : 'Вызов завершён');
  if (u.sacked) return (SK.end = u.sacked === 2 ? 'Клуб вылетел' : 'Вас уволили');
  if (G.y !== y) return (SK.end = 'Сезон завершён');
  for (const m of G.inbox) {
    if (m.id <= b) break;
    if (m.f === 'Врач команды' && m.t.startsWith('Травма')) {
      SK.inj.push(m.t.replace(/^Травма[^:]*: /, ''));
      if (sk('i') && u.tac.xi.some(i => i != null && inj(P(i)))) SK.end = 'Травма игрока основы';
    }
    if (m.f === 'Новости' || m.f === 'Новости трансферов')
      SK.news.unshift(m.t.endsWith('победитель') ? m.x : m.t);
    if (m.a && !m.r) {
      if (m.a.t === 'offer') {
        if (sk('o')) SK.end = 'Предложение по игроку';
      } else if (
        ['talk', 'renew', 'job', 'ev', 'pst'].includes(m.a.t) &&
        sk('l') &&
        !(m.a.t === 'renew' && sk('c'))
      )
        SK.end = 'Важное письмо: ' + m.t;
    }
  }
  if (SK.news.length > 12) SK.news.length = 12;
  if (!SK.end && sk('l') && kbDue()) SK.end = 'Вас ждёт президент';
  if (SK.stop) SK.end = SK.stop;
}
function skTick() {
  if (!SK || !SK.on) return;
  const t = performance.now();
  while (!SK.end && performance.now() - t < 55) skStep();
  if (SK.end) {
    SK.on = 0;
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'skip', a: { st: 'sum' } },
    ];
    saveGame();
    render();
    return;
  }
  skDraw();
  setTimeout(skTick, 16);
}
const skRow = x =>
  `<div class="row sm skr"><i class="${x.g > 0 ? 'W' : x.g < 0 ? 'L' : 'D'}"></i>${badge(C(x.h), 's')}<b class="cd">${x.s[0]}:${x.s[1]}</b>${badge(C(x.a), 's')}<span class="g ell mut">${x.ko && x.r ? `${EUR[x.k] ? EUR[x.k].s : kName(x.k)}, ${x.r}` : EUR[x.k] ? EUR[x.k].s : kName(x.k)}</span><span class="mut">${fds(x.d)}</span></div>`;
function skBody() {
  const c = uc(),
    q = clamp((G.d - SK.from) / (SK.to - SK.from), 0, 1),
    tb = table(c.lg),
    me = tb.findIndex(x => x.c === c.i),
    s = clamp(me - 3, 0, Math.max(0, tb.length - 7));
  return `<div class="skd"><span class="wd">${dm(G.d)}</span><span><b class="wd">${MONN[mo(G.d) - 1]}</b><br><span class="mut">${yr(G.d)}, осталось ${skDays(Math.max(0, SK.to - G.d))}</span></span></div><div class="skp"><i style="width:${(q * 100).toFixed(1)}%"></i></div>
 <div class="row g" style="align-items:stretch;gap:.7rem;min-height:0"><div class="pan" style="flex:1.15 1 0;min-width:0"><div class="ph"><h3 class="ell">Матчи «${esc(cn(c))}»</h3></div><div class="pd col" style="gap:.3rem;overflow:hidden">${SK.log.slice(-TN(7, 11)).reverse().map(skRow).join('') || '<span class="mut sm">Пока без матчей</span>'}</div></div>
 <div class="pan" style="flex:1 1 0;min-width:0"><div class="ph"><h3 class="ell">${kName(c.lg)}</h3></div><table class="t sm">${tb
   .slice(s, s + TN(6, 8))
   .map(
     (x, i) =>
       `<tr class="${x.c === c.i ? 'me' : ''}"><td class="num">${s + i + 1}</td><td><span class="row" style="gap:.35rem">${badge(C(x.c), 's')}<span class="ell">${esc(cn(x.c))}</span></span></td><td class="r num mut">${x.p}</td><td class="r num"><b>${x.pts}</b></td></tr>`
   )
   .join('')}</table></div>
 <div class="pan" style="flex:1 1 0;min-width:0"><div class="ph"><h3>Новости</h3></div><div class="pd col sm" style="gap:.4rem;overflow:hidden">${
   SK.news
     .slice(0, TN(6, 9))
     .map(t => `<span class="ell">${esc(t)}</span>`)
     .join('') || '<span class="mut">Всё спокойно</span>'
 }</div></div></div>`;
}
function skRunH() {
  return `<div class="scr">${top_('Перемотка', '<button class="b w pri" data-a="skStop">Остановить</button>', 1)}<div class="main skm" id="skb">${skBody()}</div></div>`;
}
function skDraw() {
  const e = $('#skb');
  if (e) e.innerHTML = SET.nv ? uSkB() : skBody();
}
function skSumH() {
  const L = SK.log,
    w = L.filter(x => x.g > 0).length,
    l = L.filter(x => x.g < 0).length,
    d = L.length - w - l,
    c = uc(),
    pos = G.tb[c.lg] && G.tb[c.lg][c.i] && G.tb[c.lg][c.i][0] ? posIn(c.lg, c.i) : 0,
    T = G.u.troph.slice(SK.tr),
    gf = sum(L, x => x.s[x.h === SK.club ? 0 : 1]),
    ga = sum(L, x => x.s[x.h === SK.club ? 1 : 0]),
    mv = G.tlog.filter(x => (x.f === c.i || x.t === c.i) && x.d >= SK.from);
  return `<div class="scr">${top_(esc(SK.end || 'Готово'), `<span class="sm mut">${fdy(SK.from)} – ${fdy(G.d)}</span><button class="b w pri" data-a="skEnd">Дальше</button>`, 1)}<div class="main"><div class="pan" style="width:${TN(14, 17)}rem"><div class="pd col" style="padding-top:.9rem;gap:.7rem">${
    L.length
      ? `<div class="row" style="gap:1.1rem">${[
          [w, plural(w, 'победа', 'победы', 'побед')],
          [d, plural(d, 'ничья', 'ничьи', 'ничьих')],
          [l, plural(l, 'поражение', 'поражения', 'поражений')],
        ]
          .map(
            ([v, n]) =>
              `<div><b class="huge" style="font-size:1.8rem">${v}</b><br><span class="sm mut">${n}</span></div>`
          )
          .join('')}</div><div class="sm">Голы: ${gf}:${ga}</div>`
      : '<p>Матчей за это время не было.</p>'
  }${pos && !G.sum ? `<div class="sm">${kName(c.lg)}: <b class="b6">${pos}-е место</b></div>` : ''}${T.length ? `<div class="row" style="gap:.5rem;flex-wrap:wrap">${T.map(t => `<span class="tmi">${tro(t.k, '', 'data-flat="1"')}</span><b class="b6 good">${kName(t.k)}</b>`).join('')}</div>` : ''}${
    SK.ren.length
      ? `<div class="sm"><b class="b6">Продлены контракты:</b> ${[...new Set(SK.ren)]
          .map(P)
          .filter(Boolean)
          .map(p => esc(sn(p)))
          .join(', ')}</div>`
      : ''
  }${SK.inj.length ? `<div class="sm"><b class="b6">Травмы:</b> ${[...new Set(SK.inj)].slice(0, 8).map(esc).join(', ')}</div>` : ''}${
    mv.length
      ? `<div class="sm"><b class="b6">Переходы:</b> ${mv
          .slice(0, 6)
          .map(
            x =>
              `${esc(SET.cyr && x.ru ? x.ru : x.n)} (${x.t === c.i ? 'пришёл' : 'ушёл'}${x.l ? ', аренда' : x.fee ? ', ' + money(x.fee) : ''})`
          )
          .join(', ')}</div>`
      : ''
  }</div></div>
 <div class="pan g" style="flex-grow:1.3"><div class="ph"><h3>Сыгранные матчи</h3></div><div class="sc pd col" data-k="skl" style="gap:.35rem">${L.slice().reverse().map(skRow).join('') || '<span class="mut sm">Нет матчей</span>'}</div></div><div class="pan g"><div class="ph"><h3>Главные новости</h3></div><div class="sc pd col sm" data-k="skn" style="gap:.45rem">${SK.news.map(t => `<span>${esc(t)}</span>`).join('') || '<span class="mut">Новостей нет</span>'}</div></div></div></div>`;
}
ACT.skEnd = () => {
  SK = null;
  if (G.ch && G.ch.sh) NAV = [{ s: 'che', a: {} }];
  else if (G.u.sacked) NAV = [{ s: 'jobs', a: {} }];
  else if (G.cer && G.cer.length) NAV = [{ s: 'cer', a: {} }];
  else if (G.sum)
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'sum', a: {} },
    ];
  else NAV = [{ s: 'hub', a: { t: 'main' } }];
  render();
};
