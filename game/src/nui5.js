'use strict';
// ---------- the new look: menu, saves, new career, challenges, settings, music, pictures, base, editor, skipping ----------
for (const s of ['set', 'music', 'look', 'photos', 'nophoto', 'trph', 'data', 'edit', 'edp', 'skip'])
  USS[s] = 'of';
const uMetas = () => Object.values(METAS).sort((a, b) => b.at - a.at),
  uMeC = m => ({ ...m, n: m.club }), // the club of a save
  uMeN = m => esc(SET.cyr && m.ru ? m.ru : m.club);
// redraws the right part of a screen that has no big player
const uPut = f => id => {
  const e = $('#uSd');
  if (!e) return;
  e.innerHTML = f(id);
  e.classList.remove('u-sw');
  e.offsetWidth;
  e.classList.add('u-sw');
  mountTro();
};
// the colour of the screen follows the chosen club without drawing the screen again
const uTint = () => {
  const s = uSec(cur()),
    e = $('.ux');
  if (e) ['--a', '--b', '--c'].forEach((k, i) => e.style.setProperty(k, s[i]));
};
// a line that opens another screen
const uLk = (n, v, a) =>
  `<button class="u-fl" data-a="${a}"><span>${n}</span><b class="ell">${v}</b><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1.500 1.500 6 6l-4.500 4.500" fill="none" stroke="currentColor" stroke-width="1.800"/></svg></button>`;

// ---------- main menu ----------
uReg(
  'menu',
  () => {
    const L = uMetas(),
      m = L[0],
      s = uSec(cur()),
      r = (a, n, x, on) =>
        `<button class="u-rw ${on ? 'on pri' : ''} ${x ? 'big' : ''}" data-a="${a}"><b class="wd">${n}</b>${x ? `<small class="ell">${x}</small>` : ''}</button>`;
    U.tb = '';
    return `<div class="ux mm u-mm ${SET.me ? 'me' : ''}" style="--a:${s[0]};--b:${s[1]};--c:${s[2]}"><div class="u-bg">${UFAC}</div>${SET.me ? '<img class="u-me" alt="" src="img/me.webp" onerror="this.remove()">' : ''}<div class="u-mtr">${tro(menuTro(m))}</div><header class="u-hd"><span class="u-sp"></span><div class="mnow">${MUS.pill()}</div></header><div class="u-mnu"><h1 class="wd">Карьера<br>тренера</h1><p class="m">Сезон 2026/27</p>${uRows(
      [
        m &&
          r(
            'load:' + m.slot,
            'Продолжить',
            `${uMeN(m)}, ${fds(m.d)}${m.pos ? `, ${m.pos}-е место` : ''}${m.nx ? `<br><i class="mnx">${esc(m.nx)}</i>` : ''}`,
            1
          ),
        r('go:newc', 'Новая карьера', '', !m),
        r('go:chal', 'Вызовы'),
        m && r('go:saves', 'Загрузить'),
      ].filter(Boolean)
    )}</div><footer class="u-ft"><button data-a="go:set">Настройки</button><button data-a="go:edit">Редактор</button><button data-a="go:data">База и картинки</button></footer></div>`;
  },
  uMvAll
);

// ---------- saves ----------
const uSvS = s => {
  const m = METAS[s];
  if (!m) return '';
  return `${uCr(uMeC(m), esc(m.nm))}<div class="u-dd">${uF3([
    ['Дата', fdy(m.d)],
    LG[m.lg] && [kName(m.lg), m.pos ? m.pos + '-е место' : 'сезон впереди'],
  ])}<div class="u-bs"><button class="u-bt w" data-a="load:${s}">Загрузить</button><button class="u-bt" data-a="delS:${s}">Удалить</button></div></div>`;
};
U.side.sv = uPut(uSvS);
U.open.sv = U.act.sv = s => ACT.load(s);
uReg(
  'saves',
  () => {
    const L = uMetas(),
      o = {
        lead: [[2.2, m => badge(uMeC(m))]],
        c: [['', 'Дата', m => fd(m.d) + ' ' + yr(m.d), TN(7, 7)]],
      },
      w = uNw(o);
    uKeep('sv', L, m => m.slot);
    o.nm = ['Карьера', m => uNm(cn(uMeC(m)), w, `<small class="ell">${esc(m.nm)}</small>`)];
    return uPage({
      t: 'Загрузить карьеру',
      cls: 'u-sq u-tbl u-sv',
      b: `${uTab({ ...o, k: 'sv', L, id: m => m.slot, e: 'Сохранений пока нет. Начните новую карьеру.' })}<div class="u-sd" id="uSd">${uSvS(U.sel.sv)}</div>`,
    });
  },
  uMvAll
);

// ---------- new career ----------
// players of the base as the new career will see them. cl: the club, there is no career yet
const uDbP = s =>
  DB.players
    .filter(p => p[0] === s.i)
    .sort((a, b) => b[7] - a[7])
    .map(x => ({
      id: 'n' + pk(x),
      k: pk(x),
      n: x[1],
      ru: x[2],
      nat: x[3],
      b: D(x[4], 1, 1) + x[5],
      pos: x[6].split(','),
      o: x[7],
      no: x[10],
      cl: s,
    }));
