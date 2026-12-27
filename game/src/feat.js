'use strict';
// ---------- rating of the day: form, morale, freshness and match practice move it every week ----------
const dynP = p => ({
  f: (p.fm || 0) * 0.7,
  m: ((p.mor ?? 65) - 65) / 28,
  s: -Math.max(0, 92 - fitNow(p)) * 0.16,
  r: ((p.shp ?? 70) - 70) / 35,
});
const dynD = p => {
  const x = dynP(p);
  return Math.round(clamp(x.f + x.m + x.s + x.r, -12, 5));
};
const dyT = p => {
  const d = dynD(p);
  return d ? `<i class="dy ${d > 0 ? 'u' : 'd'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : '';
};
function dynBox(p) {
  const x = dynP(p),
    v = clamp(p.o + dynD(p), 30, 99),
    L = [
      ['Форма', x.f],
      ['Мораль', x.m],
      ['Свежесть', x.s],
      ['Практика', x.r],
    ];
  return `<div class="ph"><h3>Рейтинг сегодня</h3></div><div class="pd"><div class="row" style="gap:.6rem;margin-bottom:.35rem"><b class="huge" style="font-size:1.7rem">${v}</b><span class="sm mut">базовый ${p.o}</span></div>${L.map(([n, d]) => `<div class="row sm"><span class="g">${n}</span><b class="${d > 0.25 ? 'good' : d < -0.25 ? 'bad' : 'mut'}">${Math.abs(d) < 0.05 ? '0' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1).replace('.', ',')}</b></div>`).join('')}</div>`;
}
// growth type of a player: when he develops, peaks and declines
const GRW = [
  ['Ровный рост', 'Развивается спокойно, пик в 25–30 лет', 0, 0, 1],
  ['Ранний взлёт', 'Быстро растёт до 21 года, потом почти замирает', -2, -1, 1],
  ['Поздний расцвет', 'Раскрывается после 23 лет', 2.5, 1, 1],
  ['Рывками', 'То прибавляет сразу много, то стоит на месте', 0, 0, 2],
  ['Долгожитель', 'Держит уровень и после 33 лет', 0, 2.5, 1],
  ['Хрупкий талант', 'Растёт быстро, но рано сдаёт', -1, -2, 1.25],
];
const grw = p => {
  const h = hash((p.k || p.n) + (p.nat || '')) % 100;
  return h < 38 ? 0 : h < 54 ? 1 : h < 69 ? 2 : h < 82 ? 3 : h < 92 ? 4 : 5;
};
// potential is not fixed: strong seasons raise the ceiling, wasted years lower it
function potTick(p) {
  const a = (G.d - p.b) / 365.25;
  if (a > 27.5 || (p.pt <= p.o && a > 25)) return;
  const n = p.s[0],
    r = n ? p.s[6] / n : 0,
    pl = (p.s[8] || 0) / 90 / Math.max(5, seasonPart() * 38);
  if (
    n >= 8 &&
    r >= 7.2 &&
    pl > 0.45 &&
    p.pt < 95 &&
    // the higher the ceiling, the less often it moves
    chance((0.16 + (r - 7.2) * 0.25) * interp([78, 83, 87, 92], [1, 0.36, 0.17, 0.05], p.pt))
  ) {
    p.pt++;
    if (p.c === G.u.club) (G.u.pv = G.u.pv || []).push([p.id, 1]);
  } else if (
    a > 20 &&
    seasonPart() > 0.35 &&
    // a wasted year, or simply a talent that has not opened
    (((n >= 8 && r < 6.45) || pl < 0.1 ? chance(0.13) : 0) ||
      (r < 7 && p.pt > 82 && chance(p.c === G.u.club ? 0.025 : 0.05))) &&
    p.pt > p.o
  ) {
    p.pt--;
    if (p.c === G.u.club) (G.u.pv = G.u.pv || []).push([p.id, -1]);
  }
}
// ---------- managers of other clubs ----------
const MGF = ['4-3-3', '4-2-3-1', '4-4-2', '3-4-2-1', '3-5-2', '4-1-4-1'];
function newMg(c, o) {
  const r = o || { n: rndName(c.dn || 'ENG'), ru: '' };
  return {
    n: r.n,
    ru: r.ru || '',
    s: G.d,
    j: ri(56, 70),
    f: r.f || pick(MGF),
    m: r.m || pick([2, 3, 3, 3, 4]),
  };
}
function mgInit() {
  if (G.mgr) return;
  G.mgr = 1;
  G.mfree = [];
  const ix = {};
  DB.clubs.forEach((x, i) => (ix[x[0]] = i));
  for (const c of G.clubs) {
    if (c.i === G.u.club) continue;
    const z = (DB.mg || [])[ix[c.k0]],
      r = seeded(hash('mg' + c.k0));
    const f = MGF[Math.floor(r() * 6)],
      m = [2, 3, 3, 3, 4][Math.floor(r() * 5)];
    c.mg =
      z && z[0]
        ? { n: z[0], ru: z[1], s: G.d - Math.round(60 + r() * 900), j: Math.round(50 + r() * 25), f, m }
        : newMg(c);
  }
}
const mgN = c => (c.i === G.u.club ? G.u.nm : c.mg ? (SET.cyr && c.mg.ru ? c.mg.ru : c.mg.n) : '');
// favourite scheme is used when the squad fits it
function mgForm(c) {
  const b = bestForm(c),
    f = c.mg && c.mg.f;
  if (!f || f === b) return b;
  const q = x => {
    const l = autoXI(c, x);
    return avg(l.xi.map((id, i) => (id == null ? 40 : eff(P(id), FORM[x][i][0]))));
  };
  return q(f) >= q(b) - 0.8 ? f : b;
}
function mgSack(c, quiet) {
  const m = c.mg;
  if (!m) return;
  G.mfree.unshift({ n: m.n, ru: m.ru, f: m.f, m: m.m, c: c.i });
  if (G.mfree.length > 40) G.mfree.length = 40;
  c.mg = null;
  c.vac = G.d;
  if (!quiet && (c.lg === uc().lg || c.r >= 81))
    msg(
      'Новости',
      `«${cn(c)}» уволил тренера`,
      `${SET.cyr && m.ru ? m.ru : m.n} покидает клуб${G.tb[c.lg] && G.tb[c.lg][c.i] ? `: команда идёт на ${posIn(c.lg, c.i)}-м месте` : ''}. Клуб ищет замену.`
    );
}
function mgHire(c) {
  const L = G.mfree.filter(m => m.c !== c.i);
  let m = null;
  if (L.length && chance(0.62)) {
    m = L[Math.floor(rnd() * Math.min(6, L.length))];
    G.mfree = G.mfree.filter(x => x !== m);
  }
  c.mg = newMg(c, m);
  c.vac = 0;
  c.fm = null;
  for (const id of c.sq) {
    const p = P(id);
    p.mor = clamp((p.mor ?? 60) + 6, 20, 95);
  }
  if (c.lg === uc().lg || c.r >= 81)
    msg('Новости', `${mgN(c)} возглавил «${cn(c)}»`, `Новый тренер предпочитает схему ${c.mg.f}.`);
}
function mgWeek() {
  for (const c of G.clubs) if (c.vac && c.i !== G.u.club && G.d - c.vac > 9 && chance(0.6)) mgHire(c);
}
function mgMonth() {
  for (const k of LGS()) {
    const t = table(k);
    if (!t.length || t[0].p < 6) continue;
    const ex = t.map(x => x.c).sort((a, b) => C(b).r - C(a).r);
    t.forEach((x, i) => {
      const c = C(x.c);
      if (!c.mg) return;
      const d = ex.indexOf(x.c) - i,
        l = (x.fm.match(/L/g) || []).length;
      c.mg.j = clamp(
        c.mg.j + clamp(d, -9, 9) * 1.5 - (l >= 3 ? 5 : 0) + gauss() * 3 + (62 - c.mg.j) * 0.06,
        0,
        100
      );
      if (c.mg.j < 18 && G.d - c.mg.s > 70 && chance(0.55)) mgSack(c);
    });
  }
}
const mgSec = j =>
  j >= 70
    ? ['Прочно', '#45D28A']
    : j >= 45
      ? ['Спокойно', '#C9D2DC']
      : j >= 28
        ? ['Под вопросом', '#F2B53A']
        : ['На грани', '#FF6F5B'];
SCR.mgrs = a => {
  const k = a.id && G.tb[a.id] ? a.id : uc().lg,
    t = table(k);
  return `<div class="scr">${top_('Тренеры', lgSel('mgL', k))}<div class="main"><div class="pan g"><div class="sc" data-k="mg${k}"><table class="t"><tr><th>Место</th><th>Клуб</th><th>Тренер</th><th class="c">Схема</th><th>В клубе</th><th>Доверие</th></tr>${t
    .map((x, i) => {
      const c = C(x.c),
        me = c.i === G.u.club,
        j = me ? G.u.conf : c.mg ? c.mg.j : 0,
        s = mgSec(j);
      return `<tr class="${me ? 'me' : ''}" data-a="go:club:${c.i}"><td class="num">${i + 1}</td><td><span class="row">${badge(c, 's')}<span class="ell">${esc(cn(c))}</span></span></td><td class="b6">${me ? esc(G.u.nm) : c.mg ? esc(mgN(c)) : '<span class="warn">Вакансия</span>'}</td><td class="c">${me ? G.u.tac.f : c.mg ? c.mg.f : ''}</td><td class="sm mut">${me || !c.mg ? '' : 'с ' + yr(c.mg.s)}</td><td>${me || c.mg ? `<span class="row" style="gap:.5rem"><span style="width:4.5rem;display:flex">${bar(j, s[1])}</span><span class="sm" style="color:${s[1]}">${s[0]}</span></span>` : c.r <= G.u.rep + 2 ? `<button class="b n p" data-a="job:${c.i}">Возглавить</button>` : ''}</td></tr>`;
    })
    .join('')}</table></div></div></div></div>`;
};
ACT.mgL = k => rep('mgrs', { id: k });
// ---------- awards ----------
function awSnap() {
  const k = uc().lg;
  G.ms = {
    k,
    c: G.u.club,
    s: JSON.parse(JSON.stringify(G.sc[k] || {})),
    t: Object.fromEntries(Object.entries(G.tb[k] || {}).map(([i, x]) => [i, [x[0], x[6]]])),
  };
}
function awMonth() {
  const k = uc().lg,
    M = G.ms;
  if (M && M.k === k && G.tb[k]) {
    let b = null,
      bv = -9;
    const s = G.sc[k] || {};
    for (const i in s) {
      const p = P(+i);
      if (!p || p.c == null) continue;
      const o = M.s[i] || [0, 0, 0, 0],
        n = s[i][2] - o[2];
      if (n < 2) continue;
      const g = s[i][0] - o[0],
        a = s[i][1] - o[1],
        r = (s[i][3] - o[3]) / n,
        v = (r - 6.5) * 3 * Math.min(1, n / 4) + (g * 0.9 + a * 0.55) * (PG[p.pos[0]] < 2 ? 1.4 : 1);
      if (v > bv) {
        bv = v;
        b = { p: p.id, n: p.n, ru: p.ru, c: p.c, g, a, m: n, r: +r.toFixed(2) };
      }
    }
    let q = null,
      qv = -1;
    for (const i in G.tb[k]) {
      const o = M.t[i] || [0, 0],
        n = G.tb[k][i][0] - o[0];
      if (n < 2) continue;
      const v = (G.tb[k][i][6] - o[1]) / n + n * 0.02 + (80 - C(+i).r) * 0.012;
      if (v > qv) {
        qv = v;
        q = { c: +i, pts: G.tb[k][i][6] - o[1], m: n };
      }
    }
    if (b && q) {
      const d = G.d - 1,
        mn = MONN[mo(d) - 1];
      G.aw = G.aw || [];
      q.n = mgN(C(q.c));
      G.aw.unshift({ d, k, p: b, t: q });
      if (G.aw.length > 30) G.aw.length = 30;
      const mine = b.c === G.u.club,
        me = q.c === G.u.club;
      msg(
        'Награды лиги',
        `Игрок месяца: ${SET.cyr && b.ru ? b.ru : b.n}`,
        `${mn}. «${cn(b.c)}», матчей ${b.m}, голов ${b.g}, передач ${b.a}, средняя оценка ${String(b.r).replace('.', ',')}. Тренер месяца: ${q.n} («${cn(q.c)}», ${q.pts} ${plural(q.pts, 'очко', 'очка', 'очков')} в ${q.m} ${plural(q.m, 'матче', 'матчах', 'матчах')}).`
      );
      if (mine) {
        const p = P(b.p);
        p.mor = clamp(p.mor + 12, 5, 99);
        G.u.fans = clamp(G.u.fans + 2, 0, 100);
      }
      if (me) {
        conf(4);
        G.u.rep = clamp(G.u.rep + 0.5, 30, 99);
        G.u.tm = (G.u.tm || 0) + 1;
        msg(
          'Президент клуба',
          'Вы тренер месяца',
          `Лига признала вас лучшим тренером: ${mn.toLowerCase()} удался. Руководство довольно.`
        );
      }
    }
  }
  awSnap();
}
// best players of a round in the league of the user and in European cups
function towAdd(f, res) {
  if (typeof f.r !== 'number' || !(EUR[f.k] || f.k === uc().lg)) return;
  G.tw = G.tw || {};
  let t = G.tw[f.k];
  if (!t || t.r !== f.r || t.y !== G.y) {
    t = G.tw[f.k] = { r: f.r, y: G.y, l: [] };
  }
  for (let i = 0; i < 2; i++)
    res.xi[i].forEach((id, j) => {
      if (id == null || !P(id)) return;
      const v = res.rat[id];
      if (v >= 6.9) t.l.push([id, v, FORM[res.f[i]][j][0], i ? f.a : f.h]);
    });
  if (t.l.length > 90) t.l = t.l.sort((a, b) => b[1] - a[1]).slice(0, 60);
}
const TOW = [
  ['GK', 0.03, 0.5],
  ['LB', 0.24, 0.12],
  ['CB', 0.2, 0.37],
  ['CB', 0.2, 0.63],
  ['RB', 0.24, 0.88],
  ['CM', 0.5, 0.26],
  ['CM', 0.46, 0.5],
  ['CM', 0.5, 0.74],
  ['LW', 0.76, 0.16],
  ['ST', 0.82, 0.5],
  ['RW', 0.76, 0.84],
];
SCR.tow = a => {
  const ks = Object.keys(G.tw || {}).filter(k =>
      LG[k] ? k === uc().lg : k === 'UCL' || (G.cp[k] && G.cp[k].teams.includes(G.u.club))
    ),
    k = a.id && G.tw && G.tw[a.id] ? a.id : ks.includes(uc().lg) ? uc().lg : ks[0],
    t = k && G.tw[k];
  let b = '<p class="pd" style="padding-top:1rem">Команда тура появится после первого тура.</p>',
    side = '';
  if (t) {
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
      });
    b = `<div class="pit" style="height:100%">${PITS}${TOW.map((s, i) => {
      const x = X[i];
      if (!x) return '';
      const p = P(x[0]),
        y = ppY(s[1]),
        q = PRT + ((1 - PRT) * y) / 100;
      return `<button class="pp" style="left:${(50 + (s[2] - 0.5) * 97 * q).toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${Math.round(y)}" data-a="go:pl:${p.id}"><span class="hd">${badge(C(x[3]), 's').replace('class="bdg', 'style="position:absolute;left:-.55rem;top:-.1rem;z-index:3" class="bdg')}<img class="av ${PH[pkey(p)] ? 'pho' : ''}" alt="" ${bustLazy(p, 's', { c: C(x[3]), w: 92, kw: 260, gk: s[0] === 'GK' })}><i class="ra" style="background:${x[1] >= 8 ? '#1F9D55' : '#2B5D8A'};border-radius:2px;width:auto;padding:0 .2rem"><b>${x[1].toFixed(1).replace('.', ',')}</b></i></span><span class="nm" ${sn(p).length > 9 ? 'style="font-size:.46rem"' : ''}>${esc(sn(p))}</span></button>`;
    }).join('')}</div>`;
    const top = l.slice(0, TN(7, 11));
    side = top
      .map(x => {
        const p = P(x[0]);
        return `<button class="li" data-a="go:pl:${p.id}">${face(p)}<span class="g" style="min-width:0"><b class="b6 ell" style="display:block">${esc(sn(p))}</b><span class="sm mut ell">${esc(cn(x[3]))}</span></span><b class="cd" style="font-size:1rem">${x[1].toFixed(1).replace('.', ',')}</b></button>`;
      })
      .join('');
  }
  return `<div class="scr">${top_('Команда тура', t ? `<div class="chips">${ks.map(x => `<button class="ch ${x === k ? 'on' : ''}" data-a="rp:tow:${x}">${kName(x)}</button>`).join('')}</div>` : '')}<div class="main"><div class="g" style="min-width:0;position:relative">${b}</div><div class="pan" style="width:${TN(15, 18)}rem;flex:none"><div class="ph"><h3>${t ? kName(k) + ', ' + (t.r + 1) + ' тур' : 'Лучшие'}</h3></div><div class="sc" data-k="tw">${side}</div></div></div></div>`;
};
SCR.awards = () => {
  const L = G.aw || [];
  return `<div class="scr">${topT('Награды', [
    ['По месяцам', 'rp:awards', 1],
    ['Команда тура', 'rp:tow', 0],
  ])}<div class="main"><div class="pan g"><div class="sc" data-k="aw">${L.map(x => `<div class="li" style="gap:1rem"><b class="wd" style="width:6.5rem;font-size:.8rem">${MONN[mo(x.d) - 1]}<br><span class="sm mut" style="font-weight:400">${yr(x.d)}</span></b><button class="row g" style="min-width:0" ${P(x.p.p) ? `data-a="go:pl:${x.p.p}"` : ''}>${P(x.p.p) ? face(P(x.p.p)) : ''}<span style="min-width:0;text-align:left"><span class="sm mut">Игрок месяца</span><br><b class="b6">${esc(SET.cyr && x.p.ru ? x.p.ru : x.p.n)}</b><br><span class="sm mut">${esc(cn(x.p.c))}: ${x.p.g}+${x.p.a}, ${String(x.p.r).replace('.', ',')}</span></span></button><span class="row g" style="min-width:0">${badge(C(x.t.c), '')}<span style="min-width:0"><span class="sm mut">Тренер месяца</span><br><b class="b6">${esc(x.t.n)}</b><br><span class="sm mut">${esc(cn(x.t.c))}, ${x.t.pts} ${plural(x.t.pts, 'очко', 'очка', 'очков')}</span></span></span></div>`).join('') || '<p class="pd" style="padding-top:.9rem">Первые награды лига вручит в конце месяца.</p>'}</div></div></div></div>`;
};
// ---------- unexpected events ----------
const evM = (d, f) =>
    uc()
      .sq.map(P)
      .filter(f || (() => 1))
      .forEach(p => (p.mor = clamp(p.mor + d, 5, 99))),
  evB = v => {
    const c = uc();
    c.tb += v;
    fin(v > 0 ? 'spon' : 'sign', v);
  },
  evF = d => (G.u.fans = clamp(G.u.fans + d, 0, 100)),
  evK = () => {
    const r = uc().r;
    return (Math.round(interp([60, 70, 78, 85, 90], [0.15, 0.5, 2, 6, 10], r) * 10) / 10) * 1e6;
  },
  evA = f =>
    uc()
      .sq.map(P)
      .filter(p => !p.loan && !inj(p) && (!f || f(p)));
const EVT = {
  virus: {
    f: 'Врач команды',
    t: 'Вирус в раздевалке',
    g: () => ({
      l: shuffle(evA())
        .slice(0, 4)
        .map(p => p.id),
    }),
    x: a => `Температура сразу у четверых: ${a.l.map(i => sn(P(i))).join(', ')}. Как поступим?`,
    o: [
      [
        'Отправить больных домой',
        a => {
          a.l.forEach(i => {
            const p = P(i);
            if (p) p.inj = { n: 'вирус', u: G.d + ri(4, 8) };
          });
          return 'Больные дома, остальные здоровы. Через неделю все вернутся.';
        },
      ],
      [
        'Пусть тренируются отдельно',
        a => {
          a.l.forEach(i => P(i) && setFit(P(i), fitNow(P(i)) - 22));
          if (chance(0.45)) {
            shuffle(evA())
              .slice(0, 3)
              .forEach(p => (p.inj = { n: 'вирус', u: G.d + ri(4, 8) }));
            return 'Вирус пошёл дальше: слегли ещё трое.';
          }
          return 'Обошлось. Игроки ослаблены, но в строю.';
        },
      ],
      [
        'Отменить тренировки на три дня',
        a => {
          evA().forEach(p => (p.shp = clamp(p.shp - 9, 0, 100)));
          a.l.forEach(i => {
            const p = P(i);
            if (p) p.inj = { n: 'вирус', u: G.d + 4 };
          });
          return 'Команда отдохнула, но потеряла игровой тонус.';
        },
      ],
    ],
  },
  clash: {
    f: 'Помощник тренера',
    t: 'Драка на тренировке',
    c: () => evA(p => rankIn(p) < 16).length > 4,
    g: () => {
      const l = shuffle(evA(p => rankIn(p) < 16));
      return { l: [l[0].id, l[1].id] };
    },
    x: a =>
      `${pn(P(a.l[0]))} и ${pn(P(a.l[1]))} сцепились после жёсткого подката. Команда ждёт вашей реакции.`,
    o: [
      [
        'Оштрафовать обоих',
        a => {
          a.l.forEach(i => P(i) && (P(i).mor = clamp(P(i).mor - 9, 5, 99)));
          evM(2);
          return 'Оба недовольны, зато раздевалка увидела порядок.';
        },
      ],
      [
        'Собрать их у себя и помирить',
        a => {
          if (chance(0.68)) {
            a.l.forEach(i => P(i) && (P(i).mor = clamp(P(i).mor + 4, 5, 99)));
            return 'Пожали руки и вышли с улыбкой.';
          }
          evM(-3);
          return 'Разговор не помог, напряжение осталось.';
        },
      ],
      [
        'Не вмешиваться',
        () => {
          evM(-4);
          return 'Команда решила, что вам всё равно.';
        },
      ],
    ],
  },
  sponsor: {
    f: 'Коммерческий директор',
    t: 'Спонсор зовёт в турне',
    c: () => mo(G.d) !== 6 && mo(G.d) !== 7,
    x: () => `Партнёр платит ${money(evK() * 1.6)} за выставочный матч на другом континенте. Перелёт долгий.`,
    o: [
      [
        'Летим всей командой',
        () => {
          evB(evK() * 1.6);
          evA().forEach(p => setFit(p, fitNow(p) - 20));
          return 'Деньги в бюджете, игроки вернулись уставшими.';
        },
      ],
      [
        'Отправить резерв и академию',
        () => {
          evB(evK() * 0.6);
          return 'Спонсор недоволен составом и заплатил меньше.';
        },
      ],
      [
        'Отказаться',
        () => {
          conf(-3);
          return 'Коммерческий отдел расстроен, команда отдыхает.';
        },
      ],
    ],
  },
  invest: {
    f: 'Президент клуба',
    t: 'Новый инвестор',
    c: () => G.u.conf > 45,
    x: () => `Инвестор готов добавить ${money(evK() * 4)} в трансферный бюджет, но ждёт быстрых результатов.`,
    o: [
      [
        'Принять деньги',
        () => {
          evB(evK() * 4);
          G.u.conf = clamp(G.u.conf - 12, 0, 100);
          return 'Бюджет вырос. Терпения у руководства стало меньше.';
        },
      ],
      [
        'Взять половину',
        () => {
          evB(evK() * 2);
          G.u.conf = clamp(G.u.conf - 5, 0, 100);
          return 'Разумный компромисс: деньги есть, давления немного.';
        },
      ],
      [
        'Развиваться своими силами',
        () => {
          conf(4);
          evF(4);
          return 'Болельщики оценили верность клубу.';
        },
      ],
    ],
  },
  crisis: {
    f: 'Финансовый директор',
    t: 'Дыра в бюджете',
    c: () => uc().tb > evK() * 2,
    x: () => `Не пришёл платёж за телеправа. Нужно закрыть ${money(evK() * 3)}.`,
    o: [
      [
        'Взять из трансферного бюджета',
        () => {
          evB(-evK() * 3);
          conf(3);
          return 'Долг закрыт. Покупать придётся осторожнее.';
        },
      ],
      [
        'Урезать премии игрокам',
        () => {
          evM(-10);
          return 'Деньги нашли, но в раздевалке ропот.';
        },
      ],
      [
        'Занять под будущие билеты',
        () => {
          evB(-evK() * 1.2);
          evF(-5);
          G.due = G.due || [];
          G.due.push({ d: D(G.y + 1, 7, 1), v: evK() * 2.4, n: 'Кредит клуба' });
          return 'Часть заплатили сразу, остальное отдадим 1 июля с процентами.';
        },
      ],
    ],
  },
  audit: {
    f: 'Лига',
    t: 'Проверка финансов',
    c: () => uc().tb < 0 || wageBill(uc()) > wageCap() * 1.03,
    x: () => 'Лига нашла нарушения в отчётности: расходы выше разрешённых.',
    o: [
      [
        'Заплатить штраф',
        () => {
          evB(-evK() * 2.5);
          return 'Штраф уплачен, дело закрыто.';
        },
      ],
      [
        'Спорить до конца',
        () => {
          const t = G.tb[uc().lg][G.u.club];
          if (chance(0.5) && t[0] > 0) {
            t[6] -= 4;
            conf(-6);
            evF(3);
            return 'Апелляцию отклонили: с команды сняли 4 очка.';
          }
          evF(5);
          return 'Юристы доказали правоту клуба. Наказания не будет.';
        },
      ],
      [
        'Признать вину и сократить расходы',
        () => {
          evB(-evK());
          const c = uc();
          c.wb = Math.round(wageBill(c) * 1.01);
          return 'Штраф меньше, но лимит зарплат урезан.';
        },
      ],
    ],
  },
  kid: {
    f: 'Болельщики',
    t: 'Дайте шанс парню',
    c: () => evA(p => ageOf(p, G.d) <= 20 && rankIn(p) > 13).length > 0,
    g: () => ({ p: evA(p => ageOf(p, G.d) <= 20 && rankIn(p) > 13).sort((a, b) => b.pt - a.pt)[0].id }),
    x: a => `Трибуны скандируют имя: ${pn(P(a.p))}. Все хотят видеть его на поле.`,
    o: [
      [
        'Пообещать ему ближайший матч',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor + 18, 5, 99);
          p.pr = G.d + 25;
          evF(5);
          return 'Он сияет. Не забудьте выпустить его в течение трёх недель.';
        },
      ],
      [
        'Всему своё время',
        a => {
          evF(-3);
          const p = P(a.p);
          p.mor = clamp(p.mor - 3, 5, 99);
          return 'Болельщики поворчали и успокоились.';
        },
      ],
      [
        'Поставить отдельные занятия',
        a => {
          const p = P(a.p);
          p.of = Math.min(p.pt, p.of + 0.8);
          p.mor = clamp(p.mor + 6, 5, 99);
          return 'Он прибавляет с каждой неделей.';
        },
      ],
    ],
  },
  late: {
    f: 'Помощник тренера',
    t: 'Опоздание на сбор',
    c: () => evA(p => rankIn(p) < 9).length > 1,
    g: () => ({ p: pick(evA(p => rankIn(p) < 9)).id }),
    x: a => `${pn(P(a.p))} опоздал на предматчевый сбор на час. Это видела вся команда.`,
    o: [
      [
        'Штраф и скамейка',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor - 14, 5, 99);
          evM(3, q => q !== p);
          return 'Он зол, но остальные вас поддержали.';
        },
      ],
      [
        'Штраф без огласки',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor - 5, 5, 99);
          return 'Вопрос закрыт тихо.';
        },
      ],
      [
        'Простить: с кем не бывает',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor + 5, 5, 99);
          evM(-4, q => q !== p);
          return 'Он благодарен, другие считают это несправедливым.';
        },
      ],
    ],
  },
  legend: {
    f: 'Президент клуба',
    t: 'Легенда клуба хочет помочь',
    x: () => `Бывший капитан готов поработать с командой. Просит ${money(evK() * 0.4)} в год.`,
    o: [
      [
        'Взять в штаб',
        () => {
          evB(-evK() * 0.4);
          evM(8);
          evF(6);
          return 'Раздевалка в восторге: рядом живая легенда.';
        },
      ],
      [
        'Поручить ему академию',
        () => {
          evB(-evK() * 0.4);
          G.u.acad.forEach(y => {
            y.pt = Math.min(95, y.pt + ri(0, 2));
          });
          evF(3);
          return 'Молодые игроки получили лучшего наставника.';
        },
      ],
      [
        'Вежливо отказать',
        () => {
          evF(-6);
          return 'Болельщики не поняли отказа.';
        },
      ],
    ],
  },
  pitch: {
    f: 'Администратор стадиона',
    t: 'Испорчен газон',
    c: () => mo(G.d) >= 10 || mo(G.d) <= 3,
    x: () => 'После концерта и дождей поле в ужасном состоянии. На нём легко получить травму.',
    o: [
      [
        'Заменить газон',
        () => {
          evB(-evK() * 0.8);
          evF(2);
          return 'Новое поле готово к следующей игре.';
        },
      ],
      [
        'Подлатать',
        () => {
          if (chance(0.5)) {
            const p = pick(evA());
            if (p) {
              p.inj = { n: 'повреждение голеностопа', u: G.d + ri(12, 25) };
              return `${pn(p)} подвернул ногу на кочке и выбыл.`;
            }
          }
          return 'Поле выдержало.';
        },
      ],
      [
        'Тренироваться в зале',
        () => {
          evA().forEach(p => (p.shp = clamp(p.shp - 6, 0, 100)));
          return 'Травм нет, но игроки немного потеряли тонус.';
        },
      ],
    ],
  },
  leak: {
    f: 'Пресс-служба',
    t: 'Кто-то сливает состав',
    x: () => 'Газеты второй раз узнали состав за день до матча. Соперник был готов.',
    o: [
      [
        'Провести расследование',
        () => {
          if (chance(0.55)) {
            evM(3);
            return 'Источник нашли среди персонала. Команда вздохнула спокойно.';
          }
          evM(-5);
          return 'Никого не нашли, а игроки обиделись на подозрения.';
        },
      ],
      [
        'Объявлять состав только в день игры',
        () => {
          conf(2);
          return 'Утечки прекратились.';
        },
      ],
      [
        'Дать газетам ложный состав',
        () => {
          evF(4);
          return chance(0.7)
            ? 'Журналисты напечатали выдумку. Трибуны в восторге.'
            : 'Все поняли шутку, но утечки продолжаются.';
        },
      ],
    ],
  },
  protest: {
    f: 'Болельщики',
    t: 'Фанаты недовольны',
    c: () => G.u.fans < 42,
    x: () => 'Перед базой собрались сотни человек с плакатами. Они хотят поговорить.',
    o: [
      [
        'Выйти к ним',
        () => {
          evF(chance(0.75) ? 12 : -2);
          return 'Разговор вышел честным. Люди это запомнят.';
        },
      ],
      [
        'Открытая тренировка с автографами',
        () => {
          evF(8);
          evA().forEach(p => setFit(p, fitNow(p) - 6));
          return 'Дети счастливы, взрослые остыли.';
        },
      ],
      [
        'Вызвать охрану',
        () => {
          evF(-10);
          conf(2);
          return 'Площадь очистили. Отношения стали хуже.';
        },
      ],
    ],
  },
  social: {
    f: 'Пресс-служба',
    t: 'Травля в соцсетях',
    c: () => evA(p => ageOf(p, G.d) <= 23 && p.s[0] > 3).length > 0,
    g: () => ({ p: pick(evA(p => ageOf(p, G.d) <= 23 && p.s[0] > 3)).id }),
    x: a => `После неудачной игры на страницу игрока ${pn(P(a.p))} обрушились оскорбления. Он подавлен.`,
    o: [
      [
        'Публично заступиться',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor + 14, 5, 99);
          evM(2);
          evF(-1);
          return 'Он почувствовал поддержку, команда сплотилась.';
        },
      ],
      [
        'Дать несколько дней отдыха',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor + 8, 5, 99);
          p.shp = clamp(p.shp - 12, 0, 100);
          return 'Он вернулся другим человеком.';
        },
      ],
      [
        'Посоветовать не читать',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor - 6, 5, 99);
          return 'Легко сказать. Ему по-прежнему тяжело.';
        },
      ],
    ],
  },
  base: {
    f: 'Президент клуба',
    t: 'Новая тренировочная база',
    c: () => uc().tb > evK() * 8 && (G.u.evs || 0) < 3,
    x: () =>
      `Можно построить современный центр за ${money(evK() * 6)}. Игроки будут быстрее восстанавливаться и расти.`,
    o: [
      [
        'Построить',
        () => {
          evB(-evK() * 6);
          G.u.evs = (G.u.evs || 0) + 1;
          conf(4);
          return 'База готова. Прибавка к восстановлению и росту игроков останется навсегда.';
        },
      ],
      ['Отложить', () => 'Проект вернули в папку до лучших времён.'],
    ],
  },
  agent: {
    f: 'Агент игрока',
    t: 'Агент требует надбавку',
    c: () => evA(p => p.o >= uc().r + 1 && p.s[0] > 4 && p.ctr - G.d > 400).length > 0,
    g: () => ({ p: pick(evA(p => p.o >= uc().r + 1 && p.s[0] > 4 && p.ctr - G.d > 400)).id }),
    x: a => `${pn(P(a.p))} играет лучше своего контракта, считает агент. Просит поднять зарплату на 20%.`,
    o: [
      [
        'Повысить',
        a => {
          const p = P(a.p);
          p.w = Math.round((p.w * 1.2) / 500) * 500;
          p.mor = clamp(p.mor + 15, 5, 99);
          return 'Игрок доволен и настроен на новые победы.';
        },
      ],
      [
        'Предложить бонус',
        a => {
          const p = P(a.p);
          evB(-p.w * 8);
          p.mor = clamp(p.mor + 7, 5, 99);
          return 'Разовая премия всех устроила.';
        },
      ],
      [
        'Контракт есть контракт',
        a => {
          const p = P(a.p);
          p.mor = clamp(p.mor - 13, 5, 99);
          return 'Агент обещал запомнить этот разговор.';
        },
      ],
    ],
  },
};
function evDay() {
  const u = G.u;
  if (SET.ev === 0 || u.sacked) return;
  if (!u.evd) {
    u.evd = G.d + ri(14, 30);
    return;
  }
  if (G.d < u.evd || userFx()) return;
  u.evd = G.d + ri(26, 48);
  const L = Object.keys(EVT).filter(k => !(u.evl || []).includes(k) && (!EVT[k].c || EVT[k].c()));
  if (!L.length) {
    u.evl = [];
    return;
  }
  const k = k_ => k_,
    id = pick(L),
    e = EVT[id],
    a = { t: 'ev', k: id, ...(e.g ? e.g() : {}) };
  u.evl = [id, ...(u.evl || [])].slice(0, 18);
  msg(e.f, e.t, e.x(a), a);
}
ACT.evA = (m, i) => {
  const s = G.inbox.find(x => x.id === +m);
  if (!s || s.a.dn) return;
  const l = (s.a.l || []).concat(s.a.p != null ? [s.a.p] : []);
  s.a.dn = l.some(i => !P(i) || P(i).c !== G.u.club) ? 'Игрока уже нет в команде.' : EVT[s.a.k].o[+i][1](s.a);
  s.r = 1;
  render(1);
};
// ---------- deadline day ----------
const isDL = d => ((mo(d) === 9 && dm(d) === 1) || (mo(d) === 2 && dm(d) === 2)) && G.wc !== d;
function dlOpen() {
  if (G.dl && G.dl.d === G.d) return;
  const l = shuffle(
    G.pl.filter(
      p =>
        p &&
        p.c != null &&
        p.c !== G.u.club &&
        !p.loan &&
        p.o >= uc().r - 3 &&
        p.o <= uc().r + 4 &&
        rankIn(p) > 7 &&
        !(p.jd && G.d - p.jd < 120)
    )
  ).slice(0, 6);
  l.forEach(p => (p.tl = 1));
  G.dl = { d: G.d, h: 10, log: [], hot: l.map(p => p.id) };
}
function dlHour(n) {
  const x = G.dl;
  for (let i = 0; i < n && x.h < 23; i++) {
    x.h++;
    const t0 = G.tlog[0];
    aiMarket(3);
    const nw = [];
    for (const t of G.tlog) {
      if (t === t0) break;
      nw.push(t);
    }
    for (const t of nw.reverse()) x.log.unshift({ h: x.h, m: ri(0, 59), t });
    if (chance(0.34)) aiOffers(1);
  }
  if (x.log.length > 60) x.log.length = 60;
  if (x.h >= 23) {
    G.wc = G.d;
    G.offers = [];
    msg(
      'Спортивный директор',
      'Окно закрыто',
      `Последний день принёс ${x.log.length} ${plural(x.log.length, 'переход', 'перехода', 'переходов')}.`
    );
  }
}
SCR.dl = () => {
  dlOpen();
  const x = G.dl,
    end = G.wc === G.d;
  return `<div class="scr">${top_('Последний день окна', `<span class="sm">Бюджет ${money(uc().tb)}</span>`)}<div class="main"><div class="pan dk" style="width:${TN(14, 17)}rem"><div class="pd col" style="padding-top:.8rem;gap:.7rem;align-items:center"><b class="wd dlc ${x.h >= 20 ? 'hot' : ''}">${end ? '23:00' : x.h + ':00'}</b><span class="sm mut">${end ? 'Окно закрыто' : `До закрытия ${23 - x.h} ${plural(23 - x.h, 'час', 'часа', 'часов')}`}</span>${end ? '<button class="b w pri f" data-a="back">Готово</button>' : `<button class="b w pri f" data-a="dlN:1">Следующий час</button><button class="b f" data-a="dlN:3">Вперёд на 3 часа</button><button class="b f" data-a="go:search">Поиск игроков</button><button class="b f" data-a="go:offers">Предложения ${G.offers.length ? `<span class="dot">${G.offers.length}</span>` : ''}</button>`}</div></div>
 <div class="pan g"><div class="ph"><h3>Горячие сделки</h3></div><div class="sc" data-k="dlh">${x.log.map(({ h, m, t }) => `<div class="li" style="min-height:2.3rem"><b class="num mut" style="width:2.8rem">${h - 1}:${String(m).padStart(2, '0')}</b>${t.f != null ? badge(C(t.f), 's') : ''}<span class="mut">›</span>${badge(C(t.t), 's')}<span class="g ell b6">${esc(SET.cyr && t.ru ? t.ru : t.n)}</span>${rt(t.o)}<b class="sm" style="min-width:4rem;text-align:right">${t.l ? 'аренда' : t.fee ? money(t.fee) : 'бесплатно'}</b></div>`).join('') || '<p class="pd" style="padding-top:.7rem">Телефоны пока молчат. Нажмите «Следующий час».</p>'}</div></div>
 <div class="pan" style="width:${TN(17, 20)}rem"><div class="ph"><h3>Можно купить дешевле</h3></div><div class="sc" data-k="dlb">${
   x.hot
     .map(P)
     .filter(p => p && p.c != null && p.c !== G.u.club)
     .map(
       p =>
         `<button class="li" data-a="go:pl:${p.id}">${face(p)}<span class="g" style="min-width:0"><b class="b6 ell" style="display:block">${esc(sn(p))}</b><span class="sm mut">${PN[p.pos[0]]}, ${ageOf(p, G.d)}, ${money(askOf(p, G.u.club))}</span></span>${rt(p.o)}</button>`
     )
     .join('') || '<p class="pd sm mut">Все варианты разобрали.</p>'
 }</div></div></div></div>`;
};
ACT.dlN = n => {
  dlHour(+n);
  render(1);
  if (G.wc === G.d) saveGame();
};
// ---------- sporting director closes a deal for you ----------
ACT.dgBuy = i => {
  const p = P(+i),
    l = (G.dg = G.dg || []);
  if (l.length >= 3) return toast('Директор уже ведёт три сделки.');
  if (l.some(x => x.p === p.id)) return toast('Он уже занимается этим игроком.');
  const a = Math.round(askOf(p, G.u.club) / 1e5) * 1e5;
  ask(
    'Поручить директору?',
    `Он сам договорится с клубом и игроком. Ожидаемая цена от ${money(a)} до ${dot(money(a * 1.12))} Ответ через 1–3 дня.`,
    'Поручить',
    () => {
      l.push({ p: p.id, d: G.d + ri(1, 3) });
      if (cur().s === 'neg') NAV.pop();
      render();
      toast('Директор начал переговоры');
    }
  );
};
function dgDay() {
  const l = G.dg;
  if (!l || !l.length) return;
  for (const x of l.slice()) {
    if (x.d > G.d) continue;
    G.dg = G.dg.filter(q => q !== x);
    const p = P(x.p),
      no = t => msg('Спортивный директор', p ? `${pn(p)}: сделка сорвалась` : 'Сделка сорвалась', t);
    if (!p || p.c == null || p.c === G.u.club || p.loan) {
      no('Ситуация изменилась, игрок больше не доступен.');
      continue;
    }
    if (!winOpen(G.d)) {
      no('Не успели до закрытия окна.');
      continue;
    }
    if (uc().sq.length >= 38) {
      no('В составе нет свободных мест.');
      continue;
    }
    const s = C(p.c),
      ak = askOf(p, G.u.club);
    if (rankIn(p) < 3 && uc().r < s.r - 3 && !p.tl) {
      no(`«${cn(s)}» не отпускает лидера.`);
      continue;
    }
    if (interest(p, G.u.club) < 24) {
      no('Игрок не хочет переходить в наш клуб.');
      continue;
    }
    const fee = Math.round((ak * rf(0.98, 1.12)) / 1e5) * 1e5,
      w = wantOf(p);
    if (fee + w.b > uc().tb) {
      no(`Клуб просит ${money(fee)}, в бюджете столько нет.`);
      continue;
    }
    if (wageBill(uc()) + w.w > wageCap() * 1.02) {
      no(`Игрок хочет ${money(w.w)} в неделю: это выше лимита зарплат.`);
      continue;
    }
    finishBuy({ p: p.id, deal: { fee } }, { w: w.w, y: w.y, role: w.role, b: w.b });
  }
}
// money that has to be paid later: instalments and loans
function dueDay() {
  const l = G.due;
  if (!l || !l.length) return;
  for (const x of l.slice())
    if (x.d <= G.d) {
      G.due = G.due.filter(q => q !== x);
      uc().tb -= x.v;
      fin('buy', -x.v);
      msg('Финансовый директор', 'Плановый платёж', `${x.n}: ${money(x.v)} списано из бюджета.`);
    }
}
// ---------- records ----------
function recUser(f, res, gd) {
  const r = (G.u.rc = G.u.rc || { w: 0, u: 0, cw: 0, cu: 0 });
  if (gd > 0) {
    r.cw++;
    r.cu++;
  } else {
    r.cw = 0;
    if (gd === 0) r.cu++;
    else r.cu = 0;
  }
  r.w = Math.max(r.w, r.cw);
  r.u = Math.max(r.u, r.cu);
  const o = f.h === G.u.club ? f.a : f.h,
    s = f.h === G.u.club ? res.s : [res.s[1], res.s[0]],
    z = { s: s.join(':'), o, y: G.y, g: Math.abs(gd) };
  if (gd > 0 && (!r.bw || z.g > r.bw.g)) r.bw = z;
  if (gd < 0 && (!r.bl || z.g > r.bl.g)) r.bl = z;
}
const recH = () => {
  const r = G.u.rc;
  if (!r) return '';
  const z = x => (x ? `${x.s}, «${esc(cn(x.o))}»` : '–');
  return `<h3 style="margin-top:.5rem">Рекорды</h3><div class="sm col" style="gap:.2rem"><div class="row"><span class="g mut">Побед подряд</span><b>${r.w}</b></div><div class="row"><span class="g mut">Матчей без поражений</span><b>${r.u}</b></div><div class="row"><span class="g mut">Крупная победа</span><b class="b6">${z(r.bw)}</b></div><div class="row"><span class="g mut">Крупное поражение</span><b class="b6">${z(r.bl)}</b></div><div class="row"><span class="g mut">Тренер месяца</span><b>${G.u.tm || 0}</b></div></div>`;
};
// ---------- stadium of a final ----------
const VEN = {
  UCL: { 2026: 'Метрополитано, Мадрид', 2027: 'Альянц Арена, Мюнхен' },
  UEL: { 2026: 'Вальдштадион, Франкфурт' },
  UECL: { 2026: 'Бешикташ Парк, Стамбул' },
  CUP_ENG: 'Уэмбли, Лондон',
  LC_ENG: 'Уэмбли, Лондон',
  CUP_ESP: 'Ла Картуха, Севилья',
  CUP_ITA: 'Стадио Олимпико, Рим',
  CUP_GER: 'Олимпийский стадион, Берлин',
  CUP_FRA: 'Стад де Франс, Сен-Дени',
  CUP_NED: 'Де Кёйп, Роттердам',
  CUP_POR: 'Жамор, Лиссабон',
  CUP_BEL: 'Стадион Короля Бодуэна, Брюссель',
  CUP_KSA: 'Кинг Фахд, Эр-Рияд',
};
function venue(f) {
  if (!f.n) return C(f.h).st || '';
  const v = VEN[f.k];
  if (typeof v === 'string') return v;
  if (v && v[G.y]) return v[G.y];
  const cc = f.k.includes('_') ? f.k.split('_')[1] : null,
    l = G.clubs
      .filter(
        c =>
          c.st &&
          c.i !== f.h &&
          c.i !== f.a &&
          (cc
            ? cc3(c.lg) === cc
            : EUR[f.k] && ((EPL[c.lg] && (f.k === 'ACL' ? 0 : 1)) || (f.k === 'ACL' && c.lg === 'KSA1')))
      )
      .sort((a, b) => b.cap - a.cap)
      .slice(0, cc ? 3 : f.k === 'UCL' ? 9 : 16);
  if (!l.length) return 'Нейтральный стадион';
  return l[hash(f.k + G.y) % l.length].st;
}
