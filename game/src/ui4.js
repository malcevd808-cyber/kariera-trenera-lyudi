'use strict';
// ---------- tables ----------
const lgSel = (a, v, x) =>
  `<select data-c="${a}" style="width:13rem">${LGS()
    .map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${LG[k].n}</option>`)
    .join('')}${x || ''}</select>`;
// one "results" section for every competition
const compList = () => {
  const me = G.u.club,
    k0 = uc().lg,
    l = [k0, ...EUS().filter(x => G.cp[x].teams.includes(me)), 'CUP_' + LG[k0].c];
  if (LG[k0].c === 'ENG') l.push('LC_ENG');
  for (const x of [...EUS(), ...LGS(), ...Object.keys(CTRY).map(c => 'CUP_' + c), 'LC_ENG'])
    if (!l.includes(x) && (LG[x] || G.cp[x])) l.push(x);
  return l;
};
const compGo = (k, f) => {
  const s = LG[k] || (EUR[k] && f !== 'ko') ? 'tables' : 'cups';
  rep(s, { id: k });
};
ACT.cmp = d => {
  const l = compList(),
    k = cur().a.id || uc().lg;
  compGo(l[(l.indexOf(k) + +d + l.length) % l.length]);
};
ACT.cmpS = () =>
  modal(
    `<h2>Выбрать турнир</h2><div class="cgr">${compList()
      .map(
        k =>
          `<button data-a="cmpK:${k}">${compPic(k) || `<span class="tmi">${tro(k, '', 'data-flat="1" data-still="1"')}</span>`}<span class="ell">${kName(k)}</span></button>`
      )
      .join('')}</div>`
  ) || mountTro();
ACT.cmpK = k => {
  closeM();
  compGo(k);
};
const compHd = (k, r = '') =>
  `<div class="chd">${compPic(k) || `<span class="tmi">${tro(k, '', 'data-flat="1"')}</span>`}<button data-a="cmp:-1" aria-label="Предыдущий турнир">‹</button><button data-a="cmp:1" aria-label="Следующий турнир">›</button><b class="wd ell" style="font-size:${kName(k).length > 20 ? 0.8 : 1}rem">${kName(k)}</b><span class="g"></span>${r}</div>`;
const euRounds = k => ['PO', 'R16', 'QF', 'SF', 'F'];
const resTabs = (k, on) =>
  LG[k]
    ? [
        ['Лига', 'rp:tables:' + k, on === 't'],
        ['Бомбардиры', 'rp:stats:' + k, on === 's'],
      ]
    : EUR[k]
      ? [
          ['Лига', 'rp:tables:' + k, on === 't'],
          ...euRounds(k)
            .filter(r => r !== 'PO' || k !== 'ACL')
            .map(r => [
              { PO: 'Плей-офф', R16: '1/8', QF: '1/4', SF: '1/2', F: 'Финал' }[r],
              `rp:cups:${k}:${r}`,
              on === r,
            ]),
        ]
      : G.cp[k].rn.map(r => [
          { R64: '1 раунд', R32: '1/16', R16: '1/8', QF: '1/4', SF: '1/2', F: 'Финал' }[r] || r,
          `rp:cups:${k}:${r}`,
          on === r,
        ]);
SCR.tables = a => {
  const k = a.id || uc().lg,
    t = table(k),
    n = t.length,
    l = LG[k],
    e = EPL[k];
  const Z = [];
  if (l) {
    if (l.t === 1) {
      if (e)
        Z.push(
          [0, 'Лига чемпионов', 'z1'],
          [e[0], 'Лига Европы', 'z2'],
          [e[0] + e[1], 'Лига конференций', 'z4'],
          [e[0] + e[1] + e[2], '', '']
        );
      else if (l.c === 'KSA') Z.push([0, 'Лига чемпионов АФК', 'z1'], [5, '', '']);
      else Z.push([0, 'Чемпион', 'z1'], [1, '', '']);
      if (l.rel) Z.push([n - l.rel, 'Вылет', 'z3']);
    } else Z.push([0, 'Выход в высший дивизион', 'z1'], [3, '', '']);
  } else if (k === 'ACL')
    Z.push([0, '1/8 финала', 'z1'], [8, '1/8 финала, вторая корзина', 'z2'], [16, 'Вылет', 'z3']);
  else Z.push([0, '1/8 финала', 'z1'], [8, 'Стыковые матчи', 'z2'], [24, 'Вылет', 'z3']);
  const nx = {};
  for (const f of G.fx)
    if (!f.s && f.k === k && f.d >= G.d) for (const c of [f.h, f.a]) if (!nx[c] || f.d < nx[c].d) nx[c] = f;
  let zi = -1,
    zc = '';
  const rows = t
    .map((x, i) => {
      let h = '';
      while (zi + 1 < Z.length && Z[zi + 1][0] <= i) {
        zi++;
        zc = Z[zi][2];
        h = `<tr class="zn"><td colspan="11">${Z[zi][1] || '&nbsp;'}</td></tr>`;
      }
      const f = nx[x.c],
        o = f ? C(f.h === x.c ? f.a : f.h) : null;
      return (
        h +
        `<tr class="${x.c === G.u.club ? 'me' : ''}" data-a="go:club:${x.c}"><td class="num ${zc}">${i + 1}</td><td><span class="row">${badge(C(x.c), 's')}<span class="ell">${esc(cn(x.c))}</span>${x.c === G.u.club ? '<i class="st_">★</i>' : ''}</span></td><td class="r num">${x.p}</td><td class="r num">${x.w}</td><td class="r num">${x.d}</td><td class="r num">${x.l}</td><td class="r num">${x.gf}</td><td class="r num">${x.ga}</td><td class="r num">${x.gf - x.ga}</td><td class="r num"><b>${x.pts}</b></td><td class="c">${o ? badge(o, 's') : ''}</td></tr>`
      );
    })
    .join('');
  return `<div class="scr">${topT('Результаты', resTabs(k, 't'))}<div class="main"><div class="pan res">${compHd(k)}<div class="sc" data-k="tb${k}"><table class="t"><tr><th>Поз</th><th>Клуб</th><th class="r">Игры</th><th class="r">Поб.</th><th class="r">Ничья</th><th class="r">Пораж.</th><th class="r">ЗМ</th><th class="r">ПМ</th><th class="r">РМ</th><th class="r">Очки</th><th class="c">След.</th></tr>${rows}</table></div></div></div>${hintB(
    [
      ['B', 'Назад', 'back'],
      ['X', 'Календарь', 'go:cal'],
      ['Y', 'Выбрать турнир', 'cmpS'],
    ]
  )}</div>`;
};
SCR.club = a => {
  const c = C(a.id),
    l = c.sq.map(P).sort((x, y) => POS.indexOf(x.pos[0]) - POS.indexOf(y.pos[0]) || y.o - x.o);
  return `<div class="scr">${top_(esc(cn(c)), `<span class="sm">${!LG[c.lg] || !G.tb[c.lg] ? lgN(c.lg) : LG[c.lg].n + (G.tb[c.lg][c.i]?.[0] ? ', ' + posIn(c.lg, c.i) + '-е место' : '')}</span>${badge(c)}`)}<div class="main"><div class="pan g"><div class="sc" data-k="cl">${pRows(l)}</div></div></div></div>`;
};
// ---------- calendar ----------
SCR.cal = a => {
  const base = a.id ?? yr(G.d) * 12 + mo(G.d) - 1,
    y = Math.floor(base / 12),
    m = (base % 12) + 1,
    d0 = D(y, m, 1),
    n = D(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - d0,
    sh = (dt(d0).getUTCDay() + 6) % 7,
    mn = G.y * 12 + 6,
    mx = G.y * 12 + 17;
  const l = cFx(uc().i).filter(f => f.d >= d0 && f.d < d0 + n);
  let o = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
    .map(x => `<div class="hd" style="align-items:center">${x}</div>`)
    .join('');
  for (let i = 0; i < sh; i++) o += '<div class="no"></div>';
  for (let i = 0; i < n; i++) {
    const f = l.find(f => f.d === d0 + i),
      h = f && f.h === G.u.club,
      op = f ? C(h ? f.a : f.h) : null;
    o += f
      ? `<button class="${h ? 'hm' : 'aw'} ${d0 + i === G.d ? 'now' : ''}" data-a="fxI:${f.id}"><span class="row" style="gap:.2rem;justify-content:space-between"><span>${i + 1}</span>${f.s ? `<b>${f.s[0]}:${f.s[1]}</b>` : `<span class="mut">${f.k === 'FR' ? 'тов.' : EUR[f.k] ? EUR[f.k].s : LG[f.k] ? '' : 'кубок'}</span>`}</span><span class="row g" style="gap:.25rem">${badge(op, 's').replace('bdg s"', 'bdg s" style="width:1.05rem;height:1.05rem"')}<span class="ell b6">${esc(op.ab)}</span></span></button>`
      : d0 + i > G.d && d0 + i < D(G.y + 1, 7, 1)
        ? `<button class="fr" data-a="skD:${d0 + i}">${i + 1}</button>`
        : `<div class="${d0 + i === G.d ? 'now' : ''}">${i + 1}</div>`;
  }
  return `<div class="scr">${top_(MONN[m - 1] + ' ' + y, `<span class="sm mut2">Светлые клетки: дома, тёмные: в гостях</span><button class="b n" data-a="calM:${base - 1}" ${base <= mn ? 'disabled' : ''}>Раньше</button><button class="b n" data-a="calM:${base + 1}" ${base >= mx ? 'disabled' : ''}>Позже</button>`)}<div class="main"><div class="pan g"><div class="mcal" style="grid-template-rows:1.3rem">${o}</div></div></div></div>`;
};
ACT.calM = b => rep('cal', { id: +b });
ACT.fxI = i => {
  const f = G.fx[+i],
    h = C(f.h),
    a = C(f.a);
  modal(
    `<div class="row" style="justify-content:center;gap:1rem">${badge(h, 'm')}<b class="big">${f.s ? f.s[0] + ':' + f.s[1] : '–'}</b>${badge(a, 'm')}</div><h2 class="c">${esc(cn(h))} и ${esc(cn(a))}</h2><p class="c sm mut">${kName(f.k)}${rName(f) ? ', ' + rName(f) : ''}<br>${fdy(f.d)}${venue(f) ? '<br>' + esc(venue(f)) : ''}${f.p ? `<br>Пенальти ${f.p[0]}:${f.p[1]}` : ''}${f.att ? `<br>Зрителей: ${f.att.toLocaleString('ru')}` : ''}</p>${f.det ? evList(f, f.det.ev) : ''}<div class="row" style="justify-content:center">${!f.s && f.d > G.d && (f.h === G.u.club || f.a === G.u.club) ? `<button class="b w" data-a="skD:${f.d}">Перемотать до матча</button>` : ''}<button class="b p" data-a="closeM">Закрыть</button></div>`
  );
};
ACT.skD = d => {
  closeM();
  go('skip', { d: +d });
};
const evList = (f, ev) =>
  `<div class="sm">${ev
    .filter(e => e.t === 'g' || e.t === 'r')
    .map(
      e =>
        `<div class="row" style="justify-content:${e.i ? 'flex-end' : 'flex-start'}"><span>${e.m}′ ${P(e.p) ? esc(sn(P(e.p))) : ''}${e.t === 'r' ? ' <span class="bad">удаление</span>' : e.pen ? ' (пен.)' : ''}${e.a != null && P(e.a) ? ` <span class="mut">(${esc(sn(P(e.a)))})</span>` : ''}</span></div>`
    )
    .join('')}</div>`;
// ---------- cups ----------
SCR.cups = a => {
  const k = a.id && G.cp[a.id] ? a.id : 'CUP_' + LG[uc().lg].c,
    cp = G.cp[k],
    all = cp.t === 'eur' ? euRounds(k) : cp.rn,
    by = r => G.fx.filter(f => f.k === k && f.r === r),
    has = all.filter(r => by(r).length);
  let r =
    a.x && all.includes(a.x) ? a.x : has.find(r => by(r).some(f => !f.s)) || has[has.length - 1] || all[0];
  const F = by(r),
    ties = F.filter(f => f.leg !== 2);
  const win = f => {
    const s = f.leg === 1 ? F.find(y => y.l1 === f.id) : f;
    return s && s.s ? (s.l1 != null ? tieWinner(s) : winnerOf(s)) : null;
  };
  const cell = (f, big) => {
    const f2 = f.leg === 1 ? F.find(y => y.l1 === f.id) : null,
      w = win(f),
      me = f.h === G.u.club || f.a === G.u.club,
      sc = f.s ? `${f.s[0]}:${f.s[1]}` : '',
      s2 = f2 && f2.s ? `${f2.s[1]}:${f2.s[0]}` : '',
      pen = (f2 || f).p,
      mid = big
        ? `<span class="mdl">${sc ? `<b class="wd" style="font-size:2.1rem">${sc}</b>${pen ? `<br><span class="sm">пенальти ${pen[0]}:${pen[1]}</span>` : ''}` : `<span>${wd(f.d)}, ${dm(f.d)} ${MONS[mo(f.d) - 1]}</span><br><b class="b6" style="color:#8FE3EE">20:00</b>`}</span>`
        : `<span class="mdl">${sc ? `<b>${sc}</b>` : `<span class="sm">${fds(f.d)}</span>`}${f2 ? `<b>${s2 || `<span class="sm">${fds(f2.d)}</span>`}</b>` : ''}${pen ? `<span class="sm mut2">пен. ${f2 ? pen[1] + ':' + pen[0] : pen[0] + ':' + pen[1]}</span>` : ''}</span>`;
    const T = c =>
      `<span class="tm ${w != null && w !== c ? 'out' : ''}">${badge(C(c), big ? 'xx' : '')}<span class="ell ${w === c ? 'b6' : ''}">${esc(cn(c))}</span></span>`;
    return `<button class="${big ? 'fin' : 'tie'} ${me && !big ? 'me' : ''}" data-a="fxI:${(f2 && f2.s ? f2 : f).id}">${T(f.h)}${mid}${T(f.a)}</button>`;
  };
  const body = !F.length
    ? `<div class="emp"><b class="wd" style="font-size:1.1rem">${RN[r]}</b><p class="mut2">Пары определятся после ${cp.t === 'eur' && r === all.find(x => x !== 'PO' || k !== 'ACL') ? 'общего этапа' : 'предыдущего раунда'}.</p></div>`
    : r === 'F'
      ? `<div class="finw"><h1 class="wd" style="font-size:1.7rem">Финал</h1><p class="mut2">${cp.w != null ? `Победитель: ${esc(cn(cp.w))}` : esc(venue(F[0]))}</p>${cell(F[0], 1)}</div>`
      : `<div class="sc" data-k="cp${k}${r}"><div class="tgr">${ties.map(f => cell(f)).join('')}</div></div>`;
  return `<div class="scr">${topT('Результаты', resTabs(k, r))}<div class="main"><div class="pan res">${compHd(k, cp.w != null ? `<span class="row sm" style="padding-right:.4rem">${badge(C(cp.w), 's')}Обладатель</span>` : '')}${body}</div></div>${hintB(
    [
      ['B', 'Назад', 'back'],
      ['X', 'Лучшие бомбардиры', EUR[k] ? 'go:stats:' + k : 'go:stats:' + uc().lg],
      ['Y', 'Выбрать турнир', 'cmpS'],
    ]
  )}</div>`;
};
ACT.cpK = k => rep('cups', { id: k });
// ---------- stats ----------
let STK = 0;
SCR.stats = a => {
  const k = a.id || uc().lg,
    s = G.sc[k] || {},
    F = [x => x[0], x => x[1], x => (x[2] >= 5 ? x[3] / x[2] : 0)][STK],
    l = Object.keys(s)
      .filter(i => P(+i) && F(s[i]) > 0)
      .sort((x, y) => F(s[y]) - F(s[x]) || s[x][2] - s[y][2])
      .slice(0, 40);
  return `<div class="scr">${topT('Результаты', resTabs(k, 's'), `<div class="chips">${['Голы', 'Передачи', 'Оценка'].map((x, i) => `<button class="ch ${STK === i ? 'on' : ''}" data-a="stT:${i}">${x}</button>`).join('')}</div>`)}<div class="main"><div class="pan res">${compHd(k)}<div class="sc"><table class="t"><tr><th></th><th></th><th>Игрок</th><th>Клуб</th><th class="r">И</th><th class="r">Голы</th><th class="r">Передачи</th><th class="r">Оценка</th></tr>${
    l
      .map((i, n) => {
        const p = P(+i),
          x = s[i];
        return `<tr data-a="go:pl:${i}" class="${p.c === G.u.club ? 'me' : ''}"><td class="num">${n + 1}</td><td>${face(p)}</td><td class="b6">${esc(pn(p))}</td><td>${p.c != null ? esc(cn(p.c)) : ''}</td><td class="r">${x[2]}</td><td class="r ${STK === 0 ? 'b6' : ''}">${x[0]}</td><td class="r ${STK === 1 ? 'b6' : ''}">${x[1]}</td><td class="r ${STK === 2 ? 'b6' : ''}">${x[2] ? (x[3] / x[2]).toFixed(2).replace('.', ',') : ''}</td></tr>`;
      })
      .join('') || '<tr><td colspan="8">Матчей пока не было.</td></tr>'
  }</table></div></div></div>${hintB([
    ['B', 'Назад', 'back'],
    ['Y', 'Выбрать турнир', 'cmpS'],
  ])}</div>`;
};
ACT.stT = i => {
  STK = +i;
  render();
};
ACT.stK = k => rep('stats', { id: k });
// ---------- office ----------
SCR.goals = () => {
  const u = G.u;
  return `<div class="scr">${top_('Цели руководства')}<div class="main"><div class="pan dk" style="width:14rem"><div class="pd col" style="padding-top:.8rem"><span class="huge">${Math.round(u.conf)}%</span><span>Доверие руководства: ${boardWord(u.conf)}.</span><div class="row sm"><span style="width:5rem">Доверие</span>${bar(u.conf, vcol(u.conf))}</div><div class="row sm"><span style="width:5rem">Трибуны</span>${bar(u.fans, vcol(u.fans))}</div><div class="row sm"><span style="width:5rem">Пресса</span>${bar(prRel(), vcol(prRel()))}</div><p class="sm mut">Если доверие упадёт слишком низко, а команда окажется ниже цели, вас уволят.</p></div></div><div class="pan g"><div class="sc">${u.goals
    .map(g => {
      const s = goalState(g);
      return `<div class="li"><span class="g"><b class="b6">${g.x}</b><br><span class="sm mut">Важность: ${['', 'обычная', 'высокая', 'ключевая'][g.w]}</span></span><span class="b6 ${s.ok ? 'good' : 'bad'} r">${s.v}<br><span class="sm">${s.ok ? 'по плану' : 'отстаём'}</span></span></div>`;
    })
    .join('')}${
    prS().prom.length
      ? `<div class="ph"><h3>Вы обещали прессе</h3></div>${prS()
          .prom.map(
            z =>
              `<div class="li"><span class="g b6">${esc(z.t[0].toUpperCase() + z.t.slice(1))}</span><span class="sm mut r">до ${fdy(z.d)}</span></div>`
          )
          .join('')}`
      : ''
  }</div></div></div></div>`;
};
SCR.fin = () => {
  const u = G.u,
    c = uc(),
    f = u.fin || {},
    ks = Object.keys(FINN).filter(k => f[k]),
    mx = Math.max(1, ...ks.map(k => Math.abs(f[k]))),
    cap = wageCap(),
    wb = wageBill(c);
  const sh = Math.round((c.tb * 0.1) / 1e5) * 1e5;
  return `<div class="scr">${top_('Финансы')}<div class="main"><div class="pan g"><div class="ph"><h3>Доходы и расходы сезона</h3></div><div class="sc">${
    ks
      .sort((a, b) => f[b] - f[a])
      .map(
        k =>
          `<div class="li" style="min-height:2.1rem"><span style="width:11rem">${FINN[k]}</span>${bar((Math.abs(f[k]) / mx) * 100, f[k] > 0 ? '#45D28A' : '#FF6F5B')}<b class="num r ${f[k] > 0 ? 'good' : 'bad'}" style="width:7.500rem">${money(f[k])}</b></div>`
      )
      .join('') || '<p class="pd">Операций в этом сезоне ещё не было.</p>'
  }</div></div><div class="pan" style="width:16rem"><div class="pd col" style="padding-top:.7rem"><div><span class="mut sm">На счету клуба</span><br><span class="big">${money(c.bal)}</span></div><div><span class="mut sm">Трансферный бюджет</span><br><span class="big">${money(c.tb)}</span></div><div><span class="mut sm">Зарплаты в неделю</span><br><b class="b6">${money(wb)} из ${money(cap)}</b><div class="row" style="margin-top:.3rem">${bar((wb / cap) * 100, vcol(120 - (wb / cap) * 100))}</div></div><button class="b" data-a="shB:1" ${sh < 1e5 ? 'disabled' : ''}>${money(sh)} в зарплаты</button><button class="b" data-a="shB:-1" ${cap - wb < sh / 60 ? 'disabled' : ''}>${money(sh)} в трансферы</button></div></div></div></div>`;
};
ACT.shB = d => {
  const c = uc(),
    s = Math.round((c.tb * 0.1) / 1e5) * 1e5,
    cap = wageCap();
  c.wb = cap + (+d * s) / 55;
  c.tb -= +d * s;
  render();
};
SCR.mgr = () => {
  const u = G.u,
    m = u.m;
  return `<div class="scr">${top_(esc(u.nm))}<div class="main"><div class="pan" style="width:16.5rem"><div class="sc pd col" style="padding-top:.7rem"><div>${flag(u.nat)} ${natN(u.nat)}</div><div><span class="mut sm">Репутация</span><div class="row">${bar(u.rep, '#45D28A')}<b>${Math.round(u.rep)}</b></div></div><div class="row" style="gap:.8rem">${[
    [m[0], 'матчей'],
    [m[1], 'побед'],
    [m[2], 'ничьих'],
    [m[3], 'поражений'],
  ]
    .map(
      ([v, n]) =>
        `<div><b class="big" style="font-size:0.99rem">${v}</b><br><span class="sm mut">${n}</span></div>`
    )
    .join('')}</div>${recH()}<h3 style="margin-top:.5rem">Трофеи</h3>${
    u.troph.length
      ? u.troph
          .slice()
          .reverse()
          .map(
            t =>
              `<div class="row sm"><span class="tmi">${tro(t.k, '', 'data-flat="1"')}</span><span class="g">${kName(t.k)}</span>${badge(C(t.c), 's')}<span class="mut">${t.y}/${(t.y + 1) % 100}</span></div>`
          )
          .join('')
      : '<span class="sm mut">Первый трофей ещё впереди.</span>'
  }</div></div><div class="pan g"><div class="ph"><h3>Карьера</h3></div><div class="sc"><table class="t"><tr><th>Сезон</th><th>Клуб</th><th>Итог</th></tr>${u.hist.map(h => `<tr><td>${h.y}/${(h.y + 1) % 100}</td><td><span class="row">${badge(C(h.c), 's')}${esc(cn(h.c))}</span></td><td>${h.x || `${LG[h.k].n}, ${h.p}-е место${h.tr && h.tr.length ? '. Трофеи: ' + h.tr.map(kName).join(', ') : ''}`}</td></tr>`).join('') || '<tr><td colspan="3">Идёт первый сезон.</td></tr>'}</table>${G.hist.length ? `<div class="ph"><h3>Чемпионы прошлых лет</h3></div><table class="t sm"><tr><th>Сезон</th><th>${LG[uc().lg].n}</th><th>Лига чемпионов</th><th>Игрок года</th></tr>${G.hist.map(h => `<tr><td>${h.y}/${(h.y + 1) % 100}</td><td>${esc(cn(h.ch[uc().lg]))}</td><td>${h.ch.UCL != null ? esc(cn(h.ch.UCL)) : ''}</td><td>${h.poy ? esc(SET.cyr && h.poy.ru ? h.poy.ru : h.poy.n) : ''}</td></tr>`).join('')}</table>` : ''}</div></div></div></div>`;
};
const jobRow = i => {
  const c = C(i);
  return `<div class="li">${badge(c)}<span class="g"><b class="b6">${esc(cn(c))}</b><br><span class="sm mut">${LG[c.lg].n}${G.tb[c.lg] && G.tb[c.lg][i] && G.tb[c.lg][i][0] ? ', ' + posIn(c.lg, i) + '-е место' : ''}, бюджет ${money(c.tb)}</span></span>${rt(Math.round(c.r))}<button class="b p" data-a="job:${i}">Возглавить</button></div>`;
};
SCR.jobs = () => {
  if (!G.jobs || !G.jobs.length) G.jobs = jobList();
  if (!G.jobs.length)
    G.jobs = shuffle(G.clubs.filter(c => LG[c.lg]?.t === 2 && c.i !== G.u.club && !RESV.includes(c.n)))
      .slice(0, 4)
      .map(c => c.i);
  return `<div class="scr">${top_(G.u.sacked === 2 ? 'Клуб вылетел' : 'Вас уволили', '', 1)}<div class="main"><div class="pan dk" style="width:15rem"><div class="pd col" style="padding-top:.8rem">${badge(uc(), 'l')}<p>${G.u.sacked === 2 ? `«${esc(cn(uc()))}» покидает высший дивизион, а этой лиги в игре нет. Контракт расторгнут.` : `Руководство «${esc(cn(uc()))}» прекратило сотрудничество.`} Выберите новую команду, чтобы продолжить карьеру.</p></div></div><div class="pan g"><div class="sc">${G.jobs.map(jobRow).join('')}</div></div></div></div>`;
};
SCR.jobsm = () => {
  if (!G.jl || G.jl.d < G.d - 30) G.jl = { d: G.d, l: jobList() };
  return `<div class="scr">${top_('Вакансии')}<div class="main"><div class="pan g"><div class="sc">${
    G.jl.l
      .filter(i => i !== G.u.club)
      .map(jobRow)
      .join('') ||
    '<p class="pd" style="padding-top:.8rem">Сейчас предложений нет. Список обновится через месяц.</p>'
  }</div></div></div></div>`;
};
// ---------- season summary ----------
SCR.sum = () => {
  const s = G.sum;
  if (!s) {
    NAV = [{ s: 'hub', a: { t: 'main' } }];
    return SCR.hub({ t: 'main' });
  }
  const c = C(s.c),
    nn = x => esc(SET.cyr && x.ru ? x.ru : x.n);
  return `<div class="scr">${top_(`Сезон ${s.y}/${(s.y + 1) % 100}`, '<button class="b w" data-a="sumOk">Новый сезон</button>', 1)}<div class="main"><div class="pan" style="width:15rem"><div style="position:relative;background:linear-gradient(180deg,rgba(255,255,255,.14),transparent);padding:.8rem">${s.tr.length ? `<div style="height:7.5rem;margin-bottom:.4rem">${tro(s.tr[0], '', `data-flat="1"`)}</div>` : ''}<div style="position:relative"><span class="huge">${s.pos}-е место</span><br><span class="sm">${LG[s.lg].n}</span></div></div><div class="sc pd col" style="padding-top:.6rem">${s.tr.length ? `<b class="b6 good">Трофеи: ${s.tr.map(kName).join(', ')}</b>` : ''}${s.goals.map(g => `<div class="sm"><b class="${g.ok ? 'good' : 'bad'}">${g.ok ? 'Выполнено' : 'Не выполнено'}</b><br>${g.x}</div>`).join('')}${s.dn.includes(s.c) ? '<b class="bad">Команда вылетела в низший дивизион.</b>' : s.up.includes(s.c) ? '<b class="good">Команда вышла в высший дивизион!</b>' : ''}${s.my ? `<div class="sm"><b class="b6">Лучший в команде: ${nn(s.my)}</b><br>${s.my.m} матчей, ${s.my.g}+${s.my.a}, оценка ${String(s.my.r).replace('.', ',')}</div>` : ''}</div></div>
 <div class="pan g"><div class="sc"><div class="ph"><h3>Игрок года</h3></div>${s.poy.map((x, i) => `<div class="li"><b class="big" style="font-size:0.858rem;width:1.4rem">${i + 1}</b>${badge(C(x.c), 's')}<span class="g b6">${nn(x)}</span><span class="sm">${x.g}+${x.a}, ${String(x.r).replace('.', ',')}</span></div>`).join('')}<div class="ph"><h3>Бомбардиры: ${LG[s.lg].n}</h3></div>${s.gs.map(x => `<div class="li" style="min-height:2.100rem">${x.c != null ? badge(C(x.c), 's') : ''}<span class="g">${nn(x)}</span><b>${x.v[0]}</b></div>`).join('')}</div></div>
 <div class="pan g"><div class="sc"><div class="ph"><h3>Победители турниров</h3></div>${[
   ...Object.keys(EUR),
   ...Object.keys(LG).filter(k => LG[k].t === 1),
   ...Object.keys(CTRY).map(c => 'CUP_' + c),
 ]
   .filter(k => s.ch[k] != null)
   .map(
     k =>
       `<div class="li" style="min-height:2.100rem">${badge(C(s.ch[k]), 's')}<span class="g b6 ell">${esc(cn(s.ch[k]))}</span><span class="sm mut">${kName(k)}</span></div>`
   )
   .join(
     ''
   )}<div class="ph"><h3>Вышли в элиту</h3></div><p class="pd sm">${s.up.map(i => esc(cn(i))).join(', ')}</p><div class="ph"><h3>Вылетели</h3></div><p class="pd sm">${s.dn.map(i => esc(cn(i))).join(', ')}</p></div></div></div></div>`;
};
ACT.sumOk = () => {
  G.sum = null;
  saveGame();
  home();
};
// ---------- settings ----------
SCR.set = () => {
  const sg = (k, n, o) =>
    `<div class="li"><span class="g b6">${n}</span><div class="chips">${o.map((x, i) => `<button class="ch ${SET[k] === x[0] ? 'on' : ''}" data-a="stS:${k}:${x[0]}">${x[1]}</button>`).join('')}</div></div>`;
  return `<div class="scr">${top_('Настройки')}<div class="main"><div class="pan g"><div class="sc" data-k="set">${sg(
    'cyr',
    'Имена игроков и клубов',
    [
      [0, 'Латиница'],
      [1, 'Русские'],
    ]
  )}${sg('nv', 'Новый вид экранов', [
    [0, 'Выключен'],
    [1, 'Включён'],
  ])}${sg('cam', 'Камера матча', [
    ['tv', 'Трибуна'],
    ['top', 'Сверху'],
  ])}${sg('len', 'Длина матча на обычной скорости', [
    [0.7, '5 минут'],
    [1, '7 минут'],
    [1.6, '11 минут'],
  ])}${sg('nm', 'Имя игрока с мячом', [
    [1, 'Показывать'],
    [0, 'Скрыть'],
  ])}${sg('intro', 'Заставка перед матчем', [
    [1, 'Показывать'],
    [0, 'Сразу матч'],
  ])}${sg('fan', 'Мелодия турнира в заставке', [
    [1, 'Играть'],
    [0, 'Без неё'],
  ])}${sg('p3', 'Пресс-конференции и награждение', [
    [1, '3D-сцены'],
    [0, 'Без 3D'],
  ])}<div class="li"><span class="g b6">Внешность тренера</span><button class="ch" data-a="go:look">Выбрать</button></div>${sg(
    'ev',
    'Неожиданные события в клубе',
    [
      [1, 'Включены'],
      [0, 'Выключены'],
    ]
  )}${sg('me', 'Ваше фото в главном меню', [
    [1, 'Показывать'],
    [0, 'Скрыть'],
  ])}<div class="li"><span class="g b6">Музыка в меню</span><button class="ch" data-a="go:music">${MUS.L.length ? 'Песен: ' + MUS.L.length : 'Добавить песни'}</button></div>${sg(
    'snd',
    'Звук матча',
    [
      [1, 'Включён'],
      [0, 'Выключен'],
    ]
  )}<div class="pd sm mut" style="padding-top:.7rem"><p>Игра хранится только на этом устройстве и работает без интернета.</p><p style="margin-top:.4rem">Составы: Википедия (CC BY-SA 4.0), декабрь 2026 года. Даты рождения, рост, позиции и рабочая нога сверены с Wikidata, Reep и transfermarkt-datasets (CC0). Знак ≈ означает, что точных данных в этих источниках нет. Рейтинги, цены и характеристики придуманы для этой игры и не являются официальными. Игра не связана с EA, FIFA, лигами и клубами. Шрифты Golos Text, Roboto Flex и Sofia Sans: лицензия OFL. 3D-сцены, кубки и форма сделаны для этой игры в Blender; окружение, мебель и текстуры Poly Haven, фигура из Blender Human Base Meshes (всё CC0). Люди и движения в пресс-зале: Microsoft Rocketbox (MIT). 3D показывает three.js (MIT), модели распаковывает Draco (Apache 2.0).</p></div></div></div></div></div>`;
};
ACT.stS = (k, v) => {
  SET[k] = isNaN(+v) ? v : +v;
  if (!SET.snd) SFX.off();
  saveSet();
  render();
};
// ---------- photos ----------
SCR.photos = () => {
  const np = Object.keys(PH).length,
    nc = Object.keys(CR).filter(k => k[0] === 'c').length,
    nl = Object.keys(CR).length - nc;
  return `<div class="scr">${topT('База и картинки', DTAB('p'))}<div class="main"><div class="pan" style="width:14rem"><div class="pd col" style="padding-top:.9rem;gap:.9rem">${[
    [nc, plural(nc, 'эмблема клуба', 'эмблемы клубов', 'эмблем клубов')],
    [nl, plural(nl, 'знак турнира', 'знака турниров', 'знаков турниров')],
    [np, plural(np, 'фото игрока', 'фото игроков', 'фото игроков')],
  ]
    .map(
      ([v, n]) =>
        `<div><b class="huge" style="font-size:1.7rem">${v}</b><br><span class="sm mut2">${n}</span></div>`
    )
    .join(
      ''
    )}${np + nc + nl ? `<button class="b d" data-a="phClr">Удалить все</button>` : ''}</div></div><div class="pan g"><div class="sc pd col" style="padding-top:.9rem;gap:.65rem"><p>Загрузите свои картинки с устройства. Они появятся в таблицах, матчах, на поле, в карточках, а эмблемы ещё и на форме.</p><div class="row wrap"><button class="b w pri" data-a="phMany">Выбрать картинки</button><button class="b" data-a="phZip">Выбрать ZIP</button></div><div id="phr"></div><p><b class="b6">Клубы.</b> Файл называется как клуб: <b class="b6">Arsenal.png</b>, <b class="b6">Реал Мадрид.png</b>. Лучше всего PNG с прозрачным фоном.</p><p><b class="b6">Игроки.</b> Файл называется как игрок: <b class="b6">Erling Haaland.png</b> или <b class="b6">Букайо Сака.jpg</b>. Хватит и фамилии, если она одна такая. Имя игра найдёт и в длинном названии, например <b class="b6">Erling Haaland 2025 (cropped).jpg</b>.</p><p><b class="b6">Все лица сразу.</b> Подходит ZIP с набором лиц для Football Manager: файлы в нём названы номерами, игра знает номера ${(DB.fm || []).filter(x => x).length} игроков. Если архив из нескольких частей, выберите все части вместе.</p><p><b class="b6">Турниры.</b> Например <b class="b6">Premier League.png</b> или <b class="b6">Лига чемпионов.png</b>.</p><p class="mut2 sm">Можно выбрать сразу сотни файлов или несколько архивов ZIP. Если картинка есть в разных размерах, игра возьмёт самую большую. Картинки хранятся только на этом устройстве и никуда не отправляются. По одной их ставят в профиле игрока и в редакторе клуба.</p></div></div></div></div>`;
};
function pickF(m, fn, ac) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = ac || 'image/*';
  i.multiple = !!m;
  i.style.display = 'none';
  document.body.appendChild(i);
  i.onchange = () => {
    const f = [...i.files];
    i.remove();
    f.length && fn(f);
  };
  i.click();
}
const impRun = async fs => {
  const e = () => $('#phr'),
    say = h => {
      const q = e();
      if (q) q.innerHTML = h;
    };
  let R;
  try {
    R = await impFiles(fs, (a, b) =>
      say(`<p class="b6">${b ? `Обрабатываю ${a} из ${b}…` : 'Читаю архив…'}</p>`)
    );
  } catch (x) {
    return say('<p class="bad b6">Не хватило места или памяти. Освободите место и попробуйте ещё раз.</p>');
  }
  if (cur().s === 'photos') render(1);
  const z =
    (R.part.length
      ? '<p class="bad b6">Это только часть архива. Нажмите «Выбрать ZIP» ещё раз и отметьте все части вместе: файл .zip и файл .z01.</p>'
      : '') +
    (R.rar.length
      ? `<p class="bad b6">${R.rar.map(esc).join(', ')}: игра читает только ZIP. Распакуйте этот архив и соберите папку в ZIP.</p>`
      : '');
  say(
    `${z}<p class="b6 good">Добавлено: эмблем ${R.c}, знаков турниров ${R.l}, фото ${R.p}.</p>${R.skip ? `<p class="sm">Пропущено чужих лиц: ${R.skip.toLocaleString('ru')}. Таких номеров нет в базе игры.</p>` : ''}${R.miss.length ? `<p class="sm">Не узнал: ${R.miss.slice(0, 16).map(esc).join(', ')}${R.miss.length > 16 ? ' и ещё ' + (R.miss.length - 16) : ''}. Проверьте названия файлов.</p>` : ''}`
  );
};
ACT.phMany = () => pickF(1, impRun);
ACT.phZip = () => pickF(1, impRun, 'application/zip,.zip,.001,.002,.003,.z01');
ACT.phClr = () =>
  ask(
    'Удалить все картинки?',
    'Вернутся эмблемы и фигуры игры.',
    'Удалить',
    async () => {
      for (const k of Object.keys(PH)) await setPhoto(k, null);
      for (const k of Object.keys(CR)) await setCrest(k, null);
      render();
    },
    'd'
  );
ACT.crOne = i => {
  const c = (G ? G.clubs : edClubs())[+i],
    k = crKey(c);
  const go_ = () =>
    pickF(0, async f => {
      const d = await readPng(f[0]);
      if (d) {
        await setCrest(k, d);
        closeM();
        render(1);
      } else toast('Не удалось прочитать изображение.');
    });
  if (CR[k]) {
    modal(
      `<h2>Эмблема: ${esc(cn(c))}</h2><div class="row"><button class="b p" data-a="crNew">Выбрать другую</button><button class="b d" data-a="crDel">Удалить</button></div>`
    );
  } else go_();
  ACT.crNew = go_;
  ACT.crDel = async () => {
    await setCrest(k, null);
    closeM();
    render(1);
  };
};
// framing of one photo: drag, pinch or slider
function cropUI(file, done) {
  const u = URL.createObjectURL(file),
    im = new Image();
  im.onerror = () => {
    URL.revokeObjectURL(u);
    toast('Не удалось прочитать изображение.');
  };
  im.onload = () => {
    const W = im.width,
      H = im.height,
      m = Math.min(W, H),
      mx = Math.max(2, Math.min(12, m / 90));
    let z = 1,
      cx = W / 2,
      cy = H > W ? m / 2 + (H - m) * 0.18 : H / 2;
    modal(
      `<h2>Кадр для фото</h2><div class="row" style="gap:1rem;align-items:stretch"><canvas id="crp" width="512" height="512" style="width:${TN(11, 17)}rem;height:${TN(11, 17)}rem;touch-action:none;border-radius:.35rem;background:#0A0E15;flex:none"></canvas><div class="col g" style="justify-content:space-between;gap:.7rem;min-width:11rem"><p>Подвиньте фото, чтобы лицо было в центре.</p><label class="col" style="gap:.35rem"><span class="sm mut">Крупнее</span><input type="range" id="crz" min="0" max="100" value="0" style="width:100%"></label><div class="row"><button class="b p pri" data-a="crOk">Готово</button><button class="b" data-a="closeM">Отмена</button></div></div></div>`
    );
    const c = $('#crp'),
      x = c.getContext('2d'),
      zr = $('#crz'),
      draw = () => {
        const s = m / z;
        cx = clamp(cx, s / 2, W - s / 2);
        cy = clamp(cy, s / 2, H - s / 2);
        x.clearRect(0, 0, 512, 512);
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, cx - s / 2, cy - s / 2, s, s, 0, 0, 512, 512);
      },
      T = new Map();
    let d0 = 0,
      z0 = 1;
    const setZ = v => {
      z = clamp(v, 1, mx);
      zr.value = (Math.log(z) / Math.log(mx)) * 100;
      draw();
    };
    c.onpointerdown = e => {
      T.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        c.setPointerCapture(e.pointerId);
      } catch (q) {}
      if (T.size === 2) {
        const [a, b] = [...T.values()];
        d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
        z0 = z;
      }
    };
    c.onpointermove = e => {
      const o = T.get(e.pointerId);
      if (!o) return;
      T.set(e.pointerId, [e.clientX, e.clientY]);
      if (T.size === 2) {
        const [a, b] = [...T.values()],
          q = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d0 > 10) setZ((z0 * q) / d0);
        return;
      }
      const k = m / z / c.getBoundingClientRect().width;
      cx -= (e.clientX - o[0]) * k;
      cy -= (e.clientY - o[1]) * k;
      draw();
    };
    c.onpointerup = c.onpointercancel = e => T.delete(e.pointerId);
    zr.oninput = () => {
      z = Math.pow(mx, zr.value / 100);
      draw();
    };
    draw();
    ACT.crOk = () => {
      const o = document.createElement('canvas');
      o.width = o.height = 256;
      const q = o.getContext('2d');
      q.imageSmoothingQuality = 'high';
      q.drawImage(c, 0, 0, 256, 256);
      URL.revokeObjectURL(u);
      done(o.toDataURL('image/webp', 0.9));
    };
  };
  im.src = u;
}
ACT.phOne = i => {
  const p = P(+i),
    k = pkey(p);
  const go_ = () =>
    pickF(0, f =>
      cropUI(f[0], async d => {
        await setPhoto(k, d);
        closeM();
        render();
      })
    );
  if (PH[k])
    modal(
      `<h2>Фото: ${esc(pn(p))}</h2><div class="row"><button class="b p" data-a="phNew">Выбрать другое</button><button class="b d" data-a="phDel">Удалить фото</button></div>`
    );
  else go_();
  ACT.phNew = go_;
  ACT.phDel = async () => {
    await setPhoto(k, null);
    closeM();
    render();
  };
};
// ---------- editor ----------
let ED = { lg: 'ENG1', c: null };
const edClubs = () =>
  G
    ? G.clubs
    : DB.clubs.map((x, i) => {
        const e = CDB.c[x[0]] || {};
        return {
          i,
          n: e.n || x[0],
          ru: e.ru ?? (e.n ? '' : x[1]),
          ab: e.ab || x[2],
          c1: e.c1 || x[3],
          c2: e.c2 || x[4],
          pat: e.pat || x[5],
          r: e.r || x[6],
          lg: x[7],
          k0: x[0],
        };
      });
const edPl = ci =>
  G
    ? C(ci).sq.map(P)
    : DB.players
        .filter(p => p[0] === ci && !(CDB.p[pk(p)] || {}).del)
        .map(x => {
          const e = CDB.p[pk(x)] || {},
            b = e.b || D(x[4], 1, 1) + x[5];
          return {
            k: pk(x),
            n: e.n || x[1],
            ru: e.n ? '' : x[2],
            nat: e.nat || x[3],
            b,
            pos: (e.pos || x[6]).split(','),
            o: e.o || x[7],
            pt: e.pt || x[8],
            at:
              e.at ||
              x[14] ||
              mkAttrs(
                e.o || x[7],
                (e.pos || x[6]).split(',')[0],
                hash(x[1]),
                Math.floor((D(2026, 7, 1) - b) / 365.25)
              ),
            c: ci,
          };
        });
const edN = c => (SET.cyr && c.ru ? c.ru : c.n);
SCR.edit = () => {
  const cl = edClubs()
      .filter(c => c.lg === ED.lg)
      .sort((a, b) => b.r - a.r),
    s = cl.find(c => c.i === ED.c) || cl[0];
  ED.c = s.i;
  const l = edPl(s.i).sort((a, b) => b.o - a.o);
  return `<div class="scr">${top_('Редактор', `<span class="sm">${G ? 'Меняется текущая карьера и база для новых' : 'Изменения попадут в новые карьеры'}</span>`)}<div class="main"><div class="pan dk" style="width:12rem"><div class="pd" style="padding-top:.5rem"><select data-c="edL">${[...Object.keys(LG).map(k => [k, LG[k].n]), ...Object.entries(POOL)].map(([k, n]) => `<option value="${k}" ${k === ED.lg ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="sc" data-k="e${ED.lg}">${cl.map(c => `<button class="li ${c.i === s.i ? 'on' : ''}" data-a="edC:${c.i}">${badge(c, 's')}<span class="g ell">${esc(edN(c))}</span></button>`).join('')}</div></div><div class="pan g"><div class="ph">${badge(s)}<h2 class="g">${esc(edN(s))}</h2><button class="b" data-a="crOne:${s.i}">Эмблема</button><button class="b" data-a="edCl:${s.i}">Изменить клуб</button></div><div class="sc" data-k="ep${s.i}">${l
    .map(
      (p, i) =>
        `<button class="li" data-a="editP:${G ? p.id : 'x'}:${encodeURIComponent(p.k || '')
          .replace(/'/g, '%27')
          .replace(
            /:/g,
            '%3A'
          )}">${ps(p.pos[0])}<span class="g ell b6">${flag(p.nat)} ${esc(SET.cyr && p.ru ? p.ru : p.n)}</span><span class="sm mut">до ${p.pt}</span>${rt(p.o)}</button>`
    )
    .join('')}</div></div></div></div>`;
};
ACT.edL = k => {
  ED.lg = k;
  ED.c = null;
  render();
};
ACT.edC = i => {
  ED.c = +i;
  render();
};
ACT.edCl = i => {
  const c = edClubs()[+i];
  modal(
    `<h2>Клуб</h2><label class="fl">Название<input type="text" id="ecn" maxlength="26" value="${esc(c.n)}"></label><div class="row"><label class="fl g">Сокращение<input type="text" id="eca" maxlength="3" value="${esc(c.ab)}"></label><label class="fl">Цвет 1<br><input type="color" id="ec1" value="${c.c1}"></label><label class="fl">Цвет 2<br><input type="color" id="ec2" value="${c.c2}"></label></div><div class="row"><button class="b g" data-a="closeM">Отмена</button><button class="b p g" data-a="edClS:${i}">Сохранить клуб</button></div>`
  );
};
ACT.edClS = async i => {
  const c = edClubs()[+i],
    e = {
      n: $('#ecn').value.trim() || c.n,
      ab: ($('#eca').value.trim() || c.ab).toUpperCase(),
      c1: $('#ec1').value,
      c2: $('#ec2').value,
    };
  if (e.n === c.n) delete e.n;
  CDB.c[c.k0] = { ...(CDB.c[c.k0] || {}), ...e };
  if (G) {
    Object.assign(C(+i), e);
    if (e.n) C(+i).ru = '';
    applyTheme();
  }
  closeM();
  render();
  toast('Клуб сохранён');
  await DBX.set('cdb', CDB);
};
let EP = null;
ACT.editP = (id, k) => {
  let p;
  if (G) p = P(+id);
  else {
    const key = decodeURIComponent(k);
    for (const x of DB.players)
      if (pk(x) === key) {
        p = edPl(x[0]).find(q => q.k === key);
        break;
      }
  }
  if (!p) return;
  EP = { p, at: p.at.slice(), pos: p.pos.slice() };
  go('edp');
};
SCR.edp = () => {
  const p = EP.p,
    d = G ? G.d : D(2026, 7, 1),
    gk = EP.pos[0] === 'GK';
  return `<div class="scr">${top_('Игрок: ' + esc(p.n), '<button class="b w" data-a="epS">Сохранить</button>')}<div class="main"><div class="pan g"><div class="sc pd col" style="padding-top:.7rem"><div class="row" style="align-items:flex-end">${face(p, 'm')}<label class="fl g">Имя<input type="text" id="epn" maxlength="30" value="${esc(p.n)}"></label></div><div class="row"><label class="fl g">Страна<select id="epc">${natOpts(p.nat)}</select></label><label class="fl" style="width:5.5rem">Возраст<input type="number" id="epa" min="15" max="45" value="${Math.floor((d - p.b) / 365.25)}"></label></div><div class="row"><label class="fl g">Основная позиция<select data-c="epP">${POS.map(x => `<option value="${x}" ${EP.pos[0] === x ? 'selected' : ''}>${PF[x]}</option>`).join('')}</select></label><label class="fl g">Вторая<select data-c="epP2"><option value="">Нет</option>${POS.filter(
    x => x !== EP.pos[0] && x !== 'GK'
  )
    .map(x => `<option value="${x}" ${EP.pos[1] === x ? 'selected' : ''}>${PF[x]}</option>`)
    .join(
      ''
    )}</select></label></div><label class="fl" style="width:9rem">Потенциал<input type="number" id="ept" min="40" max="97" value="${p.pt}"></label></div></div><div class="pan g"><div class="ph"><h3 class="g">Навыки</h3><span class="sm">Рейтинг</span><b class="rt ${rcol(calcOvr(EP.at, EP.pos[0]))}" id="epo">${calcOvr(EP.at, EP.pos[0])}</b></div><div class="sc pd">${EP.at.map((v, i) => `<div class="at" style="grid-template-columns:5.2rem 1.9rem 1fr"><span>${(gk ? GKN : ATN)[i]}</span><b id="ea${i}">${v}</b><input type="range" min="20" max="98" value="${v}" data-i="epA:${i}"></div>`).join('')}</div></div></div></div>`;
};
ACT.epA = (i, v) => {
  EP.at[+i] = +v;
  $('#ea' + i).textContent = v;
  const o = calcOvr(EP.at, EP.pos[0]),
    e = $('#epo');
  e.textContent = o;
  e.className = 'rt ' + rcol(o);
};
ACT.epP = v => {
  EP.pos = [v, ...EP.pos.slice(1).filter(x => x !== v && v !== 'GK')];
  epKeep();
};
ACT.epP2 = v => {
  EP.pos = v ? [EP.pos[0], v] : [EP.pos[0]];
  epKeep();
};
function epKeep() {
  if (SET.nv) return render();
  const v = ['epn', 'epc', 'epa', 'ept'].map(i => $('#' + i).value);
  render();
  ['epn', 'epc', 'epa', 'ept'].forEach((k, i) => ($('#' + k).value = v[i]));
}
ACT.epS = async () => {
  const p = EP.p,
    d = G ? G.d : D(2026, 7, 1),
    n = $('#epn').value.trim() || p.n,
    nat = SET.nv ? EP.nat : $('#epc').value,
    a = clamp(+(SET.nv ? EP.age : $('#epa').value) || 25, 15, 45),
    o = calcOvr(EP.at, EP.pos[0]),
    pt = clamp(+(SET.nv ? EP.pt : $('#ept').value) || o, o, 97);
  const b = Math.floor((d - p.b) / 365.25) === a ? p.b : d - Math.round((a + 0.3) * 365.25);
  if (p.k)
    CDB.p[p.k] = {
      ...(n !== p.n || (CDB.p[p.k] || {}).n ? { n } : {}),
      nat,
      b,
      pos: EP.pos.join(','),
      o,
      pt,
      at: EP.at.slice(),
    };
  if (G) {
    if (n !== p.n) {
      p.n = n;
      p.ru = '';
    }
    Object.assign(p, { nat, b, pos: EP.pos.slice(), o, of: o, pt, at: EP.at.slice() });
  }
  NAV.pop();
  render();
  toast('Игрок сохранён');
  await DBX.set('cdb', CDB);
};
