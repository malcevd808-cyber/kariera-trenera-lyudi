'use strict';
// ---------- money of the club: the ring of the budget, months, what the sale of a player changes ----------
// Classes start with mf-. Months live in G.u.fm: { year * 12 + month: { item: sum } }, G.u.fmc is their club.
// An old career has no months before the update: the screen says so and shows the sums of the season as before.
const mfK = d => yr(d) * 12 + mo(d) - 1,
  // a full stop after a sum, but not after «тыс.»
  dot = s => (s.endsWith('.') ? s : s + '.');
function mfAdd(k, v) {
  const u = G.u;
  if (!u.fm || u.fmc !== u.club) {
    u.fm = {};
    u.fmc = u.club;
  }
  // on the 1st of July the old season is still being closed: its bonuses belong to June
  const q = Math.min(mfK(G.d), G.y * 12 + 17),
    m = (u.fm[q] = u.fm[q] || {});
  m[k] = Math.round((m[k] || 0) + v);
  for (const i in u.fm) if (+i < q - 12) delete u.fm[i];
}
{
  const f = fin;
  fin = (k, v) => {
    f(k, v);
    mfAdd(k, v);
  };
}
// twelve months of the season, from July to June: income, expenses, items
function mfM() {
  const m0 = G.y * 12 + 6,
    M = (G.u.fmc === G.u.club && G.u.fm) || {};
  return [...Array(12)].map((_, i) => {
    const o = M[m0 + i] || {},
      L = Object.keys(o).filter(k => FINN[k] && Math.abs(o[k]) >= 1);
    return {
      k: m0 + i,
      n: UMN[(6 + i) % 12],
      o,
      L: L.sort((a, b) => Math.abs(o[b]) - Math.abs(o[a])),
      a: sum(L, k => Math.max(0, o[k])),
      b: sum(L, k => Math.max(0, -o[k])),
      now: m0 + i === mfK(G.d),
      ah: m0 + i > mfK(G.d),
    };
  });
}
const mfS = v => (v > 0 ? '+' : '') + money(v),
  mfW = () => Math.floor((G.d - D(G.y, 7, 1)) / 7) + 1;
