'use strict';
// ---------- the new look: before, during and after a match, summary of the season, the last day of the window ----------
Object.assign(USS, { pre: 'comp', intro: 'comp', post: 'comp', cer: 'comp', dl: 'tr', sum: 'club' });
for (const s of ['intro', 'press', 'cer', 'kab']) UN.add(s);
const uR1c = v => (+v).toFixed(1).replace('.', ',');
// two numbers against each other and what share belongs to the first one
const uCmp = (n, a, b, f = v => v) =>
  `<div class="u-cmp"><b>${f(a)}</b><span>${n}</span><b>${f(b)}</b><i><u style="transform:scaleX(${(+a + +b ? +a / (+a + +b) : 0.5).toFixed(3)})"></u></i></div>`;
const uForm = s =>
  `<span class="u-f5">${[...(s || '')].map(c => `<i class="${{ W: 'up', D: 'm', L: 'bad' }[c]}">${{ W: 'В', D: 'Н', L: 'П' }[c]}</i>`).join('')}</span>`;

// ---------- before the match: two leaders face to face ----------
const uPreS = f => {
  const cl = [C(f.h), C(f.a)],
    k = kits(cl[0], cl[1]);
  return [0, 1].map(i => {
    const p = tacOf(i ? f.a : f.h)
      .xi.filter(x => x != null)
      .map(P)
      .filter(p => p.pos[0] !== 'GK')
      .sort((a, b) => b.o - a.o)[0];
    return p && { ...p, id: `m${p.id}`, kt: k[i] };
  });
};
uReg(
  'pre',
  () => {
    const f = userFx();
    if (!f) {
      NAV = [{ s: 'hub', a: { t: 'main' } }];
      return SCR.hub({ t: 'main' });
    }
    fixTac();
    const T = [tacOf(f.h), tacOf(f.a)],
      cl = [C(f.h), C(f.a)],
      S = T.map(t => strength(t.f, t.xi)),
      w = wxOf(f),
      l1 = f.l1 != null ? G.fx[f.l1] : null,
      st = uPreS(f),
      W = TN(14.2, 15.6),
      side = i => {
        const t = G.tb[f.k]?.[cl[i].i] || G.tb[cl[i].lg]?.[cl[i].i],
          lk = G.tb[f.k]?.[cl[i].i] ? f.k : cl[i].lg,
          p = st[i];
        return `<div class="u-ps2 ${i ? 'r' : ''}"><b class="wd" style="${uFit(cn(cl[i]), W, TN(1.1, 1.5))}">${esc(cn(cl[i]))}</b><p>${t && t[0] ? `${posIn(lk, cl[i].i)}-е место ${uForm(t[7])}` : LG[cl[i].lg] ? LG[cl[i].lg].n : ''}</p><p class="m">${p ? `Лидер: ${esc(sn(p))}, ${p.o}` : ''}</p></div>`;
      },
      c3 = (n, k) => uCmp(n, S[0][k], S[1][k], Math.round);
    return uPage({
      t: kName(f.k),
      k: 'pre',
      pic: compPic(f.k) || undefined,
      cls: 'u-pre',
      r: `<span class="u-n">${[rName(f), venue(f), `${WXN[w.w].toLowerCase()}, ${w.c > 0 ? '+' : ''}${w.c}°`, l1 && `первый матч ${l1.s[1]}:${l1.s[0]}`].filter(Boolean).map(esc).join(', ')}</span>`,
      back: '<div class="u-hr l" id="uHl"></div><div class="u-hr r" id="uHr"></div>',
      b: `${side(0)}<div class="u-pcn"><div class="u-pvs">${badge(cl[0])}<span class="u-pvt">${tro(f.k === 'FR' ? uc().lg : f.k, '', 'data-flat="1"')}</span>${badge(cl[1])}</div>${c3('Атака', 'a')}${c3('Центр', 'm')}${c3('Оборона', 'd')}<p class="u-pfm m"><span>${T[0].f}</span><span>Схема</span><span>${T[1].f}</span></p>${TN('', fmSel(f))}<div class="mo-g"><button class="u-bt w pri" data-a="play">Начать матч</button><button class="u-bt" data-a="moP">${TN('Моменты', 'Только моменты')}</button></div></div>${side(1)}`,
      foot: [
        ['B', 'Назад', 'back'],
        ['X', 'Тактика', 'tkGo'],
        !f.pr && ['Y', 'Пресса', 'pressPre'],
        ['', 'Рассчитать', 'simM'],
        TN(fmFoot(f), 0),
      ],
    });
  },
  () => {
    const f = userFx();
    if (!f) return uHub.after({ t: 'main' });
    const s = uPreS(f);
    uHero($('#uHl'), s[0]).then(() => uHero($('#uHr'), s[1]));
  }
);

