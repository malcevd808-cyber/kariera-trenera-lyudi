'use strict';
// ---------- inbox ----------
function msg(f, t, x, a) {
  if (MUTE) return;
  G.inbox.unshift({
    id: ++G.mid,
    d: G.d,
    f,
    t,
    x,
    a: a || null,
    r: /^(Новости|Награды)/.test(f) || t.endsWith('восстановился') ? 1 : 0,
  });
  if (G.inbox.length > 90) G.inbox.length = 90;
  return G.inbox[0];
}
const unread = () => G.inbox.filter(m => !m.r).length;
function welcome() {
  const u = G.u,
    c = uc();
  msg(
    'Президент клуба',
    'Добро пожаловать в ' + cn(c),
    `${u.nm}, рады видеть вас в клубе. Трансферный бюджет на сезон: ${dot(money(c.tb))} Цели руководства ждут вас в разделе «Офис». Трансферное окно открыто до 1 сентября.`
  );
  msg(
    'Помощник тренера',
    'С чего начать',
    'Проверьте состав и схему в разделе «Команда», назначьте капитана и исполнителей стандартов. Скаутов академии можно отправить в поездку в разделе «Академия».'
  );
}
// ---------- board ----------
function boardGoals() {
  const u = G.u,
    c = uc(),
    k = c.lg,
    rk =
      G.clubs
        .filter(x => x.lg === k)
        .sort((a, b) => b.r - a.r)
        .findIndex(x => x.i === c.i) + 1,
    n = G.clubs.filter(x => x.lg === k).length,
    g = [];
  const T = LG[k].t,
    e = EPL[k];
  let tgt, txt;
  if (rk === 1) {
    tgt = 1;
    txt = 'Выиграть чемпионат';
  } else if (T === 2) {
    if (rk <= 6) {
      tgt = 3;
      txt = 'Выйти в высший дивизион (топ-3)';
    } else if (rk <= 14) {
      tgt = 10;
      txt = 'Финишировать в первой десятке';
    } else {
      tgt = n - 3;
      txt = 'Не попасть в последнюю тройку';
    }
  } else if (rk <= 3) {
    tgt = 3;
    txt = 'Финишировать в тройке';
  } else if (e && rk <= e[0] + 1) {
    tgt = e[0];
    txt = 'Попасть в зону Лиги чемпионов (топ-' + e[0] + ')';
  } else if (rk <= 8) {
    tgt = 8;
    txt = 'Финишировать в первой восьмёрке';
  } else if (rk <= n - 6) {
    tgt = n - 7;
    txt = 'Место не ниже ' + (n - 7) + '-го';
  } else {
    tgt = n - 3;
    txt = 'Сохранить место в лиге';
  }
  g.push({ k: 'lg', x: txt, t: tgt, w: 3 });
  const cr = T === 1 ? (rk <= 3 ? 'SF' : rk <= 8 ? 'QF' : 'R16') : 'R32';
  g.push({
    k: 'cup',
    c: 'CUP_' + LG[k].c,
    x: CUPN[LG[k].c] + ': дойти до ' + RN[cr].replace('финала', 'финала'),
    t: cr,
    w: 1,
  });
  for (const e2 in EUR)
    if (G.cp[e2] && G.cp[e2].teams.includes(c.i)) {
      const top = c.r >= 84 ? 'QF' : c.r >= 80 ? 'R16' : e2 === 'ACL' ? 'QF' : 'PO';
      g.push({
        k: 'eur',
        c: e2,
        x: EUR[e2].n + (top === 'PO' ? ': выйти из общего этапа' : ': дойти до ' + RN[top]),
        t: top,
        w: 2,
      });
    }
  g.push({ k: 'fin', x: 'Не уйти в минус по бюджету', t: 0, w: 1 });
  g.push({ k: 'you', x: 'Дать молодёжи до 21 года 25 матчей в сумме', t: 25, w: 1 });
  u.goals = g;
}
const KOI = { R64: 0, R32: 1, PO: 1, R16: 2, QF: 3, SF: 4, F: 5, W: 6 };
function reached(k, c) {
  const cp = G.cp[k];
  if (!cp) return null;
  if (cp.w === c) return 'W';
  let b = null;
  for (const f of G.fx)
    if (
      f.k === k &&
      f.ko != null &&
      (f.h === c || f.a === c) &&
      typeof f.r === 'string' &&
      (b == null || KOI[f.r] > KOI[b])
    )
      b = f.r;
  for (const f of G.fx)
    if (f.k === k && typeof f.r === 'string' && (f.h === c || f.a === c) && (b == null || KOI[f.r] > KOI[b]))
      b = f.r;
  if (b == null && cp.t === 'cup' && cp.alive.includes(c)) return cp.rn[Math.min(5, cp.ri + 1)];
  return b;
}
function outOf(k, c) {
  const cp = G.cp[k];
  if (!cp || cp.w === c) return false;
  if (cp.t === 'eur' && cp.ph === 'L') return false;
  if (cp.t === 'cup' && cp.alive.includes(c)) return false;
  return !G.fx.some(f => f.k === k && !f.s && (f.h === c || f.a === c));
}
function goalState(g) {
  const c = G.u.club,
    lk = uc().lg;
  if (g.k === 'lg') {
    const p = posIn(lk, c),
      pl = G.tb[lk][c][0];
    return {
      v: pl ? p + '-е место' : 'сезон не начался',
      ok: !pl || p <= g.t,
      done: G.fx.every(f => f.k !== lk || f.s),
    };
  }
  if (g.k === 'cup' || g.k === 'eur') {
    const r = reached(g.c, c),
      ok = r && KOI[r] >= KOI[g.t],
      o = outOf(g.c, c);
    return {
      v:
        r === 'W'
          ? 'трофей взят'
          : r
            ? RN[r] + (o ? ', вылет' : '')
            : o
              ? 'вылет'
              : g.k === 'eur'
                ? 'общий этап'
                : 'ещё не начали',
      ok: ok || !o,
      done: !!ok || o,
    };
  }
  if (g.k === 'fin') return { v: money(uc().tb), ok: uc().tb >= 0 };
  const n = sum(
    uc()
      .sq.map(P)
      .filter(p => ageOf(p, G.d) <= 21),
    p => p.s[0]
  );
  return { v: n + ' из ' + g.t, ok: n >= g.t * seasonPart(), done: n >= g.t };
}
const seasonPart = () => clamp((G.d - D(G.y, 8, 14)) / 280, 0, 1);
const boardWord = v =>
  v >= 80
    ? 'в восторге'
    : v >= 62
      ? 'довольно'
      : v >= 45
        ? 'спокойно'
        : v >= 28
          ? 'обеспокоено'
          : 'на грани решения об отставке';
