'use strict';
// ---------- the new look: common parts, the hub and the squad. Other screens are in nui2–nui5, see docs/novyy-vid.md ----------
// Works behind SET.nv until every screen is converted. All classes start with u-
// sel: chosen row of a list, side: redraws the right part for it, open: the second tap, act: button A, cur: list on the screen
const U = { sel: {}, side: {}, open: {}, act: {}, cur: 'sq', ch: [], sl: {}, pg: 0, dir: 0, tb: '' };
const UN = new Set();
const uNew = c => !!(SET.nv && UN.has(c.s));
// the old screen stays under the switch until the whole game is converted
function uReg(s, f, after) {
  const o = SCR[s];
  UN.add(s);
  SCR[s] = a => (SET.nv || !o ? f(a) : o(a));
  SCR[s].after = a => (SET.nv || !o ? after && after(a) : o.after && o.after(a));
}
const uRem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

// ---------- colours of the sections ----------
const USEC = {
  team: ['#2F4FC4', '#14235E', '#060818'],
  tr: ['#1B9C7C', '#0B463B', '#041110'],
  of: ['#59616F', '#262B34', '#0A0C10'],
};
const uMix = a => [a, mixc(a, '#05060C', 0.6), mixc(a, '#030408', 0.9)];
// which section owns a screen: team, tr, of, club (colour of the club), comp (colour of the tournament)
const USS = {
  squad: 'team',
  tac: 'team',
  train: 'team',
  acad: 'team',
  med: 'team',
  search: 'tr',
  short: 'tr',
  listed: 'tr',
  tlog: 'tr',
  offers: 'tr',
  neg: 'tr',
  dl: 'tr',
};
// the club whose colours are on the screen: in the menus it is the club of the last career
const uClub = () => (G ? uc() : Object.values(METAS).sort((a, b) => b.at - a.at)[0] || BASEC);
const uComp = k => uMix(stCol(compTh(k)?.a || uClub().c1).c1);
// black and white clubs get graphite with some light in it
const uSolid = c => {
  const a = stCol(c).c1;
  return a === '#22324A' ? '#46556C' : a;
};
function uSec(c) {
  if (c.s === 'hub') {
    if (c.a.t === 'team') return USEC.team;
    if (c.a.t === 'tr') return USEC.tr;
    if (c.a.t === 'off') return USEC.of;
    if (c.a.t === 'sea') return uComp(uc().lg);
  }
  if (c.s === 'pl') return P(c.a.id) && P(c.a.id).c === G.u.club ? USEC.team : USEC.tr;
  if (c.s === 'club') return uMix(uSolid(C(c.a.id)));
  if (c.s === 'psi' || c.s === 'pst') return uComp(psKey());
  if (c.s === 'match') return uComp(MV.f.k === 'FR' ? uc().lg : MV.f.k);
  if (c.s === 'newc' && NC.c) return uMix(uSolid(NC.c));
  const k = USS[c.s];
  if (USEC[k]) return USEC[k];
  if (k === 'comp') return uComp(stComp(c) || uc().lg);
  return uMix(uSolid(uClub()));
}
// panels of the old look that are still shown inside the new frame take the colour of the section
function uVars(c) {
  const s = uSec(c),
    r = document.documentElement.style,
    p = mixc(s[1], '#05070C', 0.55);
  compVars(null);
  r.setProperty('--pan', p + 'E8');
  r.setProperty('--panS', p);
}
const UFAC =
  '<svg viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true"><g fill="#fff"><path opacity=".07" d="M760 0 1280 0 1280 260 960 210Z"/><path opacity=".05" d="M960 210 1280 260 1280 610 1040 520Z"/><path opacity=".09" d="M520 0 760 0 960 210 640 330Z"/><path opacity=".04" d="M640 330 960 210 1040 520 780 640Z"/><path opacity=".06" d="M0 520 330 420 520 800 0 800Z"/><path opacity=".03" d="M330 420 640 330 780 640 520 800Z"/></g><g stroke="#fff" stroke-opacity=".12" fill="none"><path d="M520 0 640 330 330 420M640 330 780 640M960 210 1040 520 1280 610"/></g></svg>';

// ---------- text that must fit: the font size in rem for a width in rem ----------
const uMx = document.createElement('canvas').getContext('2d'),
  UFT = new Map();
function uFit(t, w, mx, f = '900 100px "Flex Wide"') {
  t = f[0] === '9' ? String(t).toUpperCase() : String(t);
  const k = f[0] + t;
  let r = UFT.get(k);
  if (!r) {
    uMx.font = f;
    r = uMx.measureText(t).width / 100;
    if (UFT.size > 400) UFT.clear();
    UFT.set(k, r);
  }
  return `font-size:${Math.min(mx, (w * 0.985) / r).toFixed(3)}rem`;
}

const uSty = (s = uSec(cur())) => `--a:${s[0]};--b:${s[1]};--c:${s[2]}`;

// ---------- frame of a screen ----------
// tabs: [[name, action, on, badge]], foot: [[letter, name, action]]
// pictures of the sections and of the useful buttons
const uSv = (d, w = 1.9) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,
  UIC = {
    main: '<path d="M3.500 11.500 12 4l8.500 7.500M5.800 9.800V20h12.400V9.800M10 20v-5.500h4V20"/>',
    in: '<rect x="3" y="5.500" width="18" height="13" rx="1.800"/><path d="m3.800 7 8.200 6.300L20.200 7"/>',
    team: '<path d="M8.500 4 3.500 6.500 5 11l2.200-.8V20h9.600v-9.800l2.200.8 1.500-4.500-5-2.500a3.500 3.500 0 0 1-7 0Z"/>',
    tr: '<path d="M4 8.500h14.500M15 5l3.500 3.500L15 12M20 15.500H5.500M9 12l-3.500 3.500L9 19"/>',
    sea: '<path d="M7.500 4h9v5.500a4.500 4.500 0 0 1-9 0ZM7.500 5.500H4.300c0 3 1.200 4.700 3.500 5M16.500 5.500h3.200c0 3-1.200 4.700-3.500 5M12 14v3.500M8.500 20h7M9.800 20c0-1.500.9-2.500 2.200-2.500s2.200 1 2.200 2.500"/>',
    klu: '<path d="M3 9.500c0-2 4-3.500 9-3.500s9 1.500 9 3.500-4 3.500-9 3.500-9-1.500-9-3.500ZM3 9.500V16c0 2 4 3.500 9 3.500s9-1.500 9-3.500V9.500M8 13v6M16 13v6"/>',
    off: '<rect x="3.500" y="8" width="17" height="11.500" rx="1.600"/><path d="M9 8V6.200C9 5.300 9.600 4.700 10.500 4.700h3c.9 0 1.500.6 1.500 1.500V8M3.500 12.800h17M12 11.800v2"/>',
    cal: '<rect x="4" y="5.500" width="16" height="14.500" rx="1.600"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
    tables: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>',
    feed: '<path d="M4.500 5h15a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H12L7.500 20v-3.500h-3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 9h8M8 12.300h5"/>',
    save: '<path d="M12 4v11M8 11.500l4 4 4-4M5 19.500h14"/>',
    set: '<path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9"/><circle cx="15.200" cy="7.500" r="2.200"/><circle cx="8.800" cy="16.500" r="2.200"/>',
    exit: '<path d="M14 4.500H6v15h8M10.500 12H20M17 8.800l3.200 3.200L17 15.200"/>',
    readAll: '<path d="m3.500 12.500 4 4L15 8M11.500 15.500l1.200 1L20.500 8"/>',
  };