// ---------- pause of a match ----------
const uMvC = () => uComp(MV.f.k === 'FR' ? uc().lg : MV.f.k);
// tabs of the pause: the numbers and the four parts of the tactics
function uOv(k, b, o = {}) {
  const m = MV.m,
    tx = k === 'tac' ? TX.tab : '',
    first = m.brk ? { ht: 'Перерыв', et: 'Доп. время', et2: 'Доп. время' }[m.brk] : 'Матч';
  const e = $('#ov'),
    sc = [...e.querySelectorAll('.sc[data-k]')].map(x => [x.dataset.k, x.scrollTop]);
  e.innerHTML = `<div class="u-ov">${uPage({
    t: `${m.s[0]}:${m.s[1]}`,
    k: 'ov',
    pic: compPic(MV.f.k) || badge(uc()),
    cls: `${k === 'tac' ? 'u-tac' : 'u-mvs'} ${o.cls || ''}`,
    tabs: [
      [first, 'mvP:stat', k !== 'tac'],
      ...TXT.map(([q, n]) => [q === 'sub' ? TN('Замены', 'Состав и замены') : n, 'txTab:' + q, tx === q]),
    ],
    r: `<span class="u-n">${m.clock()}′</span><button class="u-bt w pri" data-a="${m.brk ? 'mvN' : 'mvR'}">${TN('Играть', 'Продолжить матч')}</button>`,
    b,
    foot: [],
  })}${MV.msgp ? `<p class="u-msg warn">${esc(MV.msgp)}</p>` : ''}</div>`;
  for (const [q, t] of sc) {
    const x = e.querySelector(`.sc[data-k="${q}"]`);
    if (x) x.scrollTop = t;
  }
  uMvAll();
}
const uMvS = () => {
  const s = MV.m.st,
    po = Math.round((s.pos[0] / (s.pos[0] + s.pos[1] || 1)) * 100),
    pc = i => Math.round((s.pc[i] / Math.max(1, s.pa[i])) * 100);
  return `${uCmp('Владение, %', po, 100 - po)}${uCmp('Удары', s.sh[0], s.sh[1])}${uCmp('В створ', s.so[0], s.so[1])}${uCmp('Ожидаемые голы', s.xg[0], s.xg[1], uR1c)}${uCmp('Точность паса, %', pc(0), pc(1))}${uCmp('Угловые', s.co[0], s.co[1])}${uCmp('Фолы', s.fo[0], s.fo[1])}${uCmp('Жёлтые карточки', s.y[0], s.y[1])}`;
};
const uMvH = z =>
  `<h3 class="u-2h">${[MV.f.h, MV.f.a].map(i => `<span class="ell">${esc(z ? C(i).ab : cn(i))}</span>`).join('')}</h3>`;
