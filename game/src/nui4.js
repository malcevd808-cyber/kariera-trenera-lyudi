'use strict';
// ---------- the new look: season (tables, cups, scorers, calendar, awards) and office (goals, money, career, jobs, mail) ----------
Object.assign(USS, {
  tables: 'comp',
  cups: 'comp',
  stats: 'comp',
  cal: 'comp',
  awards: 'comp',
  tow: 'comp',
  goals: 'of',
  fin: 'of',
  mgr: 'of',
  mgrs: 'of',
  jobsm: 'of',
  jobs: 'of',
});
const uPts = n => `${n} ${plural(n, 'очко', 'очка', 'очков')}`,
  uMat = n => `${n} ${plural(n, 'матч', 'матча', 'матчей')}`,
  uDg = (v, c = '') => `<b class="wd ${c}">${v}</b>`;
// a big crest with the name of the club under it
const uCr = (c, s, w) =>
  `<div class="u-cr">${badge(c)}<div class="wd" style="${uFit(cn(c), w || TN(15, 19), TN(1.15, 1.55))}">${esc(cn(c))}</div><span class="m">${s}</span></div>`;
const uLgS = k => (LG[k] && G.tb[k] ? kName(k) : lgN(k));

// ---------- match: crests, score, goals, stadium ----------
const uEv = f => {
  const L = f.det ? f.det.ev.filter(e => e.t === 'g' || e.t === 'r') : [],
    s = i =>
      L.filter(e => !!e.i === !!i)
        .map(
          e =>
            `<p>${e.m}′ ${P(e.p) ? esc(sn(P(e.p))) : ''}${e.t === 'r' ? ' <span class="bad">удаление</span>' : e.pen ? ' (пен.)' : ''}${e.a != null && P(e.a) ? ` <span class="m">(${esc(sn(P(e.a)))})</span>` : ''}</p>`
        )
        .join('');
  return L.length ? `<div class="u-ev"><div>${s(0)}</div><div>${s(1)}</div></div>` : '';
};
// o.f2: the second leg of a cup tie
function uMt(f, o = {}) {
  const h = C(f.h),
    a = C(f.a),
    f2 = o.f2,
    w = TN(7, 8.6),
    nf = uFit([cn(h), cn(a)].sort((x, y) => uTw(y) - uTw(x))[0], w, TN(0.8, 0.95)),
    me = f.h === G.u.club || f.a === G.u.club,
    fu = f2 && f.s && !f2.s ? f2 : f,
    pen = (f2 || f).p;
  return `<div class="u-mt"><p>${o.nk ? '' : `<b>${kName(f.k)}</b>`}<span class="m">${[rName(f), fdy(f.d)].filter(Boolean).join(', ')}</span></p><div class="u-mv">${badge(h)}<b class="wd">${f.s ? f.s[0] + ':' + f.s[1] : fds(f.d)}</b>${badge(a)}</div><div class="u-mn3"><button data-a="uGc:${h.i}" class="wd" style="${nf}">${esc(cn(h))}</button><button data-a="uGc:${a.i}" class="wd" style="${nf}">${esc(cn(a))}</button></div>${f2 ? `<p class="u-l3"><span>Ответный матч</span><b>${f2.s ? f2.s[1] + ':' + f2.s[0] : fd(f2.d)}</b></p>` : ''}${pen ? `<p class="u-l3"><span>Пенальти</span><b>${f2 ? pen[1] + ':' + pen[0] : pen[0] + ':' + pen[1]}</b></p>` : ''}${uEv(f)}${venue(f) || f.att ? `<p class="m">${[esc(venue(f)), f.att && 'зрителей ' + f.att.toLocaleString('ru')].filter(Boolean).join(', ')}</p>` : ''}${me && !fu.s && fu.d > G.d ? `<button class="u-bt w" data-a="skD:${fu.d}">Перемотать до матча</button>` : ''}</div>`;
}
const uTw = t => {
  uFit(t, 9, 9);
  return UFT.get('9' + String(t).toUpperCase());
};
ACT.uGc = i => {
  closeM();
  if (+i === G.u.club) go('squad');
  else go('club', { id: +i });
};
{
  const o = ACT.fxI;
  ACT.fxI = i => {
    if (!SET.nv) return o(i);
    modal(uMt(G.fx[+i]) + '<button class="u-bt" data-a="closeM">Закрыть</button>');
    $('.modal').classList.add('u-mw');
  };
  const s = ACT.cmpS;
  ACT.cmpS = () => {
    if (!SET.nv) return s();
    const c = G.u.club;
    uSheet(
      'Выбрать турнир',
      compList().map(k => {
        const r = LG[k] ? (C(c).lg === k ? posIn(k, c) + '-е место' : '') : reached(k, c);
        return {
          n: kName(k),
          s: LG[k]
            ? r
            : r === 'W'
              ? 'наш трофей'
              : r
                ? RN[r]
                : G.cp[k] && G.cp[k].teams?.includes(c)
                  ? 'участвуем'
                  : '',
          on: k === (stComp(cur()) || cur().a.id),
          f: () => compGo(k),
        };
      })
    );
  };
}

// ---------- frame of the results: one for every tournament ----------
const URS = { PO: 'Плей-офф', R64: '1 раунд', R32: '1/16', R16: '1/8', QF: '1/4', SF: '1/2', F: 'Финал' };
function uCoT(k, on) {
  const L = [];
  if (LG[k] || EUR[k]) L.push(['Таблица', 'tables:' + k, 't']);
  if (!LG[k])
    for (const r of G.cp[k].t === 'eur' ? euRounds(k) : G.cp[k].rn)
      if (r !== 'PO' || k !== 'ACL') L.push([URS[r] || r, `cups:${k}:${r}`, r]);
  if (LG[k] || TBL()) L.push(['Бомбардиры', 'stats:' + k, 's']);
  U.ci = L.findIndex(x => x[2] === on);
  return L.map(([n, a, q], i) => [n, `uCo:${i}:${a}`, q === on]);
}
ACT.uCo = (i, s, k, r) => {
  U.dir = Math.sign(+i - U.ci);
  rep(s, { id: k, ...(r && typeof r === 'string' ? { x: r } : {}) });
};
const uCoP = (k, on, o) =>
  uPage({
    t: kName(k),
    k: 'co' + k,
    pic: compPic(k),
    tabs: uCoT(k, on),
    foot: [
      ['B', 'Назад', 'back'],
      ['Y', 'Выбрать турнир', 'cmpS'],
      ['', 'Предыдущий', 'cmp:-1'],
      ['', 'Следующий', 'cmp:1'],
      !LG[k] && !TBL() && on !== 's' ? ['X', 'Бомбардиры', 'go:stats:' + k] : ['X', 'Календарь', 'go:cal'],
    ],
    ...o,
  });

