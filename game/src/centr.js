'use strict';
// ---------- the centre: the next match as a poster with what is at stake, things to do today, what comes next, tasks and news.
// The sections are six and live below, letters, the phone, the calendar and the rest are above ----------
UIC.uMore = '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.600"/>';
UIC.inbox = UIC.in;
{
  const h = uHubH;
  uHubH = t => {
    const o = h(t);
    o.tabs = o.tabs.filter(x => x[1] !== 'go:inbox');
    o.foot = [
      ['', 'Почта', 'go:inbox', unread()],
      ['', 'Телефон', 'go:tel', tlUn()],
      ['X', 'Календарь', 'go:cal'],
      ['Y', 'Ещё', 'uMore'],
    ];
    return o;
  };
}
ACT.uMore = () =>
  uSheet('Ещё', [
    { n: 'Лента новостей', f: () => go('feed') },
    { n: 'Таблица лиги', f: () => uDo('go:tables:' + uc().lg) },
    { n: 'Сохранить игру', f: () => ACT.save() },
    { n: 'Настройки', f: () => go('set') },
    { n: 'Выйти в главное меню', f: () => ACT.exit() },
  ]);

// ---------- what is at stake ----------
const cPl = (n, a, b, c) => `${n} ${plural(n, a, b, c)}`;
// matches in a row, the last ones first
function cRun(c, ok) {
  const L = cFx(c).filter(f => f.s && !isFr(f.k));
  let n = 0;
  for (let i = L.length; i-- && ok(L[i].h === c ? L[i].s[0] - L[i].s[1] : L[i].s[1] - L[i].s[0]);) n++;
  return n;
}
function cStake(f) {
  const me = G.u.club,
    op = f.h === me ? f.a : f.h,
    o = [];
  if (f.k === 'FR') return ['Товарищеский матч: можно проверить запасных'];
  if (f.r === 'F') return ['Финал. Победитель забирает кубок'];
  if (isDrb(f)) o.push('Дерби: болельщики не простят поражения');
  if (typeof f.r !== 'number') {
    if (f.l1 != null) {
      const a = G.fx[f.l1],
        d = a.s ? (a.h === me ? a.s[0] - a.s[1] : a.s[1] - a.s[0]) : 0;
      o.push(
        d > 0
          ? `Первый матч выигран, запас ${cPl(d, 'гол', 'гола', 'голов')}`
          : d < 0
            ? `Нужно отыграть ${cPl(-d, 'гол', 'гола', 'голов')}`
            : 'Первый матч вничью: сегодня решится всё'
      );
    } else if (f.ko) o.push('Проигравший вылетает из турнира');
  } else if (G.tb[f.k] && G.tb[f.k][me]) {
    const T = table(f.k),
      i = T.findIndex(x => x.c === me),
      x = T[i],
      j = T.findIndex(q => q.c === op),
      y = T[j];
    if (!x.p) o.push('Первый матч турнира: важно начать с победы');
    else {
      const w =
          1 +
          T.filter(
            q => q.c !== me && (q.pts > x.pts + 3 || (q.pts === x.pts + 3 && q.gf - q.ga > x.gf - x.ga + 1))
          ).length,
        left = cFx(me).filter(q => q.k === f.k && !q.s).length;
      if (left === 1) o.push('Последний матч турнира');
      if (y && Math.abs(x.pts - y.pts) <= 3 && Math.max(i, j) < 8 && x.p > 3)
        o.push(
          y.pts === x.pts
            ? 'Прямой соперник: у вас поровну очков'
            : `Прямой соперник: ${y.pts > x.pts ? 'впереди' : 'позади'} на ${cPl(Math.abs(x.pts - y.pts), 'очко', 'очка', 'очков')}`
        );
      if (!i) {
        const d = x.pts - (T[1] ? T[1].pts : 0);
        o.push(d ? `Вы первые, отрыв ${cPl(d, 'очко', 'очка', 'очков')}` : 'Вы первые, но второй рядом');
      } else if (w <= i) o.push(`Победа может поднять на ${w}-е место`);
      else o.push(`До ${i}-го места ${cPl(T[i - 1].pts - x.pts, 'очко', 'очка', 'очков')}`);
    }
  }
  const w = cRun(me, d => d > 0),
    u = cRun(me, d => d >= 0),
    b = cRun(me, d => d <= 0),
    q = cRun(op, d => d >= 0);
  if (w > 2) o.push(`Побед подряд: ${w}. Продлите серию`);
  else if (u > 4) o.push(`Без поражений: ${cPl(u, 'матч', 'матча', 'матчей')}`);
  else if (b > 2) o.push(`Без побед ${cPl(b, 'матч', 'матча', 'матчей')}. Пора это прервать`);
  if (q > 4) o.push(`Соперник не проигрывал ${cPl(q, 'матч', 'матча', 'матчей')}`);
  return o.slice(0, 2);
}
// a line for the main menu: what waits in this career
function cHook() {
  try {
    if (!G || G.u.sacked) return '';
    const w = zWait(),
      f = userFx() || nextFx(uc().i, G.d);
    if (w) return 'Вас ждёт награда';
    if (!f) return '';
    const n = f.d - G.d,
      op = cn(f.h === uc().i ? f.a : f.h);
    return `${n ? (n === 1 ? 'Завтра' : `Через ${cPl(n, 'день', 'дня', 'дней')}`) : 'Сегодня'} матч с «${op}»`;
  } catch (e) {
    return '';
  }
}
const cFm = s =>
  s
    ? `<span class="c5f" aria-label="Последние матчи">${[...s].map(x => `<i class="${x.toLowerCase()}"></i>`).join('')}</span>`
    : '';