const uUt = ([k, n, a, z]) => {
  const x = a.replace(/^go:/, '').split(':')[0];
  return `<button class="u-ut" data-a="${a}" aria-label="${n}" ${'XY'.includes(k) && k ? `data-pb="${k}"` : ''}>${uSv(UIC[x] || UIC.tables)}<span>${n}</span>${z ? `<i class="u-bd1">${z}</i>` : ''}</button>`;
};
// what to press: one line for a page, shown until «Понятно». SET.hs keeps the pages that are clear already
const UHN = {
  'hub.main':
    'Белая кнопка двигает время до следующего события. Справа задачи: выполните, заберите награду. Каждая пятая даёт подарок.',
  'hub.team': 'Нажмите на плитку, чтобы открыть её. «Тактика» здесь же, она работает и между матчами.',
  'hub.tr': 'Начните с поиска. Предложения других клубов приходят сюда и в почту.',
  'hub.sea': 'Таблицы, кубки, календарь и сборные. Плитка открывается одним нажатием.',
  'hub.klu': 'Здесь всё, что есть у клуба: база, стадион, штаб, форма и музей.',
  'hub.off': 'Здесь ваша работа: цели, деньги, карьера и вакансии.',
  inbox: 'Жёлтая точка: письмо ещё не прочитано. Во вкладке «Требуют ответа» ждут вашего решения.',
  squad: 'Нажмите на игрока, и справа появятся его данные. Нажмите ещё раз, и откроется профиль.',
  search: 'Выберите игрока слева. Кнопка «Начать переговоры» справа, фильтры сверху.',
  tac: 'Нажмите игрока на поле, потом того, на кого меняете. Схема и установки во вкладках сверху.',
  tkb: 'Выберите план сверху и смотрите на поле, что изменится. Нажмите игрока, чтобы заменить его.',
  nt: 'Здесь видно, кто из ваших игроков едет в сборную. Нажмите на игрока, чтобы оставить его дома или посмотреть матчи.',
  cal: 'Нажмите на день, чтобы увидеть матч. Кнопка «Перемотать» доведёт до этого дня.',
  pl: 'Слева то, что можно сделать с игроком. Вкладки сверху: развитие, карьера, контракт.',
  train: 'Выберите нагрузку и занятие. Чем выше нагрузка, тем больше усталость.',
  pre: '«Начать матч» покажет игру целиком, «Только моменты» голы и опасные атаки, «Рассчитать» сразу даст счёт.',
};
const uHnK = (c = cur()) => (c.s === 'hub' ? 'hub.' + (c.a.t || 'main') : c.s);
function uHnt() {
  const k = uHnK();
  if (!UHN[k] || SET.hn === 0 || (SET.hs || []).includes(k) || (typeof ADV !== 'undefined' && ADV.on))
    return '';
  return `<div class="u-hnt"><span>${UHN[k]}</span><button class="u-bt w" data-a="uHnO:${k}">Понятно</button></div>`;
}
ACT.uHnO = k => {
  SET.hs = [...(SET.hs || []).filter(x => x !== k), k];
  saveSet();
  $('.u-hnt')?.remove();
};
// on again: every hint is shown once more
ACT.stHn = () => {
  SET.hn = SET.hn === 0 ? 1 : 0;
  if (SET.hn) SET.hs = [];
  saveSet();
  render();
};
ACT.uHome = () => home();
// o.nv: a page of a section, the sections stay below and the useful buttons above.
// Any other page has «Назад» in the same place: the left upper corner
function uPage(o) {
  const s = uSec(cur()),
    k = o.k || cur().s + (cur().s === 'hub' ? '' : ':' + o.t),
    same = U.tb === k;
  U.tb = k;
  const mv = same && U.dir ? (U.dir > 0 ? 'u-ir' : 'u-il') : '';
  U.dir = 0;
  const F = (o.foot || [['B', 'Назад', 'back']]).filter(Boolean),
    bk = !o.nv && F.some(x => x[2] === 'back'),
    L = F.filter(x => x[2] !== 'back'),
    tabs = (o.tabs || []).filter(Boolean),
    on = tabs.find(x => x[2]),
    bar = o.nv
      ? `<nav class="u-tb u-nv">${tabs.map(([n, a, q, b], i) => `<button class="${q ? 'on' : ''}" data-a="${a}">${uSv(UIC[a === 'go:inbox' ? 'in' : a.split(':')[1]] || UIC.main)}<span>${n}</span>${b ? `<sup>${b > 99 ? '99' : b}</sup>` : ''}</button>`).join('')}</nav>`
      : '';
  return `<div class="ux ${o.nv ? 'u-nvp' : L.length ? '' : 'u-nf'} ${o.cls || ''}" style="--a:${s[0]};--b:${s[1]};--c:${s[2]}"><div class="u-bg">${UFAC}</div>${o.back || ''}<header class="u-hd">${bk ? `<button class="u-bk" data-a="back" aria-label="Назад">${uSv(UIBK, 2.6)}<span>Назад</span></button>${NAV.length > 2 ? `<button class="u-bk hm" data-a="uHome" aria-label="В главное меню">${uSv(UIC.main)}</button>` : ''}` : ''}${o.lg === 0 || (bk && !o.pic) ? '' : `<span class="u-lg">${o.pic || badge(o.lg || uClub())}</span>`}<h1>${o.nv && on ? on[0] : o.t}</h1>${!o.nv && tabs.length ? `<i class="u-dv"></i><nav class="u-tb">${tabs.map(([n, a, q, b]) => `<button class="${q ? 'on' : ''}" data-a="${a}">${n}${b ? `<sup>${b > 99 ? '99' : b}</sup>` : ''}</button>`).join('')}</nav>` : ''}<span class="u-sp"></span>${o.nv ? `<span class="u-uts">${L.map(uUt).join('')}</span>` : ''}${o.r || ''}</header><div class="u-bd ${mv}">${o.b}</div>${uHnt()}${
    o.nv
      ? bar
      : `<footer class="u-ft">${L.map(
          ([q, n, a]) =>
            `<button data-a="${a}" class="${n === 'Профиль' ? 'pri' : ''}" ${'XY'.includes(q) && q ? `data-pb="${q}"` : ''}>${q ? `<i>${q}</i>` : ''}${n}</button>`
        ).join('')}</footer>`
  }</div>`;
}
const UIBK = '<path d="M15 4.500 7.500 12l7.500 7.500"/>';
// which way the content moves when a tab changes
const uDir = (L, a, b) => (U.dir = Math.sign(L.indexOf(b) - L.indexOf(a)));

// ---------- list: thin lines, one highlight that travels between the rows ----------
const uRows = (L, o = {}) => `<div class="u-in">${L.length ? '<i class="u-hl"></i>' : ''}${L.join('')}</div>`;
function uMv(e, now) {
  const b = e && e.closest('.u-in'),
    h = b && b.querySelector('.u-hl');
  if (!h) return;
  b.querySelectorAll('.u-rw.on').forEach(x => x.classList.remove('on'));
  e.classList.add('on');
  if (now) h.classList.add('nt');
  h.style.height = e.offsetHeight + 'px';
  h.style.transform = `translateY(${e.offsetTop}px)`;
  h.style.opacity = 1;
  if (now) {
    h.offsetWidth;
    h.classList.remove('nt');
  }
}
const uMvAll = () =>
  document.querySelectorAll('.ux .u-in').forEach(b => {
    const e = b.querySelector('.u-rw.on');
    if (e) uMv(e, 1);
  });