// the ring: what is left in the budget and what has been spent on players this season
function mfRing() {
  const c = uc(),
    sp = Math.max(0, -((G.u.fin || {}).buy || 0)),
    left = Math.max(0, c.tb),
    all = left + sp,
    R = 54,
    L = 2 * Math.PI * R,
    g = sp > all * 0.005 && left > all * 0.005 ? 5 : 0,
    a = all ? (left / all) * L : L;
  return `<div class="mf-r"><div class="mf-c"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" class="b"/>${left ? `<circle cx="60" cy="60" r="${R}" class="l" stroke-dasharray="${Math.max(0, a - g).toFixed(1)} ${L.toFixed(1)}"/>` : ''}</svg><span><small>Всего</small><b class="wd" style="${uFit(money(all), TN(5.9, 9), TN(1.1, 1.75))}">${money(all)}</b><small>Неделя ${mfW()}</small></span></div><div class="mf-l"><span><i></i><small>Сейчас в бюджете</small><b>${money(c.tb)}</b></span><span><i class="s"></i><small>Потрачено на игроков</small><b>${money(sp)}</b></span></div></div>`;
}
const MFT = [
  ['m', 'Месяцы'],
  ['s', 'Статьи'],
  ['x', 'Если продать'],
];
function mfLeft() {
  const c = uc(),
    cap = wageCap(),
    wb = wageBill(c),
    sh = Math.round((c.tb * 0.1) / 1e5) * 1e5;
  return `<div class="u-ol mf-o">${mfRing()}${uBar(TN('Зарплаты', 'Зарплаты в неделю'), (wb / cap) * 100, `${money(wb)} из ${money(cap)}`)}<div class="u-mb"><button class="u-bt" data-a="shB:1" ${sh < 1e5 ? 'disabled' : ''}>${money(sh)} в зарплаты</button><button class="u-bt" data-a="shB:-1" ${cap - wb < sh / 60 ? 'disabled' : ''}>${money(sh)} в трансферы</button></div></div>`;
}
function mfMonths() {
  const M = mfM(),
    top = Math.max(1, ...M.map(m => m.a)),
    bot = Math.max(1, ...M.map(m => m.b)),
    all = top + bot,
    f = G.u.fin || {},
    tot = sum(Object.keys(f), k => f[k]),
    seen = sum(M, m => m.a - m.b),
    miss = Math.abs(tot - seen) > Math.max(1e4, Math.abs(tot) * 0.02);
  if (!M.some(m => m.k === U.mm && !m.ah)) U.mm = M.find(m => m.now)?.k ?? M[0].k;
  const s = M.find(m => m.k === U.mm);
  return `<div class="u-or mf-m"><div class="mf-h"><span><i class="in"></i>Доходы <b>${money(sum(M, m => m.a))}</b></span><span><i class="ou"></i>Расходы <b>${money(sum(M, m => m.b))}</b></span><span class="mf-tt">Итог <b class="${tot >= 0 ? 'up' : 'dn'}">${mfS(tot)}</b></span></div><div class="mf-g" style="--z:${((bot / all) * 100).toFixed(1)}%">${M.map(
    m =>
      `<button class="${m.k === U.mm ? 'on' : ''}" data-a="mfM:${m.k}" ${m.ah ? 'disabled' : ''} aria-label="${m.n}: доходы ${money(m.a)}, расходы ${money(m.b)}"><span><i class="in" style="height:${((m.a / all) * 100).toFixed(1)}%"></i><i class="ou" style="height:${((m.b / all) * 100).toFixed(1)}%"></i></span><small>${m.n}</small></button>`
  ).join(
    ''
  )}</div><div class="mf-d"><div class="mf-t"><b>${cap1(MFN[s.k % 12])}</b><span>доходы ${money(s.a)}, расходы ${money(s.b)}</span><b class="${s.a >= s.b ? 'up' : 'dn'}">${mfS(s.a - s.b)}</b></div><div class="mf-i">${
    s.L.slice(0, TN(4, 6))
      .map(k => `<span><span class="ell">${FINN[k]}</span><b>${mfS(s.o[k])}</b></span>`)
      .join('') ||
    `<p class="m">${s.now ? 'В этом месяце денег ещё не считали.' : 'В этом месяце операций не было.'}</p>`
  }</div>${miss ? `<p class="m mf-n">До обновления игры деньги считали только за сезон целиком, поэтому прошлые месяцы неполные.</p>` : ''}</div></div>`;
}
const MFN = [
    'январь',
    'февраль',
    'март',
    'апрель',
    'май',
    'июнь',
    'июль',
    'август',
    'сентябрь',
    'октябрь',
    'ноябрь',
    'декабрь',
  ],
  cap1 = s => s[0].toUpperCase() + s.slice(1);
function mfItems() {
  const f = G.u.fin || {},
    ks = Object.keys(FINN)
      .filter(k => f[k])
      .sort((a, b) => f[b] - f[a]),
    mx = Math.max(1, ...ks.map(k => Math.abs(f[k]))),
    tot = sum(ks, k => f[k]);
  return `<div class="u-or sc" data-k="fin"><div class="u-gr t"><span><b>Доходы и расходы сезона</b></span><b class="wd ${tot > 0 ? 'up' : tot < 0 ? 'dn' : ''}">${ks.length ? mfS(tot) : ''}</b></div>${
    ks
      .map(
        k =>
          `<div class="u-mo"><span>${FINN[k]}</span><i><u class="${f[k] > 0 ? '' : 'n'}" style="transform:scaleX(${Math.max(0.01, Math.abs(f[k]) / mx)})"></u></i><b>${mfS(f[k])}</b></div>`
      )
      .join('') || '<p class="u-em">Операций в этом сезоне ещё не было.</p>'
  }</div>`;
}
// what changes when a player leaves: money, wages, strength of the best eleven, who takes the place
function mfSale(p) {
  const c = uc(),
    f = G.u.tac.f,
    str = q => {
      const t = autoXI(q, f),
        s = strength(t.f || f, t.xi);
      return { xi: t.xi, s, v: (s.a + s.m + s.d) / 3 };
    },
    a = str(c),
    b = str({ ...c, sq: c.sq.filter(i => i !== p.id) }),
    v = valueOf(p, G.d),
    cap = wageCap(),
    wb = wageBill(c),
    wk = Math.max(0, Math.ceil((D(G.y + 1, 6, 30) - G.d) / 7)),
    main = a.xi.includes(p.id),
    q = main ? b.xi.map(P).find(x => x && !a.xi.includes(x.id)) : null;
  return {
    v,
    tb: v * 0.75,
    w: p.w,
    sv: p.w * wk,
    w0: (wb / cap) * 100,
    w1: ((wb - p.w) / cap) * 100,
    a,
    b,
    main,
    q,
  };
}
const mf1 = v => v.toFixed(1).replace('.', ','),
  mfDl = (a, b) => {
    // the difference of the numbers as they are shown
    const d = (Math.round(b * 10) - Math.round(a * 10)) / 10;
    return `<b>${mf1(a)} → ${mf1(b)}</b><em class="${d < 0 ? 'dn' : d > 0 ? 'up' : ''}">${d ? (d > 0 ? '+' : '−') + mf1(Math.abs(d)) : 'без изменений'}</em>`;
  };