const uDif = [
  ['Лёгкая', 'Бюджет больше, руководство терпеливее', 1.8],
  ['Обычная', 'Сбалансированные цены и ожидания', 1],
  ['Высокая', 'Дорогие трансферы, требовательное руководство', 1],
];
const uNcB = s => money(budgetOf({ r: s.r, lg: s.lg }) * uDif[NC.diff][2]);
function uNcS() {
  const s = NC.c,
    n = cn(s),
    w = uIw() + TN(0.3, 1.2);
  return `<div class="u-id u-nid">${badge(s)}<div><div class="wd" style="${uFit(n, w, TN(1.15, 1.5))}">${esc(n)}</div><span class="m ell">${esc(s.st || 'Домашний стадион')}, ${s.cap.toLocaleString('ru')} мест</span></div></div><div class="u-dd">${uF3(
    [
      ['Сила и бюджет', `${Math.round(s.r)}<i class="u-dt2"></i>${uNcB(s)}`],
      TBL() && [
        'Лучшие',
        `<span class="u-bp">${uDbP(s)
          .slice(0, 2)
          .map(p => `${esc(sn(p))} ${p.o}`)
          .join(', ')}</span>`,
      ],
    ]
  )}${uSel(
    'ncD',
    'Сложность',
    NC.diff,
    uDif.map((x, i) => [i, x[0], x[1]]),
    v => ACT.ncD(v)
  )}<button class="u-bt w pri" data-a="startC">Начать карьеру</button></div>`;
}
uReg(
  'newc',
  () => {
    const L = ncClubs(),
      o = {
        lead: [[2, badge]],
        c: [
          ['', 'Сила', c => `<b>${Math.round(c.r)}</b>`, TN(2.6, 2.6)],
          ['', 'Бюджет', uNcB, TN(4.2, 4)],
        ],
      },
      w = uNw(o);
    NC.c = L.find(c => c.i === NC.club) || L[0];
    NC.club = U.sel.nc = NC.c.i;
    U.cur = 'nc';
    o.nm = ['Клуб', c => uNm(cn(c), w)];
    return uPage({
      t: 'Новая карьера',
      k: 'newc',
      lg: NC.c,
      cls: 'u-sq u-ncr',
      back: '<div class="u-hr" id="uHr"></div>',
      r: `${uSel(
        'ncL',
        'Лига',
        NC.lg,
        () => Object.keys(LG).map(k => [k, LG[k].n, CTRY[LG[k].c]]),
        v => ACT.ncL(v),
        { c: 'u-pi', t: 0 }
      )}${uSel(
        'ncK',
        'Страна тренера',
        NC.nat,
        () => uNats(),
        v => {
          ACT.ncK(v);
          render();
        },
        { c: 'u-pi', t: 0 }
      )}<label class="u-qi"><input type="text" maxlength="28" value="${esc(NC.nm)}" data-i="ncN" placeholder="Имя тренера" aria-label="Имя тренера"></label>`,
      b: `${uTab({ ...o, k: 'nc', sk: 'nc' + NC.lg, L, id: c => c.i })}<div class="u-sd" id="uSd">${uNcS()}</div>`,
    });
  },
  () => {
    const star = () => uDbP(NC.c)[0];
    uLink('nc', uNcS, star)();
    const put = U.side.nc;
    U.side.nc = i => {
      NC.club = i;
      NC.c = ncClubs().find(c => c.i === i);
      uTint();
      const b = $('.u-lg');
      if (b) b.innerHTML = badge(NC.c);
      put(i);
    };
  }
);
U.open.nc = U.act.nc = () => {};
const uNats = () =>
  Object.keys(NAT)
    .filter(k => k !== 'KVX')
    .sort((a, b) => natN(a).localeCompare(natN(b), 'ru'))
    .map(k => [k, `${flag(k)} ${natN(k)}`]);

