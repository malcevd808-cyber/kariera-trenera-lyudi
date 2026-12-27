'use strict';
// ---------- the office of the president: an offer for a star, a star on sale, the last warning, the dismissal ----------
// Classes start with kb-. G.u.kb (may be missing in an old career): q talks that wait, ul the ultimatum {n points, p got,
// m played}, pm the promise {t place, d day}, sd the day of the last talk about a sale, fd the day of the farewell, w why.
// The president is a made-up person. The sentences keep the names of players in the first form: Latin names are not declined.
const kbS = () => (G.u.kb = G.u.kb || { q: [] }),
  kbR = (k, L) => L[hash(k + '|' + G.d + '|' + G.u.club) % L.length],
  kbFans = d => (G.u.fans = clamp((G.u.fans ?? 50) + d, 0, 100)),
  kbC = (n, v) => [`${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}`, v],
  kbPts = n => `${n} ${plural(n, 'очко', 'очка', 'очков')}`,
  kbM = n => `${n} ${plural(n, 'матч', 'матча', 'матчей')}`;
// how many points are asked in five matches: more from a strong club
function kbNeed() {
  const c = uc(),
    L = G.clubs.filter(x => x.lg === c.lg).sort((a, b) => b.r - a.r),
    k = L.findIndex(x => x.i === c.i) / Math.max(1, L.length - 1);
  return clamp(Math.round(5 * interp([0, 0.5, 1], [1.8, 1.35, 1], k)) + [-1, 0, 1][G.u.diff], 4, 10);
}
// the coach leaves: 'ul' the ultimatum is lost, 'own' he goes himself
function kbSack(w) {
  const u = G.u,
    b = kbS();
  b.w = { k: w, ...(b.ul || {}) };
  b.ul = b.pm = null;
  b.q = [];
  u.sacked = 1;
  u.hist.unshift({ y: G.y, c: u.club, x: w === 'own' ? 'Ушёл сам' : 'Уволен' });
  G.jobs = jobList();
  u.rep = clamp(u.rep - (w === 'own' ? 1 : 4), 30, 99);
}
const kbSell = (o, r, fee) => {
  uc().tb += fee * 0.15;
  if (DLQ.length) DLQ[DLQ.length - 1].nt = ['В бюджет идёт 90% суммы'];
  return [`Бюджет +${money(fee * 0.9)}`, 1];
};
const kbO = x => G.offers.find(o => o.id === x.o);
// the coach keeps the player and promises a place
function kbKeep(p, o) {
  const g = G.u.goals.find(g => g.k === 'lg'),
    first = mo(G.d) >= 7,
    t = clamp((g ? g.t : 10) + (first ? 1 : 0), 1, 20),
    d = first ? D(G.y, 12, 31) : D(G.y + 1, 5, 20);
  // a refusal may upset the player, but the coach has stood up for him
  const m = p.mor ?? 65;
  offerAct(o.id, 'no');
  p.mor = clamp(m + 8, 5, 99);
  conf(-4);
  kbFans(4);
  if (posIn(uc().lg, G.u.club)) kbS().pm = { t, d };
  return {
    r: `Хорошо, он остаётся. Но я запомню этот разговор. ${first ? 'К Новому году' : 'К концу сезона'} жду место не ниже ${t}-го.`,
    m: -0.3,
    e: [kbC('Руководство', -4), kbC('Болельщики', 4), [`Обещание: ${t}-е место`, 0]],
  };
}
function kbTake(p, o, k) {
  const fee = o.fee,
    r = offerAct(o.id, 'yes');
  if (!r.ok) return { r: `Странно. Сделки не будет: ${r.x[0].toLowerCase() + r.x.slice(1)}`, m: -0.2, e: [] };
  conf(k);
  kbFans(-4);
  return {
    r: kbR('take', [
      'Разумно. Вы получите 90% суммы вместо обычных 75%. Потратьте их с умом.',
      'Спасибо, что без споров. Отдаю вам 90% суммы. Жду, что команда станет сильнее.',
    ]),
    m: 0.5,
    e: [kbSell(o, r, fee), kbC('Руководство', k), kbC('Болельщики', -4)],
  };
}
// a talk: q what the president says, m the mood, a the answers. An answer: t text, s manner, f() what comes of it:
// {r the reply, m the mood, e what has changed, n the next part of the talk}
const KBT = {
  bid(x) {
    const o = kbO(x),
      p = P(x.p),
      b = C(o.f),
      n = sn(p),
      B = `«${cn(b)}»`;
    return {
      q: kbR('bid', [
        `${B} предлагает сделку на ${money(o.fee)}, игрок ${n}. Такие деньги приходят не каждый год. Что скажете?`,
        `Мне только что звонили. ${B}, ${money(o.fee)}, игрок ${n}. Я готова подписать, но сначала хочу услышать вас.`,
        `Совет директоров хочет принять это предложение: ${n}, ${money(o.fee)}, клуб ${B}. Убедите меня, что мы правы. Или что ошибаемся.`,
      ]),
      a: [
        { t: 'Продаём. Деньги вложим в команду', s: 'calm', f: () => kbTake(p, o, 5) },
        { t: 'Не продаём. С ним мы выполним цель', s: 'bold', f: () => kbKeep(p, o) },
        {
          t: 'Пусть платят больше',
          s: 'bold',
          f: () => {
            const a = Math.round((o.fee * 1.2) / 1e5) * 1e5,
              r = offerAct(o.id, 'ask', a);
            if (r.ok) {
              conf(7);
              kbFans(-4);
              return {
                r: `Вы умеете торговаться. Они согласились на ${money(a)}, и 90% суммы ваши.`,
                m: 0.8,
                e: [kbSell(o, r, a), kbC('Руководство', 7), kbC('Болельщики', -4)],
              };
            }
            if (kbO(x))
              return {
                r: `${dot('Они подняли сумму до ' + money(o.fee))} Больше не дадут.`,
                m: 0,
                e: [],
                n: 'bid2',
              };
            conf(-3);
            return {
              r: 'Они закончили разговор. Предложения больше нет.',
              m: -0.5,
              e: [kbC('Руководство', -3)],
            };
          },
        },
        {
          t: 'Пусть решит сам игрок',
          s: 'calm',
          f: () => {
            const m = p.mor ?? 65,
              go = (b.r > uc().r + 1 || (p.mor ?? 65) < 45) && chance(0.75);
            if (go) {
              const fee = o.fee,
                r = offerAct(o.id, 'yes');
              if (r.ok) {
                kbFans(-2);
                return {
                  r: `Я поговорила с ним. ${n} хочет перейти. Что ж, мы никого не держим.`,
                  m: 0,
                  e: [[`Бюджет +${money(fee * 0.75)}`, 1], kbC('Болельщики', -2)],
                };
              }
            } else offerAct(o.id, 'no');
            p.mor = clamp(m + 10, 5, 99);
            kbFans(3);
            return {
              r: `Я поговорила с ним. ${n} остаётся и благодарит вас за доверие.`,
              m: 0.4,
              e: [['Мораль игрока +10', 1], kbC('Болельщики', 3)],
            };
          },
        },
      ],
    };
  },
  bid2(x) {
    const o = kbO(x),
      p = P(x.p);
    return {
      q: `${dot('Итак, ' + money(o.fee))} Это их последнее слово. Решайте.`,
      a: [
        { t: 'Продаём', s: 'calm', f: () => kbTake(p, o, 5) },
        { t: 'Не продаём. Он нужен команде', s: 'bold', f: () => kbKeep(p, o) },
      ],
    };
  },
  // the coach has put one of the best players on sale himself
  tl(x) {
    const p = P(x.p),
      n = sn(p);
    return {
      m: -0.4,
      q: kbR('tl', [
        `Вижу список на продажу, а в нём ${n}. Это один из лучших игроков клуба. Объясните.`,
        `Болельщики пишут мне с утра: в списке на продажу ${n}. Что происходит?`,
      ]),
      a: [
        {
          t: 'Нужны деньги на усиление',
          s: 'calm',
          f: () => {
            conf(-1);
            return {
              r: 'Допустим. Тогда я хочу увидеть усиление до закрытия окна, а не обещания.',
              m: -0.2,
              e: [kbC('Руководство', -1)],
            };
          },
        },
        {
          t: 'Он не вписывается в мою игру',
          s: 'bold',
          f: () => {
            conf(-3);
            kbFans(-3);
            p.mor = clamp((p.mor ?? 65) - 8, 5, 99);
            return {
              r: 'Странно слышать это про такого игрока. Надеюсь, вы знаете, что делаете.',
              m: -0.6,
              e: [kbC('Руководство', -3), kbC('Болельщики', -3), ['Мораль игрока −8', -1]],
            };
          },
        },
        {
          t: 'Хорошо, снимаю его с продажи',
          s: 'calm',
          f: () => {
            p.tl = 0;
            conf(3);
            kbFans(2);
            p.mor = clamp((p.mor ?? 65) + 6, 5, 99);
            return {
              r: 'Вот и отлично. Такие игроки должны оставаться у нас.',
              m: 0.7,
              e: [kbC('Руководство', 3), kbC('Болельщики', 2), ['Мораль игрока +6', 1]],
            };
          },
        },
      ],
    };
  },
  // the last warning
  warn() {
    const c = uc(),
      g = G.u.goals.find(g => g.k === 'lg'),
      ps = posIn(c.lg, c.i),
      n = kbNeed(),
      w = winOpen(G.d) ? Math.max(1e5, Math.round((budgetOf(c) * 0.12) / 1e5) * 1e5) : 0;
    return {
      m: -0.7,
      q:
        g && ps > g.t
          ? kbR('warn', [
              `Мы на ${ps}-м месте, а ждали другого: «${g.x}». Совет теряет терпение. Что вы предлагаете?`,
              `Садиться не предлагаю. ${ps}-е место при цели «${g.x}». Как вы собираетесь это исправить?`,
            ])
          : 'Место в таблице терпимое, но команда разочаровывает неделю за неделей. Совет теряет терпение. Что вы предлагаете?',
      a: [
        {
          t: `Дайте мне пять матчей`,
          s: 'bold',
          f: () => {
            kbS().ul = { n, p: 0, m: 0 };
            G.u.conf = Math.max(G.u.conf, 20);
            return {
              r: `Хорошо. Пять матчей, ${kbPts(n)}. Наберёте меньше, и мы расстанемся. До тех пор вас никто не тронет.`,
              m: -0.4,
              e: [[`Ультиматум: ${kbPts(n)} за 5 матчей`, 0]],
            };
          },
        },
        w && {
          t: 'Нужны новички',
          s: 'calm',
          f: () => {
            c.tb += w;
            conf(-4);
            return {
              r: `${dot('Найду ' + money(w))} Других денег не будет, и других оправданий тоже.`,
              m: -0.5,
              e: [[`Бюджет +${money(w)}`, 1], kbC('Руководство', -4)],
            };
          },
        },
        {
          t: 'Виноват я. Исправлю',
          s: 'sad',
          f: () => {
            conf(3);
            c.sq.forEach(i => (P(i).mor = clamp((P(i).mor ?? 65) + 3, 5, 99)));
            return {
              r: 'Хотя бы честно. Но на табло смотрят чаще, чем в глаза.',
              m: -0.2,
              e: [kbC('Руководство', 3), ['Мораль команды +3', 1]],
            };
          },
        },
        { t: 'Я ухожу сам', s: 'sad', f: () => ({ n: 'quit' }) },
      ].filter(Boolean),
    };
  },
  quit() {
    return {
      m: -0.2,
      q: 'Вы уверены? Назад дороги не будет: завтра мы объявим имя нового тренера.',
      a: [
        {
          t: 'Да, ухожу',
          s: 'sad',
          f: () => {
            kbSack('own');
            kbS().fd = G.d;
            return {
              r: 'Жаль. Спасибо за работу. Уйти самому тоже надо уметь.',
              m: 0.1,
              e: [['Репутация −1', -1]],
            };
          },
        },
        {
          t: 'Нет, я остаюсь',
          s: 'bold',
          f: () => {
            conf(-2);
            return { r: 'Тогда докажите это на поле.', m: -0.3, e: [kbC('Руководство', -2)] };
          },
        },
      ],
    };
  },
  // the farewell: she stands at the window
  fire() {
    const u = G.u,
      w = kbS().w || {},
      h = kbTally(),
      k = d => (u.rep = clamp(u.rep + d, 30, 99));
    return {
      win: 1,
      m: -0.4,
      z:
        u.sacked === 2
          ? 'Такой стадион, а в новом сезоне сюда приедут совсем другие команды.'
          : 'Люблю этот вид. Жаль, что в последнее время отсюда так редко слышно радость.',
      q:
        u.sacked === 2
          ? 'Клуб вылетел, и содержать прежнюю команду мы не можем. Нам придётся расстаться. Мне правда жаль.'
          : w.k === 'ul' && w.n
            ? `Пять матчей прошли. ${kbPts(w.p)}, а договаривались на ${w.n}. Мы расстаёмся.`
            : `Мы расстаёмся. ${h ? `${kbM(h[0])}, ${h[1]} ${plural(h[1], 'победа', 'победы', 'побед')}: этого мало. ` : ''}Решение совета окончательное.`,
      a: [
        {
          t: 'Спасибо за доверие',
          s: 'calm',
          f: () => {
            k(1);
            return { r: 'И вам спасибо. Удачи в новом клубе.', m: 0.4, e: [['Репутация +1', 1]] };
          },
        },
        {
          t: 'Мне не дали времени',
          s: 'sad',
          f: () => ({ r: 'Времени в футболе не хватает никому. Прощайте.', m: -0.2, e: [] }),
        },
        {
          t: 'Клуб ещё пожалеет',
          s: 'angry',
          f: () => {
            k(-1);
            return { r: 'Возможно. Но это уже не ваша забота.', m: -0.7, e: [['Репутация −1', -1]] };
          },
        },
      ],
    };
  },
};
// matches and wins in this club
function kbTally() {
  const u = G.u,
    L = G.fx.filter(f => f.s && !isFr(f.k) && (f.h === u.club || f.a === u.club) && f.d <= G.d),
    n = Math.min(L.length, u.m[0] - (u.m0 || 0));
  if (n < 1) return null;
  const M = L.sort((a, b) => a.d - b.d).slice(-n);
  return [n, M.filter(f => (f.h === u.club ? f.s[0] > f.s[1] : f.s[1] > f.s[0])).length];
}

