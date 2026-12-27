'use strict';
// ---------- a transfer as an event: the signing on the pitch and the card of the deal ----------
// the shirt is drawn flat, then 3D hangs it on the hands. Units: 1000 by 1000
function shCut(x, front) {
  x.beginPath();
  x.moveTo(388, 24);
  if (front) x.bezierCurveTo(420, 118, 580, 118, 612, 24);
  else x.quadraticCurveTo(500, 60, 612, 24);
  x.lineTo(760, 60);
  x.quadraticCurveTo(852, 92, 985, 330);
  x.lineTo(846, 402);
  x.lineTo(778, 300);
  x.quadraticCurveTo(766, 640, 786, 966);
  x.quadraticCurveTo(500, 1000, 214, 966);
  x.quadraticCurveTo(234, 640, 222, 300);
  x.lineTo(154, 402);
  x.lineTo(15, 330);
  x.quadraticCurveTo(148, 92, 240, 60);
  x.closePath();
}
const shCv = (n, f) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  x.scale(n / 1000, n / 1000);
  f(x);
  return c;
};
const shMask = front =>
  shCv(1024, x => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, 1000, 1000);
    x.fillStyle = '#fff';
    shCut(x, front);
    x.fill();
  });
// k: the kit of the club, o: { f: front, ins: the inner side, no, nm, cr }
function shirtCv(k0, o = {}) {
  const k = fmOk(k0),
    // from the units of the drawing of a kit (forma.js) to this sheet
    sx = 2.78,
    sy = 3.75;
  return shCv(o.z || 1024, x => {
    const box = (X, Y, W, H, f) => {
      x.fillStyle = f;
      x.fillRect(X, Y, W, H);
    };
    x.save();
    x.translate(500, 10);
    x.scale(sx, sy);
    if (o.ins) box(-200, -20, 400, 300, k.c);
    else {
      fmDraw(x, k);
      if (k.sd) for (const m of [-1, 1]) box(m < 0 ? -104 : 82, 66, 22, 216, k.sd);
    }
    x.restore();
    // sleeves: their own drawing and a cuff
    for (const [m, side] of [
      [v => v, -1],
      [v => 1000 - v, 1],
    ]) {
      x.save();
      x.beginPath();
      [
        [258, 40],
        [236, 150],
        [222, 304],
        [150, 420],
        [-10, 340],
        [-10, 0],
        [258, 0],
      ].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](m(a), b));
      x.closePath();
      x.clip();
      x.translate(m(150), 20);
      x.rotate(side * -0.42);
      x.scale(sx * 0.62, sy * 0.62);
      // the left sleeve of the front is the left one of the back turned over
      if (o.ins) box(-200, -40, 400, 300, k.sl);
      else fmDraw(x, fmSlv(k, (o.f ? side : -side) > 0), 1);
      x.restore();
      x.strokeStyle = k.cu;
      x.lineWidth = 30;
      x.beginPath();
      x.moveTo(m(5), 318);
      x.lineTo(m(160), 398);
      x.stroke();
      // seams
      x.strokeStyle = 'rgba(0,0,0,.2)';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(m(258), 56);
      x.quadraticCurveTo(m(230), 170, m(222), 306);
      x.moveTo(m(300), 52);
      x.lineTo(m(258), 74);
      x.stroke();
    }
    // the collar
    x.strokeStyle = k.cc;
    x.lineWidth = 30;
    x.beginPath();
    x.moveTo(382, 14);
    if (o.f && k.co === 'v') {
      x.lineTo(500, 132);
      x.lineTo(618, 14);
    } else if (o.f) x.bezierCurveTo(416, 124, 584, 124, 618, 14);
    else x.quadraticCurveTo(500, 62, 618, 14);
    x.stroke();
    if (o.f && !o.ins && k.co === 'p') {
      x.fillStyle = k.cc;
      for (const m of [-1, 1]) {
        x.beginPath();
        x.moveTo(500 + m * 122, 4);
        x.lineTo(500 + m * 6, 96);
        x.lineTo(500 + m * 44, 168);
        x.lineTo(500 + m * 152, 40);
        x.closePath();
        x.fill();
      }
    }
    x.strokeStyle = 'rgba(0,0,0,.18)';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(366, 20);
    if (o.f && k.co === 'v') {
      x.lineTo(500, 154);
      x.lineTo(634, 20);
    } else if (o.f) x.bezierCurveTo(404, 142, 596, 142, 634, 20);
    else x.quadraticCurveTo(500, 80, 634, 20);
    x.stroke();
    // the lower edge
    x.beginPath();
    x.moveTo(214, 948);
    x.quadraticCurveTo(500, 982, 786, 948);
    x.stroke();
    if (o.ins) {
      box(0, 0, 1000, 1000, 'rgba(0,0,0,.34)');
      if (!o.f) {
        // the label under the collar
        box(462, 66, 76, 46, 'rgba(240,243,246,.92)');
        if (o.cr) x.drawImage(o.cr, 482, 70, 36, 36);
      }
      return;
    }
    if (o.f) {
      fmAds(x, k, 500, 40, sx, sy);
      if (o.cr) x.drawImage(o.cr, 590, 190, 92, 92);
    } else {
      x.save();
      x.translate(500, 10);
      fmNum(x, k, o.no, o.nm, 3.55);
      x.restore();
    }
  });
}

