'use strict';
// ---------- the summary of the season, one step at a time ----------
// Classes start with ss-. ssMore() is called by newSeason() before the numbers of the year are cleared and
// adds to G.sum: tb, cu, dl, gr, rc, xi. A summary saved by an older version has none of them: those steps are left out.
// During the season G.u.o0 keeps the ratings of the squad on the first day, G.u.dl the deals of the club.
function ssStart() {
  const u = G.u;
  u.o0 = Object.fromEntries(uc().sq.map(i => [i, +(P(i).of ?? P(i).o).toFixed(1)]));
  u.o0y = G.y;
  u.o0c = u.club;
  u.o0d = G.d;
  u.dl = (u.dl || []).filter(x => x.d >= G.d);
}
// a newcomer starts from the rating he came with
const ssO0 = p => G.u.o0?.[p.id] ?? (G.u.dl || []).find(x => x.p === p.id && x.t === G.u.club)?.o;
// w: the worst deal instead of the best one
function ssDeal(me, w) {
  let b = null;
  for (const x of G.u.dl || []) {
    const p = P(x.p);
    if (x.l || (x.t === me && (!p || p.c !== me)) || (x.f === me && !x.fee)) continue;
    const now = x.t === me ? valueOf(p, G.d) : x.v,
      g = x.t === me ? now - x.fee : x.fee - x.v;
    if (w && g > -1e6) continue;
    if (!b || (w ? g < b.g : g > b.g))
      b = {
        id: x.p,
        n: x.n,
        ru: x.ru,
        f: x.f,
        t: x.t,
        fee: x.fee,
        v: now,
        g,
        in: x.t === me ? 1 : 0,
        ...(x.t === me ? { s: [p.s[0], p.s[1], p.s[2]] } : {}),
      };
  }
  return b;
}
// the season of the club in matches: the biggest win, the runs, goals
function ssRec(me) {
  const r = { gf: 0, ga: 0, cs: 0, h3: 0, w: 0, u: 0, n: 0, v: 0 };
  let w = 0,
    n = 0;
  for (const f of cFx(me)) {
    if (!f.s || isFr(f.k)) continue;
    const i = f.h === me ? 0 : 1,
      a = f.s[i],
      b = f.s[1 - i];
    r.n++;
    r.gf += a;
    r.ga += b;
    if (!b) r.cs++;
    if (f.h3 != null) r.h3++;
    if (a > b) r.v++;
    w = a > b ? w + 1 : 0;
    n = a >= b ? n + 1 : 0;
    r.w = Math.max(r.w, w);
    r.u = Math.max(r.u, n);
    if (a > b && (!r.bw || a - b > r.bw.g || (a - b === r.bw.g && a > r.bw.a)))
      r.bw = { g: a - b, a, s: a + ':' + b, o: i ? f.h : f.a, k: f.k };
  }
  const q = G.u.rc || {};
  // is it the best of the whole career? Only when there is something to compare with
  if (G.u.hist.length) {
    r.cw = r.w >= 4 && r.w >= (q.w || 0) ? 1 : 0;
    r.cu = r.u >= 6 && r.u >= (q.u || 0) ? 1 : 0;
    r.cb = r.bw && q.bw && q.bw.y === G.y ? 1 : 0;
  }
  const t = C(me)
    .sq.map(P)
    .sort((a, b) => b.s[1] - a.s[1])[0];
  if (t && t.s[1]) r.g = { id: t.id, n: t.n, ru: t.ru, v: t.s[1] };
  return r;
}
// the best eleven of the league: marks of the whole season, goals and passes help the players in front
function ssXI(k) {
  const S = G.sc[k] || {},
    T = table(k),
    mx = Math.max(0, ...T.map(t => t.p)),
    pos = Object.fromEntries(T.map((t, i) => [t.c, i])),
    L = Object.keys(S)
      .map(i => [P(+i), S[i]])
      .filter(([p, s]) => p && p.c != null && pos[p.c] != null && s[2] >= mx * 0.5)
      .map(([p, s]) => {
        const q = PG[p.pos[0]],
          v = s[3] / s[2];
        return {
          p,
          r: v,
          v:
            v +
            ((s[0] * [0, 0.9, 0.8, 0.7][q] + s[1] * [0, 0.7, 0.6, 0.45][q]) / s[2]) * 0.55 -
            pos[p.c] * 0.008,
        };
      })
      .sort((a, b) => b.v - a.v),
    alt = {
      CM: ['CM', 'DM', 'AM'],
      LW: ['LW', 'LM', 'AM', 'RW'],
      RW: ['RW', 'RM', 'AM', 'LW'],
      LB: ['LB', 'LWB', 'RB'],
      RB: ['RB', 'RWB', 'LB'],
    },
    us = new Set();
  const X = TOW.map(([q]) => {
    for (const a of alt[q] || [q]) {
      const x = L.find(x => !us.has(x.p.id) && x.p.pos.includes(a));
      if (x) {
        us.add(x.p.id);
        return [x.p.id, x.p.n, x.p.ru, x.p.c, +x.r.toFixed(2)];
      }
    }
    return null;
  });
  return X.every(Boolean) ? X : null;
}
function ssMore(S, c, k) {
  try {
    const me = c.i,
      t = table(k),
      i = t.findIndex(x => x.c === me),
      s0 = clamp(i - 2, 0, Math.max(0, t.length - 5)),
      h = G.u.hist[0];
    if (i >= 0) {
      S.tb = t.slice(s0, s0 + 5).map((x, n) => [s0 + n + 1, x.c, x.p, x.pts]);
      S.me = [t[i].w, t[i].d, t[i].l, t[i].gf, t[i].ga];
    }
    if (h && h.c === me && h.k === k && h.y === G.y - 1) S.pp = h.p;
    S.cu = Object.keys(G.cp)
      .map(q => [q, reached(q, me)])
      .filter(x => x[1] && x[1] !== 'W');
    S.dl = ssDeal(me);
    S.dw = ssDeal(me, 1);
    if (S.dw && S.dl && S.dw.id === S.dl.id) S.dw = null;
    const g = c.sq
      .map(P)
      .map(p => ({ id: p.id, n: p.n, ru: p.ru, a: ssO0(p), b: p.of ?? p.o, g: ageOf(p, G.d) }))
      .filter(x => x.a != null && Math.round(x.b) > Math.round(x.a))
      .sort((a, b) => b.b - b.a - (a.b - a.a) || b.b - a.b);
    if (g.length) {
      S.gr = g.slice(0, 3).map(x => ({ ...x, a: Math.round(x.a), b: Math.round(x.b) }));
      S.gd = G.u.o0d;
    }
    S.rc = ssRec(me);
    S.xi = ssXI(k);
  } catch (e) {
    console.error('итоги сезона: ' + e.message);
  }
}
{
  const n = newSeason;
  newSeason = () => {
    n();
    if (G.sum) G.sum.cf = Math.round(G.u.conf);
    ssStart();
  };
  const e = endDay;
  endDay = () => {
    // an old career or a new club: the count of the growth starts today
    if (G && (G.u.o0y !== G.y || G.u.o0c !== G.u.club)) ssStart();
    e();
  };
  const m = movePl;
  movePl = (p, to, fee, o = {}) => {
    const fr = p.c,
      me = G.u.club;
    m(p, to, fee, o);
    if (MUTE || (to !== me && fr !== me)) return;
    const L = (G.u.dl = G.u.dl || []);
    L.push({
      d: G.d,
      p: p.id,
      n: p.n,
      ru: p.ru,
      f: fr,
      t: to,
      fee: fee || 0,
      l: o.loan ? 1 : 0,
      o: p.o,
      v: valueOf(p, G.d),
    });
    if (L.length > 60) L.shift();
  };
}