// a tap selects a row, the second tap opens it. With a gamepad the focus selects and A opens the actions
function uPickRow(k, id) {
  id = +id;
  if (U.sel[k] === id) return;
  U.sel[k] = id;
  const e = app().querySelector(`[data-a="uRow:${k}:${id}"]`);
  if (e) uMv(e);
  if (U.side[k]) U.side[k](id);
}
ACT.uRow = (k, id) => {
  if (U.sel[k] !== +id) return uPickRow(k, id);
  if (NFO.on) return (U.act[k] || ACT.uActs)(id);
  (U.open[k] || (i => go('pl', { id: i })))(+id);
};
// the list with the chosen row on the left, the player and the numbers on the right. f(id) gives html of the right part
function uLink(k, f, who = P) {
  const put = id => {
    const e = $('#uSd');
    if (!e) return;
    e.innerHTML = f(id);
    e.classList.remove('u-sw');
    e.offsetWidth;
    e.classList.add('u-sw');
    uHero($('#uHr'), who(id));
  };
  U.side[k] = put;
  return () => {
    uMvAll();
    uSee();
    if (U.sel[k] != null) uHero($('#uHr'), who(U.sel[k]));
  };
}
// after a change of the order the chosen row is brought into view
function uSee() {
  const e = U.see && $('.u-sl .u-rw.on'),
    b = $('.u-sl');
  if (e)
    b.scrollTop =
      Math.round(e.offsetTop / e.offsetHeight - b.clientHeight / e.offsetHeight / 2 + 0.4) * e.offsetHeight;
  U.see = 0;
}
// takes the first row when the chosen one is not in the list any more
const uKeep = (k, L, id = x => x.id) => {
  if (!L.some(x => id(x) === U.sel[k])) U.sel[k] = L.length ? id(L[0]) : null;
  U.cur = k;
};
// list with titles. k: key, L: rows, id, lead: [[width, x => html]] before the name, nm: [title, x => html],
// x: what stands after the rows, c: [[key, title, x => html, width, class]], s: sorted key, r: turned over, a: action of the titles, e: text of an empty list
function uTab(o) {
  const g = `grid-template-columns:${(o.lead || []).map(x => x[0]).join('rem ')}${o.lead && o.lead.length ? 'rem ' : ''}minmax(0,1fr) ${o.c.map(x => x[3]).join('rem ')}${o.c.length ? 'rem' : ''}`,
    id = o.id || (x => x.id),
    act = o.act || (x => `uRow:${o.k}:${id(x)}`),
    cl = (q, x) => `${x === undefined ? 'c' : x} ${o.s === q ? 'sr' : ''}`;
  return `<div class="u-ls ${o.cls || ''}"><div class="u-rh" style="${g}">${(o.lead || []).map(x => `<span>${x[2] || ''}</span>`).join('')}<span>${o.nm[0]}</span>${o.c
    .map(([q, n, , , x]) =>
      o.a && q
        ? `<button class="${cl(q, x)}" data-a="${o.a}:${q}">${n}${o.s === q ? `<i>${o.r ? '▴' : '▾'}</i>` : ''}</button>`
        : `<span class="${cl(q, x)}">${n}</span>`
    )
    .join('')}</div><div class="sc u-sl" data-k="${o.sk || o.k}">${
    o.L.length
      ? uRows(
          o.L.map(
            (x, i) =>
              `${o.g ? o.g(x, i) : ''}<button class="u-rw ${id(x) === U.sel[o.k] ? 'on pri' : ''} ${o.rc ? o.rc(x) : ''}" style="${g}" data-a="${act(x)}">${(o.lead || []).map(y => y[1](x)).join('')}<span class="u-nm">${o.nm[1](x)}</span>${o.c.map(([q, , f, , z]) => `<span class="${cl(q, z)}">${f(x)}</span>`).join('')}</button>`
          )
        ) + (o.x || '')
      : `<p class="u-em">${o.e || 'Список пуст.'}</p>`
  }</div></div>`;
}
// free width for the name in such a list, rem
const uNw = o =>
  uLw() - (o.lead || []).reduce((a, x) => a + x[0] + 0.4, 0) - o.c.reduce((a, x) => a + x[3] + 0.4, 0) - 0.2;
const uNm = (n, w, sub) => `<span class="ell" style="${uNs(n, w)}">${esc(n)}</span>${sub || ''}`;
function uFoc(e) {
  if (!e.classList.contains('u-rw')) return;
  const [a, k, id] = (e.dataset.a || '').split(':');
  if (a === 'uRow') uPickRow(k, id);
  else uMv(e);
}
// the hints with letters belong to the gamepad: a finger hides them
document.addEventListener(
  'pointerdown',
  () => {
    if (!NFO.on) return;
    NFO.on = false;
    document.body.classList.remove('pad');
    if (NFO.e) NFO.e.classList.remove('foc');
    NFO.e = null;
  },
  true
);

// ---------- own list of choices instead of the system one. L: [{n name, s note, on, bad, f}] ----------
function uSheet(t, L, sub) {
  U.ch = L.map(x => x.f);
  modal(
    `<div class="u-st"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="u-no" data-a="closeM" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="u-so">${L.map((x, i) => `<button class="u-op ${x.on ? 'on' : ''} ${x.bad ? 'bad' : ''} ${i ? '' : 'pri'}" data-a="uCh:${i}"><span>${x.n}</span>${x.s ? `<small>${x.s}</small>` : ''}${x.on ? '<i></i>' : ''}</button>`).join('')}</div>`
  );
  $('.modal').classList.add('u-md');
  const e = $('.u-op.on');
  if (e && L.length > 6) e.scrollIntoView({ block: 'center' });
}
ACT.uCh = i => {
  const f = U.ch[+i];
  closeM();
  if (f) f();
};
// a field that opens the list of choices. L: [[value, name, note]] or a function that gives it, f: what to do with the value
function uSel(k, t, v, L, f, o = {}) {
  U.sl[k] = { t, v, L, f };
  const x = o.n === undefined ? (typeof L === 'function' ? L() : L).find(y => y[0] === v) : [v, o.n];
  return `<button class="${o.c || 'u-fl'} ${o.on ? 'on' : ''}" data-a="uSl:${k}">${o.t === 0 ? '' : `<span>${t}</span>`}<b class="ell">${x ? x[1] : '–'}</b><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.500 6 6l4.500-4.500" fill="none" stroke="currentColor" stroke-width="1.800"/></svg></button>`;
}
ACT.uSl = k => {
  const s = U.sl[k];
  uSheet(
    s.t,
    (typeof s.L === 'function' ? s.L() : s.L).map(([v, n, x]) => ({
      n,
      s: x,
      on: v === s.v,
      f: () => s.f(v),
    }))
  );
};
// a switch: k is the action, it gets 1 or 0
const uTg = (a, n, on, sub) =>
  `<button class="u-tg ${on ? 'on' : ''}" data-a="${a}:${on ? 0 : 1}"><span>${n}${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`;