function uMvP(k) {
  if (k === 'tac') return uOv('tac', uTacB());
  const m = MV.m;
  uOv(
    'stat',
    `<div class="u-c3 s"><div class="sc" data-k="mv1">${uMvH(1)}${uMvS()}</div><div class="sc" data-k="mv2"><h3>События</h3>${m.log.map(l => `<div class="u-lgr ${l.k ? 'k' : ''}"><b>${l.m}′</b><span>${esc(l.t)}</span></div>`).join('') || '<p class="u-em">Пока ничего не случилось</p>'}</div><div class="sc" data-k="mv3"><h3 class="u-3h"><span>Игроки</span><span>Силы</span><span>Оценка</span></h3>${m
      .team(m.usr)
      .sort((a, b) => a.s - b.s)
      .map(
        a =>
          `<div class="u-plr"><span class="ell">${a.yc ? '<i class="u-yc"></i>' : ''}${esc(a.nm)}</span><span>${uLow(a.en, 60, 45)}</span><b>${uR1c(m.rat[a.id])}</b></div>`
      )
      .join('')}</div></div>`
  );
}
function uMvB() {
  const m = MV.m,
    df = m.s[m.usr] - m.s[1 - m.usr],
    T =
      m.brk === 'ht'
        ? [
            ['Поддержать', 'Отличная работа, продолжаем в том же духе'],
            ['Собрать', 'Спокойно, каждый знает свою задачу'],
            ['Встряхнуть', 'Я жду от вас намного большего'],
          ]
        : null;
  uOv(
    'brk',
    `<div class="u-c2"><div class="sc" data-k="mv1">${uMvH()}${uMvS()}</div><div class="u-tlk"><h2>${T ? 'Что скажете в раздевалке?' : 'Осталось дожать'}</h2>${T ? T.map((x, i) => `<button class="u-sy" data-a="mvT:${i}:${df}" ${m.tk ? 'disabled' : ''}><b>${x[0]}</b><small>${x[1]}</small></button>`).join('') : '<p>Силы на исходе. Проверьте замены перед продолжением.</p>'}<div id="tt" class="b6"></div></div></div>`
  );
}
const uMvE = m => {
  const f = MV.f,
    h = i =>
      `<div><b class="wd">${esc(cn(i ? f.a : f.h))}</b>${m.pks
        .filter(k => k.i === i)
        .map(k => `<p><i class="${k.ok ? 'up' : 'bad'}">${k.ok ? '●' : '○'}</i>${esc(k.n)}</p>`)
        .join('')}</div>`,
    s = uMvC();
  $('#ov').innerHTML =
    `<div class="u-ov">${uFull('u-pks', `<div class="u-fb"><p class="m">Серия пенальти</p><h1 class="wd">${m.p[0]}:${m.p[1]}</h1><div class="u-pk2">${h(0)}${h(1)}</div><div class="u-bs"><button class="u-bt w pri" data-a="mvE">К итогам</button></div></div>`, s)}</div>`;
};
{
  const p = MV.panel,
    b = MV.brk,
    e = MV.end;
  MV.panel = function (k) {
    if (!SET.nv) return p.call(this, k);
    this.ov = k;
    this.paused = true;
    if (!TX || TX.m !== this.m) txOpen(this.m);
    uMvP(k);
  };
  MV.brk = function () {
    if (!SET.nv) return b.call(this);
    if (this.ov !== 'brk' && this.ov !== 'tac' && this.ov !== 'stat') {
      SFX.whistle(2);
      SFX.lvl(0.05);
    }
    this.ov = 'brk';
    this.paused = true;
    if (!TX || TX.m !== this.m) txOpen(this.m);
    uMvB();
  };
  MV.end = function () {
    e.call(this);
    if (SET.nv && this.m && this.m.pks) uMvE(this.m);
  };
}