// ---------- when the president calls ----------
const kbOk = x =>
  x.k === 'bid'
    ? !!kbO(x) && !!P(x.p) && P(x.p).c === G.u.club && uc().sq.length > 17
    : x.k === 'tl'
      ? !!P(x.p) && P(x.p).c === G.u.club && !!P(x.p).tl
      : x.k === 'warn'
        ? G.u.conf < 40 && !kbS().ul
        : false;
function kbNext() {
  const b = G.u.kb;
  if (!b || !b.q || !b.q.length) return null;
  b.q = b.q.filter(x => kbOk(x));
  return b.q.find(x => G.d >= (x.d || 0)) || null;
}
function kbDue() {
  if (!G || SET.kb === 0 || G.ch || MUTE) return null;
  if (G.u.sacked) return (G.u.kb || {}).fd === G.d ? null : { k: 'fire' };
  if ((G.cer && G.cer.length) || G.sum || gaDue() || DLQ.length) return null;
  return kbNext();
}
function kbGo() {
  const x = kbDue();
  if (!x) return false;
  ADV.on = false;
  NAV = [
    { s: 'hub', a: { t: 'main' } },
    { s: 'kab', a: { x } },
  ];
  render();
  saveGame();
  return true;
}
const kbAdd = x => {
  const q = (kbS().q = kbS().q || []);
  if (!q.some(y => y.k === x.k && y.p === x.p)) q.push(x);
};
// a rich club writes to the president about one of the best players. Rarely: about once in a season and a half
function kbBid() {
  const u = G.u,
    b = kbS(),
    c = uc(),
    // an ordinary offer for a star is a reason too
    star = p => p && p.c === u.club && !p.loan && !p.tl && rankIn(p) < 3;
  if (b.sd && G.d - b.sd < 150) return;
  let o = G.offers.find(
    o => o.t === 'buy' && o.d >= G.d - 1 && star(P(o.p)) && o.fee >= valueOf(P(o.p), G.d) * 0.85
  );
  if (!o && winOpen(G.d) && dm(G.d) !== 1 && chance(0.008)) {
    const L = c.sq
      .map(P)
      .filter(p => star(p) && (!p.jd || G.d - p.jd > 200) && !G.offers.some(o => o.p === p.id));
    if (!L.length || c.sq.length < 20) return;
    const p = pick(L),
      v = valueOf(p, G.d),
      fee = Math.round((v * rf(1.1, 1.4)) / 1e5) * 1e5,
      B = G.clubs.filter(
        x =>
          x.i !== c.i &&
          LG[x.lg] &&
          x.r >= p.o - 5 &&
          x.r >= c.r - 1 &&
          x.tb >= fee &&
          x.sq.length < 34 &&
          !RESV.includes(x.n)
      );
    if (!B.length) return;
    o = {
      id: ++G.mid,
      p: p.id,
      f: pick(B).i,
      fee,
      mx: fee * rf(1, 1.35),
      t: 'buy',
      d: G.d,
      x: G.d + 7,
      pt: 2,
    };
    G.offers.push(o);
    msg(
      'Предложение по игроку',
      `«${cn(o.f)}» хочет ${pn(p)}`,
      `Сумма предложения: ${dot(money(fee))} Наша оценка: ${dot(money(v))} Клуб обратился прямо к президенту.`,
      { t: 'offer', id: o.id }
    );
  }
  if (!o || !kbOk({ k: 'bid', o: o.id, p: o.p })) return;
  b.sd = G.d;
  kbAdd({ k: 'bid', o: o.id, p: o.p });
}
// the ultimatum and the promise
function kbCheck() {
  const u = G.u,
    b = u.kb;
  if (!b || u.sacked) return;
  if (b.ul && b.ul.m >= 5) {
    const l = b.ul;
    if (l.p >= l.n) {
      b.ul = null;
      u.conf = Math.max(u.conf, 46);
      u.warn = 0;
      msg(
        'Президент клуба',
        'Ультиматум выполнен',
        `${kbPts(l.p)} за пять матчей. Слово вы сдержали, и руководство снова с вами. Продолжайте.`
      );
    } else kbSack('ul');
  }
  if (b.pm && G.d >= b.pm.d) {
    const t = b.pm.t,
      n = posIn(uc().lg, u.club),
      ok = n && n <= t;
    b.pm = null;
    conf(ok ? 8 : -12);
    msg(
      'Президент клуба',
      ok ? 'Обещание выполнено' : 'Обещание не выполнено',
      ok
        ? `Договаривались о ${t}-м месте, команда на ${n}-м. Вы были правы, что не продали игрока.`
        : `Договаривались о ${t}-м месте, а команда на ${n}-м. Тогда мы отказались от больших денег. Совет это помнит.`
    );
  }
}
{
  const e = endDay;
  endDay = () => {
    const u = G.u,
      w = u.warn;
    if (u.kb && u.kb.c !== undefined && u.kb.c !== u.club) u.kb = null;
    // while the ultimatum lasts nobody is dismissed
    if (u.kb && u.kb.ul) u.conf = Math.max(u.conf, 16);
    e();
    if (SET.kb === 0 || G.ch || MUTE) return;
    kbCheck();
    if (u.sacked) return;
    if (u.warn && !w && !kbS().ul) kbAdd({ k: 'warn' });
    kbBid();
    if (u.kb) u.kb.c = u.club;
  };
  const r = applyResult;
  applyResult = (f, res) => {
    r(f, res);
    const u = G.u,
      l = u.kb && u.kb.ul;
    if (!l || MUTE || isFr(f.k) || (f.h !== u.club && f.a !== u.club)) return;
    const i = f.h === u.club ? 0 : 1,
      d = f.s[i] - f.s[1 - i];
    l.m++;
    l.p += d > 0 ? 3 : d ? 0 : 1;
  };
  const j = takeJob;
  takeJob = i => {
    j(i);
    G.u.kb = null;
  };
  const t = ACT.tl;
  ACT.tl = i => {
    t(i);
    const p = P(+i);
    if (SET.kb !== 0 && !G.ch && p && p.tl && rankIn(p) < 3 && !(kbS().td > G.d - 200)) {
      kbS().td = G.d;
      kbAdd({ k: 'tl', p: p.id, d: G.d + 1 });
    }
  };
  const s = stopWhy;
  stopWhy = b => kbGo() || s(b);
  for (const k of ['cerN', 'skEnd']) {
    const f = ACT[k];
    ACT[k] = (...a) => {
      f(...a);
      if (cur().s !== 'cer' && cur().s !== 'gala') kbGo();
    };
  }
}
// ---------- what is seen on the other screens ----------
function kbLine() {
  const l = G.u.kb && G.u.kb.ul;
  return l ? `Ультиматум: ${l.p} из ${kbPts(l.n)}, осталось ${kbM(5 - l.m)}` : '';
}
function kbGoals() {
  const b = G.u.kb || {},
    r = (t, s, v) =>
      `<div class="u-gr"><span><b>${t}</b><small>${s}</small></span><span class="e"><b>${v}</b></span></div>`;
  return b.ul || b.pm
    ? `<h3>Вы обещали президенту</h3>${b.ul ? r(`${kbPts(b.ul.n)} за пять матчей`, `Осталось ${kbM(5 - b.ul.m)}. Иначе увольнение`, `Набрано ${b.ul.p}`) : ''}${b.pm ? r(`Место не ниже ${b.pm.t}-го`, `Вы не дали продать игрока. Проверят ${fdy(b.pm.d)}`, `Сейчас ${posIn(uc().lg, G.u.club) || '–'}-е`) : ''}`
    : '';
}