// ---------- what fans write under the news. Names are made up, every line leans on a fact of the deal ----------
const DCN = [
  'red_1999',
  'Северная трибуна',
  'Сектор Б, ряд 12',
  'Клуб болельщиков',
  'Дед с третьего ряда',
  'goalkeeper_mum',
  'Марко',
  'anna_goal',
  'Фанат с 1998 года',
  'Воскресный футбол',
  'tiki_taka',
  'Южный сектор',
  'Томми',
  'Барабанщик',
  'vlad.away',
  'Утренняя смена',
  'Гостевой сектор',
  'Луиза',
  'offside_king',
  'Абонемент 2041',
  'Хозяин паба у стадиона',
  'Семья с синим шарфом',
  'Нико',
  'stats_guy',
  'Лиза с угловой',
  'Старый абонемент',
  'late_winner',
  'Петер',
  'Школьный тренер',
  'Фанзин «Первый тайм»',
  'Дина',
  'box2box',
  'Оскар',
  'Таксист Рави',
  'corner_flag',
  'Сосед по трибуне',
  'Эмма',
  'Группа выезда',
  'midfield_maestro',
  'Мартин с балкона',
  'ultra_calm',
  'Карта болельщика 77',
  'Соня',
  'nine_and_half',
  'Дядя Хуан',
  'Трибуна у табло',
  'second_ball',
  'Йонас',
  'Кофе и футбол',
  'Мия',
];
// key: [when it fits, weight, lines]. f: facts of the deal
const DCF = {
  any: [
    f => f.in,
    1,
    [
      'Посмотрим на него в деле. Удачи!',
      'Главное, чтобы вписался в команду.',
      'Жду первого матча.',
      'Шарф уже готов. Добро пожаловать!',
      'Надеюсь, тренер знает, что делает.',
      'Хорошая новость к утреннему кофе.',
    ],
  ],
  over: [
    f => f.buy && f.q > 1.2,
    4,
    [
      'Дороговато, если честно.',
      'Переплатили. Но если забьёт в дерби, прощу.',
      'За такие деньги жду чудес.',
      'Цена кусается. Пусть отрабатывает.',
      'Нас опять заставили платить больше.',
    ],
  ],
  deal: [
    f => f.buy && f.q < 0.92,
    4,
    [
      'За такую цену это почти подарок.',
      'Кто вёл переговоры? Дайте ему премию.',
      'Дёшево и по делу.',
      'Продавцы, похоже, не поняли, кого отдали.',
    ],
  ],
  fair: [
    f => f.buy && f.q >= 0.92 && f.q <= 1.2,
    1.5,
    ['Нормальная цена за такого игрока.', 'Без переплаты. Уже приятно.', 'Сумма честная, вопросов нет.'],
  ],
  half: [
    f => f.buy && f.fee > f.b0 * 0.5,
    3,
    ['Полбюджета на одного? Смело.', 'Кошелёк опустел, зато какой игрок.', 'Теперь экономим до зимы.'],
  ],
  young: [
    f => f.in && f.a <= 21 && f.k !== 'yth',
    4,
    [
      'Ему всего {a}. Самое интересное впереди.',
      'Молодой и голодный. То, что нужно.',
      'Дайте парню время, не торопите.',
      'Через три года скажем спасибо за этот день.',
    ],
  ],
  gem: [
    f => f.in && f.pt - f.o >= 8 && f.a <= 23,
    4,
    ['Скауты молодцы. Потенциал огромный.', 'Запомните эту фамилию.', 'Такие таланты долго не ждут. Успели!'],
  ],
  old: [
    f => f.in && f.a >= 31,
    4,
    [
      'Опыта у него на всю раздевалку.',
      '{a} – это возраст или мудрость? Проверим.',
      'Пусть научит молодых не нервничать.',
      'Лишь бы колени выдержали.',
    ],
  ],
  star: [
    f => f.in && f.star,
    5,
    [
      'Ущипните меня. Он правда наш?',
      'Очередь за футболками уже за углом.',
      'Вот это заявка на сезон!',
      'Сосед болеет за другой клуб. Сегодня он молчит.',
      'Ради таких дней и покупают абонемент.',
    ],
  ],
  best: [
    f => f.in && f.rk === 1 && !f.star,
    3,
    ['Он сразу сильнейший в составе.', 'Лидер пришёл. Теперь без оправданий.'],
  ],
  base: [
    f => f.in && f.rk > 1 && f.rk <= 11,
    2,
    ['Готовый игрок основы.', 'Ставьте в старт, не думая.', 'Состав стал заметно крепче.'],
  ],
  weak: [
    f => f.in && f.o < Math.min(78, f.cr - 6) && f.a > 22,
    4,
    ['Не понимаю, зачем он нам.', 'Для скамейки сойдёт.', 'Рейтинг не впечатляет. Удивите нас.'],
  ],
  need: [
    f => f.in && f.gap >= 3,
    4,
    [
      'Наконец-то закрыли эту позицию!',
      'Дыру в составе залатали.',
      'Именно здесь нам и не хватало человека.',
    ],
  ],
  full: [
    f => f.in && f.sm >= 4,
    3,
    ['На этой позиции и так тесно.', 'Кого теперь посадят на лавку?', 'Конкуренция будет жаркой.'],
  ],
  gk: [
    f => f.in && f.z === 'g',
    2,
    ['Ворота в надёжных руках.', 'Сухих матчей побольше!', 'Теперь можно дышать при угловых.'],
  ],
  df: [
    f => f.in && f.z === 'd',
    2,
    [
      'Оборона скажет спасибо.',
      'Хватит пропускать на последних минутах.',
      'Пусть закроет свою зону на замок.',
    ],
  ],
  md: [
    f => f.in && f.z === 'm',
    2,
    ['Центр поля теперь наш.', 'Хочу больше таких передач вперёд.', 'Будет кому держать мяч.'],
  ],
  at: [
    f => f.in && f.z === 'a',
    2,
    ['Голы, нам нужны голы!', 'Жду его первый гол дома.', 'Защитникам лиги пора волноваться.'],
  ],
  no: [
    f => f.in && f.no > 0 && f.no < 12 && f.k !== 'loan',
    2,
    [
      'Номер {no} снова занят. Ждём дебюта!',
      'Номер {no}. Обязывает.',
      'Уже заказал футболку с номером {no}.',
    ],
  ],
  nine: [f => f.in && f.no >= 30, 1.5, ['Номер {no}? Оригинально.', 'Номер {no} ещё станет известным.']],
  free: [
    f => f.k === 'free',
    4,
    [
      'Бесплатно! Как это вообще возможно?',
      'Ноль евро. Лучшая цена на рынке.',
      'Свободный агент, а не риск. Мне нравится.',
      'Зарплату платить всё равно придётся, но всё же.',
    ],
  ],
  loan: [
    f => f.k === 'loan',
    5,
    [
      'Аренда так аренда. До лета посмотрим.',
      'Вот бы потом выкупить.',
      'Умно: взяли и ничего не потратили.',
      'Главное, не привязаться к нему.',
    ],
  ],
  back: [
    f => f.in && f.was,
    6,
    ['С возвращением домой!', 'Знал, что он вернётся.', 'Старый шарф с его именем пригодился.'],
  ],
  same: [
    f => f.buy && f.lg,
    2.5,
    [
      'Забрали у соперника по лиге. Вдвойне приятно.',
      'Лигу знает, привыкать не надо.',
      'Представляю лица их болельщиков.',
    ],
  ],
  late: [
    f => f.in && f.left <= 2 && f.left >= 0 && (f.buy || f.k === 'loan'),
    4,
    [
      'Успели в последний момент!',
      'Нервы как в компенсированное время.',
      'Окно закрывается, а мы с обновкой.',
    ],
  ],
  swap: [
    f => f.buy && f.sw,
    4,
    ['Обмен! Давно такого не видел.', 'Одного отдали, другого взяли. Поглядим, кто выиграл.'],
  ],
  yth: [
    f => f.k === 'yth',
    9,
    [
      'Свой, из академии. Горжусь.',
      'Помню его ещё на детском турнире.',
      'Вот так и надо строить команду.',
      'Мама с трибуны будет громче всех.',
      'Дайте ему шанс, он заслужил.',
      'Наш парень! Билет на дебют беру сразу.',
    ],
  ],
  pre: [
    f => f.k === 'pre',
    9,
    [
      'Лето не скоро, но я уже жду.',
      'Договорились заранее. Так работают умные клубы.',
      'Их болельщикам сейчас непросто.',
      'Ни цента за переход. Красиво.',
      'Первого июля встречаю его в аэропорту.',
    ],
  ],
  sany: [
    f => f.out,
    1,
    [
      'Удачи на новом месте!',
      'Спасибо за всё.',
      'Такова жизнь. Идём дальше.',
      'Надеюсь, замена уже найдена.',
    ],
  ],
  sgood: [
    f => f.k === 'sell' && f.q > 1.15,
    5,
    [
      'За такие деньги я бы сам отвёз его в аэропорт.',
      'Отличная сделка, если честно.',
      'Деньги большие. Главное, потратить с умом.',
    ],
  ],
  scheap: [
    f => f.k === 'sell' && f.q < 0.9,
    5,
    ['Отдали слишком дёшево.', 'Он стоил дороже. Намного.', 'Кто-то сегодня хорошо сэкономил на нас.'],
  ],
  sfair: [
    f => f.k === 'sell' && f.q >= 0.9 && f.q <= 1.15,
    1.5,
    ['Цена честная, понять можно.', 'Продали за столько, сколько стоит.'],
  ],
  slove: [
    f => f.out && f.rk <= 3 && f.k === 'sell',
    6,
    [
      'Продать лучшего? Я в шоке.',
      'Снимаю его плакат со стены. Больно.',
      'Без него будет другая команда.',
      'Кто теперь будет решать матчи?',
    ],
  ],
  sfan: [
    f => f.k === 'sell' && f.yrs >= 3,
    5,
    [
      'Столько лет вместе. Буду скучать.',
      'Он стал частью этого клуба.',
      'Сохраню билет с его последнего матча.',
    ],
  ],
  sbench: [
    f => f.k === 'sell' && f.rk > 17,
    4,
    [
      'Он всё равно не играл.',
      'Место в составе освободилось. Уже неплохо.',
      'Для него так лучше: нужна практика.',
    ],
  ],
  sold: [
    f => f.k === 'sell' && f.a >= 31,
    3,
    ['В его возрасте это лучший момент продать.', 'Ветерана провожаем стоя.'],
  ],
  syng: [
    f => f.k === 'sell' && f.a <= 22,
    5,
    ['Молодых продавать нельзя!', 'Боюсь, через два года пожалеем.', 'Такой талант и отпустили?'],
  ],
  sac: [
    f => f.k === 'sell' && f.ac,
    6,
    ['Наш воспитанник. Обидно до слёз.', 'Свой парень уходит. Будем следить за ним.'],
  ],
  sbb: [
    f => f.k === 'sell' && f.bb,
    6,
    ['Право выкупа оставили. Хитро.', 'Это не прощание, раз есть выкуп.'],
  ],
  lend: [
    f => f.k === 'lend',
    5,
    [
      'Пусть наберётся опыта и вернётся сильнее.',
      'Полгода игры лучше года на скамейке.',
      'Ждём назад летом!',
      'Будем смотреть их матчи ради него.',
      'Правильно: ему нужны минуты.',
    ],
  ],
};
// three lines that were not on the last cards
function dcFans(d) {
  const f = d.f,
    old = G.u.dcq || [],
    L = [];
  for (const k in DCF) {
    const [ok, w, T] = DCF[k];
    if (!ok(f)) continue;
    // first what has not been heard for long, then what was not on the last two cards
    const t = shuffle(T.map((_, i) => i)),
      a = t.find(i => !old.includes(k + i)),
      b = a ?? t.find(i => !old.slice(0, 6).includes(k + i));
    if (b !== undefined) L.push([k, b, w * (0.55 + Math.random() * 0.9) * (a === undefined ? 0.1 : 1)]);
  }
  // neither praise for the price together with a complaint about it, nor two lines about the same thing
  const G1 = {
      gk: 'z',
      df: 'z',
      md: 'z',
      at: 'z',
      no: 'n',
      nine: 'n',
      any: 'any',
      sany: 'any',
      young: 'a',
      old: 'a',
      gem: 'a',
      weak: 'o',
      base: 'o',
      best: 'o',
      star: 'o',
    },
    used = {},
    o = [];
  for (const [k, i] of L.sort((a, b) => b[2] - a[2])) {
    const g = G1[k] || k;
    if (used[g]) continue;
    used[g] = 1;
    o.push([k, i]);
    if (o.length === 3) break;
  }
  G.u.dcq = [...o.map(([k, i]) => k + i), ...old].slice(0, 36);
  const nm = shuffle(DCN.slice());
  return o.map(([k, i], j) => ({
    n: nm[j],
    t: DCF[k][2][i].replace('{a}', f.a).replace('{no}', f.no),
  }));
}