// a slider with a big number. f shows the value, ACT[k] takes it
function uRng(k, n, v, a, b, s, f) {
  RF[k] = f;
  v = clamp(v, a, b);
  return `<div class="u-ra"><span>${n}</span><b class="wd" id="v-${k}">${f(v)}</b><button data-a="rs:${k}:-1" aria-label="Меньше">−</button><input type="range" id="r-${k}" min="${a}" max="${b}" step="${s}" value="${v}" data-i="rg:${k}"><button data-a="rs:${k}:1" aria-label="Больше">+</button></div>`;
}
const uSeg = (L, a, v) =>
  `<span class="u-sg">${L.map(([q, n]) => `<button class="${v === q ? 'on' : ''}" data-a="${a}:${q}">${n}</button>`).join('')}</span>`;
// lines «name – value»
const uF3 = L =>
  `<div class="u-f3">${L.filter(Boolean)
    .map(([n, v, c]) => `<div><b class="wd ${c || ''}">${v}</b><span>${n}</span></div>`)
    .join('')}</div>`;
const uBar = (n, v, x) =>
  `<div class="u-br"><span>${n}</span><b>${x || Math.round(v)}</b><i><u style="transform:scaleX(${clamp(v, 0, 100) / 100})"></u></i></div>`;
// a card with one number: [action, number, title, fact]
const uTc = (a, v, t, s, x = {}) =>
  `<button class="u-tc ${x.c || ''}" data-a="${a}">${x.i || `<b class="wd u-tv" style="${uFit(v, TN(4.1, 5.9), TN(1.7, 2.6))}">${v}</b>`}<span><b class="wd">${t}</b><small>${s}</small></span></button>`;

// ---------- rating without a coloured box ----------
const uDm = (v, d) =>
  `<span class="u-dm"><b>${v}</b>${d ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</span>`;
const uCh = d => `<em class="u-d ${d > 0 ? 'up' : 'dn'}">${d ? (d > 0 ? '+' : '−') + Math.abs(d) : ''}</em>`;

// ---------- the big player: drawn straight on a canvas, fades into the colour of the section ----------
const UH = new Map();
// p.kt: colours of the kit for this match
const uHo = (p, w, bk) => ({
  w,
  gk: p.pos[0] === 'GK',
  ...(p.kt ? { k: p.kt } : {}),
  ...(bk ? { no: p.no || '', nm: sn(p) } : {}),
});
// p.cl: the club when there is no career yet
const uKc = p => p.cl || (p.c != null ? C(p.c) : NOC);
function uHeroEl(p, w, col, bk) {
  const c = uKc(p),
    z = bk ? 'b' : 'h',
    o = uHo(p, w, bk);
  if (!buOn()) {
    const i = new Image();
    i.src = kitImg(bk ? 'back' : 'bust', c, { ...o, w: 620 });
    i.alt = '';
    i.classList.add('u-ks');
    return i;
  }
  if (!KC.has('uh')) {
    UH.clear();
    KC.set('uh', 1);
  }
  const k = buKey(p, c, z, o) + col;
  let cv = UH.get(k);
  if (cv) {
    UH.delete(k);
    UH.set(k, cv);
    return cv;
  }
  cv = buDraw(p, c, z, o);
  if (!col) {
    if (UH.size > 7) UH.delete(UH.keys().next().value);
    UH.set(k, cv);
    return cv;
  }
  const x = cv.getContext('2d'),
    H = cv.height;
  let g = x.createLinearGradient(0, H * 0.5, 0, H);
  g.addColorStop(0, col + '00');
  g.addColorStop(0.42, col + 'B0');
  g.addColorStop(1, col + 'F5');
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = g;
  x.fillRect(0, H * 0.5, cv.width, H * 0.5);
  g = x.createLinearGradient(0, H * 0.72, 0, H * 0.985);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, '#000');
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = g;
  x.fillRect(0, H * 0.72, cv.width, H * 0.28);
  if (UH.size > 7) UH.delete(UH.keys().next().value);
  UH.set(k, cv);
  return cv;
}
const uHas = (p, w, col, bk) =>
  buOn() && KC.has('uh') && UH.has(buKey(p, uKc(p), bk ? 'b' : 'h', uHo(p, w, bk)) + col);
// the first figure is heavy: pictures are unpacked aside and the work is cut into short steps, so taps are not delayed
let uDc = null;
const uDec = () =>
  (uDc =
    uDc ||
    Promise.all([KBASE, ...Object.values(BUB.calm)].map(i => (i.decode ? i.decode().catch(() => 0) : 0))));
const uTick = () => new Promise(r => setTimeout(r, 0));
const uHw = () => TN(360, 700);
// while the hub is on the screen the kit of the club is prepared for the lists
let uWk = '';
async function uWarm() {
  if (!buOn()) return;
  const c = uc(),
    k = [c.i, c.c1, c.c2, c.pat].join(),
    W = Math.round(76 * KS()),
    H = Math.round(uHw() * KS());
  if (uWk === k) return;
  uWk = k;
  await new Promise(r => setTimeout(r, 500));
  await uDec();
  for (const f of [
    () => buData('s', W, W),
    () => buAtlas(kitOf(c), c, null, '', '', 0.5),
    () => buAtlas(GKK(c), c, null, '', '', 0.5),
    () => buAtlas(kitOf(c), c, null, '', '', 1),
    () => buData('h', H, H),
  ]) {
    await new Promise(r => setTimeout(r, 40));
    if (!G || cur().s === 'match') return (uWk = '');
    f();
  }
}
// col: the colour the figure fades into, '' leaves it as it is
async function uHero(box, p, col = uSec(cur())[2], bk) {
  if (!box) return;
  const id = p ? p.id + (bk ? 'b' : '') : '',
    w = uHw(),
    ok = () => box.isConnected && box.dataset.p === id;
  if (box.dataset.p === id) return;
  box.dataset.p = id;
  const still = !box.children.length && (!p || uHas(p, w, col, bk));
  if (p && buOn() && !uHas(p, w, col, bk)) {
    const c = uKc(p),
      W = Math.round(w * KS());
    await uDec();
    for (const f of [
      () => buData(bk ? 'b' : 'h', W, bk ? Math.round((W * BUV.b.h) / BUV.b.w) : W),
      () => buAtlas(p.kt || (p.pos[0] === 'GK' ? GKK(c) : kitOf(c)), c, null, '', '', 1),
      () => uHeroEl(p, w, col, bk),
    ]) {
      await uTick();
      if (!ok()) return;
      f();
    }
  }
  const old = [...box.children],
    n = p ? uHeroEl(p, w, col, bk) : null;
  old.forEach(e => e !== n && e.classList.add('u-ho'));
  if (n) {
    n.classList.remove('u-ho');
    n.classList.toggle('u-hn', !still);
    box.appendChild(n);
  }
  setTimeout(() => old.forEach(e => e !== n && e.parentNode === box && e.remove()), 210);
}