function cPic(f, td) {
  if (!f) return 'ld/7';
  const w = wxOf(f).w;
  if (f.r === 'F') return 'nw/trofey';
  if (isDrb(f)) return 'nw/derbi';
  if (w === 'snow') return 'nw/sneg';
  if (w === 'rain') return 'ld/6';
  return td ? 'ld/2' : ['ld/7', 'ld/3', 'ld/2'][f.id % 3];
}
const cWhen = n => (n === 0 ? 'Сегодня' : n === 1 ? 'Завтра' : `Через ${cPl(n, 'день', 'дня', 'дней')}`);
{
  const old = uCenL;
  uCenL = () => {
    if (ADV.on) return old();
    const f = userFx() || nextFx(uc().i, G.d),
      td = f && f.d === G.d && !f.s,
      n = f ? f.d - G.d : 0,
      W = TBL() ? 27 : uCw() - 0.4,
      day = `<h1 class="wd c5d" style="${uFit(uDay(G.d), W - TN(0, 8.6), TN(1.25, 1.35))}">${uDay(G.d)}</h1>`;
    if (psAsk()) {
      const q = G.pst.x - G.d;
      return `${day}<div class="c5b">${PSE}<b class="wd">Приглашение на предсезонный турнир</b></div><div class="c5s"><p>${q > 0 ? `Ответ ждут ещё ${cPl(q, 'день', 'дня', 'дней')}` : 'Последний день для ответа'}</p></div><div class="u-bs"><button class="u-bt w pri" data-a="go:psi">Выбрать турнир</button><button class="u-bt" data-a="adv">Продолжить</button></div>`;
    }
    if (!f)
      return `${day}<div class="c5b"><b class="wd">Сезон завершён</b></div><div class="c5s"><p>Итоги подведут 1 июля</p></div><div class="u-bs"><button class="u-bt w pri" data-a="adv">Продолжить</button><button class="u-bt" data-a="day">+1 день</button><button class="u-bt" data-a="go:skip">Перемотать</button></div>`;
    const cl = [C(f.h), C(f.a)],
      lg = LG[f.k] || (EUR[f.k] && typeof f.r === 'number'),
      nm = uFit(
        [cn(cl[0]), cn(cl[1])].sort((a, b) => b.length - a.length)[0],
        W - TN(11.5, 13.2),
        TN(1.15, 1.5)
      );
    return `<div class="c5t">${day}<span class="c5w ${td ? 'td' : ''}">${td ? 'Матч сегодня' : n === 1 ? 'Матч завтра' : `Матч через ${cPl(n, 'день', 'дня', 'дней')}`}</span></div><div class="c5c">${compPic(f.k)}<b>${kName(f.k)}</b><span class="ell">${[rName(f), n ? fd(f.d) : ''].filter(Boolean).join(', ')}</span></div><div class="c5v">${cl
      .map((c, i) => {
        const x = lg && G.tb[f.k][c.i] && G.tb[f.k][c.i][0] ? G.tb[f.k][c.i] : null,
          y = x || (LG[c.lg] && G.tb[c.lg] && G.tb[c.lg][c.i]);
        return `<div class="${c.i === G.u.club ? 'me' : ''}">${badge(c)}<b class="wd ell" style="${nm}">${esc(cn(c))}</b><span class="c5p">${x ? posIn(f.k, c.i) + '-е' : ''}</span>${cFm(y && y[7])}</div>`;
      })
      .join('')}</div><div class="c5s">${cStake(f)
      .map(t => `<p>${esc(t)}</p>`)
      .join('')}</div><div class="u-bs">${
      td
        ? '<button class="u-bt w pri" data-a="go:pre">Перейти к матчу</button><button class="u-bt" data-a="simM">Рассчитать</button>'
        : '<button class="u-bt w pri" data-a="adv">Продолжить</button><button class="u-bt" data-a="day">+1 день</button><button class="u-bt" data-a="go:skip">Перемотать</button>'
    }</div>`;
  };
}

