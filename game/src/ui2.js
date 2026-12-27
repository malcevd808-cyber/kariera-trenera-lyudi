'use strict';
const MNT = ['Глухая оборона', 'Осторожно', 'Сбалансированно', 'Атакующе', 'Все в атаку'];
let SQ = { f: 'all', s: 'pos' };
// ---------- squad ----------
SCR.squad = () => {
  const c = uc(),
    t = G.u.tac;
  let l = c.sq.map(P);
  if (SQ.f !== 'all') l = l.filter(p => PG[p.pos[0]] === +SQ.f);
  const S = {
    pos: (a, b) => POS.indexOf(a.pos[0]) - POS.indexOf(b.pos[0]) || b.o - a.o,
    o: (a, b) => b.o - a.o,
    a: (a, b) => b.b - a.b,
    v: (a, b) => valueOf(b, G.d) - valueOf(a, G.d),
    w: (a, b) => b.w - a.w,
    f: (a, b) => fitNow(b) - fitNow(a),
    m: (a, b) => b.mor - a.mor,
    c: (a, b) => a.ctr - b.ctr,
  };
  l.sort(S[SQ.s]);
  const th = (k, n, cl) =>
    `<th class="${cl || ''}"><button data-a="sqS:${k}" class="${SQ.s === k ? 'b6' : ''}" style="${SQ.s === k ? 'color:var(--ink)' : ''}">${n}</button></th>`;
  return `<div class="scr">${top_(
    'Состав',
    `<div class="chips dk" style="flex-wrap:nowrap">${[
      ['all', 'Все'],
      ['0', 'ВРТ'],
      ['1', 'ЗАЩ'],
      ['2', 'ПЗЩ'],
      ['3', 'НАП'],
    ]
      .map(([k, n]) => `<button class="ch ${SQ.f === k ? 'on' : ''}" data-a="sqF:${k}">${n}</button>`)
      .join('')}</div>`
  )}<div class="main"><div class="pan g"><div class="sc" data-k="sq"><table class="t"><tr><th></th>${th('pos', 'Поз.')}<th>Игрок</th>${th('o', 'Рейт.', 'c')}${th('a', 'Возр.', 'c')}${th('f', 'Свеж.', 'c')}${th('m', 'Мораль', 'c')}<th class="r">И</th><th class="r">Г+П</th>${th('v', 'Цена', 'r')}${th('c', 'До', 'r')}</tr>${l
    .map(p => {
      const f = Math.round(fitNow(p)),
        st = t.xi.includes(p.id);
      return `<tr data-a="go:pl:${p.id}" class="${st ? 'me' : ''}"><td class="num mut">${p.no || ''}</td><td>${ps(p.pos[0])}</td><td class="ell" style="max-width:11rem">${esc(sn(p))} ${stat(p)}${p.loan ? ' <span class="mut sm">аренда</span>' : p.tl ? ' <span class="warn sm">продажа</span>' : p.ll ? ' <span class="warn sm">в аренду</span>' : ''}</td><td class="c nw">${rt(p.o)}${dyT(p)}</td><td class="c num">${ageOf(p, G.d)}</td><td class="c num b6" style="color:${vcol(f)}">${f}</td><td class="c num b6" style="color:${vcol(p.mor)}">${Math.round(p.mor)}</td><td class="r num">${p.s[0]}</td><td class="r num">${p.s[1]}+${p.s[2]}</td><td class="r num">${money(valueOf(p, G.d))}</td><td class="r num ${p.ctr - G.d < 370 ? 'bad b6' : ''}">${p.loan ? fds(p.loan.u) : yr(p.ctr)}</td></tr>`;
    })
    .join('')}</table></div></div></div></div>`;
};
ACT.sqF = k => {
  SQ.f = k;
  render();
};
ACT.sqS = k => {
  SQ.s = k;
  render();
};
// ---------- player ----------
SCR.pl = a => {
  const p = P(a.id);
  if (!p) {
    NAV.pop();
    return SCR[cur().s](cur().a);
  }
  const mine = p.c === G.u.club,
    c = p.c != null ? C(p.c) : null,
    gk = p.pos[0] === 'GK',
    nm = gk ? GKN : ATN,
    h = p.h,
    own = mine && !p.loan;
  const rat = p.s[0] ? (p.s[6] / p.s[0]).toFixed(2).replace('.', ',') : '–';
  const fr = p.c == null,
    kc = c || { n: 'fa', ab: '', c1: '#59636F', c2: '#C9D2DC', pat: 's' },
    ph = PH[pkey(p)];
  const acts = mine
    ? (own
        ? `<button class="b p pri" data-a="renew:${p.id}">Новый контракт</button><button class="b" data-a="tl:${p.id}">${p.tl ? 'Снять с трансфера' : 'На продажу'}</button><button class="b" data-a="ll:${p.id}">${p.ll ? 'Снять с аренды' : 'В аренду'}</button><button class="b" data-a="tcap:${p.id}">${G.u.tac.cap === p.id ? 'Капитан команды' : 'Капитаном'}</button>`
        : '') +
      `<button class="b d" data-a="rel:${p.id}">${p.loan ? 'Прервать аренду' : 'Расторгнуть'}</button>`
    : (fr
        ? `<button class="b p pri" data-a="buy:${p.id}">Предложить контракт</button>`
        : `${(G.bb || []).some(x => x.p === p.id && x.u > G.d) ? `<button class="b w pri" data-a="bbk:${p.id}">Выкупить за ${money(G.bb.find(x => x.p === p.id).v)}</button>` : ''}<button class="b p pri" data-a="buy:${p.id}">Купить</button>${winOpen(G.d) && !p.loan ? `<button class="b" data-a="dgBuy:${p.id}">Поручить директору</button>` : ''}<button class="b" data-a="loan:${p.id}">Аренда</button>${p.ctr - G.d < 185 && mo(G.d) < 7 && !p.loan ? `<button class="b" data-a="prec:${p.id}">Предконтракт</button>` : ''}`) +
      `<button class="b" data-a="fav:${p.id}">${G.short.includes(p.id) ? 'Убрать из избранного' : 'В избранное'}</button>`;
  const w = pn(p).split(' '),
    L = w.length > 1 ? w.slice(1).join(' ') : w[0],
    F = w.length > 1 ? w[0] : '';
  return `<div class="scr">${top_('Профиль игрока', `<button class="b n" data-a="editP:${p.id}">Изменить</button>`)}<div class="main" style="position:relative"><div class="plf"><img alt="" style="position:absolute;right:${a.x === 'back' ? TN(-2.5, -2.7) : TN(0.5, 0.8)}rem;bottom:-.8rem;height:${TN(21.5, 29)}rem;pointer-events:none" ${bustLazy(p, a.x === 'back' ? 'b' : 'f', { c: kc, w: a.x === 'back' ? 480 : 456, kw: a.x === 'back' ? 520 : 620, gk, no: p.no || '', nm: sn(p) })}><div style="position:relative;padding:.2rem 0 0 .2rem;max-width:12.5rem"><div class="sm mut" style="font-size:.95rem">${esc(F)}</div><h1 class="wd" style="font-size:${L.length > 13 ? 0.95 : L.length > 9 ? 1.2 : 1.6}rem">${esc(L)}</h1><div class="row" style="margin-top:.45rem;gap:.7rem"><span class="huge" style="font-size:2.574rem">${p.o}</span><div><b class="cd" style="font-size:0.963rem">${p.pos.map(x => PN[x]).join(' ')}</b><br><span class="sm mut">${potTxt(p)}${mine || G.u.diff === 0 ? `, до ${p.pt}` : ''}</span></div></div><div class="col sm" style="gap:.22rem;margin-top:.5rem"><div>${flag(p.nat)} ${natN(p.nat)}, ${AGN(p)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}</div><div class="row" style="gap:.4rem">${c ? badge(c, 's') + `<b class="b6 ell">${esc(cn(c))}</b>` : '<b class="b6">Свободный агент</b>'}</div>${p.loan ? `<div class="warn">Аренда из «${esc(cn(p.loan.f >= 0 ? p.loan.f : p.c))}»</div>` : ''}<div class="mut">${HTN(p)} см${p.e & 16 ? '' : ', ' + FTN[p.ft].toLowerCase() + (p.ft === 'B' ? ' ноги' : ' нога')}${p.no ? `, № ${p.no}` : ''}</div>${inj(p) ? `<div class="bad b6">${p.inj.n[0].toUpperCase() + p.inj.n.slice(1)}, до ${fd(p.inj.u)}</div>` : ''}${p.ban ? `<div class="bad b6">Бан: ${p.ban} ${plural(p.ban, 'матч', 'матча', 'матчей')}</div>` : ''}</div></div>${ph ? `<img alt="" src="${ph}" style="position:absolute;right:.2rem;top:${TN(-0.2, 0.2)}rem;width:${TN(4, 5.8)}rem;height:${TN(4, 5.8)}rem;object-fit:cover;border-radius:3px;border:2px solid rgba(255,255,255,.7)">` : ''}<div style="position:absolute;left:.2rem;bottom:0" class="row"><button class="b" style="min-height:2rem;padding:0 .7rem" data-a="phOne:${p.id}">Фото</button><button class="b" style="min-height:2rem;padding:0 .7rem" data-a="plB:${p.id}">Повернуть</button></div></div>
 <div class="pan g"><div class="sc" data-k="pl2"><div class="ph"><h3>Навыки</h3></div><div class="pd">${p.at.map((v, i) => `<div class="at"><span>${nm[i]}</span><b>${v}</b>${bar(v, vcol(v - 5))}</div>`).join('')}</div>${
   mine
     ? `<div class="ph"><h3>Состояние</h3></div><div class="pd">${[
         ['Свежесть', fitNow(p)],
         ['Готовность', p.shp],
         ['Мораль', p.mor],
       ]
         .map(([n, v]) => `<div class="at"><span>${n}</span><b>${Math.round(v)}</b>${bar(v, vcol(v))}</div>`)
         .join('')}</div>`
     : ''
 }${mine ? dynBox(p) : ''}<div class="ph"><h3>Развитие</h3></div><div class="pd sm"><b class="b6">${GRW[grw(p)][0]}</b><br><span class="mut">${GRW[grw(p)][1]}</span></div><div class="ph"><h3>Контракт</h3></div><div class="pd sm col" style="gap:.2rem"><div>Цена <b style="float:right">${money(valueOf(p, G.d))}</b></div>${fr ? '' : `<div>Зарплата в нед. <b style="float:right">${money(p.w)}</b></div><div>Срок <b style="float:right">до ${p.ctr ? yr(p.ctr) : '–'} года</b></div>`}</div></div></div>
 <div class="pan" style="width:16rem"><div class="sc" data-k="pl3"><div class="ph"><h3>Сезон ${G.y}/${(G.y + 1) % 100}</h3></div><div class="pd row" style="gap:1rem;padding-bottom:.3rem">${[
   [p.s[0], 'матчей'],
   [p.s[1], 'голов'],
   [p.s[2], 'передач'],
   [rat, 'оценка'],
 ]
   .map(
     ([v, n]) =>
       `<div><b class="big" style="font-size:1.023rem">${v}</b><br><span class="mut sm">${n}</span></div>`
   )
   .join(
     ''
   )}</div><div class="pd chips" style="padding-top:.5rem">${acts}</div>${h.length ? `<table class="t sm"><tr><th>Сезон</th><th>Клуб</th><th class="r">И</th><th class="r">Г</th><th class="r">П</th><th class="r">Оц.</th></tr>${h.map(x => `<tr><td>${x.y}/${(x.y + 1) % 100}</td><td class="ell" style="max-width:6rem">${esc(cn(x.c))}</td><td class="r">${x.s[0]}</td><td class="r">${x.s[1]}</td><td class="r">${x.s[2]}</td><td class="r">${String(x.s[3]).replace('.', ',')}</td></tr>`).join('')}</table>` : ''}</div></div></div></div>`;
};
ACT.plB = i => {
  const a = cur().a;
  rep('pl', { id: +i, x: a.x === 'back' ? 0 : 'back' });
};
ACT.tl = i => {
  const p = P(+i);
  p.tl = p.tl ? 0 : 1;
  if (p.tl) {
    p.ll = 0;
    if (rankIn(p) < 8) {
      p.mor = clamp(p.mor - 8, 5, 99);
    }
  }
  toast(p.tl ? 'Игрок выставлен на продажу' : 'Игрок снят с трансфера');
  render();
};
ACT.ll = i => {
  const p = P(+i);
  p.ll = p.ll ? 0 : 1;
  if (p.ll) p.tl = 0;
  toast(p.ll ? 'Ищем клуб для аренды' : 'Игрок остаётся в команде');
  render();
};
ACT.tcap = i => {
  G.u.tac.cap = +i;
  P(+i).mor = clamp(P(+i).mor + 6, 5, 99);
  toast(pn(P(+i)) + ' назначен капитаном');
  render();
};
ACT.fav = i => {
  i = +i;
  G.short = G.short.includes(i) ? G.short.filter(x => x !== i) : [i, ...G.short];
  render();
};
ACT.rel = i => {
  const p = P(+i),
    k = sevFree(+i);
  if (uc().sq.length <= 16) return toast('В команде должно остаться хотя бы 16 игроков.');
  ask(
    p.loan ? 'Прервать аренду?' : 'Расторгнуть контракт?',
    p.loan
      ? `${esc(pn(p))} вернётся в свой клуб.`
      : `Компенсация составит ${dot(money(k))} ${esc(pn(p))} станет свободным агентом.`,
    p.loan ? 'Прервать' : 'Расторгнуть',
    () => {
      freePl(+i);
      if (cur().s === 'pl') NAV.pop();
      render();
      toast('Игрок покинул команду');
    },
    'd'
  );
};
ACT.prec = i => {
  const p = P(+i);
  if (interest(p, G.u.club) < 40) return toast('Игрок не заинтересован в переходе.');
  if (p.pre) return toast('Он уже договорился о переходе.');
  const w = wantOf(p);
  ask(
    'Предконтракт',
    `${esc(pn(p))} присоединится 1 июля бесплатно. Зарплата ${money(w.w)} в неделю, контракт на ${w.y} ${plural(w.y, 'год', 'года', 'лет')}, бонус ${dot(money(w.b))}`,
    'Подписать',
    () => {
      const x = dlPre(p);
      p.pre = { c: G.u.club, w: w.w, y: w.y };
      uc().tb -= w.b;
      fin('sign', -w.b);
      dlAdd('pre', p, x, { nt: [w.b && `Подписной бонус ${money(w.b)}`] });
      if (dlNow()) return;
      toast('Предконтракт подписан');
      render();
    }
  );
};
// ---------- tactics ----------
let TX = null; // {live,t,i,sel,tab}
function txOpen(m) {
  const i = m ? m.usr : 0;
  TX = { m, i, t: m ? m.T[i] : (fixTac(), G.u.tac), sel: null, tab: 'sub' };
}
const TXT = [
  ['sub', 'Состав'],
  ['form', 'Схема'],
  ['ins', 'Установки'],
  ['role', 'Назначения'],
];
SCR.tac = () => {
  if (!TX || TX.m) txOpen();
  return `<div class="scr">${topT(
    'Руководство командой',
    TXT.map(([k, n]) => [n, 'txTab:' + k, TX.tab === k])
  )}<div class="main">${tacUI()}</div>${hintB([
    ['B', 'Назад', 'back'],
    ['Y', 'Лучший состав', 'txAuto'],
    ['X', 'Весь состав', 'go:squad'],
  ])}</div>`;
};
const PRT = 0.72,
  pjs = t => 1 / (1 + t * (1 / PRT - 1)),
  pjy = t => 100 * (1 - (1 - pjs(t)) / (1 - PRT)),
  pjx = (u, t) => 50 + (u - 0.5) * 100 * pjs(t);