// ---------- table ----------
// zones: [first place, name, colour]
function uZon(k, n) {
  const l = LG[k],
    e = EPL[k],
    Z = [];
  if (l) {
    if (l.t === 1) {
      if (e)
        Z.push(
          [0, 'Лига чемпионов', 'uz1'],
          [e[0], 'Лига Европы', 'uz2'],
          [e[0] + e[1], 'Лига конференций', 'uz4'],
          [e[0] + e[1] + e[2], 'Середина', '']
        );
      else if (l.c === 'KSA') Z.push([0, 'Лига чемпионов АФК', 'uz1'], [5, 'Середина', '']);
      else Z.push([0, 'Чемпион', 'uz1'], [1, 'Остальные', '']);
      if (l.rel) Z.push([n - l.rel, 'Вылет', 'uz3']);
    } else Z.push([0, 'Выход в высший дивизион', 'uz1'], [3, 'Остаются', '']);
  } else if (k === 'ACL')
    Z.push([0, '1/8 финала', 'uz1'], [8, '1/8 финала, вторая корзина', 'uz2'], [16, 'Вылет', 'uz3']);
  else Z.push([0, '1/8 финала', 'uz1'], [8, 'Стыковые матчи', 'uz2'], [24, 'Вылет', 'uz3']);
  return Z;
}
// last five matches of a club in a tournament
const uF5 = (k, c) =>
  G.fx
    .filter(f => f.s && f.k === k && (f.h === c || f.a === c))
    .sort((a, b) => a.d - b.d)
    .slice(-5)
    .map(f => {
      const i = f.h === c ? 0 : 1,
        d = f.s[i] - f.s[1 - i];
      return d > 0 ? 'В' : d < 0 ? 'П' : 'Н';
    });
const uFo5 = L =>
  `<span class="u-f5">${L.map(x => `<i class="${x === 'В' ? 'up' : x === 'П' ? 'dn' : 'm'}">${x}</i>`).join('')}</span>`;
const uTbK = () => cur().a.id || uc().lg;
function uTbS(c) {
  const k = uTbK(),
    t = table(k),
    i = t.findIndex(x => x.c === c),
    x = t[i],
    nx = G.fx
      .filter(f => !f.s && f.k === k && f.d >= G.d && (f.h === c || f.a === c))
      .sort((a, b) => a.d - b.d)[0],
    F = uF5(k, c),
    z = uZon(k, t.length)
      .filter(y => y[0] <= i)
      .pop();
  return `${uCr(C(c), `${i + 1}-е место, ${uPts(x.pts)}`)}<div class="u-dd">${uF3([
    TBL() && ['Зона', z[1]],
    ['Забито и пропущено', `${x.gf}:${x.ga}`],
    F.length && ['Последние матчи', uFo5(F)],
    nx && [
      TN('Дальше', 'Следующий матч'),
      `<span class="u-ne">${fds(nx.d)}, ${nx.h === c ? 'дома' : 'в гостях'} ${badge(C(nx.h === c ? nx.a : nx.h))}</span>`,
    ],
  ])}${TBL() ? `<button class="u-bt w" data-a="uGc:${c}">${c === G.u.club ? 'Наш состав' : 'Открыть клуб'}</button>` : ''}</div>`;
}
U.side.tb = id => {
  const e = $('#uSd');
  if (!e) return;
  e.innerHTML = uTbS(id);
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
};
U.open.tb = id => ACT.uGc(id);
U.act.tb = U.open.tb;
uReg(
  'tables',
  a => {
    const k = a.id || uc().lg,
      t = table(k),
      Z = uZon(k, t.length),
      n = v => v,
      o = {
        lead: [
          [TN(1.5, 1.4), x => `<span class="num">${t.indexOf(x) + 1}</span>`, '№'],
          [1.6, x => badge(C(x.c))],
        ],
        c: [
          ['', 'И', x => n(x.p), TN(1.7, 1.7)],
          ['', 'В', x => n(x.w), TN(1.7, 1.7)],
          ['', 'Н', x => n(x.d), TN(1.7, 1.7)],
          ['', 'П', x => n(x.l), TN(1.7, 1.7)],
          ['', 'РМ', x => (x.gf > x.ga ? '+' : x.gf < x.ga ? '−' : '') + Math.abs(x.gf - x.ga), TN(2.2, 2.1)],
          ['', 'Очки', x => `<b>${x.pts}</b>`, TN(2.5, 2.3)],
        ],
      };
    if (U.tk !== k) {
      U.tk = k;
      U.sel.tb = G.u.club;
      U.see = 1;
    }
    uKeep('tb', t, x => x.c);
    const w = uNw(o);
    o.nm = ['Клуб', x => uNm(cn(x.c), w)];
    return uCoP(k, 't', {
      cls: 'u-sq u-tbl',
      b: `${uTab({
        ...o,
        k: 'tb',
        sk: 'tb' + k,
        L: t,
        id: x => x.c,
        rc: x => (x.c === G.u.club ? 'me' : '') + ' ' + (Z.filter(z => z[0] <= t.indexOf(x)).pop()[2] || ''),
        g: (x, i) => {
          const z = Z.find(z => z[0] === i);
          return z ? `<p class="u-gh ${z[2]}">${z[1]}</p>` : '';
        },
      })}<div class="u-sd" id="uSd">${uTbS(U.sel.tb)}</div>`,
    });
  },
  () => {
    uMvAll();
    uSeeP();
  }
);
// the same as uSee, but the rows are mixed with headings
function uSeeP() {
  const e = U.see && $('.u-sl .u-rw.on'),
    b = $('.u-sl');
  if (e) b.scrollTop = Math.max(0, e.offsetTop - (b.clientHeight - e.offsetHeight) / 2);
  U.see = 0;
}