// ---------- the list of deals that have not been shown yet ----------
let DLQ = [];
const dcOn = () => SET.dc !== 0,
  sgOn = () => SET.sg !== 0 && SET.p3 !== 0;
// facts that are lost when the player has moved
function dlPre(p) {
  const c = uc(),
    L = c.sq.map(P).filter(q => q && q !== p),
    z =
      p.pos[0] === 'GK'
        ? 'g'
        : 'CB RB LB'.includes(p.pos[0])
          ? 'd'
          : 'DM CM AM'.includes(p.pos[0])
            ? 'm'
            : 'a',
    sm = L.filter(q => q.pos[0] === p.pos[0]);
  return {
    b0: c.tb,
    from: p.c,
    v: valueOf(p, G.d),
    f: {
      a: ageOf(p, G.d),
      o: p.o,
      pt: p.pt,
      z,
      rk: L.filter(q => q.o > p.o).length + 1,
      sm: sm.length,
      gap: p.o - Math.max(40, ...sm.map(q => q.o)),
      cr: c.r,
      was: (p.h || []).some(x => x.c === c.i),
      yrs: (p.h || []).filter(x => x.c === c.i).length + (p.c === c.i ? 1 : 0),
      ac: p.ac,
      lg: p.c != null && C(p.c).lg === c.lg,
      left: winOpen(G.d) ? (mo(G.d) >= 7 ? D(yr(G.d), 9, 1) : D(yr(G.d), 2, 2)) - G.d : -1,
    },
  };
}
// k: buy, free, back, loan, pre, yth come to us; sell, lend leave
function dlAdd(k, p, x, o = {}) {
  if (!G || (SK && SK.on)) return;
  if (DLQ.length && DLQ[0].g !== G) DLQ = [];
  const fee = o.fee || 0,
    out = k === 'sell' || k === 'lend';
  DLQ.push({
    g: G,
    k,
    p: p.id,
    from: x.from,
    to: k === 'pre' ? G.u.club : p.c,
    fee,
    b0: x.b0,
    b1: uc().tb,
    no: k === 'pre' ? 0 : p.no,
    nt: (o.nt || []).filter(Boolean),
    auto: o.auto,
    f: {
      ...x.f,
      k,
      fee,
      q: x.v ? fee / x.v : 1,
      b0: x.b0,
      no: k === 'pre' ? 0 : p.no,
      in: !out,
      out,
      buy: k === 'buy' || k === 'back',
      sw: o.sw,
      star: !out && k !== 'yth' && (fee >= 6e7 || (x.f.rk === 1 && p.o >= 78)),
    },
  });
}
{
  const f = finishBuy;
  finishBuy = (n, o) => {
    const p = P(n.p),
      x = dlPre(p),
      d = n.deal || { fee: 0 },
      q = d.swap != null ? P(d.swap) : null;
    f(n, o);
    dlAdd(n.bb ? 'back' : d.fee || q ? 'buy' : 'free', p, x, {
      fee: d.fee,
      sw: !!q,
      auto: !n.log,
      nt: [
        q && `В обмен уходит ${sn(q)}`,
        d.ins && `Рассрочка: ${money(Math.round(d.fee / 2))} спишут 1 июля`,
        o.b && `Подписной бонус ${money(o.b)}`,
        d.pct && `${d.pct}% от перепродажи получит прежний клуб`,
        !n.log && 'Сделку закрыл спортивный директор',
      ],
    });
  };
  const g = offerAct;
  offerAct = (id, a, m) => {
    const o = G.offers.find(z => z.id === id),
      p = o && P(o.p),
      us = G.u.club,
      x = p && p.c === us ? dlPre(p) : null,
      r = g(id, a, m);
    if (x && r.ok && p.c !== us) {
      const fee = o.t === 'loan' ? 0 : G.tlog[0].fee;
      dlAdd(o.t === 'loan' ? 'lend' : 'sell', p, x, { fee, nt: [fee && 'В бюджет идёт 75% суммы'] });
    }
    return r;
  };
  const l = loanReq;
  loanReq = id => {
    const p = P(id),
      x = dlPre(p),
      r = l(id);
    if (r.ok) dlAdd('loan', p, x, { nt: [`${cn(x.from)} платит 40% зарплаты`] });
    return r;
  };
  const y = promote;
  promote = id => {
    const b = uc().tb,
      p = y(id);
    if (p) {
      const x = dlPre(p);
      x.b0 = b;
      x.from = null;
      dlAdd('yth', p, x, {});
    }
    return p;
  };
  // the day has ended: what the director has done in the meantime is shown in the centre
  const w = stopWhy;
  stopWhy = b => {
    const r = w(b);
    if (!DLQ.length || (SK && SK.on)) return r;
    if (DLQ[0].g !== G) DLQ = [];
    else if (cur().s === 'hub' && !G.u.sacked) {
      ADV.on = false;
      saveGame();
      return dlNow();
    }
    return r;
  };
}
// shows the oldest deal; false: cards are switched off, the caller says it in the old way
function dlNow(x) {
  if (x && DLQ.length) {
    const d = DLQ[DLQ.length - 1];
    if (x.bb) {
      d.f.bb = 1;
      d.nt.unshift(`Можно вернуть за ${money(x.bb)}`);
    }
  }
  if (DLQ.length && DLQ[0].g !== G) DLQ = [];
  const d = DLQ.shift();
  if (!d || (!dcOn() && !sgOn())) {
    DLQ = [];
    return false;
  }
  // a quick reader does not need the long scene every time
  d.sc = sgOn() ? dlPlan(d) : 0;
  if (!d.sc && !dcOn()) return dlNow();
  d.q = dcFans(d);
  NAV.push({ s: 'deal', a: { d, st: d.sc ? 'sc' : 'cd' } });
  render();
  return true;
}
// which scene: 3 a star, 2 the whole one, 1 a short one, 4 only the shirt, 0 none
function dlPlan(d) {
  if (d.f.out || d.k === 'pre') return 0;
  if (d.k === 'loan' || d.k === 'yth') return 4;
  const u = G.u,
    s = u.sgn && u.sgn.y === G.y ? u.sgn : (u.sgn = { y: G.y, n: 0 });
  s.n++;
  return d.f.star ? 3 : s.n <= 3 ? 2 : 1;
}