const PITS = (() => {
  const L = (...p) => {
      let d = '';
      for (let i = 0; i < p.length - 1; i++)
        for (let k = i ? 1 : 0; k <= 8; k++) {
          const q = k / 8,
            u = p[i][0] + (p[i + 1][0] - p[i][0]) * q,
            t = p[i][1] + (p[i + 1][1] - p[i][1]) * q;
          d += (d ? 'L' : 'M') + pjx(u, t).toFixed(2) + ' ' + pjy(t).toFixed(2);
        }
      return d;
    },
    A = (cu, ct, ru, rt, a, b) => {
      let d = '';
      for (let k = 0; k <= 40; k++) {
        const q = a + ((b - a) * k) / 40,
          u = cu + ru * Math.cos(q),
          t = ct + rt * Math.sin(q);
        d += (k ? 'L' : 'M') + pjx(u, t).toFixed(2) + ' ' + pjy(t).toFixed(2);
      }
      return d;
    };
  let st = '';
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      b = (i + 1) / 12;
    st += `<path d="M${pjx(0, a)} ${pjy(a)}L${pjx(1, a)} ${pjy(a)}L${pjx(1, b)} ${pjy(b)}L${pjx(0, b)} ${pjy(b)}Z" fill="${i & 1 ? '#17482A' : '#1C5532'}"/>`;
  }
  const m = 0.022,
    n = 0.016;
  return `<svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none">${st}<path d="M0 100L14 0H86L100 100Z" fill="url(#pg)"/><defs><linearGradient id="pg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#020806" stop-opacity=".5"/><stop offset=".5" stop-color="#020806" stop-opacity=".06"/><stop offset="1" stop-color="#020806" stop-opacity=".3"/></linearGradient></defs><g fill="none" stroke="#BFF3D2" stroke-opacity=".42" stroke-width="1.300">${[L([m, n], [1 - m, n], [1 - m, 1 - n], [m, 1 - n], [m, n]), L([m, 0.5], [1 - m, 0.5]), A(0.5, 0.5, 0.135, 0.087, 0, 6.2832), L([0.2, n], [0.2, 0.17], [0.8, 0.17], [0.8, n]), L([0.2, 1 - n], [0.2, 0.83], [0.8, 0.83], [0.8, 1 - n]), L([0.365, n], [0.365, 0.07], [0.635, 0.07], [0.635, n]), L([0.365, 1 - n], [0.365, 0.93], [0.635, 0.93], [0.635, 1 - n]), A(0.5, 0.11, 0.135, 0.087, 0.76, 2.38), A(0.5, 0.89, 0.135, 0.087, 3.9, 5.52)].map(d => `<path vector-effect="non-scaling-stroke" d="${d}"/>`).join('')}</g></svg>`;
})();
const ppY = x => (x < 0.1 ? 90 : TN(76.5, 74) - ((x - 0.14) / 0.68) * TN(65.5, 64));
const ptone = v => (v >= 70 ? '#45D28A' : v >= 45 ? '#C9D2DC' : '#FF6F5B');
// one player: position, head, rating, energy, name
function ppc(p, o) {
  const e = o.e ?? Math.round(fitNow(p)),
    pen = o.pen || 0;
  return `<button class="pp ${o.cl || ''}" ${o.st ? `style="${o.st}"` : ''} ${o.dis ? 'disabled' : ''} data-a="${o.a}"><span class="hd"><i class="po" ${pen > 6 ? 'style="color:#FF7F6E"' : pen > 2 ? 'style="color:#F2B53A"' : ''}>${PN[o.pos || p.pos[0]]}</i><img class="av ${PH[pkey(p)] ? 'pho' : ''}" alt="" ${bustLazy(p, 's', { c: uc(), w: 92, kw: 260, k: (o.pos || p.pos[0]) === 'GK' ? GKK(uc()) : o.ks })}><i class="ra"><svg viewBox="0 0 20 20"><path d="M10 1.500 18.500 10 10 18.500 1.500 10Z" fill="rgba(0,0,0,.35)" stroke="${ptone(p.mor)}" stroke-width="1.500"/></svg><b>${Math.round(p.o - pen + (TX && TX.m ? 0 : dynD(p)))}</b></i></span><span class="en"><i style="width:${e}%;background:${e >= 70 ? '#45D28A' : e >= 50 ? '#F2B53A' : '#FF6F5B'}"></i></span><span class="nm" ${sn(p).length > 9 ? `style="font-size:${sn(p).length > 12 ? 0.44 : 0.5}rem"` : ''}>${o.cap ? '<u>К</u>' : ''}${esc(sn(p))}</span>${o.no ? `<span class="xx">${o.no}</span>` : ''}</button>`;
}
const FTN = { L: 'Левая', R: 'Правая', B: 'Обе' },
  AGN = p => (p.e & 1 ? '≈ ' : '') + ageOf(p, G.d),
  HTN = p => (p.e & 4 ? '≈ ' : '') + p.ht;
