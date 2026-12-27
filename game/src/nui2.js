'use strict';
// ---------- the new look: player, search, offers, negotiations, transfers ----------

// ---------- player ----------
const UPT = [
  ['ob', 'Обзор'],
  ['ra', 'Развитие'],
  ['ca', 'Карьера'],
  ['co', 'Контракт'],
];
// lines under the name: [text, class]
function uPlI(p) {
  const c = p.c != null ? C(p.c) : null;
  return [
    [`${AGN(p)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}, ${natN(p.nat)}`],
    [`${HTN(p)} см${p.e & 16 ? '' : ', ' + FTN[p.ft].toLowerCase() + (p.ft === 'B' ? ' ноги' : ' нога')}`],
    c
      ? [
          `${badge(c)}<span class="ell">${esc(cn(c))}${c.i === G.u.club && G.u.tac.cap === p.id ? ', капитан' : ''}</span>`,
          'u-cl',
        ]
      : ['Свободный агент'],
    p.loan && [
      `Аренда из «${esc(cn(p.loan.f >= 0 ? p.loan.f : p.c))}» до ${fds(p.loan.u)} ${yr(p.loan.u)}`,
      'warn',
    ],
    inj(p) && [`${esc(p.inj.n[0].toUpperCase() + p.inj.n.slice(1))}, до ${fd(p.inj.u)}`, 'bad'],
    p.ban && [`Бан: ${p.ban} ${plural(p.ban, 'матч', 'матча', 'матчей')}`, 'bad'],
    p.tl && ['Выставлен на продажу', 'warn'],
    p.ll && ['Ищем клуб для аренды', 'warn'],
  ].filter(Boolean);
}
const uFx = L =>
  `<div class="u-fx">${L.map(([v, n, c]) => `<div><b class="wd ${c || ''}">${v}</b><span>${n}</span></div>`).join('')}</div>`;