// ---------- after the match ----------
let uPsK = 'i';
const UPS = [
  ['i', 'Итог'],
  ['s', 'Статистика'],
  ['r', 'Оценки'],
];
const uPsR = a => {
  const f = G.fx[a.f],
    r = a.r,
    u = f.h === G.u.club ? 0 : 1;
  return {
    f,
    r,
    ids: r.xi[u]
      .filter(x => x != null)
      .concat(r.sub[u].map(x => x.in))
      .filter(i => P(i)),
    best: +Object.entries(r.rat)
      .filter(([i]) => P(+i))
      .sort((x, y) => y[1] - x[1])[0]?.[0],
  };
};
const uPsG = (r, i) => [
  r.ev.filter(e => e.t === 'g' && !e.og && e.p === i).length,
  r.ev.filter(e => e.t === 'g' && e.a === i).length,
];
const uPsS = i => {
  const { r } = uPsR(cur().a),
    p = P(i),
    [g, a] = uPsG(r, i),
    x = r.rat[i] || 6;
  return `${uId(p, { s: `${esc(cn(p.c))}` })}<div class="u-dd">${uF3([
    ['Оценка', `<span class="${x >= 7.5 ? 'up' : x < 6 ? 'bad' : ''}">${uR1c(x)}</span>`],
    ['Голы и передачи', `${g}<i class="u-dt2"></i>${a}`],
  ])}</div>`;
};
const uPsA = uLink('ps', uPsS);
uReg(
  'post',
  a => {
    const { f, r, ids, best } = uPsR(a),
      cl = [C(f.h), C(f.a)],
      s = r.st,
      W = TN(12.5, 14),
      tabs = UPS.map(([k, n]) => [n, 'uPsT:' + k, k === uPsK]),
      o = {
        t: kName(f.k),
        k: 'post',
        pic: compPic(f.k) || undefined,
        tabs,
        r: `${TBL() ? `<span class="u-n">${rName(f)}</span>` : ''}<button class="u-bt w pri" data-a="postN">Дальше</button>`,
        foot: [],
      };
    if (uPsK === 's')
      return uPage({
        ...o,
        cls: 'u-pst',
        b: `<div class="u-psc"><h3 class="u-2h"><span>${esc(cn(cl[0]))}</span><span>${esc(cn(cl[1]))}</span></h3>${uCmp('Владение, %', s.pos[0], s.pos[1])}${uCmp('Удары', s.sh[0], s.sh[1])}${uCmp('В створ', s.so[0], s.so[1])}${uCmp('Ожидаемые голы', s.xg[0], s.xg[1], uR1c)}${uCmp('Передачи', s.pa[0], s.pa[1])}${uCmp('Угловые', s.co[0], s.co[1])}${uCmp('Фолы', s.fo[0], s.fo[1])}</div>`,
      });
    if (uPsK === 'r') {
      const L = ids.map(P),
        t = {
          lead: [
            [2.3, p => `<span class="m">${PN[p.pos[0]]}</span>`, 'Поз.'],
            [2.2, p => face(p)],
          ],
          c: [
            ['', 'Голы', p => uPsG(r, p.id)[0] || '', TN(2.8, 2.8)],
            ['', 'Пасы', p => uPsG(r, p.id)[1] || '', TN(2.8, 2.8)],
            [
              '',
              'Оценка',
              p => {
                const x = r.rat[p.id] || 6;
                return `<b class="${x >= 7.5 ? 'up' : x < 6 ? 'bad' : ''}">${uR1c(x)}</b>`;
              },
              TN(3.2, 3.2),
            ],
          ],
        },
        w = uNw(t);
      uKeep('ps', L);
      t.nm = ['Игрок', p => uNm(sn(p), w)];
      return uPage({
        ...o,
        cls: 'u-sq u-pst',
        back: '<div class="u-hr" id="uHr"></div>',
        b: `${uTab({ ...t, k: 'ps', L })}<div class="u-sd" id="uSd">${uPsS(U.sel.ps)}</div>`,
      });
    }
    const p = P(best);
    return uPage({
      ...o,
      cls: 'u-pst i',
      back: '<div class="u-hr l" id="uHl"></div>',
      b: `<div class="u-psb">${p ? `<p class="m">Лучший игрок матча</p><b class="wd" style="${uFit(sn(p), TN(14, 16), TN(1.2, 1.7))}">${esc(sn(p))}</b><p>${esc(cn(p.c))}, оценка <b class="up">${uR1c(r.rat[best])}</b></p>` : ''}</div><div class="u-psm"><div class="u-psv">${[0, 1].map(i => `<div>${badge(cl[i])}<b class="wd" style="${uFit(cn(cl[i]), TN(7.6, 9), TN(0.8, 0.95))}">${esc(cn(cl[i]))}</b></div>`).join(`<b class="wd u-pss">${r.s[0]}:${r.s[1]}</b>`)}</div><p class="m c">${r.p ? `По пенальти ${r.p[0]}:${r.p[1]}` : r.et ? 'В дополнительное время' : rName(f) || ''}</p><div class="sc u-pse">${uEv({ ...f, det: { ev: r.ev } })}</div>${typeof zPost === 'function' ? zPost(f) : ''}</div>`,
    });
  },
  a => {
    if (uPsK === 'r') return uPsA();
    if (uPsK === 'i') {
      uHero($('#uHl'), P(uPsR(a).best));
      if (typeof zBars === 'function') zBars();
    }
  }
);
ACT.uPsT = k => {
  uDir(
    UPS.map(x => x[0]),
    uPsK,
    k
  );
  uPsK = k;
  render();
};
{
  const n = ACT.postN;
  ACT.postN = () => {
    uPsK = 'i';
    n();
  };
}

