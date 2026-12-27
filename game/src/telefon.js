'use strict';
// ---------- the phone of the coach: requests to the president, news of the scout and of the doctor ----------
// G.tl = { m: { pz, sc, dr: [{ d, w: 1 mine, t, y: youth player, a: what waits for an answer }] }, u: unread { pz, sc, dr },
//   q: requests which the president thinks over [{ q, how, r: day of the answer }], n: days of the last requests,
//   pr: promise { v: place, d: day }, lt: day when the president wrote himself, no: { subject: day when he may be asked again } }
// What has been bought is kept by the club: kl().eq = { id: day }, on the way: kl().eo = [{ k, u }]
const KEQ = {
  cryo: { n: 'Криокамера', p: 'med', s: 'Травмы проходят быстрее на 6%', c: 0.05, t: 10, e: { dy: 0.06 } },
  mrt: { n: 'Аппарат МРТ', p: 'med', s: 'Травм меньше на 4%', c: 0.08, t: 14, e: { ij: 0.04 } },
  pool: { n: 'Бассейн с дорожкой', p: 'rec', s: 'Силы возвращаются быстрее', c: 0.07, t: 14, e: { ft: 0.3 } },
  beds: { n: 'Комната сна', p: 'rec', s: 'Чуть больше свежести каждый день', c: 0.02, t: 5, e: { ft: 0.15 } },
  gym: { n: 'Новые тренажёры', p: 'gym', s: 'Игроки растут быстрее', c: 0.04, t: 8, e: { gr: 0.02 } },
  gps: { n: 'Датчики нагрузки', p: 'gym', s: 'Травм меньше на 3%', c: 0.02, t: 5, e: { ij: 0.03 } },
  kick: { n: 'Машина для ударов', p: 'pole', s: 'Игроки растут быстрее', c: 0.03, t: 6, e: { gr: 0.02 } },
  heat: {
    n: 'Подогрев поля',
    p: 'pole',
    s: 'Меньше травм и усталости',
    c: 0.06,
    t: 14,
    e: { ij: 0.02, ft: 0.1 },
  },
  chef: {
    n: 'Повар и новая столовая',
    p: 'eat',
    s: 'Настроение растёт каждый месяц',
    c: 0.02,
    t: 5,
    e: { mo: 1 },
  },
  play: { n: 'Комната отдыха', p: 'eat', s: 'Настроение растёт каждый месяц', c: 0.012, t: 4, e: { mo: 1 } },
  data: { n: 'Программа поиска', p: 'ac', s: 'Отчёты скаутов точнее', c: 0.03, t: 4, e: { er: 1 } },
  house: {
    n: 'Общежитие для юниоров',
    p: 'ac',
    s: 'Больше молодых на просмотре',
    c: 0.04,
    t: 14,
    e: { yo: 1 },
  },
};
const KEP = {
    med: 'Медпункт',
    rec: 'Восстановление',
    gym: 'Тренажёрный зал',
    pole: 'Поле',
    eat: 'Столовая',
    ac: 'Академия',
  },
  TLN = {
    pz: ['Президент клуба', 'l_prezident'],
    sc: ['Главный скаут', 'l_skaut'],
    dr: ['Врач команды', 'l_vrach'],
  },
  tlEqC = k => kRnd(kVal(uc()) * KEQ[k].c * 2 * kBig(uc()));
function tl() {
  const t = G.tl || (G.tl = {});
  t.m = t.m || {};
  t.u = t.u || {};
  t.q = t.q || [];
  t.n = t.n || [];
  t.no = t.no || {};
  if (t.c !== G.u.club) {
    // another club: another president
    Object.assign(t, { c: G.u.club, m: {}, u: {}, q: [], n: [], no: {}, pr: null });
    t.m.pz = [
      { d: G.d, w: 0, t: 'Добрый день! Это мой личный номер. Если клубу что-то нужно, пишите прямо сюда.' },
    ];
    t.m.sc = [{ d: G.d, w: 0, t: 'Здравствуйте, тренер. Как только найду интересного парня, сразу напишу.' }];
    t.m.dr = [{ d: G.d, w: 0, t: 'Здравствуйте. Буду сообщать обо всех травмах.' }];
  }
  return t;
}
function tlSay(c, t, x = {}) {
  const T = tl(),
    L = (T.m[c] = T.m[c] || []);
  L.push({ d: G.d, w: 0, t, ...x });
  if (L.length > 36) L.splice(0, L.length - 36);
  if (!x.w && !(cur() && cur().s === 'tel' && U.tl === c)) T.u[c] = (T.u[c] || 0) + 1;
}
const tlUn = () => (G && G.tl && G.tl.c === G.u.club ? sum(Object.values(G.tl.u || {})) : 0);

