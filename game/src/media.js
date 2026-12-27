'use strict';
// ---------- ready pictures: news and mail, faces of the staff, loading screens, faces of the academy, boards by the pitch ----------
// The pictures are made from materialy/ by art/kartinki.py. Classes of this file start with nw- and ld-

// ---------- which picture belongs to a letter ----------
// sender: [face of the sender, [[start or end of the title, picture], …], picture for the rest].
// A picture must never argue with the event: a new kind of letter gets its own line here, tests/media.py watches it
const MLP = {
  'Президент клуба': [
    'prezident',
    [
      [/^Добро пожаловать/, 'bolelshiki'],
      [/^Трофей: /, 'trofey'],
      [/^Последнее предупреждение/, 'porazhenie'],
      [/^Ультиматум выполнен/, 'pobeda'],
      [/^Обещание выполнено/, 'pobeda'],
      [/^Обещание не выполнено/, 'porazhenie'],
      [/^Вы тренер месяца/, 'pobeda'],
      [/^Новый инвестор/, 'kontrakt'],
      [/^Новая тренировочная база/, 'trenirovka'],
      [/^Условие выполнено/, 'pobeda'],
      [/^Условие не выполнено/, 'porazhenie'],
      [/^Стройка закончена/, 'bolelshiki'],
      [/: уровень \d$/, 'trenirovka'],
      [/^Легенда клуба/, 'trenirovka'],
      [/^Сезон \d/, 'bolelshiki'],
    ],
  ],
  'Помощник тренера': [
    'pomoshnik',
    [
      [/^С чего начать/, 'trenirovka'],
      [/^Драка на тренировке/, 'trenirovka'],
      [/^Опоздание на сбор/, 'arenda'],
    ],
  ],
  'Тренерский штаб': [
    'pomoshnik',
    [
      [/ освоил новую позицию$/, 'trenirovka'],
      [/^Развитие игроков/, 'trenirovka'],
    ],
  ],
  'Спортивный директор': [
    'direktor',
    [
      [/^Новичок: /, 'kontrakt'],
      [/^Аренда: /, 'arenda'],
      [/ уходит$/, 'kontrakt'],
      [/: контракт заканчивается$/, 'kontrakt'],
      [/ зовёт нашего сотрудника$/, 'kontrakt'],
      [/ ушёл в «/, 'kontrakt'],
      [/^Турне /, 'bolelshiki'],
      [/^Сбор /, 'trenirovka'],
      [/^Зимнее окно открыто/, 'okno'],
      [/^До закрытия окна/, 'okno'],
      [/^Окно закрыто/, 'okno'],
      [/^Истекают контракты/, 'kontrakt'],
      [/ вернулся из аренды$/, 'arenda'],
      [/ покинул клуб$/, 'perehod'],
      [/[Сс]делка сорвалась$/, 'okno'],
      [/^Приглашение на предсезонный турнир/, 'trofey'],
      [/^Кубок .+: мы едем$/, 'arenda'],
      [/^Мы в финале турнира/, 'trofey'],
      [/^Сыграем за третье место/, 'trenirovka'],
      [/^Кубок .+: \d-е место$/, 'trofey'],
    ],
  ],
  'Предложение по игроку': ['direktor', [[/» хочет /, 'sluh']]],
  'Врач команды': [
    'vrach',
    [
      [/ восстановился$/, 'trenirovka'],
      [/^Травма/, 'travma'],
      [/^Вирус/, 'travma'],
    ],
  ],
  'Скаут академии': [
    'skaut',
    [
      [/ вернулся$/, 'akademiya'],
      [/^Отчёт по молодым/, 'akademiya'],
    ],
  ],
  Академия: ['skaut', [[/ ждёт решения$/, 'akademiya']]],
  Болельщики: [
    'fanat',
    [
      [/^Крупное поражение/, 'porazhenie'],
      [/^Нам не нравится/, 'porazhenie'],
      [/^Спасибо за местную/, 'pobeda'],
      [/^Дайте шанс парню/, 'debyut'],
      [/^Фанаты недовольны/, 'bolelshiki'],
    ],
  ],
  'Пресс-служба': [
    'press',
    [
      [/^Кто-то сливает состав/, 'pressa'],
      [/^Травля в соцсетях/, 'pressa'],
    ],
  ],
  'Коммерческий директор': [
    'sponsor',
    [
      [/^Спонсор/, 'sluh'],
      [/^Предложения спонсоров/, 'kontrakt'],
    ],
  ],
  'Финансовый директор': [
    '',
    [
      [/^Дыра в бюджете/, 'kontrakt'],
      [/^Плановый платёж/, 'kontrakt'],
    ],
  ],
  Лига: ['', [[/^Проверка финансов/, 'okno']]],
  'Награды лиги': ['', [[/^Игрок месяца/, 'gol']]],
  'Золотой мяч': [
    '',
    [
      [/^Объявлены/, 'pressa'],
      [/^Победитель/, 'trofey'],
    ],
  ],
  Жеребьёвка: ['', [], 'bolelshiki'],
  Дисквалификация: ['', [], 'arenda'],
  Вызов: ['', [], 'debyut'],
  'Администратор стадиона': ['', [[/^Испорчен газон/, 'porazhenie']]],
  'Новости трансферов': [
    '',
    [
      [/ переходит в «/, 'perehod'],
      [/^За .+ следят/, 'sluh'],
    ],
  ],
  'Агент игрока': [
    'agent',
    [
      [/: контракт$/, 'kontrakt'],
      [/^Агент требует/, 'kontrakt'],
    ],
  ],
  Агент: [
    'agent_2',
    [
      [/ интересуется вами$/, 'sluh'],
      [/ ищет тренера$/, 'sluh'],
    ],
  ],
  // everything else in the news is written by a journalist
  Новости: [
    '',
    [
      [/: победитель$/, 'trofey'],
      [/ завершил карьеру$/, 'nichya'],
      [/» уволил тренера$/, 'uvolnenie'],
      [/^.+ возглавил «/, 'pressa'],
      [/^В карьере появились/, 'bolelshiki'],
    ],
    'pressa',
  ],
};
// letters of the players themselves
const MLT = [
  [/^Хочу играть больше/, 'arenda'],
  [/^Хочу уйти/, 'sluh'],
  [/^Вы не сдержали слово/, 'arenda'],
];
// i: picture, w: face of the sender, p: the player who writes, no: nobody has thought about this letter
function mlPic(m) {
  const S = MLP[m.f],
    f = L => (L.find(x => x[0].test(m.t)) || [])[1];
  if (S) {
    const i = f(S[1]) || S[2];
    return {
      i: i || 'bolelshiki',
      w: S[0] === 'agent' ? 'agent_' + (1 + (hash(m.a && m.a.p != null ? 'a' + m.a.p : m.t) % 2)) : S[0],
      no: !i,
    };
  }
  // a letter of a sponsor is signed by the name of the company
  if (m.a && m.a.t === 'spon')
    return {
      i: /прекращ|угроз|разрыв|расторг|штраф|наруш/i.test(m.t)
        ? 'porazhenie'
        : /^Премия|выполнен|^Спасибо/.test(m.t)
          ? 'pobeda'
          : 'kontrakt',
      w: 'sponsor',
    };
  const i = f(MLT),
    p =
      m.a && m.a.p != null
        ? P(m.a.p)
        : uc()
            .sq.map(P)
            .find(q => q.n === m.f || q.ru === m.f);
  return { i: i || 'bolelshiki', p: i ? p : null, no: !i };
}
const nwImg = i => `<span class="nw-i"><img src="img/nw/${i}.webp" alt="" decoding="async"><i></i></span>`,
  // who writes: a face, the name and the day
  mlWho = m => {
    const q = mlPic(m);
    return `<div class="nw-w">${q.w ? `<img src="img/nw/l_${q.w}.webp" alt="">` : q.p ? face(q.p, 'm') : ''}<span><b>${esc(m.f)}</b><small>${fdy(m.d)}</small></span></div>`;
  };