// ---------- summary of the season ----------
let uSmK = 'i';
const USM = [
  ['i', 'Итоги'],
  ['b', 'Лучшие'],
  ['w', 'Чемпионы'],
  ['m', 'Лиги'],
];
uReg('sum', () => {
  const s = G.sum;
  if (!s) {
    NAV = [{ s: 'hub', a: { t: 'main' } }];
    return SCR.hub({ t: 'main' });
  }
  const c = C(s.c),
    nn = x => esc(SET.cyr && x.ru ? x.ru : x.n),
    row = (l, n, v) => `<div class="u-tr5">${l}<span class="ell">${n}</span><b>${v}</b></div>`,
    club = (i, x) => row(badge(C(i)), esc(cn(i)), x || '');
  let b;
  if (uSmK === 'i')
    b = `<div class="u-smh">${s.tr.length ? `<div class="u-smt">${tro(s.tr[0])}</div>` : badge(c)}<b class="wd">${s.pos}-е место</b><p>${LG[s.lg].n}, ${esc(cn(c))}</p>${s.tr.length ? `<p class="up b6">Трофеи: ${s.tr.map(kName).join(', ')}</p>` : ''}</div><div class="sc u-smb" data-k="sm">${s.dn.includes(s.c) ? '<p class="bad b6">Команда вылетела в низший дивизион.</p>' : s.up.includes(s.c) ? '<p class="up b6">Команда вышла в высший дивизион!</p>' : ''}<h3>Цели руководства</h3>${s.goals.map(g => `<div class="u-tr5"><span class="${g.ok ? 'up' : 'bad'}">${g.ok ? '✓' : '✕'}</span><span>${g.x}</span><b class="${g.ok ? 'up' : 'bad'}">${g.ok ? 'Выполнено' : 'Нет'}</b></div>`).join('')}${s.my ? `<h3>Лучший в команде</h3><p class="u-smp"><b class="wd">${nn(s.my)}</b>${s.my.m} ${plural(s.my.m, 'матч', 'матча', 'матчей')}, голы и передачи ${s.my.g}+${s.my.a}, оценка ${String(s.my.r).replace('.', ',')}</p>` : ''}</div>`;
  else if (uSmK === 'b')
    b = `<div class="sc" data-k="sm1"><h3>Игрок года</h3>${s.poy.map((x, i) => row(`<b>${i + 1}</b>${badge(C(x.c))}`, nn(x), `${x.g}+${x.a}, ${String(x.r).replace('.', ',')}`)).join('')}</div><div class="sc" data-k="sm2"><h3>Бомбардиры, ${LG[s.lg].n}</h3>${s.gs.map((x, i) => row(`<b>${i + 1}</b>${x.c != null ? badge(C(x.c)) : '<span></span>'}`, nn(x), x.v[0])).join('')}</div>`;
  else if (uSmK === 'w') {
    const L = [
        ...Object.keys(EUR),
        ...Object.keys(LG).filter(k => LG[k].t === 1),
        ...Object.keys(CTRY).map(c => 'CUP_' + c),
      ].filter(k => s.ch[k] != null),
      h = Math.ceil(L.length / 2),
      f = k => row(badge(C(s.ch[k])), esc(cn(s.ch[k])), `<span class="m">${kName(k)}</span>`);
    b = `<div class="sc u-2cl" data-k="sm3"><div>${L.slice(0, h).map(f).join('')}</div><div>${L.slice(h).map(f).join('')}</div></div>`;
  } else
    b = `<div class="sc" data-k="sm4"><h3>Вышли в элиту</h3>${s.up.map(i => club(i)).join('')}</div><div class="sc" data-k="sm5"><h3>Вылетели</h3>${s.dn.map(i => club(i)).join('')}</div>`;
  return uPage({
    t: `Сезон ${s.y}/${(s.y + 1) % 100}`,
    k: 'sum',
    lg: c,
    cls: 'u-sum t-' + uSmK,
    tabs: USM.map(([k, n]) => [n, 'uSmT:' + k, k === uSmK]),
    r: '<button class="u-bt w pri" data-a="sumOk">Новый сезон</button>',
    b,
    foot: [],
  });
});
ACT.uSmT = k => {
  uDir(
    USM.map(x => x[0]),
    uSmK,
    k
  );
  uSmK = k;
  render();
};
{
  const o = ACT.sumOk;
  ACT.sumOk = () => {
    uSmK = 'i';
    o();
  };
}