const uSg = d => (Math.abs(d) < 0.05 ? '0' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1).replace('.', ','));
// numbers of the player by tournaments of this season
function uByComp(p, m) {
  const R = Object.keys(G.sc)
      .filter(k => G.sc[k][p.id] && G.sc[k][p.id][2])
      .map(k => [k === 'FR' ? 'Товарищеские' : kName(k), ...G.sc[k][p.id]])
      .sort((x, y) => y[3] - x[3]),
    r = (n, v, c) =>
      `<div class="u-tr ${c || ''}"><span class="ell">${n}</span>${v.map(x => `<span>${x}</span>`).join('')}</div>`;
  return R.length
    ? r('', ['Игры', 'Голы', 'Пасы', 'Оценка'], 'h') +
        R.slice(0, m || 99)
          .map(x => r(x[0], [x[3], x[1], x[2], uR1(x[4] / x[3])]))
          .join('')
    : '';
}
const UPB = {
  ob(p, mine) {
    const nm = p.pos[0] === 'GK' ? GKN : ATN;
    return `<div class="u-hh">${uDm(p.o, mine ? dynD(p) : 0)}<div><b class="wd">${p.pos.map(x => PN[x]).join(' ')}</b>${p.no && p.c != null ? `<span class="m">№ ${p.no}</span>` : ''}<span class="${p.pt - p.o >= 2 ? 'up' : 'm'}">${potTxt(p)}${mine || G.u.diff === 0 ? `, до ${p.pt}` : ''}</span></div></div><div class="u-sk">${p.at.map((v, i) => uBar(nm[i], v)).join('')}</div>${uFx(
      mine
        ? [
            [Math.round(fitNow(p)), 'Свежесть', fitNow(p) < 45 ? 'bad' : fitNow(p) < 68 ? 'warn' : ''],
            [Math.round(p.shp ?? 70), 'Готовность'],
            [Math.round(p.mor), 'Мораль', p.mor < 30 ? 'bad' : p.mor < 45 ? 'warn' : ''],
            [uSg(dynP(p).f), 'Форма', dynP(p).f > 0.25 ? 'up' : dynP(p).f < -0.25 ? 'dn' : ''],
          ]
        : [
            [money(valueOf(p, G.d)), 'Цена'],
            p.c == null ? ['–', 'Контракт'] : [p.ctr ? yr(p.ctr) : '–', 'Контракт до'],
          ]
    )}`;
  },
  ra(p, mine) {
    const x = dynP(p),
      o = mine || G.u.diff === 0;
    return `<div class="u-hh">${uDm(p.o)}<div><span class="m">Потенциал</span><b class="wd ${p.pt - p.o >= 2 ? 'up' : ''}">${o ? p.pt : ''}</b><span>${potTxt(p)}</span></div></div><h3>${GRW[grw(p)][0]}</h3><p>${GRW[grw(p)][1]}</p>${mine && typeof gwLine === 'function' ? gwLine(p) : ''}${
      mine
        ? `<h3>Рейтинг сегодня: ${clamp(p.o + dynD(p), 30, 99)}</h3>${[
            ...[
              ['Форма', x.f],
              ['Мораль', x.m],
              ['Свежесть', x.s],
              ['Практика', x.r],
            ].map(([n, d]) => [n, uSg(d), d > 0.25 ? 'up' : d < -0.25 ? 'dn' : 'm']),
          ]
            .map(([n, v, c]) => `<div class="u-l2"><span>${n}</span><b class="${c}">${v}</b></div>`)
            .join('')}`
        : ''
    }`;
  },
  ca(p) {
    const b = uByComp(p),
      h = p.h || [];
    return `<h3>Сезон ${G.y}/${(G.y + 1) % 100}</h3>${uFx([
      [p.s[0], 'Матчи'],
      [p.s[1], 'Голы'],
      [p.s[2], 'Пасы'],
      [p.s[0] ? uR1(p.s[6] / p.s[0]) : '–', 'Оценка'],
    ])}${b || '<p>В этом сезоне ещё не выходил на поле.</p>'}${
      p.nc || p.nh
        ? uF3([
            p.nc && ['Матчи за сборную', p.nc[0]],
            p.nc && ['Голы за сборную', p.nc[1]],
            ...(p.nh || []).map(x => [`${NTN[x[0]]}, золото`, x[1]]),
          ])
        : ''
    }${
      h.length
        ? `<h3>Прошлые сезоны</h3><div class="u-tr h s"><span></span>${['Игры', 'Голы', 'Пасы', 'Оценка'].map(x => `<span>${x}</span>`).join('')}</div>${h
            .map(
              x =>
                `<div class="u-tr s"><span class="ell"><i>${x.y}/${(x.y + 1) % 100}</i>${esc(cn(x.c))}</span><span>${x.s[0]}</span><span>${x.s[1]}</span><span>${x.s[2]}</span><span>${String(x.s[3]).replace('.', ',')}</span></div>`
            )
            .join('')}`
        : ''
    }`;
  },
  co(p, mine) {
    return `<div class="u-hh v"><span class="m">Цена</span><b class="wd">${money(valueOf(p, G.d))}</b></div>${
      p.c == null
        ? '<p>Свободный агент. Клубу платить не нужно, договориться можно в любой день.</p>'
        : uF3([
            ['Зарплата в неделю', money(p.w)],
            [
              'Контракт до',
              p.ctr ? `${fds(p.ctr)} ${yr(p.ctr)}` : '–',
              p.ctr - G.d < 370 && !p.loan ? 'bad' : '',
            ],
            p.loan && ['Аренда до', `${fds(p.loan.u)} ${yr(p.loan.u)}`],
            mine && p.rl != null && ROLES[p.rl] && ['Роль', ROLES[p.rl]],
            p.pre && ['Предконтракт', esc(cn(p.pre.c))],
            [mine ? 'Место в составе' : 'Место в своём клубе', `${rankIn(p) + 1}-й из ${C(p.c).sq.length}`],
          ])
    }`;
  },
};
uReg(
  'pl',
  a => {
    const p = P(a.id);
    if (!p) {
      NAV.pop();
      return SCR[cur().s](cur().a);
    }
    const mine = p.c === G.u.club,
      t = UPB[U.pt] ? U.pt : 'ob',
      w = pn(p).split(' '),
      L = w.length > 1 ? w.slice(1).join(' ') : w[0],
      F = w.length > 1 ? w[0] : '',
      A = uActs(p),
      W = TN(15.5, 16.6),
      ph = PH[pkey(p)];
    return uPage({
      t: 'Профиль',
      k: 'pl',
      cls: `u-pl t-${t}`,
      lg: p.c != null ? C(p.c) : 0,
      tabs: UPT.map(([k, n]) => [n, 'uPlT:' + k, k === t]),
      back: `<div class="u-hr ${a.x === 'back' ? 'bk' : ''}" id="uHr"></div>`,
      r: ph ? `<img class="u-ph" alt="" src="${ph}">` : '',
      b: `<div class="u-l"><div class="u-nn"><span>${esc(F)}</span><h2 class="wd" style="${uFit(L, W, TN(1.55, 2.15))}">${esc(L)}</h2>${uPlI(
        p
      )
        .map(([x, c]) => `<p class="${c || 'm'}">${x}</p>`)
        .join('')}</div><div class="sc u-sl" data-k="pla">${uRows(
        A.map(
          ([n, q, bad], i) =>
            `<button class="u-rw ${i ? '' : 'on pri'}" data-a="${q}"><span class="${bad ? 'bad' : ''}">${n}</span></button>`
        )
      )}</div></div><div class="u-r"><div class="sc" data-k="pl${t}">${UPB[t](p, mine)}</div></div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['X', 'Повернуть', 'plB:' + p.id],
        ['Y', ph ? 'Сменить фото' : 'Фото', 'phOne:' + p.id],
        ['', 'Изменить', 'editP:' + p.id],
      ],
    });
  },
  a => {
    const p = P(a.id);
    uMvAll();
    uHero($('#uHr'), p, undefined, a.x === 'back');
  }
);
ACT.uPlT = t => {
  uDir(
    UPT.map(x => x[0]),
    U.pt || 'ob',
    t
  );
  U.pt = t;
  render();
};

// ---------- search, favourites, our players for sale ----------
const USF = {
  pos: () => [['', 'Любая'], ...POS.map(p => [p, PF[p]])],
  lg: () => [['', 'Любая'], ...[...Object.keys(LG), ...Object.keys(POOL)].map(k => [k, lgN(k)])],
  age: () => [18, 20, 21, 23, 25, 27, 30, 33, 45].map(v => [v, v === 45 ? 'Любой' : `до ${v} лет`]),
  v: () => VMX.map(v => [v, v ? `до ${money(v)}` : 'Любая']),
  o: () => [45, 55, 60, 65, 70, 75, 78, 80, 83, 85, 88].map(v => [v, `от ${v}`]),
};
const uFil = (k, t, off) =>
  uSel('f' + k, t, SF[k], USF[k], v => ACT.sf(k, v), {
    c: 'u-pi',
    t: 0,
    on: SF[k] !== off,
    n:
      SF[k] === off || k === 'o'
        ? t
        : k === 'pos'
          ? PN[SF.pos]
          : USF[k]().find(x => x[0] === SF[k])?.[1] || t,
  });
// columns of the lists of players of other clubs
const USC = () => {
  const o = {
    lead: [
      [TN(1.9, 1.7), p => (p.c != null ? badge(C(p.c)) : '<span></span>')],
      [2.3, p => face(p)],
    ],
    c: [
      ['pos', 'Поз.', p => PN[p.pos[0]], TN(2.5, 2.4)],
      ['a', 'Возр.', p => ageOf(p, G.d), TN(2.5, 2.4)],
      ['o', 'Рейт.', p => `<b>${p.o}</b>`, TN(2.9, 2.6)],
      ['v', 'Цена', p => money(valueOf(p, G.d)), TN(4.4, 4.1), 'c e'],
    ],
  };
  return o;
};
function uSrS(p) {
  const mine = p.c === G.u.club,
    c = p.c != null ? C(p.c) : null,
    f = p.c == null;
  return `${uId(p, { s: c ? esc(cn(c)) : 'Свободный агент' })}<div class="u-dd">${TBL() ? uF3([['Потенциал', potTxt(p)], f ? ['Возраст', uAge(p)] : ['Контракт до', yr(p.ctr)]]) : `<p class="m">${uAge(p)}, ${natN(p.nat)}</p><p class="m">Потенциал: ${potTxt(p).toLowerCase()}</p>`}<div class="u-pr"><span><small>${mine ? (p.tl ? 'На продаже, цена' : 'Ищем аренду, цена') : 'Цена'}</small><b class="wd" style="${uFit(money(valueOf(p, G.d)), TN(6.6, 7.6), TN(1.05, 1.35))}">${money(valueOf(p, G.d))}</b></span>${
    mine
      ? p.tl || p.ll
        ? `<button class="u-bt w" data-a="${p.tl ? 'tl' : 'll'}:${p.id}">${p.tl ? 'Снять с продажи' : 'Оставить'}</button>`
        : `<button class="u-bt w" data-a="go:pl:${p.id}">Профиль</button>`
      : `<button class="u-bt w" data-a="buy:${p.id}">${f ? 'Предложить контракт' : TN('Переговоры', 'Начать переговоры')}</button>`
  }</div></div>`;
}
const uSrA = uLink('sr', id => uSrS(P(id)));
const UST = ['all', 'short', 'free', 'listed'];
const uSrT = c => (c.s === 'search' ? (SF.fr ? 'free' : 'all') : c.s);
// one screen with four tabs. The search has filters, the others are ready lists
function uSearch(t) {
  const sr = t === 'all' || t === 'free',
    q = sr && normN(SF.q),
    l0 =
      t === 'short'
        ? G.short.map(P).filter(Boolean)
        : t === 'listed'
          ? uc()
              .sq.map(P)
              .filter(p => p.tl || p.ll)
          : null,
    [n, l] = l0 ? [l0.length, l0] : doSearch(),
    o = USC();
  uKeep('sr', l);
  const w = uNw(o);
  o.nm = [
    'Игрок',
    p => uNm(sn(p), w, p.c === G.u.club ? uNote(p, w) : p.loan ? '<small class="ell">в аренде</small>' : ''),
  ];
  return uPage({
    t: TN('Поиск', 'Поиск игроков'),
    k: 'search',
    cls: 'u-sq u-se',
    tabs: [
      ['Все', 'uSrT:all', t === 'all'],
      ['Избранное', 'uSrT:short', t === 'short', G.short.filter(P).length],
      ['Свободные', 'uSrT:free', t === 'free'],
      ['На продажу', 'uSrT:listed', t === 'listed'],
    ],
    r: sr
      ? `<label class="u-qi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input type="search" placeholder="Имя игрока" value="${esc(SF.q)}" data-c="sf:q" aria-label="Имя игрока"></label><span class="u-n">${n.toLocaleString('ru')}</span>`
      : `<span class="u-n">${n} ${plural(n, 'игрок', 'игрока', 'игроков')}</span>`,
    back: '<div class="u-hr" id="uHr"></div>',
    b: `<div class="u-lw">${
      sr && !q
        ? `<div class="u-pz">${uFil('pos', 'Позиция', '')}${uFil('lg', 'Лига', '')}${uFil('age', 'Возраст', 45)}${uFil('v', 'Цена', 0)}${uFil('o', `Рейтинг от ${SF.o}`, 60)}${t === 'all' ? `<button class="u-pi ${SF.tl ? 'on' : ''}" data-a="uSrC"><b>Контракт истекает</b></button>` : ''}</div>`
        : ''
    }${uTab({
      ...o,
      k: 'sr',
      sk: `sr${t}${SF.s}${SF.r || ''}`,
      L: l,
      s: sr ? SF.s : '',
      r: SF.r,
      a: sr ? 'uSrS' : '',
      e: sr
        ? 'Никого не нашли. Смягчите фильтры.'
        : t === 'short'
          ? 'Список пуст. Откройте профиль игрока и нажмите «В избранное».'
          : 'Никто не выставлен. Это можно сделать в составе или в профиле игрока.',
    })}</div><div class="u-sd" id="uSd">${l.length ? uSrS(P(U.sel.sr)) : ''}</div>`,
    foot: [
      l.length && ['A', 'Действия', 'uActs'],
      ['B', 'Назад', 'back'],
      sr && ['X', 'Сортировка', 'uSrO'],
      l.length && ['Y', 'Профиль', 'uPl'],
    ],
  });
}
for (const s of ['search', 'short', 'listed']) uReg(s, () => uSearch(uSrT({ s })), uSrA);
ACT.uSrT = t => {
  uDir(UST, uSrT(cur()), t);
  U.sel.sr = null;
  if (t === 'all' || t === 'free') {
    SF.fr = t === 'free' ? 1 : 0;
    SF.tl = 0;
    rep('search');
  } else rep(t);
};
ACT.uSrC = () => ACT.sf('tl', SF.tl ? 0 : 1);
ACT.uSrS = k => {
  SF.r = SF.s === k && !SF.r ? 1 : 0;
  SF.s = k;
  U.sel.sr = null;
  render();
};
ACT.uSrO = () =>
  uSheet(
    'Сортировка',
    [
      ['o', 0, 'Сначала сильные'],
      ['p', 0, 'Сначала перспективные'],
      ['a', 0, 'Сначала молодые'],
      ['v', 0, 'Сначала дешёвые'],
      ['v', 1, 'Сначала дорогие'],
      ['pos', 0, 'По позиции'],
    ].map(([k, r, n]) => ({
      n,
      on: SF.s === k && !!SF.r === !!r,
      f: () => {
        SF.s = k;
        SF.r = r;
        U.sel.sr = null;
        render();
      },
    }))
  );

// ---------- all transfers ----------
const uFee = x => (x.l ? 'аренда' : x.fee ? money(x.fee) : 'бесплатно');
const uTrS = i => {
  const x = G.tlog[i],
    p = P(x.p);
  return `${p ? uId(p, { s: `${uAge(p)}, ${natN(p.nat)}` }) : `<div class="u-id"><div class="wd" style="${uFit(x.n, uIw() + 4, TN(1.15, 1.6))}">${esc(SET.cyr && x.ru ? x.ru : x.n)}</div></div>`}<div class="u-dd"><div class="u-ft2">${x.f != null ? badge(C(x.f)) : ''}<span class="ell">${x.f != null ? esc(cn(x.f)) : 'Свободный агент'}</span></div><div class="u-ft2 to">${badge(C(x.t))}<span class="ell">${esc(cn(x.t))}</span></div><div class="u-pr"><span><small>${fdy(x.d)}</small><b class="wd">${uFee(x)}</b></span>${p ? `<button class="u-bt w" data-a="go:pl:${p.id}">Профиль</button>` : ''}</div></div>`;
};
const uTrA = uLink('tg', uTrS, i => P(G.tlog[i].p));
uReg(
  'tlog',
  () => {
    const L = G.tlog.slice(0, 120).map((x, i) => i),
      T = i => G.tlog[i],
      o = {
        lead: [
          [TN(3.1, 3), i => `<span class="m">${fds(T(i).d)}</span>`, 'Дата'],
          [2.3, i => (P(T(i).p) ? face(P(T(i).p)) : '<span></span>')],
        ],
        c: [
          ['', 'Рейт.', i => `<b>${T(i).o}</b>`, 2.4],
          [
            '',
            'Переход',
            i =>
              `<span class="u-2b">${T(i).f != null ? badge(C(T(i).f)) : '<i></i>'}<svg viewBox="0 0 12 8"><path d="M1 4h9M7 1l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.400"/></svg>${badge(C(T(i).t))}</span>`,
            TN(4.4, 4.2),
          ],
          ['', 'Сумма', i => uFee(T(i)), TN(4.6, 4.3), 'c e'],
        ],
      };
    uKeep('tg', L, i => i);
    const w = uNw(o),
      me = G.tlog.filter(x => G.d - x.d < 7).length;
    o.nm = [
      'Игрок',
      i => {
        const x = T(i),
          n = P(x.p) ? sn(P(x.p)) : SET.cyr && x.ru ? x.ru : x.n;
        return uNm(
          n,
          w,
          x.f === G.u.club || x.t === G.u.club
            ? `<small class="up">${x.t === G.u.club ? 'к нам' : 'от нас'}</small>`
            : ''
        );
      },
    ];
    return uPage({
      t: 'Все переходы',
      cls: 'u-sq u-of3',
      r: `<span class="u-n">За неделю: ${me}</span>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'tg', L, id: i => i, e: 'Переходов пока не было.' })}<div class="u-sd" id="uSd">${L.length ? uTrS(U.sel.tg) : ''}</div>`,
    });
  },
  uTrA
);
U.open.tg = i => P(G.tlog[i].p) && go('pl', { id: G.tlog[i].p });
U.act.tg = i => P(G.tlog[i].p) && ACT.uActs(G.tlog[i].p);

// ---------- offers for our players ----------
const uOf = i => G.offers.find(o => o.id === i);
const uOfS = i => {
  const o = uOf(i),
    p = P(o.p),
    b = C(o.f),
    ln = o.t === 'loan',
    v = valueOf(p, G.d);
  return `${uId(p, { s: `${TN('Оценка', `${uAge(p)}, наша оценка`)} ${money(v)}` })}<div class="u-dd"><div class="u-of">${badge(b)}<b class="ell" style="font-size:1em">${esc(cn(b))}</b><b class="wd">${ln ? 'Аренда' : money(o.fee)}</b><span class="${ln ? 'm' : o.fee >= v ? 'up' : 'dn'}">${ln ? 'до конца сезона' : o.fee >= v ? `на ${money(o.fee - v)} больше оценки` : `на ${money(v - o.fee)} меньше оценки`}</span></div><div class="u-b4"><button class="u-bt w pri" data-a="ofY:${i}">Принять</button>${ln ? '' : `<button class="u-bt" data-a="ofC:${i}">Торговаться</button><button class="u-bt" data-a="ofB:${i}">С правом выкупа</button>`}<button class="u-bt bad" data-a="ofN:${i}">Отказать</button></div></div>`;
};
const uOfA = uLink('of', uOfS, i => P(uOf(i).p));
uReg(
  'offers',
  () => {
    const L = G.offers,
      Q = o => P(o.p),
      o = {
        lead: [[2.3, x => face(Q(x))]],
        c: [
          ['', 'Рейт.', x => `<b>${Q(x).o}</b>`, 2.6],
          ['', 'Сумма', x => (x.t === 'loan' ? 'аренда' : money(x.fee)), TN(4.8, 4.8)],
          ['', 'Ответ до', x => fds(x.x), TN(3.6, 3.6)],
        ],
      };
    uKeep('of', L);
    const w = uNw(o);
    o.nm = ['Игрок', x => uNm(sn(Q(x)), w, `<small class="ell">${esc(cn(x.f))}</small>`)];
    return uPage({
      t: 'Предложения',
      cls: 'u-sq u-of4',
      r: `<span class="u-n">${L.length ? `${L.length} ${plural(L.length, 'предложение', 'предложения', 'предложений')}` : ''}</span>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `${uTab({ ...o, k: 'of', L, e: 'Новых предложений нет. Выставьте игрока на продажу, чтобы привлечь покупателей.' })}<div class="u-sd" id="uSd">${L.length ? uOfS(U.sel.of) : ''}</div>`,
      foot: [['B', 'Назад', 'back'], L.length ? ['Y', 'Профиль', 'uOfP'] : ['X', 'К составу', 'go:squad']],
    });
  },
  uOfA
);
ACT.uOfP = () => uOf(U.sel.of) && go('pl', { id: uOf(U.sel.of).p });
U.open.of = ACT.uOfP;
U.act.of = ACT.uOfP;

// ---------- negotiations: one hero, the talk and the terms ----------
uReg(
  'neg',
  () => {
    const n = NG,
      p = P(n.p),
      cl = n.st === 'club',
      end = n.st === 'dead' || n.st === 'done',
      mx = n.ask * 2,
      c = uc(),
      free = Math.max(0, wageCap() - wageBill(c));
    const form = end
      ? `<div class="u-end"><b class="wd">${n.st === 'done' ? 'Договорились' : 'Не договорились'}</b><p>${n.st === 'done' ? 'Соглашение достигнуто.' : 'Переговоры завершены без результата.'}</p><button class="u-bt w pri" data-a="ngEnd">Готово</button></div>`
      : cl
        ? `${uRng('ngFee', 'Сумма', n.fee, 0, mx, stepOf(mx), money)}${uRng('ngPct', 'Процент от перепродажи', n.pct || 0, 0, 30, 5, v => v + '%')}<div class="u-2f">${uSel(
            'ngSw',
            'Обмен',
            n.swap ?? '',
            () => [
              ['', 'Без обмена'],
              ...c.sq
                .map(P)
                .filter(q => !q.loan)
                .sort((a, b) => b.o - a.o)
                .map(q => [q.id, `${esc(sn(q))}, ${q.o}`, money(valueOf(q, G.d))]),
            ],
            v => ACT.ngSw(v),
            { n: n.swap != null ? esc(sn(P(n.swap))) : 'нет' }
          )}${uTg('uNgI', 'Рассрочка', n.ins, 'половина 1 июля')}</div>`
        : `${uRng('ngW', 'Зарплата в неделю', n.w, 500, Math.max(n.want.w, p.w) * 2, 500, money)}${uRng('ngY', 'Срок контракта', n.y, 1, 5, 1, v => v + ' ' + plural(v, 'год', 'года', 'лет'))}${uRng('ngB', 'Подписной бонус', n.b, 0, Math.max(n.want.b * 4, 1e5), 1e4, money)}<div class="u-2f one">${uSel(
            'ngRo',
            'Роль',
            n.role,
            ROLES.map((r, i) => [i, r]),
            v => {
              ACT.ngRo(v);
              render();
            }
          )}</div>`;
    return uPage({
      t: n.t === 'ren' ? 'Новый контракт' : cl ? 'Переговоры с клубом' : 'Переговоры с игроком',
      k: 'neg',
      cls: 'u-ng',
      lg: p.c != null ? C(p.c) : 0,
      r: `<span class="u-mn2"><span><b>${money(c.tb)}</b><small>бюджет</small></span><span><b>${money(free)}</b><small>на зарплаты в неделю</small></span></span>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `<div class="u-l">${uId(p, { s: `${TBL() || p.c == null ? uAge(p) + ', ' : ''}${p.c != null ? esc(cn(p.c)) : 'свободный агент'}` })}<div class="u-dd">${TBL() ? uF3([['Оценка', money(valueOf(p, G.d))], n.t === 'ren' || p.c != null ? ['Сейчас в неделю', money(p.w)] : null]) : `<p class="m">Оценка ${money(valueOf(p, G.d))}${n.t === 'ren' ? `, сейчас ${money(p.w)} в нед.` : ''}</p>`}${uBar('Терпение', n.pat * 25, `${n.pat} из 4`)}</div></div><div class="u-r"><div class="sc u-say" data-k="ng">${n.log.map((l, i) => `<div class="${l.u ? 'u' : ''} ${i === n.log.length - 1 ? 'l' : ''}">${l.x}</div>`).join('')}</div><div class="sc u-fo" data-k="nf">${form}</div>${end ? '' : `<div class="u-bs"><button class="u-bt w pri" data-a="${cl ? 'ngClub' : 'ngPl'}">${cl ? 'Сделать предложение' : 'Предложить контракт'}</button>${cl ? `<button class="u-bt" data-a="dgBuy:${p.id}">Поручить директору</button>` : ''}</div>`}</div>`,
      foot: end
        ? [['Y', 'Профиль', 'go:pl:' + p.id]]
        : [
            ['B', 'Прервать', 'back'],
            ['Y', 'Профиль', 'go:pl:' + p.id],
          ],
    });
  },
  () => {
    const e = $('.sc[data-k="ng"]');
    if (e) e.scrollTop = 1e6;
    uHero($('#uHr'), P(NG.p));
  }
);
ACT.uNgI = v => {
  ACT.ngIn(+v);
  render();
};

// ---------- hub: transfers ----------
// three players the director recommends, they stay for twenty days
function trTips() {
  const c = uc();
  if (G.tgt && G.tgt.d > G.d - 20) return G.tgt.l.map(P).filter(p => p && p.c != null && p.c !== c.i);
  const l = G.pl
      .filter(
        p =>
          p &&
          p.c != null &&
          p.c !== c.i &&
          !p.loan &&
          p.o >= c.r - 2 &&
          valueOf(p, G.d) < Math.max(c.tb * 1.15, 4e6)
      )
      .sort((a, b) => b.o * 0.6 + b.pt * 0.4 - (a.o * 0.6 + a.pt * 0.4))
      .slice(0, 14),
    r = shuffle(l).slice(0, 3);
  G.tgt = { d: G.d, l: r.map(p => p.id) };
  return r;
}
const uDays = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
UHT.tr = () => {
  const c = uc(),
    op = winOpen(G.d),
    ls = c.sq.map(P).filter(p => p.tl || p.ll),
    end = op ? (mo(G.d) >= 7 ? D(yr(G.d), 9, 1) : D(yr(G.d), 2, 2)) : 0,
    st = trTips(),
    of = G.offers,
    sh = G.short.map(P).filter(Boolean),
    wk = G.tlog.filter(x => G.d - x.d < 7),
    top = wk.slice().sort((a, b) => b.fee - a.fee)[0] || G.tlog[0];
  return `<div class="u-big" ${st[0] ? `data-hero="${st[0].id}"` : ''}><span class="u-hr"></span><button class="u-bh pri" data-a="go:search"><b class="wd">Поиск игроков</b><span>${op ? `Окно открыто, осталось ${uDays(end - G.d)}` : 'Окно закрыто, доступны свободные агенты'}</span></button><div class="u-bf">${st.length ? '<span class="m">Директор советует</span>' : ''}${st.map(p => `<button data-a="go:pl:${p.id}"><b>${p.o}</b><span class="ell">${esc(sn(p))}</span><i>${PN[p.pos[0]]}</i><em>${money(valueOf(p, G.d))}</em></button>`).join('')}</div></div><div class="u-tcs">${[
    uTc(
      'go:offers',
      of.length,
      'Предложения',
      of.length
        ? `${esc(sn(P(of[0].p)))}: ${of[0].t === 'loan' ? 'аренда' : money(of[0].fee)}, ответ до ${fds(of[0].x)}`
        : 'Новых предложений нет'
    ),
    uTc(
      'go:short',
      sh.length,
      'Избранное',
      sh.length
        ? sh
            .slice(0, 3)
            .map(p => esc(sn(p)))
            .join(', ')
        : 'Добавляйте игроков из профиля'
    ),
    uTc(
      'go:listed',
      ls.length,
      'На продажу',
      ls.length
        ? ls
            .slice(0, 3)
            .map(p => esc(sn(p)))
            .join(', ')
        : 'Никто не выставлен'
    ),
    uTc(
      'go:tlog',
      wk.length,
      'Все переходы',
      top
        ? `${wk.length ? 'За неделю' : 'Последний'}: ${esc(SET.cyr && top.ru ? top.ru : top.n)}, ${uFee(top)}`
        : 'Переходов пока не было'
    ),
  ].join('')}</div>`;
};