function plCard(p, E) {
  const nm = p.pos[0] === 'GK' ? GKN : ATN,
    w = (v, a) => a[v >= 70 ? 0 : v >= 45 ? 1 : 2],
    e = E(p.id);
  return `<div class="pcd"><div class="row" style="align-items:flex-end;gap:.6rem"><img class="av ${PH[pkey(p)] ? 'pho' : ''}" alt="" ${bustLazy(p, 's', { c: uc(), w: 180, kw: 420, gk: p.pos[0] === 'GK' })}><div class="g" style="min-width:0;padding-bottom:.3rem"><div class="wd ell" style="font-size:.82rem">${esc(sn(p))}</div><div class="row sm" style="gap:.4rem;margin-top:.2rem">${rt(p.o)}${dyT(p)}<span class="ell">${p.pos.map(x => PN[x]).join(', ')}</span></div></div></div><div class="row sm fr"><span style="color:${vcol(e)}">${w(e, ['Свежий', 'Подустал', 'Устал'])}</span><span style="color:${vcol(p.mor)}">${w(p.mor, ['Счастлив', 'Спокоен', 'Недоволен'])}</span><span style="color:${vcol(p.shp)}">${w(p.shp, ['В тонусе', 'Набирает форму', 'Без практики'])}</span></div><div class="tc"><div>${p.at.map((v, i) => `<p><span>${nm[i]}</span><b>${v}</b></p>`).join('')}</div><div><p><span>Возраст</span><b>${AGN(p)}</b></p><p><span>Рост</span><b>${HTN(p)} см</b></p><p><span>Нога</span><b>${p.e & 16 ? '—' : FTN[p.ft]}</b></p><p><span>Матчи</span><b>${p.s[0]}</b></p><p><span>Голы+пасы</span><b>${p.s[1]}+${p.s[2]}</b></p><p><span>Оценка</span><b>${p.s[0] ? (p.s[6] / p.s[0]).toFixed(1).replace('.', ',') : '–'}</b></p></div></div></div>`;
}
const plMore = p =>
  `<div class="pd" style="padding-top:.6rem"><div class="tc one"><div><p><span>Потенциал</span><b>${potTxt(p)}</b></p><p><span>Цена</span><b>${money(valueOf(p, G.d))}</b></p><p><span>Зарплата</span><b>${money(p.w)} в нед.</b></p><p><span>Контракт</span><b>${p.loan ? 'аренда' : 'до ' + yr(p.ctr)}</b></p><p><span>Страна</span><b>${flag(p.nat)} ${natN(p.nat)}</b></p></div></div>${TX && TX.m ? '' : `<button class="b f" style="margin-top:.6rem" data-a="go:pl:${p.id}">Открыть профиль</button>`}</div>`;