// ---------- challenges ----------
const uChD = l =>
  `<span class="u-lvl">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
function uChS(i) {
  const c = CHL[i];
  CS.id = c.id;
  if (!c.lg.includes(CS.lg)) CS.lg = c.lg[0];
  return `<div class="wd u-h2" style="${uFit(c.n, TN(16.5, 20), TN(1.3, 2))}">${c.n}</div><p class="m">${LVN[c.l]}${(SET.chd || {})[c.id] ? ', <b class="up">пройден</b>' : ''}</p><div class="u-dd"><p>${c.x}</p><p class="m">Цель</p><b class="wd u-goal">${c.g}</b>${
    c.lg.length > 1
      ? uSel(
          'chG',
          'Лига',
          CS.lg,
          c.lg.map(k => [k, LG[k].n]),
          v => ACT.chG(v)
        )
      : ''
  }<button class="u-bt w" data-a="chGo">Начать вызов</button>${TBL() ? '<p class="m">Вызов займёт свободное место среди сохранений. После финиша карьеру можно продолжить.</p>' : ''}</div>`;
}
U.side.ch = uPut(uChS);
U.open.ch = U.act.ch = () => {};
uReg(
  'chal',
  () => {
    const dn = SET.chd || {},
      o = {
        lead: [],
        c: [
          ['', 'Сложность', c => uChD(c.l), TN(5, 4.6)],
          ['', '', c => (dn[c.id] ? '<b class="up">Пройден</b>' : ''), TN(4, 4)],
        ],
      },
      w = uNw(o);
    U.sel.ch = CHL.findIndex(c => c.id === CS.id);
    U.cur = 'ch';
    o.nm = ['Вызов', c => uNm(c.n, w)];
    return uPage({
      t: 'Вызовы',
      cls: 'u-sq u-cha',
      r: `<span class="u-n">Пройдено ${Object.keys(dn).length} из ${CHL.length}</span>`,
      b: `${uTab({ ...o, k: 'ch', L: CHL, id: c => CHL.indexOf(c) })}<div class="u-sd" id="uSd">${uChS(U.sel.ch)}</div>`,
    });
  },
  uMvAll
);
const uFull = (cls, h, s = uSec(cur())) =>
  `<div class="ux u-ful ${cls}" style="--a:${s[0]};--b:${s[1]};--c:${s[2]}"><div class="u-bg">${UFAC}</div>${h}</div>`;
uReg('chw', () =>
  uFull(
    '',
    '<div class="u-fb"><h1 class="wd">Готовлю сценарий</h1><p class="m" id="chw">Составляю календарь</p></div>'
  )
);
const uCcP = i => {
  const x = C(i),
    t = G.tb[x.lg]?.[i];
  return t && t[0] ? `${posIn(x.lg, i)}-е место, ${uPts(t[6])}` : LG[x.lg].n;
};
const uCcS = i =>
  `${uCr(C(i), uCcP(i))}<div class="u-dd">${uF3([
    ['Сила', Math.round(C(i).r)],
    ['Стадион', `<span class="u-sml">${esc(C(i).st || 'Домашний')}</span>`],
  ])}<button class="u-bt w" data-a="chC:${i}">Возглавить клуб</button></div>`;
U.side.cc = uPut(uCcS);
U.open.cc = U.act.cc = i => ACT.chC(i);
uReg(
  'chc',
  () => {
    const o = {
        lead: [[2, i => badge(C(i))]],
        c: [['', 'Сила', i => `<b>${Math.round(C(i).r)}</b>`, TN(3, 3)]],
      },
      w = uNw(o);
    uKeep('cc', CP.l, i => i);
    o.nm = ['Клуб', i => uNm(cn(i), w, `<small class="ell">${uCcP(i)}</small>`)];
    return uPage({
      t: 'Выберите клуб',
      cls: 'u-sq u-tbl u-sv',
      r: `<span class="u-n">${CHL.find(x => x.id === CP.id).n}</span>`,
      b: `${uTab({ ...o, k: 'cc', L: CP.l, id: i => i })}<div class="u-sd" id="uSd">${uCcS(U.sel.cc)}</div>`,
    });
  },
  uMvAll
);
const uCheA = SCR.che.after;
uReg(
  'che',
  () => {
    const h = G.ch,
      c = CHL.find(x => x.id === h.id),
      ok = h.r > 0,
      b = C(h.c);
    return uFull(
      ok ? 'ok' : 'no',
      `${ok ? '<canvas id="cf"></canvas>' : ''}<div class="u-fb">${badge(b, 'xl')}<h1 class="wd">${ok ? 'Вызов пройден' : 'Не получилось'}</h1><p>«${c.n}». Цель: ${c.g[0].toLowerCase() + c.g.slice(1)}</p><div class="u-bs"><button class="u-bt w pri" data-a="chX">Продолжить карьеру</button><button class="u-bt" data-a="chM">К другим вызовам</button></div></div>`,
      uMix(uSolid(b))
    );
  },
  a => uCheA(a)
);

// ---------- settings ----------
let uStT = 'g';
const USTT = [
  ['g', 'Игра'],
  ['m', 'Матч'],
  ['i', 'Об игре'],
];
const uSt = {
  g: () => [
    uTg('stS:cyr', 'Имена по-русски', SET.cyr, 'Игроки и клубы'),
    uTg('stS:ev', 'Неожиданные события', SET.ev !== 0, 'Иногда в клубе что-то случается'),
    uTg('stHn', 'Подсказки на экранах', SET.hn !== 0, 'Включите снова, чтобы показать все'),
    uTg('stS:me', 'Ваше фото в меню', SET.me),
    uTg('stS:p3', '3D-сцены', SET.p3 !== 0, 'Пресс-конференции, награждение, подписание'),
    uTg('stS:kb', 'Разговоры с президентом', SET.kb !== 0, 'Продажа звезды, ультиматум, увольнение'),
    uTg('stS:sg', 'Сцены подписания', SET.sg !== 0, 'Новый игрок на поле стадиона'),
    uTg('stS:dc', 'Карточки сделок', SET.dc !== 0, 'Куплен, продан, взят в аренду'),
    uLk('Внешность тренера', SET.look ? 'Изменить' : 'Выбрать', 'go:look'),
    uLk('Музыка в меню', MUS.L.length ? 'Песен: ' + MUS.L.length : 'Добавить', 'go:music'),
  ],
  m: () => [
    uSel(
      'cam',
      'Камера',
      SET.cam,
      [
        ['tv', 'Трибуна'],
        ['top', 'Сверху'],
      ],
      v => ACT.stS('cam', v)
    ),
    uSel(
      'len',
      'Длина матча',
      SET.len,
      [
        [0.7, '5 минут'],
        [1, '7 минут'],
        [1.6, '11 минут'],
      ],
      v => ACT.stS('len', v)
    ),
    uTg('stS:snd', 'Звук матча', SET.snd),
    uTg('stS:clk', 'Щелчок кнопок', SET.clk !== 0),
    uTg('stS:nm', 'Имя игрока с мячом', SET.nm),
    uTg('stS:intro', 'Заставка перед матчем', SET.intro),
    uSel(
      'tn',
      'Выход из тоннеля',
      SET.tn ?? 1,
      [
        [1, 'Большие матчи'],
        [2, 'Все матчи'],
        [0, 'Выключен'],
      ],
      v => ACT.stS('tn', v)
    ),
    uSel(
      'tk',
      'Полёт к доске тактики',
      SET.tk ?? 1,
      [
        [1, 'Раз перед матчем'],
        [2, 'Каждый раз'],
        [0, 'Выключен'],
      ],
      v => ACT.stS('tk', v)
    ),
    uTg('stS:fan', 'Мелодия турнира', SET.fan, 'Звучит в заставке'),
  ],
};
const uAbout = `<p>Игра хранится только на этом устройстве и работает без интернета.</p><p>Часть предметов на базе: NVIDIA SimReady Assets (CC BY 4.0), упрощены. Движения футболистов: Anderson Rohr.</p><p>Составы: Википедия (CC BY-SA 4.0), декабрь 2026 года. Даты рождения, рост, позиции и рабочая нога сверены с Wikidata, Reep и transfermarkt-datasets (CC0). Знак ≈ означает, что точных данных в этих источниках нет. Рейтинги, цены и характеристики придуманы для этой игры и не являются официальными. Игра не связана с EA, FIFA, лигами и клубами.</p><p>Шрифты Golos Text, Roboto Flex и Sofia Sans: лицензия OFL. 3D-сцены, кубки и форма сделаны для этой игры в Blender; окружение, мебель и текстуры Poly Haven, фигура из Blender Human Base Meshes (всё CC0). Люди и движения в пресс-зале: Microsoft Rocketbox (MIT). 3D показывает three.js (MIT), модели распаковывает Draco (Apache 2.0).</p>`;
uReg('set', () =>
  uPage({
    t: 'Настройки',
    cls: 'u-stg',
    tabs: USTT.map(([k, n]) => [n, 'uStT:' + k, k === uStT]),
    b:
      uStT === 'i'
        ? `<div class="sc u-abt">${uAbout}</div>`
        : `<div class="sc u-g2c" data-k="set${uStT}">${uSt[uStT]().join('')}</div>`,
  })
);
ACT.uStT = k => {
  uDir(
    USTT.map(x => x[0]),
    uStT,
    k
  );
  uStT = k;
  render();
};

// ---------- music ----------
let uMuT = 'l';
const uMuI = () => MUS.L.findIndex(t => t.id === MUS.id);
function uMuS(i) {
  const t = MUS.L[i];
  if (!t) return '';
  return `<div class="wd u-h2" style="${uFit(t.n, TN(16.2, 19.3), TN(1.15, 1.7))}">${esc(t.n)}</div><p class="m ell">${[t.a ? esc(t.a) : '', mmss(t.s)].filter(Boolean).join(', ')}</p><div class="u-dd">${uLk('Турнир', t.k ? kName(t.k) : 'Нет', 'muCup:' + t.id)}${TBL() ? '<p class="m">Песня турнира играет на его экранах и перед его матчами. В общей очереди её не будет.</p>' : ''}<div class="u-bs"><button class="u-bt w" data-a="muPlay:${t.id}">Играть</button><button class="u-bt" data-a="muDel:${t.id}">Удалить</button></div></div>`;
}
U.side.mu = uPut(uMuS);
U.open.mu = U.act.mu = i => ACT.muPlay(MUS.L[i].id);
uReg(
  'music',
  () => {
    const L = MUS.L,
      o = {
        lead: [
          [
            1.6,
            t => `<i class="u-pm ${t.id === MUS.id && SET.mus ? 'on' : ''}" data-t="${t.id}">${IC.play}</i>`,
          ],
        ],
        c: [
          ['', 'Турнир', t => `<span class="m">${t.k ? kName(t.k) : ''}</span>`, TN(7, 7)],
          ['', 'Время', t => mmss(t.s), TN(3, 3)],
        ],
      },
      w = uNw(o);
    if (!L[U.sel.mu]) U.sel.mu = Math.max(0, uMuI());
    U.cur = 'mu';
    o.nm = ['Песня', t => uNm(t.n, w, t.a ? `<small class="ell">${esc(t.a)}</small>` : '')];
    return uPage({
      t: 'Музыка',
      cls: uMuT === 'l' ? 'u-sq u-mus' : 'u-stg',
      tabs: [
        ['Песни', 'uMuT:l', uMuT === 'l'],
        ['Воспроизведение', 'uMuT:s', uMuT === 's'],
      ],
      b:
        uMuT === 'l'
          ? `<div class="u-lw mul"><div id="mur"></div>${uTab({ ...o, k: 'mu', L, id: t => L.indexOf(t), e: 'Песен пока нет. Нажмите «Добавить песни» и выберите файлы на устройстве, можно сразу несколько. Подходят MP3, M4A, OGG, WAV и FLAC.' })}</div><div class="u-sd" id="uSd">${uMuS(U.sel.mu)}</div>`
          : `<div class="sc u-g2c">${uTg('muS:mus', 'Музыка', SET.mus, 'Играет в меню и в карьере, во время матча умолкает')}${uTg('muS:mur', 'Вперемешку', SET.mur)}${uRng('muV', 'Громкость', SET.muv, 0, 100, 5, v => v + '%')}<p class="m">Песни хранятся только на этом устройстве.</p></div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Добавить песни', 'muAdd'],
      ],
    });
  },
  uMvAll
);
ACT.muV = v => {
  SET.muv = +v;
  clearInterval(MUS.ft);
  if (MUS.au) MUS.au.volume = MUS.vol();
  clearTimeout(uMuI.t);
  uMuI.t = setTimeout(saveSet, 400);
};
ACT.uMuT = k => {
  uDir(['l', 's'], uMuT, k);
  uMuT = k;
  render();
};