// ---------- what comes next: a line of the nearest days ----------
const CVI = {
  win: '<path d="M5 9h12l-3-3M19 15H7l3 3"/>',
  med: '<path d="M12 6v12M6 12h12"/>',
  box: '<path d="M4 8.500 12 4l8 4.500v7L12 20l-8-4.500zM4 8.500l8 4.500 8-4.500M12 13v7"/>',
  up: '<path d="M4 20V10l5 3V9l5 4V6h5v14z"/>',
  nat: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>',
  tel: '<rect x="7" y="3" width="10" height="18" rx="2.200"/><path d="M10.800 18h2.400"/>',
  eye: '<path d="M3.500 12S7 6.500 12 6.500 20.500 12 20.500 12 17 17.500 12 17.500 3.500 12 3.500 12z"/><circle cx="12" cy="12" r="2.200"/>',
  cup: '<path d="M7.500 4h9v5.500a4.500 4.500 0 0 1-9 0ZM12 14v3.500M8.500 20h7"/>',
};
function cNext(m) {
  const me = G.u.club,
    o = [],
    A = (d, i, t, a) => d > G.d && d - G.d < 40 && o.push({ d, i, t, a }),
    f = userFx() || nextFx(me, G.d),
    y = yr(G.d);
  for (const x of cFx(me)
    .filter(x => !x.s && x.d > G.d && (!f || x.id !== f.id))
    .slice(0, 3))
    A(x.d, badge(C(x.h === me ? x.a : x.h)), cn(x.h === me ? x.a : x.h), 'go:cal');
  for (const [mm, dd, t] of [
    [7, 1, 'Старт окна'],
    [9, 1, 'Конец окна'],
    [1, 1, 'Старт окна'],
    [2, 2, 'Конец окна'],
  ])
    for (const q of [y, y + 1]) A(D(q, mm, dd), CVI.win, t, 'tab:tr');
  const best = uc()
    .sq.map(P)
    .sort((a, b) => b.o - a.o)
    .slice(0, 18);
  for (const p of best) if (inj(p)) A(p.inj.u, CVI.med, `Вернётся ${sn(p)}`, 'go:pl:' + p.id);
  const s = kl();
  for (const x of s.eo || []) A(x.u, CVI.box, `Привезут: ${KEQ[x.k].n}`, 'go:kba');
  for (const x of s.pj || []) A(x.u, CVI.up, `Готово: ${x.n}`, x.k === 'st' ? 'go:kst' : 'go:kba');
  for (const x of tl().q || []) A(Math.max(x.r, G.d + 1), CVI.tel, 'Ответит президент', 'go:tel');
  for (const x of G.u.scouts || []) if (x.r) A(x.u, CVI.eye, 'Вернётся скаут', 'go:acad');
  if (typeof ntWins === 'function' && G.sb)
    for (const w of ntWins(G.y)) A(w.a, CVI.nat, 'Матчи сборных', 'go:nt');
  A(D(G.y + 1, 7, 1), CVI.cup, 'Итоги сезона', 'go:goals');
  return o.sort((a, b) => a.d - b.d).slice(0, m);
}
const cNx = () => {
  const L = cNext(TN(5, 4));
  return `<h3>Впереди</h3><div class="c5n">${L.map(x => `<button data-a="${x.a}">${x.i[0] === '<' && !x.i.startsWith('<path') && !x.i.startsWith('<rect') && !x.i.startsWith('<circle') ? x.i : uSv(x.i)}<span><small>${x.d - G.d < 7 ? cWhen(x.d - G.d) : fd(x.d)}</small><b class="ell">${esc(x.t)}</b></span></button>`).join('') || '<p class="u-em">Ближайшие недели спокойные.</p>'}</div>`;
};
const cDo = () => {
  const T = tasks();
  return `<h3>Сделать сегодня</h3><div class="c5j">${T.map(t => `<button class="${t.h ? 'hot' : ''}" data-a="${t.a}">${tic(t.i, t.h)}<span>${t.t.startsWith('Ответить: ') ? `<small>Ответить</small>${esc(t.t.slice(10))}` : esc(t.t)}</span></button>`).join('') || '<p class="u-em">Все дела сделаны, можно играть дальше.</p>'}</div>`;
};
{
  const hub = uHub,
    aft = uHub.after;
  uHub = function (a) {
    if (a.t !== 'main') return hub(a);
    const o = uHubH('main'),
      L = uCards(),
      f = userFx() || nextFx(uc().i, G.d);
    U.pg = clamp(U.pg, 0, L.length - 1);
    return uPage({
      ...o,
      cls: 'u-cen c5 ' + (ADV.on ? 'run' : ''),
      b: (() => {
        const pst = `<div class="c5a" style="--p:url(img/${cPic(f, f && f.d === G.d)}.webp)"><div class="u-lf">${uCenL()}</div></div>`,
          j = `<section class="c5-j">${cDo()}</section>`,
          n = `<section class="c5-n" id="c5n">${cNx()}</section>`,
          z = `<section class="c5-z">${zList()}</section>`,
          w = `<div class="u-rg"><div class="u-pg">${L.join('')}</div><div class="u-dt">${L.map((_, i) => `<i class="${i === U.pg ? 'on' : ''}"></i>`).join('')}</div></div>`;
        return TBL()
          ? `<div class="c5l">${pst}${j}${n}</div><div class="c5x">${w}${z}</div>`
          : `${pst}<div class="c5x sc" data-k="c5">${j}${z}${n}${w}</div>`;
      })(),
    });
  };
  uHub.after = a => {
    aft(a);
    if (a.t === 'main') zBars();
  };
  const lv = uLive;
  uLive = c => {
    // the days have just started to run: the poster grows, the page is drawn anew
    if (ADV.on && c.s === 'hub' && c.a.t === 'main' && $('.c5') && !$('.c5.run')) return false;
    const d = U.nd,
      r = lv(c);
    if (r && $('#c5n') && d !== G.d) {
      U.nd = G.d;
      dyPut('#c5n', cNx());
    }
    return r;
  };
  uReg('hub', uHub, uHub.after);
}