// ---------- the steps ----------
const ssN = x => esc((P(x.id) && sn(P(x.id))) || (SET.cyr && x.ru ? x.ru : x.n)),
  ssP = x => (x && P(x.id) ? x.id : null),
  ssHd = (t, s) => `<p class="ss-k ss-i">${t}</p>${s || ''}`,
  ssBig = (t, w, m) => `<h1 class="wd ss-i" style="--n:1;${uFit(t.replace(/&\w+;/g, 'x'), w, m)}">${t}</h1>`,
  // numbers in a row, the name under the number
  ssF3 = L =>
    L.filter(Boolean)
      .map(([n, v]) => `<div><b class="wd">${v}</b><span>${n}</span></div>`)
      .join(''),
  ssW = () => TN(20, 27);
const SSS = {
  // the place
  pos(s) {
    const c = C(s.c),
      m = s.me,
      d = s.pp ? s.pp - s.pos : 0;
    return {
      c: uComp(s.lg),
      b: `<div class="ss-l">${ssHd(LG[s.lg]?.n || kName(s.lg))}<div class="ss-pl ss-i" style="--n:1"><b class="wd">${s.pos}</b><span class="wd">место</span></div>${s.pos === 1 ? '<p class="ss-i up b6" style="--n:2">Чемпионы!</p>' : s.dn.includes(s.c) ? '<p class="ss-i bad b6" style="--n:2">Команда вылетела в низший дивизион</p>' : s.up.includes(s.c) ? '<p class="ss-i up b6" style="--n:2">Команда вышла в высший дивизион</p>' : ''}${m ? `<p class="ss-i" style="--n:2">${m[0]} ${plural(m[0], 'победа', 'победы', 'побед')}, ${m[1]} ${plural(m[1], 'ничья', 'ничьи', 'ничьих')}, ${m[2]} ${plural(m[2], 'поражение', 'поражения', 'поражений')}. Мячи\u00A0${m[3]}:${m[4]}</p>` : ''}${s.pp ? `<p class="ss-i m" style="--n:3">Год назад было ${s.pp}-е место${d ? `, ${d > 0 ? 'подъём' : 'спад'} на ${Math.abs(d)}` : ''}</p>` : ''}</div>${
        s.tb
          ? `<div class="ss-tb ss-i" style="--n:2">${s.tb.map(([p, i, g, q]) => `<div class="${i === s.c ? 'me' : ''}"><i>${p}</i>${badge(C(i))}<span class="ell">${esc(cn(i))}</span><b>${q}</b></div>`).join('')}</div>`
          : `<div class="ss-bd ss-i" style="--n:2">${badge(c)}</div>`
      }`,
    };
  },
  // the cups
  tr(s) {
    const L = s.tr.slice(0, 4),
      cu = (s.cu || []).slice(0, 5),
      z = cu.length
        ? `<div class="ss-cu ss-i" style="--n:3">${cu.map(([k, r]) => `<div><span>${kName(k)}</span><b>${RN[r] || 'общий этап'}</b></div>`).join('')}</div>`
        : '';
    return L.length
      ? {
          c: uComp(L[0]),
          x: 'c',
          b: `<div class="ss-w">${ssHd(s.tr.length === 1 ? 'Трофей сезона' : `Трофеи сезона: ${s.tr.length}`)}<div class="ss-tr">${L.map((k, i) => `<div class="ss-i" style="--n:${i + 1}">${tro(k, '', 'data-flat="1"') || compPic(k)}<b class="wd">${kName(k)}</b></div>`).join('')}</div>${s.tr.length > 4 ? `<p class="m">И ещё ${s.tr.slice(4).map(kName).join(', ')}</p>` : ''}</div>`,
        }
      : {
          b: `<div class="ss-l">${ssHd('Трофеи')}${ssBig('Сезон без трофеев', ssW(), TN(1.5, 2.4))}${cu.length ? '<p class="ss-i m" style="--n:2">Где остановились в кубках</p>' : ''}${z}</div><div class="ss-bd ss-i" style="--n:2">${badge(C(s.c))}</div>`,
        };
  },
  // the best player
  my(s) {
    if (!s.my) return null;
    const m = s.my,
      gk = P(m.id) && P(m.id).pos[0] === 'GK';
    return {
      p: ssP(m),
      b: `<div class="ss-l">${ssHd('Лучший игрок команды')}${ssBig(ssN(m), ssW(), TN(2, 3.2))}<div class="ss-f ss-i" style="--n:2">${ssF3(
        [
          ['Оценка', String(m.r).replace('.', ',')],
          [plural(m.m, 'Матч', 'Матча', 'Матчей'), m.m],
          !gk && ['Голы', m.g],
          !gk && ['Передачи', m.a],
        ]
      )}</div></div>`,
    };
  },
  // the deal
  dl(s) {
    const d = s.dl;
    if (!d) return null;
    const o = d.in ? d.f : d.t,
      g = money(Math.abs(d.g)),
      how = d.in
        ? `${d.g > 0 ? 'Подорожал' : 'Подешевел'} на ${g}`
        : `На ${g} ${d.g > 0 ? 'больше' : 'меньше'}, чем он стоил`;
    return {
      p: ssP(d),
      b: `<div class="ss-l">${ssHd(d.g > 0 ? 'Лучшая сделка' : 'Главная сделка')}${ssBig(ssN(d), ssW(), TN(2, 3.2))}<p class="ss-i ss-of" style="--n:2">${o != null ? badge(C(o)) : ''}<span>${d.in ? (o != null ? `Пришёл из клуба «${esc(cn(o))}»` : 'Пришёл свободным агентом') : `Ушёл в клуб «${esc(cn(o))}»`}</span></p><div class="ss-f ss-i" style="--n:3">${ssF3(
        [
          [d.in ? 'Заплатили' : 'Получили', d.fee ? money(d.fee) : 'Бесплатно'],
          [d.in ? 'Стоит сейчас' : 'Наша оценка', money(d.v)],
        ]
      )}</div><p class="ss-i ${d.g > 0 ? 'up' : 'm'}" style="--n:4">${d.s && d.s[0] ? `${dot(how)} ${d.s[0]} ${plural(d.s[0], 'матч', 'матча', 'матчей')}, голы и\u00A0передачи\u00A0${d.s[1]}+${d.s[2]}` : how}</p></div>`,
    };
  },
  // the worst deal
  dw(s) {
    if (!s.dw) return null;
    const x = SSS.dl({ ...s, dl: s.dw });
    return { ...x, b: x.b.replace('Главная сделка', 'Худшая сделка') };
  },
  // who has grown most
  gr(s) {
    const L = s.gr;
    if (!L) return null;
    const x = L[0];
    return {
      p: ssP(x),
      b: `<div class="ss-l">${ssHd('Вырос больше всех')}${ssBig(ssN(x), ssW(), TN(2, 3.2))}<div class="ss-gr ss-i" style="--n:2"><b class="wd">${x.a}</b><svg viewBox="0 0 48 24" aria-hidden="true"><path d="M2 12h42M34 3l10 9-10 9" fill="none" stroke="currentColor" stroke-width="3"/></svg><b class="wd up">${x.b}</b></div><p class="ss-i m" style="--n:3">Ему ${x.g} ${plural(x.g, 'год', 'года', 'лет')}${mo(s.gd) === 7 ? '' : `, считаем с ${fd(s.gd)}`}</p>${
        L.length > 1
          ? `<div class="ss-cu ss-i" style="--n:4">${L.slice(1)
              .map(y => `<div><span>${ssN(y)}</span><b>${y.a} → ${y.b}</b></div>`)
              .join('')}</div>`
          : ''
      }</div>`,
    };
  },
  // the records
  rc(s) {
    const r = s.rc;
    if (!r || !r.n) return null;
    const L = [
      r.bw && [r.bw.s, 'Самая крупная победа', `«${esc(cn(r.bw.o))}», ${kName(r.bw.k)}`, r.cb],
      [r.w, plural(r.w, 'Победа подряд', 'Победы подряд', 'Побед подряд'), 'лучшая серия', r.cw],
      [r.u, plural(r.u, 'Матч без поражений', 'Матча без поражений', 'Матчей без поражений'), 'подряд', r.cu],
      [
        r.gf,
        plural(r.gf, 'Гол команды', 'Гола команды', 'Голов команды'),
        `за ${r.n} ${plural(r.n, 'матч', 'матча', 'матчей')}`,
      ],
      r.g && [r.g.v, 'Лучший бомбардир', ssN(r.g)],
      [r.cs, plural(r.cs, 'Матч на ноль', 'Матча на ноль', 'Матчей на ноль'), 'без пропущенных голов'],
    ].filter(Boolean);
    return {
      x: 'c',
      b: `<div class="ss-w">${ssHd('Рекорды сезона')}<div class="ss-rc">${L.map(([v, n, x, c], i) => `<div class="ss-i ${c ? 'on' : ''}" style="--n:${i + 1}"><b class="wd">${v}</b><span><b>${n}</b><small class="ell">${x}</small>${c ? '<em>Рекорд карьеры</em>' : ''}</span></div>`).join('')}</div></div>`,
    };
  },
  // what the board wanted
  goals(s) {
    if (!s.goals.length) return null;
    const n = s.goals.filter(g => g.ok).length;
    return {
      x: 'c',
      b: `<div class="ss-w">${ssHd('Цели руководства')}${ssBig(n === s.goals.length ? 'Всё выполнено' : n ? `Выполнено ${n} из ${s.goals.length}` : 'Цели не выполнены', TN(30, 34), TN(1.5, 2.4))}<div class="ss-go">${s.goals.map((g, i) => `<div class="ss-i ${g.ok ? 'ok' : ''}" style="--n:${i + 2}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${g.ok ? 'M5 12.500l5 5 9.500-11' : 'M6.500 6.500l11 11M17.500 6.500l-11 11'}" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/></svg><span>${g.x}</span><b>${g.ok ? 'Выполнено' : 'Нет'}</b></div>`).join('')}</div>${TBL() ? `<p class="ss-i m" style="--n:6">Президент: «${n === s.goals.length ? 'Вы сделали всё, о чём мы договаривались. Спасибо вам и команде.' : n * 2 >= s.goals.length ? 'Главное получилось, но не всё. В новом сезоне ждём большего.' : n ? 'Мы рассчитывали на другой сезон. Нужны выводы и перемены.' : 'Ни одна цель не выполнена. Терпение у клуба не бесконечное.'}»</p>` : ''}${s.cf != null ? `<p class="ss-i" style="--n:6">Доверие руководства перед новым сезоном: <b>${s.cf}%</b></p>` : ''}</div>`,
    };
  },
  // the best eleven of the league on the pitch
  xi(s) {
    if (!s.xi) return null;
    const n = s.xi.filter(x => x[3] === s.c).length;
    return {
      c: uComp(s.lg),
      x: 'p u-tow',
      b: `<div class="ss-l">${ssHd('Команда года')}${ssBig(LG[s.lg].n, TN(13, 15), TN(1.4, 2))}<p class="ss-i" style="--n:2">${n ? `${n} ${plural(n, 'игрок', 'игрока', 'игроков')} вашего клуба` : 'Из вашего клуба никто не попал'}</p></div><div class="u-pit">${UPIT}${TOW.map(
        (t, i) => {
          const x = s.xi[i],
            p = P(x[0]),
            y = ppY(t[1]),
            q = PRT + ((1 - PRT) * y) / 100,
            nm = p ? sn(p) : x[1];
          return `<div class="u-pp ss-i ${x[3] === s.c ? 'me' : ''}" style="--n:${2 + (i ? 1 + ((i - 1) >> 2) : 0)};left:${(50 + (t[2] - 0.5) * 97 * q).toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${Math.round(y)}"><span class="u-ph1">${badge(C(x[3]))}${p ? `<img class="fc" alt="" ${bustLazy(p, 's', { c: C(x[3]), w: 92, kw: 260, gk: t[0] === 'GK' })}>` : ''}<b>${uR1(x[4])}</b></span><span class="u-pn wd" style="${uFit(nm, TN(4.4, 5), TN(0.58, 0.6))}">${esc(nm)}</span></div>`;
        }
      ).join('')}</div>`,
    };
  },
};
// what comes next: goals, money, contracts. Only while the new season has just begun
SSS.nx = s => {
  if (s.y !== G.y - 1 || G.u.sacked || s.c !== G.u.club) return null;
  const c = uc(),
    f = cFx(c.i)
      .filter(x => LG[x.k] && !x.s)
      .sort((a, b) => a.d - b.d)[0],
    n = c.sq.map(P).filter(p => !p.loan && p.ctr - G.d < 366).length;
  return {
    c: uMix(uSolid(c)),
    b: `<div class="ss-l">${ssHd('Впереди')}${ssBig('Сезон ' + uSea(G.y), ssW(), TN(1.7, 2.7))}<div class="ss-f ss-i" style="--n:2">${ssF3(
      [
        ['Бюджет', money(c.tb)],
        ['Последний год контракта', n],
        f && ['Первый матч лиги', fds(f.d).replace(' ', '\u00A0')],
      ]
    )}</div>${
      G.u.goals.length
        ? `<div class="ss-cu ss-i" style="--n:3">${G.u.goals
            .slice(0, TN(1, 2))
            .map(g => `<div><span>${g.x}</span><b>новая цель</b></div>`)
            .join('')}</div>`
        : ''
    }</div><div class="ss-bd ss-i" style="--n:2">${badge(c)}</div>`,
  };
};
const ssL = s =>
  Object.keys(SSS)
    .map(k => SSS[k](s))
    .filter(Boolean);