// ---------- cups: pairs of a round on the left, the chosen one on the right ----------
const uCu = { F: [], f2: f => (f.leg === 1 ? uCu.F.find(y => y.l1 === f.id) : null) };
const uTie = i => {
  const f = G.fx[i];
  return uMt(f, { f2: uCu.f2(f), nk: 1 });
};
U.side.cu = id => {
  const e = $('#uSd');
  if (!e) return;
  e.innerHTML = uTie(id);
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
};
U.open.cu = U.act.cu = () => {};
uReg(
  'cups',
  a => {
    const k = a.id && G.cp[a.id] ? a.id : 'CUP_' + LG[uc().lg].c,
      cp = G.cp[k],
      all = cp.t === 'eur' ? euRounds(k) : cp.rn,
      by = r => G.fx.filter(f => f.k === k && f.r === r),
      has = all.filter(r => by(r).length),
      r =
        a.x && all.includes(a.x)
          ? a.x
          : has.find(r => by(r).some(f => !f.s)) || has[has.length - 1] || all[0],
      F = (uCu.F = by(r)),
      T = F.filter(f => f.leg !== 2),
      win = f => {
        const s = f.leg === 1 ? uCu.f2(f) : f;
        return s && s.s ? (s.l1 != null ? tieWinner(s) : winnerOf(s)) : null;
      },
      h = {
        r:
          cp.w != null
            ? `<span class="u-n u-own">${badge(C(cp.w))}${TN('', 'Победитель: ')}${esc(cn(cp.w))}</span>`
            : '',
      };
    if (!F.length)
      return uCoP(k, r, {
        ...h,
        cls: 'u-emc',
        b: `<div class="u-cu2">${tro(k, '', 'data-flat="1"')}</div><div class="u-et"><b class="wd">${RN[r]}</b><p>Пары определятся после ${cp.t === 'eur' && r === all.find(x => x !== 'PO' || k !== 'ACL') ? 'общего этапа' : 'предыдущего раунда'}.</p></div>`,
      });
    if (r === 'F') {
      const f = F[0],
        w = win(f),
        S = (c, x) =>
          `<button data-a="uGc:${c.i}" class="${w != null && w !== c.i ? 'out' : ''}">${badge(c)}<b class="wd" style="${uFit(cn(c), TN(12, 13.6), TN(1.15, 1.5))}">${esc(cn(c))}</b><span class="m">${w === c.i ? 'Победитель' : x}</span></button>`;
      return uCoP(k, r, {
        ...h,
        cls: 'u-fnl',
        b: `${S(C(f.h), 'Финалист')}<div>${tro(k, '', 'data-flat="1"')}<b class="wd u-fs">${f.s ? f.s[0] + ':' + f.s[1] : fd(f.d)}</b>${f.p ? `<span>пенальти ${f.p[0]}:${f.p[1]}</span>` : ''}<span class="m">${[f.s && fd(f.d), esc(venue(f)), f.att && 'зрителей ' + f.att.toLocaleString('ru')].filter(Boolean).join(', ')}</span>${uEv(f)}${!f.s && f.d > G.d && (f.h === G.u.club || f.a === G.u.club) ? `<button class="u-bt w" data-a="skD:${f.d}">Перемотать до матча</button>` : ''}</div>${S(C(f.a), 'Финалист')}`,
      });
    }
    const me = f => f.h === G.u.club || f.a === G.u.club;
    T.sort((x, y) => me(y) - me(x));
    uKeep('cu', T);
    const w = (uLw() - TN(8.4, 8.6)) / 2,
      sc = f => (f.s ? `${f.s[0]}:${f.s[1]}` : fds(f.d)),
      nm = (f, c, x) =>
        `<span class="${x} ${win(f) === c ? 'b6' : win(f) != null ? 'm' : ''}">${uNm(cn(c), w)}</span>`;
    return uCoP(k, r, {
      ...h,
      cls: 'u-sq u-cup',
      b: `<div class="u-ls"><div class="sc u-sl" data-k="cu${k}${r}">${uRows(
        T.map(f => {
          const f2 = uCu.f2(f);
          return `<button class="u-rw ${f.id === U.sel.cu ? 'on pri' : ''} ${me(f) ? 'me' : ''}" data-a="uRow:cu:${f.id}">${nm(f, f.h, 'e')}${badge(C(f.h))}<span class="c">${f2 ? `<b>${f.s ? sc(f) : '–'}</b><small>${f2.s ? f2.s[1] + ':' + f2.s[0] : fds(f.s ? f2.d : f.d)}</small>` : `<b>${sc(f)}</b>${f.p ? `<small>пен. ${f.p[0]}:${f.p[1]}</small>` : ''}`}</span>${badge(C(f.a))}${nm(f, f.a, '')}</button>`;
        })
      )}</div></div><div class="u-sd" id="uSd">${uTie(U.sel.cu)}</div>`,
    });
  },
  () => uMvAll()
);

// ---------- scorers ----------
function uStS(p) {
  const x = (G.sc[uTbK()] || {})[p.id];
  return `${uId(p, { s: p.c != null ? esc(cn(p.c)) : 'Свободный агент' })}<div class="u-dd">${uFx([
    [x[2], 'Матчи'],
    [x[0], 'Голы'],
    [x[1], 'Пасы'],
    [x[2] ? uR1(x[3] / x[2]) : '–', 'Оценка'],
  ])}${
    TBL()
      ? uF3([
          ['Возраст', uAge(p)],
          ['Цена', money(valueOf(p, G.d))],
        ])
      : ''
  }</div>`;
}
const uStA = uLink('st', id => uStS(P(id)));
uReg(
  'stats',
  a => {
    const k = a.id || uc().lg,
      s = G.sc[k] || {},
      rt = x => (x[2] >= 5 ? x[3] / x[2] : 0),
      F = [x => x[0], x => x[1], rt][STK],
      L = Object.keys(s)
        .filter(i => P(+i) && F(s[i]) > 0)
        .sort((x, y) => F(s[y]) - F(s[x]) || s[x][2] - s[y][2])
        .slice(0, 40)
        .map(i => P(+i)),
      o = {
        lead: [
          [TN(1.5, 1.4), p => `<span>${L.indexOf(p) + 1}</span>`, '№'],
          [2.3, p => face(p)],
        ],
        c: [
          ['', 'И', p => s[p.id][2], TN(2, 2)],
          ['0', 'Голы', p => s[p.id][0], TN(3, 2.8)],
          ['1', 'Пасы', p => s[p.id][1], TN(3, 2.8)],
          ['2', 'Оценка', p => (s[p.id][2] ? uR1(s[p.id][3] / s[p.id][2]) : '–'), TN(3.5, 3.3)],
        ],
      };
    uKeep('st', L);
    const w = uNw(o);
    o.nm = ['Игрок', p => uNm(sn(p), w, `<small class="ell">${p.c != null ? esc(cn(p.c)) : ''}</small>`)];
    return uCoP(k, 's', {
      cls: 'u-sq u-sts',
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'st', sk: 'st' + k + STK, L, s: String(STK), a: 'stT', rc: p => (p.c === G.u.club ? 'me' : ''), e: 'Матчей пока не было.' })}<div class="u-sd" id="uSd">${L.length ? uStS(P(U.sel.st)) : ''}</div>`,
    });
  },
  uStA
);

// ---------- calendar ----------
const UMN = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
const uMb = () => cur().a.id ?? yr(G.d) * 12 + mo(G.d) - 1,
  uOn = d => cFx(uc().i).find(f => f.d === d);
function uCalS() {
  const d = U.cd,
    f = uOn(d),
    c = uc(),
    n = d - G.d,
    W = TN(12, 14);
  let b;
  if (f) {
    const h = f.h === c.i,
      o = C(h ? f.a : f.h);
    b = `<span class="m">${kName(f.k)}${rName(f) && TBL() ? ', ' + rName(f) : ''}</span><button class="u-cx2" data-a="uGc:${o.i}">${badge(o)}</button><b class="wd" style="${uNs2(cn(o), W, TN(1, 1.35))}">${esc(cn(o))}</b><span class="m">${f.n ? 'на нейтральном поле' : h ? 'дома' : 'в гостях'}</span><div>${f.s ? `<b class="wd u-sc2">${f.s[0]}:${f.s[1]}</b><button class="u-bt" data-a="fxI:${f.id}">Подробнее</button>` : n > 0 ? `<span class="m">До матча</span><b class="wd u-sc2">${uDays(n)}</b><button class="u-bt w" data-a="skD:${d}">Перемотать</button>` : `<b class="wd u-sc2">Сегодня</b><button class="u-bt w" data-a="go:pre">Перейти к матчу</button>`}</div>`;
  } else {
    const x = nextFx(c.i, Math.max(d, G.d));
    b = `<span class="m">${d === G.d ? 'Сегодня матча нет' : n > 0 ? `Через ${uDays(n)}, матча нет` : 'Матча не было'}</span>${ntWins(G.y).some(w => d >= w.a && d <= w.b) ? '<b>Пауза на матчи сборных</b>' : ''}${
      x && n >= 0
        ? `<span class="u-cx2">${badge(C(x.h === c.i ? x.a : x.h))}</span><span class="m">Следующий матч</span><b>${fd(x.d)}, ${esc(cn(x.h === c.i ? x.a : x.h))}</b>`
        : ''
    }${n > 0 && d < D(G.y + 1, 7, 1) ? `<div><button class="u-bt w" data-a="skD:${d}">Перемотать до дня</button></div>` : ''}`;
  }
  return `<b class="wd u-cd2">${fd(d)}</b>${b}`;
}
// a long name in two lines
const uNs2 = (n, w, m) =>
  /[- ]/.test(n) && uTw(n) * m > w
    ? uFit(n.split(/(?<=-)| /).sort((a, b) => uTw(b) - uTw(a))[0], w, m) + ';white-space:normal'
    : uFit(n, w, m);
uReg('cal', a => {
  const b = uMb(),
    y = Math.floor(b / 12),
    m = (b % 12) + 1,
    d0 = D(y, m, 1),
    n = D(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - d0,
    sh = (wdi(d0) + 6) % 7, // the week begins on Monday
    mn = G.y * 12 + 6,
    N = Math.ceil((sh + n) / 7) * 7,
    s0 = d0 - sh,
    F = {};
  for (const f of cFx(uc().i)) if (f.d >= s0 && f.d < s0 + N) F[f.d] = f;
  // the next match is chosen first, in another month its first match
  if (U.cb !== b + '|' + G.d || U.cd == null) {
    const x = nextFx(uc().i, G.d),
      k = Object.keys(F)
        .map(Number)
        .filter(d => d >= d0 && d < d0 + n);
    U.cb = b + '|' + G.d;
    U.cd =
      x && x.d >= d0 && x.d < d0 + n ? x.d : k.length ? (k[k.length - 1] < G.d ? k[k.length - 1] : k[0]) : d0;
  }
  let o = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => `<span class="h">${x}</span>`).join('');
  // the days when the national teams play: no club football then
  const NW = ntWins(G.y);
  for (let d = s0; d < s0 + N; d++) {
    const f = F[d],
      nw = !f && NW.find(x => d >= x.a && d <= x.b),
      h = f && f.h === G.u.club,
      op = f && C(h ? f.a : f.h),
      out = d < d0 || d >= d0 + n;
    o += `<button class="${out ? 'o' : ''} ${d === U.cd ? 'on pri' : ''} ${d === G.d ? 'now' : ''} ${d < G.d ? 'was' : ''} ${nw ? 'nat' : ''}" data-a="uCd:${d}" ${out ? 'disabled' : ''}><b>${dm(d)}</b>${f ? `<i>${f.k === 'FR' ? 'тов.' : EUR[f.k] ? EUR[f.k].s : LG[f.k] ? '' : isPst(f.k) ? 'турнир' : 'кубок'}</i><span>${f.s ? f.s[0] + ':' + f.s[1] : f.n ? (f.r === 'F' ? 'финал' : 'нейтр.') : h ? 'дома' : 'гости'}</span>${badge(op)}` : nw && (d === nw.a || wdi(d) === 1) ? '<span>сборные</span>' : ''}</button>`;
  }
  return uPage({
    t: 'Календарь',
    cls: 'u-cal',
    tabs: [...Array(12)].map((_, i) => [UMN[(6 + i) % 12], 'uCalM:' + (mn + i), mn + i === b]),
    b: `<div class="u-ca" id="uSd">${uCalS()}</div><div class="sc u-cg u-w${N / 7}" data-k="cg">${o}</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Турнирная таблица', 'go:tables:' + uc().lg],
      ['Y', 'Перемотка', 'go:skip'],
    ],
  });
});
ACT.uCalM = b => {
  U.dir = Math.sign(+b - uMb());
  U.cd = null;
  rep('cal', { id: +b });
};
// the first tap shows the day, the second one opens the match or skips to the day
ACT.uCd = d => {
  d = +d;
  if (d === U.cd) {
    const f = uOn(d);
    if (f && f.s) ACT.fxI(f.id);
    else if (d > G.d) ACT.skD(d);
    return;
  }
  U.cd = d;
  document.querySelectorAll('.u-cg .on').forEach(e => e.classList.remove('on'));
  const c = app().querySelector(`[data-a="uCd:${d}"]`),
    e = $('#uSd');
  if (c) c.classList.add('on');
  e.innerHTML = uCalS();
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
};