// a letter that waits for the coach: a choice, an offer, a talk. When it is settled or too late, it is an ordinary one
function mlNeed(m) {
  const t = m.a;
  if (!t || t.dn) return false;
  if (t.t === 'offer') return G.offers.some(o => o.id === t.id);
  if (t.t === 'talk') return !!P(t.p) && P(t.p).c === G.u.club;
  if (t.t === 'ev') return true;
  if (t.t === 'pst') return psAsk();
  if (t.t === 'renew') return !!P(t.p) && P(t.p).c === G.u.club && P(t.p).ctr - G.d < 400;
  if (t.t === 'job') return !(t.x < G.d);
  // the offers of sponsors wait until the end of August
  if (t.t === 'spon') return /^Предложения спонсоров/.test(m.t) && !!(G.sp && G.sp.o && G.sp.o.length);
  if (t.t === 'acad') return G.u.acad.some(y => (G.d - y.b) / 365.25 >= 19) || G.u.prosp.length > 0;
  return false;
}
ACT.inF = v => {
  U.inF = +v;
  render();
};
// picture on the right of the mail, the old one melts into the new one
function mlBack(m) {
  const e = $('#nwB');
  if (!e) return;
  const i = m ? mlPic(m).i : '';
  if (e.dataset.i === i) return;
  const o = [...e.children];
  e.dataset.i = i;
  if (i) e.insertAdjacentHTML('beforeend', nwImg(i));
  if (o.length && i) e.lastElementChild.classList.add('nw-n');
  setTimeout(() => o.forEach(x => x.remove()), i ? 260 : 0);
}
// matches of neighbours and old rivals, names as in the base
const DRB =
  `Arsenal|Tottenham Hotspur;Arsenal|Chelsea;Chelsea|Tottenham Hotspur;Chelsea|Fulham;Brentford|Fulham;Brighton|Crystal Palace;Manchester City|Manchester United;Liverpool|Manchester United;Leeds United|Manchester United;Everton|Liverpool;Newcastle United|Sunderland;Middlesbrough|Sunderland;Aston Villa|Birmingham City;West Brom|Wolverhampton;Tottenham Hotspur|West Ham United;Millwall|West Ham United;Bristol City|Cardiff City;Cardiff City|Swansea City;Ipswich Town|Norwich City;Portsmouth|Southampton;Blackburn Rovers|Burnley;Derby County|Nottingham Forest;Barcelona|Real Madrid;Atlético Madrid|Real Madrid;Barcelona|Espanyol;Real Betis|Sevilla;Athletic Club|Real Sociedad;Getafe|Leganés;Levante|Valencia;Celta Vigo|Deportivo La Coruña;Oviedo|Sporting Gijón;Inter|Milan;Inter|Juventus;Lazio|Roma;Juventus|Torino;Genoa|Sampdoria;Bayern München|Borussia Dortmund;Borussia Dortmund|Schalke 04;Hamburg|Werder Bremen;Hamburg|St. Pauli;Hertha Berlin|Union Berlin;Gladbach|Köln;Bayer Leverkusen|Köln;Greuther Fürth|Nürnberg;Braunschweig|Hannover 96;Ajax|Feyenoord;Ajax|PSV;Feyenoord|Sparta Rotterdam;Heracles|Twente;Al-Hilal|Al-Nassr;Al-Ahli|Al-Ittihad;Marseille|Paris Saint-Germain;Paris FC|Paris Saint-Germain;Lyon|Saint-Étienne;Lens|Lille;Benfica|Sporting CP;Benfica|Porto;Braga|Vitória Guimarães;Fenerbahçe|Galatasaray;Beşiktaş|Galatasaray;Beşiktaş|Fenerbahçe;Cercle Brugge|Club Brugge;Anderlecht|Standard Liège;Anderlecht|Union SG;Celtic|Rangers;Olympiacos|Panathinaikos;Slavia Praha|Sparta Praha;Atlético Mineiro|Cruzeiro;Flamengo|Fluminense;Botafogo|Flamengo;Flamengo|Vasco da Gama;Corinthians|Palmeiras;Corinthians|São Paulo;Palmeiras|São Paulo;Grêmio|Internacional;Bahia|Vitória;Athletico Paranaense|Coritiba;Boca Juniors|River Plate;Independiente|Racing Club;Huracán|San Lorenzo;Newell's Old Boys|Rosario Central;Estudiantes|Gimnasia La Plata;Banfield|Lanús;Belgrano|Talleres;LA Galaxy|Los Angeles FC;New York City FC|New York Red Bulls;Portland Timbers|Seattle Sounders;América|Guadalajara;Cruz Azul|América;América|Pumas UNAM;Monterrey|Tigres UANL;Atlas|Guadalajara`
    .split(';')
    .map(x => x.split('|').sort().join('|'));
