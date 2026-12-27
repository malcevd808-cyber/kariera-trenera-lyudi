'use strict';
// ---------- search ----------
let SF = { q: '', pos: '', age: 45, o: 60, v: 0, lg: '', s: 'o', fr: 0 };
const VMX = [0, 1e6, 3e6, 7e6, 15e6, 30e6, 50e6, 80e6, 120e6];
function doSearch() {
  const q = normN(SF.q);
  let l = [];
  for (const p of G.pl) {
    if (!p || p.c === G.u.club) continue;
    if (q) {
      if (!normN(p.n).includes(q) && !(p.ru && normN(p.ru).includes(q))) continue;
    } else {
      if (SF.fr ? p.c != null : p.c == null) continue;
      if (p.o < SF.o) continue;
      if (SF.pos && !p.pos.includes(SF.pos)) continue;
      if (ageOf(p, G.d) > SF.age) continue;
      if (SF.lg && (p.c == null || C(p.c).lg !== SF.lg)) continue;
      if (SF.v && valueOf(p, G.d) > SF.v) continue;
      if (SF.tl && !p.tl && !(p.c != null && p.ctr - G.d < 370)) continue;
    }
    l.push(p);
  }
  const S = {
    o: (a, b) => b.o - a.o,
    p: (a, b) => b.pt - a.pt,
    a: (a, b) => b.b - a.b,
    v: (a, b) => valueOf(a, G.d) - valueOf(b, G.d),
    pos: (a, b) => POS.indexOf(a.pos[0]) - POS.indexOf(b.pos[0]) || b.o - a.o,
  };
  const n = l.length;
  l.sort(S[SF.s]);
  if (SF.r) l.reverse();
  return [n, l.slice(0, 70)];
}
const pRows = (l, x) =>
  `<table class="t"><tr><th></th><th>Игрок</th><th></th><th class="c">Возр.</th><th class="c">Рейт.</th><th>Клуб</th><th>Потенциал</th><th class="r">Цена</th></tr>${l.map(p => `<tr data-a="go:pl:${p.id}"><td style="width:2.600rem">${face(p)}</td><td class="ell b6" style="max-width:9rem">${flag(p.nat)} ${esc(sn(p))}</td><td>${ps(p.pos[0])}</td><td class="c num">${ageOf(p, G.d)}</td><td class="c">${rt(p.o)}</td><td class="ell sm" style="max-width:6.5rem">${p.c != null ? esc(cn(p.c)) : 'Свободен'}</td><td class="sm">${potTxt(p)}</td><td class="r num">${money(valueOf(p, G.d))}</td></tr>`).join('')}</table>`;