// ---------- awards and the team of the week ----------
const uAwT = on => [
  ['По месяцам', 'uCo:0:awards', on === 0],
  ['Команда тура', 'uCo:1:tow', on === 1],
];
const uAwS = i => {
  const x = G.aw[i],
    p = P(x.p.p),
    n = SET.cyr && x.p.ru ? x.p.ru : x.p.n,
    c = C(x.t.c);
  return `${p ? uId(p, { s: `Игрок месяца, ${esc(cn(x.p.c))}` }) : `<div class="u-id"><div><div class="wd" style="${uFit(n, uIw(), TN(1.15, 1.6))}">${esc(n)}</div><span class="m">Игрок месяца, ${esc(cn(x.p.c))}</span></div></div>`}<div class="u-dd">${uFx(
    [
      [x.p.m ?? '–', 'Матчи'],
      [x.p.g, 'Голы'],
      [x.p.a, 'Пасы'],
      [String(x.p.r).replace('.', ','), 'Оценка'],
    ]
  )}<div class="u-tm">${badge(c)}<span><small>Тренер месяца</small><b class="ell">${esc(x.t.n)}</b><small>${esc(cn(c))}, ${uPts(x.t.pts)}</small></span></div></div>`;
};
const uAwA = uLink('aw', uAwS, i => P(G.aw[i].p.p));
U.open.aw = i => P(G.aw[i].p.p) && go('pl', { id: G.aw[i].p.p });
U.act.aw = U.open.aw;
uReg(
  'awards',
  () => {
    const A = G.aw || [],
      L = A.map((_, i) => i),
      o = {
        lead: [
          [TN(5.6, 5.2), i => `<span>${MONN[mo(A[i].d) - 1]}<small>${yr(A[i].d)}</small></span>`, 'Месяц'],
          [2.3, i => (P(A[i].p.p) ? face(P(A[i].p.p)) : '<span></span>')],
        ],
        c: [
          ['', 'Голы', i => A[i].p.g, 2.6],
          ['', 'Пасы', i => A[i].p.a, 2.6],
          ['', 'Оценка', i => String(A[i].p.r).replace('.', ','), TN(3.4, 3.2)],
        ],
      };
    U.ci = 0;
    uKeep('aw', L, i => i);
    const w = uNw(o);
    o.nm = [
      'Игрок месяца',
      i =>
        uNm(
          SET.cyr && A[i].p.ru ? A[i].p.ru : A[i].p.n,
          w,
          `<small class="ell">${esc(cn(A[i].p.c))}</small>`
        ),
    ];
    return uPage({
      t: 'Награды',
      k: 'aw',
      cls: 'u-sq u-aw',
      tabs: uAwT(0),
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Золотой мяч', 'go:gaw'],
      ],
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'aw', L, id: i => i, e: 'Первые награды лига вручит в конце месяца.' })}<div class="u-sd" id="uSd">${L.length ? uAwS(U.sel.aw) : ''}</div>`,
    });
  },
  uAwA
);
uReg(
  'tow',
  a => {
    const ks = Object.keys(G.tw || {}).filter(k =>
        LG[k] ? k === uc().lg : k === 'UCL' || (G.cp[k] && G.cp[k].teams.includes(G.u.club))
      ),
      k = a.id && G.tw && G.tw[a.id] ? a.id : ks.includes(uc().lg) ? uc().lg : ks[0],
      t = k && G.tw[k];
    U.ci = 1;
    const h = { t: 'Награды', k: 'aw', tabs: uAwT(1) };
    if (!t)
      return uPage({
        ...h,
        cls: 'u-emc',
        b: `<div class="u-cu2">${tro(uc().lg, '', 'data-flat="1"')}</div><div class="u-et"><b class="wd">Команда тура</b><p>Появится после первого тура.</p></div>`,
      });
    const us = new Set(),
      alt = {
        CM: ['CM', 'DM', 'AM'],
        LW: ['LW', 'RW', 'AM'],
        RW: ['RW', 'LW', 'AM'],
        ST: ['ST'],
        LB: ['LB', 'RB'],
        RB: ['RB', 'LB'],
        CB: ['CB'],
        GK: ['GK'],
      },
      l = t.l.filter(x => P(x[0])).sort((x, y) => y[1] - x[1]),
      X = TOW.map(([pos]) => {
        const c = alt[pos]
          .flatMap((q, i) =>
            l
              .filter(x => x[2] === q && !us.has(x[0]))
              .slice(0, 1)
              .map(x => [x, x[1] - i * 0.35])
          )
          .sort((x, y) => y[1] - x[1])[0];
        if (c) us.add(c[0][0]);
        return c && c[0];
      }),
      w = TN(9.6, 9);
    return uPage({
      ...h,
      cls: 'u-tac u-tow',
      r: `<span class="u-n">${t.r + 1}-й тур</span>${
        ks.length > 1
          ? uSeg(
              ks.map(x => [x, EUR[x] ? EUR[x].s : kName(x)]),
              'rp:tow',
              k
            )
          : `<span class="u-n">${kName(k)}</span>`
      }`,
      b: `<div class="u-pit">${UPIT}${TOW.map((s, i) => {
        const x = X[i];
        if (!x) return '';
        const p = P(x[0]),
          y = ppY(s[1]),
          q = PRT + ((1 - PRT) * y) / 100,
          n = sn(p);
        return `<button class="u-pp" style="left:${(50 + (s[2] - 0.5) * 97 * q).toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${Math.round(y)}" data-a="go:pl:${p.id}"><span class="u-ph1">${badge(C(x[3]))}<img class="fc" alt="" ${bustLazy(p, 's', { c: C(x[3]), w: 92, kw: 260, gk: s[0] === 'GK' })}><b>${uR1(x[1])}</b></span><span class="u-pn wd" style="${uFit(n, TN(4.4, 5), TN(0.58, 0.6))}">${esc(n)}</span></button>`;
      }).join(
        ''
      )}</div><div class="u-tx"><div class="u-rh"><span></span><span></span><span>Лучшие в туре</span><span class="c">Оценка</span></div><div class="sc u-sl" data-k="tw">${uRows(
        l.slice(0, 11).map((x, i) => {
          const p = P(x[0]);
          return `<button class="u-rw" data-a="go:pl:${p.id}"><span>${i + 1}</span>${face(p)}<span class="u-nm">${uNm(sn(p), w, `<small class="ell">${esc(cn(x[3]))}</small>`)}</span><span class="c"><b>${uR1(x[1])}</b></span></button>`;
        })
      )}</div></div>`,
    });
  },
  () => {}
);

// ---------- another club ----------
const uClA = uLink('cl', id => uSrS(P(id)));
uReg(
  'club',
  a => {
    const c = C(a.id),
      L = c.sq.map(P).sort((x, y) => POS.indexOf(x.pos[0]) - POS.indexOf(y.pos[0]) || y.o - x.o),
      o = USC();
    o.lead = [[2.5, p => `<span>${PN[p.pos[0]]}</span>`, 'Поз.'], o.lead[1]];
    o.c = o.c.slice(1);
    uKeep('cl', L);
    const w = uNw(o);
    o.nm = ['Игрок', p => uNm(sn(p), w, uNote(p, w))];
    return uPage({
      t: esc(cn(c)),
      k: 'club',
      lg: c,
      cls: 'u-sq u-se',
      r: `<span class="u-n">${!LG[c.lg] || !G.tb[c.lg] ? lgN(c.lg) : LG[c.lg].n + (G.tb[c.lg][c.i]?.[0] ? ', ' + posIn(c.lg, c.i) + '-е место' : '')}${TBL() && c.st ? `. Стадион «${esc(c.st)}»` : ''}</span>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'cl', sk: 'cl' + c.i, L })}<div class="u-sd" id="uSd">${L.length ? uSrS(P(U.sel.cl)) : ''}</div>`,
      foot: [
        ['A', 'Действия', 'uActs'],
        ['B', 'Назад', 'back'],
        ['Y', 'Профиль', 'uPl'],
        ['', 'Форма', 'go:forma:' + c.i],
      ],
    });
  },
  uClA
);

// ---------- managers of the league ----------
const uMgS = i => {
  const c = C(i),
    me = i === G.u.club,
    j = me ? G.u.conf : c.mg ? c.mg.j : 0;
  return `${uCr(c, me ? esc(G.u.nm) : c.mg ? esc(mgN(c)) : '<span class="warn">Тренера нет</span>')}<div class="u-dd">${
    me || c.mg
      ? uF3([
          ['Место', G.tb[c.lg]?.[i]?.[0] ? posIn(c.lg, i) + '-е' : '–'],
          ['Схема', me ? G.u.tac.f : c.mg.f],
          !me && ['В клубе с', yr(c.mg.s)],
        ]) + uBar('Доверие руководства', j, `${Math.round(j)}, ${mgSec(j)[0].toLowerCase()}`)
      : `<p>${c.r <= G.u.rep + 2 ? 'Клуб ищет тренера и готов взять вас.' : 'Клуб ищет тренера с более высокой репутацией.'}</p>`
  }<div class="u-bs">${!me && !c.mg && c.r <= G.u.rep + 2 ? `<button class="u-bt w" data-a="job:${i}">Возглавить</button>` : ''}<button class="u-bt" data-a="uGc:${i}">${me ? 'Наш состав' : 'Открыть клуб'}</button></div></div>`;
};
U.side.mg = id => {
  const e = $('#uSd');
  if (e) e.innerHTML = uMgS(id);
};
U.open.mg = U.act.mg = id => ACT.uGc(id);
uReg(
  'mgrs',
  a => {
    const k = a.id && G.tb[a.id] ? a.id : uc().lg,
      L = table(k).map(x => x.c),
      o = {
        lead: [
          [TN(1.5, 1.4), i => `<span>${L.indexOf(i) + 1}</span>`, '№'],
          [1.6, i => badge(C(i))],
        ],
        c: [
          ['', 'Схема', i => (i === G.u.club ? G.u.tac.f : C(i).mg ? C(i).mg.f : '–'), TN(4, 3.7)],
          [
            '',
            'Доверие',
            i => {
              const j = i === G.u.club ? G.u.conf : C(i).mg ? C(i).mg.j : null;
              return j == null
                ? '<span class="warn">Вакансия</span>'
                : `<span class="${j < 28 ? 'bad' : j < 45 ? 'warn' : ''}">${mgSec(j)[0]}</span>`;
            },
            TN(6.2, 5.8),
            'c e',
          ],
        ],
      };
    if (U.mk !== k) {
      U.mk = k;
      U.sel.mg = G.u.club;
      U.see = 1;
    }
    uKeep('mg', L, i => i);
    const w = uNw(o);
    o.nm = [
      'Тренер',
      i =>
        uNm(
          i === G.u.club ? G.u.nm : C(i).mg ? mgN(C(i)) : 'Место свободно',
          w,
          `<small class="ell">${esc(cn(i))}</small>`
        ),
    ];
    return uPage({
      t: 'Тренеры',
      cls: 'u-sq u-tbl',
      r: uSel(
        'mgL',
        'Лига',
        k,
        () => LGS().map(x => [x, LG[x].n]),
        v => ACT.mgL(v),
        { c: 'u-pi', t: 0 }
      ),
      b: `${uTab({ ...o, k: 'mg', sk: 'mg' + k, L, id: i => i, rc: i => (i === G.u.club ? 'me' : '') })}<div class="u-sd" id="uSd">${uMgS(U.sel.mg)}</div>`,
    });
  },
  () => {
    uMvAll();
    uSeeP();
  }
);

// ---------- office: goals ----------
uReg('goals', () => {
  const u = G.u;
  return uPage({
    t: 'Цели руководства',
    cls: 'u-ofc',
    b: `<div class="u-ol"><span class="m">Доверие</span><b class="wd u-hu">${Math.round(u.conf)}%</b><p>Руководство ${boardWord(u.conf)}.</p><div class="u-b3">${uBar('Руководство', u.conf)}${uBar('Трибуны', u.fans)}${uBar('Пресса', prRel())}</div><p class="m">Если доверие упадёт слишком низко, а команда окажется ниже цели, вас уволят.</p></div><div class="u-or sc" data-k="goals">${u.goals
      .map(g => {
        const s = goalState(g);
        return `<div class="u-gr"><span><b>${g.x}</b><small>Важность: ${['', 'обычная', 'высокая', 'ключевая'][g.w]}</small></span><span class="e"><b>${s.v}</b><small class="${s.ok ? 'up' : 'bad'}">${s.ok ? 'по плану' : 'отстаём'}</small></span></div>`;
      })
      .join('')}${
      prS().prom.length
        ? `<h3>Вы обещали прессе</h3>${prS()
            .prom.map(
              z =>
                `<div class="u-gr"><span><b>${esc(z.t[0].toUpperCase() + z.t.slice(1))}</b></span><span class="e m">до ${fdy(z.d)}</span></div>`
            )
            .join('')}`
        : ''
    }${kbGoals()}</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Финансы', 'go:fin'],
    ],
  });
});
// ---------- office: money ----------
uReg('fin', () => {
  const u = G.u,
    c = uc(),
    f = u.fin || {},
    ks = Object.keys(FINN)
      .filter(k => f[k])
      .sort((a, b) => f[b] - f[a]),
    mx = Math.max(1, ...ks.map(k => Math.abs(f[k]))),
    cap = wageCap(),
    wb = wageBill(c),
    sh = Math.round((c.tb * 0.1) / 1e5) * 1e5,
    tot = sum(ks, k => f[k]);
  return uPage({
    t: 'Финансы',
    cls: 'u-ofc',
    b: `<div class="u-ol"><span class="m">Трансферный бюджет</span><b class="wd u-hu" style="${uFit(money(c.tb), TN(15, 17.5), TN(2.3, 3.4))}">${money(c.tb)}</b>${uF3([['На счету клуба', money(c.bal)]])}${uBar('Зарплаты в неделю', (wb / cap) * 100, `${money(wb)} из ${money(cap)}`)}<div class="u-mb"><button class="u-bt" data-a="shB:1" ${sh < 1e5 ? 'disabled' : ''}>${money(sh)} в зарплаты</button><button class="u-bt" data-a="shB:-1" ${cap - wb < sh / 60 ? 'disabled' : ''}>${money(sh)} в трансферы</button></div></div><div class="u-or sc" data-k="fin"><div class="u-gr t"><span><b>Доходы и расходы сезона</b></span><b class="wd ${tot > 0 ? 'up' : tot < 0 ? 'dn' : ''}">${ks.length ? (tot > 0 ? '+' : '') + money(tot) : ''}</b></div>${
      ks
        .map(
          k =>
            `<div class="u-mo"><span>${FINN[k]}</span><i><u class="${f[k] > 0 ? '' : 'n'}" style="transform:scaleX(${Math.max(0.01, Math.abs(f[k]) / mx)})"></u></i><b>${f[k] > 0 ? '+' : ''}${money(f[k])}</b></div>`
        )
        .join('') || '<p class="u-em">Операций в этом сезоне ещё не было.</p>'
    }</div>`,
    foot: [['B', 'Назад', 'back'], ['X', 'Цели', 'go:goals'], spBtn()],
  });
});
// ---------- office: the coach ----------
const UMG = [
  ['ca', 'Карьера'],
  ['tr', 'Трофеи'],
  ['rc', 'Рекорды'],
  ['ch', 'Чемпионы'],
];
const uSea = y => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
uReg('mgr', () => {
  const u = G.u,
    m = u.m,
    t = U.mg || 'ca';
  let b;
  if (t === 'ca')
    b = `<h3>По сезонам</h3>${G.u.sacked ? '' : `<div class="u-sn"><span class="m">${uSea(G.y)}</span>${badge(uc())}<b class="ell">${esc(cn(uc()))}</b><span class="e">идёт${G.tb[uc().lg]?.[u.club]?.[0] ? `, ${posIn(uc().lg, u.club)}-е место` : ''}</span></div>`}${u.hist
      .slice()
      .reverse()
      .map(
        h =>
          `<div class="u-sn"><span class="m">${uSea(h.y)}</span>${badge(C(h.c))}<b class="ell">${esc(cn(h.c))}</b><span class="e">${h.x || `${kName(h.k)}, ${h.p}-е место${h.tr && h.tr.length ? '. Трофеи: ' + h.tr.map(kName).join(', ') : ''}`}</span></div>`
      )
      .join('')}`;
  else if (t === 'tr') {
    const K = [...new Set(u.troph.map(x => x.k))].reverse();
    b = K.length
      ? `<div class="u-trs">${K.map(k => {
          const L = u.troph.filter(x => x.k === k);
          return `<div>${tro(k, '', 'data-flat="1" data-still="1"') || compPic(k)}<b>${kName(k)}${L.length > 1 ? ` × ${L.length}` : ''}</b><small>${L.map(x => `${esc(cn(x.c))}, ${uSea(x.y)}`).join('; ')}</small></div>`;
        }).join('')}</div>`
      : '<p class="u-em">Первый трофей ещё впереди.</p>';
  } else if (t === 'rc') {
    const r = u.rc || { w: 0, u: 0 },
      z = x => (x ? `${x.s}, ${esc(cn(x.o))}` : '–');
    b = `<div class="u-rc">${[
      [r.w, 'Побед подряд'],
      [r.u, 'Матчей без поражений'],
      [u.tm || 0, 'Тренер месяца'],
    ]
      .map(([v, n]) => `<div><b class="wd">${v}</b><span>${n}</span></div>`)
      .join('')}</div>${uF3([
      ['Крупная победа', z(r.bw)],
      ['Крупное поражение', z(r.bl)],
    ])}`;
  } else
    b = `<h3>Чемпионы прошлых лет</h3>${
      G.hist
        .slice()
        .reverse()
        .map(
          h =>
            `<div class="u-cq2"><span class="m">${uSea(h.y)}</span><span><small>${kName(uc().lg)}</small><b class="ell">${esc(cn(h.ch[uc().lg]))}</b></span><span><small>Лига чемпионов</small><b class="ell">${h.ch.UCL != null ? esc(cn(h.ch.UCL)) : '–'}</b></span><span><small>Игрок года</small><b class="ell">${h.poy ? esc(SET.cyr && h.poy.ru ? h.poy.ru : h.poy.n) : '–'}</b></span></div>`
        )
        .join('') || '<p class="u-em">Первый сезон ещё не закончился.</p>'
    }`;
  return uPage({
    t: 'Тренер',
    cls: 'u-ofc u-mg',
    tabs: UMG.map(([k, n]) => [n, 'uMgT:' + k, k === t, k === 'tr' ? u.troph.length : 0]),
    b: `<div class="u-ol"><span class="m">${natN(u.nat)}, ${esc(cn(uc()))}</span><b class="wd u-hu" style="${uFit(u.nm, TN(15, 17.5), TN(1.5, 2.2))}">${esc(u.nm)}</b>${uBar('Репутация', u.rep)}<div class="u-q4">${[
      [m[0], 'матчей'],
      [m[1], 'побед'],
      [m[2], 'ничьих'],
      [m[3], 'поражений'],
    ]
      .map(([v, n]) => `<div><b class="wd">${v}</b><span>${n}</span></div>`)
      .join('')}</div></div><div class="u-or sc" data-k="mg${t}">${b}</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      ['X', 'Музей', 'go:muz'],
    ],
  });
});
ACT.uMgT = t => {
  uDir(
    UMG.map(x => x[0]),
    U.mg || 'ca',
    t
  );
  U.mg = t;
  render();
};
// ---------- office: jobs ----------
const uJbS = i => {
  const c = C(i),
    tb = G.tb[c.lg] && G.tb[c.lg][i];
  return `${uCr(c, uLgS(c.lg))}<div class="u-dd">${uF3([
    tb && tb[0] && ['Место', posIn(c.lg, i) + '-е'],
    ['Сила команды', Math.round(c.r)],
    ['Бюджет', money(c.tb)],
    c.st && TBL() && ['Стадион', esc(c.st)],
  ])}<div class="u-bs"><button class="u-bt w" data-a="job:${i}">Возглавить</button>${G.u.sacked ? '' : `<button class="u-bt" data-a="uGc:${i}">Состав</button>`}</div></div>`;
};
U.side.jb = id => {
  const e = $('#uSd');
  if (e) e.innerHTML = uJbS(id);
};
U.open.jb = U.act.jb = id => ACT.job(id);
function uJobs(L, o) {
  const T = {
    lead: [[1.7, i => badge(C(i))]],
    c: [
      ['', 'Место', i => (G.tb[C(i).lg]?.[i]?.[0] ? posIn(C(i).lg, i) : '–'), TN(3, 3)],
      ['', 'Сила', i => `<b>${Math.round(C(i).r)}</b>`, TN(2.6, 2.6)],
      ['', 'Бюджет', i => money(C(i).tb), TN(5, 4.8), 'c e'],
    ],
  };
  uKeep('jb', L, i => i);
  const w = uNw(T);
  T.nm = ['Клуб', i => uNm(cn(i), w, `<small class="ell">${uLgS(C(i).lg)}</small>`)];
  return uPage({
    cls: 'u-sq u-tbl u-jb',
    b: `<div class="u-lw">${o.x || ''}${uTab({ ...T, k: 'jb', L, id: i => i, e: 'Сейчас предложений нет. Список обновится через месяц.' })}</div><div class="u-sd" id="uSd">${L.length ? uJbS(U.sel.jb) : ''}</div>`,
    ...o,
  });
}
uReg(
  'jobsm',
  () => {
    if (!G.jl || G.jl.d < G.d - 30) G.jl = { d: G.d, l: jobList() };
    return uJobs(
      G.jl.l.filter(i => i !== G.u.club),
      { t: 'Вакансии', r: `<span class="u-n">Ваша репутация ${Math.round(G.u.rep)}</span>` }
    );
  },
  () => uMvAll()
);
uReg(
  'jobs',
  () => {
    if (!G.jobs || !G.jobs.length) G.jobs = jobList();
    if (!G.jobs.length)
      G.jobs = shuffle(G.clubs.filter(c => LG[c.lg]?.t === 2 && c.i !== G.u.club && !RESV.includes(c.n)))
        .slice(0, 4)
        .map(c => c.i);
    return uJobs(G.jobs, {
      t: G.u.sacked === 2 ? 'Клуб вылетел' : 'Вас уволили',
      x: `<p class="u-nt">${G.u.sacked === 2 ? `«${esc(cn(uc()))}» покидает высший дивизион, а этой лиги в игре нет. Контракт расторгнут.` : `Руководство «${esc(cn(uc()))}» прекратило сотрудничество.`} Выберите новую команду.</p>`,
      foot: [],
    });
  },
  () => uMvAll()
);

// ---------- mail ----------
function uMlS(i) {
  const s = G.inbox.find(m => m.id === i);
  if (!s) return '';
  const t = s.a,
    bt = (a, n, c = '') => `<button class="u-bt ${c}" data-a="${a}">${n}</button>`,
    end = x => `<p class="m">${x}</p>`,
    many = L => `<div class="u-an">${L.join('')}</div>`;
  let b = '';
  if (t) {
    if (t.t === 'offer')
      b = G.offers.some(o => o.id === t.id)
        ? bt('go:offers', 'Рассмотреть', 'w')
        : end('Предложение закрыто.');
    else if (t.t === 'acad') b = bt('go:acad', 'В академию', 'w');
    else if (t.t === 'pst') b = psAsk() ? bt('go:psi', 'Выбрать турнир', 'w') : end('Ответ уже дан.');
    else if (t.t === 'psg') b = G.pst?.i != null ? bt('go:pst', 'Сетка турнира', 'w') : '';
    else if (t.t === 'exp') b = bt('go:squad', 'К составу', 'w');
    else if (t.t === 'gala')
      b = bt('go:gaw:' + t.y, (gaOf(t.y) || {}).o ? 'Все награды вечера' : 'Список номинантов', 'w');
    else if (t.t === 'renew' && P(t.p) && P(t.p).c === G.u.club)
      b = bt('renew:' + t.p, 'Обсудить контракт', 'w');
    else if (t.t === 'talk' && P(t.p))
      b = t.dn ? `<p class="b6">${t.dn}</p>` : many(TALK[t.k].map((x, n) => bt(`talk:${s.id}:${n}`, x[0])));
    else if (t.t === 'ev' && EVT[t.k])
      b = t.dn
        ? `<p class="b6">${esc(t.dn)}</p>`
        : many(EVT[t.k].o.map((x, n) => bt(`evA:${s.id}:${n}`, x[0])));
    else if (t.t === 'spon') b = bt('go:spon', 'К спонсорам', 'w');
    else if (t.t === 'job')
      b = t.x < G.d || t.dn ? end('Предложение истекло.') : bt('job:' + t.c, 'Принять предложение', 'w');
  }
  return `${mlWho(s)}<h2>${esc(s.t)}</h2><p class="u-lt">${esc(s.x)}</p>${b}`;
}
U.side.in = i => {
  const s = G.inbox.find(m => m.id === i),
    e = $('#uSd');
  if (!s || !e) return;
  s.r = 1;
  e.innerHTML = uMlS(i);
  mountKl();
  mlBack(s);
  e.scrollTop = 0;
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
  const r = app().querySelector(`[data-a="uRow:in:${i}"]`);
  if (r) r.classList.remove('new');
  const n = unread(),
    q = $('.u-tb sup');
  if (q && !n && !G.offers.length) q.remove();
  else if (q && n) q.textContent = n > 99 ? 99 : n;
};
U.open.in = U.act.in = () => {};
uReg(
  'inbox',
  a => {
    const all = G.inbox,
      need = all.filter(mlNeed);
    if (a.id != null) {
      U.sel.in = a.id;
      // a letter that is opened from the centre must be in the list
      if (U.inF && !need.some(m => m.id === a.id)) U.inF = 0;
      delete a.id;
      U.see = 1;
    }
    const L = U.inF ? need : all;
    uKeep('in', L);
    const s = L.find(m => m.id === U.sel.in);
    if (s) s.r = 1;
    const h = uHubH('in');
    h.tabs[1][2] = true;
    return uPage({
      ...h,
      k: 'hub',
      cls: 'u-ml',
      back: '<div class="nw-b" id="nwB"></div>',
      b: `<div class="u-ls"><div class="u-sg nw-f"><button class="${U.inF ? '' : 'on'}" data-a="inF:0">Все</button><button class="${U.inF ? 'on' : ''}" data-a="inF:1">Требуют ответа${need.length ? `: ${need.length}` : ''}</button></div><div class="sc u-sl" data-k="in">${uRows(
        L.map(
          m =>
            `<button class="u-rw ${s && m.id === s.id ? 'on pri' : ''} ${m.r ? '' : 'new'}" data-a="uRow:in:${m.id}">${dyI(m.f)}<span class="u-nm"><span class="ell">${esc(m.t)}</span><small class="ell">${esc(m.f)}, ${fds(m.d)}</small></span><i></i></button>`
        )
      )}</div></div><div class="u-lr sc" id="uSd">${s ? uMlS(s.id) : `<p class="u-em">${U.inF ? 'Все письма разобраны.' : 'Сообщений нет.'}</p>`}</div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Прочитать все', 'readAll'],
      ],
    });
  },
  () => {
    uMvAll();
    uSeeP();
    mlBack(G.inbox.find(m => m.id === U.sel.in));
  }
);