// ---------- the signing in 3D ----------
const SGP = {
  4: () => [['show', 3.7, { st: 1 }]],
  1: () => [
    ['shake', 1.9],
    ['show', 3.9, { st: 1 }],
  ],
  2: () => [['fly'], ['come'], ['shake'], ['grip'], ['face'], ['give'], ['show', 3.8, { st: 1 }]],
  3: () => [['fly'], ['come'], ['shake'], ['grip'], ['face'], ['give'], ['show', 5]],
};
const SGN = Object.assign(Object.create(PRS), {
  S: null,
  k: 0,
  wt: null,
  vr: 0,
  on() {
    return cur().s === 'deal' && $('#sgn');
  },
  html(d) {
    const p = P(d.p);
    return `<div class="scr prs" id="sgn"><div class="pr3" id="pr3"></div><div class="prv sg-v"></div><div class="sg-t" id="sgt">${badge(C(d.to))}<div><span>${d.k === 'yth' ? 'Из академии в основу' : d.k === 'loan' ? 'Аренда' : 'Новый игрок'}</span><b class="wd" style="${uFit(sn(p), TN(17, 24), TN(1.7, 2.5))}">${esc(sn(p))}</b><small>${PF[p.pos[0]]}, ${d.f.a} ${plural(d.f.a, 'год', 'года', 'лет')}</small></div></div><div class="sg-w" id="sgw"></div><button class="b sg-s" data-a="dcX">Пропустить</button><div class="prw ld" id="prw" style="${LDG.col(C(d.to))}">${LDG.html('sign', `${esc(pn(p))} – ${esc(cn(d.to))}`, 'prp')}</div></div>`;
  },
  async load(d) {
    const host = $('#pr3'),
      tk = this.k,
      ok = () => {
        if (tk !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#prp');
        if (e) e.style.width = v + '%';
      },
      p = P(d.p),
      c = C(d.to),
      gk = p.pos[0] === 'GK',
      k = gk ? GKK(c) : kitOf(c);
    await trxLib();
    ok();
    const cv = document.createElement('canvas');
    host.appendChild(cv);
    const S = new TRX.Sign(cv, 'img/pitch/', 'img/press/m/', 'img/gala/m/');
    this.S = S;
    const [hd, cr] = await Promise.all([
      headsFor([p]),
      crImg(c),
      S.init({
        moves: 'img/sign/moves.bin',
        tint: cl3(uSolid(c)),
        // stars are shown to the stands, the others to the photographers of the club
        studio: d.sc === 3 ? '' : 'img/sign/studio.webp',
      }),
      document.fonts ? document.fonts.load('800 60px "Sofia Sans Extra Condensed"', sn(p) + '0') : 0,
    ]);
    ok();
    bar(40);
    // the same person as on the card
    const bu = !PH[pkey(p)] && buOn() && buGet(faceOf(p));
    let h = hd[0] && hd[0].ob ? hd[0] : bu && HEADS[bu.h] ? bu.h : hd[0];
    if (h === LOOK()) h = h === 'Business_Male_02' ? 'Business_Male_03' : 'Business_Male_02';
    S.shirt({
      front: shirtCv(k, { f: 1, cr }),
      back: shirtCv(k, { nm: sn(p), no: p.no }),
      inf: shirtCv(k, { f: 1, ins: 1, z: 512 }),
      inb: shirtCv(k, { ins: 1, cr, z: 512 }),
      cf: shMask(1),
      cb: shMask(0),
    });
    const su = hash('su' + (p.k || p.n)) % 4;
    await S.cast(
      { id: h, s: clamp((p.ht || 181) / 181, 0.92, 1.1), sm: 0, kit: await gaSuit(h, su) },
      { id: LOOK(), s: 1 }
    );
    ok();
    bar(85);
    if (d.sc === 3) S.paper([c.c1, c.c2, '#F4D06F', '#FFFFFF'], TBL() ? 900 : 500);
    S.plan(SGP[d.sc](), this.vr++ % 2);
    // the big picture for the card is prepared now, so that nothing stops between the scene and the card
    if (dcOn()) await this.hero(p);
    ok();
    this.q = Math.min(1.5, window.devicePixelRatio || 1);
    this.fit();
    S.warm();
    S.draw(0);
    bar(100);
    this.d = d;
    this.last = 0;
    this.ft = this.fn = 0;
    this.pf = d.sc === 3 ? 7 : 3;
    this.jf = 0;
    this.cl = [c.c1, c.c2, '#FFD98A', '#FFFFFF'];
    S.ev = (n, s) => this.ev(n, s);
    S.i = -1;
  },
  async hero(p) {
    const e = document.createElement('div');
    e.style.cssText = 'position:absolute;visibility:hidden';
    document.body.appendChild(e);
    try {
      await uHero(e, p, '');
    } finally {
      e.remove();
    }
  },
  ev(n) {
    const S = this.S,
      t = $('#sgt'),
      sh = this.d.sc === 1 || this.d.sc === 4;
    if (n === 'flash' || n === 'last') {
      SFX.shut(0.09 + Math.random() * 0.05);
      this.blink(n === 'last' ? 1 : 0.34);
      if (this.d.sc === 3 && S.lf < 1.5) {
        S.boom();
        S.shake = 0;
        this.jf = 2.2;
        SFX.rec('gol', 0.35, 0, 4);
      }
      return;
    }
    if (t)
      t.classList.toggle(
        'on',
        n === 'fly' || n === 'come' || (sh && n === 'shake') || (this.d.sc === 4 && n === 'show')
      );
    if (n === 'show') this.pf = this.d.sc === 3 ? 12 : 6;
    SFX.lvl(
      { fly: 0.05, come: 0.05, shake: 0.09, grip: 0.09, face: 0.07, give: 0.08, show: 0.13 }[n] || 0.05
    );
  },
  blink(v) {
    const e = $('#sgw');
    if (!e) return;
    e.style.transition = 'none';
    e.style.opacity = v;
    e.offsetWidth;
    if (v < 1) {
      e.style.transition = 'opacity .28s ease-out';
      e.style.opacity = 0;
    }
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) return this.close();
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t),
      dt = clamp(raw / 1000, 0, 0.08);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 40) {
        const m = this.ft / 40;
        this.ft = this.fn = 0;
        if (m > 27) {
          if (this.q > 0.62) {
            this.q = Math.max(0.6, this.q * 0.82);
            this.fit();
          } else S.low();
        }
      }
    }
    // the shirt turns to the camera a little slower than in life
    const sh = S.shots[S.i],
      u = sh && sh.n === 'show' ? S.t - sh.a : 9;
    S.t += dt * (u < 1.15 ? 0.72 : 1);
    if (!S.U.uSt.value && Math.random() < dt * this.pf) S.spark();
    if (this.jf && Math.random() < dt * this.jf) S.fire(this.cl);
    S.render(dt);
    if (S.t >= S.len) this.done();
  },
  // the last frame stays behind the card, soft and out of focus: made small once instead of a blur in every frame
  still() {
    const S = this.S;
    if (!S) return '';
    try {
      const w = 480,
        h = Math.round((w * innerHeight) / innerWidth);
      S.flash = 0;
      S.fl = [];
      S.t = Math.min(S.t, S.len - 0.02);
      S.lf = 99;
      S.size(w, h);
      S.render(0);
      const cv = (a, b, z) => {
        const c = document.createElement('canvas');
        c.width = a;
        c.height = b;
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(z, 0, 0, a, b);
        return c;
      };
      return cv(w, h, cv(w / 10, Math.round(h / 10), cv(w / 3, Math.round(h / 3), S.cv))).toDataURL(
        'image/jpeg',
        0.85
      );
    } catch (e) {
      return '';
    }
  },
  done(skip) {
    const a = cur().a,
      d = a.d,
      last = this.S && S0(this.S);
    if (cur().s !== 'deal' || a.st !== 'sc') return;
    if (last || !skip) d.im = this.still();
    this.close();
    if (!dcOn()) return dcEnd();
    a.st = 'cd';
    a.wh = skip ? 0 : 1;
    render();
  },
  close() {
    this.k++;
    const s = this.S;
    this.S = null;
    if (s)
      try {
        s.free();
      } catch (e) {}
    SFX.off();
  },
  async run(d) {
    const tk = ++this.k;
    SFX.on();
    SFX.lvl(0.03);
    try {
      await this.load(d);
      const w = $('#prw');
      if (w) {
        w.classList.add('off');
        setTimeout(() => w.remove(), 500);
      }
      const S = this.S;
      S.t = 0;
      requestAnimationFrame(t => this.loop(t, S));
    } catch (e) {
      if (e === PRS) return;
      console.warn('sign', e);
      if (tk === this.k && cur().s === 'deal') this.done(1);
    }
  },
});
// the scene has something to show behind the card
const S0 = S => S.P && S.C && S.sa && S.shots.length;