const isDrb = f =>
  DRB.includes(
    [C(f.h), C(f.a)]
      .map(c => c.k0 || c.n)
      .sort()
      .join('|')
  );

// ---------- loading screens ----------
// kind: [pictures, slogans]
const LDK = {
  boot: [[2], ['Карьера тренера']],
  career: [
    [2, 8, 4],
    ['Команда ждёт', 'Снова в деле', 'Ваш ход, тренер'],
  ],
  new: [
    [7, 4],
    ['Первый день', 'Новая глава'],
  ],
  kab: [
    [2, 7],
    ['Вас ждёт президент', 'Серьёзный разговор'],
  ],
  match: [
    [1, 3, 8],
    ['Пора на поле', 'Девяносто минут', 'Состав готов'],
  ],
  rain: [[6], ['Игра под дождём']],
  press: [
    [4, 8],
    ['Слово тренеру', 'Вопросы готовы'],
  ],
  cer: [
    [5, 2],
    ['Кубок ваш', 'Этот вечер ваш'],
  ],
  sign: [
    [2, 8, 4],
    ['Новый игрок', 'Добро пожаловать', 'День подписания'],
  ],
};
const LDT = [
  'Первое касание выбирает игрока в списке, второе открывает его профиль.',
  'В перемотке можно дойти до матча, до конца месяца или до конца сезона.',
  'Перемотка умеет сама останавливаться на важном письме и на предложениях.',
  'Скауты присылают отчёты в начале и в середине месяца.',
  'Юниора с просмотра нужно подписать за 45 дней, потом он уйдёт.',
  'В 19 лет воспитанник ждёт решения: переведите его в основу или отпустите.',
  'Пресса помнит обещания. Сдержите слово, и болельщики это заметят.',
  'Некогда торговаться? Поручите сделку спортивному директору.',
  'С января чужого игрока с истекающим контрактом можно подписать по предконтракту.',
  'Своё фото игрока ставится в профиле кнопкой «Фото».',
  'Эмблемы, фото и кубки загружаются в разделе «База и картинки».',
  'Капитана и исполнителей стандартов выбирают в тактике, на вкладке «Назначения».',
  'На тренировках игрока можно научить новой позиции.',
  'Часть трансферного бюджета можно перевести в зарплаты: раздел «Финансы».',
  'Зимнее трансферное окно работает до 2 февраля.',
  'Вечер «Золотого мяча» проходит 30 июня.',
  'Если доверие руководства упадёт слишком низко, вас уволят. Следите за целями.',
  'Камеру матча можно переключить на вид сверху.',
  'Матч можно ускорить: кнопка 1× справа вверху.',
  'Остаток матча может досчитать ассистент. Замены он сделает сам.',
  'Вызовы в главном меню: короткие истории с одной целью.',
  'Карьера сохраняется сама после каждого матча.',
  'В меню и в матче может играть ваша музыка. Добавьте песни в настройках.',
  'В «Наградах» видны игрок месяца и команда тура.',
  'Высокая нагрузка на тренировках повышает риск травм.',
  'В перерыве выбирайте слова по счёту: одни заряжают, другие расстраивают.',
  'Кнопка «Повернуть» в профиле покажет игрока со спины.',
  'Вакансии других клубов обновляются раз в месяц: раздел «Офис».',
  'Письма с просьбами игроков лучше не откладывать: от ответа зависит мораль.',
  'Ответ на событие в клубе меняет мораль, бюджет и настроение трибун.',
];
const LDG = {
  e: null,
  n: {},
  // the next one of a list, so that the same thing is not shown twice in a row
  nx(k, L) {
    this.n[k] = this.n[k] === undefined ? (Math.random() * L.length) | 0 : (this.n[k] + 1) % L.length;
    return L[this.n[k]];
  },
  html(k, s, id = '') {
    const [I, S] = LDK[k],
      t = this.nx('s' + k, S);
    return `<img class="ld-i" src="img/ld/${this.nx('i' + k, I)}.webp" alt=""><div class="ld-v"></div><div class="ld-b"><b class="wd" style="${uFit(t, TN(17, 25), TN(2.1, 3.1))}">${t}</b><p>${this.nx('t', LDT)}</p><div class="br"><i ${id ? `id="${id}"` : ''} style="width:4%"></i></div><small>${s || ''}</small></div>`;
  },
  // colours of the club. In the menu there is no career yet, then c comes from the list of saves
  col: c => `--a:${mixc(uSolid(c), '#05070C', 0.25)};--b:${mixc(uSolid(c), '#05070C', 0.72)}`,
  open(k, s, c) {
    this.close(1);
    const e = (this.e = document.createElement('div'));
    e.className = 'ld';
    e.style.cssText = this.col(c || uClub());
    e.innerHTML = this.html(k, s);
    document.body.appendChild(e);
    // it is not known how long the work takes: the line runs slower and slower
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('go')));
  },
  // resolves when the screen is really visible: heavy work must not start before that
  paint: () =>
    new Promise(r => {
      const t = setTimeout(r, 160);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          clearTimeout(t);
          setTimeout(r, 0);
        })
      );
    }),
  close(now) {
    const e = this.e;
    if (!e) return;
    this.e = null;
    if (now) return e.remove();
    e.classList.add('off');
    setTimeout(() => e.remove(), 380);
  },
  // the pitch and the players are drawn under the screen, the whistle blows when it is gone
  match(f) {
    const a = cur();
    this.open(wxOf(f).w === 'rain' ? 'rain' : 'match', `${esc(cn(f.h))} – ${esc(cn(f.a))}`);
    this.paint().then(() => {
      if (cur() !== a) return this.close();
      MV.done = 0;
      MV.ov = 0;
      MV.start(f);
      const v = MV.v,
        m = MV.m,
        t0 = performance.now(),
        go = () => {
          const mine = m && MV.m === m && MV.v && cur().s === 'match',
            p3 = window.POLE3;
          // the 3D match loads its stadium and players under this screen, on a failure MV.v is already the flat view
          if (mine && p3 && p3.job && !p3.ready && performance.now() - t0 < 9000) return setTimeout(go, 40);
          if (mine && MV.v === v && !v.sp && performance.now() - t0 < 2500) return setTimeout(go, 40);
          this.close();
          if (!mine) return;
          if (!MV.ov) MV.paused = false;
          MV.last = performance.now();
          if (MV.m.t === 0) SFX.whistle(1);
        };
      MV.paused = true;
      go();
    });
  },
};