// ---------- what can be done with a player: [name, action, dangerous] ----------
function uActs(p) {
  const i = p.id;
  if (p.c !== G.u.club) {
    const b = (G.bb || []).find(x => x.p === i && x.u > G.d);
    return [
      b && [`Выкупить за ${money(b.v)}`, 'bbk:' + i],
      [p.c == null ? 'Предложить контракт' : 'Начать переговоры', 'buy:' + i],
      p.c != null && winOpen(G.d) && !p.loan && ['Поручить директору', 'dgBuy:' + i],
      p.c != null && ['Взять в аренду', 'loan:' + i],
      p.c != null && p.ctr - G.d < 185 && mo(G.d) < 7 && !p.loan && ['Предконтракт', 'prec:' + i],
      [G.short.includes(i) ? 'Убрать из избранного' : 'В избранное', 'fav:' + i],
    ].filter(Boolean);
  }
  if (p.loan) return [['Прервать аренду', 'rel:' + i, 1]];
  return [
    ['Новый контракт', 'renew:' + i],
    [p.tl ? 'Снять с трансфера' : 'Выставить на продажу', 'tl:' + i],
    [p.ll ? 'Не отдавать в аренду' : 'Отдать в аренду', 'll:' + i],
    G.u.tac.cap === i ? null : ['Сделать капитаном', 'tcap:' + i],
    ['Расторгнуть контракт', 'rel:' + i, 1],
  ].filter(Boolean);
}
const uDo = a => {
  const [x, ...r] = a.split(':');
  ACT[x](...r, null);
};
ACT.uActs = id => {
  const p = P(+id || U.sel[U.cur]);
  if (!p) return;
  uSheet(
    esc(sn(p)),
    [['Открыть профиль', 'go:pl:' + p.id], ...uActs(p)].map(([n, a, bad]) => ({ n, bad, f: () => uDo(a) })),
    `${p.pos.map(x => PF[x]).join(', ')}`
  );
};
ACT.uPl = () => U.sel[U.cur] != null && P(U.sel[U.cur]) && go('pl', { id: U.sel[U.cur] });