function mfSide(id) {
  const p = P(id);
  if (!p) return '';
  const x = mfSale(p),
    r = (n, v) => `<div class="mf-w"><span>${n}</span>${v}</div>`;
  return `<div class="mf-p">${face(p, 'm')}<span><b class="wd" style="${uFit(sn(p), TN(9.5, 13), TN(0.98, 1.4))}">${esc(sn(p))}</b><small>${PF[p.pos[0]]}, рейтинг ${p.o}, ${ageOf(p, G.d)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}</small></span></div>${r('Цена', `<b>около ${money(x.v)}</b>`)}${r('Трансферный бюджет', `<b>${money(uc().tb + x.tb)}</b><em class="up">+${money(x.tb)}</em>`)}${r('Зарплаты до конца сезона', `<em class="up">−${money(x.sv)}</em>`)}${r('Сила лучшего состава', mfDl(x.a.v, x.b.v))}${r('Вместо него', `<b class="ell">${x.main ? (x.q ? `${esc(sn(x.q))}, ${x.q.o}` : 'некому') : 'он не в основе'}</b>`)}<div class="mf-b"><button class="u-bt w" data-a="tl:${p.id}">${p.tl ? 'Снять с продажи' : 'Выставить на продажу'}</button><button class="u-bt" data-a="go:pl:${p.id}">Профиль</button></div>`;
}
U.side.mx = uPut(mfSide);
U.open.mx = U.act.mx = i => go('pl', { id: +i });
function mfSell() {
  const L = uc()
      .sq.map(P)
      .filter(p => !p.loan)
      .map(p => [p, valueOf(p, G.d)])
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0]),
    w = TN(8.6, 12);
  uKeep('mx', L);
  return `<div class="mf-ls sc" data-k="mx">${uRows(
    L.map(
      p =>
        `<button class="u-rw ${p.id === U.sel.mx ? 'on pri' : ''}" data-a="uRow:mx:${p.id}"><b>${p.o}</b><span class="u-nm">${uNm(sn(p), w, p.tl ? '<small>на продаже</small>' : '')}</span><span>${PN[p.pos[0]]}</span><b class="r">${money(valueOf(p, G.d))}</b></button>`
    )
  )}</div><div class="mf-sd sc" id="uSd">${L.length ? mfSide(U.sel.mx) : ''}</div>`;
}
ACT.mfT = k => {
  uDir(
    MFT.map(x => x[0]),
    U.mf || 'm',
    k
  );
  U.mf = k;
  render();
};
ACT.mfM = k => {
  U.mm = +k;
  render();
};
uReg(
  'fin',
  () => {
    const t = U.mf || 'm';
    return uPage({
      t: 'Финансы',
      k: 'fin',
      cls: 'u-ofc mf-f t-' + t,
      tabs: MFT.map(([k, n]) => [n, 'mfT:' + k, k === t]),
      r: `<span class="u-mn"><b>${money(uc().bal)}</b><small>на счету клуба</small></span>`,
      b: t === 'x' ? mfSell() : mfLeft() + (t === 's' ? mfItems() : mfMonths()),
      foot: [['B', 'Назад', 'back'], spBtn(), ['X', 'Цели', 'go:goals']],
    });
  },
  () => {
    uMvAll();
    if (U.mf === 'x') uSee();
  }
);