// ---------- faces of our academy ----------
// Which faces fit which country: groups from img/bu/list.js with weights.
// E north and middle of Europe, S south of Europe, M mixed, A Africa, L Latin America, D Arab countries, J East Asia, I South Asia
const YUN = {};
for (const [k, w] of Object.entries({
  'ENG WAL SCO IRL NIR': 'E6 M3 A2 I1',
  'GER AUT SUI NED BEL DEN SWE NOR FIN ISL LUX': 'E8 M2 A1.5 D.6',
  'POL CZE SVK UKR RUS BLR HUN LTU LVA EST SVN': 'E10 S1',
  FRA: 'A4 M4 E3 S2 D1.5',
  'ESP ITA': 'S10 E1.5 M1',
  POR: 'S8 M2 A2',
  'TUR GRE SRB CRO BIH MNE MKD ALB KVX ROU BUL GEO ARM AZE CYP ISR': 'S9 E2.5 D1',
  BRA: 'M5 L3 S3 A2.5 E.4',
  'ARG URU': 'S7 L3 E1.5',
  'MEX CHI PER COL ECU VEN PAR BOL CRC HON PAN GUA SLV': 'L8 S1.5 M1.5 A.5',
  'USA CAN AUS NZL': 'E5 M3 A2 L1.5 S1',
  'MAR ALG TUN EGY LBY KSA UAE QAT IRN IRQ JOR SYR KUW BHR OMA': 'D10 S1',
  'JPN KOR CHN PRK': 'J12 L.05 I.05',
  'IND UZB THA MAS IDN': 'I6 L3 D1',
})) {
  const o = {};
  w.split(' ').forEach(x => (o[x[0]] = +x.slice(1)));
  k.split(' ').forEach(n => (YUN[n] = o));
}
const YUD = { A: 10, M: 1 }; // the rest of the list is Africa and the Caribbean
const yuIs = f => !!f && !!(buGet(f) || {}).g;
// a boy gets a face once and keeps it: in the academy, in the first team and in another club
function yuFace(y, busy) {
  const w = YUN[y.nat] || YUD,
    L = BU.filter(e => e.g);
  let F = L.filter(e => !busy.has(e.id));
  if (!F.length) F = L;
  let b = null,
    bv = -1;
  for (const e of F) {
    const g = Math.max(...[...e.g].map(q => w[q] || 0), 0.002),
      v = Math.pow((hash(e.id + '|' + y.n + y.b) % 9973) / 9973, 1 / g);
    if (v > bv) {
      bv = v;
      b = e.id;
    }
  }
  return b;
}
// invented boys only: the academy, those on trial and those who have come from the academy to the team
function yuAll() {
  const u = G && G.u;
  if (!u || !u.acad) return;
  const T = uc()
      .sq.map(P)
      .filter(p => p.ac && p.gen),
    L = [...T, ...u.acad, ...(u.prosp || [])],
    busy = new Set(L.map(y => y.fc).filter(yuIs));
  for (const y of L)
    if (!yuIs(y.fc)) {
      y.fc = yuFace(y, busy);
      busy.add(y.fc);
    }
}