// ---------- the look of the coach ----------
uReg('look', () => {
  const on = COACH.includes(SET.look) ? SET.look : COACH[0];
  return uPage({
    t: 'Внешность тренера',
    cls: 'u-lok',
    b: `<div class="sc u-lkg" data-k="look">${COACH.map(id => `<button data-a="lookS:${id}" class="${SET.look === id ? 'on pri' : ''}"><img alt="" src="img/press/c/${id}.webp"></button>`).join('')}</div><div class="u-lkb"><img alt="" src="img/press/c/${on}.webp"><p>${PRS.nxS ? 'Выберите, как вы будете выглядеть на пресс-конференциях.' : 'Так вы будете выглядеть на пресс-конференциях.'}</p></div>`,
  });
});

// ---------- pictures and base: four tabs ----------
const UDB = [
  ['photos', 'Картинки'],
  ['lica', 'Где взять лица'],
  ['nophoto', 'Без фото'],
  ['trph', 'Кубки'],
  ['data', 'База игроков'],
];
ACT.uDb = s => {
  uDir(
    UDB.map(x => x[0]),
    cur().s,
    s
  );
  rep(s, {});
};
const uDbF = (s, o) =>
  uPage({ t: 'База и картинки', k: 'dbf', tabs: UDB.map(([k, n]) => [n, 'uDb:' + k, k === s]), ...o });
const uNum = L =>
  `<div class="u-num">${L.map(([v, n]) => `<div><b class="wd">${v.toLocaleString('ru')}</b><span>${n}</span></div>`).join('')}</div>`;