// ---------- the card of the deal ----------
const DCL = {
  buy: 'Куплен',
  free: 'Подписан',
  back: 'Выкуплен',
  loan: 'Взят в аренду',
  pre: 'Предконтракт',
  yth: 'Переведён в основу',
  sell: 'Продан',
  lend: 'Отдан в аренду',
};
const dcE = v =>
  (v < 0 ? '−' : '') + String(Math.abs(Math.round(v))).replace(/\B(?=(\d{3})+$)/g, '\u00A0') + '\u00A0€';
function dcHtml(a) {
  const d = a.d,
    p = P(d.p),
    c = C(d.to),
    s = uMix(uSolid(c)),
    n = pn(p),
    l = sn(p),
    // a long middle name is not worth a second line
    f = n.endsWith(l) ? n.slice(0, -l.length).trim() : '',
    df = d.b1 - d.b0,
    sum_ =
      d.k === 'loan' || d.k === 'lend'
        ? 'до 30 июня'
        : d.k === 'pre'
          ? 'с 1 июля'
          : d.k === 'yth'
            ? 'из академии'
            : d.fee
              ? dcE(d.fee)
              : d.f.sw
                ? 'обмен'
                : 'бесплатно',
    q = (x, k) => (x ? `<div class="dc-q ${k}"><b>${esc(x.n)}</b><p>${esc(x.t)}</p></div>` : '');
  return `<div class="ux dc ${a.wh ? 'wh' : ''}" id="dc" style="--a:${s[0]};--b:${s[1]};--c:${s[2]}"><div class="u-bg">${UFAC}</div>${d.im ? `<img class="dc-i" src="${d.im}" alt="">` : ''}<div class="dc-t"></div><div class="u-hr dc-h" id="dcH"></div><div class="dc-g"></div>${d.k === 'yth' ? '' : `<div class="dc-b"><small>Бюджет</small><b id="dcB" data-v="${d.b1}">${dcE(d.b0)}</b>${Math.round(df) ? `<em class="${df < 0 ? 'bad' : 'up'}">${df > 0 ? '+' : ''}${dcE(df)}</em>` : ''}</div>`}${q(d.q[0], 'q1')}${q(d.q[1], 'q2')}${q(d.q[2], 'q3')}${d.no ? `<div class="dc-n"><b>${d.no}</b><small>Номер</small></div>` : ''}<div class="dc-m"><div class="dc-c">${d.from != null ? badge(C(d.from)) : ''}${d.from != null ? '<i></i>' : ''}${badge(c)}</div><span>${DCL[d.k]}</span><h1>${f ? `<i>${esc(f)}</i> ` : ''}<b class="wd" style="${uFit(l, TN(15, 22), TN(1.5, 2.3))}">${esc(l)}</b></h1><strong class="wd ${d.fee || d.f.sw ? '' : 'w'}">${sum_}</strong>${
    d.nt.length ? `<p>${esc(d.nt.slice(0, 2).join('. ').replace('.. ', '. '))}</p>` : ''
  }</div><button class="u-bt w dc-x" data-a="dcX">Дальше</button></div>`;
}
let DCT = 0;
function dcGo(a) {
  const d = a.d,
    p = P(d.p),
    e = $('#dc'),
    b = $('#dcB');
  uHero($('#dcH'), p, '');
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('go')));
  if (a.on) {
    if (b) b.textContent = dcE(d.b1);
    return;
  }
  a.on = 1;
  a.t0 = performance.now();
  if (d.f.in) SFX.rec('gol', d.f.star ? 0.3 : 0.16, 0, 3);
  // money runs from the old sum to the new one
  const t0 = performance.now() + 700,
    run = () => {
      const q = $('#dcB');
      if (!q || cur().a !== a) return;
      const u = clamp((performance.now() - t0) / 1100, 0, 1),
        k = 1 - Math.pow(1 - u, 3);
      q.textContent = dcE(u >= 1 ? d.b1 : d.b0 + (d.b1 - d.b0) * k);
      if (u < 1) requestAnimationFrame(run);
    };
  if (b) run();
  clearTimeout(DCT);
  DCT = setTimeout(() => {
    if (cur().s === 'deal' && cur().a === a) dcEnd();
  }, 9000);
}
function dcEnd() {
  clearTimeout(DCT);
  if (cur().s !== 'deal') return;
  NAV.pop();
  // the talk is over, there is nothing to come back to
  if (NG && NG.st === 'done') ngOff();
  if (!NAV.length) NAV = [{ s: 'hub', a: { t: 'main' } }];
  if (DLQ.length && dlNow()) return;
  render();
}
Object.assign(USS, { deal: 'club' });
UN.add('deal');
SCR.deal = a => (a.st === 'sc' ? SGN.html(a.d) : dcHtml(a));
SCR.deal.after = a => {
  if (a.st !== 'sc') return dcGo(a);
  // the screen was drawn again and the picture is lost: go on to the card
  if (a.go) return SGN.done(1);
  a.go = 1;
  SGN.run(a.d);
};
ACT.dcX = () => {
  const c = cur();
  if (c.s !== 'deal') return;
  if (c.a.st === 'sc') SGN.done(1);
  else dcEnd();
};
document.addEventListener('pointerup', e => {
  const c = cur();
  if (c.s !== 'deal' || e.target.closest('button')) return;
  // the tap that has opened the card must not close it
  if (c.a.st === 'sc' ? SGN.S && SGN.last : c.a.on && performance.now() - (c.a.t0 || 0) > 500) ACT.dcX();
});
window.addEventListener('resize', () => {
  if (SGN.S) SGN.fit();
});