// ---------- advertising by the pitch ----------
// ten boards of a club: its own sponsors more often, the others are always the same for it (sponsor.js)
const adImg = async c => (await Promise.all(spBoards(c).map(i => imgOf(spImg(i))))).filter(Boolean);
// a long picture of all the boards of a 2D match: names of the tournament and of the club between the sponsors
async function adStrip(H, P_) {
  const I = await adImg(H),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    L = [];
  let W = 0;
  P_.forEach((p, k) => {
    L.push([W, p.w * 88, p]);
    W += p.w * 88;
    for (const i of I.slice(k * 2, k * 2 + 2)) {
      L.push([W, 352, i]);
      W += 352;
    }
  });
  c.width = W = Math.round(W);
  c.height = 88;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.imageSmoothingQuality = 'high';
  for (const [X, w, p] of L)
    if (p.t) {
      const g = x.createLinearGradient(0, 0, 0, 88);
      g.addColorStop(0, mixc(p.c, '#FFFFFF', 0.1));
      g.addColorStop(1, mixc(p.c, '#000000', 0.28));
      x.fillStyle = g;
      x.fillRect(X, 0, w + 1, 88);
      x.fillStyle = ink(p.c);
      x.font = '900 41px "Flex Wide",sans-serif';
      x.fillText(p.t.toUpperCase(), X + w / 2, 47, w * 0.9);
    } else x.drawImage(p, X, 0, w + 1, 88);
  // light falls from above, thin joints between the boards
  const g = x.createLinearGradient(0, 0, 0, 88);
  g.addColorStop(0, 'rgba(255,255,255,.12)');
  g.addColorStop(0.35, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.3)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, 88);
  x.fillStyle = 'rgba(0,0,0,.55)';
  for (const [X] of L) x.fillRect(X, 0, 2, 88);
  return c;
}
// the same boards for the 3D stadium: 12 cells, two in a row. n: name of the tournament, t: its colours
async function adSheet(H, n, t) {
  const I = await adImg(H),
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 1024;
  c.height = 768;
  x.imageSmoothingQuality = 'high';
  for (let i = 0; i < 12; i++) {
    const X = (i % 2) * 512,
      Y = (i >> 1) * 128,
      k = i - (i > 5 ? 2 : 1);
    if (i % 6 && I[k]) x.drawImage(I[k], X, Y, 512, 128);
    else {
      const [a, b] = i > 5 ? [H.c1, cn(H)] : [t.a, n];
      x.fillStyle = a;
      x.fillRect(X, Y, 512, 128);
      x.fillStyle = ink(a);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = '900 62px "Flex Wide",sans-serif';
      x.fillText(b.toUpperCase(), X + 256, Y + 68, 470);
    }
  }
  return c;
}