// ---------- what may be asked: [subject, name, note, price, how it helps] ----------
const tlAvg = f => avg(uc().sq.map(P), f);
// true numbers of the club: with a strong one the president listens better
function tlFact(p) {
  const L = uc().sq.map(P),
    ij = L.filter(inj).length,
    ft = Math.round(avg(G.u.tac.xi.filter(i => i != null).map(P), fitNow)),
    yg = L.filter(x => ageOf(x, G.d) < 23).length,
    mo = Math.round(tlAvg(x => x.mor ?? 65)),
    ac = G.u.acad.slice().sort((a, b) => b.pt - a.pt)[0],
    ps = kPos();
  return {
    med: [`Сейчас у нас травмированы ${ij} из ${L.length}. Каждый такой месяц стоит нам очков.`, ij >= 3],
    rec: [`Средняя свежесть основы ${ft} из 100. Матчей много, люди не успевают отдохнуть.`, ft < 82],
    gym: [`В команде ${yg} игроков моложе 23 лет. Чем быстрее они растут, тем дороже стоят.`, yg >= 7],
    pole: [`В команде ${yg} игроков моложе 23 лет. Им нужны хорошие условия каждый день.`, yg >= 7],
    eat: [`Настроение команды ${mo} из 100. Мелочи на базе меняют его быстрее слов.`, mo < 66],
    ac: [
      ac
        ? `Лучший воспитанник, ${ac.n}, может дорасти до ${ac.pt}. Таких должно быть больше.`
        : 'В академии сейчас пусто, а свои игроки обходятся дешевле всего.',
      !ac || ac.pt >= 82,
    ],
    st: [
      `Последний домашний матч собрал ${kNum((kl().la && kl().la.a) || uc().cap * 0.9)} зрителей. Места нужны.`,
      1,
    ],
    tb: [
      ps >= 0
        ? 'Мы выполняем план. С усилением можно замахнуться на большее.'
        : 'До цели сезона мы пока не достаём, и состава не хватает.',
      ps >= 0,
    ],
  }[p];
}
// every request in one form: { k: id, w: subject, n: name, s: note, c: price, x: work of klub.js }
function tlReq(k) {
  const [a, b] = k.split('.'),
    c = uc(),
    s = kl();
  if (a === 'eq') return { k, w: KEQ[b].p, n: KEQ[b].n, s: KEQ[b].s, c: tlEqC(b) };
  if (a === 'up') {
    const x = kUp(b);
    return (
      x && {
        k,
        w: { tr: 'pole', med: 'med', rec: 'rec', ac: 'ac' }[b],
        n: `${x.n}, уровень ${x.to}`,
        s: KLN[b][1],
        c: x.cost,
        x,
      }
    );
  }
  if (a === 'st') {
    const x = kStand(+b);
    return x.full ? null : { k, w: 'st', n: x.n, s: `+${kNum(x.seats)} мест`, c: x.cost, x };
  }
  if (a === 'sc') {
    const l = clamp(Math.round((c.r - 58) / 7) + 1, 2, 5);
    return G.u.scouts.length < 3
      ? { k, w: 'ac', n: 'Ещё один скаут', s: `Уровень ${l} из 5`, c: l * l * 9e4, l }
      : null;
  }
  if (a === 'le') {
    const q = G.u.scouts.filter(x => x.l < 5).sort((x, y) => x.l - y.l)[0];
    return q
      ? { k, w: 'ac', n: 'Учёба для скаута', s: `${q.n}: уровень ${q.l + 1}`, c: (q.l + 1) ** 2 * 6e4, q }
      : null;
  }
  // money for transfers: a part of what lies on the account
  const v = kRnd(Math.min(Math.max(0, c.bal) * 0.12, Math.max(c.tb * 0.5, kVal(c) * 2)));
  return v > 5e4 ? { k, w: 'tb', n: 'Деньги на трансферы', s: 'Прибавка к бюджету', c: v } : null;
}
const TLG = [
  [
    'Оборудование',
    () =>
      Object.keys(KEQ)
        .filter(i => !(kl().eq || {})[i] && !(kl().eo || []).some(x => x.k === i))
        .map(i => 'eq.' + i),
  ],
  [
    'Улучшить базу',
    () =>
      Object.keys(KLN)
        .filter(k => kUp(k) && !kOn(k))
        .map(k => 'up.' + k),
  ],
  ['Скауты', () => ['sc.1', 'le.1']],
  ['Деньги на игроков', () => ['tb.1']],
  ['Расширить стадион', () => (kOn('st') ? [] : ['st.0', 'st.1', 'st.2'])],
];
// the president decides. how: ask, fact, prom
function tlJudge(q, how) {
  const u = G.u,
    c = uc(),
    T = tl(),
    F = tlFact(q.w),
    late = T.n.filter(d => d > G.d - 30).length,
    b = (how === 'prom' ? 14 : how === 'fact' ? (F && F[1] ? 12 : 3) : 0) - Math.max(0, late - 1) * 6;
  if (q.x) {
    // building: the same rules as in his office
    const o = u.conf;
    u.conf = clamp(o + b, 0, 100);
    const r = kl().cd
      ? { st: 'no', say: 'Сначала выполните прошлый уговор, потом поговорим.', d: 20 }
      : kJudge(q.x);
    u.conf = o;
    return r;
  }
  if (q.w !== 'tb' && c.bal < q.c)
    return {
      st: 'no',
      say: 'На счету клуба сейчас нет таких денег. Давайте вернёмся к этому через месяц.',
      d: 30,
    };
  const v =
    u.conf +
    b +
    clamp(kPos(), -6, 4) * 3 +
    (c.bal > q.c * 12 ? 12 : c.bal > q.c * 4 ? 5 : -8) -
    (q.w === 'tb' ? 14 : 0) -
    // every purchase of the year makes the next one harder, the mood of the week adds its own
    (Object.values(kl().eq || {}).filter(d => d > G.d - 300).length + (kl().eo || []).length) * 5 +
    ((hash(q.k + '|' + Math.floor(G.d / 7)) % 13) - 6);
  if (v >= 63)
    return {
      st: 'ok',
      say:
        how === 'fact' && F[1]
          ? pick([
              'С такими цифрами не поспоришь. Оплачиваю.',
              'Убедили. Именно за это я вас и ценю: всё по делу.',
            ])
          : how === 'prom'
            ? 'Хорошо, верю вам на слово. Но слово я запомню.'
            : pick([
                'Хорошо. Деньги будут сегодня же.',
                'Разумно. Делайте.',
                'Не возражаю. Держите меня в курсе.',
              ]),
    };
  if (v >= 49 && q.w !== 'tb' && c.tb >= q.c / 2)
    return {
      st: 'if',
      say: `Клуб оплатит половину. Вторую, ${money(kRnd(q.c / 2))}, возьмите из бюджета на трансферы.`,
      c: { t: 'half', half: kRnd(q.c / 2) },
    };
  return {
    st: 'no',
    say:
      late > 3
        ? 'Вы пишете мне почти каждый день. Давайте сначала разберёмся с тем, что уже начали.'
        : pick([
            'Сейчас не лучшее время для таких трат. Покажите результат, и вернёмся к разговору.',
            'Пока нет. Сначала победы, потом покупки.',
            'Не вижу, как это поможет нам прямо сейчас.',
          ]),
    d: 24,
  };
}
// the money is given: half is what the coach pays from his budget
function tlGive(q, half) {
  const s = kl(),
    c = uc(),
    [a, b] = q.k.split('.');
  if (q.x) return kStart(half ? { ...q.x, half } : q.x);
  if (a === 'tb') {
    c.tb += q.c;
    return;
  }
  if (half) c.tb -= half;
  fin(a === 'eq' ? 'kb' : 'youth', -(q.c - (half || 0)));
  if (a === 'eq') (s.eo = s.eo || []).push({ k: b, u: G.d + KEQ[b].t });
  if (a === 'sc') G.u.scouts.push({ n: rndName(c.dn), l: q.l, r: null, u: 0 });
  if (a === 'le') q.q.l++;
}
function tlAns(q, how) {
  const r = tlJudge(q, how),
    T = tl();
  tlSay('pz', r.say, r.st === 'if' ? { a: { k: q.k, c: r.c } } : {});
  if (r.st === 'ok') {
    tlGive(q);
    const [a, b] = q.k.split('.');
    tlSay(
      'pz',
      q.x
        ? `Рабочие начнут завтра. Готово будет ${fd(G.d + q.x.days)}.`
        : a === 'eq'
          ? `${q.n}: привезут ${fd(G.d + KEQ[b].t)}.`
          : a === 'tb'
            ? `В бюджет на трансферы добавлено ${money(q.c)}.`
            : a === 'sc'
              ? 'Скаут уже в штабе. Отправьте его в регион.'
              : 'Скаут уже едет учиться.'
    );
    if (q.w === 'tb') T.no.tb = G.d + 150;
    if (how === 'prom' && !T.pr) {
      const c = uc(),
        v = clamp(posIn(c.lg, c.i) - 1, 1, Math.max(1, G.u.goals[0].t));
      T.pr = { v, d: G.d + 60 };
      tlSay('pz', `Договор такой: к ${fd(T.pr.d)} команда на ${v}-м месте или выше.`);
    }
  } else if (r.st === 'no') T.no[q.k] = G.d + (r.d || 24);
  return r;
}
const tlProm = () => {
  const c = uc();
  return !tl().pr && G.tb[c.lg]?.[c.i]?.[0] > 2 && G.d < D(G.y + 1, 3, 20);
};
// the coach has chosen how to ask
const tlR = () => cur().s !== 'bz' && render();
function tlSend(k, how) {
  const T = tl(),
    q = tlReq(k);
  if (!q) return render();
  const F = tlFact(q.w);
  tlSay(
    'pz',
    (q.w === 'tb'
      ? `Прошу добавить ${money(q.c)} на трансферы.`
      : `Нам нужно: ${q.n[0].toLowerCase() + q.n.slice(1)}. Это ${money(q.c)}.`) +
      (how === 'fact' ? ' ' + F[0] : how === 'prom' ? ' Обещаю: в таблице мы поднимемся.' : ''),
    { w: 1 }
  );
  T.n = [...T.n.filter(d => d > G.d - 60), G.d];
  U.tq = null;
  // a big sum needs a day or two
  if (q.x || q.w === 'tb') {
    T.q.push({ q: k, how, r: G.d + ri(1, 2) });
    U.tw = () => tlSay('pz', 'Вопрос серьёзный. Посмотрю бумаги и отвечу в ближайшие дни.');
  } else U.tw = () => tlAns(q, how);
  tlR();
}