SCR.search = () => {
  const [n, l] = doSearch();
  return `<div class="scr">${top_(
    'Поиск игроков',
    `<span class="sm">${n} ${plural(n, 'игрок', 'игрока', 'игроков')}</span><select data-c="sf:s" style="width:9.500rem">${[
      ['o', 'По рейтингу'],
      ['p', 'По потенциалу'],
      ['a', 'Сначала молодые'],
      ['v', 'Сначала дешёвые'],
    ]
      .map(([k, x]) => `<option value="${k}" ${SF.s === k ? 'selected' : ''}>${x}</option>`)
      .join('')}</select>`
  )}<div class="main"><div class="pan" style="width:10.5rem;flex:none"><div class="sc pd col" data-k="sf" style="padding-top:.6rem"><input type="search" placeholder="Имя игрока" value="${esc(SF.q)}" data-c="sf:q"><label class="fl">Позиция<select data-c="sf:pos"><option value="">Любая</option>${POS.map(p => `<option value="${p}" ${SF.pos === p ? 'selected' : ''}>${PF[p]}</option>`).join('')}</select></label><label class="fl">Лига<select data-c="sf:lg"><option value="">Любая</option>${[...Object.keys(LG), ...Object.keys(POOL)].map(k => `<option value="${k}" ${SF.lg === k ? 'selected' : ''}>${lgN(k)}</option>`).join('')}</select></label><label class="fl">Рейтинг от<select data-c="sf:o">${[45, 55, 60, 65, 70, 75, 78, 80, 83, 85, 88].map(v => `<option ${SF.o === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="fl">Возраст до<select data-c="sf:age">${[18, 20, 21, 23, 25, 27, 30, 33, 45].map(v => `<option value="${v}" ${SF.age === v ? 'selected' : ''}>${v === 45 ? 'Любой' : v}</option>`).join('')}</select></label><label class="fl">Цена до<select data-c="sf:v">${VMX.map(v => `<option value="${v}" ${SF.v === v ? 'selected' : ''}>${v ? money(v) : 'Любая'}</option>`).join('')}</select></label><label class="row"><input type="checkbox" ${SF.fr ? 'checked' : ''} data-c="sf:fr"> Свободные агенты</label><label class="row"><input type="checkbox" ${SF.tl ? 'checked' : ''} data-c="sf:tl"> Контракт истекает</label></div></div><div class="pan g"><div class="sc" data-k="sr">${l.length ? pRows(l) : '<p class="pd" style="padding-top:.8rem">Никого не нашли. Смягчите фильтры.</p>'}</div></div></div></div>`;
};
ACT.sf = (k, v) => {
  SF[k] = ['q', 'pos', 'lg', 's'].includes(k) ? v : +v;
  U.sel.sr = null;
  render();
};
SCR.short = () => {
  const l = G.short.map(P).filter(Boolean);
  return `<div class="scr">${top_('Избранное')}<div class="main"><div class="pan g"><div class="sc">${l.length ? pRows(l) : '<p class="pd" style="padding-top:.8rem">Список пуст. Откройте профиль игрока и нажмите «В избранное».</p>'}</div></div></div></div>`;
};
SCR.listed = () => {
  const l = uc()
    .sq.map(P)
    .filter(p => p.tl || p.ll);
  return `<div class="scr">${top_('Выставлены на трансфер')}<div class="main"><div class="pan g"><div class="sc">${l.length ? pRows(l) : '<p class="pd" style="padding-top:.8rem">Никто не выставлен. Это можно сделать в профиле игрока.</p>'}</div></div></div></div>`;
};
SCR.tlog = () =>
  `<div class="scr">${top_('Все переходы')}<div class="main"><div class="pan g"><div class="sc"><table class="t"><tr><th>Дата</th><th>Игрок</th><th class="c">Рейт.</th><th>Откуда</th><th>Куда</th><th class="r">Сумма</th></tr>${
    G.tlog
      .slice(0, 120)
      .map(
        x =>
          `<tr class="${x.f === G.u.club || x.t === G.u.club ? 'me' : ''}" ${P(x.p) ? `data-a="go:pl:${x.p}"` : ''}><td class="sm">${fds(x.d)}</td><td class="b6 ell" style="max-width:10rem">${esc(SET.cyr && x.ru ? x.ru : x.n)}</td><td class="c">${rt(x.o)}</td><td>${x.f != null ? esc(cn(x.f)) : 'Свободный агент'}</td><td>${esc(cn(x.t))}</td><td class="r b6">${x.l ? 'аренда' : x.fee ? money(x.fee) : 'бесплатно'}</td></tr>`
      )
      .join('') || '<tr><td colspan="6">Переходов пока не было.</td></tr>'
  }</table></div></div></div></div>`;
// ---------- incoming offers ----------
SCR.offers = () =>
  `<div class="scr">${top_('Предложения по нашим игрокам')}<div class="main"><div class="pan g"><div class="sc">${
    G.offers
      .map(o => {
        const p = P(o.p),
          b = C(o.f);
        return `<div class="li" style="flex-wrap:wrap">${face(p)}<span class="g"><button class="b6" data-a="go:pl:${p.id}">${esc(pn(p))}</button> ${rt(p.o)}<br><span class="sm mut">«${esc(cn(b))}» ${o.t === 'loan' ? 'просит в аренду до конца сезона' : `предлагает <b>${money(o.fee)}</b>, наша оценка ${money(valueOf(p, G.d))}`}. Ответ до ${fds(o.x)}</span></span><button class="b p" data-a="ofY:${o.id}">Принять</button>${o.t === 'buy' ? `<button class="b" data-a="ofC:${o.id}">Торговаться</button><button class="b" data-a="ofB:${o.id}">С правом выкупа</button>` : ''}<button class="b d" data-a="ofN:${o.id}">Отказать</button></div>`;
      })
      .join('') ||
    '<p class="pd" style="padding-top:.8rem">Новых предложений нет. Выставьте игрока на трансфер, чтобы привлечь покупателей.</p>'
  }</div></div></div></div>`;
ACT.ofY = i => {
  const o = G.offers.find(x => x.id === +i),
    p = P(o.p);
  ask(
    o.t === 'loan' ? 'Отпустить в аренду?' : 'Продать игрока?',
    o.t === 'loan' ? `${esc(pn(p))} вернётся 30 июня.` : `${esc(pn(p))} уйдёт за ${dot(money(o.fee))}`,
    o.t === 'loan' ? 'Отпустить' : 'Продать',
    () => {
      const r = offerAct(+i, 'yes');
      if (r.ok && dlNow()) return;
      render();
      toast(r.x);
    }
  );
};
ACT.ofB = i => {
  const o = G.offers.find(x => x.id === +i);
  if (!o) return;
  const p = P(o.p),
    f = Math.round((o.fee * 0.88) / 1e5) * 1e5,
    v = Math.round((o.fee * 1.25) / 1e5) * 1e5,
    u = D(G.y + 2, 7, 1);
  ask(
    'Продать с правом выкупа?',
    `«${esc(cn(o.f))}» заплатит ${dot(money(f))} До ${fdy(u)} вы сможете вернуть игрока за ${dot(money(v))}`,
    'Продать',
    () => {
      const old = o.fee;
      o.fee = f;
      const r = offerAct(+i, 'yes');
      if (r.ok) (G.bb = G.bb || []).push({ p: p.id, v, u });
      else o.fee = old;
      if (r.ok && dlNow({ bb: v })) return;
      render();
      toast(r.x);
    }
  );
};
ACT.bbk = i => {
  const p = P(+i),
    b = (G.bb || []).find(x => x.p === p.id);
  if (!b) return;
  if (!winOpen(G.d)) return toast('Трансферное окно закрыто.');
  if (b.v > uc().tb) return toast('Не хватает бюджета.');
  if (uc().sq.length >= 38) return toast('В составе уже 38 игроков. Освободите место.');
  NG = {
    t: 'buy',
    p: p.id,
    pat: 4,
    st: 'player',
    log: [{ x: `Пункт о выкупе действует: ${dot(money(b.v))}` }],
    want: wantOf(p),
    deal: { fee: b.v },
    bb: 1,
  };
  G.bb = G.bb.filter(x => x !== b);
  ngP();
  ngGo();
};
ACT.ofN = i => {
  const r = offerAct(+i, 'no');
  render();
  toast(r.x);
};
ACT.ofC = i => {
  const o = G.offers.find(x => x.id === +i),
    v = valueOf(P(o.p), G.d),
    mx = Math.max(o.fee, v) * 2.2;
  ACT.cv = Math.round(Math.max(o.fee * 1.2, v * 1.1) / 1e5) * 1e5;
  modal(
    `<h2>Сколько просим за ${esc(sn(P(o.p)))}?</h2><p class="sm">Предложили ${money(o.fee)}, наша оценка ${dot(money(v))}</p>${rng('cvF', 'Сумма', ACT.cv, o.fee, mx, stepOf(mx), money)}<button class="b p" data-a="ofCo:${i}">Отправить</button>`
  );
};
ACT.cvF = v => {
  ACT.cv = +v;
};
ACT.ofCo = i => {
  const r = offerAct(+i, 'ctr', ACT.cv);
  closeM();
  if (r.ok && dlNow()) return;
  render();
  toast(r.x);
};
const stepOf = m => (m > 5e7 ? 5e5 : m > 1e7 ? 1e5 : m > 2e6 ? 5e4 : 1e4);
const RF = {};
function rng(k, n, v, a, b, s, f) {
  RF[k] = f;
  v = clamp(v, a, b);
  return `<div><div class="row"><span class="sm mut g">${n}</span><b class="big" style="font-size:0.891rem" id="v-${k}">${f(v)}</b></div><div class="row"><button class="b" style="min-width:2.35rem;padding:0" data-a="rs:${k}:-1" aria-label="Меньше">−</button><input type="range" id="r-${k}" min="${a}" max="${b}" step="${s}" value="${v}" data-i="rg:${k}"><button class="b" style="min-width:2.35rem;padding:0" data-a="rs:${k}:1" aria-label="Больше">+</button></div></div>`;
}
ACT.rg = (k, v) => {
  $('#v-' + k).textContent = RF[k](+v);
  ACT[k](v);
};
ACT.rs = (k, d) => {
  const r = $('#r-' + k);
  d > 0 ? r.stepUp() : r.stepDown();
  ACT.rg(k, r.value);
};
// ---------- negotiations ----------
let NG = null;
// one talk at a time: a finished or replaced one must not stay in the way back
const ngOff = () => (NAV = NAV.filter(x => x.s !== 'neg'));
const ngGo = () => {
  ngOff();
  go('neg');
};
ACT.buy = i => {
  const p = P(+i);
  if (G.ch && G.ch.nb && !G.ch.r) return toast('В этом вызове покупать игроков нельзя.');
  if (p.pre) return toast('Он уже подписал предконтракт с другим клубом.');
  if (uc().sq.length >= 38) return toast('В составе уже 38 игроков. Освободите место.');
  if (p.c != null && !winOpen(G.d)) return toast('Трансферное окно закрыто.');
  NG = p.c == null ? { t: 'free', p: p.id, pat: 4, st: 'player', log: [], want: wantOf(p) } : startBuy(+i);
  if (NG.no) {
    const x = NG.no;
    NG = null;
    ngOff();
    return modal(
      `<h2>Переговоры невозможны</h2><p>${x}</p><button class="b p" data-a="closeM">Понятно</button>`
    );
  }
  if (NG.st === 'player') ngP();
  else {
    NG.fee = Math.round((NG.ask * 0.85) / stepOf(NG.ask * 2)) * stepOf(NG.ask * 2);
    NG.pct = 0;
    NG.log = [{ x: `${esc(pn(p))} важен для нас. Рассчитываем получить около ${dot(money(NG.ask))}` }];
  }
  ngGo();
};
ACT.renew = i => {
  const p = P(+i);
  if ((p.nt || 0) > G.d) return toast('Игрок пока не хочет обсуждать контракт. Вернитесь позже.');
  NG = { t: 'ren', p: p.id, pat: 4, st: 'player', log: [], want: wantOf(p, 1) };
  ngP();
  ngGo();
};
function ngP() {
  const w = NG.want,
    p = P(NG.p);
  NG.w = Math.round((w.w * 0.95) / 500) * 500;
  NG.y = w.y;
  NG.role = w.role;
  NG.b = Math.round((w.b * 0.6) / 1e4) * 1e4;
  NG.log.push({
    x: `${NG.t === 'ren' ? 'Готов обсудить новый контракт' : 'Рад интересу вашего клуба'}. Хочу около ${money(w.w)} в неделю на ${w.y} ${plural(w.y, 'год', 'года', 'лет')}, роль: ${ROLES[w.role].toLowerCase()}.`,
  });
}
SCR.neg = () => {
  const n = NG,
    p = P(n.p),
    cl = n.st === 'club',
    end = n.st === 'dead' || n.st === 'done',
    mx = n.ask * 2,
    c = uc();
  const free = Math.max(0, wageCap() - wageBill(c));
  return `<div class="scr">${top_(n.t === 'ren' ? 'Новый контракт' : cl ? 'Переговоры с клубом' : 'Переговоры с игроком', `<span class="sm">Бюджет ${money(c.tb)}, свободно на зарплаты ${money(free)} в нед.</span>`)}<div class="main"><div class="pan" style="width:10.500rem"><div class="pd col" style="padding-top:.7rem;align-items:center">${face(p, 'l')}<b class="b6 c">${esc(pn(p))}</b><div class="row">${ps(p.pos[0])}${rt(p.o)}<span class="sm">${ageOf(p, G.d)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}</span></div><div class="sm c">${p.c != null ? esc(cn(p.c)) : 'Свободный агент'}<br>Оценка ${money(valueOf(p, G.d))}${n.t === 'ren' ? `<br>Сейчас ${money(p.w)} в нед.` : ''}</div><div class="row sm" style="width:100%">Терпение ${bar(n.pat * 25, vcol(n.pat * 25))}</div></div></div>
 <div class="pan g dk"><div class="sc pd col" data-k="ng" style="padding-top:.7rem">${n.log.map(l => `<div class="say ${l.u ? 'u' : ''}">${l.x}</div>`).join('')}</div></div>
 <div class="pan" style="width:16rem"><div class="sc pd col" style="padding-top:.6rem" data-k="nf">${
   end
     ? `<p>${n.st === 'done' ? 'Соглашение достигнуто.' : 'Переговоры завершены без результата.'}</p><button class="b p" data-a="ngEnd">Готово</button>`
     : cl
       ? `${rng('ngFee', 'Сумма', n.fee, 0, mx, stepOf(mx), money)}<label class="fl">Обмен на игрока<select data-c="ngSw"><option value="">Без обмена</option>${c.sq
           .map(P)
           .filter(q => !q.loan)
           .sort((a, b) => b.o - a.o)
           .map(
             q =>
               `<option value="${q.id}" ${n.swap === q.id ? 'selected' : ''}>${esc(sn(q))}, ${q.o} (${money(valueOf(q, G.d))})</option>`
           )
           .join(
             ''
           )}</select></label>${rng('ngPct', 'Процент от перепродажи', n.pct || 0, 0, 30, 5, v => v + '%')}<label class="row"><input type="checkbox" ${n.ins ? 'checked' : ''} data-c="ngIn"> Рассрочка: половина сейчас, половина 1 июля</label><button class="b p" data-a="ngClub">Сделать предложение</button><button class="b" data-a="dgBuy:${p.id}">Поручить директору</button>`
       : `${rng('ngW', 'Зарплата в неделю', n.w, 500, Math.max(n.want.w, p.w) * 2, 500, money)}${rng('ngY', 'Срок контракта', n.y, 1, 5, 1, v => v + ' ' + plural(v, 'год', 'года', 'лет'))}<label class="fl">Роль<select data-c="ngRo">${ROLES.map((r, i) => `<option value="${i}" ${n.role === i ? 'selected' : ''}>${r}</option>`).join('')}</select></label>${rng('ngB', 'Подписной бонус', n.b, 0, Math.max(n.want.b * 4, 1e5), 1e4, money)}<button class="b p" data-a="ngPl">Предложить контракт</button>`
 }${end ? '' : '<button class="b" data-a="back">Прервать</button>'}</div></div></div></div>`;
};
SCR.neg.after = () => {
  const e = $('.sc[data-k="ng"]');
  if (e) e.scrollTop = 1e6;
};
ACT.ngFee = v => {
  NG.fee = +v;
};
ACT.ngIn = v => {
  NG.ins = v ? 1 : 0;
};
ACT.ngPct = v => {
  NG.pct = +v;
};
ACT.ngSw = v => {
  NG.swap = v === '' ? null : +v;
  render(1);
};
ACT.ngW = v => {
  NG.w = +v;
};
ACT.ngY = v => {
  NG.y = +v;
};
ACT.ngRo = v => {
  NG.role = +v;
};
ACT.ngB = v => {
  NG.b = +v;
};
ACT.ngClub = () => {
  const n = NG,
    c = uc();
  if ((n.ins ? n.fee / 2 : n.fee) > c.tb) return toast('Сумма больше трансферного бюджета.');
  n.log.push({
    u: 1,
    x: `Предлагаем ${money(n.fee)}${n.swap != null ? ` и ${esc(sn(P(n.swap)))} в обмен` : ''}${n.pct ? `, плюс ${n.pct}% от перепродажи` : ''}${n.ins ? ', оплата в рассрочку' : ''}.`,
  });
  const r = clubReply(n, { fee: n.fee, swap: n.swap, pct: n.pct, ins: n.ins });
  n.log.push({ x: r.x });
  if (r.ok) {
    ngP();
    if (n.rv != null)
      n.log.push({ x: `И ещё: на меня вышел «${esc(cn(n.rv))}». Они зовут к себе. Убедите меня.` });
  }
  render();
};
ACT.ngPl = () => {
  const n = NG,
    c = uc(),
    p = P(n.p);
  if (n.b + (n.deal ? n.deal.fee * (n.deal.ins ? 0.5 : 1) : 0) > c.tb)
    return toast('Не хватает бюджета на бонус.');
  if (wageBill(c) - (p.c === c.i ? p.w : 0) + n.w > wageCap() * 1.02)
    return toast(
      'Превышен лимит зарплат. Освободите место в ведомости или перенесите бюджет в разделе «Финансы».'
    );
  n.log.push({
    u: 1,
    x: `${money(n.w)} в неделю, ${n.y} ${plural(n.y, 'год', 'года', 'лет')}, роль: ${ROLES[n.role].toLowerCase()}, бонус ${dot(money(n.b))}`,
  });
  const r = playerReply(n, { w: n.w, y: n.y, role: n.role, b: n.b });
  n.log.push({ x: r.x });
  if (r.ok) {
    if (n.t === 'ren') {
      p.w = n.w;
      p.ctr = D(yr(G.d) + n.y, 6, 30);
      p.mor = clamp(p.mor + 10, 5, 99);
      p.rl = n.role;
      p.tkc = 0;
      c.tb -= n.b;
      fin('sign', -n.b);
      fdCtr(p);
    } else finishBuy(n, { w: n.w, y: n.y, role: n.role, b: n.b });
    saveGame();
    if (n.t !== 'ren' && dlNow()) return;
  }
  render();
};
ACT.ngEnd = () => {
  const d = NG.st === 'done',
    p = NG.p;
  NAV.pop();
  render();
  if (d) toast(NG.t === 'ren' ? 'Контракт продлён' : pn(P(p)) + ' теперь в вашей команде');
};
ACT.loan = i => {
  if (G.ch && G.ch.nb && !G.ch.r) return toast('В этом вызове брать игроков нельзя.');
  if (!winOpen(G.d)) return toast('Трансферное окно закрыто.');
  const r = loanReq(+i);
  if (r.ok) {
    saveGame();
    if (dlNow()) return;
  }
  render();
  modal(
    `<h2>${r.ok ? 'Аренда согласована' : 'Отказ'}</h2><p>${r.x}</p><button class="b p" data-a="closeM">Понятно</button>`
  );
};
// ---------- inbox ----------
SCR.inbox = a => {
  const l = G.inbox,
    s = l.find(m => m.id === a.id) || l[0];
  if (s) s.r = 1;
  let act = '';
  if (s && s.a) {
    const t = s.a;
    if (t.t === 'offer')
      act = G.offers.some(o => o.id === t.id)
        ? '<button class="b p" data-a="go:offers">Рассмотреть</button>'
        : '<span class="sm mut">Предложение закрыто</span>';
    else if (t.t === 'acad') act = '<button class="b p" data-a="go:acad">В академию</button>';
    else if (t.t === 'gala') act = gaMail(t);
    else if (t.t === 'exp') act = '<button class="b p" data-a="go:squad">К составу</button>';
    else if (t.t === 'renew' && P(t.p) && P(t.p).c === G.u.club)
      act = `<button class="b p" data-a="renew:${t.p}">Обсудить контракт</button>`;
    else if (t.t === 'talk' && P(t.p)) {
      act = t.dn
        ? `<p class="b6">${t.dn}</p>`
        : `<div class="col">${TALK[t.k].map((x, i) => `<button class="b" style="justify-content:flex-start" data-a="talk:${s.id}:${i}">${x[0]}</button>`).join('')}</div>`;
    } else if (t.t === 'ev' && EVT[t.k])
      act = t.dn
        ? `<p class="b6">${esc(t.dn)}</p>`
        : `<div class="col">${EVT[t.k].o.map((x, i) => `<button class="b" style="justify-content:flex-start" data-a="evA:${s.id}:${i}">${x[0]}</button>`).join('')}</div>`;
    else if (t.t === 'job')
      act =
        t.x < G.d || t.dn
          ? '<span class="sm mut">Предложение истекло</span>'
          : `<button class="b p" data-a="job:${t.c}">Принять предложение</button>`;
  }
  return `<div class="scr">${top_('Почта', '<button class="b n" data-a="readAll">Прочитать все</button>')}<div class="main"><div class="pan" style="width:18rem"><div class="sc" data-k="in">${l.map(m => `<button class="li ${s && m.id === s.id ? 'on' : ''}" data-a="im:${m.id}"><span class="g" style="min-width:0"><span class="ell ${m.r ? '' : 'b6'}" style="display:block">${esc(m.t)}</span><span class="sm mut">${esc(m.f)}, ${fds(m.d)}</span></span>${m.r ? '' : '<span class="dot" style="min-width:.6rem;height:.6rem;padding:0"></span>'}</button>`).join('')}</div></div><div class="pan g"><div class="sc pd" style="padding-top:.8rem">${s ? `<h2>${esc(s.t)}</h2><p class="sm mut" style="margin:.25rem 0 .7rem">${esc(s.f)}, ${fdy(s.d)}</p><p style="margin-bottom:.9rem;max-width:32rem">${esc(s.x)}</p>${act}` : 'Сообщений нет.'}</div></div></div></div>`;
};
ACT.im = i => rep('inbox', { id: +i });
ACT.readAll = () => {
  G.inbox.forEach(m => (m.r = 1));
  render();
};
ACT.talk = (m, i) => {
  const s = G.inbox.find(x => x.id === +m);
  s.a.dn = TALK[s.a.k][+i][1](P(s.a.p));
  render();
};
ACT.job = c =>
  ask('Сменить клуб?', `Вы возглавите «${esc(cn(+c))}» и покинете «${esc(cn(uc()))}».`, 'Возглавить', () => {
    takeJob(+c);
    applyTheme();
    saveGame();
    home();
  });