// ---------- hub ----------
const UTABS = ['main', 'team', 'tr', 'sea', 'off'];
const uDay = d => `${WDN[wdi(d)]}, ${fd(d)}`;
// width of the left column in rem: on a phone it depends on the screen
const uCw = () => (TBL() ? 25.8 : clamp((innerWidth / uRem()) * 0.607 - 3.9, 17, 27));
function uCenL() {
  const c = uc(),
    f = userFx() || nextFx(c.i, G.d),
    td = f && f.d === G.d && !f.s,
    T = tasks(),
    W = uCw(),
    cl = f ? [C(f.h), C(f.a)] : null,
    n = f ? f.d - G.d : 0, // days left
    pos = i =>
      (LG[f.k] || (EUR[f.k] && typeof f.r === 'number')) && G.tb[f.k][cl[i].i] && G.tb[f.k][cl[i].i][0]
        ? `${posIn(f.k, cl[i].i)}-й`
        : '';
  const pp = f ? [pos(0), pos(1)] : [],
    nw = W - TN(6.6, 9.4) - (pp[0] || pp[1] ? 2.4 : 0),
    nf = f ? uFit([cn(cl[0]), cn(cl[1])].sort((a, b) => b.length - a.length)[0], nw, TN(0.98, 1.1)) : '';
  return `<div class="u-dy"><span class="wd">${uDay(G.d - 1)}</span><h1 class="wd" style="${uFit(uDay(G.d), W, TN(1.5, 1.75))}">${uDay(G.d)}</h1><span class="wd">${uDay(G.d + 1)}</span></div>${
    f
      ? `<div class="u-nx">${td ? 'Матч сегодня' : n === 1 ? 'Следующая встреча завтра' : `Следующая встреча через ${n} ${plural(n, 'день', 'дня', 'дней')}`}</div><div class="u-cm">${compPic(f.k)}<b>${kName(f.k)}</b><span class="ell">${fd(f.d)}${rName(f) ? ', ' + rName(f) : ''}${TBL() ? '' : td ? ', сегодня' : n === 1 ? ', завтра' : `, через ${n} ${plural(n, 'день', 'дня', 'дней')}`}</span></div><div class="u-vs">${badge(cl[0])}${badge(cl[1])}<div>${[0, 1].map(i => `<div><b class="wd" style="${nf}">${esc(cn(cl[i]))}</b>${pp[i] ? `<span>${pp[i]}</span>` : ''}</div>`).join('')}</div></div>`
      : '<div class="u-nx">Сезон завершён</div><p class="u-em">Итоги подведут 1 июля.</p>'
  }<div class="u-bs">${
    ADV.on
      ? '<button class="u-bt w pri" data-a="advStop">Остановить расчёт</button>'
      : td
        ? '<button class="u-bt w pri" data-a="go:pre">Перейти к матчу</button><button class="u-bt" data-a="simM">Рассчитать</button>'
        : '<button class="u-bt w pri" data-a="adv">Продолжить</button><button class="u-bt" data-a="day">+1 день</button><button class="u-bt" data-a="go:skip">Перемотать</button>'
  }</div><div class="u-tl">${
    T.length
      ? uRows(
          T.map(
            (t, i) =>
              `<button class="u-rw ${i ? '' : 'on'}" data-a="${t.a}">${tic(t.i, t.h)}<span class="ell">${esc(t.t)}</span></button>`
          )
        )
      : '<p class="u-em">Все дела сделаны.</p>'
  }</div>`;
}
// cards on the right: news, league table, the coming days and the cup, turned over by a swipe
function uCards() {
  const c = uc(),
    k = c.lg,
    tb = table(k),
    me = tb.findIndex(x => x.c === c.i),
    f = userFx() || nextFx(c.i, G.d),
    tk = f && f.k !== 'FR' ? f.k : k,
    A = [],
    hd = (b, t, s) =>
      `<span class="u-ch">${b}<span><b class="ell">${t}</b>${s ? `<small class="ell">${s}</small>` : ''}</span></span>`;
  const nw = newsL().map(n => {
    const s = n.cr && n.cr[2],
      two = n.cr && n.cr.length > 1,
      // the match of our club is shown with the player who is in the best form now
      m = s ? G.fx[+n.a.split(':')[1]] : null,
      p = n.b || (s ? c.sq.map(P).sort((a, b) => (b.fm || 0) - (a.fm || 0) || b.o - a.o)[0] : null);
    if (n.a === 'go:cal' && userFx()) n.h = 'Матч сегодня';
    return `<button class="u-cd" data-a="${n.a}">${hd(badge(c), esc(n.src), fd(m ? m.d : G.d))}<span class="u-cp ${p ? 'pl' : ''}" ${p ? `data-hero="${p.id}"` : ''}>${n.i ? nwImg(n.i) : ''}${p ? '<span class="u-hr"></span>' : n.a.startsWith('go:inbox') ? '' : `<span class="u-cc">${badge(n.cr[0])}${two ? badge(n.cr[1]) : ''}</span>`}<span class="u-cb">${s ? `<b class="wd u-sc1">${n.cr[2]}</b><b class="wd" style="${uFit(cn(n.cr[0]) + ' – ' + cn(n.cr[1]), TN(13.6, 15.8), TN(0.7, 0.72))}">${esc(cn(n.cr[0]))} – ${esc(cn(n.cr[1]))}</b>` : `<b class="wd" style="${uFit(n.h, TN(13.6, 15.8), TN(1.05, 1.3))}">${esc(n.h)}</b>`}</span></span><span class="u-cx">${m ? `${n.h}. ${kName(m.k)}${rName(m) ? ', ' + rName(m) : ''}. ${n.b ? `Хет-трик: ${esc(sn(p))}.` : `В лучшей форме сейчас ${esc(sn(p))}.`}` : esc(n.x)}</span></button>`;
  });
  const N = TN(7, 7),
    s0 = clamp(me - ((N / 2) | 0), 0, Math.max(0, tb.length - N));
  A.push(
    `<button class="u-cd" data-a="go:tables:${k}">${hd(compPic(k) || badge(c), kName(k), `${me + 1}-е место, ${tb[me].pts} ${plural(tb[me].pts, 'очко', 'очка', 'очков')}`)}<span class="u-ct">${tb
      .slice(s0, s0 + N)
      .map(
        (x, i) =>
          `<span class="${x.c === c.i ? 'me' : ''}"><i>${s0 + i + 1}</i>${badge(C(x.c))}<span class="ell">${esc(cn(x.c))}</span><i>${x.p}</i><b>${x.pts}</b></span>`
      )
      .join('')}</span></button>`
  );
  let o = '';
  for (let i = 0; i < TN(7, 7); i++) {
    const d = G.d + i,
      m = fxOn(d).find(f => f.h === c.i || f.a === c.i),
      op = m && (m.h === c.i ? m.a : m.h);
    o += `<span class="${i ? '' : 'me'}"><i>${wd(d)} ${dm(d)}</i>${m ? `${badge(C(op))}<span class="ell">${esc(cn(op))}</span><b>${m.s ? m.s[0] + ':' + m.s[1] : m.n ? 'нейтр.' : m.h === c.i ? 'дома' : 'в гостях'}</b>` : `<span></span><span class="ell">${d === D(yr(d), 9, 1) || d === D(yr(d), 2, 2) ? 'Конец трансферного окна' : i ? '' : 'сегодня'}</span>`}</span>`;
  }
  A.push(
    `<button class="u-cd" data-a="go:cal">${hd(badge(c), 'Ближайшие дни', 'Календарь')}<span class="u-ct d">${o}</span></button>`
  );
  A.push(
    `<button class="u-cd" data-a="${LG[tk] || EUR[tk] ? 'go:tables:' + tk : G.cp[tk] ? 'go:cups:' + tk : isPst(tk) ? 'go:pst' : 'go:cal'}">${hd(compPic(tk) || badge(c), kName(tk), LG[tk] ? (tb[me].p ? `${me + 1}-е место, ${tb[me].pts} ${plural(tb[me].pts, 'очко', 'очка', 'очков')}` : G.u.goals[0].x) : EUR[tk] && f && typeof f.r === 'number' ? (G.tb[tk][c.i][0] ? posIn(tk, c.i) + '-е место' : 'общий этап') : (f && RN[f.r]) || 'финал')}<span class="u-cu">${tro(tk)}</span></button>`
  );
  // the feed goes first. In the first days of an old career it is still empty, then the news stay
  fdFlush();
  const F = (G.feed || [])
    .filter(o => o.k !== 'tow')
    .slice(0, 6)
    .map(fdCard);
  return (F.length ? [F[0], ...A, ...F.slice(1)] : [nw[0], ...A, ...nw.slice(1)]).filter(Boolean);
}
let uHubH = t => {
  const n = unread();
  return {
    nv: 1,
    t: 'Карьера',
    tabs: [
      ['Центр', 'tab:main', t === 'main'],
      ['Почта', 'go:inbox', 0, n],
      ['Команда', 'tab:team', t === 'team'],
      ['Трансферы', 'tab:tr', t === 'tr', G.offers.length],
      ['Сезон', 'tab:sea', t === 'sea'],
      ['Офис', 'tab:off', t === 'off'],
    ],
    r: `<span class="u-mn"><b>${money(uc().tb)}</b><small>${t === 'main' ? 'бюджет' : fdy(G.d)}</small></span>`,
    foot: [
      ['X', 'Календарь', 'go:cal'],
      ['Y', 'Таблица лиги', 'go:tables:' + uc().lg],
      t === 'main' && ['', 'Лента', 'go:feed'],
      t === 'off' && ['', 'Сохранить', 'save'],
      ['', 'Настройки', 'go:set'],
      ['', 'Выйти', 'exit'],
    ],
  };
};
// tabs of the hub that are made of cards: the big one on the left and the small ones on the right
const UHT = {};
function uHub(a) {
  const o = uHubH(a.t);
  if (UHT[a.t]) return uPage({ ...o, cls: 'u-tls', b: UHT[a.t]() });
  if (a.t !== 'main') return uPage({ ...o, cls: 'u-old', b: HUB[a.t]() });
  const L = uCards();
  U.pg = clamp(U.pg, 0, L.length - 1);
  return uPage({
    ...o,
    cls: 'u-cen',
    b: `<div class="u-lf">${uCenL()}</div><div class="u-rg"><div class="u-pg">${L.join('')}</div><div class="u-dt">${L.map((_, i) => `<i class="${i === U.pg ? 'on' : ''}"></i>`).join('')}</div></div>`,
  });
}
uHub.after = a => {
  uMvAll();
  uWarm();
  for (const e of document.querySelectorAll('.u-tls [data-hero]'))
    uHero(e.querySelector('.u-hr'), P(+e.dataset.hero), '');
  if (a.t !== 'main') return;
  const g = $('.u-pg'),
    d = [...document.querySelectorAll('.u-dt i')],
    hero = i => {
      for (const e of [g.children[i], g.children[i + 1]]) {
        const h = e && e.querySelector('[data-hero]');
        if (h) uHero(h.querySelector('.u-hr'), P(+h.dataset.hero), '');
      }
    };
  g.scrollLeft = U.pg * g.clientWidth;
  hero(U.pg);
  g.addEventListener(
    'scroll',
    () => {
      if (!g.clientWidth) return;
      const i = clamp(Math.round(g.scrollLeft / g.clientWidth), 0, d.length - 1);
      if (i === U.pg) return;
      d[U.pg]?.classList.remove('on');
      d[(U.pg = i)].classList.add('on');
      hero(i);
    },
    { passive: true }
  );
};
// days run fast: only the left column and the numbers in the header are drawn again
function uLive(c) {
  if (!ADV.on || !uNew(c) || c.s !== 'hub' || c.a.t !== 'main') return false;
  const e = $('.u-cen .u-lf');
  if (!e) return false;
  e.innerHTML = uCenL();
  uMvAll();
  const h = uHubH('main');
  $('.u-tb')
    .querySelectorAll('button')
    .forEach((b, i) => {
      const n = h.tabs[i][3];
      let s = b.querySelector('sup');
      if (!n) return s && s.remove();
      if (!s) b.appendChild((s = document.createElement('sup')));
      s.textContent = n > 99 ? 99 : n;
    });
  $('.u-mn b').textContent = money(uc().tb);
  return true;
}

// ---------- squad ----------
// columns of a tab: [key, title, cell, order]. The table never has more than six numbers in a row
const uR1 = v => v.toFixed(1).replace('.', ','),
  uAv = p => (p.s[0] ? p.s[6] / p.s[0] : 0),
  uRole = p => (G.u.tac.xi.includes(p.id) ? 0 : G.u.tac.sub.includes(p.id) ? 1 : 2),
  uLow = (v, a, b) => `<span class="${v < b ? 'bad' : v < a ? 'warn' : ''}">${Math.round(v)}</span>`;