// ---------- days ----------
function tlDay(had) {
  const T = tl(),
    s = kl(),
    c = uc(),
    u = G.u;
  for (const x of T.q.filter(x => x.r <= G.d)) {
    const q = tlReq(x.q);
    if (q) {
      const r = tlAns(q, x.how);
      msg(
        'Президент клуба',
        'Ответ на вашу просьбу',
        `${q.n}. ${r.st === 'ok' ? 'Президент согласен.' : r.st === 'if' ? 'Президент ставит условие и ждёт ответа в телефоне.' : 'Президент пока против.'}`,
        { t: 'tel', c: 'pz' }
      );
    }
  }
  T.q = T.q.filter(x => x.r > G.d);
  for (const x of (s.eo || []).filter(x => x.u <= G.d)) {
    (s.eq = s.eq || {})[x.k] = G.d;
    msg('Президент клуба', `Привезли: ${KEQ[x.k].n}`, `Уже работает на базе. ${KEQ[x.k].s}.`, {
      t: 'tel',
      c: 'pz',
    });
  }
  if (s.eo) s.eo = s.eo.filter(x => x.u > G.d);
  if (T.pr && T.pr.d <= G.d) {
    const ok = posIn(c.lg, c.i) <= T.pr.v;
    conf(ok ? 5 : -7);
    tlSay(
      'pz',
      ok
        ? 'Вы сдержали слово. Так и надо работать, спасибо.'
        : 'Вы обещали мне другое место в таблице. Меня это расстроило.'
    );
    T.pr = null;
  }
  if (dm(G.d) === 1 && kEq('mo'))
    for (const i of c.sq) P(i).mor = clamp((P(i).mor ?? 65) + kEq('mo') * 1.5, 5, 99);
  // the doctor
  for (const i of c.sq) {
    const p = P(i);
    if (inj(p) && !had.has(i) && p.inj.u - G.d > 6)
      tlSay('dr', `${pn(p)}: ${p.inj.n}. По моему прогнозу, вернётся ${fd(p.inj.u)}.`, { p: i });
  }
  for (const x of (T.dq || []).filter(x => x.d <= G.d)) {
    const p = P(x.p);
    if (!p || !inj(p) || p.c !== c.i) continue;
    if (chance(x.r)) {
      p.inj.u += Math.round((p.inj.u - G.d) * 0.5) + 4;
      tlSay('dr', `${pn(p)}: организм не выдержал темпа, боль вернулась. Теперь ждём до ${fd(p.inj.u)}.`);
    } else tlSay('dr', `${pn(p)}: всё идёт хорошо. Срок прежний, ${fd(p.inj.u)}.`);
  }
  if (T.dq) T.dq = T.dq.filter(x => x.d > G.d);
  // the president writes himself, not often
  if (G.d - (T.lt || 0) > 12) {
    const L = cFx(c.i)
        .filter(f => f.s && f.d < G.d && f.d > G.d - 40 && f.k !== 'FR')
        .sort((a, b) => b.d - a.d),
      w = f => (f.h === c.i ? f.s[0] - f.s[1] : f.s[1] - f.s[0]),
      f = L[0],
      o = f && C(f.h === c.i ? f.a : f.h);
    let t = null;
    if (f && f.d === G.d - 1 && w(f) >= 3)
      t = [
        `${f.h === c.i ? f.s.join(':') : f.s.slice(0, 2).reverse().join(':')} с «${cn(o)}»! Весь стадион стоял. Передайте команде спасибо.`,
        'win',
      ];
    else if (L.length > 2 && f.d >= G.d - 2 && L.slice(0, 3).every(f => w(f) < 0))
      t = ['Три поражения подряд. Объясните мне, что происходит.', 'bad'];
    else if (L.length > 4 && f.d >= G.d - 2 && L.slice(0, 5).every(f => w(f) > 0))
      t = ['Пять побед подряд! В городе только о вас и говорят.', 'win'];
    if (t) {
      T.lt = G.d;
      tlSay('pz', t[0], { a: { k: t[1] } });
    }
  }
}
// answers to what the president has written himself
const TLA = {
  win: [
    [
      'Спасибо, это заслуга команды',
      () => {
        evM(2);
        return 'Скромность украшает. Продолжайте.';
      },
    ],
    [
      'Команда заслужила премию',
      () => {
        const v = kRnd(kVal(uc()) * 0.03);
        if (chance(0.55)) {
          fin('kb', -v);
          evM(5);
          return `Согласен. ${money(v)} на всех, пусть порадуются.`;
        }
        return 'Премии будут в конце сезона. Но мысль хорошая.';
      },
    ],
  ],
  bad: [
    [
      'Это моя вина. Исправлю',
      () => {
        conf(1);
        return 'Ценю честность. Жду ответа на поле.';
      },
    ],
    [
      'Нужны новые игроки',
      () => {
        conf(-1);
        return 'Игроки у вас есть. Начните с них.';
      },
    ],
    [
      'Дайте нам время',
      () => {
        evM(1);
        return 'Время есть. Но его не так много.';
      },
    ],
  ],
};
{
  const e = endDay;
  endDay = () => {
    const had = new Set(uc().sq.filter(i => inj(P(i)))),
      pr = new Set(G.u.prosp);
    e();
    if (G.u.sacked || !G.kl) return;
    tl();
    // new boys: a truer report with the program of search, the scout writes about the best one
    const N = G.u.prosp.filter(y => !pr.has(y));
    if (kEq('er')) for (const y of N) y.er = Math.max(1, y.er - 1);
    if (N.length) {
      const y = N.slice().sort((a, b) => b.pt - a.pt)[0];
      tlSay(
        'sc',
        `Нашёл ${N.length} ${plural(N.length, 'игрока', 'игроков', 'игроков')}. Больше всех понравился ${y.n}: ${ymWord(y)}. Посмотрите его последние матчи.`,
        { y: y.id }
      );
    }
    tlDay(had);
  };
  // a house for the boys: one more of them comes with every report
  const f = acadTick;
  acadTick = () => {
    f();
    const s = kEq('yo') && G.u.scouts.find(s => s.r);
    if (s && chance(0.6)) {
      const y = prospect(s.r, s.l);
      y.x = G.d + 45;
      G.u.prosp.push(y);
      yuAll();
    }
  };
  const m = uMlS;
  uMlS = i => {
    const s = G.inbox.find(x => x.id === i);
    return (
      m(i) +
      (s && s.a && s.a.t === 'tel'
        ? `<button class="u-bt w" data-a="tlGo:${s.a.c}">Открыть телефон</button>`
        : '')
    );
  };
  // the phone is in the header of every section
  UIC.tel = '<rect x="7" y="3" width="10" height="18" rx="2.200"/><path d="M10.800 18h2.400"/>';
  const h = uHubH;
  uHubH = t => {
    const o = h(t);
    o.foot = [['', 'Телефон', 'go:tel', tlUn()], ...o.foot];
    return o;
  };
}
ACT.tlGo = c => {
  U.tl = c;
  go('tel');
};