function tacUI() {
  const t = TX.t,
    f = FORM[t.f],
    m = TX.m,
    k = uc(),
    ks = m ? MV.v.k[TX.i] : kitOf(k),
    cap = t.cap ?? t._cap;
  const E = id => {
    if (!m) return Math.round(fitNow(P(id)));
    const a = m.ag.find(a => a.id === id);
    return Math.round(a ? a.en : fitNow(P(id)));
  };
  const pit = `<div class="pit">${PITS}${f
    .map((s, i) => {
      const id = t.xi[i],
        p = id != null ? P(id) : null,
        y = ppY(s[1]),
        q = PRT + ((1 - PRT) * y) / 100,
        st = `left:${(50 + (s[2] - 0.5) * 97 * q).toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${Math.round(y)}`;
      return p
        ? ppc(p, {
            a: 'txT:x' + i,
            pos: s[0],
            pen: posPen(p, s[0]),
            e: E(id),
            ks,
            cap: p.id === cap,
            st,
            cl: TX.sel === 'x' + i ? 'sel' : '',
          })
        : `<button class="pp ${TX.sel === 'x' + i ? 'sel' : ''}" style="${st}" data-a="txT:x${i}"><span class="hd"><i class="po">${PN[s[0]]}</i></span><span class="nm">пусто</span></button>`;
    })
    .join('')}</div>`;
  let bd = '';
  if (TX.tab === 'sub') {
    const used = id => m && m.used.has(id);
    const bench = t.sub,
      rest = m
        ? []
        : uc()
            .sq.map(P)
            .filter(p => !t.xi.includes(p.id) && !bench.includes(p.id))
            .sort((a, b) => b.o - a.o);
    const sp = TX.sel ? P(TX.sel[0] === 'x' ? t.xi[+TX.sel.slice(1)] : +TX.sel.slice(1)) : null;
    const li = (id, kk) => {
      const p = P(id),
        un = used(id) || (!m && !avail(p));
      return ppc(p, {
        a: 'txT:' + kk + id,
        e: E(id),
        ks,
        cl: 'bn ' + (TX.sel === kk + id ? 'sel' : ''),
        dis: un,
        no: used(id) ? 'выходил' : inj(p) ? 'травма' : p.ban ? 'бан' : '',
      });
    };
    bd = `${sp ? plCard(sp, E) : `<p class="mut2 sm" style="padding:.7rem .8rem .2rem">Нажмите игрока на поле, затем того, на кого его заменить.</p>`}<div class="ph"><h3 class="g">Запасные игроки</h3>${m ? `<span class="sm mut2">Осталось замен: ${m.subsLeft[TX.i]}</span>` : ''}</div><div class="bng">${bench.map(i => li(i, 'b')).join('')}</div>${rest.length ? `<div class="ph"><h3>Вне заявки</h3></div><div class="bng">${rest.map(p => li(p.id, 'r')).join('')}</div>` : ''}`;
  } else if (TX.tab === 'form')
    bd = `<div class="pd chips" style="padding-top:.5rem">${FKEYS.map(x => `<button class="ch ${x === t.f ? 'on' : ''}" style="min-width:4.300rem;justify-content:center" data-a="txF:${x}">${x}</button>`).join('')}</div>`;
  else if (TX.tab === 'ins') {
    const seg = (k, n, o) =>
      `<div style="margin-bottom:.55rem"><span class="sm mut">${n}</span><div class="chips" style="margin-top:.15rem">${o.map((x, i) => `<button class="ch ${t[k] === i + 1 ? 'on' : ''}" data-a="txI:${k}:${i + 1}">${x}</button>`).join('')}</div></div>`;
    bd = `<div class="pd" style="padding-top:.4rem">${seg('mnt', 'Настрой', ['Оборона', 'Осторожно', 'Баланс', 'Атака', 'Штурм'])}${seg('prs', 'Прессинг', ['Низкий', 'Средний', 'Высокий'])}${seg('lin', 'Линия обороны', ['Глубокая', 'Средняя', 'Высокая'])}${seg('tmp', 'Темп', ['Спокойный', 'Обычный', 'Быстрый'])}${seg('wid', 'Ширина атаки', ['Узко', 'Обычно', 'Широко'])}${seg('pas', 'Передачи', ['Короткие', 'Разные', 'Длинные'])}</div>`;
  } else {
    const on = t.xi.filter(x => x != null).map(P);
    const sl = (k, n) =>
      `<label class="fl" style="margin-bottom:.5rem">${n}<select data-c="txR:${k}"><option value="">Автоматически</option>${on.map(p => `<option value="${p.id}" ${t[k] === p.id ? 'selected' : ''}>${esc(sn(p))} (${PN[p.pos[0]]}, удар ${p.at[1]}, пас ${p.at[2]})</option>`).join('')}</select></label>`;
    bd = `<div class="pd" style="padding-top:.4rem">${sl('cap', 'Капитан')}${sl('pen', 'Пенальти')}${sl('fk', 'Штрафные')}${sl('cor', 'Угловые')}</div>`;
  }
  if (TBL()) {
    const sub = TX.tab === 'sub',
      bench = t.sub,
      sp = sub && TX.sel ? P(TX.sel[0] === 'x' ? t.xi[+TX.sel.slice(1)] : +TX.sel.slice(1)) : null,
      rest = m
        ? []
        : uc()
            .sq.map(P)
            .filter(p => !t.xi.includes(p.id) && !bench.includes(p.id))
            .sort((a, b) => b.o - a.o),
      lt = (id, kk) => {
        const p = P(id),
          us = m && m.used.has(id),
          un = us || (!m && !avail(p));
        return ppc(p, {
          a: 'txT:' + kk + id,
          e: E(id),
          ks,
          cl: 'bn ' + (TX.sel === kk + id ? 'sel' : ''),
          dis: un,
          no: us ? 'выходил' : inj(p) ? 'травма' : p.ban ? 'бан' : '',
        });
      };
    const cp = sp || (cap != null ? P(cap) : null) || P(t.xi.find(x => x != null));
    return `<div class="col g" style="min-width:0;gap:.6rem">${pit}<div class="pan bnp"><div class="ph"><h3 class="g">Запасные игроки</h3><span class="sm mut2">${m ? `Осталось замен: ${m.subsLeft[TX.i]}` : 'Нажмите игрока на поле, затем того, на кого его заменить'}</span></div><div class="sc" data-k="bnp"><div class="bng">${bench.map(i => lt(i, 'b')).join('')}${rest.map(p => lt(p.id, 'r')).join('')}</div></div></div></div><div class="pan" style="width:17.5rem;flex:none">${m ? `<div class="tabs" style="height:2.4rem;flex:none">${TXT.map(([a, n]) => `<button class="${TX.tab === a ? 'on' : ''}" style="padding:0 .4rem;font-size:.74rem" data-a="txTab:${a}">${n}</button>`).join('')}</div>` : ''}<div class="sc" data-k="tx${TX.tab}">${sub ? (cp ? plCard(cp, E) + plMore(cp) : '') : bd}</div></div>`;
  }
  return `${pit}<div class="pan" style="width:15.4rem;flex:none">${m ? `<div class="tabs" style="height:2.2rem;flex:none">${TXT.map(([a, n]) => `<button class="${TX.tab === a ? 'on' : ''}" style="padding:0 .4rem;font-size:.7rem" data-a="txTab:${a}">${n}</button>`).join('')}</div>` : ''}<div class="sc" data-k="tx${TX.tab}">${bd}</div></div>`;
}
const txR = () => (TX.m ? MV.panel('tac') : render(1));
ACT.txTab = k => {
  TX.tab = k;
  txR();
};
ACT.txAuto = () => {
  const c = uc(),
    t = G.u.tac,
    f = bestForm(c),
    a = autoXI(c, f);
  Object.assign(t, a);
  TX.sel = null;
  render(1);
  toast('Выбран лучший состав, схема ' + f);
};
ACT.txF = f => {
  const t = TX.t,
    ids = t.xi.filter(x => x != null).map(P),
    F = FORM[f],
    xi = Array(11).fill(null),
    us = new Set();
  const gk = t.xi[0];
  if (gk != null) {
    xi[0] = gk;
    us.add(gk);
  }
  const ord = F.map((s, i) => i)
    .slice(1)
    .sort(
      (a, b) =>
        ids.filter(p => p.pos.includes(F[a][0])).length - ids.filter(p => p.pos.includes(F[b][0])).length
    );
  for (const i of ord) {
    const o = ids.filter(p => !us.has(p.id)).sort((a, b) => eff(b, F[i][0]) - eff(a, F[i][0]))[0];
    if (o) {
      xi[i] = o.id;
      us.add(o.id);
    }
  }
  for (let k = 0; k < 3; k++)
    for (let i = 1; i < 11; i++)
      for (let j = i + 1; j < 11; j++) {
        if (xi[i] == null || xi[j] == null) continue;
        const a = P(xi[i]),
          b = P(xi[j]);
        if (eff(a, F[j][0]) + eff(b, F[i][0]) > eff(a, F[i][0]) + eff(b, F[j][0]) + 0.01)
          [xi[i], xi[j]] = [xi[j], xi[i]];
      }
  t.f = f;
  t.xi = xi;
  TX.sel = null;
  if (TX.m) TX.m.retac(TX.i);
  txR();
};
ACT.txI = (k, v) => {
  TX.t[k] = +v;
  txR();
};
ACT.txR = (k, v) => {
  TX.t[k] = v === '' ? null : +v;
  if (!TX.m) fixTac();
  else TX.t['_' + k] = TX.t[k] ?? TX.t['_' + k];
  txR();
};
ACT.txT = k => {
  const s = TX.sel,
    t = TX.t,
    m = TX.m;
  if (s === k) {
    TX.sel = null;
    return txR();
  }
  if (s == null) {
    TX.sel = k;
    return txR();
  }
  const A = s[0],
    B = k[0],
    a = +s.slice(1),
    b = +k.slice(1);
  TX.sel = null;
  if (A === 'x' && B === 'x') {
    if (m && (t.xi[a] == null || t.xi[b] == null)) {
    }
    [t.xi[a], t.xi[b]] = [t.xi[b], t.xi[a]];
    if (m) m.retac(TX.i);
  } else if (A === 'x' || B === 'x') {
    const sl = A === 'x' ? a : b,
      id = A === 'x' ? b : a,
      src = A === 'x' ? B : A,
      o = t.xi[sl];
    if (m) {
      if (o == null) return toast('Удалённого игрока заменить нельзя.');
      const pg = P(id).pos[0] === 'GK',
        sg = FORM[t.f][sl][0] === 'GK';
      if (pg !== sg)
        return toast(
          pg ? 'Вратаря можно выпустить только в ворота.' : 'В ворота может выйти только вратарь.'
        );
      if (!m.doSub(TX.i, sl, id)) toast('Замены закончились.');
    } else {
      if (!avail(P(id))) return toast('Этот игрок сейчас недоступен.');
      t.xi[sl] = id;
      t.sub = t.sub.filter(x => x !== id);
      if (o != null && src === 'b') t.sub.push(o);
    }
  } else if (A !== B && !m) {
    const bi = A === 'b' ? a : b,
      ri_ = A === 'b' ? b : a;
    t.sub = t.sub.map(x => (x === bi ? ri_ : x));
  } else TX.sel = k;
  if (!m) fixTac();
  txR();
};
// ---------- training ----------
SCR.train = () => {
  const u = G.u,
    l = uc()
      .sq.map(P)
      .sort((a, b) => b.pt - b.o - (a.pt - a.o) || b.o - a.o);
  return `<div class="scr">${top_('Тренировки')}<div class="main"><div class="pan" style="width:15rem"><div class="sc"><div class="ph"><h3>Нагрузка</h3></div><div class="pd col">${[
    ['Лёгкая', 'Быстро восстанавливает силы. Готовность и рост ниже, травм меньше.'],
    ['Обычная', 'Баланс между восстановлением и развитием.'],
    ['Высокая', 'Развивает быстрее и держит готовность, но утомляет и повышает риск травм.'],
  ]
    .map(
      ([n, x], i) =>
        `<button class="b ${u.train === i ? 'p' : ''}" style="height:auto;padding:.5rem .7rem;white-space:normal;display:block;font-weight:400" data-a="trI:${i}"><b class="b6">${n}</b><br><span class="sm">${x}</span></button>`
    )
    .join(
      ''
    )}</div></div></div><div class="pan g"><div class="sc" data-k="tr"><table class="t"><tr><th>Игрок</th><th></th><th class="c">Рейт.</th><th>Потенциал</th><th style="width:9rem">Упор</th><th style="width:7.500rem">Новая позиция</th></tr>${l
    .map(
      p =>
        `<tr><td class="ell" style="max-width:9rem"><button data-a="go:pl:${p.id}" class="b6">${esc(sn(p))}</button>, ${ageOf(p, G.d)}</td><td>${ps(p.pos[0])}</td><td class="c">${rt(p.o)}</td><td class="sm">${potTxt(p)}</td><td><select data-c="trF:${p.id}" style="height:1.9rem;font-size:.76rem">${(p.pos[0] === 'GK' ? ['Равномерно', ...GKN] : FOC).map((x, i) => `<option value="${i}" ${(u.foc[p.id] || 0) === i ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td>${
          p.pos[0] === 'GK'
            ? ''
            : p.rt
              ? `<span class="sm">${PN[p.rt.pos]}, ещё ${p.rt.w} нед.</span>`
              : `<select data-c="trP:${p.id}" style="height:1.9rem;font-size:.76rem"><option value="">Нет</option>${POS.filter(
                  x => x !== 'GK' && !p.pos.includes(x) && posPen(p, x) <= 11
                )
                  .map(x => `<option value="${x}">${PN[x]}</option>`)
                  .join('')}</select>`
        }</td></tr>`
    )
    .join('')}</table></div></div></div></div>`;
};
ACT.trI = i => {
  G.u.train = +i;
  render();
};
ACT.trF = (i, v) => {
  G.u.foc[i] = +v;
  toast('План обновлён');
};
ACT.trP = (i, v) => {
  if (!v) return;
  const p = P(+i);
  p.rt = { pos: v, w: 4 + Math.round(posPen(p, v) * 0.9) };
  render();
};
SCR.med = () => {
  const l = uc()
    .sq.map(P)
    .filter(p => inj(p) || p.ban);
  return `<div class="scr">${top_('Лазарет и дисквалификации')}<div class="main"><div class="pan g"><div class="sc">${l.map(p => `<button class="li" data-a="go:pl:${p.id}">${face(p)}<span class="g"><b class="b6">${esc(pn(p))}</b><br><span class="sm mut">${inj(p) ? p.inj.n[0].toUpperCase() + p.inj.n.slice(1) : 'Дисквалификация'}</span></span><b>${inj(p) ? 'до ' + fd(p.inj.u) : p.ban + ' ' + plural(p.ban, 'матч', 'матча', 'матчей')}</b></button>`).join('') || '<p class="pd" style="padding-top:.8rem">Все здоровы и готовы играть.</p>'}</div></div></div></div>`;
};
// ---------- academy ----------
SCR.acad = () => {
  const u = G.u,
    yl = (y, b) =>
      `<div class="li"><span>${flag(y.nat)}</span><span class="g ell"><b class="b6">${esc(y.n)}</b>, ${((G.d - y.b) / 365.25).toFixed(1).replace('.', ',')}<br><span class="sm mut">потолок ${Math.max(y.o, y.pt - y.er)}–${Math.min(95, y.pt + Math.round(y.er / 2))}</span></span>${ps(y.pos[0])}${rt(y.o)}${b}</div>`;
  return `<div class="scr">${top_('Академия')}<div class="main"><div class="pan g"><div class="ph"><h3 class="g">Воспитанники</h3><span class="sm mut">${u.acad.length} из 16</span></div><div class="sc" data-k="ac">${
    u.acad
      .slice()
      .sort((a, b) => b.pt - a.pt)
      .map(y =>
        yl(
          y,
          `<button class="b p" style="padding:0 .6rem" data-a="acP:${y.id}">В основу</button><button class="b d" style="padding:0 .7rem" data-a="acX:${y.id}" aria-label="Отчислить">×</button>`
        )
      )
      .join('') || '<p class="pd">Пока никого нет.</p>'
  }</div></div>
 <div class="pan g"><div class="ph"><h3 class="g">На просмотре</h3><span class="sm mut">решение за 45 дней</span></div><div class="sc" data-k="pr">${
   u.prosp
     .slice()
     .sort((a, b) => b.pt - a.pt)
     .map(y => yl(y, `<button class="b p" data-a="prS:${y.id}">Подписать</button>`))
     .join('') ||
   '<p class="pd sm mut">Отправьте скаута в регион. Отчёты приходят в начале и середине месяца.</p>'
 }<div class="ph"><h3>Скауты</h3></div>${u.scouts.map((s, i) => `<div class="li"><span class="g"><b class="b6">${esc(s.n)}</b><br><span class="sm mut">Уровень ${s.l} из 5${s.r ? `, ${REG[s.r]}, до ${fds(s.u)}` : ''}</span></span>${s.r ? `<button class="b" data-a="scB:${i}">Отозвать</button>` : `<button class="b p" data-a="scG:${i}">Отправить</button>`}</div>`).join('')}${u.scouts.length < 3 ? `<div class="pd" style="padding-top:.6rem"><button class="b f" data-a="scH">Нанять скаута</button></div>` : ''}</div></div></div></div>`;
};
ACT.acP = i => {
  const p = promote(+i);
  if (!p) return toast('В составе уже 38 игроков.');
  if (dlNow()) return;
  toast(pn(p) + ' переведён в основу');
  render();
};
ACT.acX = i =>
  ask(
    'Отчислить игрока?',
    'Он покинет академию навсегда.',
    'Отчислить',
    () => {
      G.u.acad = G.u.acad.filter(y => y.id !== +i);
      render();
    },
    'd'
  );
ACT.prS = i => {
  const u = G.u;
  if (u.acad.length >= 16) return toast('Академия заполнена: 16 из 16.');
  const y = u.prosp.find(y => y.id === +i),
    k = Math.round((y.o * 900 + Math.max(0, y.pt - 70) * 9000) / 1e3) * 1e3;
  ask('Подписать в академию?', `${esc(y.n)}: подъёмные ${dot(money(k))}`, 'Подписать', () => {
    if (uc().tb < k) return toast('Не хватает бюджета.');
    uc().tb -= k;
    fin('youth', -k);
    u.prosp = u.prosp.filter(x => x !== y);
    u.acad.push(y);
    render();
  });
};
ACT.scB = i => {
  G.u.scouts[+i].r = null;
  render();
};
ACT.scG = i => {
  const s = G.u.scouts[+i];
  modal(
    `<h2>Куда отправить: ${esc(s.n)}</h2><label class="fl">Регион<select id="scr">${Object.entries(REG)
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join(
        ''
      )}</select></label><div class="row">${[3, 6, 9].map(m => `<button class="b p g" data-a="scGo:${i}:${m}">${m} ${plural(m, 'месяц', 'месяца', 'месяцев')}<br>${money(scoutCost(s.l, m))}</button>`).join('')}</div>`
  );
};
ACT.scGo = (i, m) => scSend(i, $('#scr').value, +m);
function scSend(i, r, m) {
  const s = G.u.scouts[+i],
    k = scoutCost(s.l, m);
  if (uc().tb < k) return toast('Не хватает бюджета.');
  uc().tb -= k;
  fin('youth', -k);
  s.r = r;
  s.u = G.d + m * 30;
  closeM();
  render();
  toast('Скаут отправился в поездку');
}
ACT.scH = () => {
  const c = [2, 3, 4, 5].map(l => ({ l, n: rndName(uc().dn), k: l * l * 9e4 }));
  ACT.hs = c;
  modal(
    `<h2>Нанять скаута</h2>${c.map((s, i) => `<button class="li" data-a="scHi:${i}"><span class="g"><b class="b6">${esc(s.n)}</b><br><span class="sm mut">Уровень ${s.l} из 5</span></span><b>${money(s.k)}</b></button>`).join('')}`
  );
};
ACT.scHi = i => {
  const s = ACT.hs[+i];
  if (uc().tb < s.k) return toast('Не хватает бюджета.');
  uc().tb -= s.k;
  fin('youth', -s.k);
  G.u.scouts.push({ n: s.n, l: s.l, r: null, u: 0 });
  closeM();
  render();
};