// ---------- the scene ----------
const KBP = 'Business_Female_02',
  KBN = 'Президент клуба';
const KAB = Object.assign(Object.create(PRS), {
  S: null,
  k: 0,
  wt: null,
  on() {
    return cur().s === 'kab' && $('#kab');
  },
  html(x) {
    return `<div class="scr prs kb" id="kab"><div class="pr3" id="pr3"></div><div class="prv"></div><img class="kb-pt" src="img/nw/l_prezident.webp" alt=""><div class="prt">${badge(uc(), 's')}<b class="wd">Кабинет президента</b><span class="sm">${{ bid: 'Предложение по игроку', tl: 'Игрок на продаже', warn: 'Серьёзный разговор', fire: 'Последний разговор' }[x.k]}</span><div class="sp"></div><button class="b" data-a="kbSk" id="prsk" style="display:none">Пропустить</button></div><div class="prl" id="prl"></div><div class="prb" id="prb"></div><div class="prw ld" id="prw" style="${LDG.col(uc())}">${LDG.html('kab', 'Вы идёте по коридору клуба', 'prp')}</div></div>`;
  },
  flat() {
    this.S = null;
    $('#pr3')?.classList.add('fl');
    $('#kab')?.classList.add('fl');
  },
  async load() {
    const c = uc(),
      host = $('#pr3'),
      k = this.k,
      ok = () => {
        if (k !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#prp');
        if (e) e.style.width = v + '%';
      };
    if (SET.p3 === 0) return this.flat();
    let cv;
    try {
      await trxLib();
      ok();
      cv = document.createElement('canvas');
      host.appendChild(cv);
      const S = (this.S = new TRX.Office(cv, 'img/kab/', 'img/press/m/'));
      await S.init({ clips: 'img/press/clips.bin', tint: cl3(uSolid(c)), crest: await crImg(c) });
      ok();
      bar(45);
      const [w, me, su] = await Promise.all([
        S.add(KBP, 1, 0),
        S.add(LOOK(), 1, 0),
        S.tex('img/kab/prez.webp', 1, { up: 1 }),
      ]);
      ok();
      // the same clothes as on the portrait in the letters, no glasses
      for (const x of w.ms) {
        const n = x.material.name;
        if (n === 'glass') x.visible = false;
        else if (su && n !== 'head' && n !== 'hair') x.material.map = su;
      }
      this.w = w;
      this.me = me;
      this.m = [w, me];
      w.z = me.z = {};
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      this.place(this.x0.k === 'fire');
      S.warm();
      bar(100);
      this.last = this.ft = this.fn = 0;
      requestAnimationFrame(t => this.loop(t, S));
    } catch (e) {
      if (e === PRS) throw e;
      console.warn('kab 3d', e);
      this.free();
      cv && cv.remove();
      this.flat();
    }
  },
  idle() {},
  // where the president is: at the desk or at the window
  place(win) {
    const R = TRX.ROOM,
      w = this.w;
    this.win = win;
    if (win) {
      w.at(...R.win, 0.97);
      w.play('m_idle_neutral_02', { fade: 0, at: 1 });
    } else {
      w.at(...R.desk, 0.97);
      w.play('m_sit_table_idle_neutral_01', { fade: 0, at: 3 });
    }
  },
  // the president in the picture
  pres(back, f) {
    const S = this.S,
      w = this.w;
    if (!S) return;
    const R = TRX.ROOM;
    this.me.g.visible = this.me.bl.visible = false;
    S.lamp(this.win ? 2 : 0);
    w.g.visible = w.bl.visible = true;
    if (this.win) {
      w.at(R.win[0], R.win[1], back ? Math.PI / 2 + 0.25 : -Math.PI / 2 - 0.3, 0.97);
      w.lk = back ? null : S.V(-0.3, 1.36, 0.5);
      w.lw = back ? 0 : 1;
      for (let i = 0; i < 4; i++) w.tick(0.05);
      if (back) return this.cam([1.5 + 0.28, 0.02, 48, 0], 0, { z: 0.012 });
    } else w.lk = S.V(0.72, 1.62, -1.35);
    w.hv = null;
    w.tick(0.05);
    this.cam(this.on3(w, f || (this.win ? 25 : 15.5), 0.46, 0.1, this.win ? 0.45 : 0.5), 0, { z: 0.008 });
  },
  coach() {
    const S = this.S,
      m = this.me;
    if (!S) return;
    this.w.g.visible = this.w.bl.visible = false;
    S.lamp(1);
    m.path = null;
    m.walk = 0;
    m.at(...TRX.ROOM.coach);
    m.play('m_idle_neutral_01', { fade: 0, at: 2 });
    m.lk = this.win ? S.V(0.75, 1.5, -1.6) : S.V(0.1, 1.28, -3.1);
    m.lw = 1;
    m.hv = null;
    for (let i = 0; i < 6; i++) m.tick(0.05);
    this.cam(this.on3(m, 24, 0.46, 0.1, 0.9), 0, { z: 0.005 });
  },
  say(m, tx, s, md) {
    if (!this.S) return;
    const g = {
      calm: 'neutral_01',
      bold: 'self_assured_01',
      angry: 'angry_01',
      sad: 'nervous_01',
    }[s];
    m.upper(
      m === this.w
        ? pick(['f_gestic_talk_neutral_01', 'f_gestic_talk_neutral_02', 'f_gestic_talk_self-assured_01'])
        : 'm_gestic_talk_' + (g || 'neutral_02'),
      { w: this.win || m === this.me ? 0.7 : 0.75, at: Math.random() }
    );
    m.mood = (md || 0) * (m === this.w ? 0.6 : 1);
    m.speak(tx, 14);
  },
  hush(m) {
    if (!this.S) return;
    m.upper(null);
    m.say = null;
  },
  // a quiet fire: a low hum and rare cracks
  fire(on) {
    if (this.fr) {
      try {
        this.fr.stop();
      } catch (e) {}
      this.fr = null;
    }
    if (!on || !SFX.x || !SET.snd) return;
    const x = SFX.x,
      n = x.createBuffer(1, x.sampleRate * 7, x.sampleRate),
      d = n.getChannelData(0);
    let a = 0;
    for (let i = 0; i < d.length; i++) {
      a = 0.992 * a + 0.03 * (Math.random() * 2 - 1);
      d[i] = a * 0.5;
    }
    for (let k = 0; k < 46; k++) {
      let i = (Math.random() * (d.length - 3000)) | 0;
      const v = 0.1 + Math.random() ** 3 * 0.8,
        l = 60 + Math.random() * 500;
      for (let j = 0; j < l * 4; j++) d[i++] += (Math.random() * 2 - 1) * v * Math.exp(-j / l);
    }
    const s = x.createBufferSource(),
      g = x.createGain();
    s.buffer = n;
    s.loop = true;
    g.gain.value = 0.16;
    s.connect(g);
    g.connect(x.destination);
    s.start();
    this.fr = s;
  },
  async run(a) {
    const k = ++this.k;
    this.hold = 0;
    this.m = [];
    this.w = this.me = this.cm = null;
    this.pf = 0;
    this.x0 = a.x;
    // the offer went away while the door was opening: there is nothing to talk about
    if (a.x.o !== undefined && !kbO(a.x)) return this.quit();
    SFX.on();
    SFX.lvl(0);
    try {
      await this.load();
      const e = $('#prw');
      if (e) {
        e.classList.add('off');
        setTimeout(() => e.remove(), 500);
      }
      if (!this.on()) throw PRS;
      this.fire(1);
      if (this.S) await this.enter(a.x);
      let n = a.x.k,
        i = 0;
      while (n) n = await this.part(a.x, KBT[n](a.x), i++);
      if (k === this.k) this.quit();
    } catch (e) {
      if (e !== PRS) {
        console.error('kab', e);
        if (this.on()) this.quit();
      }
    }
  },
  async enter(x) {
    const S = this.S,
      w = this.w,
      me = this.me,
      R = TRX.ROOM,
      sk = $('#prsk');
    if (x.k === 'fire') return;
    if (sk) sk.style.display = '';
    this.intro = 1;
    $('#kab').classList.add('kb-w');
    try {
      S.lamp(0);
      w.lk = S.V(0.1, 0.8, -2.5);
      me.at(1.9, -0.1, Math.PI + 0.6);
      me.walk = 0;
      me.go(
        [
          [1.95, 0.1],
          [1.5, -0.62],
          [1.08, -1.12],
          [R.back[0], R.back[1]],
        ],
        {
          v: 1.15,
          done: () => {
            const y0 = me.g.rotation.y,
              t0 = S.time;
            me.play('m_idle_neutral_01', { fade: 0.45, at: 1 });
            me.lk = S.V(0, 1.25, -3.1);
            // turns to the desk
            me.reach = () => {
              const u = Math.min(1, (S.time - t0) / 0.7),
                d = Math.atan2(Math.sin(R.back[2] - y0), Math.cos(R.back[2] - y0));
              me.g.rotation.y = y0 + d * u * u * (3 - 2 * u);
              if (u >= 1) me.reach = null;
            };
          },
        }
      );
      this.cam([0.02, -0.07, 49, 0], 0);
      this.cam([0.03, -0.06, 42, 0], 4.6);
      await this.wait(1300);
      w.lk = S.V(0.8, 1.62, -1.3);
      await this.wait(2500);
    } finally {
      this.intro = 0;
      $('#kab')?.classList.remove('kb-w');
      me.reach = null;
      if (sk) sk.style.display = 'none';
    }
  },
  btn(t) {
    const b = $('.prr');
    if (b) b.insertAdjacentHTML('beforeend', `<button class="b p pri" data-a="kbN">${t}</button>`);
    this.hold = 1;
    return new Promise((r, z) => {
      this.nx = r;
      this.rej = z;
    }).finally(() => {
      this.hold = 0;
      this.nx = null;
    });
  },
  // one part of the talk: the president, the answers, the reply. Gives the name of the next part
  async part(x, t, i) {
    const big = $('#prb'),
      k = this.k,
      w = this.w,
      me = this.me,
      box = () => {
        big.innerHTML = '<div class="prq"><h2 id="prqt"></h2></div>';
      };
    this.low(KBN, `«${cn(uc())}»`);
    if (t.z) {
      // the first words are said to the window
      this.pres(1);
      box();
      await this.type('#prqt', t.z, 22);
      await this.wait(1300);
    }
    this.pres();
    box();
    if (this.S) this.say(w, t.q, 'calm', t.m);
    await this.type('#prqt', t.q, 25);
    await this.wait(650);
    if (this.S) {
      this.hush(w);
      this.coach();
    }
    // without 3D there is only the portrait of the president
    if (this.S) this.low(G.u.nm, `главный тренер «${cn(uc())}»`);
    big.insertAdjacentHTML(
      'beforeend',
      `<div class="pra">${t.a.map((a, n) => `<button data-a="kbA:${n}" ${n ? '' : 'class="pri"'}>${esc(a.t)}</button>`).join('')}</div>`
    );
    if (NFO.on) NFO.set($('.pra .pri'));
    this.hold = 1;
    const n = await new Promise((r, z) => {
      this.ans = r;
      this.rej = z;
    }).finally(() => {
      this.hold = 0;
      this.ans = null;
    });
    if (k !== this.k) throw PRS;
    const a = t.a[n],
      R = a.f();
    // the answer is given: the talk will not begin again after a restart
    if (!R.n || R.n === 'bid2') this.over(x, R.n);
    big.innerHTML = `<div class="prr"><p class="b6">«<span id="prat"></span>»</p></div>`;
    if (this.S) this.say(me, a.t, a.s, { bold: 0.3, angry: -0.9, sad: -0.6 }[a.s] || 0);
    await this.type('#prat', a.t, 26);
    await this.wait(900);
    if (this.S) this.hush(me);
    if (!R.r) return R.n;
    this.low(KBN, `«${cn(uc())}»`);
    this.pres(0, this.win ? 25 : 14);
    big.innerHTML = '<div class="prr"><p class="b6" id="prqt"></p><div class="chips" id="pre"></div></div>';
    if (this.S) this.say(w, R.r, 'calm', R.m);
    await this.type('#prqt', R.r, 25);
    const e = $('#pre');
    if (e)
      e.innerHTML = R.e
        .map(([t, s]) => `<span class="ch ${s > 0 ? 'gd' : s < 0 ? 'bd' : ''}">${esc(t)}</span>`)
        .join('');
    await this.btn(R.n ? 'Дальше' : G.u.sacked ? 'Искать новый клуб' : 'Выйти');
    if (k !== this.k) throw PRS;
    return R.n;
  },
  over(x) {
    const b = kbS();
    if (x.k === 'fire') b.fd = G.d;
    else b.q = (b.q || []).filter(y => y.k !== x.k || y.p !== x.p);
    saveGame();
  },
  quit() {
    this.close();
    if (G.u.sacked) {
      NAV = [{ s: 'jobs', a: {} }];
      render();
      saveGame();
      return;
    }
    NAV = [{ s: 'hub', a: { t: 'main' } }];
    saveGame();
    if (!dlNow()) render();
  },
  close() {
    this.fire(0);
    PRS.close.call(this);
  },
});
SCR.kab = a => KAB.html(a.x);
SCR.kab.after = a => {
  if (a.go) return;
  a.go = 1;
  KAB.run(a);
};
ACT.kbA = i => KAB.ans && KAB.ans(+i);
ACT.kbN = () => KAB.nx && KAB.nx();
ACT.kbSk = () => {
  const p = KAB;
  if (!p.intro) return;
  p.wait = () => Promise.resolve();
  if (p.wt) p.wt();
  setTimeout(() => delete p.wait, 60);
};
document.addEventListener('pointerdown', e => {
  if (cur().s === 'kab' && !e.target.closest('button')) KAB.tap();
});
window.addEventListener('resize', () => {
  if (KAB.S) KAB.fit();
});