// ---------- the page ----------
USS.tel = 'club';
const tlDt = d => (d === G.d ? 'Сегодня' : d === G.d - 1 ? 'Вчера' : fd(d)),
  tlPh = c => `<img alt="" src="img/nw/${TLN[c][1]}.webp">`;
function tlBub(L) {
  let o = '',
    d = 0;
  for (const x of L) {
    if (x.d !== d) o += `<time>${tlDt((d = x.d))}</time>`;
    const y = x.y && [...G.u.prosp, ...G.u.acad].find(y => y.id === x.y);
    o += `<p class="${x.w ? 'me' : ''}">${esc(x.t)}</p>${
      y
        ? `<button class="te-y" data-a="yv:${y.id}">${face(uYp(y))}<span><b class="ell">${esc(y.n)}</b><small>${PN[y.pos[0]]}, ${y.o}, потолок ${uCei(y)}</small></span><em>Смотреть матчи</em></button>`
        : ''
    }`;
  }
  return o;
}
// buttons under the talk: they depend on the last message
function tlBtn(c) {
  const T = tl(),
    B = (n, a, k = '') => `<button class="u-bt ${k}" data-a="${a}">${n}</button>`;
  if (U.tw) return '<i class="te-w"><s></s><s></s><s></s></i>';
  if (c === 'sc')
    return (
      B('Все на просмотре', 'tlAc:pr', G.u.prosp.length ? 'w' : '') +
      B('Отправить скаута', 'tlAc:sc') +
      B('Кого подписать?', 'tlBest')
    );
  if (c === 'dr') {
    const L = uc()
      .sq.map(P)
      .filter(p => inj(p) && p.inj.u - G.d > 5 && !p.inj.fs);
    return (
      (L.length ? B('Ускорить лечение', 'tlFast', 'w') : '') +
      B('Кто в лазарете?', 'tlIll') +
      B('Попросить оборудование', 'tlEq:med')
    );
  }
  const L = T.m.pz || [],
    l = L[L.length - 1];
  if (l && !l.w && l.a && !l.a.x) {
    if (TLA[l.a.k]) return TLA[l.a.k].map((x, i) => B(x[0], 'tlA:' + i, i ? '' : 'w')).join('');
    if (l.a.c) return B('Согласен', 'tlY:1', 'w') + B('Нет, спасибо', 'tlY:0');
  }
  if (U.tq) {
    const q = tlReq(U.tq);
    if (q)
      return `<span class="te-q"><b>${q.n}</b>, ${money(q.c)}. Как попросим?</span>${B('Просто попросить', 'tlS:ask')}${B('Показать цифры', 'tlS:fact', 'w')}${tlProm() ? B('Дать обещание', 'tlS:prom') : ''}${B('Отмена', 'tlX')}`;
    U.tq = null;
  }
  return B('Попросить', 'tlAsk', 'w') + B('Как вам моя работа?', 'tlHow');
}
const tlGot = () => {
  const s = kl();
  return `<div class="te-e"><h3>Оборудование базы</h3><div class="sc" data-k="tle">${Object.entries(KEP)
    .map(
      ([p, n]) =>
        `<section><b>${n}</b>${Object.entries(KEQ)
          .filter(x => x[1].p === p)
          .map(([k, x]) => {
            const o = (s.eq || {})[k],
              w = (s.eo || []).find(y => y.k === k);
            return `<button class="${o ? 'on' : w ? 'wt' : ''}" data-a="tlEqI:${k}" ${o || w ? 'disabled' : ''}><span>${x.n}<small>${w ? `привезут ${fds(w.u)}` : x.s}</small></span><i>${o ? 'Есть' : w ? 'Едет' : money(tlEqC(k))}</i></button>`;
          })
          .join('')}</section>`
    )
    .join('')}</div></div>`;
};
uReg(
  'tel',
  () => {
    const T = tl(),
      c = (U.tl = TLN[U.tl] ? U.tl : 'pz');
    T.u[c] = 0;
    return uPage({
      t: 'Телефон',
      cls: 'te-pg',
      b: `<div class="te-c">${Object.keys(TLN)
        .map(k => {
          const L = T.m[k] || [],
            l = L[L.length - 1];
          return `<button class="${k === c ? 'on' : ''}" data-a="tlC:${k}">${tlPh(k)}<span><b class="ell">${TLN[k][0]}</b><small class="ell">${l ? esc(l.t) : ''}</small></span>${T.u[k] ? `<i class="u-bd1">${T.u[k]}</i>` : ''}</button>`;
        })
        .join(
          ''
        )}</div><div class="te-p"><header>${tlPh(c)}<span><b>${TLN[c][0]}</b><small>${U.tw ? 'печатает…' : 'в сети'}</small></span></header><div class="te-m" id="tlm">${tlBub(T.m[c] || [])}${U.tw ? '<p class="te-w"><s></s><s></s><s></s></p>' : ''}</div><footer>${tlBtn(c)}</footer></div>${TBL() ? tlGot() : ''}`,
      foot: [['B', 'Назад', 'back']],
    });
  },
  () => {
    const e = $('#tlm');
    if (e) e.scrollTop = 1e6;
    if (U.tw && !U.tt) {
      const g = G;
      U.tt = setTimeout(
        () => {
          const f = U.tw;
          U.tw = U.tt = null;
          if (G !== g || !f) return;
          f();
          saveGame();
          if (cur().s === 'tel') render();
        },
        1100 + Math.random() * 700
      );
    }
  }
);
ACT.tlC = c => {
  U.tl = c;
  U.tq = null;
  render();
};
ACT.tlX = () => {
  U.tq = null;
  render();
};
ACT.tlS = how => U.tq && tlSend(U.tq, how);
ACT.tlPick = k => {
  const T = tl(),
    w = k.split('.')[0] === 'tb' ? 'tb' : k;
  if (T.q.some(x => x.q === k)) return toast('Президент уже думает над этим.');
  if ((T.no[w] || 0) > G.d) return toast(`Президент просил вернуться к этому ${fd(T.no[w])}.`);
  if (kl().cd && /^(up|st)/.test(k)) return toast('Сначала выполните условие президента по стройке.');
  U.tl = 'pz';
  U.tq = k;
  if (cur().s === 'tel') render();
  else go('tel');
};
const tlSheet = (t, L) => {
  const Q = L.map(tlReq).filter(Boolean);
  if (!Q.length) return toast('Здесь просить пока нечего.');
  uSheet(
    t,
    Q.map(q => ({
      n: `${esc(q.n)}<small class="kb-lv">${esc(q.s)}</small>`,
      s: money(q.c),
      f: () => ACT.tlPick(q.k),
    })),
    `На счету клуба ${money(uc().bal)}`
  );
};
ACT.tlAsk = () =>
  uSheet(
    'О чём попросить',
    TLG.map(([n, f]) => ({ n, f: () => tlSheet(n, f()) })),
    'Президент смотрит на результаты и деньги клуба'
  );