const USQ = {
  st: {
    n: 'Статус',
    s: 'pos',
    w: () => TN([3.1, 2.9, 2.9, 2.9], [2.95, 3.3, 2.75, 2.6]),
    c: [
      ['o', 'Рейтинг', p => `<b>${p.o}</b>${uCh(dynD(p))}`, (a, b) => b.o - a.o],
      ['f', 'Свежесть', p => uLow(fitNow(p), 68, 45), (a, b) => fitNow(b) - fitNow(a)],
      ['m', 'Мораль', p => uLow(p.mor, 45, 30), (a, b) => b.mor - a.mor],
      [
        'r',
        'Роль',
        p => ['Старт', '<span class="m">Запас</span>', '<span class="m">–</span>'][uRole(p)],
        (a, b) => uRole(a) - uRole(b) || b.o - a.o,
      ],
    ],
  },
  sta: {
    n: 'Статистика',
    s: 'g',
    c: [
      ['n', 'Игры', p => p.s[0], (a, b) => b.s[0] - a.s[0]],
      ['g', 'Голы', p => p.s[1], (a, b) => b.s[1] - a.s[1] || b.s[2] - a.s[2]],
      ['p', 'Пасы', p => p.s[2], (a, b) => b.s[2] - a.s[2] || b.s[1] - a.s[1]],
      ['x', 'Оценка', p => (p.s[0] ? uR1(uAv(p)) : '–'), (a, b) => uAv(b) - uAv(a)],
    ],
  },
  at: {
    n: 'Навыки',
    s: 'o',
    c: [0, 1, 2, 3, 4, 5].map(i => [
      'a' + i,
      ATS[i],
      p => `${p.pos[0] === 'GK' && SQ.f !== '0' ? `<small>${GKS[i]}</small>` : ''}${p.at[i]}`,
      (a, b) => (a.pos[0] === 'GK') - (b.pos[0] === 'GK') || b.at[i] - a.at[i],
    ]),
  },
  fin: {
    n: 'Финансы',
    s: 'v',
    w: () => TN([2.4, 3.8, 4, 2.1], [2.75, 4.05, 4.1, 2.1]),
    c: [
      ['a', 'Возраст', p => ageOf(p, G.d), (a, b) => b.b - a.b],
      ['v', 'Цена', p => money(valueOf(p, G.d)), (a, b) => valueOf(b, G.d) - valueOf(a, G.d)],
      ['w', 'В неделю', p => money(p.w), (a, b) => b.w - a.w],
      [
        'c',
        'До',
        p =>
          `<span class="${p.ctr - G.d < 370 && !p.loan ? 'bad' : ''}">${p.loan ? fds(p.loan.u) : yr(p.ctr)}</span>`,
        (a, b) => a.ctr - b.ctr,
      ],
    ],
  },
};
const USH = { Рейтинг: 'Рейт.', Свежесть: 'Свеж.', Возраст: 'Возр.' }; // titles on a phone
const USB = {
  pos: ['Позиция', (a, b) => POS.indexOf(a.pos[0]) - POS.indexOf(b.pos[0]) || b.o - a.o],
  o: ['Рейтинг', (a, b) => b.o - a.o],
  no: ['Номер', (a, b) => (a.no || 99) - (b.no || 99)],
};
const uSqT = () => SQ.t || 'st',
  uSqS = () => (SQ.k || {})[uSqT()] || USQ[uSqT()].s,
  UPF = [
    ['all', 'Все'],
    ['0', 'ВРТ'],
    ['1', 'ЗАЩ'],
    ['2', 'ПЗЩ'],
    ['3', 'НАП'],
  ];
// short notes under the name: everything the coach must not miss. [full, short, colour]
let uNoteL = p =>
  [
    inj(p) && [`травма до ${fds(p.inj.u)}`, 'травма', 'bad'],
    p.ban && [`бан: ${p.ban} ${plural(p.ban, 'матч', 'матча', 'матчей')}`, `бан: ${p.ban}`, 'bad'],
    p.loan && ['аренда', 'аренда', ''],
    p.tl && ['на продаже', 'продажа', 'warn'],
    p.ll && ['ищем аренду', 'в аренду', 'warn'],
  ].filter(Boolean);
