'use strict';
// ---------- challenges: short scenarios with one goal ----------
const T1 = ['ENG1', 'ESP1', 'ITA1', 'GER1', 'FRA1', 'NED1', 'POR1', 'TUR1', 'BEL1'],
  T2 = ['ENG2', 'ESP2', 'ITA2', 'GER2', 'FRA2'];
const byR = k =>
    G.clubs
      .filter(c => c.lg === k)
      .sort((a, b) => b.r - a.r)
      .map(c => c.i),
  inTb = (k, a, b) =>
    table(k)
      .slice(a, b)
      .map(x => x.c);
const CHL = [
  {
    id: 'ny',
    n: 'Лидер к Новому году',
    l: 1,
    lg: T1,
    x: 'Возьмите крепкую, но не самую богатую команду и встретьте 1 января на первом месте.',
    pk: k => byR(k).slice(2, 8),
    end: () => D(G.ch.y + 1, 1, 1),
    ok: () => posIn(uc().lg, G.u.club) === 1,
    g: 'Первое место на 1 января',
  },
  {
    id: 'rel',
    n: 'Миссия: остаться',
    l: 1,
    lg: ['ENG1', 'ESP1', 'ITA1', 'GER1', 'FRA1', 'NED1', 'POR1', 'TUR1', 'BEL1'],
    to: y => D(y + 1, 2, 3),
    x: 'Февраль, трансферное окно закрыто, команда на дне таблицы. Спасите её от вылета.',
    pk: k => inTb(k, -3),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => posIn(uc().lg, G.u.club) <= table(uc().lg).length - LG[uc().lg].rel,
    g: 'Не вылететь',
  },
  {
    id: 'last',
    n: 'Последний рывок',
    l: 2,
    lg: T1,
    to: y => D(y + 1, 4, 1),
    x: 'Весна, до конца чемпионата меньше двух месяцев. Вы второй или третий. Догоните лидера.',
    pk: k => inTb(k, 1, 4),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => posIn(uc().lg, G.u.club) === 1,
    g: 'Стать чемпионом',
  },
  {
    id: 'ucl',
    n: 'Ночи Лиги чемпионов',
    l: 3,
    lg: ['UCL'],
    to: y => 'R16',
    x: 'Весенний плей-офф начинается. Проведите не самого очевидного претендента до кубка.',
    pk: () => {
      const s = new Set();
      for (const f of G.fx)
        if (f.k === 'UCL' && f.r === 'R16') {
          s.add(f.h);
          s.add(f.a);
        }
      return [...s]
        .filter(i => LG[C(i).lg])
        .sort((a, b) => C(b).r - C(a).r)
        .slice(3);
    },
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => G.cp.UCL.w === G.u.club,
    bad: () => outOf('UCL', G.u.club),
    g: 'Выиграть Лигу чемпионов',
  },
  {
    id: 'min',
    n: 'Минус 12',
    l: 2,
    lg: T1,
    x: 'Лига наказала клуб: сезон начинается с минус двенадцати очков. Поднимитесь в верхнюю половину таблицы.',
    pk: k => byR(k).slice(4, 12),
    st: () => {
      G.tb[uc().lg][G.u.club][6] -= 12;
    },
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => posIn(uc().lg, G.u.club) <= Math.floor(table(uc().lg).length / 2),
    g: 'Верхняя половина таблицы',
  },
  {
    id: 'debt',
    n: 'Долговая яма',
    l: 2,
    lg: T1,
    x: 'Прежнее руководство оставило огромный долг. Выйдите в плюс к закрытию зимнего окна и не окажитесь в зоне вылета.',
    pk: k => byR(k).slice(3, 12),
    st: () => {
      const c = uc();
      c.tb = -Math.round((budgetOf(c) * 0.9 + 1.5e7) / 1e6) * 1e6;
    },
    end: () => D(G.ch.y + 1, 2, 3),
    ok: () => uc().tb >= 0 && posIn(uc().lg, G.u.club) <= table(uc().lg).length - 3,
    g: 'Бюджет не ниже нуля к 3 февраля',
  },
  {
    id: 'nob',
    n: 'Без покупок',
    l: 2,
    lg: T1,
    x: 'Клубу запретили регистрировать новичков. Финишируйте в четвёрке с теми, кто есть.',
    pk: k => byR(k).slice(4, 10),
    st: () => {
      G.ch.nb = 1;
    },
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => posIn(uc().lg, G.u.club) <= 4,
    g: 'Место в первой четвёрке',
  },
  {
    id: 'up',
    n: 'Из низов в элиту',
    l: 2,
    lg: T2,
    x: 'Команда из второго дивизиона, от которой никто ничего не ждёт. Выведите её наверх за один сезон.',
    pk: k =>
      byR(k)
        .filter(i => !RESV.includes(C(i).n))
        .slice(8, 18),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => posIn(uc().lg, G.u.club) <= 3,
    g: 'Первая тройка второго дивизиона',
  },
  {
    id: 'cup',
    n: 'Кубок сенсаций',
    l: 3,
    lg: T1.slice(0, 5),
    x: 'Скромный клуб против всей страны. Выиграйте национальный кубок.',
    pk: k => byR(k).slice(10),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => G.cp['CUP_' + LG[uc().lg].c].w === G.u.club,
    bad: () => outOf('CUP_' + LG[uc().lg].c, G.u.club),
    early: 1,
    g: 'Выиграть кубок страны',
  },
  {
    id: 'run',
    n: 'Непробиваемые',
    l: 3,
    lg: T1,
    x: 'Пятнадцать официальных матчей подряд без единого поражения. В любое время сезона.',
    pk: k => byR(k).slice(1, 9),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () => (G.u.rc?.u || 0) >= 15,
    early: 1,
    g: '15 матчей без поражений',
  },
  {
    id: 'kid',
    n: 'Детский сад',
    l: 3,
    lg: T1,
    x: 'Верьте в молодых: игроки до 21 года должны сыграть 180 матчей в сумме, а команда попасть в верхнюю половину.',
    pk: k => byR(k).slice(2, 10),
    end: () => D(G.ch.y + 1, 7, 1) - 1,
    ok: () =>
      sum(
        uc()
          .sq.map(P)
          .filter(p => ageOf(p, G.d) <= 21),
        p => p.s[0]
      ) >= 180 && posIn(uc().lg, G.u.club) <= Math.floor(table(uc().lg).length / 2),
    g: '180 матчей молодёжи и верхняя половина',
  },
];
const LVN = ['', 'Начальный', 'Сложный', 'Для мастеров'];
let CS = { id: 'ny', lg: 'ENG1' };
const chS = l =>
  `<span class="chl">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
SCR.chal = () => {
  const c = CHL.find(x => x.id === CS.id),
    dn = SET.chd || {};
  if (!c.lg.includes(CS.lg)) CS.lg = c.lg[0];
  return `<div class="scr">${top_('Вызовы', `<span class="sm mut">Пройдено ${Object.keys(dn).length} из ${CHL.length}</span>`)}<div class="main"><div class="pan" style="width:${TN(17, 20)}rem;flex:none"><div class="sc" data-k="chl">${CHL.map(x => `<button class="li ${x.id === c.id ? 'on' : ''}" data-a="chP:${x.id}"><span class="g" style="min-width:0"><b class="b6">${x.n}</b><br>${chS(x.l)}</span>${dn[x.id] ? '<b class="good sm">Пройден</b>' : ''}</button>`).join('')}</div></div>
 <div class="pan g"><div class="sc pd col" data-k="chd" style="padding-top:1.1rem;gap:.8rem"><h1 class="wd" style="font-size:${TN(1.3, 1.7)}rem">${c.n}</h1><div class="row" style="gap:.6rem">${chS(c.l)}<span class="sm mut">${LVN[c.l]}</span></div><p style="font-size:1rem;max-width:34rem">${c.x}</p><div class="chg"><span class="sm mut">Цель</span><br><b class="b6" style="font-size:1.05rem">${c.g}</b></div>${c.lg.length > 1 ? `<div><span class="sm mut">Лига</span><div class="chips" style="margin-top:.35rem">${c.lg.map(k => `<button class="ch ${CS.lg === k ? 'on' : ''}" data-a="chG:${k}">${LG[k].n}</button>`).join('')}</div></div>` : ''}<div class="row" style="margin-top:.4rem"><button class="b w pri" style="min-width:12rem;min-height:3rem" data-a="chGo">Начать вызов</button></div><p class="sm mut">Вызов займёт свободное место среди сохранений. После финиша карьеру можно продолжить.</p></div></div></div></div>`;
};
ACT.chP = i => {
  CS.id = i;
  render(1);
};
ACT.chG = k => {
  CS.lg = k;
  render(1);
};
let CP = null;
ACT.chGo = () => {
  const u = [1, 2, 3, 4, 5, 6].find(i => !METAS[i]);
  if (!u) return toast('Все 6 мест заняты. Удалите старое сохранение в главном меню.');
  const c = CHL.find(x => x.id === CS.id);
  NAV = [
    { s: 'menu', a: {} },
    { s: 'chw', a: {} },
  ];
  render();
  setTimeout(() => {
    const g0 = DB.clubs.findIndex(x => x[7] === (c.lg[0] === 'UCL' ? 'ESP1' : CS.lg));
    newGame({
      name:
        (NC.nm || Object.values(METAS).sort((a, b) => b.at - a.at)[0]?.nm || '').trim() || 'Главный тренер',
      nat: NC.nat,
      club: g0,
      diff: 1,
    });
    mgInit();
    const t = c.to ? c.to(G.y) : 0;
    if (!t) return chPick(c, u);
    MUTE = 1;
    const run = () => {
      const q = performance.now();
      const go_ = () => (t === 'R16' ? G.cp.UCL.ph !== 'R16' : G.d < t);
      while (go_() && performance.now() - q < 60) {
        const f = userFx();
        if (f) {
          fixTac();
          applyResult(f, quickSim(f));
        }
        G.u.conf = 60;
        endDay();
        G.offers = [];
        G.u.sacked = 0;
        G.cer = [];
      }
      const e = $('#chw');
      if (e) e.textContent = fdy(G.d);
      if (go_()) setTimeout(run, 10);
      else {
        MUTE = 0;
        chPick(c, u);
      }
    };
    run();
  }, 60);
};
SCR.chw = () =>
  `<div class="scr" style="display:grid;place-items:center"><div class="c"><h1 class="wd" style="font-size:1.6rem">Готовлю сценарий</h1><p class="mut" id="chw" style="margin-top:.6rem">Составляю календарь</p></div></div>`;
function chPick(c, u) {
  MUTE = 0;
  const l = c
    .pk(CS.lg)
    .filter(i => C(i) && LG[C(i).lg])
    .slice(0, 10);
  CP = { u, l, id: c.id };
  NAV = [
    { s: 'menu', a: {} },
    { s: 'chc', a: {} },
  ];
  render();
}
SCR.chc = () => {
  const c = CHL.find(x => x.id === CP.id);
  return `<div class="scr">${top_('Выберите клуб', `<span class="sm">${c.n}</span>`)}<div class="main"><div class="pan g"><div class="sc">${CP.l
    .map(i => {
      const x = C(i),
        p =
          G.tb[x.lg] && G.tb[x.lg][i][0]
            ? `${posIn(x.lg, i)}-е место, ${G.tb[x.lg][i][6]} ${plural(G.tb[x.lg][i][6], 'очко', 'очка', 'очков')}`
            : LG[x.lg].n;
      return `<button class="li" style="min-height:3.2rem" data-a="chC:${i}">${badge(x)}<span class="g"><b class="b6">${esc(cn(x))}</b><br><span class="sm mut">${p}</span></span>${rt(Math.round(x.r))}</button>`;
    })
    .join('')}</div></div></div></div>`;
};
SCR.chc.after = () => {};
ACT.chC = async i => {
  const c = CHL.find(x => x.id === CP.id),
    u = G.u,
    old = u.club;
  u.club = +i;
  C(old).mg = C(old).mg || newMg(C(old));
  C(+i).mg = null;
  Object.assign(u, {
    conf: 62,
    fans: 60,
    hist: [],
    troph: [],
    m: [0, 0, 0, 0, 0],
    m0: 0,
    rc: null,
    sacked: 0,
    warn: 0,
    fin: {},
    foc: {},
    evd: 0,
    tm: 0,
  });
  G.inbox = [];
  G.offers = [];
  G.jobs = null;
  G.cer = [];
  G.aw = [];
  G.dg = [];
  G.u.rep = clamp(uc().r - 6, 45, 82);
  uc().wb = 0;
  u.tac = newTac(uc());
  for (const id of uc().sq) {
    const p = P(id);
    setFit(p, 100);
  }
  boardGoals();
  buildAcad();
  G.ch = { id: c.id, y: G.y };
  if (c.st) c.st();
  if (c.id === 'min' || c.id === 'debt') boardGoals();
  idx();
  awSnap();
  msg('Вызов', c.n, `${c.x} Цель: ${c.g[0].toLowerCase() + c.g.slice(1)}.`);
  G.slot = CP.u;
  applyTheme();
  await saveGame(CP.u);
  CP = null;
  home();
};
// called at the end of every day
function chDay() {
  const h = G.ch;
  if (!h || h.r) return;
  const c = CHL.find(x => x.id === h.id);
  if (!c) return;
  let r = 0;
  if (G.u.sacked) r = -1;
  else if (c.early && c.ok()) r = 1;
  else if (c.bad && c.bad()) r = -1;
  else if (G.d >= c.end()) r = c.ok() ? 1 : -1;
  if (r) {
    h.r = r;
    h.sh = 1;
    h.c = G.u.club;
    if (r > 0) {
      SET.chd = { ...(SET.chd || {}), [c.id]: G.d };
      saveSet();
      G.u.rep = clamp(G.u.rep + c.l * 2, 30, 99);
    }
  }
}
SCR.che = () => {
  const h = G.ch,
    c = CHL.find(x => x.id === h.id),
    ok = h.r > 0,
    b = C(h.c);
  return `<div class="scr">${ok ? '<canvas id="cf" style="position:absolute;inset:0;width:100%;height:100%"></canvas>' : ''}<div class="che"><span class="chm ${ok ? 'l' + c.l : 'no'}">${badge(b, 'xl')}</span><h1 class="wd" style="font-size:${TN(1.8, 2.4)}rem">${ok ? 'Вызов пройден' : 'Не получилось'}</h1><p style="font-size:1.05rem">«${c.n}». Цель: ${c.g[0].toLowerCase() + c.g.slice(1)}</p><div class="row" style="margin-top:.8rem"><button class="b w pri" style="min-width:12rem;min-height:2.9rem" data-a="chX">Продолжить карьеру</button><button class="b" data-a="chM">К другим вызовам</button></div></div></div>`;
};
SCR.che.after = () => {
  const c = $('#cf');
  if (c) confetti(c, [C(G.ch.c).c1, C(G.ch.c).c2, '#F4D06F', '#FFFFFF']);
};
ACT.chX = () => {
  G.ch.sh = 0;
  saveGame();
  if (G.u.sacked) NAV = [{ s: 'jobs', a: {} }];
  else NAV = [{ s: 'hub', a: { t: 'main' } }];
  render();
};
ACT.chM = async () => {
  G.ch.sh = 0;
  await saveGame();
  G = null;
  applyTheme();
  NAV = [
    { s: 'menu', a: {} },
    { s: 'chal', a: {} },
  ];
  render();
};