// ---------- hub: season ----------
UHT.sea = () => {
  const c = uc(),
    k = c.lg,
    tb = table(k),
    me = tb.findIndex(x => x.c === c.i),
    N = TN(4, 5),
    s0 = clamp(me - (N >> 1), 0, tb.length - N),
    sc = G.sc[k] || {},
    tp = Object.keys(sc)
      .filter(i => P(+i) && sc[i][0])
      .sort((a, b) => sc[b][0] - sc[a][0])[0],
    cs = [...Object.keys(EUR), 'CUP_' + LG[k].c, 'LC_ENG']
      .filter(
        x =>
          G.cp[x] &&
          (x.startsWith('CUP') ||
            (x === 'LC_ENG' && LG[k].c === 'ENG') ||
            (G.cp[x].teams && G.cp[x].teams.includes(c.i)))
      )
      .slice(0, 3),
    st = x => {
      const r = reached(x, c.i);
      return r === 'W' ? 'трофей взят' : outOf(x, c.i) ? 'вылет' : r ? RN[r] : 'общий этап';
    },
    nf = nextFx(c.i, G.d),
    aw = (G.aw || [])[0],
    ap = aw && P(aw.p.p),
    num = (v, w) => `<b class="wd u-tv" style="${uFit(v, w, TN(1.35, 2))}">${v}</b>`,
    tt = t => `<b class="wd" style="${uFit(t, TN(9.4, 10.4), TN(0.8, 0.98))}">${t}</b>`,
    cd = (a, i, t, s) =>
      `<button class="u-tc v" data-a="${a}">${i}<span>${tt(t)}<small>${s}</small></span></button>`;
  return `<div class="u-big u-lgc"><button class="u-bh pri" data-a="go:tables:${k}"><b class="wd">${kName(k)}</b><span>${tb[me].p ? `${me + 1}-е место, ${uPts(tb[me].pts)}` : 'Старт в августе'}</span><span class="u-cq">${tro(k, '', 'data-flat="1" data-sp=".7"')}</span></button><button class="u-bf u-ct" data-a="go:tables:${k}">${tb
    .slice(s0, s0 + N)
    .map(
      (x, i) =>
        `<span class="${x.c === c.i ? 'me' : ''}"><i>${s0 + i + 1}</i>${badge(C(x.c))}<span class="ell">${esc(cn(x.c))}</span><i>${x.p}</i><b>${x.pts}</b></span>`
    )
    .join('')}</button></div><div class="u-tcs g2">${cs
    .map(x =>
      cd(
        'go:cups:' + x,
        `<span class="u-cq">${tro(x, '', 'data-flat="1" data-sp=".7"') || compPic(x)}</span>`,
        kName(x),
        st(x)
      )
    )
    .join('')}${cd(
    'go:cal',
    num(nf ? fds(nf.d) : '–', TN(8, 10)),
    'Календарь',
    nf ? `${esc(cn(nf.h === c.i ? nf.a : nf.h))}, ${nf.h === c.i ? 'дома' : 'в гостях'}` : 'Сезон завершён'
  )}${cd(
    'go:stats:' + k,
    num(tp ? sc[tp][0] : 0, TN(8, 10)),
    'Бомбардиры',
    tp ? `${esc(sn(P(+tp)))}, ${esc(cn(P(+tp).c))}` : 'Чемпионат ещё не начался'
  )}${cd(
    'go:awards',
    num((G.aw || []).filter(x => x.p.c === c.i || x.t.c === c.i).length, TN(8, 10)),
    'Награды',
    aw ? `Игрок месяца: ${esc(ap ? sn(ap) : aw.p.n)}` : 'Первые в конце месяца'
  )}</div>`;
};
// ---------- hub: office ----------
UHT.off = () => {
  const u = G.u,
    c = uc(),
    ed = G.clubs.filter(x => x.lg === c.lg && x.mg && x.mg.j < 30),
    jb = G.jl && G.jl.d >= G.d - 30 ? G.jl.l : ((G.jl = { d: G.d, l: jobList() }), G.jl.l),
    lt = u.troph[u.troph.length - 1];
  return `<div class="u-big u-gob"><button class="u-bh pri" data-a="go:goals"><b class="wd">Цели руководства</b><span>Руководство ${boardWord(u.conf)}</span><b class="wd u-hu">${Math.round(u.conf)}%</b><span class="u-b3">${TBL() ? uBar('Руководство', u.conf) + uBar('Трибуны', u.fans) + uBar('Пресса', prRel()) : ''}</span></button><button class="u-bf" data-a="go:goals">${u.goals
    .slice(0, TN(2, 4))
    .map(g => {
      const s = goalState(g);
      return `<span><span>${g.x}</span><em class="${s.ok ? '' : 'bad'}">${s.v}</em></span>`;
    })
    .join('')}</button></div><div class="u-tcs">${[
    uTc('go:fin', money(c.bal), 'Финансы', `Это счёт клуба. На покупку игроков из него дано ${money(c.tb)}`),
    uTc(
      'go:mgr',
      u.troph.length,
      'Трофеи и карьера',
      `${lt ? `Последний: ${kName(lt.k)}, ${uSea(lt.y)}. ` : 'Первый трофей впереди. '}Репутация ${Math.round(u.rep)}`
    ),
    uTc(
      'go:mgrs',
      ed.length,
      'Тренеры лиги',
      ed.length
        ? `На грани отставки: ${ed
            .slice(0, 2)
            .map(x => esc(cn(x)))
            .join(', ')}`
        : 'Никто не под угрозой отставки'
    ),
    uTc(
      'go:jobsm',
      jb.length,
      'Вакансии',
      jb.length
        ? `Готовы вас нанять: ${jb
            .slice(0, 2)
            .map(x => esc(cn(x)))
            .join(', ')}`
        : 'Сейчас предложений нет'
    ),
  ].join('')}</div>`;
};