// fits them into w rem: in full, then in short, then the most important one and how many more
function uNote(p, w) {
  const L = uNoteL(p);
  if (!L.length) return '';
  const b = TN(0.65, 0.57),
    V = [L.map(x => [x[0], x[2]]), L.map(x => [x[1], x[2]])];
  if (L.length > 1) V.push([[`${L[0][1]} + ещё ${L.length - 1}`, L[0][2]]]);
  let h = '';
  for (const v of V) {
    const f = uFit(v.map(x => x[0]).join(', '), w, b, '400 100px "Golos Text"');
    h = `<small class="ell" style="${f}">${v.map(x => (x[1] ? `<span class="${x[1]}">${x[0]}</span>` : x[0])).join(', ')}</small>`;
    if (+f.slice(10, -3) >= b * 0.87) break;
  }
  return h;
}
function uSquadL() {
  const T = USQ[uSqT()],
    k = uSqS(),
    x = T.c.find(y => y[0] === k),
    f = x ? x[3] : USB[k][1];
  let l = uc().sq.map(P);
  if (SQ.f !== 'all') l = l.filter(p => PG[p.pos[0]] === +SQ.f);
  l.sort((a, b) => f(a, b) || b.o - a.o);
  if (SQ.r) l.reverse();
  return l;
}
// a long name first goes to the second line, then gets smaller
function uNs(n, w) {
  const f = '700 100px "Golos Text"',
    b = TN(0.9, 0.79),
    one = uFit(n, w, b, f),
    v = +one.slice(10, -3);
  if (v > b * 0.84 || !/[- ]/.test(n)) return one;
  const l = n.split(/(?<=-)| /).sort((x, y) => y.length - x.length)[0];
  return uFit(l, w, b * 0.88, f) + ';white-space:normal;line-height:1.08';
}
// width of a row of the list without its padding, in rem
const uLw = () => (TBL() ? 25.1 : (innerWidth / uRem() - 2.2) * 0.64 - 3);
function uSquad() {
  const t = uSqT(),
    T = USQ[t],
    k = uSqS(),
    L = uSquadL(),
    at = t === 'at',
    // the number stands apart only where there is room for it, otherwise it is shown at the big player
    no = TBL() && !at && t !== 'fin',
    w = T.w ? T.w() : T.c.map(() => (at ? TN(1.95, 2) : TN(3.05, 2.85))),
    g = `grid-template-columns:${no ? '1.5rem ' : ''}2.5rem 2.3rem minmax(0,1fr) ${w.join('rem ')}rem`,
    // what is left for the name, in rem
    nw = uLw() - 4.8 - (no ? 1.9 : 0) - w.reduce((x, y) => x + y + 0.4, 0) - 0.8,
    th = (q, n, cl) =>
      `<button class="${cl} ${k === q ? 'sr' : ''}" data-a="sqS:${q}">${n}${k === q ? `<i>${SQ.r ? '▴' : '▾'}</i>` : ''}</button>`;
  uKeep('sq', L);
  return uPage({
    t: 'Состав',
    cls: 'u-sq',
    tabs: Object.keys(USQ).map(q => [USQ[q].n, 'uSqT:' + q, q === t]),
    r: `<span class="u-sg">${UPF.map(([q, n]) => `<button class="${SQ.f === q ? 'on' : ''}" data-a="sqF:${q}">${n}</button>`).join('')}</span>`,
    back: '<div class="u-hr" id="uHr"></div>',
    b: `<div class="u-ls ${t === 'fin' ? 'u-fin' : ''}"><div class="u-rh" style="${g}">${no ? th('no', '№', '') : ''}${th('pos', 'Поз.', '')}<span></span><span>Игрок</span>${T.c.map(([q, n]) => th(q, at && SQ.f === '0' ? GKS[+q[1]] : (!TBL() && USH[n]) || n, 'c')).join('')}</div><div class="sc u-sl" data-k="sq${t}${k}${SQ.f}${SQ.r || ''}">${
      L.length
        ? uRows(
            L.map(p => {
              const n = uNote(p, nw);
              return `<button class="u-rw ${p.id === U.sel.sq ? 'on pri' : ''}" style="${g}" data-a="uRow:sq:${p.id}">${no ? `<span class="m">${p.no || ''}</span>` : ''}<span class="${k === 'pos' ? 'sr' : ''}">${PN[p.pos[0]]}</span>${face(p)}<span class="u-nm"><span class="ell" style="${uNs(sn(p), nw - (G.u.tac.cap === p.id ? 1.1 : 0))}">${esc(sn(p))}${G.u.tac.cap === p.id ? '<i class="u-k">К</i>' : ''}</span>${n}</span>${T.c.map(([q, , c]) => `<span class="c ${k === q ? 'sr' : ''}">${c(p)}</span>`).join('')}</button>`;
            })
          )
        : '<p class="u-em">В этой линии никого нет.</p>'
    }</div></div><div class="u-sd" id="uSd">${L.length ? uSquadS(P(U.sel.sq)) : ''}</div>`,
    foot: [
      ['A', 'Действия', 'uActs'],
      ['B', 'Назад', 'back'],
      ['X', 'Сортировка', 'uSqO'],
      ['Y', 'Профиль', 'uPl'],
    ],
  });
}
// the player on the right: rating, name and the numbers of the open tab
function uSquadS(p) {
  const t = uSqT(),
    W = uIw();
  let b = '';
  // a phone has no room for the notes here, they are in the row; the injury takes the line under the name
  const N = uNoteL(p);
  if (t === 'st')
    b =
      (N.length && TBL()
        ? `<p class="${N[0][2]}">${esc(N.map(x => (x[1] === 'травма' ? `${p.inj.n}, до ${fd(p.inj.u)}` : x[0])).join(' · ')).replace(/^./, x => x.toUpperCase())}</p>`
        : '') +
      `<div class="u-b3">${uBar('Свежесть', fitNow(p))}${uBar('Готовность', p.shp ?? 70)}${uBar('Мораль', p.mor)}</div>`;
  if (t === 'sta') {
    const R = Object.keys(G.sc)
        .filter(k => G.sc[k][p.id] && G.sc[k][p.id][2])
        .map(k => [k === 'FR' ? 'Товарищеские' : kName(k), ...G.sc[k][p.id]])
        .sort((x, y) => y[3] - x[3]),
      m = TN(3, 4),
      r = (n, v, c) =>
        `<div class="u-tr ${c || ''}"><span class="ell">${n}</span>${v.map(x => `<span>${x}</span>`).join('')}</div>`;
    b = R.length
      ? r('', ['Игры', 'Голы', 'Пасы', 'Оценка'], 'h') +
        R.slice(0, m)
          .map(x => r(x[0], [x[3], x[1], x[2], uR1(x[4] / x[3])]))
          .join('')
      : '<p>В этом сезоне ещё не выходил на поле.</p>';
  }
  if (t === 'at')
    b = `<div class="u-b2">${p.at.map((v, i) => uBar((p.pos[0] === 'GK' ? GKN : ATN)[i], v)).join('')}</div>`;
  if (t === 'fin')
    b = `<div class="u-f3">${[
      ['Цена', money(valueOf(p, G.d))],
      ['Зарплата в неделю', money(p.w)],
      p.loan
        ? ['Аренда до', fds(p.loan.u) + ' ' + yr(p.loan.u)]
        : ['Контракт до', p.ctr ? fds(p.ctr) + ' ' + yr(p.ctr) : '–'],
    ]
      .map(([n, v]) => `<div><b class="wd">${v}</b><span>${n}</span></div>`)
      .join('')}</div>`;
  const I = inj(p) && !TBL() && t === 'st';
  return (
    uId(p, {
      w: W,
      d: dynD(p),
      s: I
        ? `<span class="bad">${esc(N[0][1] === 'травма' ? p.inj.n[0].toUpperCase() + p.inj.n.slice(1) : '')}, до ${fds(p.inj.u)}</span>`
        : `${uAge(p)}, ${natN(p.nat)}${t === 'fin' || !TBL() ? '' : ', ' + money(valueOf(p, G.d))}`,
    }) + `<div class="u-dd">${b}</div>`
  );
}
const uAge = p => `${ageOf(p, G.d)} ${plural(ageOf(p, G.d), 'год', 'года', 'лет')}`;
// rating, position, name and a line under it. w: width for the name in rem
const uIw = () => TN(clamp((innerWidth / uRem()) * 0.37, 13, 17), 20) - TN(4, 5.4);
const uId = (p, o = {}) =>
  `<div class="u-id">${uDm(p.o, o.d)}<div><b class="u-ps">${p.pos.map(x => PN[x]).join(' · ')}${p.no && p.c != null ? `<em>№ ${p.no}</em>` : ''}</b><div class="wd" style="${uFit(sn(p), o.w || uIw(), TN(1.15, 1.6))}">${esc(sn(p))}</div><span class="m ell">${o.s || ''}</span></div></div>`;
uSquad.after = () => {
  uMvAll();
  uSee();
  if (U.sel.sq != null) uHero($('#uHr'), P(U.sel.sq));
};
U.side.sq = id => {
  const p = P(id),
    e = $('#uSd');
  if (!p || !e) return;
  e.innerHTML = uSquadS(p);
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
  uHero($('#uHr'), p);
};
ACT.uSqT = t => {
  if (t === uSqT()) return;
  uDir(Object.keys(USQ), uSqT(), t);
  SQ.t = t;
  SQ.r = 0;
  U.see = 1;
  render();
};
ACT.uSqO = () => {
  const T = USQ[uSqT()],
    L = [
      ...T.c.map(x => [
        x[0],
        uSqT() === 'at'
          ? (SQ.f === '0' ? GKN : ATN)[+x[0][1]]
          : x[1] === 'До'
            ? 'Срок контракта'
            : x[1] === 'В неделю'
              ? 'Зарплата'
              : x[1],
      ]),
      ...Object.keys(USB)
        .filter(k => !T.c.some(x => x[0] === k))
        .map(k => [k, USB[k][0]]),
    ];
  uSheet(
    'Сортировка',
    L.map(([k, n]) => ({ n, on: k === uSqS(), f: () => ACT.sqS(k, 1) }))
  );
};
uReg('hub', uHub, uHub.after);
uReg('squad', uSquad, uSquad.after);
{
  const tab = ACT.tab,
    srt = ACT.sqS,
    exS = ACT.exS;
  ACT.tab = t => {
    if (!ADV.on) uDir(UTABS, cur().a.t, t);
    tab(t);
  };
  // the second tap on the same title turns the order over
  ACT.sqS = k => {
    if (!SET.nv) return srt(k);
    SQ.r = k === uSqS() && !SQ.r ? 1 : 0;
    (SQ.k = SQ.k || {})[uSqT()] = k;
    U.sel.sq = uSquadL()[0]?.id ?? null;
    render();
  };
  ACT.exS = () => {
    SQ.t = 'fin';
    SQ.r = 0;
    (SQ.k = SQ.k || {}).fin = 'c';
    exS();
  };
}
