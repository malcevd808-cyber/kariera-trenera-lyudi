'use strict';
// tablets (16:10 and squarer, short side from 560 px) get a roomier console layout
const TBL = () => document.documentElement.classList.contains('tb'),
  TN = (a, b) => (TBL() ? b : a);
function fitTb() {
  const W = innerWidth,
    H = innerHeight,
    t = Math.min(W, H) >= 560 && W / H < 1.8 && W > H,
    c = document.documentElement.classList;
  if (c.contains('tb') === t) return false;
  c.toggle('tb', t);
  return true;
}
fitTb();
addEventListener('resize', () => {
  if (fitTb() && NAV.length && cur().s !== 'match' && app().children.length) {
    KC.clear();
    render(1);
  }
});
const $ = (s, r = document) => r.querySelector(s),
  app = () => $('#app');
let NAV = [{ s: 'menu', a: {} }];
const SCR = {},
  ACT = {};
const cur = () => NAV[NAV.length - 1];
function go(s, a = {}) {
  NAV.push({ s, a });
  render();
}
function rep(s, a = {}) {
  NAV[NAV.length - 1] = { s, a };
  render();
}
function home(tab) {
  NAV = [{ s: 'hub', a: { t: tab || 'main' } }];
  render();
}
function back() {
  const c = cur();
  if ($('.modal')) {
    closeM();
    return true;
  }
  if (c.s === 'match') {
    MV.pause(true);
    return true;
  }
  if (c.s === 'deal') {
    ACT.dcX();
    return true;
  }
  if (c.s === 'dym') {
    ACT.dyN();
    return true;
  }
  if (
    c.s === 'post' ||
    c.s === 'press' ||
    c.s === 'cer' ||
    c.s === 'kab' ||
    c.s === 'sum' ||
    (c.s === 'jobs' && G?.u.sacked)
  )
    return true;
  if (NAV.length > 1) {
    NAV.pop();
    render();
    return true;
  }
  if (c.s === 'hub') {
    if (c.a.t !== 'main') {
      home();
      return true;
    }
    ACT.exit();
    return true;
  }
  return false;
}
window.onBack = () => {
  const r = back();
  if (!r && window.Native) Native.exit();
};
const STG = {
  menu: ['corner', 0.12],
  newc: ['corner', 0.5],
  saves: ['corner', 0.45],
  set: ['studio', 0.35],
  photos: ['studio', 0.35],
  data: ['studio', 0.35],
  squad: ['locker', 0.6],
  tac: ['locker', 0.66],
  train: ['locker', 0.6],
  acad: ['locker', 0.6],
  med: ['locker', 0.6],
  pl: ['studio', 0.1],
  search: ['office', 0.6],
  short: ['office', 0.6],
  listed: ['office', 0.6],
  tlog: ['office', 0.6],
  offers: ['office', 0.5],
  neg: ['office', 0.32],
  inbox: ['studio', 0.1],
  goals: ['office', 0.4],
  fin: ['office', 0.5],
  jobsm: ['office', 0.45],
  jobs: ['office', 0.4],
  mgr: ['hall', 0.4],
  tables: ['studio', 0.05],
  cups: ['studio', 0.05],
  stats: ['studio', 0.05],
  cal: ['studio', 0.05],
  club: ['studio', 0.2],
  sum: ['hall', 0.35],
  cer: ['hub', 0.2],
  pre: ['post', 0.16],
  post: ['post', 0.42],
  press: ['office', 0.4],
  edit: ['studio', 0.35],
  edp: ['studio', 0.35],
};
// which competition owns the current screen: result screens always, the hub and the match screens on a match day
function stComp(c) {
  if (!G) return null;
  if (['tables', 'cups', 'stats'].includes(c.s))
    return c.a.id || (c.s === 'cups' ? 'CUP_' + LG[uc().lg].c : uc().lg);
  if (c.s === 'pre' || c.s === 'intro') return userFx()?.k;
  if (c.s === 'post') return G.fx[c.a.f]?.k;
  if (c.s === 'cer') return G.cer && G.cer[0];
  if (c.s === 'hub' && c.a.t === 'main') {
    const f = userFx();
    if (f) return f.k;
    const n = nextFx(G.u.club, G.d);
    if (n && n.d - G.d <= 2 && (EUR[n.k] || n.ko)) return n.k;
  }
  return null;
}
function setStage(c) {
  if (c.s === 'match') return;
  const nw = uNew(c);
  $('#stage').classList.toggle('no', nw);
  if (nw) return uVars(c);
  let g = STG[c.s] || ['studio', 0.2];
  if (c.s === 'hub')
    g = {
      main: ['studio', 0],
      team: ['locker', 0.18],
      tr: ['office', 0.2],
      sea: ['hall', 0.12],
      off: ['office', 0.18],
    }[c.a.t];
  let cl = G
    ? uc()
    : c.s === 'newc' && NC.c
      ? NC.c
      : Object.values(METAS).sort((a, b) => b.at - a.at)[0] || BASEC;
  if (c.s === 'pl' && P(c.a.id) && P(c.a.id).c != null) cl = C(P(c.a.id).c);
  if (c.s === 'club') cl = C(c.a.id);
  const ck = stComp(c);
  compVars(ck);
  if (ck && compTh(ck)) {
    stageC(ck, c.s === 'hub' ? 0.02 : c.s === 'pre' ? 0.12 : c.s === 'post' ? 0.22 : 0.05);
    return;
  }
  const st = stCol(cl),
    r = document.documentElement.style;
  r.setProperty('--pan', mixc(st.c1, '#05070C', 0.8) + 'E8');
  r.setProperty('--panS', mixc(st.c1, '#05070C', 0.8));
  stage(g[0], g[0] === 'studio' ? st : cl, g[1]);
}
function render(keep) {
  const c = cur(),
    sc = $('.sc[data-k]', app())
      ? [...app().querySelectorAll('.sc[data-k]')].map(e => [e.dataset.k, e.scrollTop])
      : [];
  const pv = render.s,
    same = pv === c.s && (c.s !== 'hub' || render.t === c.a.t);
  if (same && uLive(c)) return;
  document.documentElement.classList.toggle('nv', !!SET.nv);
  app().classList.toggle('ns', same);
  const fk = NFO.e && NFO.on && same ? NFO.e.dataset.a : null;
  KLQ.clear();
  app().innerHTML = SCR[c.s](c.a);
  render.t = c.a.t;
  setStage(c);
  mountTro();
  mountSc();
  mountKl();
  NFO.e = null;
  if (NFO.on) {
    const e = fk && app().querySelector(`[data-a="${CSS.escape(fk)}"]`);
    NFO.set(e || app().querySelector('.pri') || null);
  }
  if (pv === c.s || keep)
    for (const [k, v] of sc) {
      const e = $(`.sc[data-k="${k}"]`, app());
      if (e) e.scrollTop = v;
    }
  render.s = c.s;
  const af = SCR[c.s].after;
  if (af) af(c.a);
  MUS.sync();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  const [a, ...r] = t.dataset.a.split(':');
  if (ACT[a]) {
    ACT[a](...r, t);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.c) {
    const [a, ...r] = t.dataset.c.split(':');
    ACT[a](...r, t.type === 'checkbox' ? t.checked : t.value, t);
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.i) {
    const [a, ...r] = t.dataset.i.split(':');
    // the sliders of the looks keep a number here and listen by themselves
    if (ACT[a]) ACT[a](...r, t.value, t);
  }
});
let tT;
function toast(x) {
  $('.toast')?.remove();
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = x;
  app().appendChild(d);
  clearTimeout(tT);
  tT = setTimeout(() => d.remove(), 2800);
}
function modal(h) {
  closeM();
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div role="dialog">${h}</div>`;
  d.onclick = e => {
    if (e.target === d) closeM();
  };
  app().appendChild(d);
}
const closeM = () => $('.modal')?.remove();
ACT.closeM = closeM;
let cfF;
function ask(t, x, ok, fn, cl) {
  cfF = fn;
  modal(
    `<h2>${t}</h2><p>${x}</p><div class="row" style="justify-content:flex-end"><button class="b" data-a="closeM">Отмена</button><button class="b ${cl || 'p'}" data-a="cfOk">${ok}</button></div>`
  );
}
ACT.cfOk = () => {
  const f = cfF;
  closeM();
  f && f();
};
ACT.go = (s, ...r) => {
  r.pop();
  go(s, r.length ? { id: isNaN(+r[0]) ? r[0] : +r[0], x: r[1] } : {});
};
ACT.back = () => back();
ACT.rp = (s, ...r) => {
  r.pop();
  rep(s, r.length ? { id: isNaN(+r[0]) ? r[0] : +r[0], x: r[1] } : {});
};
const IC = {
  bk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>',
  pause:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4.5v16H6zM13.500 4H18v16h-4.500z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>',
  tac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M3 9h3v6H3M21 9h-3v6h3"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.500" y="7" width="13" height="10" rx="1"/><path d="m15.500 11 6-3v8l-6-3"/></svg>',
  skip: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg>',
};
const top_ = (t, r = '', nb) =>
  `<div class="top">${nb ? '' : `<button class="bk" data-a="back" aria-label="Назад">${IC.bk}</button>`}<h1>${t}</h1><div class="sp"></div>${r}</div>`;
const topT = (t, tabs, r = '') =>
  `<div class="top"><button class="bk" data-a="back" aria-label="Назад">${IC.bk}</button><h1>${t}</h1><span class="dv"></span><div class="tabs">${tabs.map(([n, a, on]) => `<button class="${on ? 'on' : ''}" data-a="${a}">${n}</button>`).join('')}</div><div class="sp"></div>${r}</div>`;
const hintB = l =>
  `<div class="hb">${l
    .filter(Boolean)
    .map(
      ([k, n, a]) =>
        `<button data-a="${a}" ${'XY'.includes(k) ? `data-pb="${k}"` : ''}><i class="k${k}">${k}</i>${n}</button>`
    )
    .join('')}</div>`;
const rt = v => `<b class="rt ${rcol(v)}">${v}</b>`,
  ps = p => `<span class="ps g${PG[p]}">${PN[p]}</span>`;
const bar = (v, c) =>
  `<span class="br" style="flex:1"><i style="width:${clamp(v, 0, 100)}%${c ? ';background:' + c : ''}"></i></span>`;
const vcol = v => (v >= 70 ? '#45D28A' : v >= 45 ? '#F2B53A' : '#FF6F5B');
const fm = s =>
  `<span class="fm">${[...s].map(c => `<i class="${c}">${{ W: 'В', D: 'Н', L: 'П' }[c]}</i>`).join('')}</span>`;
const potTxt = p => {
  const g = p.pt - p.o;
  if (ageOf(p, G.d) >= 29 || g <= 0) return 'На пике';
  return p.pt >= 90 && g >= 3
    ? 'Звезда мира'
    : p.pt >= 86 && g >= 3
      ? 'Огромный'
      : p.pt >= 80 && g >= 3
        ? 'Высокий'
        : g >= 6
          ? 'Заметный рост'
          : g >= 2
            ? 'Прибавит'
            : 'Близок к пику';
};
const inj = p => p.inj && p.inj.u > G.d;
const stat = p =>
  inj(p) ? '<span class="bad b6 sm">Травма</span>' : p.ban ? '<span class="bad b6 sm">Бан</span>' : '';
function applyTheme() {
  const r = document.documentElement.style;
  if (!G) {
    ['--club', '--club2', '--onclub', '--act', '--onact'].forEach(k => r.removeProperty(k));
    return;
  }
  const c = uc();
  r.setProperty('--club', c.c1);
  r.setProperty('--club2', c.c2);
  r.setProperty('--onclub', ink(c.c1));
  const l = x => lum(x),
    ok = x => l(x) < 0.3 && cdist(x, '#0F2A2E') > 30;
  let a =
    [c.c1, c.c2].find(
      x => l(x) > 0.035 && l(x) < 0.55 && cdist(x, '#0B1017') > 70 && cdist(x, '#FFFFFF') > 120
    ) || '#2F7BE0';
  if (l(a) < 0.075) a = mixc(a, '#FFFFFF', 0.16);
  r.setProperty('--act', a);
  r.setProperty('--onact', ink(a));
}
const kitBg = (c, op = 1) => {
  const id = 'k' + ++SID,
    t = { ...c, pat: c.pat };
  return `<svg class="kitbg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 80 40" style="opacity:${op}" aria-hidden="true"><defs>${patDefs(id, t).replace('width="8" height="8" patternUnits', 'width="8" height="8" patternTransform="scale(1.6) skewX(-14)" patternUnits').replace('width="8" height="10" patternUnits', 'width="8" height="10" patternTransform="scale(1.3)" patternUnits')}<linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="${c.c1}"/><stop offset=".55" stop-color="${c.c1}" stop-opacity=".93"/><stop offset="1" stop-color="${c.c1}" stop-opacity=".1"/></linearGradient></defs><rect width="80" height="40" fill="url(#${id})"/>${c.pat === 's' ? `<path d="M58 0h7L51 40h-7zM70 0h4L60 40h-4z" fill="${c.c2}" opacity=".85"/>` : ''}<rect width="80" height="40" fill="url(#g${id})"/></svg>`;
};
// ---------- main menu ----------
SCR.menu = () => {
  const ms = Object.values(METAS).sort((a, b) => b.at - a.at),
    m = ms[0];
  return `<div class="scr mm"><div class="col" style="height:100%;gap:.1rem;position:relative;z-index:1"><h1 class="wd" style="font-size:${TN(2.05, 2.7)}rem">Карьера<br>тренера</h1><p class="mut" style="margin:.35rem 0 .8rem">Сезон 2026/27</p>
 ${m ? `<button class="it pri" data-a="load:${m.slot}">Продолжить</button>` : ''}<button class="it ${m ? '' : 'pri'}" data-a="go:newc">Новая карьера</button><button class="it" data-a="go:chal">Вызовы</button>${ms.length ? '<button class="it" data-a="go:saves">Загрузить</button>' : ''}<button class="it" data-a="go:edit">Редактор</button><button class="it" data-a="go:data">База и картинки</button><button class="it" data-a="go:set">Настройки</button></div>
 ${m ? `<div style="position:absolute;right:1.8rem;bottom:1.5rem;text-align:right;z-index:2" class="row">${badge({ ...m, n: m.club, k0: m.k0 }, 'm')}<div style="text-align:left"><b class="cd" style="font-size:1.078rem">${esc(SET.cyr && m.ru ? m.ru : m.club)}</b><br><span class="sm mut">${esc(m.nm)}, ${fdy(m.d)}${m.pos ? `, ${m.pos}-е место` : ''}</span></div></div>` : ''}
 ${SET.me ? '<img class="mme" alt="" src="img/me.webp" onerror="this.remove()">' : ''}<div class="mnow">${MUS.pill()}</div><div class="mtr ${SET.me ? 'me' : ''}">${tro(menuTro(m))}</div></div>`;
};
SCR.saves = () =>
  `<div class="scr">${top_('Загрузить карьеру')}<div class="main"><div class="pan g"><div class="sc">${
    Object.values(METAS)
      .sort((a, b) => b.at - a.at)
      .map(
        m =>
          `<div class="li"><button class="row g" data-a="load:${m.slot}">${badge({ ...m, n: m.club }, 'm')}<span class="g"><b class="cd" style="font-size:0.924rem">${esc(SET.cyr && m.ru ? m.ru : m.club)}</b><br><span class="mut sm">${esc(m.nm)}, ${fdy(m.d)}${m.pos ? `, ${LG[m.lg] ? LG[m.lg].n : ''}: ${m.pos}-е место` : ''}</span></span></button><button class="b d" data-a="delS:${m.slot}">Удалить</button></div>`
      )
      .join('') || '<p class="pd" style="padding-top:.8rem">Сохранений пока нет. Начните новую карьеру.</p>'
  }</div></div></div></div>`;
ACT.load = async s => {
  const m = METAS[+s];
  LDG.open('career', m ? `${esc(m.nm)}, ${fdy(m.d)}` : '', m);
  await LDG.paint();
  try {
    if (await loadGame(+s)) {
      if (G.u.sacked) {
        NAV = [{ s: 'jobs', a: {} }];
        render();
      } else home();
    } else toast('Это сохранение не читается.');
  } finally {
    LDG.close();
  }
};
ACT.delS = s =>
  ask(
    'Удалить сохранение?',
    'Карьеру нельзя будет восстановить.',
    'Удалить',
    async () => {
      delete METAS[s];
      await DBX.del('save:' + s);
      await DBX.set('metas', METAS);
      render();
    },
    'd'
  );
// ---------- new career ----------
let NC = { lg: 'ENG1', club: null, nm: '', nat: 'KAZ', diff: 1 };
const ncClubs = () =>
  DB.clubs
    .map((c, i) => {
      const e = CDB.c[c[0]] || {};
      return {
        i,
        n: e.n || c[0],
        ru: e.ru ?? (e.n ? '' : c[1]),
        ab: e.ab || c[2],
        c1: e.c1 || c[3],
        c2: e.c2 || c[4],
        pat: e.pat || c[5],
        r: e.r || c[6],
        lg: c[7],
        k0: c[0],
        st: e.st || c[8],
        cap: e.cap || c[9],
      };
    })
    .filter(c => c.lg === NC.lg)
    .sort((a, b) => b.r - a.r);
SCR.newc = () => {
  const cl = ncClubs(),
    s = cl.find(c => c.i === NC.club) || cl[0];
  NC.club = s.i;
  NC.c = s;
  const pl = DB.players
    .filter(p => p[0] === s.i)
    .sort((a, b) => b[7] - a[7])
    .slice(0, TN(3, 6));
  const nm = c => (SET.cyr && c.ru ? c.ru : c.n);
  return `<div class="scr">${top_('Выбор клуба', `<label class="row"><input type="text" maxlength="28" style="width:10rem" value="${esc(NC.nm)}" data-i="ncN" placeholder="Имя тренера"><select data-c="ncK" style="width:9rem">${natOpts(NC.nat)}</select></label><button class="b p pri" data-a="startC">Начать карьеру</button>`)}<div class="main"><div class="pan" style="width:${TN(11.5, 13)}rem"><div class="sc" data-k="l">${Object.keys(
    LG
  )
    .map(
      k =>
        `<button class="li ${k === NC.lg ? 'on' : ''}" data-a="ncL:${k}"><span class="g" style="min-width:0"><b class="b6 ell" style="display:block">${LG[k].n}</b><span class="mut sm">${CTRY[LG[k].c]}</span></span></button>`
    )
    .join('')}</div></div>
 <div class="pan" style="width:${TN(13, 14.5)}rem"><div class="sc" data-k="c${NC.lg}">${cl.map(c => `<button class="li ${c.i === s.i ? 'on' : ''}" data-a="ncC:${c.i}">${badge(c, 's')}<span class="g ell b6">${esc(nm(c))}</span>${rt(Math.round(c.r))}</button>`).join('')}</div></div>
 <div class="g" style="position:relative"><img class="fig" alt="" style="position:absolute;right:${TN(-1, -2.2)}rem;bottom:-.8rem;height:${TN(21, 27)}rem" src="${kitImg('hero', s, { w: 620 })}"><div style="position:absolute;left:.6rem;top:.2rem;width:58%" class="col"><div class="row" style="gap:.6rem">${badge(s, 'm')}<h1 class="wd" style="font-size:${nm(s).length > 19 ? 0.82 : nm(s).length > 11 ? 1.02 : 1.45}rem">${esc(nm(s))}</h1></div><span class="sm mut">${esc(s.st || 'Домашний стадион')}, ${s.cap.toLocaleString('ru')} мест</span><div class="row" style="gap:1.3rem;margin-top:.2rem"><div><b class="big">${Math.round(s.r)}</b><br><span class="sm mut">сила</span></div><div><b class="big">${money(budgetOf({ r: s.r, lg: s.lg }) * [1.8, 1, 1][NC.diff])}</b><br><span class="sm mut">бюджет</span></div></div><div class="sm" style="margin-top:.2rem">${pl.map(p => `<div class="row" style="padding:.05rem 0">${rt(p[7])}<span class="ell">${esc(SET.cyr && p[2] ? p[2] : p[1])}</span></div>`).join('')}</div><div class="chips df" style="margin-top:.3rem">${['Лёгкая', 'Обычная', 'Высокая'].map((x, i) => `<button class="ch ${NC.diff === i ? 'on' : ''}" data-a="ncD:${i}">${x}</button>`).join('')}</div><p class="mut sm" style="max-width:11rem">${['Бюджет больше, руководство терпеливее.', 'Сбалансированные цены и ожидания.', 'Дорогие трансферы, требовательное руководство.'][NC.diff]}</p></div></div></div></div>`;
};
const natOpts = s =>
  Object.keys(NAT)
    .filter((k, i, a) => k !== 'KVX')
    .sort((a, b) => natN(a).localeCompare(natN(b), 'ru'))
    .map(k => `<option value="${k}" ${k === s ? 'selected' : ''}>${flag(k)} ${natN(k)}</option>`)
    .join('');
ACT.ncL = k => {
  NC.lg = k;
  NC.club = null;
  render();
};
ACT.ncC = i => {
  NC.club = +i;
  render();
};
ACT.ncN = v => {
  NC.nm = v;
};
ACT.ncK = v => {
  NC.nat = v;
};
ACT.ncD = i => {
  NC.diff = +i;
  render();
};
ACT.startC = () => {
  const u = [1, 2, 3, 4, 5, 6].find(i => !METAS[i]);
  if (!u) return toast('Все 6 мест заняты. Удалите старое сохранение в главном меню.');
  LDG.open('new', 'Готовим сезон', NC.c || uClub());
  LDG.paint()
    .then(async () => {
      newGame({ name: NC.nm.trim() || 'Главный тренер', nat: NC.nat, club: NC.club, diff: NC.diff });
      G.slot = u;
      prS().nw = G.d + 7;
      applyTheme();
      await saveGame(u);
      home();
    })
    .finally(() => LDG.close());
};
// ---------- hub ----------
const TI = {
  '!': '<path d="M12 5v8M12 17.500v.6"/>',
  up: '<path d="M12 19V6M6 11.500 12 5.500l6 6"/>',
  med: '<path d="M12 6v12M6 12h12"/>',
  cap: '<path d="M5 8l3.500 4L12 6l3.500 6L19 8l-1.500 10h-11z"/>',
  doc: '<path d="M7 4h7l4 4v12H7zM10 12h5M10 15.500h5"/>',
  eye: '<path d="M3.500 12S7 6.500 12 6.500 20.500 12 20.500 12 17 17.500 12 17.500 3.500 12 3.500 12z"/><circle cx="12" cy="12" r="2.200"/>',
  buy: '<path d="M5 9h12l-3-3M19 15H7l3 3"/>',
  ball: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8.200l3.600 2.600-1.400 4.200H9.800l-1.400-4.200zM12 3.500v4.700M20 9.500l-4.400 1.300M17 18.900l-2.800-3.900M7 18.900l2.800-3.900M4 9.500l4.400 1.300"/>',
  mail: '<path d="M4 7h16v11H4zM4 7.500l8 6 8-6"/>',
};
const tic = (k, h) =>
  `<span class="tic ${h ? 'hot' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${TI[k]}</svg></span>`;
const WDN = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
  wdi = n => dt(n).getUTCDay();
const TABS = [
  ['main', 'Центр'],
  ['team', 'Команда'],
  ['tr', 'Трансферы'],
  ['sea', 'Сезон'],
  ['off', 'Офис'],
];
SCR.hub = a => {
  const c = uc(),
    t = a.t;
  return `<div class="scr"><div class="top">${badge(c)}<h1 style="max-width:9.500rem">${esc(cn(c))}</h1><span class="dv"></span><div class="tabs">${TABS.map(([k, n]) => `<button class="${k === t ? 'on' : ''}" data-a="tab:${k}">${n}${k === 'tr' && G.offers.length ? ` <span class="dot">${G.offers.length}</span>` : ''}</button>`).join('')}</div><div class="sp"></div><div class="r" style="line-height:1.15"><b class="b6" style="font-size:.95rem">${money(c.tb)}</b><br><span class="sm mut">${t === 'main' ? 'бюджет' : fdy(G.d)}</span></div></div>${HUB[t]()}</div>`;
};
ACT.tab = t => {
  if (ADV.on) return;
  NAV = [{ s: 'hub', a: { t } }];
  render();
};
const HUB = {};
const calStrip = n => {
  let o = '';
  for (let i = 0; i < n; i++) {
    const d = G.d + i,
      f = fxOn(d).find(f => f.h === G.u.club || f.a === G.u.club);
    o += `<div class="${i === 0 ? 'now' : ''} ${f ? 'mt' : ''}"><span class="ell">${wd(d)} ${dm(d)}</span>${f ? `<span class="row">${badge(C(f.h === G.u.club ? f.a : f.h), 's')}<b>${f.s ? f.s[0] + ':' + f.s[1] : f.n ? 'Н' : f.h === G.u.club ? 'Д' : 'Г'}</b></span>` : d === D(yr(d), 9, 1) || d === D(yr(d), 2, 2) ? '<span class="ell">Конец окна</span>' : ''}</div>`;
  }
  return o;
};
function tasks() {
  const c = uc(),
    u = G.u,
    o = [],
    T = (i, t, a, h) => o.push({ i, t, a, h });
  fixTac();
  if (G.pr && G.pr.nw) T('mail', 'Представление прессе', 'prNew', 1);
  if (G.offers.length)
    T(
      '!',
      G.offers.length === 1
        ? `Предложение по игроку: ${sn(P(G.offers[0].p))}`
        : `Предложения по игрокам: ${G.offers.length}`,
      'go:offers',
      1
    );
  for (const m of G.inbox)
    if (m.a && !m.a.dn && !m.r && ['talk', 'renew', 'job', 'ev'].includes(m.a.t) && o.length < 2)
      T(
        'mail',
        m.a.t === 'talk' && P(m.a.p)
          ? `${sn(P(m.a.p))}: ${m.t[0].toLowerCase() + m.t.slice(1)}`
          : `Ответить: ${m.t}`,
        'go:inbox:' + m.id
      );
  const kb = kbLine();
  if (kb) T('!', kb, 'go:goals', 1);
  if (u.conf < 30) T('!', `Доверие руководства: ${Math.round(u.conf)}%`, 'go:goals', 1);
  const ij = u.tac.xi
    .concat(u.tac.sub)
    .filter(x => x != null)
    .map(P)
    .filter(inj);
  if (ij.length) T('med', `Травмы в заявке: ${ij.length}`, 'go:med', 1);
  const tired = u.tac.xi
    .filter(x => x != null)
    .map(P)
    .filter(p => fitNow(p) < 68);
  if (tired.length > 2) T('!', `Устали игроки старта: ${tired.length}`, 'go:tac');
  if (u.prosp.length) T('up', `Юниоры на просмотре: ${u.prosp.length}`, 'go:acad');
  else if (u.scouts.some(s => !s.r))
    T('eye', `Свободные скауты: ${u.scouts.filter(s => !s.r).length}`, 'go:acad');
  const ex = c.sq.map(P).filter(p => !p.loan && p.ctr - G.d < 335 && rankIn(p) < 16);
  if (ex.length) T('doc', `Истекают контракты: ${ex.length}`, ex.length === 1 ? 'go:pl:' + ex[0].id : 'exS');
  if (winOpen(G.d) && c.tb > 5e6) T('buy', 'Трансферное окно открыто', 'go:search');
  if (!u.tac.cap) T('cap', 'Капитан не назначен', 'go:tac');
  const n = unread();
  if (n) T('mail', `Непрочитанные письма: ${n}`, 'go:inbox');
  return o.slice(0, 3);
}
ACT.exS = () => {
  SQ.s = 'c';
  SQ.f = 'all';
  go('squad');
};
// ---------- news cards ----------
let NW = { i: 0, t: 0 };
function newsL() {
  const c = uc(),
    o = [],
    nf = userFx() || nextFx(c.i, G.d),
    lf = cFx(c.i)
      .filter(f => f.s)
      .slice(-1)[0],
    k = c.lg,
    tb = table(k);
  // i: picture of the card
  const A = (src, h, x, cr, sc, a, b, i) => o.push({ src, h, x, cr, sc, a, b, i });
  if (lf && G.d - lf.d < 4) {
    const w = lf.h === c.i ? 0 : 1,
      r = lf.s[w] - lf.s[1 - w],
      h3 = lf.h3 != null && r >= 0 && P(lf.h3);
    A(
      cn(c),
      r > 0 ? 'Победа' : r < 0 ? 'Поражение' : 'Ничья',
      `${kName(lf.k)}: ${cn(lf.h)} ${lf.s[0]}:${lf.s[1]} ${cn(lf.a)}.`,
      [C(lf.h), C(lf.a), lf.s.join(':')],
      'post',
      'fxI:' + lf.id,
      h3 || null,
      h3 ? 'hettrik' : r > 0 ? 'pobeda' : r < 0 ? 'porazhenie' : 'nichya'
    );
  }
  if (nf)
    A(
      kName(nf.k),
      isDrb(nf) ? 'Дерби' : 'Следующая встреча',
      `Всё готово к матчу ${cn(nf.h)} – ${cn(nf.a)}${C(nf.h).st && !nf.n ? `, стадион «${C(nf.h).st}»` : ''}.`,
      [C(nf.h), C(nf.a)],
      'hub',
      'go:cal',
      null,
      isDrb(nf) ? 'derbi' : wxOf(nf).w === 'snow' ? 'sneg' : 'bolelshiki'
    );
  const tr = G.tlog.find(x => !x.l && x.fee > 8e6 && G.d - x.d < 21) || G.tlog.find(x => G.d - x.d < 21);
  if (tr)
    A(
      'Трансферы',
      tr.l ? 'Аренда' : 'Переход',
      `${SET.cyr && tr.ru ? tr.ru : tr.n} ${tr.l ? 'на правах аренды играет за' : 'переходит в'} «${cn(tr.t)}»${tr.l ? '' : tr.fee ? ` за ${money(tr.fee)}` : ' бесплатно'}.`,
      null,
      'corner',
      'go:tlog',
      P(tr.p) || null,
      tr.l ? 'arenda' : 'perehod'
    );
  if (tb[0].p > 2)
    A(
      LG[k].n,
      'Лидер чемпионата',
      `${cn(tb[0].c)}: ${tb[0].pts} ${plural(tb[0].pts, 'очко', 'очка', 'очков')}, отрыв ${tb[0].pts - tb[1].pts}.`,
      [C(tb[0].c)],
      'hub',
      'go:tables:' + k,
      null,
      'pobeda'
    );
  const sc = G.sc[k] || {},
    t1 = Object.keys(sc)
      .filter(i => P(+i) && sc[i][0] > 1)
      .sort((a, b) => sc[b][0] - sc[a][0])[0];
  if (t1)
    A(
      LG[k].n,
      'Лучший бомбардир',
      `${pn(P(+t1))}: ${sc[t1][0]} ${plural(sc[t1][0], 'гол', 'гола', 'голов')} в сезоне.`,
      null,
      'corner',
      'go:stats:' + k,
      P(+t1),
      'gol'
    );
  const m = G.inbox.find(m => !m.r);
  if (m)
    A(
      m.f,
      m.t,
      m.x.length > 110 ? m.x.slice(0, m.x.lastIndexOf(' ', 106)) + '…' : m.x,
      [c],
      'corner',
      'go:inbox:' + m.id,
      null,
      mlPic(m).i
    );
  return o;
}
function newsCard() {
  const L = newsL();
  if (!L.length) return '';
  const n = L[NW.i % L.length],
    cl = n.b && n.b.c != null ? C(n.b.c) : n.cr ? n.cr[0] : uc();
  return `<button class="news" data-a="${n.a}"><canvas data-sc="${n.sc}:${cl.i}"></canvas><span class="hd">${badge(uc(), 's')}<span><b class="b6">${esc(n.src)}</b><br><span class="sm">${dm(G.d)} ${MONN[mo(G.d) - 1].slice(0, 3).toLowerCase()}</span></span></span><span class="wd" style="font-size:${n.h.length > 18 ? 0.72 : 0.86}rem;text-align:center">${esc(n.h)}</span><span class="g bdy">${n.b ? `<img class="fg" alt="" src="${face(n.b, '', 420, 1)}">` : n.cr.length > 1 ? `${badge(n.cr[0], 'l')}<b class="wd" style="font-size:${n.cr[2] ? 1.3 : 0.9}rem">${n.cr[2] || '–'}</b>${badge(n.cr[1], 'l')}` : badge(n.cr[0], 'xl')}</span><span class="tx">${esc(n.x)}</span><span class="dts">${L.map((_, i) => `<i class="${i === NW.i % L.length ? 'on' : ''}"></i>`).join('')}</span></button>`;
}
setInterval(() => {
  const e = $('#nw');
  if (!e || ADV.on || document.hidden || $('.modal')) return;
  NW.i++;
  const h = newsCard();
  e.innerHTML = h;
  mountSc();
}, 7000);
const miniTb = (k, tb, me) => {
  const s = clamp(me - 2, 0, tb.length - 5);
  return `<button class="pan mtb" data-a="go:tables:${k}"><div class="ph"><h3>${kName(k)}</h3></div><table class="t">${tb
    .slice(s, s + 5)
    .map(
      (x, i) =>
        `<tr class="${x.c === G.u.club ? 'me' : ''}"><td class="num">${s + i + 1}</td><td><span class="row" style="gap:.4rem">${badge(C(x.c), 's')}<span class="ell">${esc(cn(x.c))}</span></span></td><td class="r num mut">${x.p}</td><td class="r num"><b>${x.pts}</b></td></tr>`
    )
    .join('')}</table></button>`;
};
HUB.main = () => {
  const c = uc(),
    f = userFx() || nextFx(c.i, G.d),
    td = f && f.d === G.d && !f.s,
    k = c.lg,
    tb = table(k),
    me = tb.findIndex(x => x.c === c.i),
    tk = f && f.k !== 'FR' ? f.k : k,
    T = tasks(),
    cl = f ? [C(f.h), C(f.a)] : null;
  const pp = i =>
    LG[f.k] && G.tb[f.k][cl[i].i] && G.tb[f.k][cl[i].i][0]
      ? `${posIn(f.k, cl[i].i)}-й`
      : EUR[f.k] && typeof f.r === 'number' && G.tb[f.k][cl[i].i][0]
        ? `${posIn(f.k, cl[i].i)}-й`
        : '';
  const nl = f ? Math.max(cn(cl[0]).length, cn(cl[1]).length) : 0,
    fs = TBL()
      ? nl > 21
        ? 0.66
        : nl > 15
          ? 0.8
          : nl > 11
            ? 0.98
            : 1.15
      : nl > 21
        ? 0.72
        : nl > 15
          ? 0.84
          : 1.02;
  return `<div class="cen"><div class="lf"><div class="dt"><span class="wd pr">${WDN[wdi(G.d - 1)]}, ${dm(G.d - 1)} ${MONS[mo(G.d - 1) - 1]}</span><h1 class="wd" style="white-space:nowrap${WDN[wdi(G.d)].length > 9 ? `;font-size:${TN(1.12, 1.55)}rem` : ''}">${WDN[wdi(G.d)]}, ${dm(G.d)} ${MONS[mo(G.d) - 1]}</h1></div>
 ${f ? `<div class="nx">${td ? 'Матч сегодня' : `Следующая встреча через ${f.d - G.d} д.`}</div><div class="row cp">${f.k === 'FR' ? tic('ball') : compPic(f.k) || `<span class="tmi">${tro(tk, '', 'data-flat="1" data-still="1"')}</span>`}<span><b class="b6">${kName(f.k)}</b> <span class="mut2">${rName(f) ? rName(f) + ', ' : ''}${dm(f.d)} ${MONS[mo(f.d) - 1]}</span></span></div><div class="row tw">${badge(cl[0], 'mx')}<i class="vl"></i>${badge(cl[1], 'mx')}<div style="min-width:0"><div class="wd ell" style="font-size:${fs}rem">${esc(cn(cl[0]))} <span class="wd th">${pp(0)}</span></div><div class="wd ell" style="font-size:${fs}rem;margin-top:.22rem">${esc(cn(cl[1]))} <span class="wd th">${pp(1)}</span></div></div></div>` : '<div class="nx">Сезон завершён</div><p style="margin:.8rem 0">Итоги подведут 1 июля.</p>'}
 <div class="row" style="margin:.6rem 0 .3rem">${ADV.on ? '<button class="b w pri mb" data-a="advStop">Остановить расчёт</button>' : td ? '<button class="b w pri mb" data-a="go:pre">Перейти к матчу</button><button class="b mb" data-a="simM">Рассчитать</button>' : `<button class="b w pri mb" data-a="adv">Продолжить</button><button class="b mb" data-a="day">+1 день</button><button class="b mb skb" data-a="go:skip" aria-label="Перемотать">${IC.skip}${TBL() ? '<span>Перемотать</span>' : ''}</button>`}</div>
 <div class="tl">${T.map(t => `<button data-a="${t.a}">${tic(t.i, t.h)}<span class="ell">${esc(t.t)}</span></button>`).join('') || '<p class="mut2" style="padding:.5rem 0">Все дела сделаны.</p>'}</div>${TBL() ? `<button class="cal" data-a="go:cal">${calStrip(7)}</button>` : ''}</div>
 <div class="md"><button data-a="${LG[tk] || EUR[tk] ? 'go:tables:' + tk : G.cp[tk] ? 'go:cups:' + tk : 'go:cal'}" aria-label="${kName(tk)}">${tro(tk)}</button><div class="cap"><b class="b6">${kName(tk)}</b><br><span class="sm">${LG[tk] ? (tb[me].p ? `${me + 1}-е место, ${tb[me].pts} ${plural(tb[me].pts, 'очко', 'очка', 'очков')}` : G.u.goals[0].x) : EUR[tk] && typeof f.r === 'number' ? (G.tb[tk][c.i][0] ? posIn(tk, c.i) + '-е место' : 'общий этап') : RN[f.r] || 'финал'}</span></div></div>
 <div class="rg"><div id="nw">${newsCard()}</div>${TBL() ? miniTb(k, tb, me) : ''}</div></div>${hintB([
   ['X', 'Календарь', 'go:cal'],
   ['Y', 'Почта' + (unread() ? ` (${unread()})` : ''), 'go:inbox'],
   ['+', 'Настройки', 'go:set'],
   ['–', 'Выйти', 'exit'],
 ])}`;
};
const figs = (L, w, h = 11.8) => {
  if (TBL()) {
    h *= 1.3;
  }
  return L.map(
    (p, i) =>
      `<img class="fig" alt="" style="right:${i * w - 0.8}rem;bottom:0;height:${h - i * 0.7}rem;z-index:${5 - i};filter:brightness(${1 - i * 0.13})" src="${PH[pkey(p)] && 0 ? '' : face(p, '', 360, 1)}">`
  ).join('');
};
HUB.team = () => {
  fixTac();
  const c = uc(),
    pl = c.sq.map(P),
    t = G.u.tac,
    on = t.xi.filter(x => x != null).map(P),
    ij = pl.filter(inj),
    u = G.u,
    best = pl
      .slice()
      .sort((a, b) => b.o - a.o)
      .slice(0, TN(3, 4));
  return `<div class="hub" style="grid-template-columns:1.45fr 1fr 1fr;grid-template-rows:1.08fr 1fr">
 <button class="tile pri" data-a="go:squad" style="grid-row:1/3;padding:0"><div style="padding:.7rem .8rem"><h2 style="font-size:1.36rem">Состав</h2><span class="sm mut">${pl.length} ${plural(pl.length, 'игрок', 'игрока', 'игроков')}, средний возраст ${avg(
   pl,
   p => ageOf(p, G.d)
 )
   .toFixed(1)
   .replace(
     '.',
     ','
   )}</span></div><div class="g" style="position:relative">${figs(best.slice(0, 3), 4.6)}</div><div style="background:rgba(6,9,14,.9);padding:.45rem .8rem;position:relative;z-index:9">${best.map(p => `<div class="row" style="padding:.1rem 0">${rt(p.o)}<b class="g ell b6">${esc(sn(p))}</b>${ps(p.pos[0])}</div>`).join('')}</div></button>
 <button class="tile" data-a="go:tac" style="padding:0"><div style="position:absolute;inset:2.1rem 0 1.9rem 0">${miniPitch(t)}</div><div style="position:relative;padding:.7rem .8rem;"><h2>Тактика</h2></div><div class="g"></div><div class="row" style="position:relative;padding:.4rem .8rem"><b class="cd g" style="font-size:1.155rem">${t.f}</b><span class="sm mut">${MNT[t.mnt - 1]}</span></div></button>
 <button class="tile" data-a="go:train"><h2>Тренировки</h2><div class="g col" style="justify-content:center;gap:.4rem">${[
   ['Свежесть', avg(on, fitNow)],
   ['Готовность', avg(on, p => p.shp)],
   ['Мораль', avg(on, p => p.mor)],
 ]
   .map(
     ([n, v]) =>
       `<div class="row sm"><span style="width:5.2rem">${n}</span>${bar(v, vcol(v))}<b style="width:1.6rem;text-align:right">${Math.round(v)}</b></div>`
   )
   .join('')}</div><div class="sm mut">Нагрузка: ${['лёгкая', 'обычная', 'высокая'][u.train]}</div></button>
 <button class="tile" data-a="go:acad"><div class="row"><h2 class="g">Академия</h2>${u.prosp.length ? `<span class="dot">${u.prosp.length}</span>` : ''}</div><div class="g col" style="justify-content:center;gap:.25rem">${
   u.acad
     .slice()
     .sort((a, b) => b.pt - a.pt)
     .slice(0, TN(3, 6))
     .map(
       y =>
         `<div class="row sm"><span class="g ell">${esc(y.n)}, ${Math.floor((G.d - y.b) / 365.25)}</span>${ps(y.pos[0])}${rt(y.o)}</div>`
     )
     .join('') || '<span class="mut sm">Академия пуста. Отправьте скаута в поездку.</span>'
 }</div></button>
 <button class="tile" data-a="go:med"><h2>Лазарет</h2><div class="g col" style="justify-content:center;gap:.25rem">${
   ij
     .slice(0, TN(3, 7))
     .map(
       p =>
         `<div class="row sm"><span class="g ell">${esc(sn(p))}</span><span class="bad">до ${fds(p.inj.u)}</span></div>`
     )
     .join('') || '<span class="mut">Все игроки здоровы</span>'
 }</div></button></div>`;
};
function miniPitch(t) {
  const k = kitOf(uc());
  return `<svg viewBox="0 0 105 68" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%"><rect width="105" height="68" fill="#1E5A30"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${i * 17.5}" width="8.75" height="68" fill="#24683A"/>`).join('')}<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".5"><path d="M2 2H103V66H2ZM52.500 2V66M2 14H17V54H2M103 14H88V54H103"/><circle cx="52.500" cy="34" r="9"/></g>${FORM[t.f].map((s, i) => `<circle cx="${8 + s[1] * 100}" cy="${(34 + (s[2] - 0.5) * 41).toFixed(1)}" r="2.9" fill="${i ? k.c : '#E9C21A'}" stroke="${i ? k.d : '#111'}" stroke-width="1"/>`).join('')}</svg>`;
}
HUB.tr = () => {
  const c = uc(),
    op = winOpen(G.d),
    ls = c.sq.map(P).filter(p => p.tl || p.ll),
    end = op ? (mo(G.d) >= 7 ? D(yr(G.d), 9, 1) : D(yr(G.d), 2, 2)) : 0,
    st =
      G.tgt && G.tgt.d > G.d - 20
        ? G.tgt.l.map(P).filter(p => p && p.c != null && p.c !== c.i)
        : (() => {
            const l = G.pl
              .filter(
                p =>
                  p &&
                  p.c != null &&
                  p.c !== c.i &&
                  !p.loan &&
                  p.o >= c.r - 2 &&
                  valueOf(p, G.d) < Math.max(c.tb * 1.15, 4e6)
              )
              .sort((a, b) => b.o * 0.6 + b.pt * 0.4 - (a.o * 0.6 + a.pt * 0.4))
              .slice(0, 14);
            const r = shuffle(l).slice(0, 3);
            G.tgt = { d: G.d, l: r.map(p => p.id) };
            return r;
          })();
  return `<div class="hub" style="grid-template-columns:1.45fr 1fr 1fr;grid-template-rows:1fr 1fr">
 <div class="tile" style="grid-row:1/3;padding:0"><button data-a="go:search" class="pri" style="padding:.7rem .8rem .3rem"><h2 style="font-size:1.36rem">Поиск игроков</h2><span class="sm mut">${op ? `Окно открыто, осталось ${end - G.d} ${plural(end - G.d, 'день', 'дня', 'дней')}` : 'Окно закрыто. Доступны свободные агенты.'}</span></button><div class="g" style="position:relative" data-a="go:search">${figs(st, 4.6, 10.4)}</div><div style="background:rgba(6,9,14,.9);padding:.4rem .8rem;position:relative;z-index:9"><span class="sm mut">Спортивный директор советует</span>${st.map(p => `<button class="row" style="padding:.12rem 0;width:100%" data-a="go:pl:${p.id}">${rt(p.o)}<b class="g ell b6">${esc(sn(p))}</b><span class="sm mut">${money(valueOf(p, G.d))}</span></button>`).join('')}</div></div>
 <button class="tile" data-a="go:offers"><div class="row"><h2 class="g">Предложения</h2>${G.offers.length ? `<span class="dot">${G.offers.length}</span>` : ''}</div><div class="g col" style="justify-content:center;gap:.25rem">${
   G.offers
     .slice(0, TN(3, 7))
     .map(
       o =>
         `<div class="row sm"><span class="g ell">${esc(sn(P(o.p)))}</span><b>${o.t === 'loan' ? 'аренда' : money(o.fee)}</b></div>`
     )
     .join('') || '<span class="mut sm">Новых предложений нет</span>'
 }</div></button>
 <button class="tile" data-a="go:short"><h2>Избранное</h2><div class="g col" style="justify-content:center;gap:.25rem">${
   G.short
     .filter(P)
     .slice(0, TN(3, 7))
     .map(i => `<div class="row sm"><span class="g ell">${esc(sn(P(i)))}</span>${rt(P(i).o)}</div>`)
     .join('') || '<span class="mut sm">Добавляйте игроков со страницы профиля</span>'
 }</div></button>
 <button class="tile" data-a="go:listed"><h2>На продажу</h2><div class="g row"><span class="huge">${ls.length}</span></div><span class="sm mut">Выставлены на трансфер или в аренду</span></button>
 <button class="tile" data-a="go:tlog"><h2>Все переходы</h2><div class="g col" style="justify-content:center;gap:.25rem">${
   G.tlog
     .slice(0, TN(3, 7))
     .map(
       x =>
         `<div class="row sm"><span class="g ell">${esc(SET.cyr && x.ru ? x.ru : x.n)}</span><span class="mut">${x.l ? 'аренда' : x.fee ? money(x.fee) : 'бесплатно'}</span></div>`
     )
     .join('') || '<span class="mut sm">Переходов пока не было</span>'
 }</div></button></div>`;
};
HUB.sea = () => {
  const c = uc(),
    k = c.lg,
    tb = table(k),
    me = tb.findIndex(x => x.c === c.i),
    s0 = clamp(me - 3, 0, tb.length - TN(7, 9)),
    sc = G.sc[k] || {},
    tp = Object.keys(sc)
      .filter(i => P(+i) && sc[i][0])
      .sort((a, b) => sc[b][0] - sc[a][0])
      .slice(0, TN(3, 5)),
    cs = [k, ...Object.keys(EUR), 'CUP_' + LG[k].c, 'LC_ENG']
      .filter(
        x =>
          x === k ||
          (G.cp[x] &&
            (x.startsWith('CUP') ||
              (x === 'LC_ENG' && LG[k].c === 'ENG') ||
              (G.cp[x].teams && G.cp[x].teams.includes(c.i))))
      )
      .slice(0, 4);
  const st = x => {
    if (x === k) return tb[me].p ? `${me + 1}-е место` : 'старт в августе';
    const r = reached(x, c.i),
      o = outOf(x, c.i);
    return r === 'W' ? 'трофей взят' : o ? 'вылет' : r ? RN[r] : 'общий этап';
  };
  return `<div class="hub" style="grid-template-rows:1.25fr 1fr;grid-template-columns:1fr"><div style="display:grid;grid-template-columns:repeat(${cs.length},1fr);gap:.55rem;min-height:0">${cs.map((x, i) => `<button class="tile ${i ? '' : 'pri'}" data-a="${x === k ? 'go:tables:' + k : 'go:cups:' + x}" style="padding:0;background:linear-gradient(180deg,rgba(11,15,22,.35),rgba(11,15,22,.9))"><div class="g" style="min-height:0;padding-top:.3rem">${tro(x, '', 'data-flat="1" data-sp=".7"')}</div><div class="c" style="padding:.35rem .5rem .55rem"><b class="cd ell" style="font-size:0.862rem;text-transform:uppercase;display:block">${kName(x)}</b><span class="sm ${outOf(x, c.i) && x !== k ? 'bad' : 'mut'}">${st(x)}</span></div></button>`).join('')}</div>
 <div style="display:grid;grid-template-columns:1.3fr 1fr 1fr .95fr;gap:.55rem;min-height:0"><button class="tile" data-a="go:tables:${k}" style="padding:.5rem 0 .2rem"><table class="t sm">${tb
   .slice(s0, s0 + TN(6, 9))
   .map(
     (x, i) =>
       `<tr class="${x.c === c.i ? 'me' : ''}"><td class="num" style="height:1.14rem;padding-top:0;padding-bottom:0">${s0 + i + 1}</td><td style="height:1.14rem;padding:0"><span class="row" style="gap:.35rem">${badge(C(x.c), 's').replace('bdg s"', 'bdg s" style="width:1rem;height:1rem"')}<span class="ell">${esc(cn(x.c))}</span></span></td><td class="r num mut" style="height:1.14rem;padding:0 .3rem">${x.p}</td><td class="r num" style="height:1.14rem;padding:0 .8rem 0 0"><b>${x.pts}</b></td></tr>`
   )
   .join('')}</table></button>
 <button class="tile" data-a="go:cal"><h2>Календарь</h2><div class="g col" style="justify-content:center;gap:.2rem">${cFx(
   c.i
 )
   .filter(f => f.s)
   .slice(-TN(2, 4))
   .concat(
     cFx(c.i)
       .filter(f => !f.s)
       .slice(0, TN(2, 4))
   )
   .map(f => {
     const i = f.h === c.i ? 0 : 1;
     return `<div class="row sm"><span class="mut" style="width:2.900rem">${fds(f.d)}</span><span class="g ell">${esc(cn(i ? f.h : f.a))}</span><b class="${f.s ? (f.s[i] > f.s[1 - i] ? 'good' : f.s[i] < f.s[1 - i] ? 'bad' : '') : 'mut'}">${f.s ? f.s[0] + ':' + f.s[1] : i ? 'Г' : 'Д'}</b></div>`;
   })
   .join('')}</div></button>
 <button class="tile" data-a="go:stats:${k}"><h2>Бомбардиры</h2><div class="g col" style="justify-content:center;gap:.25rem">${tp.map(i => `<div class="row sm">${face(P(+i)).replace('class="fc', 'style="width:1.500rem;height:1.500rem" class="fc')}<span class="g ell">${esc(sn(P(+i)))}</span><b class="cd" style="font-size:0.885rem">${sc[i][0]}</b></div>`).join('') || '<span class="mut sm">Чемпионат ещё не начался</span>'}</div></button><button class="tile" data-a="go:awards"><h2>Награды</h2><div class="g col" style="justify-content:center;gap:.3rem">${(() => {
   const x = (G.aw || [])[0];
   if (!x) return '<span class="mut sm">Игрок месяца, тренер месяца и команда тура</span>';
   const p = P(x.p.p);
   return `<span class="sm mut">Игрок месяца</span><div class="row" style="gap:.45rem">${p ? face(p) : ''}<b class="b6 ell">${esc(p ? sn(p) : x.p.n)}</b></div>${TBL() ? `<span class="sm mut">Тренер: ${esc(x.t.n)}</span>` : ''}`;
 })()}</div></button></div></div>`;
};
HUB.off = () => {
  const u = G.u,
    c = uc();
  return `<div class="hub" style="grid-template-columns:1.45fr 1fr 1fr;grid-template-rows:1fr 1fr">
 <button class="tile pri" data-a="go:goals" style="grid-row:1/3"><h2 style="font-size:1.2rem">Цели руководства</h2><div class="row"><span class="huge" style="color:${vcol(u.conf)}">${Math.round(u.conf)}%</span><span class="sm">Доверие: руководство ${boardWord(u.conf)}</span></div><div class="g col" style="justify-content:space-evenly;gap:.2rem">${u.goals
   .map(g => {
     const s = goalState(g);
     return `<div class="sm"><div class="b6 ell">${g.x}</div><span class="${s.ok ? 'good' : 'bad'}">${s.v}</span></div>`;
   })
   .join('')}</div></button>
 <button class="tile" data-a="go:fin"><h2>Финансы</h2><div class="g row"><span class="big">${money(c.bal)}</span></div><span class="sm mut">Зарплаты ${money(wageBill(c))} в неделю</span></button>
 <button class="tile" data-a="go:mgr" style="padding:0"><div style="padding:.7rem .8rem 0"><h2>Трофеи</h2></div><div class="g" style="min-height:0">${u.troph.length ? tro(u.troph[u.troph.length - 1].k, '', 'data-flat="1"') : '<div class="mut sm" style="padding:.8rem">Витрина пока пуста</div>'}</div><div style="padding:0 .8rem .6rem" class="sm mut">${esc(u.nm)}, репутация ${Math.round(u.rep)}</div></button>
 <div class="tile" style="gap:.45rem"><button class="g" data-a="go:mgrs"><h2>Тренеры лиги</h2><span class="sm mut">Кто на грани отставки: ${G.clubs.filter(x => x.lg === c.lg && x.mg && x.mg.j < 30).length}</span></button><button class="g" data-a="go:jobsm" style="border-top:1px solid rgba(255,255,255,.16);padding-top:.5rem"><h2>Вакансии</h2><span class="sm mut">Клубы, которые готовы вас нанять</span></button></div>
 <div class="tile" style="gap:.4rem;justify-content:center"><button class="b f" data-a="save">Сохранить игру</button><div class="row"><button class="b g" data-a="go:set">Настройки</button><button class="b g" data-a="exit">Выйти</button></div></div></div>`;
};
ACT.save = async () => {
  if (await saveGame()) toast('Игра сохранена');
};
ACT.exit = () =>
  ask('Выйти в главное меню?', 'Игра сохранится автоматически.', 'Сохранить и выйти', async () => {
    await saveGame();
    G = null;
    applyTheme();
    NAV = [{ s: 'menu', a: {} }];
    render();
  });
// ---------- advancing ----------
const ADV = { on: false };
function stopWhy(b) {
  if (G.ch && G.ch.sh) {
    ADV.on = false;
    NAV = [{ s: 'che', a: {} }];
    render();
    saveGame();
    return true;
  }
  if (!G.u.sacked && isDL(G.d) && !(G.dl && G.dl.d === G.d) && !userFx() && !G.cer?.length) {
    ADV.on = false;
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'dl', a: {} },
    ];
    render();
    return true;
  }
  if (G.u.sacked) {
    NAV = [{ s: 'jobs', a: {} }];
    ADV.on = false;
    render();
    saveGame();
    return true;
  }
  if (G.cer && G.cer.length) {
    ADV.on = false;
    NAV = [{ s: 'cer', a: {} }];
    render();
    saveGame();
    return true;
  }
  if (G.sum) {
    ADV.on = false;
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'sum', a: {} },
    ];
    render();
    saveGame();
    return true;
  }
  if (userFx()) return true;
  return G.inbox.some(m => m.id > b && !m.r && m.a && m.a.t !== 'acad');
}
function advLoop() {
  if (!ADV.on) return;
  const b = G.mid;
  const t0 = performance.now();
  endDay();
  if (stopWhy(b)) {
    ADV.on = false;
    if (cur().s === 'hub') render();
    saveGame();
    return;
  }
  if (cur().s === 'hub') render();
  setTimeout(advLoop, Math.max(16, (LG[uc().lg] ? 150 : 80) - (performance.now() - t0)));
}
ACT.adv = () => {
  if (ADV.on) return;
  ADV.on = true;
  render();
  setTimeout(advLoop, 30);
};
ACT.advStop = () => {
  ADV.on = false;
  render();
};
ACT.day = () => {
  const b = G.mid;
  endDay();
  if (!stopWhy(b) || cur().s === 'hub') render();
};
ACT.simM = () =>
  ask('Рассчитать матч?', 'Матч сыграет ассистент, вы сразу увидите итог.', 'Рассчитать', () => {
    const f = userFx();
    fixTac();
    const r = quickSim(f);
    applyResult(f, r);
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'post', a: { f: f.id, r } },
    ];
    render();
    endDayRest();
  });
function endDayRest() {} // the rest of the day is simulated when the day ends