// where the coach finds fresh faces: the game has none of its own and reads the packs of Football Manager by the number of a player
uReg('lica', () => {
  const n = (DB.fm || []).filter(Boolean).length,
    T = [
      [
        'Откройте в браузере',
        'sortitoutsi.net, раздел Graphics, набор Cut-Out Player Faces Megapack. Новые версии выходят примерно раз в месяц.',
      ],
      [
        'Скачайте обновления, а не весь набор',
        'Весь набор весит больше 15 ГБ. Кнопка «Download Changes File» у последних версий даёт только новые лица: от 90 до 230 МБ за версию.',
      ],
      [
        'Распакуйте, если архив не ZIP',
        'Игра читает ZIP. Файлы RAR и 7z сначала распакуйте любым архиватором на планшете.',
      ],
      [
        'Загрузите в игру',
        'Нажмите «Выбрать ZIP» или «Выбрать картинки» и отметьте все файлы. Имена менять не нужно: игра узнаёт игрока по номеру в имени файла и берёт только тех, кто есть в базе.',
      ],
    ];
  return uDbF('lica', {
    cls: 'u-fil',
    b: `<div class="u-fil1">${uNum([
      [Object.keys(PH).length, 'лиц загружено'],
      [n, 'игроков с номером для набора'],
    ])}<div class="u-bs"><button class="u-bt w pri" data-a="phZip">Выбрать ZIP</button><button class="u-bt" data-a="phMany">Выбрать картинки</button></div><div id="phr"></div></div><div class="sc u-abt u-how" data-k="lic"><ol>${T.map(x => `<li><b>${x[0]}</b><p>${x[1]}</p></li>`).join('')}</ol></div>`,
    foot: [['B', 'Назад', 'back']],
  });
});
uReg('photos', () => {
  const np = Object.keys(PH).length,
    nc = Object.keys(CR).filter(k => k[0] === 'c').length,
    nl = Object.keys(CR).length - nc;
  return uDbF('photos', {
    cls: 'u-fil',
    b: `<div class="u-fil1">${uNum([
      [nc, plural(nc, 'эмблема клуба', 'эмблемы клубов', 'эмблем клубов')],
      [nl, plural(nl, 'знак турнира', 'знака турниров', 'знаков турниров')],
      [np, plural(np, 'фото игрока', 'фото игроков', 'фото игроков')],
    ])}<div class="u-bs"><button class="u-bt w pri" data-a="phMany">Выбрать картинки</button><button class="u-bt" data-a="phZip">Выбрать ZIP</button></div><div id="phr"></div></div><div class="sc u-abt" data-k="pht"><p>Загрузите свои картинки с устройства. Они появятся в таблицах, матчах, на поле, в карточках, а эмблемы ещё и на форме.</p><h3>Клубы</h3><p>Файл называется как клуб: <b>Arsenal.png</b>, <b>Реал Мадрид.png</b>. Лучше всего PNG с прозрачным фоном.</p><h3>Игроки</h3><p>Файл называется как игрок: <b>Erling Haaland.png</b> или <b>Букайо Сака.jpg</b>. Хватит и фамилии, если она одна такая. Имя игра найдёт и в длинном названии, например <b>Erling Haaland 2025 (cropped).jpg</b>.</p><h3>Все лица сразу</h3><p>Подходит ZIP с набором лиц для Football Manager: файлы в нём названы номерами, игра знает номера ${(DB.fm || []).filter(x => x).length.toLocaleString('ru')} игроков. Если архив из нескольких частей, выберите все части вместе.</p><h3>Турниры</h3><p>Например <b>Premier League.png</b> или <b>Лига чемпионов.png</b>.</p><p class="m">Можно выбрать сразу сотни файлов или несколько архивов ZIP. Если картинка есть в разных размерах, игра возьмёт самую большую. Картинки хранятся только на этом устройстве и никуда не отправляются. По одной их ставят в профиле игрока и в редакторе клуба.</p></div>`,
    foot: [['B', 'Назад', 'back'], np + nc + nl > 0 && ['', 'Удалить все картинки', 'phClr']],
  });
});
uReg('data', () => {
  const ch = Object.keys(DPX.p).length,
    ad = DPX.a.length;
  return uDbF('data', {
    cls: 'u-fil',
    b: `<div class="u-fil1">${uNum([
      [DB.players.length, plural(DB.players.length, 'игрок в базе', 'игрока в базе', 'игроков в базе')],
      [ch, 'изменено из файла'],
      [ad, 'добавлено из файла'],
    ])}<div class="u-bs"><button class="u-bt w pri" data-a="dbLoad">Загрузить таблицу</button><button class="u-bt" data-a="dbSave">${TN('Сохранить', 'Сохранить в файл')}</button></div><div id="dbr"></div></div><div class="sc u-abt" data-k="dt"><p>Базу можно менять таблицей: рейтинги, клубы, позиции, новые игроки. Подходят файлы Excel (.xlsx) и CSV.</p><h3>Как менять</h3><p>Сохраните базу в файл или возьмите готовую таблицу, исправьте нужные ячейки и загрузите её обратно. Колонку ID не трогайте: по ней игра узнаёт игрока.</p><h3>Новый игрок</h3><p>Добавьте строку без ID. Обязательны имя, клуб, позиция и рейтинг.</p><h3>Чужая таблица</h3><p>Нужны колонки с именем и клубом. Игра понимает русские и английские заголовки: Name, Club, Position, Overall, Potential.</p><p class="m">Перед загрузкой игра покажет, что изменится. Новая база действует в новых карьерах. В текущую можно перенести имена, рейтинги и позиции, составы клубов в ней не меняются.</p></div>`,
    foot: [['B', 'Назад', 'back'], ch + ad > 0 && ['', 'Вернуть исходную базу', 'dbReset']],
  });
});
// players without a photo
let uNfL = [];
const uNfP = ([x]) => ({
  id: 'n' + phk(x),
  k: pk(x),
  n: x[1],
  ru: x[2],
  nat: x[3],
  b: D(x[4], 1, 1) + x[5],
  pos: x[6].split(','),
  o: x[7],
  no: x[10],
  cl: edClubs()[x[0]],
});
const uNfS = i => {
  const z = uNfL[i],
    p = z && uNfP(z);
  if (!p) return '';
  return `${uId(p, { s: TN(natN(p.nat), `${natN(p.nat)}, ${esc(cn(p.cl))}`) })}<div class="u-dd">${uF3([['Номер для набора лиц', z[1] || 'нет']])}${TBL() ? '<p class="m">По номеру ищут одиночное лицо на сайтах с наборами. Картинку под этим номером загрузите на вкладке «Картинки».</p>' : ''}<button class="u-bt w" data-a="nfP:${encodeURIComponent(phk(z[0])).replace(/'/g, '%27').replace(/:/g, '%3A')}">Выбрать фото</button></div>`;
};
U.open.nf = U.act.nf = i => ACT.nfP(encodeURIComponent(phk(uNfL[i][0])));
uReg(
  'nophoto',
  () => {
    const fm = DB.fm || [],
      A = [];
    DB0.forEach((x, i) => {
      if (!PH[phk(x)]) A.push([x, fm[i] || 0]);
    });
    uNfL = A.filter(z => !NOF.k || DB.clubs[z[0][0]][7] === NOF.k).sort((a, b) => b[0][7] - a[0][7]);
    const L = uNfL.slice(0, NOF.n),
      cs = edClubs(),
      cl = x => (SET.cyr && DB.clubs[x[0]][1] ? DB.clubs[x[0]][1] : DB.clubs[x[0]][0]),
      o = {
        lead: [[2.2, z => badge(cs[z[0][0]])]],
        c: [
          ['', 'Рейтинг', z => `<b>${z[0][7]}</b>`, TN(3.6, 3.4)],
          ['', 'Номер', z => `<span class="m">${z[1] || 'нет'}</span>`, TN(6, 5.6)],
        ],
      },
      w = uNw(o);
    if (!uNfL[U.sel.nf]) U.sel.nf = 0;
    U.cur = 'nf';
    o.nm = ['Игрок', z => uNm(z[0][1], w, `<small class="ell">${esc(cl(z[0]))}</small>`)];
    return uDbF('nophoto', {
      cls: 'u-sq u-nof',
      back: '<div class="u-hr" id="uHr"></div>',
      r: uSel(
        'nfL',
        'Лига',
        NOF.k,
        () => [['', 'Все лиги'], ...[...Object.keys(LG), ...Object.keys(POOL)].map(k => [k, lgN(k)])],
        v => {
          U.sel.nf = 0;
          ACT.nfL(v);
        },
        { c: 'u-pi', t: 0 }
      ),
      b: `${uTab({ ...o, k: 'nf', sk: 'nf' + NOF.k, L, id: z => uNfL.indexOf(z), e: 'У всех игроков есть фото.', x: uNfL.length > NOF.n ? '<button class="u-bt u-mor" data-a="nfM">Показать ещё</button>' : '' })}<div class="u-sd" id="uSd">${uNfS(U.sel.nf)}</div>`,
      foot: [['B', 'Назад', 'back']],
    });
  },
  () => {
    const put = i => (uNfL[i] ? uNfP(uNfL[i]) : null);
    uLink('nf', uNfS, put)();
  }
);
// own cups
let uTkL = [];
const uTkM = () => menuTro(uMetas()[0]);
const uTkS = i => {
  const k = uTkL[i][0],
    my = MTR[k],
    n = trName(k);
  return `<div class="u-trb">${tro(k)}</div><div class="wd u-h2" style="${uFit(n, TN(16.5, 20), TN(1.05, 1.5))}">${n}</div><p class="m">${[my ? 'Свой кубок' : 'Кубок игры', uTkM() === k && 'стоит в главном меню'].filter(Boolean).join(', ')}</p><div class="u-bs"><button class="u-bt w" data-a="trPick:${k}">${my ? 'Заменить' : 'Загрузить свой'}</button><button class="u-bt" data-a="uTrX:${i}">Ещё</button></div>${TBL() ? '<p class="m">Лучше всего подходит 3D-модель GLB: она будет вращаться. Обычная картинка PNG стоит неподвижно. Ещё подходят FBX, OBJ, STL, JPG и ZIP с ними.</p>' : ''}`;
};
U.side.tk5 = uPut(uTkS);
ACT.uTrX = i => {
  const k = uTkL[+i][0];
  uSheet(
    trName(k),
    [
      { n: 'Посмотреть награждение', f: () => ACT.trShow(k) },
      uTkM() !== k && {
        n: 'Поставить в главное меню',
        f: () => {
          ACT.trMenu(k);
          render(1);
          toast('Кубок стоит в главном меню');
        },
      },
      MTR[k] && { n: 'Вернуть кубок игры', bad: 1, f: () => ACT.trDel(k) },
    ].filter(Boolean)
  );
};
U.open.tk5 = U.act.tk5 = i => ACT.uTrX(i);
uReg(
  'trph',
  () => {
    const n = Object.keys(MTR).length,
      o = {
        lead: [[2, x => `<span class="u-tmi">${tro(x[0], '', 'data-flat="1" data-still="1"')}</span>`]],
        c: [['', '', x => (MTR[x[0]] ? '<b class="up">Свой</b>' : ''), TN(4, 4)]],
      },
      w = uNw(o);
    uTkL = [...trGroups(), ['Награды', ['GOLD']]].flatMap(([t, l]) => l.map((k, i) => [k, i ? '' : t]));
    if (!uTkL[U.sel.tk5]) U.sel.tk5 = 0;
    U.cur = 'tk5';
    o.nm = ['Турнир', x => uNm(trName(x[0]), w)];
    return uDbF('trph', {
      cls: 'u-sq u-tbl u-trp',
      r: n ? `<span class="u-n">${n} ${plural(n, 'свой кубок', 'своих кубка', 'своих кубков')}</span>` : '',
      b: `${uTab({ ...o, k: 'tk5', L: uTkL, id: x => uTkL.indexOf(x), g: x => (x[1] ? `<p class="u-gh">${x[1]}</p>` : '') })}<div class="u-sd" id="uSd">${uTkS(U.sel.tk5)}</div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['Y', 'Загрузить файл с кубками', 'kbPick'],
        n > 0 && ['', 'Удалить все свои кубки', 'trClr'],
      ],
    });
  },
  uMvAll
);

// ---------- editor ----------
const uEdA = p =>
  `editP:${G ? p.id : 'x'}:${encodeURIComponent(p.k || '')
    .replace(/'/g, '%27')
    .replace(/:/g, '%3A')}`;
function uEdS(i) {
  const s = edClubs()[i],
    L = edPl(i).sort((a, b) => b.o - a.o),
    o = {
      lead: [[2.4, p => `<span class="m">${PN[p.pos[0]]}</span>`, 'Поз.']],
      c: [
        ['', 'Рейтинг', p => `<b>${p.o}</b>`, TN(3.6, 3.4)],
        ['', 'До', p => `<span class="m">${p.pt}</span>`, TN(2.6, 2.6)],
      ],
    };
  ED.c = i;
  o.nm = [
    `${esc(cn(s))}, ${L.length} ${plural(L.length, 'игрок', 'игрока', 'игроков')}`,
    p => uNm(pn(p), TN(12, 11), ''),
  ];
  return uTab({ ...o, k: 'ep', sk: 'ep' + i, L, act: uEdA });
}
U.side.ed = uPut(uEdS);
U.open.ed = U.act.ed = i => ACT.edCl(i);
ACT.uEdC = () => ACT.edCl(ED.c);
ACT.uEdE = () => ACT.crOne(ED.c);
uReg(
  'edit',
  () => {
    const L = edClubs()
        .filter(c => c.lg === ED.lg)
        .sort((a, b) => b.r - a.r),
      o = { lead: [[1.8, badge]], c: [] };
    if (!L.some(c => c.i === ED.c)) ED.c = L[0].i;
    U.sel.ed = ED.c;
    U.cur = 'ed';
    U.sel.ep = null;
    o.nm = ['Клуб', c => uNm(cn(c), TN(12, 13.5))];
    return uPage({
      t: 'Редактор',
      cls: 'u-edt',
      r: `${TBL() ? `<span class="u-n">${G ? 'Меняется текущая карьера и база для новых' : 'Изменения попадут в новые карьеры'}</span>` : ''}${uSel(
        'edL',
        'Лига',
        ED.lg,
        () => [...Object.keys(LG).map(k => [k, LG[k].n]), ...Object.entries(POOL)],
        v => ACT.edL(v),
        { c: 'u-pi', t: 0 }
      )}`,
      b: `${uTab({ ...o, k: 'ed', sk: 'ed' + ED.lg, L, id: c => c.i })}<div class="u-sd" id="uSd">${uEdS(ED.c)}</div>`,
      foot: [
        ['B', 'Назад', 'back'],
        ['X', 'Эмблема', 'uEdE'],
        ['Y', 'Изменить клуб', 'uEdC'],
      ],
    });
  },
  uMvAll
);
// the player: what is changed lives in EP until «Сохранить»
uReg(
  'edp',
  () => {
    const p = EP.p,
      d = G ? G.d : D(2026, 7, 1),
      gk = EP.pos[0] === 'GK',
      set = (k, v) => {
        EP[k] = v;
        render();
      },
      num = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, String(a + i)]);
    EP.n ??= p.n;
    EP.nat ??= p.nat;
    EP.age ??= Math.floor((d - p.b) / 365.25);
    EP.pt ??= p.pt;
    const o = calcOvr(EP.at, EP.pos[0]);
    return uPage({
      t: 'Игрок',
      lg: p.c != null ? edClubs()[p.c] : undefined,
      cls: 'u-edp',
      r: TBL() ? '' : `<span class="u-n">Рейтинг</span><b class="wd u-epo" id="epo">${o}</b>`,
      back: '<div class="u-hr" id="uHr"></div>',
      b: `<div class="sc u-ef" data-k="ef"><label class="u-fl"><span>Имя</span><input type="text" id="epn" maxlength="30" value="${esc(EP.n)}" data-i="uEpN"></label>${uSel('epc', 'Страна', EP.nat, uNats, v => set('nat', v))}${uSel('epa', 'Возраст', EP.age, num(15, 45), v => set('age', v))}${uSel(
        'epP',
        'Позиция',
        EP.pos[0],
        POS.map(x => [x, PF[x]]),
        v => ACT.epP(v)
      )}${uSel(
        'epP2',
        'Вторая позиция',
        EP.pos[1] || '',
        [['', 'Нет'], ...POS.filter(x => x !== EP.pos[0] && x !== 'GK').map(x => [x, PF[x]])],
        v => ACT.epP2(v)
      )}${uSel('ept', 'Потенциал', EP.pt, num(40, 97), v => set('pt', v))}</div><div class="u-ek">${TBL() ? `<div class="u-id">${uDm(`<span id="epo">${o}</span>`)}<div><b class="u-ps">${EP.pos.map(x => PN[x]).join(' · ')}</b><div class="wd" style="${uFit(sn({ n: EP.n }), 13, 1.4)}">${esc(sn({ n: EP.n }))}</div></div></div>` : ''}${EP.at.map((v, i) => `<label class="u-at"><span>${(gk ? GKN : ATN)[i]}</span><b id="ea${i}">${v}</b><input type="range" min="20" max="98" value="${v}" data-i="epA:${i}"></label>`).join('')}</div>`,
      foot: [
        ['B', 'Отмена', 'back'],
        ['Y', 'Сохранить', 'epS'],
      ],
    });
  },
  () => {
    const p = EP.p;
    if (TBL())
      uHero($('#uHr'), { ...p, id: 'e' + (p.k || p.n), cl: p.c != null ? edClubs()[p.c] : NOC, pos: EP.pos });
  }
);
ACT.uEpN = v => {
  EP.n = v;
};
ACT.epA = (i, v) => {
  EP.at[+i] = +v;
  $('#ea' + i).textContent = v;
  const o = calcOvr(EP.at, EP.pos[0]),
    e = $('#epo');
  e.textContent = o;
  if (!SET.nv) e.className = 'rt ' + rcol(o);
};

// ---------- skipping ----------
let uSkL = [];
const uSkS = d => {
  const t = (k, n, s) => uTg('skS:' + k, n, sk(k), s);
  return `<div class="sc u-sks" data-k="sks">${t('m', 'Рассчитывать мои матчи', 'Иначе перемотка остановится в день матча')}${t('r', 'Ротация', 'Уставших меняют свежие')}${t('c', 'Продлевать контракты', 'Помощник продлит их ключевым игрокам')}${t('l', 'Стоп на важном письме', 'Просьбы игроков, события, вакансии')}${t('o', 'Стоп на предложении', 'По игрокам от других клубов')}${t('i', 'Стоп при травме', 'Если травмирован игрок старта')}</div><button class="u-bt w pri" data-a="skGo:${d}">Перемотать до ${fd(d)}</button>`;
};
U.side.sk = uPut(uSkS);
U.open.sk = U.act.sk = d => ACT.skGo(d);
const uMr = x =>
  `<div class="u-mr ${x.g > 0 ? 'w' : x.g < 0 ? 'l' : ''}">${badge(C(x.h))}<b>${x.s[0]}:${x.s[1]}</b>${badge(C(x.a))}<span class="ell">${esc(cn(x.h === SK.club ? x.a : x.h))}</span><span class="m">${fds(x.d)}</span></div>`;
function uSkB() {
  const c = uc(),
    q = clamp((G.d - SK.from) / (SK.to - SK.from), 0, 1),
    tb = table(c.lg),
    n = TN(4, 8),
    s = clamp(tb.findIndex(x => x.c === c.i) - (n >> 1), 0, Math.max(0, tb.length - n));
  return `<div class="u-skd"><b class="wd" style="white-space:nowrap;${uFit(uDay(G.d), TN(23, 34), TN(1.6, 2.6))}">${uDay(G.d)}</b><span class="m">осталось ${skDays(Math.max(0, SK.to - G.d))}</span></div><i class="u-skp"><u style="transform:scaleX(${q.toFixed(3)})"></u></i><div class="u-c3"><div><h3>Матчи</h3>${
    SK.log.slice(-n).reverse().map(uMr).join('') || '<p class="u-em">Пока без матчей</p>'
  }</div><div><h3>${kName(c.lg)}</h3>${tb
    .slice(s, s + n)
    .map(
      (x, i) =>
        `<div class="u-mr t ${x.c === c.i ? 'me' : ''}"><span>${s + i + 1}</span>${badge(C(x.c))}<span class="ell">${esc(cn(x.c))}</span><b>${x.pts}</b></div>`
    )
    .join('')}</div><div><h3>Лента</h3>${
    (G.feed || [])
      .filter(o => o.d >= SK.from)
      .slice(0, TN(3, 6))
      .map(o => `<div class="u-mr n fd-m">${fdWho(o).i}<span class="fd-t">${esc(o.t)}</span></div>`)
      .join('') || '<p class="u-em">Всё спокойно</p>'
  }</div></div>`;
}
const uSkRun = () =>
  uPage({
    t: 'Перемотка',
    cls: 'u-skr',
    b: `<div id="skb">${uSkB()}</div>`,
    foot: [['B', 'Остановить', 'skStop']],
  });
function uSkSum() {
  const L = SK.log,
    w = L.filter(x => x.g > 0).length,
    l = L.filter(x => x.g < 0).length,
    d = L.length - w - l,
    c = uc(),
    pos = G.tb[c.lg]?.[c.i]?.[0] ? posIn(c.lg, c.i) : 0,
    T = G.u.troph.slice(SK.tr),
    f = i => sum(L, x => x.s[(x.h === SK.club) === !i ? 0 : 1]),
    mv = G.tlog.filter(x => (x.f === c.i || x.t === c.i) && x.d >= SK.from),
    nm = a =>
      [...new Set(a)]
        .map(P)
        .filter(Boolean)
        .map(p => esc(sn(p)))
        .join(', ');
  return uPage({
    t: esc(SK.end || 'Готово'),
    k: 'sks',
    cls: 'u-skr',
    r: `<span class="u-n">${fd(SK.from)} – ${fd(G.d)}</span><button class="u-bt w pri" data-a="skEnd">Дальше</button>`,
    b: `<div class="u-skn">${
      L.length
        ? [
            [w, plural(w, 'победа', 'победы', 'побед')],
            [d, plural(d, 'ничья', 'ничьи', 'ничьих')],
            [l, plural(l, 'поражение', 'поражения', 'поражений')],
            [`${f(0)}:${f(1)}`, 'голы'],
            pos && !G.sum && [pos + '-е', 'место в лиге'],
          ]
            .filter(Boolean)
            .map(([v, n]) => `<div><b class="wd">${v}</b><span class="m">${n}</span></div>`)
            .join('')
        : '<div><b class="wd">0</b><span class="m">матчей за это время</span></div>'
    }</div><div class="u-c3 s"><div class="sc" data-k="sk1"><h3>Что случилось</h3>${T.map(t => `<div class="u-tw5"><span>${tro(t.k, '', 'data-flat="1"')}</span><b class="up">${kName(t.k)}</b></div>`).join('')}${SK.ren.length ? `<p><b>Продлены контракты:</b> ${nm(SK.ren)}</p>` : ''}${SK.inj.length ? `<p><b>Травмы:</b> ${[...new Set(SK.inj)].slice(0, 8).map(esc).join(', ')}</p>` : ''}${
      mv.length
        ? `<p><b>Переходы:</b> ${mv
            .slice(0, 6)
            .map(
              x =>
                `${esc(SET.cyr && x.ru ? x.ru : x.n)} (${x.t === c.i ? 'пришёл' : 'ушёл'}${x.l ? ', аренда' : x.fee ? ', ' + money(x.fee) : ''})`
            )
            .join(', ')}</p>`
        : ''
    }${T.length + SK.ren.length + SK.inj.length + mv.length ? '' : '<p class="u-em">Ничего важного</p>'}</div><div class="sc" data-k="sk2"><h3>Матчи</h3>${L.slice().reverse().map(uMr).join('') || '<p class="u-em">Нет матчей</p>'}</div><div class="sc" data-k="sk3"><h3>Новости</h3>${SK.news.map(t => `<p>${esc(t)}</p>`).join('') || '<p class="u-em">Новостей нет</p>'}</div></div>`,
    foot: [],
  });
}
uReg(
  'skip',
  a => {
    if (a.st === 'run') return uSkRun();
    if (a.st === 'sum') return uSkSum();
    const o = {
        lead: [],
        c: [['', 'Дней', x => `<b>${x[0] - G.d}</b>`, TN(3, 3)]],
      },
      w = uNw(o);
    uSkL = skTargets();
    if (a.d && !uSkL.some(x => x[0] === a.d) && a.d > G.d) uSkL.unshift([a.d, 'До выбранного дня']);
    if (a.d && !a.dn) {
      a.dn = 1;
      U.sel.sk = a.d;
    }
    uSkL.sort((x, y) => x[0] - y[0]);
    uKeep('sk', uSkL, x => x[0]);
    o.nm = ['Куда', x => uNm(x[1], w, `<small>${fdy(x[0])}</small>`)];
    return uPage({
      t: 'Перемотка',
      cls: 'u-sq u-skt',
      r: `<span class="u-n">Сегодня ${fd(G.d)}</span>`,
      b: `${uTab({ ...o, k: 'sk', L: uSkL, id: x => x[0], cls: 'u-sv' })}<div class="u-sd" id="uSd">${uSkS(U.sel.sk)}</div>`,
    });
  },
  uMvAll
);