// ---------- the last day of the window ----------
uReg('dl', () => {
  dlOpen();
  const x = G.dl,
    end = G.wc === G.d,
    n = 23 - x.h,
    B = x.hot.map(P).filter(p => p && p.c != null && p.c !== G.u.club);
  return uPage({
    t: 'Последний день окна',
    k: 'dl',
    cls: 'u-dln',
    r: `<span class="u-mn"><b>${money(uc().tb)}</b><small>бюджет</small></span>`,
    b: `<div class="u-dlh"><b class="wd ${x.h >= 20 ? 'hot' : ''}">${end ? '23:00' : x.h + ':00'}</b><p>${end ? 'Окно закрыто' : `До закрытия ${n} ${plural(n, 'час', 'часа', 'часов')}`}</p>${end ? '<button class="u-bt w pri" data-a="back">Готово</button>' : '<button class="u-bt w pri" data-a="dlN:1">Следующий час</button><button class="u-bt" data-a="dlN:3">Вперёд на 3 часа</button>'}</div><div class="sc" data-k="dlh"><h3>Горячие сделки</h3>${
      x.log
        .map(
          ({ h, m, t }) =>
            `<div class="u-dlr"><span class="m">${h - 1}:${String(m).padStart(2, '0')}</span>${t.f != null ? badge(C(t.f)) : '<span></span>'}<i>›</i>${badge(C(t.t))}<span class="ell">${esc(SET.cyr && t.ru ? t.ru : t.n)}, ${t.o}</span><b>${t.l ? 'аренда' : t.fee ? money(t.fee) : 'бесплатно'}</b></div>`
        )
        .join('') || '<p class="u-em">Телефоны пока молчат. Нажмите «Следующий час».</p>'
    }</div><div class="sc" data-k="dlb"><h3>Можно купить дешевле</h3>${
      B.map(
        p =>
          `<button class="u-dlb" data-a="go:pl:${p.id}">${face(p)}<span><b class="ell">${esc(sn(p))}, ${p.o}</b><small class="ell">${PN[p.pos[0]]}, ${uAge(p)}</small></span><b>${money(askOf(p, G.u.club))}</b></button>`
      ).join('') || '<p class="u-em">Все варианты разобрали.</p>'
    }</div>`,
    foot: [
      ['B', 'Назад', 'back'],
      !end && ['X', 'Поиск игроков', 'go:search'],
      !end && ['Y', `Предложения${G.offers.length ? `: ${G.offers.length}` : ''}`, 'go:offers'],
    ],
  });
});

// ---------- the ceremony without 3D ----------
{
  const o = SCR.cer,
    a = o.after;
  SCR.cer = x => {
    const k = cerKey(x);
    if (!SET.nv || !k || !(SET.p3 === 0 || x.flat)) return o(x);
    const y = G.cy ?? G.y;
    return uFull(
      'u-cef',
      `<canvas id="cf"></canvas><div class="u-ceb">${badge(uc())}<b class="wd" style="${uFit(cn(uc()), TN(13, 14), TN(1.2, 1.7))}">${esc(cn(uc()))}</b></div><div class="u-cet">${tro(k, '', 'data-sp="1.300"')}</div><div class="u-ceb r"><h1 class="wd">Трофей<br>ваш!</h1><p>${kName(k)}, сезон ${y}/${(y + 1) % 100}</p><button class="u-bt w pri" data-a="cerN">Дальше</button></div>`,
      uComp(k)
    );
  };
  SCR.cer.after = a;
}