ACT.tlEqI = k => ACT.tlPick('eq.' + k);
ACT.tlEq = p =>
  tlSheet(KEP[p], [
    ...TLG[0][1]().filter(k => KEQ[k.slice(3)].p === p),
    ...TLG[1][1]().filter(k => tlReq(k).w === p),
    ...(p === 'ac' ? ['sc.1', 'le.1'] : []),
  ]);
ACT.tlY = v => {
  const L = tl().m.pz,
    l = L[L.length - 1],
    a = l && l.a;
  if (!a || !a.c) return;
  a.x = 1;
  const q = tlReq(a.k);
  tlSay('pz', +v ? 'Согласен.' : 'Нет, такие условия нам не подходят.', { w: 1 });
  U.tw = () => {
    if (!+v || !q) {
      tl().no[a.k] = G.d + 21;
      return tlSay('pz', 'Хорошо. Вернёмся к этому позже.');
    }
    if (a.c.t === 'half') {
      if (uc().tb < a.c.half)
        return tlSay('pz', 'В вашем бюджете уже не хватает денег. Вернёмся к этому позже.');
      tlGive(q, a.c.half);
      return tlSay('pz', 'Договорились. Мою половину уже перевели.');
    }
    kl().cd = { ...q.x, ...a.c };
    tlSay('pz', 'По рукам. Жду вас в этот день.');
  };
  tlR();
};
ACT.tlA = i => {
  const L = tl().m.pz,
    l = L[L.length - 1],
    x = l && l.a && TLA[l.a.k];
  if (!x || l.a.x) return;
  l.a.x = 1;
  tlSay('pz', x[+i][0] + '.', { w: 1 });
  U.tw = () => tlSay('pz', x[+i][1]());
  render();
};
ACT.tlHow = () => {
  const v = G.u.conf,
    p = kPos(),
    g = G.u.goals[0];
  tlSay('pz', 'Как вы оцениваете мою работу?', { w: 1 });
  U.tw = () =>
    tlSay(
      'pz',
      (v >= 75
        ? 'Мне очень нравится ваша работа. Просите, что нужно, постараюсь помочь.'
        : v >= 55
          ? 'Работаете хорошо, вопросов к вам нет.'
          : v >= 38
            ? 'Жду большего. Терпение пока есть, но оно не бесконечно.'
            : 'Честно говоря, мне не нравится, как идут дела. Нужны победы, и скоро.') +
        (G.tb[uc().lg]?.[uc().i]?.[0]
          ? p >= 0
            ? ` В таблице мы там, где договорились: ${posIn(uc().lg, uc().i)}-е место.`
            : ` Договаривались быть не ниже ${g.t}-го места, а мы на ${posIn(uc().lg, uc().i)}-м.`
          : '')
    );
  render();
};
ACT.tlAc = t => {
  U.ac = t;
  U.sel.ac = null;
  go('acad');
};
ACT.tlBest = () => {
  tlSay('sc', 'Кого из них подписать первым?', { w: 1 });
  U.tw = () => {
    const y = G.u.prosp.slice().sort((a, b) => b.pt - b.er * 0.5 - (a.pt - a.er * 0.5))[0];
    if (!y) return tlSay('sc', 'Сейчас на просмотре никого. Отправьте меня в поездку, и я найду.');
    tlSay(
      'sc',
      `${y.n}. ${ymWord(y)[0].toUpperCase() + ymWord(y).slice(1)}. ${y.x - G.d < 15 ? `Решать надо до ${fd(y.x)}.` : 'Время подумать есть.'}`,
      { y: y.id }
    );
  };
  render();
};
ACT.tlIll = () => {
  tlSay('dr', 'Кто сейчас в лазарете?', { w: 1 });
  U.tw = () => {
    const L = uc().sq.map(P).filter(inj);
    tlSay(
      'dr',
      L.length
        ? L.map(p => `${pn(p)}, ${p.inj.n}, до ${fd(p.inj.u)}`).join('. ') + '.'
        : 'Никого. Все здоровы, так бы всегда.'
    );
  };
  render();
};
ACT.tlFast = () =>
  uSheet(
    'Ускорить лечение',
    uc()
      .sq.map(P)
      .filter(p => inj(p) && p.inj.u - G.d > 5 && !p.inj.fs)
      .map(p => {
        const n = Math.max(2, Math.round((p.inj.u - G.d) * 0.25));
        return {
          n: esc(pn(p)),
          s: `раньше на ${uDays(n)}`,
          f: () => {
            p.inj.fs = 1;
            p.inj.u -= n;
            const r = clamp(0.24 - 0.05 * kl().b.med - kEq('dy'), 0.06, 0.25);
            (tl().dq = tl().dq || []).push({
              p: p.id,
              d: G.d + Math.max(1, Math.round((p.inj.u - G.d) / 2)),
              r,
            });
            tlSay('dr', `${pn(p)} нужен раньше. Можно ускорить?`, { w: 1 });
            U.tw = () =>
              tlSay(
                'dr',
                `Попробуем. Новый срок ${fd(p.inj.u)}. Опасность, что боль вернётся, около ${Math.round(r * 100)}%.`
              );
            render();
          },
        };
      }),
    'Врач предупредит об опасности'
  );