let SSI = 0,
  SSF = 0; // the full pages instead of the steps
{
  const F = SCR.sum;
  uReg(
    'sum',
    a => {
      const s = G.sum;
      if (!s || SSF || !SET.nv) return F(a);
      const L = ssL(s),
        i = (SSI = clamp(SSI, 0, L.length - 1)),
        x = L[i],
        end = i === L.length - 1;
      return uFull(
        'ss',
        `${x.p != null ? `<div class="u-hr ss-hr" id="ssH"></div>` : ''}<header class="ss-h">${badge(C(s.c))}<b>Итоги сезона ${uSea(s.y)}</b><span class="ss-sg">${L.map((_, n) => `<i class="${n < i ? 'was' : n === i ? 'on' : ''}"></i>`).join('')}</span><button class="u-bt" data-a="ssA">Все итоги сразу</button></header><div class="ss-b ${x.x || ''}">${x.b}${x.p === null ? `<div class="ss-bd ss-i" style="--n:2">${badge(C(s.c))}</div>` : ''}</div><footer class="ss-ft">${i ? '<button class="u-bt" data-a="ssB">Назад</button>' : '<span></span>'}${end ? '<button class="u-bt w pri" data-a="sumOk">Новый сезон</button>' : '<button class="u-bt w pri" data-a="ssG">Дальше</button>'}</footer>`,
        x.c || uMix(uSolid(C(s.c)))
      );
    },
    a => {
      const s = G.sum;
      if (!s || SSF || !SET.nv) return F.after && F.after(a);
      const x = ssL(s)[SSI];
      if (x && x.p != null) uHero($('#ssH'), P(x.p), '');
    }
  );
  const o = ACT.sumOk;
  ACT.sumOk = () => {
    SSI = SSF = 0;
    o();
  };
}
ACT.ssG = () => {
  SSI++;
  render();
};
ACT.ssB = () => {
  SSI--;
  render();
};
ACT.ssA = () => {
  SSF = 1;
  render();
};