function conf(d) {
  G.u.conf = clamp(G.u.conf + d * (d < 0 ? [0.6, 1, 1.25][G.u.diff] : 1), 0, 100);
}
function afterUser(f, res) {
  const u = G.u,
    i = f.h === u.club ? 0 : 1,
    o = i ? f.h : f.a,
    gd = res.s[i] - res.s[1 - i],
    pts = gd > 0 ? 3 : gd === 0 ? 1 : 0,
    df = uc().r - C(o).r + (f.n ? 0 : i ? -2.4 : 2.4),
    pw = 1 / (1 + Math.exp(-(df - 2.2) * 0.13)),
    pl = 1 / (1 + Math.exp((df + 2.2) * 0.13)),
    ex = 3 * pw + (1 - pw - pl);
  recUser(f, res, gd);
  u.m[0]++;
  u.m[gd > 0 ? 1 : gd === 0 ? 2 : 3]++;
  const imp = LG[f.k] ? 1 : f.r === 'F' ? 2 : 1.2;
  conf((pts - ex) * 1.2 * imp);
  u.fans = clamp(u.fans + (pts - ex) * 1.5 + (gd >= 3 ? 1 : gd <= -3 ? -1.5 : 0), 0, 100);
  u.rep = clamp(u.rep + (pts - ex) * 0.07 * imp, 30, 99);
  const c = uc(),
    on = new Set(res.xi[i].concat(res.sub[i].map(s => s.in)));
  for (const id of c.sq) {
    const p = P(id),
      rk = c.sq.map(P).filter(q => q.o > p.o).length;
    let d = gd > 0 ? 1.6 : gd < 0 ? -1.6 : 0;
    if (on.has(id)) {
      p.bn = 0;
      d += 1.2;
      if ((res.rat[id] || 6) >= 8) d += 1.5;
    } else if (!(p.inj && p.inj.u > G.d) && !p.ban) {
      p.bn = (p.bn || 0) + 1;
      d -= rk < 11 ? 2.2 : rk < 16 ? 0.9 : 0.25;
    }
    d += (62 - p.mor) * 0.03;
    p.mor = clamp(p.mor + d, 5, 99);
  }
  if (i === 0 && !f.n) {
    const fill = clamp(
        0.72 + (u.fans - 50) * 0.004 + (C(o).r - c.r) * 0.006 + (EUR[f.k] ? 0.08 : 0),
        0.35,
        1
      ),
      att = Math.round(c.cap * fill),
      pr = interp([60, 70, 78, 85, 90], [9, 16, 30, 52, 65], c.r);
    f.att = att;
    fin('tick', att * pr);
  } else if (f.n) fin('tick', c.cap * 12);
  if (EUR[f.k])
    fin('prize', { UCL: 2.6e6, UEL: 6e5, UECL: 3e5, ACL: 7e5 }[f.k] * (gd > 0 ? 1 : gd === 0 ? 0.45 : 0.2));
  if (gd <= -4)
    msg(
      'Болельщики',
      'Крупное поражение',
      `Поражение ${res.s[i]}:${res.s[1 - i]} от «${cn(o)}» разозлило трибуны.`
    );
}
function fin(k, v) {
  const c = uc();
  c.bal += v;
  G.u.fin = G.u.fin || {};
  G.u.fin[k] = (G.u.fin[k] || 0) + v;
}
const FINN = {
  tick: 'Билеты',
  tv: 'Телеправа',
  spon: 'Спонсоры',
  prize: 'Призовые',
  sale: 'Продажа игроков',
  buy: 'Покупка игроков',
  wage: 'Зарплаты',
  sign: 'Подписные и компенсации',
  youth: 'Скауты и академия',
  fac: 'Содержание клуба',
};
function onTrophy(k, c) {
  if (isPst(k)) return psWin(k, c);
  if (c === G.u.club) {
    (G.cer = G.cer || []).push(k);
    G.cy = G.y;
    G.u.troph.push({ k, y: G.y, c });
    conf(18);
    G.u.rep = clamp(G.u.rep + 3, 30, 99);
    fin('prize', { UCL: 4e7, UEL: 1.5e7, UECL: 8e6, ACL: 1.2e7 }[k] || 4e6);
    msg(
      'Президент клуба',
      'Трофей: ' + kName(k),
      `Поздравляем! «${cn(c)}» выигрывает турнир «${kName(k)}» сезона ${G.y}/${(G.y + 1) % 100}. Премиальные уже на счету клуба.`
    );
  } else if (EUR[k] || k === 'CUP_' + LG[uc().lg]?.c)
    msg('Новости', kName(k) + ': победитель', `«${cn(c)}» выигрывает турнир «${kName(k)}».`);
}
// ---------- transfers ----------
const wageBill = c => sum(c.sq, i => (P(i).loan ? P(i).w * 0.6 : P(i).w));
function wageCap() {
  const c = uc();
  return Math.round((c.wb || wageBill(c) * 1.12 + 5e4) / 1e3) * 1e3;
}
function rankIn(p) {
  const c = C(p.c);
  return c.sq.map(P).filter(q => q.o > p.o).length;
}
function askOf(p, buyer) {
  const v = valueOf(p, G.d),
    r = rankIn(p),
    s = C(p.c);
  let m = r < 3 ? 1.55 : r < 7 ? 1.35 : r < 12 ? 1.2 : r < 18 ? 1.02 : 0.88;
  if (p.tl) m *= 0.82;
  if (buyer && C(buyer).lg === s.lg) m *= 1.08;
  if (p.pt - p.o >= 7) m *= 1.08;
  m *= [0.92, 1, 1.1][G.u.diff];
  return v * m * (1 + ((hash(p.n) % 21) - 10) / 100);
}
function interest(p, ci) {
  const c = C(ci),
    o = p.c != null ? C(p.c) : null,
    lvl = c.r - (p.o - 1);
  let s =
    50 +
    lvl * 6 +
    (o ? (c.r - o.r) * 3 : 18) +
    (LG[c.lg]?.c === 'KSA'
      ? ageOf(p, G.d) >= 29
        ? 16
        : -14
      : LG[c.lg]?.c === 'USA'
        ? ageOf(p, G.d) >= 31
          ? 14
          : -8
        : ['BRA', 'ARG', 'MEX'].includes(cc3(c.lg))
          ? p.nat === cc3(c.lg)
            ? 6
            : -16
          : 0) +
    (EUR.UCL && G.cp.UCL?.teams.includes(ci) ? 8 : 0);
  if (o && rankIn(p) > 13) s += 14;
  if (p.tl) s += 12;
  if (p.mor < 35) s += 12;
  return clamp(s, 0, 100);
}
function startBuy(pid) {
  const p = P(pid),
    r = rankIn(p),
    s = C(p.c),
    ask = askOf(p, G.u.club);
  let no = null;
  if (p.loan) no = 'Игрок в аренде. Его клуб не продаёт до её окончания.';
  else if ((p.nt || 0) > G.d) no = 'Клуб прервал переговоры. Вернитесь позже.';
  else if (r < 3 && uc().r < s.r - 3 && !p.tl && chance(0.6)) {
    no = 'Клуб не продаёт лидера команде слабее себя.';
    p.nt = G.d + 10;
  }
  return {
    t: 'buy',
    p: pid,
    no,
    ask: Math.round(ask / 5e4) * 5e4,
    min: ask * rf(0.88, 0.95),
    pat: 4,
    st: 'club',
    log: [],
  };
}
function clubReply(n, o) {
  const p = P(n.p),
    val = o.fee + (o.swap != null ? valueOf(P(o.swap), G.d) * 0.85 : 0) + n.ask * (o.pct || 0) * 0.004;
  if (o.ins) n.insK = 1;
  if (
    val * (o.ins ? 0.96 : 1) >= n.ask * 0.985 ||
    (val * (o.ins ? 0.96 : 1) >= n.min && (n.pat <= 2 || chance(0.45)))
  ) {
    n.st = 'player';
    n.deal = o;
    n.want = wantOf(p);
    if (p.o >= 74 && chance(0.16)) {
      const rv = G.clubs.filter(c => c.i !== G.u.club && c.i !== p.c && c.r >= p.o - 4 && c.tb > o.fee);
      if (rv.length) {
        const q = pick(rv);
        n.rv = q.i;
        n.want.w = Math.round((n.want.w * rf(1.07, 1.18)) / 500) * 500;
        n.want.min = n.want.w * 0.93;
      }
    }
    return { ok: 1, x: 'Мы согласны. Можете говорить с игроком.' };
  }
  const q = val / n.ask;
  if (q < 0.55) {
    n.pat -= 2;
    if (n.pat <= 0) {
      n.st = 'dead';
      p.nt = G.d + 14;
      return { x: 'Это несерьёзно. Переговоры окончены.' };
    }
    return { x: 'Предложение далеко от реальной цены. Мы ждём намного больше.' };
  }
  n.pat--;
  if (n.pat <= 0) {
    n.st = 'dead';
    p.nt = G.d + 7;
    return { x: 'Мы не договоримся. Переговоры окончены.' };
  }
  n.ask = Math.max(n.min, Math.round((n.ask - (n.ask - val) * rf(0.12, 0.3)) / 5e4) * 5e4);
  return {
    x:
      pick([
        'Готовы уступить немного. Наша цена: ',
        'Близко, но мало. Согласимся на ',
        'Мы рассчитываем на ',
      ]) +
      money(n.ask) +
      '.',
  };
}
function wantOf(p, ren) {
  const c = uc(),
    a = ageOf(p, G.d),
    base = wageOf(p.o, c.lg, a),
    int = ren ? 70 + (p.mor - 60) * 0.4 : interest(p, G.u.club);
  let w =
    Math.max(base * rf(0.95, 1.12), p.w * (ren ? 1.06 : 1.1)) * (1 + clamp((55 - int) / 100, -0.08, 0.4));
  const rk = c.sq.map(P).filter(q => q.o > p.o && q.id !== p.id).length;
  return {
    w: Math.round(w / 500) * 500,
    min: w * 0.93,
    y: a >= 33 ? 1 : a >= 30 ? 2 : a < 23 ? 5 : 4,
    role: rk < 8 ? 3 : rk < 14 ? 2 : a < 22 ? 0 : 1,
    b: Math.round((w * rf(4, 9)) / 1e4) * 1e4,
    int,
  };
}
const ROLES = ['Перспективный', 'Ротация', 'Важный', 'Ключевой'];
function playerReply(n, o) {
  const p = P(n.p),
    w = n.want;
  if (w.int < 16) {
    n.st = 'dead';
    p.nt = G.d + 30;
    return { x: pick(['Я не вижу себя в вашей команде.', 'Хочу играть на более высоком уровне. Извините.']) };
  }
  let s =
    (o.w / w.w) * 100 +
    clamp((o.b - w.b) / w.w, -10, 20) * 0.9 +
    (o.role - w.role) * 4.5 -
    Math.abs(o.y - w.y) * 1.4 +
    (w.int - 55) * 0.09;
  if (s >= 98.5 || (s >= 94 && n.pat <= 1)) {
    n.st = 'done';
    return { ok: 1, x: pick(['Договорились. Жду первой тренировки!', 'Отличные условия. Я в деле.']) };
  }
  n.pat--;
  if (n.pat <= 0 || s < 62) {
    n.st = 'dead';
    p.nt = G.d + 10;
    return { x: 'Мы слишком далеко друг от друга. Поищу другие варианты.' };
  }
  w.w = Math.round((w.w * (1 - rf(0.005, 0.025))) / 500) * 500;
  const h =
    o.role < w.role
      ? 'Хочу более важную роль в команде.'
      : o.w < w.w
        ? `Рассчитываю на зарплату около ${money(w.w)} в неделю.`
        : o.y !== w.y
          ? `Мне подошёл бы контракт на ${w.y} ${plural(w.y, 'год', 'года', 'лет')}.`
          : 'Подписной бонус мог бы быть больше.';
  return { x: h };
}
function setNo(p, c) {
  const us = new Set(c.sq.map(i => P(i)?.no));
  if (!p.no || us.has(p.no)) {
    const pr = {
      GK: [1, 13, 16, 25],
      CB: [4, 5, 3, 15],
      RB: [2, 22, 12],
      LB: [3, 23, 12],
      DM: [6, 8, 14],
      CM: [8, 6, 14, 16],
      AM: [10, 20, 21],
      RW: [7, 11, 17],
      LW: [11, 7, 19],
      ST: [9, 19, 18],
    }[p.pos[0]];
    p.no =
      pr.find(x => !us.has(x)) || [...Array(98).keys()].map(x => x + 1).find(x => x > 16 && !us.has(x)) || 99;
  }
}
function movePl(p, to, fee, o = {}) {
  const fr = p.c;
  if (fr != null) {
    const s = C(fr);
    s.sq = s.sq.filter(i => i !== p.id);
    if (p.s[0] || p.s[1]) arch(p, fr);
    if (fr === G.u.club) {
      const t = G.u.tac;
      t.xi = t.xi.map(x => (x === p.id ? null : x));
      t.sub = t.sub.filter(x => x !== p.id);
    }
  } else G.fa = G.fa.filter(i => i !== p.id);
  const c = C(to);
  p.no = 0;
  p.c = to;
  setNo(p, c);
  c.sq.push(p.id);
  p.tl = 0;
  p.ll = 0;
  p.bn = 0;
  p.nt = 0;
  p.rl = o.role;
  if (o.loan) {
    p.loan = { f: fr, u: o.loan };
  } else {
    p.loan = null;
    p.ctr = D(yr(G.d) + (o.y || ri(2, 4)), 6, 30);
    p.w = o.w || wageOf(p.o, c.lg, ageOf(p, G.d));
  }
  p.mor = clamp((p.mor || 60) + 10, 40, 95);
  p.jd = G.d;
  if (fee) {
    c.tb -= fee;
    if (fr != null) C(fr).tb += fee * 0.75;
  }
  G.tlog.unshift({
    d: G.d,
    p: p.id,
    n: p.n,
    ru: p.ru,
    f: fr,
    t: to,
    fee: fee || 0,
    l: o.loan ? 1 : 0,
    o: p.o,
  });
  if (G.tlog.length > 260) G.tlog.length = 260;
  if (to === G.u.club || fr === G.u.club) {
    if (fee) fin(to === G.u.club ? 'buy' : 'sale', to === G.u.club ? -fee : fee);
    if (fr === G.u.club && fee) {
      C(fr).tb += 0;
    }
  }
  G.offers = G.offers.filter(x => x.p !== p.id);
}
function arch(p, c) {
  p.h.unshift({ y: G.y, c, s: [p.s[0], p.s[1], p.s[2], p.s[0] ? +(p.s[6] / p.s[0]).toFixed(2) : 0] });
  p.s = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const mx = p.c === G.u.club || c === G.u.club ? 14 : 5;
  if (p.h.length > mx) p.h.length = mx;
}
function finishBuy(n, o) {
  const p = P(n.p),
    d = n.deal || { fee: 0 };
  if (d.swap != null) {
    const q = P(d.swap);
    movePl(q, p.c, 0);
  }
  movePl(p, G.u.club, d.fee, { w: o.w, y: o.y, role: o.role });
  const c = uc();
  if (d.ins) {
    const h = Math.round(d.fee / 2);
    c.tb += h;
    fin('buy', h);
    (G.due = G.due || []).push({ d: D(G.y + 1, 7, 1), v: h, n: 'Рассрочка за игрока ' + pn(p) });
  }
  if (o.b) {
    c.tb -= o.b;
    fin('sign', -o.b);
  }
  G.short = G.short.filter(i => i !== p.id);
  msg(
    'Спортивный директор',
    'Новичок: ' + pn(p),
    `${pn(p)} (${PF[p.pos[0]].toLowerCase()}, рейтинг ${p.o}) подписал контракт до ${yr(p.ctr)} года. Зарплата ${money(p.w)} в неделю.`
  );
  conf(p.o >= c.r ? 2 : 0);
  G.u.fans = clamp(G.u.fans + (p.o >= c.r + 1 ? 4 : 1), 0, 100);
}
function loanReq(pid) {
  const p = P(pid),
    s = C(p.c),
    rk = rankIn(p);
  if (p.loan) return { x: 'Игрок уже в аренде.' };
  if ((p.nt || 0) > G.d) return { x: 'Клуб просит вернуться к разговору позже.' };
  if (rk < 13 && !p.ll) {
    p.nt = G.d + 12;
    return { x: 'Клуб не отпускает его: он нужен основе.' };
  }
  if (uc().r < p.o - 7) {
    p.nt = G.d + 12;
    return { x: 'Игрок не хочет в аренду на такой уровень.' };
  }
  if (uc().sq.length >= 38) return { x: 'В составе уже 38 игроков. Освободите место.' };
  movePl(p, G.u.club, 0, { loan: D(G.y + 1, 6, 30) });
  msg(
    'Спортивный директор',
    'Аренда: ' + pn(p),
    `${pn(p)} проведёт у нас остаток сезона. Клуб «${cn(s)}» оплачивает 40% зарплаты.`
  );
  return { ok: 1, x: 'Аренда согласована до конца сезона.' };
}
function needOf(c) {
  let b = null,
    bv = -1e9;
  const pl = c.sq.map(P);
  for (const pos of POS) {
    const l = pl
        .filter(p => p.pos[0] === pos || (p.pos.includes(pos) && pos !== 'GK'))
        .map(p => p.o)
        .sort((a, b) => b - a),
      n = pos === 'CB' ? 2 : 1;
    const q = c.r - (l[n - 1] || 45) + (c.r - 7 - (l[n * 2 - 1] || 40)) * 0.35 + gauss() * 2.5;
    if (q > bv) {
      bv = q;
      b = pos;
    }
  }
  return b;
}
function aiMarket(N) {
  const sm = mo(G.d) >= 7,
    first = G.y === 2026 && sm,
    n = N ? ri(1, N) : first ? ri(2, 5) : sm ? ri(8, 14) : ri(3, 8);
  for (let k = 0; k < n; k++) {
    const c = wpick(G.clubs, c =>
      c.i === G.u.club ? 0 : Math.pow(Math.max(0, c.tb), 0.35) * (c.sq.length < 32 ? 1 : 0.12)
    );
    const pos = needOf(c),
      cand = [];
    for (let j = 0; j < 600; j++) {
      const p = G.pl[ri(0, G.pl.length - 1)];
      if (!p || p.c === c.i || p.c === G.u.club || p.loan || p.pos[0] !== pos || (p.jd && G.d - p.jd < 200))
        continue;
      if (p.o < c.r - 7 || p.o > c.r + 6) continue;
      const v = valueOf(p, G.d);
      if (p.c != null) {
        const s = C(p.c);
        if (v * 1.1 > c.tb || s.sq.length < 22) continue;
        if (s.r > c.r + 1 && rankIn(p) < 11) continue;
      }
      cand.push([p, p.o + (p.pt - p.o) * 0.35 + gauss() * 1.5]);
    }
    if (!cand.length) continue;
    cand.sort((a, b) => b[1] - a[1]);
    const p = cand[0][0];
    if (p.c == null) {
      movePl(p, c.i, 0);
      continue;
    }
    const fee = Math.round(Math.min(c.tb, askOf(p, c.i) * rf(0.92, 1.1)) / 1e5) * 1e5;
    const big = fee >= 4.5e7 || (LG[c.lg]?.c === LG[uc().lg]?.c && fee >= 1.8e7),
      fr = p.c;
    movePl(p, c.i, fee);
    if (big)
      msg(
        'Новости трансферов',
        `${pn(p)} переходит в «${cn(c)}»`,
        `«${cn(fr)}» получит ${dot(money(fee))} Рейтинг игрока ${p.o}.`
      );
  }
}
function aiOffers(force) {
  const c = uc(),
    ls = c.sq.map(P).filter(p => !p.loan && (!p.jd || G.d - p.jd > 60 || p.tl || p.ll));
  if (ls.length < 14) return;
  const nl = ls.filter(p => p.tl || p.ll).length;
  if (!force && !chance(0.13 + Math.min(0.45, nl * 0.09))) return;
  const p = wpick(ls, p => (p.tl || p.ll ? 9 : 1) * (rankIn(p) < 4 ? 0.7 : 1));
  if (G.offers.some(o => o.p === p.id)) return;
  const ln = p.ll && !p.tl,
    v = valueOf(p, G.d),
    by = G.clubs.filter(
      b =>
        b.i !== c.i &&
        b.r >= p.o - (ln ? 9 : 5) &&
        b.r <= p.o + (ln ? 3 : 9) &&
        (ln || b.tb >= v * 0.75) &&
        b.sq.length < 34
    );
  if (!by.length) return;
  const b = pick(by);
  const mx = Math.min(b.tb * 1.05, v * rf(1, 1.45)),
    fee = ln ? 0 : Math.round((mx * rf(0.72, 0.95)) / 1e5) * 1e5;
  const o = { id: ++G.mid, p: p.id, f: b.i, fee, mx, t: ln ? 'loan' : 'buy', d: G.d, x: G.d + 6, pt: 2 };
  G.offers.push(o);
  msg(
    'Предложение по игроку',
    `«${cn(b)}» хочет ${pn(p)}`,
    ln
      ? `Клуб просит игрока в аренду до конца сезона и готов платить всю зарплату.`
      : `Сумма предложения: ${dot(money(fee))} Наша оценка: ${dot(money(v))}`,
    { t: 'offer', id: o.id }
  );
}
function offerAct(id, a, amt) {
  const o = G.offers.find(x => x.id === id);
  if (!o) return { x: 'Предложение уже неактуально.' };
  const p = P(o.p),
    b = C(o.f);
  if (a === 'no') {
    G.offers = G.offers.filter(x => x !== o);
    if (b.r > uc().r + 2 && !p.tl && chance(0.3)) {
      p.mor = clamp(p.mor - 9, 5, 99);
      return { x: `Отказали. ${pn(p)} расстроен: он хотел перейти.` };
    }
    return { x: 'Предложение отклонено.' };
  }
  if (uc().sq.length <= 17) return { x: 'В команде слишком мало игроков для продажи.' };
  const go = fee => {
    G.offers = G.offers.filter(x => x !== o);
    if (o.t === 'loan') {
      movePl(p, o.f, 0, { loan: D(G.y + 1, 6, 30) });
      return { ok: 1, x: `${pn(p)} уходит в аренду в «${cn(b)}».` };
    }
    if (p.mor > 85 && b.r < uc().r - 4 && chance(0.35))
      return { x: `${pn(p)} отказался от перехода и остаётся.` };
    const t0 = uc();
    movePl(p, o.f, fee);
    t0.tb += fee * 0;
    return {
      ok: 1,
      x: `${pn(p)} продан в «${cn(b)}» за ${dot(money(fee))} В бюджет добавлено ${dot(money(fee * 0.75))}`,
    };
  };
  if (a === 'yes') return go(o.fee);
  if (amt <= o.mx) return go(amt);
  o.pt--;
  if (o.pt < 0 || amt > o.mx * 1.6) {
    G.offers = G.offers.filter(x => x !== o);
    return { x: `«${cn(b)}» выходит из переговоров.` };
  }
  o.fee = Math.round(lerp(o.fee, o.mx, 0.7) / 1e5) * 1e5;
  return { x: `Это дорого. Новое предложение: ${dot(money(o.fee))}` };
}
function sevFree(pid) {
  const p = P(pid);
  const pay = p.loan ? 0 : Math.round(p.w * Math.max(4, ((p.ctr - G.d) / 7) * 0.4));
  return pay;
}
function freePl(pid) {
  const p = P(pid),
    pay = sevFree(pid);
  if (p.loan) {
    const f = p.loan.f;
    movePl(p, f, 0, { y: 2 });
    return;
  }
  uc().tb -= pay;
  fin('sign', -pay);
  dropPl(p);
}
function dropPl(p) {
  const c = C(p.c);
  if (p.s[0]) arch(p, p.c);
  c.sq = c.sq.filter(i => i !== p.id);
  if (p.c === G.u.club) {
    const t = G.u.tac;
    t.xi = t.xi.map(x => (x === p.id ? null : x));
    t.sub = t.sub.filter(x => x !== p.id);
  }
  p.c = null;
  p.loan = null;
  p.ctr = 0;
  p.tl = 0;
  p.ll = 0;
  p.no = 0;
  G.fa.push(p.id);
  G.offers = G.offers.filter(x => x.p !== p.id);
}
// ---------- development ----------
const FOC = ['Равномерно', 'Скорость', 'Удар', 'Пас', 'Техника', 'Оборона', 'Сила'];
function grow(p) {
  const a = (G.d - p.b) / 365.25,
    gw = GRW[grw(p)],
    ag = a - (p.pos[0] === 'GK' ? 3.5 : 0) - (a < 28 ? gw[2] : gw[3]),
    us = p.c === G.u.club,
    pl = clamp((p.s[8] || 0) / 90 / Math.max(4, seasonPart() * 38), 0, 1),
    gap = p.pt - p.of;
  let g = 0;
  if (ag < 29 && gap > 0) {
    g =
      gap *
      interp([16, 19, 22, 25, 29], [0.034, 0.034, 0.03, 0.02, 0.008], ag) *
      // the last points are the hardest: many good players never become great
      interp([79, 83, 86, 89, 92], [1, 0.75, 0.52, 0.38, 0.2], p.of) *
      (0.55 + pl * 0.95) *
      (p.s[0] > 3 ? clamp(1 + (p.s[6] / p.s[0] - 6.8) * 0.5, 0.6, 1.6) : 0.9);
    if (us) g *= [0.88, 1.05, 1.18][G.u.train] * (1 + 0.07 * (G.u.evs || 0));
    g *= gw[4] === 2 ? (chance(0.4) ? 2.3 : 0.15) : gw[4];
    if (p.inj && p.inj.u > G.d + 20) g *= 0.3;
  } else if (ag >= 30)
    g =
      -interp([30, 31, 32, 33, 34, 35, 37, 40], [0.02, 0.06, 0.11, 0.17, 0.23, 0.3, 0.4, 0.55], ag) *
      (0.8 + 0.4 * rnd()) *
      (pl > 0.6 ? 0.8 : 1.1);
  p.of += g;
  const f = us ? G.u.foc[p.id] || 0 : 0;
  if (us && f && ag < 33) {
    const i = f - 1;
    if (chance(0.55) && p.at[i] < 95 && p.at[i] < p.pt + 12) {
      p.at[i]++;
      if (chance(0.5)) {
        const j = ri(0, 5);
        if (j !== i && p.at[j] > 25) p.at[j]--;
      }
    }
  }
  const no = Math.round(p.of);
  if (no !== p.o) {
    const d = no > p.o ? 1 : -1,
      w = AW[p.pos[0]];
    while (p.o !== no) {
      p.o += d;
      for (let i = 0; i < 6; i++)
        if (w[i] > 0.05 || chance(0.4)) {
          if (d < 0 && i === 0) p.at[i] = clamp(p.at[i] - 1.4, 18, 97) | 0;
          else p.at[i] = clamp(p.at[i] + d, 18, 98);
        }
    }
    if (us) (G.u.dv = G.u.dv || []).push([p.id, d]);
  }
}
function retrain(p) {
  if (!p.rt) return;
  p.rt.w--;
  if (p.rt.w <= 0) {
    if (!p.pos.includes(p.rt.pos)) p.pos.push(p.rt.pos);
    if (p.pos.length > 4) p.pos.splice(3, 1);
    msg(
      'Тренерский штаб',
      pn(p) + ' освоил новую позицию',
      `Теперь он уверенно играет на позиции «${PF[p.rt.pos].toLowerCase()}».`
    );
    p.rt = null;
  }
}
// ---------- academy ----------
const REG = {
  ENG: 'Британские острова',
  ESP: 'Испания и Португалия',
  FRA: 'Франция и Бельгия',
  GER: 'Центральная Европа',
  ITA: 'Италия и Балканы',
  NOR: 'Скандинавия',
  BRA: 'Бразилия',
  ARG: 'Аргентина и Уругвай',
  NGA: 'Западная Африка',
  JPN: 'Азия',
  USA: 'Северная Америка',
};
const REGN = {
  ENG: ['ENG', 'ENG', 'ENG', 'SCO', 'IRL', 'WAL'],
  ESP: ['ESP', 'ESP', 'POR'],
  FRA: ['FRA', 'FRA', 'BEL'],
  GER: ['GER', 'GER', 'AUT', 'POL', 'CZE', 'SUI', 'NED'],
  ITA: ['ITA', 'ITA', 'CRO', 'SRB', 'SVN'],
  NOR: ['NOR', 'SWE', 'DEN'],
  BRA: ['BRA'],
  ARG: ['ARG', 'ARG', 'URU'],
  NGA: ['NGA', 'GHA', 'SEN', 'CIV', 'MLI'],
  JPN: ['JPN', 'KOR', 'KSA', 'AUS'],
  USA: ['USA', 'USA', 'MEX', 'CAN'],
};
function prospect(reg, lvl) {
  const y = genYouth(G.u.club, rf(15, 17.6), (lvl - 3) * 1.1);
  y.nat = pick(REGN[reg]);
  y.n = rndName(y.nat);
  y.id = ++G.mid;
  y.of = y.o;
  y.sd = ri(1, 1e9);
  y.er = ri(2, 6);
  delete y.gen;
  return y;
}
function buildAcad() {
  const u = G.u,
    c = uc(),
    h = {
      ENG: 'ENG',
      ESP: 'ESP',
      ITA: 'ITA',
      GER: 'GER',
      NED: 'GER',
      KSA: 'JPN',
      FRA: 'FRA',
      BEL: 'FRA',
      POR: 'ESP',
      TUR: 'ITA',
      BRA: 'BRA',
      ARG: 'ARG',
      USA: 'USA',
      MEX: 'USA',
    }[LG[c.lg].c];
  u.acad = [];
  for (let i = 0; i < 6; i++) {
    const p = prospect(h, 3);
    p.nat = c.dn;
    p.n = rndName(c.dn);
    u.acad.push(p);
  }
  u.scouts = [{ n: rndName(c.dn), l: clamp(Math.round((c.r - 58) / 7), 1, 4), r: null, u: 0 }];
  u.prosp = [];
  yuAll();
}
const scoutCost = (l, m) => Math.round(l * l * 2e4 + l * m * 3e4);
function acadTick() {
  const u = G.u;
  for (const s of u.scouts) {
    if (!s.r) continue;
    const n = ri(1, 2) + (s.l >= 4 && chance(0.5) ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const y = prospect(s.r, s.l);
      y.x = G.d + 45;
      u.prosp.push(y);
    }
    if (s.u <= G.d) {
      msg(
        'Скаут академии',
        s.n + ' вернулся',
        `Поездка завершена (${REG[s.r]}). Отправьте его в новый регион.`
      );
      s.r = null;
    }
  }
  u.prosp = u.prosp.filter(p => p.x > G.d);
  yuAll();
  if (u.prosp.length)
    msg(
      'Скаут академии',
      'Отчёт по молодым игрокам',
      `На просмотре ${u.prosp.length} ${plural(u.prosp.length, 'игрок', 'игрока', 'игроков')}. Подпишите лучших в академию.`,
      { t: 'acad' }
    );
  for (const y of u.acad) {
    const a = (G.d - y.b) / 365.25;
    y.of += (y.pt - y.of) * rf(0.025, 0.05);
    y.o = Math.round(y.of);
    if (a > 19 && !y.wn) {
      y.wn = 1;
      msg(
        'Академия',
        y.n + ' ждёт решения',
        'Ему исполнилось 19. Переведите его в основу, иначе через полгода он уйдёт.',
        { t: 'acad' }
      );
    }
  }
  u.acad = u.acad.filter(y => (G.d - y.b) / 365.25 < 19.5);
}
function promote(id) {
  const u = G.u,
    y = u.acad.find(x => x.id === id),
    c = uc();
  if (c.sq.length >= 38) return null;
  u.acad = u.acad.filter(x => x !== y);
  const p = mkPlayer({ ...y, c: c.i, gen: 1, ctr: D(G.y + 4, 6, 30) });
  p.w = Math.max(500, Math.round((p.w * 0.4) / 100) * 100);
  p.mor = 88;
  p.ac = 1;
  if (y.fc) p.fc = y.fc;
  setNo(p, c);
  return p;
}
// ---------- press & talks ----------
function talks() {
  const c = uc();
  const l = c.sq.map(P).filter(p => !p.loan && (p.tk || 0) < G.d);
  for (const p of l) {
    const rk = rankIn(p);
    if ((p.bn || 0) >= 5 && rk < 15 && p.mor < 58 && chance(0.3)) {
      p.tk = G.d + 50;
      msg(
        pn(p),
        'Хочу играть больше',
        `Тренер, я не выхожу на поле уже ${p.bn} ${plural(p.bn, 'матч', 'матча', 'матчей')} подряд. Что мне делать?`,
        { t: 'talk', p: p.id, k: 'play' }
      );
      return;
    }
    if (p.ctr - G.d < 330 && rk < 16 && !p.tkc && chance(0.12)) {
      p.tkc = G.y;
      msg(
        'Агент игрока',
        `${pn(p)}: контракт`,
        `Контракт заканчивается ${fdy(p.ctr)}. Мы готовы обсудить новый.`,
        { t: 'renew', p: p.id }
      );
      return;
    }
    if (rk < 4 && p.o > c.r + 2 && p.mor < 50 && winOpen(G.d) && chance(0.05)) {
      p.tk = G.d + 90;
      msg(pn(p), 'Хочу уйти', 'Мне нужен новый вызов. Прошу выставить меня на трансфер.', {
        t: 'talk',
        p: p.id,
        k: 'leave',
      });
      return;
    }
  }
}
const TALK = {
  play: [
    [
      'Получишь шанс в ближайших матчах',
      p => {
        p.mor = clamp(p.mor + 16, 5, 99);
        p.pr = G.d + 25;
        return 'Он воодушевлён и ждёт своего шанса.';
      },
    ],
    [
      'Докажи на тренировках, что достоин',
      p => {
        const ok = chance(0.5);
        p.mor = clamp(p.mor + (ok ? 7 : -7), 5, 99);
        return ok ? 'Принял вызов и работает усерднее.' : 'Ответ его не устроил.';
      },
    ],
    [
      'Место в основе надо заслужить',
      p => {
        p.mor = clamp(p.mor - 12, 5, 99);
        return 'Он разочарован разговором.';
      },
    ],
  ],
  leave: [
    [
      'Хорошо, выставлю тебя на трансфер',
      p => {
        p.tl = 1;
        p.mor = clamp(p.mor + 18, 5, 99);
        return 'Игрок выставлен на трансфер.';
      },
    ],
    [
      'Останься, построим команду вокруг тебя',
      p => {
        const ok = chance(0.55);
        p.mor = clamp(p.mor + (ok ? 22 : -6), 5, 99);
        return ok ? 'Он согласился остаться.' : 'Он не поверил и по-прежнему хочет уйти.';
      },
    ],
    [
      'У тебя контракт. Разговор окончен',
      p => {
        p.mor = clamp(p.mor - 15, 5, 99);
        return 'Он зол на вас.';
      },
    ],
  ],
};
// ---------- day cycle ----------
const userFx = () => fxOn(G.d).find(f => !f.s && (f.h === G.u.club || f.a === G.u.club));
function endDay() {
  mgInit();
  endDay0();
  evDay();
  chDay();
  prDay();
}
function endDay0() {
  const day = G.d,
    l = fxOn(day).filter(f => !f.s);
  for (const f of l) applyResult(f, quickSim(f));
  if (l.length || fxOn(day).length) {
    for (const k in G.cp) {
      const c = G.cp[k];
      if (fxOn(day).some(f => f.k === k)) c.t === 'cup' ? cupAdvance(c) : euroAdvance(c);
    }
    for (const f of fxOn(day))
      if (f.k.startsWith('SC_') && !f.dn) {
        f.dn = 1;
        onTrophy(f.k, winnerOf(f));
      }
  }
  const c = uc(),
    u = G.u;
  for (const id of c.sq) {
    const p = P(id);
    setFit(p, fitNow(p));
    p.fit = clamp(
      p.fit + [7.4, 6.4, 5.4][u.train] + (u.evs || 0) * 0.35 - (ageOf(p, G.d) > 31 ? 1 : 0),
      20,
      100
    );
    p.fd = G.d + 1;
    p.shp = clamp((p.shp ?? 60) + [-0.9, -0.25, 0.35][u.train], 0, 100);
    if (p.rt && dt(day).getUTCDay() === 1) retrain(p);
    if (p.inj && p.inj.u <= G.d) {
      p.inj = null;
      msg('Врач команды', pn(p) + ' восстановился', 'Игрок вернулся к тренировкам в общей группе.');
    } else if (!p.inj && chance([0.00025, 0.0006, 0.0012][u.train])) {
      const i = rollInj();
      p.inj = { n: i.n, u: G.d + i.d };
      msg(
        'Врач команды',
        'Травма на тренировке: ' + pn(p),
        `Диагноз: ${i.n}. Вернётся примерно ${fd(p.inj.u)}.`
      );
    }
    if (p.pr && p.pr < G.d) {
      if ((p.bn || 0) > 2) {
        p.mor = clamp(p.mor - 20, 5, 99);
        msg(pn(p), 'Вы не сдержали слово', 'Обещали игровое время, но я всё ещё на скамейке.');
      }
      p.pr = 0;
    }
  }
  G.d++;
  const wdn = dt(G.d).getUTCDay();
  dgDay();
  dueDay();
  if (winOpen(G.d)) {
    aiMarket();
    faMarket();
    aiOffers();
  }
  G.offers = G.offers.filter(o => o.x >= G.d && winOpen(G.d));
  if (wdn === 1) {
    fin('wage', -wageBill(c));
    const sp =
      (Math.pow(10, interp([58, 65, 70, 75, 80, 85, 90], [5.9, 6.4, 6.85, 7.35, 7.8, 8.18, 8.4], c.r)) *
        (LG[c.lg].c === 'KSA' ? 2.2 : 1)) /
      52;
    fin('spon', spPay());
    fin('tv', (LG[c.lg].tv * 1.15e8 * (1 + (c.r - 78) * 0.02)) / 52);
    fin('fac', -sp * 0.18);
    talks();
    mgWeek();
  }
  if (dm(G.d) === 1) {
    G.pl.forEach(p => {
      if (p) {
        grow(p);
        potTick(p);
      }
    });
    acadTick();
    monthly();
    mgMonth();
    if (mo(G.d) !== 7) awMonth();
  } else if (dm(G.d) === 15 && u.scouts.some(s => s.r)) acadTick2();
  const m = mo(G.d),
    x = dm(G.d);
  if (m === 1 && x === 1)
    msg(
      'Спортивный директор',
      'Зимнее окно открыто',
      `Окно работает до 2 февраля. Бюджет: ${dot(money(c.tb))}`
    );
  if ((m === 8 && x === 26) || (m === 1 && x === 28))
    msg(
      'Спортивный директор',
      'До закрытия окна неделя',
      'Завершите сделки и решите судьбу игроков, которым не хватает практики.'
    );
  if (m === 2 && x === 10) {
    const e = c.sq.map(P).filter(p => !p.loan && p.ctr <= D(G.y + 1, 6, 30));
    if (e.length)
      msg(
        'Спортивный директор',
        'Истекают контракты',
        `Летом могут уйти бесплатно: ${e.map(pn).join(', ')}.`,
        { t: 'exp' }
      );
  }
  if (m === 7 && x === 1) {
    newSeason();
    if (LG[uc().lg]) awSnap();
  }
  if (u.sacked) return;
  const lg0 = u.goals.find(g => g.k === 'lg');
  if (
    u.conf < [6, 10, 14][u.diff] &&
    u.m[0] - (u.m0 || 0) >= 8 &&
    !u.sacked &&
    (u.conf < 3 || posIn(c.lg, c.i) > lg0.t + 1)
  ) {
    u.sacked = 1;
    u.hist.unshift({ y: G.y, c: u.club, x: 'Уволен' });
    G.jobs = jobList();
    u.rep = clamp(u.rep - 4, 30, 99);
  } else if (u.conf < 28 && !u.warn) {
    u.warn = 1;
    msg(
      'Президент клуба',
      'Последнее предупреждение',
      'Руководство недовольно результатами. Если игра не улучшится, мы расстанемся.'
    );
  } else if (u.conf > 40) u.warn = 0;
}
function acadTick2() {
  const u = G.u;
  for (const s of u.scouts)
    if (s.r && chance(0.6)) {
      const y = prospect(s.r, s.l);
      y.x = G.d + 45;
      u.prosp.push(y);
    }
  yuAll();
}
function monthly() {
  const c = uc(),
    u = G.u,
    k = c.lg,
    pl = G.tb[k][c.i][0];
  if (pl > 5) {
    const g = u.goals.find(g => g.k === 'lg'),
      p = posIn(k, c.i);
    conf(p <= g.t ? 1.5 : -Math.min(4, (p - g.t) * 0.6));
  }
  const dv = u.dv || [];
  if (dv.length) {
    const m = {};
    dv.forEach(([i, d]) => (m[i] = (m[i] || 0) + d));
    if (typeof gwMonth === 'function') gwMonth(m);
    const up = Object.keys(m)
        .filter(i => m[i] > 0 && P(+i)?.c === c.i)
        .map(i => `${pn(P(+i))} ${P(+i).o}`),
      dn = Object.keys(m)
        .filter(i => m[i] < 0 && P(+i)?.c === c.i)
        .map(i => `${pn(P(+i))} ${P(+i).o}`);
    const pv = (u.pv || []).filter(([i]) => P(i)?.c === c.i),
      pu = pv.filter(x => x[1] > 0).map(([i]) => pn(P(i))),
      pd = pv.filter(x => x[1] < 0).map(([i]) => pn(P(i)));
    if (up.length || dn.length || pv.length)
      msg(
        'Тренерский штаб',
        'Развитие игроков за месяц',
        (up.length ? 'Прибавили: ' + up.join(', ') + '. ' : '') +
          (dn.length ? 'Сдали: ' + dn.join(', ') + '. ' : '') +
          (pu.length ? 'Потенциал вырос: ' + pu.join(', ') + '. ' : '') +
          (pd.length ? 'Потенциал снизился: ' + pd.join(', ') + '.' : '')
      );
  }
  u.dv = [];
  u.pv = [];
  if (!u.sacked && chance(0.14) && u.rep > c.r + 2) {
    const l = jobList().filter(i => C(i).r > c.r);
    if (l.length)
      msg(
        'Агент',
        `«${cn(l[0])}» интересуется вами`,
        'Клуб предлагает возглавить команду прямо сейчас. Ответить можно до конца месяца.',
        { t: 'job', c: l[0], x: G.d + 28 }
      );
  }
}
function jobList() {
  const r = G.u.rep,
    V = G.clubs
      .filter(
        c => c.vac && LG[c.lg] && c.i !== G.u.club && c.r <= r + 2 && c.r >= r - 14 && !RESV.includes(c.n)
      )
      .sort((a, b) => b.r - a.r)
      .slice(0, 4)
      .map(c => c.i);
  return [
    ...new Set(
      V.concat(
        shuffle(
          G.clubs.filter(
            c => LG[c.lg] && c.i !== G.u.club && !RESV.includes(c.n) && c.r <= r + 2 && c.r >= r - 12
          )
        )
          .sort((a, b) => b.r - a.r)
          .filter((x, i) => i % 5 === 0 || chance(0.12))
          .slice(0, 5)
          .map(c => c.i)
      )
    ),
  ].slice(0, 6);
}
function takeJob(ci) {
  const u = G.u;
  if (!u.sacked) u.hist.unshift({ y: G.y, c: u.club, x: 'Ушёл в «' + C(ci).n + '»' });
  {
    const o = uc(),
      n = C(ci);
    o.vac = G.d;
    o.mg = null;
    if (n.mg) G.mfree.unshift({ n: n.mg.n, ru: n.mg.ru, f: n.mg.f, m: n.mg.m, c: ci });
    n.mg = null;
    n.vac = 0;
  }
  u.club = ci;
  u.sacked = 0;
  u.conf = 60;
  u.fans = 55;
  u.m0 = u.m[0];
  u.fin = {};
  u.warn = 0;
  G.jobs = null;
  G.offers = [];
  u.foc = {};
  const c = uc();
  c.wb = 0;
  u.tac = newTac(c);
  boardGoals();
  buildAcad();
  G.inbox = G.inbox.filter(m => !m.a);
  G.dg = [];
  idx();
  awSnap();
  welcome();
  prS().nw = G.d + 7;
  G.pr.prom = [];
  G.pr.fail = null;
}
// ---------- new season ----------
// Squads of the computer live like the real ones: those who are too weak for the club or too old go down to smaller clubs,
// the weakest leave the big football, young players take their places. So the average rating and the age stay the same for years
function leaving() {
  const S = G.clubs.filter(c => c.i !== G.u.club),
    L = [];
  for (const c of S) {
    let n = c.sq.length;
    for (const id of c.sq) {
      const p = P(id);
      if (p.loan || n < 20) continue;
      const a = (G.d - p.b) / 365.25 - (p.pos[0] === 'GK' ? 2 : 0),
        k = p.o + Math.max(0, p.pt - p.o) * 0.6 - c.r;
      if (
        chance(
          interp([20, 23, 25, 27, 29, 31, 33, 35], [0.01, 0.03, 0.05, 0.09, 0.12, 0.15, 0.22, 0.3], a) *
            interp([-10, -6, -3, -1, 1], a < 32 ? [5, 2.8, 1.3, 0.3, 0] : [5, 3, 1.6, 0.8, 0.2], k)
        )
      ) {
        L.push(p);
        n--;
      }
    }
  }
  L.sort((x, y) => y.o - x.o);
  for (const p of L) {
    let t = null;
    for (let i = 0; i < 70 && !t; i++) {
      const c = pick(S);
      if (c.i !== p.c && c.sq.length < 29 && c.r >= p.o - 2 && c.r <= p.o + 5.5) t = c;
    }
    if (t) {
      movePl(p, t.i, 0);
      // the list of transfers is for those who are known
      if (p.o < 77) G.tlog.shift();
    } else if (p.o < 74) dropPl(p);
  }
}
// strong free agents do not wait for long: while the window is open, clubs of their level take them
function faMarket() {
  for (const id of G.fa.slice()) {
    const p = P(id);
    if (!p || p.o < 73 || !chance(0.06)) continue;
    for (let i = 0; i < 40; i++) {
      const c = pick(G.clubs);
      if (c.i === G.u.club || c.sq.length > 30 || c.r < p.o - 4 || c.r > p.o + 4) continue;
      movePl(p, c.i, 0);
      if (p.o >= 84)
        msg(
          'Новости трансферов',
          `${pn(p)} переходит в «${cn(c)}»`,
          `Он был свободным агентом, клуб ничего не платит. Рейтинг игрока ${p.o}.`
        );
      break;
    }
  }
}
function genNew(c) {
  const a = wpick([16, 17, 18, 19, 20, 21, 22], x => [4, 9, 26, 21, 21, 14, 5][x - 16]) + rnd() * 0.99,
    y = genYouth(c.i, a),
    n = [0, 0, 0, 0];
  c.sq.forEach(i => n[PG[P(i).pos[0]]]++);
  // the line where people are missing comes first
  const g = [3, 9, 9, 7].map((x, i) => [x - n[i], i]).sort((x, z) => z[0] - x[0])[0];
  if (g[0] > 1 && PG[y.pos[0]] !== g[1])
    y.pos = [
      pick([['GK'], ['CB', 'CB', 'RB', 'LB'], ['DM', 'CM', 'CM', 'AM'], ['RW', 'LW', 'ST', 'ST']][g[1]]),
    ];
  y.b = G.d - Math.round(a * 365.25);
  y.o = Math.round(
    clamp(
      c.r +
        interp([16, 18, 19, 20, 21, 22, 23], [-15.5, -12.5, -10.5, -7.9, -6, -4.9, -4.2], a) +
        gauss() * 4.2,
      44,
      82
    )
  );
  let t = y.o + Math.max(0, interp([16, 18, 20, 22, 23], [9.5, 8, 6, 4, 3], a) + gauss() * 3);
  // great talents are rare
  if (t > 83) t = 83 + (t - 83) * 0.58;
  y.pt = Math.round(t);
  return y;
}
function newSeason() {
  const u = G.u,
    c0 = uc(),
    lk = c0.lg,
    q = qualify(),
    fp = posIn(lk, c0.i);
  const S = {
    y: G.y,
    c: c0.i,
    lg: lk,
    pos: fp,
    ch: {},
    tr: u.troph.filter(t => t.y === G.y).map(t => t.k),
    goals: u.goals.map(g => {
      const s = goalState(g);
      const ok =
        g.k === 'lg'
          ? fp <= g.t
          : g.k === 'cup' || g.k === 'eur'
            ? reached(g.c, c0.i) && KOI[reached(g.c, c0.i)] >= KOI[g.t]
            : g.k === 'fin'
              ? c0.tb >= 0
              : s.done;
      return { x: g.x, ok: !!ok, w: g.w };
    }),
  };
  for (const k in LG) {
    const t = table(k);
    if (!t.length) continue;
    S.ch[k] = t[0].c;
    if (t[0].c === u.club) {
      u.troph.push({ k, y: G.y, c: u.club });
      S.tr.push(k);
      (G.cer = G.cer || []).push(k);
      G.cy = G.y;
      u.rep = clamp(u.rep + 3, 30, 99);
    }
  }
  for (const k in G.cp) S.ch[k] = G.cp[k].w;
  const best = (k, fn) => {
    const s = G.sc[k] || {};
    return Object.keys(s)
      .filter(i => P(+i))
      .sort((a, b) => fn(s[b]) - fn(s[a]))
      .slice(0, 3)
      .map(i => ({ n: P(+i).n, ru: P(+i).ru, c: P(+i).c, v: s[i] }));
  };
  S.gs = best(lk, x => x[0]);
  S.as = best(lk, x => x[1]);
  const all = G.pl
    .filter(p => p && p.s[0] >= 20 && p.c != null && LG[C(p.c).lg]?.t === 1)
    .map(p => [
      p,
      (p.s[6] / p.s[0] - 6.5) * 9 +
        (p.s[1] * 0.45 + p.s[2] * 0.3) +
        p.o * 0.55 +
        ({
          ENG1: 4,
          ESP1: 3.5,
          GER1: 2.5,
          ITA1: 2.5,
          FRA1: 1.5,
          NED1: -5,
          POR1: -4,
          TUR1: -5,
          BEL1: -7,
          KSA1: -7,
          BRA1: -5,
          ARG1: -9,
          USA1: -9,
          MEX1: -9,
        }[C(p.c).lg] || 0),
    ])
    .sort((a, b) => b[1] - a[1]);
  S.poy = all
    .slice(0, 3)
    .map(([p]) => ({ n: p.n, ru: p.ru, c: p.c, g: p.s[1], a: p.s[2], r: +(p.s[6] / p.s[0]).toFixed(2) }));
  const my = c0.sq
    .map(P)
    .filter(p => p.s[0] >= 8)
    .sort((a, b) => b.s[6] / b.s[0] - a.s[6] / a.s[0])[0];
  if (my)
    S.my = {
      id: my.id,
      n: my.n,
      ru: my.ru,
      g: my.s[1],
      a: my.s[2],
      m: my.s[0],
      r: +(my.s[6] / my.s[0]).toFixed(2),
    };
  ssMore(S, c0, lk);
  const ok = sum(S.goals, g => (g.ok ? 1 : -1) * g.w);
  conf(ok * 3.2);
  u.conf = u.conf * 0.6 + 22;
  u.hist.unshift({ y: G.y, c: c0.i, p: fp, k: lk, tr: S.tr.slice() });
  G.hist.unshift({ y: G.y, ch: S.ch, poy: S.poy[0] });
  // promotion / relegation
  S.up = [];
  S.dn = [];
  for (const cc in CTRY) {
    const nr = LG[cc + '1'].rel;
    if (!nr || !G.tb[cc + '1']) continue;
    const a = table(cc + '1')
        .slice(-nr)
        .map(x => x.c),
      b = LG[cc + '2']
        ? table(cc + '2')
            .map(x => x.c)
            .filter(i => !RESV.includes(C(i).n))
            .slice(0, nr)
        : pool(cc + '2', nr, []);
    if (b.length < nr) continue;
    a.forEach(i => (C(i).lg = cc + '2'));
    b.forEach(i => (C(i).lg = cc + '1'));
    S.up.push(...b);
    S.dn.push(...a);
  }
  if (!LG[c0.lg]) {
    u.sacked = 2;
    u.hist.unshift({ y: G.y, c: c0.i, x: 'Клуб вылетел' });
  }
  if (S.dn.includes(c0.i)) conf(-25);
  if (S.up.includes(c0.i)) conf(20);
  const ppos = {};
  for (const k in G.tb)
    if (LG[k]) table(k).forEach((x, i) => (ppos[x.c] = [i + 1, Object.keys(G.tb[k]).length]));
  // players
  for (const p of G.pl) {
    if (!p) continue;
    if (p.loan && p.loan.u <= G.d && p.c != null) {
      const f = p.loan.f,
        ctr = p.ctr,
        w = p.w;
      if (p.s[0]) arch(p, p.c);
      const cc = C(p.c);
      cc.sq = cc.sq.filter(i => i !== p.id);
      p.c = f;
      C(f).sq.push(p.id);
      p.loan = null;
      p.no = 0;
      setNo(p, C(f));
      if (f === u.club)
        msg(
          'Спортивный директор',
          pn(p) + ' вернулся из аренды',
          `Рейтинг ${p.o}. Решите, оставить ли его в команде.`
        );
    } else if (p.s[0] && p.c != null) arch(p, p.c);
    p.s = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    p.ban = 0;
    p.jd = 0;
    p.tkc = 0;
    p.bn = 0;
    p.fm = 0;
    setFit(p, 100);
    p.shp = ri(45, 60);
    p.mor = clamp(p.mor * 0.5 + 33, 20, 90);
  }
  const ret = [];
  for (const p of G.pl) {
    if (!p) continue;
    const a = ageOf(p, G.d) - (p.pos[0] === 'GK' ? 2 : 0);
    if (
      (a >= 34 &&
        chance(interp([34, 36, 38, 40, 42], [0.12, 0.35, 0.6, 0.85, 1], a) + (p.c == null ? 0.35 : 0))) ||
      (p.c == null && a >= 30 && chance(0.5))
    ) {
      ret.push(p);
      continue;
    }
    if (p.pre) {
      const q = p.pre;
      p.pre = 0;
      if (q.c === u.club && p.c != null && p.c !== u.club) {
        const x = dlPre(p);
        movePl(p, q.c, 0, { w: q.w, y: q.y });
        dlAdd('free', p, x, { nt: ['Предконтракт вступил в силу'] });
        msg('Спортивный директор', 'Новичок: ' + pn(p), `${pn(p)} присоединился к команде по предконтракту.`);
        continue;
      }
    }
    if (p.c != null && p.ctr <= G.d) {
      const c = C(p.c);
      if (p.c === u.club) {
        msg('Спортивный директор', pn(p) + ' покинул клуб', 'Контракт истёк. Игрок стал свободным агентом.');
        dropPl(p);
      } else if ((p.o >= c.r - 9 && chance(0.86)) || p.pt >= c.r + 2) {
        p.ctr = D(G.y + 1 + ri(1, 4) + 1, 6, 30);
        p.w = wageOf(p.o, c.lg, ageOf(p, G.d));
      } else dropPl(p);
    }
  }
  for (const p of ret) {
    if (p.o >= 80 || p.c === u.club)
      msg(
        'Новости',
        pn(p) + ' завершил карьеру',
        `${ageOf(p, G.d)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}, ${natN(p.nat)}.`
      );
    if (p.c != null) {
      const c = C(p.c);
      c.sq = c.sq.filter(i => i !== p.id);
    }
    G.fa = G.fa.filter(i => i !== p.id);
    G.short = G.short.filter(i => i !== p.id);
    G.pl[p.id] = null;
  }
  G.y++;
  for (const c of G.clubs) {
    const xi = avg(
        c.sq
          .map(P)
          .sort((a, b) => b.o - a.o)
          .slice(0, 14),
        p => p.o
      ),
      pp = ppos[c.i];
    let r = c.r * 0.72 + (xi + 0.2) * 0.28;
    if (pp) r += (0.5 - pp[0] / pp[1]) * 0.5;
    if (S.up.includes(c.i)) r += 1;
    if (S.dn.includes(c.i)) r -= 0.8;
    c.r = clamp(Math.round((r * 0.92 + c.r0 * 0.08) * 10) / 10, 56, 90);
  }
  leaving();
  for (const c of G.clubs) {
    if (c.i !== u.club) {
      const n = clamp(Math.round(27.5 - c.sq.length + gauss() * 0.8), 1, 7);
      for (let i = 0; i < n; i++) mkPlayer({ ...genNew(c), c: c.i });
      while (c.sq.filter(i => P(i).pos[0] === 'GK').length < 2) {
        const y = genYouth(c.i, ri(18, 24));
        y.pos = ['GK'];
        y.o = Math.round(c.r - 6);
        y.pt = y.o + 4;
        mkPlayer({ ...y, c: c.i });
      }
      while (c.sq.length < 22) {
        const y = genYouth(c.i, ri(18, 25));
        y.o = Math.round(c.r - 5 + gauss() * 2);
        y.pt = y.o + ri(0, 6);
        mkPlayer({ ...y, c: c.i });
      }
      if (c.sq.length > 33)
        c.sq
          .map(P)
          .filter(p => !p.loan)
          .sort((a, b) => a.o + (a.pt - a.o) * 0.6 - (b.o + (b.pt - b.o) * 0.6))
          .slice(0, c.sq.length - 31)
          .forEach(dropPl);
      c.fm = null;
      c.tb = Math.round(budgetOf(c) * rf(0.8, 1.2) + Math.max(0, c.tb) * 0.25);
    } else {
      const k = 0.7 + (G.u.conf / 100) * 0.6;
      const nb = Math.round((budgetOf(c) * k * [1.4, 1, 0.8][u.diff]) / 1e5) * 1e5;
      S.nb = nb;
      c.tb = Math.max(0, c.tb) * 0.35 + nb;
      c.wb = Math.round(wageBill(c) * 1.12 + nb * 0.0012);
    }
  }
  if (G.fa.length > 500)
    G.fa
      .map(P)
      .sort((a, b) => a.o - b.o)
      .slice(0, G.fa.length - 400)
      .forEach(p => {
        G.fa = G.fa.filter(i => i !== p.id);
        G.pl[p.id] = null;
      });
  // a player who has just left the game for good must not stay in the line-up or among the takers
  const gone = id => id != null && !P(id),
    tc = u.tac;
  tc.xi = tc.xi.map(id => (gone(id) ? null : id));
  tc.sub = tc.sub.filter(id => !gone(id));
  for (const k of ['cap', 'pen', 'fk', 'cor']) if (gone(tc[k])) tc[k] = null;
  while (uc().sq.length < 18) {
    mkPlayer({ ...genYouth(u.club, 18, 3), c: u.club });
  }
  u.fin = {};
  u.foc = Object.fromEntries(Object.entries(u.foc).filter(([i]) => P(+i)?.c === u.club));
  setupSeason(q);
  if (LG[uc().lg]) boardGoals();
  else G.jobs = jobList();
  G.sum = S;
  msg(
    'Президент клуба',
    `Сезон ${G.y}/${(G.y + 1) % 100}`,
    `Трансферный бюджет: ${money(uc().tb)}. Новые цели опубликованы в разделе «Офис».`
  );
  if (u.rep > uc().r + 1 && chance(0.6)) {
    const l = jobList().filter(i => C(i).r > uc().r);
    if (l.length)
      msg(
        'Агент',
        `«${cn(l[0])}» ищет тренера`,
        'Клуб готов предложить вам контракт. Ответить можно до 20 июля.',
        { t: 'job', c: l[0], x: G.d + 20 }
      );
  }
}
